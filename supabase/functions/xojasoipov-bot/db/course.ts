import { db } from "./client.ts";
import { getConfigValue } from "./botConfig.ts";

/** One course on the shelf. `id` travels inside 64-byte button data, so it stays short. */
export interface Course {
  id: string;
  title: string;
  tagline: string;
  published: boolean;
  /** Free text the owner typed, e.g. "299 000 so'm". Null = not for sale yet. */
  price: string | null;
}

export interface CourseLesson {
  course_id: string;
  slot: number;
  title: string;
  /** Telegram HTML. Empty while the lesson is still being prepared. */
  body: string;
  is_free: boolean;
  /** A Telegram file_id, or a public https address Telegram can fetch once. */
  video: string | null;
  /** The guide under the lesson: a Telegram file_id or a public https address. */
  pdf: string | null;
}

/** waitlist = tell me when the course opens; waitpaid = the free lessons are open, tell me when the rest is on sale. */
export type MemberStatus = "none" | "waitlist" | "waitpaid" | "awaiting" | "pending" | "approved" | "rejected";

export interface CourseMember {
  user_id: string;
  course_id: string;
  telegram_user_id: number;
  status: MemberStatus;
  /** The price the buyer was shown, so a later price change can't blur what a receipt was for. */
  price: string | null;
  /** Bumped per receipt; an approval button only acts on the receipt it was sent with. */
  attempt: number;
  receipt_file_id: string | null;
  receipt_unique_id: string | null;
  done: number[];
  /** The option chosen for each welcome question, in order. */
  answers: number[];
}

/** The owner's card, shown to buyers. One card for every course. */
export const COURSE_CARD_KEY = "COURSE_CARD";

export const getCourseCard = () => getConfigValue(COURSE_CARD_KEY);

export async function listCourses(): Promise<Course[]> {
  const { data, error } = await db.from("xbot_courses").select("id,title,tagline,published,price").order("sort");
  if (error) throw error;
  return (data ?? []) as Course[];
}

export async function getCourse(id: string): Promise<Course | null> {
  return (await listCourses()).find((c) => c.id === id) ?? null;
}

export async function updateCourse(
  id: string,
  patch: Partial<Pick<Course, "title" | "published" | "price">>,
): Promise<void> {
  const { error } = await db.from("xbot_courses").update(patch).eq("id", id);
  if (error) throw error;
}

export function hasContent(lesson: CourseLesson): boolean {
  return Boolean(lesson.body.trim() || lesson.video);
}

/** Money is only taken once every paid lesson exists: nobody buys an empty course. */
export function saleOpen(course: Course, card: string | null, lessons: CourseLesson[]): boolean {
  const paid = lessons.filter((l) => !l.is_free);
  return Boolean(
    course.published && course.price && card && paid.length > 0 && paid.every(hasContent),
  );
}

/** A closed course is hidden from newcomers, never from somebody who paid for it. */
export function canSee(course: Course, member: CourseMember | null, admin: boolean): boolean {
  return course.published || admin || member?.status === "approved";
}

export function canOpen(lesson: CourseLesson, member: CourseMember | null, admin: boolean): boolean {
  return admin || lesson.is_free || member?.status === "approved";
}

export async function listLessons(courseId: string): Promise<CourseLesson[]> {
  const { data, error } = await db
    .from("xbot_course_lessons")
    .select("*")
    .eq("course_id", courseId)
    .order("slot");
  if (error) throw error;
  return (data ?? []) as CourseLesson[];
}

export async function updateLesson(
  courseId: string,
  slot: number,
  patch: Partial<Pick<CourseLesson, "title" | "body" | "video" | "pdf" | "is_free">>,
): Promise<void> {
  const { error } = await db.from("xbot_course_lessons").update(patch).eq("course_id", courseId).eq("slot", slot);
  if (error) throw error;
}

/** Adds a paid, still empty lesson after the last one and returns its number. */
export async function addLesson(courseId: string, title: string): Promise<number> {
  const slot = Math.max(0, ...(await listLessons(courseId)).map((l) => l.slot)) + 1;
  const { error } = await db.from("xbot_course_lessons").insert({ course_id: courseId, slot, title, body: "", is_free: false });
  if (error) throw error;
  return slot;
}

export async function deleteLesson(courseId: string, slot: number): Promise<void> {
  const { error } = await db.from("xbot_course_lessons").delete().eq("course_id", courseId).eq("slot", slot);
  if (error) throw error;
}

/** Swaps a video address for Telegram's own id, unless the owner replaced the video meanwhile. */
export async function cacheLessonVideo(courseId: string, slot: number, url: string, fileId: string): Promise<void> {
  const { error } = await db
    .from("xbot_course_lessons")
    .update({ video: fileId })
    .eq("course_id", courseId)
    .eq("slot", slot)
    .eq("video", url);
  if (error) throw error;
}

