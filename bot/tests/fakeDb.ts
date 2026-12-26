/** The few supabase-js calls the course code makes, over plain arrays. */
type Row = Record<string, unknown>;
const KEYS: Record<string, string[]> = {
  xbot_course_members: ["user_id", "course_id"],
  xbot_bot_config: ["key"],
  xbot_admin_sessions: ["telegram_user_id"],
};
export const tables: Record<string, Row[]> = {};

export const db = {
  from(name: string) {
    const rows = (tables[name] ??= []);
    const tests: ((r: Row) => boolean)[] = [];
    let run: () => Row[] = () => rows.filter((r) => tests.every((t) => t(r)));
    const q = {
      select: () => q,
      order(k: string, o?: { ascending: boolean }) {
        const find = run;
        const sign = o?.ascending === false ? -1 : 1;
        run = () => [...find()].sort((a, b) => sign * String(a[k]).localeCompare(String(b[k]), "en", { numeric: true }));
        return q;
      },
      limit: (n: number) => q.range(0, n - 1),
      range(from: number, to: number) {
        const find = run;
        run = () => find().slice(from, to + 1);
        return q;
      },
      eq(k: string, v: unknown) {
        const [col, key] = k.split("->>");
        tests.push((r) => (key ? String((r[col!] as Row)[key]) : r[k]) === v);
        return q;
      },
      gte: (k: string, v: string) => (tests.push((r) => String(r[k]) >= v), q),
      in: (k: string, v: unknown[]) => (tests.push((r) => v.includes(r[k])), q),
      update(patch: Row) {
        const find = run;
        run = () => find().map((r) => Object.assign(r, patch));
        return q;
      },
      delete() {
        const find = run;
        run = () => {
          const gone = find();
          for (const r of gone) rows.splice(rows.indexOf(r), 1);
          return gone;
        };
        return q;
      },
      insert(row: Row) {
        run = () => (rows.push(row), [row]);
        return q;
      },
      upsert(row: Row, o?: { ignoreDuplicates?: boolean }) {
        run = () => {
          const old = rows.find((r) => KEYS[name]!.every((k) => r[k] === row[k]));
          if (!old) rows.push(name === "xbot_course_members" ? { status: "none", attempt: 0, done: [], answers: [], ...row } : { ...row });
          else if (!o?.ignoreDuplicates) Object.assign(old, row);
          return [];
        };
        return q;
      },
      single: async () => ({ data: structuredClone(run()[0] ?? null), error: null }),
      maybeSingle: async () => ({ data: structuredClone(run()[0] ?? null), error: null }),
      then: (ok: (v: unknown) => unknown) => ok({ data: structuredClone(run()), error: null }),
    };
    return q;
  },
};