export async function getMember(userId: string, courseId: string): Promise<CourseMember | null> {
  const { data, error } = await db
    .from("xbot_course_members")
    .select("*")
    .eq("user_id", userId)
    .eq("course_id", courseId)
    .maybeSingle();
  if (error) throw error;
  return (data as CourseMember) ?? null;
}

export async function ensureMember(
  userId: string,
  courseId: string,
  telegramUserId: number,
): Promise<CourseMember> {
  const { error } = await db
    .from("xbot_course_members")
    .upsert(
      { user_id: userId, course_id: courseId, telegram_user_id: telegramUserId },
      { onConflict: "user_id,course_id", ignoreDuplicates: true },
    );
  if (error) throw error;
  return (await getMember(userId, courseId))!;
}

/**
 * Moves a member between states only if they are still in one of `from`, so a
 * double tap or a stale button cannot undo or repeat a decision. Returns the
 * new row, or null when the row had already moved on.
 */
export async function moveMember(
  userId: string,
  courseId: string,
  from: MemberStatus[],
  to: MemberStatus,
  extra: Record<string, unknown> = {},
  attempt?: number,
): Promise<CourseMember | null> {
  let query = db
    .from("xbot_course_members")
    .update({ status: to, ...extra, updated_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("course_id", courseId)
    .in("status", from);
  if (attempt !== undefined) query = query.eq("attempt", attempt);
  const { data, error } = await query.select("*");
  if (error) throw error;
  return (data?.[0] as CourseMember) ?? null;
}

export async function markDone(member: CourseMember, slot: number): Promise<void> {
  if (member.done.includes(slot)) return;
  const { error } = await db
    .from("xbot_course_members")
    .update({ done: [...member.done, slot].sort((a, b) => a - b) })
    .eq("user_id", member.user_id)
    .eq("course_id", member.course_id);
  if (error) throw error;
}

export async function saveAnswers(member: CourseMember, answers: number[]): Promise<void> {
  const { error } = await db
    .from("xbot_course_members")
    .update({ answers })
    .eq("user_id", member.user_id)
    .eq("course_id", member.course_id);
  if (error) throw error;
}

/** Everybody's answers to the welcome questions. */
export async function listAnswers(courseId: string): Promise<number[][]> {
  const all: number[][] = [];
  const PAGE = 1000; // Supabase returns at most this many rows per request
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from("xbot_course_members")
      .select("user_id,answers")
      .eq("course_id", courseId)
      .order("user_id")
      .range(from, from + PAGE - 1);
    if (error) throw error;
    all.push(...(data ?? []).map((m) => (m.answers ?? []) as number[]));
    if ((data ?? []).length < PAGE) return all.filter((a) => a.length > 0);
  }
}

/** The purchase a loose photo or file belongs to: the one this person touched last. */
export async function getOpenPurchase(userId: string): Promise<CourseMember | null> {
  const { data, error } = await db
    .from("xbot_course_members")
    .select("*")
    .eq("user_id", userId)
    .in("status", ["awaiting", "pending", "rejected"])
    .order("updated_at", { ascending: false })
    .limit(1);
  if (error) throw error;
  return (data?.[0] as CourseMember) ?? null;
}

/** Has this exact image already paid for something else: another person's course, or another course of theirs? */
export async function receiptSeen(uniqueId: string, userId: string, courseId: string): Promise<boolean> {
  const { data, error } = await db
    .from("xbot_course_members")
    .select("user_id,course_id")
    .eq("receipt_unique_id", uniqueId)
    .limit(2); // one of them can be this very purchase, sent again
  if (error) throw error;
  return (data ?? []).some((m) => m.user_id !== userId || m.course_id !== courseId);
}

/** Every course this person has touched. */
export async function listMemberships(userId: string): Promise<CourseMember[]> {
  const { data, error } = await db.from("xbot_course_members").select("*").eq("user_id", userId);
  if (error) throw error;
  return (data ?? []) as CourseMember[];
}

/** Receipts nobody has decided on yet, across all courses. */
export async function listPendingReceipts(): Promise<Pick<CourseMember, "course_id">[]> {
  const { data, error } = await db.from("xbot_course_members").select("course_id").eq("status", "pending");
  if (error) throw error;
  return (data ?? []) as Pick<CourseMember, "course_id">[];
}

export async function listMembers(courseId: string, status: MemberStatus): Promise<CourseMember[]> {
  const { data, error } = await db
    .from("xbot_course_members")
    .select("*")
    .eq("course_id", courseId)
    .eq("status", status);
  if (error) throw error;
  return (data ?? []) as CourseMember[];
}
