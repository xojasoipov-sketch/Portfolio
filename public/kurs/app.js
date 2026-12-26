/* Courses mini app of @Xojasoipovbot. Opened from the bot; every request carries
   Telegram's signed initData and the server decides what this person may see. */
"use strict";
const API = "https://tomkxsdkerpbvlumubbg.supabase.co/functions/v1/xojasoipov-bot/app";
const BOT = "https://t.me/Xojasoipovbot?start=kurs";
const HELP = "https://t.me/xojasoipov";
const PICTURES = { bot: "laptop", reels: "point_side", youtube: "palm_up", insta: "thumbsup" };
/* Lessons that have a cover (<course>-<slot>.webp) and how long their video runs. */
const COVERS = { "bot-1": "1:36", "bot-2": "", "bot-3": "" };
/* Phosphor Icons 2.1 (MIT) */
const ICONS = {
  next: "M181.66,133.66l-80,80a8,8,0,0,1-11.32-11.32L164.69,128,90.34,53.66a8,8,0,0,1,11.32-11.32l80,80A8,8,0,0,1,181.66,133.66Z",
  lock: "M208,80H176V56a48,48,0,0,0-96,0V80H48A16,16,0,0,0,32,96V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V96A16,16,0,0,0,208,80ZM96,56a32,32,0,0,1,64,0V80H96ZM208,208H48V96H208V208Z",
  done: "M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm45.66,85.66-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35a8,8,0,0,1,11.32,11.32Z",
  play: "M240,128a15.74,15.74,0,0,1-7.6,13.51L88.32,229.65a16,16,0,0,1-16.2.3A15.86,15.86,0,0,1,64,216.13V39.87a15.86,15.86,0,0,1,8.12-13.82,16,16,0,0,1,16.2.3L232.4,114.49A15.74,15.74,0,0,1,240,128Z",
  open: "M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm48.24-94.78-64-40A8,8,0,0,0,100,88v80a8,8,0,0,0,12.24,6.78l64-40a8,8,0,0,0,0-13.56ZM116,153.57V102.43L156.91,128Z",
  pdf: "M224,152a8,8,0,0,1-8,8H192v16h16a8,8,0,0,1,0,16H192v16a8,8,0,0,1-16,0V152a8,8,0,0,1,8-8h32A8,8,0,0,1,224,152ZM92,172a28,28,0,0,1-28,28H56v8a8,8,0,0,1-16,0V152a8,8,0,0,1,8-8H64A28,28,0,0,1,92,172Zm-16,0a12,12,0,0,0-12-12H56v24h8A12,12,0,0,0,76,172Zm88,8a36,36,0,0,1-36,36H112a8,8,0,0,1-8-8V152a8,8,0,0,1,8-8h16A36,36,0,0,1,164,180Zm-16,0a20,20,0,0,0-20-20h-8v40h8A20,20,0,0,0,148,180ZM40,112V40A16,16,0,0,1,56,24h96a8,8,0,0,1,5.66,2.34l56,56A8,8,0,0,1,216,88v24a8,8,0,0,1-16,0V96H152a8,8,0,0,1-8-8V40H56v72a8,8,0,0,1-16,0ZM160,80h28.69L160,51.31Z",
  text: "M213.66,82.34l-56-56A8,8,0,0,0,152,24H56A16,16,0,0,0,40,40V216a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V88A8,8,0,0,0,213.66,82.34ZM160,51.31,188.69,80H160ZM200,216H56V40h88V88a8,8,0,0,0,8,8h48V216Zm-32-80a8,8,0,0,1-8,8H96a8,8,0,0,1,0-16h64A8,8,0,0,1,168,136Zm0,32a8,8,0,0,1-8,8H96a8,8,0,0,1,0-16h64A8,8,0,0,1,168,168Z",
  copy: "M216,32H88a8,8,0,0,0-8,8V80H40a8,8,0,0,0-8,8V216a8,8,0,0,0,8,8H168a8,8,0,0,0,8-8V176h40a8,8,0,0,0,8-8V40A8,8,0,0,0,216,32ZM160,208H48V96H160Zm48-48H176V88a8,8,0,0,0-8-8H96V48H208Z",
  bell: "M221.8,175.94C216.25,166.38,208,139.33,208,104a80,80,0,1,0-160,0c0,35.34-8.26,62.38-13.81,71.94A16,16,0,0,0,48,200H88.81a40,40,0,0,0,78.38,0H208a16,16,0,0,0,13.8-24.06ZM128,216a24,24,0,0,1-22.62-16h45.24A24,24,0,0,1,128,216ZM48,184c7.7-13.24,16-43.92,16-80a64,64,0,1,1,128,0c0,36.05,8.28,66.73,16,80Z",
  chat: "M140,128a12,12,0,1,1-12-12A12,12,0,0,1,140,128ZM84,116a12,12,0,1,0,12,12A12,12,0,0,0,84,116Zm88,0a12,12,0,1,0,12,12A12,12,0,0,0,172,116Zm60,12A104,104,0,0,1,79.12,219.82L45.07,231.17a16,16,0,0,1-20.24-20.24l11.35-34.05A104,104,0,1,1,232,128Zm-16,0A88,88,0,1,0,51.81,172.06a8,8,0,0,1,.66,6.54L40,216,77.4,203.53a7.85,7.85,0,0,1,2.53-.42,8,8,0,0,1,4,1.08A88,88,0,0,0,216,128Z",
  wait: "M200,75.64V40a16,16,0,0,0-16-16H72A16,16,0,0,0,56,40V76a16.07,16.07,0,0,0,6.4,12.8L114.67,128,62.4,167.2A16.07,16.07,0,0,0,56,180v36a16,16,0,0,0,16,16H184a16,16,0,0,0,16-16V180.36a16.09,16.09,0,0,0-6.35-12.77L141.27,128l52.38-39.6A16.05,16.05,0,0,0,200,75.64ZM72,40H184V75.64L178.23,80H77.33L72,76Zm56,78L98.67,96h58.4Zm56,98H72V180l48-36v24a8,8,0,0,0,16,0V144.08l48,36.28Z",
  check: "M173.66,98.34a8,8,0,0,1,0,11.32l-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35A8,8,0,0,1,173.66,98.34ZM232,128A104,104,0,1,1,128,24,104.11,104.11,0,0,1,232,128Zm-16,0a88,88,0,1,0-88,88A88.1,88.1,0,0,0,216,128Z",
};

const tg = window.Telegram?.WebApp;
const app = document.getElementById("app");
const toastBox = document.getElementById("toast");
let sheet = null; // the purchase window, while it is open
let home = null; // the last answer that described every course
let place = null; // where the reader left a course's list, for the way back
let turn = 0; // a slow answer must not draw over a newer screen

// ---- small helpers ---------------------------------------------------------
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (k in node && k !== "role") node[k] = v;
    else node.setAttribute(k, v);
  }
  node.append(...children.filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}
function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 256 256");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", ICONS[name]);
  svg.append(path);
  return svg;
}
const picture = (id, cls) => el("img", { src: `${PICTURES[id] ?? "laptop"}.webp`, alt: "", className: cls ?? "", width: 560, height: 627 });

const tight = (price) => price.replace(/ /g, "\u00a0"); // a price never breaks over two lines

let toastTimer;
function toast(text) {
  (sheet ?? document.body).append(toastBox); // an open window covers everything outside it
  toastBox.textContent = text;
  toastBox.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastBox.classList.remove("on"), 3500);
}

async function api(action, extra = {}) {
  let answer;
  try {
    const res = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ init: tg.initData, action, ...extra }),
      signal: AbortSignal.timeout?.(20000),
    });
    answer = await res.json();
  } catch {
    throw new Error("Internet uzildi. Ulanishni tekshirib, qayta urining.");
  }
  if (answer.error) throw new Error(answer.error);
  return answer;
}

/** Runs one tap: the button is off while the server works, and a failure is said in words. */
async function press(button, work) {
  if (button.disabled) return;
  const mine = turn;
  button.disabled = true;
  try {
    // The answer may land after the person has moved on: only redraw if they haven't.
    const redraw = await work();
    if (mine === turn) redraw?.();
  } catch (err) {
    toast(err.message);
  } finally {
    button.disabled = false;
    if (button.isConnected && document.activeElement === document.body) button.focus({ preventScroll: true });
  }
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Some Telegram webviews have no clipboard API.
    const was = document.activeElement;
    const box = el("textarea", { value: text, readOnly: true });
    document.body.append(box);
    box.select();
    const ok = document.execCommand("copy");
    box.remove();
    was?.focus?.();
    if (!ok) return toast("Nusxa olinmadi. Matnni bosib turib belgilang.");
  }
  tg.HapticFeedback?.notificationOccurred("success");
  toast("Nusxa olindi");
}

// ---- lesson text -----------------------------------------------------------
/** Telegram's own small HTML, rebuilt tag by tag. Anything else becomes plain text. */
const TAGS = { B: "b", STRONG: "b", I: "i", EM: "i", U: "u", S: "s", CODE: "code", BLOCKQUOTE: "blockquote" };
function lessonText(html) {
  const out = el("div", { className: "text" });
  let line = null; // the paragraph being filled; a line break ends it
  const write = (text, wraps) => {
    text.split("\n").forEach((piece, i) => {
      if (i) line = null;
      if (!line && !piece.trim()) return;
      line ??= out.appendChild(el("p"));
      let to = line;
      for (const wrap of wraps) to = to.appendChild(wrap());
      to.append(piece);
    });
  };
  const walk = (from, wraps) => {
    for (const n of from.childNodes) {
      if (n.nodeType === 3) write(n.data, wraps);
      else if (n.nodeName === "PRE") {
        const text = n.textContent.trim();
        line = null;
        out.append(el("div", { className: "copy" }, el("pre", {}, text),
          el("button", { type: "button", onclick: () => copy(text) }, icon("copy"), "Matnni nusxalash")));
      } else if (n.nodeName === "A" && /^https?:/i.test(n.getAttribute("href") ?? "")) {
        const href = n.getAttribute("href");
        walk(n, [...wraps, () => el("a", { href, target: "_blank", rel: "noopener noreferrer" })]);
      } else if (n.nodeType === 1) walk(n, TAGS[n.nodeName] ? [...wraps, () => el(TAGS[n.nodeName])] : wraps);
    }
  };
  walk(new DOMParser().parseFromString(html, "text/html").body, []);
  for (const p of out.querySelectorAll("p")) if (/^\d+\. /.test(p.textContent)) p.className = "step";
  return out;
}

// ---- screens ---------------------------------------------------------------
function setBar(bar) {
  if (bar) app.append(el("div", { className: "bar" }, bar));
  app.classList.toggle("has-bar", Boolean(bar));
}
function draw(nodes, bar) {
  app.replaceChildren(...nodes.filter(Boolean));
  setBar(bar);
  scrollTo(0, 0);
  app.focus({ preventScroll: true });
}

function waiting() {
  const block = (height, width = "100%") => {
    const b = el("div", { className: "sk" });
    b.style.cssText = `height:${height}px;width:${width};margin-bottom:16px`;
    return b;
  };
  draw([el("p", { className: "count", role: "status" }, "Ochilmoqda"), block(38, "55%"), block(236), block(112), block(112)]);
}

function failed(message, retry) {
  draw([
    el("div", { className: "state" }, el("h1", {}, "Ochilmadi"), el("p", { className: "lead" }, message),
      el("button", { className: "btn", type: "button", onclick: retry }, "Qayta urinish")),
  ]);
}

const help = () => el("button", { className: "btn quiet", type: "button", onclick: () => tg.openTelegramLink(HELP) }, icon("chat"), "Savol berish");

function homeScreen() {
  const open = home.courses.filter((c) => c.visible);
  const soon = home.courses.filter((c) => !c.visible);
  draw([
    el("h1", {}, "Kurs"),
    el("p", { className: "lead" }, "Har darsda bitta ish qilasiz va natijasini o'zingiz ko'rasiz."),
    ...open.map((c) => {
      const done = c.lessons.filter((l) => l.done).length;
      const free = c.lessons.filter((l) => l.free).length;
      return el("button", { className: "open", type: "button", onclick: () => go(c.id) },
        picture(c.id),
        el("strong", {}, c.title.replace("avtomatlash", "avtomat\u00adlash")),
        el("span", {}, c.ownerOnly ? "Faqat sizga ko'rinadi" : done ? `${done}/${c.lessons.length} dars bajarildi` : `${free} ta dars bepul`),
        el("span", { className: "go" }, done === c.lessons.length ? "Qayta ko'rish" : done ? "Davom etish" : "Boshlash"));
    }),
    soon.length > 0 && el("h2", {}, open.length ? "Tayyorlanmoqda" : "Hozir tayyorlanmoqda"),
    soon.length > 0 && el("div", { className: "soon" }, ...soon.map(soonRow)),
    el("div", { className: "stack" }, help()),
  ]);
}

function soonRow(c) {
  const told = c.status === "waitlist" || c.status === "waitpaid";
  const button = el("button", { type: "button", "aria-label": `${c.title}: ochilganda xabar bering` }, icon("bell"), "Ochilganda xabar bering");
  button.addEventListener("click", () => press(button, async () => {
    home = await api("wait", { course: c.id });
    toast("Yozib qo'ydik. Ochilganda botga xabar keladi.");
    return route;
  }));
  return el("div", {}, picture(c.id, "pic"), el("div", {}, el("strong", {}, c.title), el("p", {}, c.tagline)),
    told ? el("span", { className: "told" }, icon("check"), "Xabar beramiz") : button);
}

const coverOf = (c, l) => (`${c.id}-${l.slot}` in COVERS ? `${c.id}-${l.slot}` : null);

/** One lesson in the course: a cover with the title under it, or a plain row when it has no cover. */
function lessonButton(c, l) {
  const cover = coverOf(c, l);
  // The owner may open every written lesson, but meets the same closed door on the others.
  const shut = !l.free && c.status !== "approved" && !(l.open && l.ready);
  const state = l.done ? "done" : shut ? "lock" : !l.ready ? "wait" : l.video ? "open" : "text";
  const words = l.done ? "Bajarildi" : shut ? "Yopiq" : !l.ready ? "Tayyorlanmoqda" : l.video ? "Video va matn" : "Matnli dars";
  const name = el("span", {}, el("b", {}, `${l.slot}. ${l.title}`), el("small", {}, cover && l.done && icon("done"), words));
  const onclick = () => {
    if (shut) openSheet(c.id, l.slot);
    else if (!l.ready) toast("Bu dars hali tayyorlanmoqda.");
    else go(c.id, l.slot);
  };
  if (cover) {
    return el("button", { type: "button", onclick },
      el("span", { className: "cover" },
        el("img", { src: `${cover}.webp`, alt: "", width: 960, height: 540 }),
        el("span", { className: "time", "aria-hidden": "true" }, ...(l.video ? [icon("play"), COVERS[cover] || "Video"] : ["Matn"]))),
      name);
  }
  return el("button", { type: "button", onclick },
    el("span", { className: l.done ? "done" : shut ? "shut" : "" }, icon(state)),
    name,
    shut || l.ready ? el("span", { className: "end" }, icon("next")) : null);
}

const lessonBlock = (c, lessons) => {
  const covered = lessons.filter((l) => coverOf(c, l));
  const plain = lessons.filter((l) => !coverOf(c, l));
  return [
    covered.length > 0 && el("div", { className: "videos" }, ...covered.map((l) => lessonButton(c, l))),
    plain.length > 0 && el("div", { className: "list" }, ...plain.map((l) => lessonButton(c, l))),
  ];
};

function courseScreen(c) {
  const done = c.lessons.filter((l) => l.done).length;
  const paid = c.lessons.filter((l) => !l.free);
  const note = (name, text) => el("p", { className: "note" }, icon(name), text);
  const selling = c.onSale && !["approved", "pending"].includes(c.status);
  draw([
    el("h1", {}, c.title),
    el("p", { className: "lead" }, c.tagline),
    el("div", { className: "steps", "aria-hidden": "true" }, ...c.lessons.map((l) => el("i", { className: l.done ? "on" : "" }))),
    el("p", { className: "count" }, `${c.lessons.length} darsdan ${done} tasi bajarildi`),
    c.ownerOnly && note("lock", "Kurs yopiq. Uni hozir faqat siz ko'ryapsiz."),
    c.status === "pending" && note("wait", "Chekingiz tekshirilmoqda. Natija botga keladi."),
    paid.length > 0 && el("h2", {}, "Bepul darslar"),
    ...lessonBlock(c, c.lessons.filter((l) => l.free)),
    paid.length > 0 && el("h2", {}, "To'liq kurs"),
    ...lessonBlock(c, paid),
    el("div", { className: "stack" }, help()),
  ], selling && el("button", { className: "btn", type: "button", onclick: () => openSheet(c.id) }, `To'liq kurs: ${tight(c.price)}`));
  if (place?.id === c.id) scrollTo(0, place.y);
}

// ---- the purchase window ---------------------------------------------------
/** What a closed lesson costs and one thing to do about it. slot = the lesson that was tapped. */
function openSheet(id, slot) {
  const c = home.courses.find((x) => x.id === id);
  const paid = c.lessons.filter((l) => !l.free);
  const tapped = paid.find((l) => l.slot === slot);
  const told = c.status === "waitlist" || c.status === "waitpaid";
  // iPhones before iOS 15.4 have no such window.
  if (!window.HTMLDialogElement) return c.onSale ? go(id, "sotib") : toast("Bu dars to'liq kursda ochiladi.");
  const close = () => sheet?.close();
  const main = (text, onclick) => el("button", { className: "btn", type: "button", onclick }, text);
  let line;
  let button;
  let later = true;
  if (c.status === "pending") {
    line = "Chekingiz tekshirilmoqda. Natija botga keladi.";
    button = main("Tushunarli", close);
    later = false;
  } else if (c.onSale) {
    line = "Bir marta to'laysiz, hamma darslar ochiladi.";
    button = main("Sotib olish", () => {
      close();
      go(id, "sotib");
    });
  } else if (told) {
    line = "Yozib qo'ydik. Sotuv ochilganda botga xabar keladi.";
    button = main("Tushunarli", close);
    later = false;
  } else {
    line = "Sotuv hali ochilmagan. Ochilganda botga yozamiz.";
    button = main("Ochilganda xabar bering", () => press(button, async () => {
      home = await api("wait", { course: id });
      if (sheet) openSheet(id, slot); // the same window, now with the promise kept
    }));
  }
  const body = [
    el("h2", { id: "sheet-title" }, tapped ? "Bu dars to'liq kursda" : "To'liq kurs"),
    el("p", { className: "lead" }, `Ichida ${paid.length} ta dars:`),
    el("ul", {}, ...paid.map((l) => el("li", { className: l === tapped ? "tapped" : "" }, icon("check"), l.title))),
    el("p", { className: "price" }, el("span", {}, "Narxi"), el("b", {}, c.price ? tight(c.price) : "Tez orada aytamiz")),
    el("p", { className: "lead", role: "status" }, line),
    el("div", { className: "stack" }, button, later && el("button", { className: "btn quiet", type: "button", onclick: close }, "Hozir emas")),
  ];
  if (sheet) {
    sheet.replaceChildren(...body);
    button.focus({ preventScroll: true });
    return;
  }
  const box = el("dialog", { className: "sheet", "aria-labelledby": "sheet-title", onclick: (e) => e.target === box && close() }, ...body);
  box.addEventListener("close", () => {
    sheet = null;
    document.body.append(toastBox);
    box.remove();
    backButton();
  });
  document.body.append(box);
  sheet = box;
  box.showModal();
  box.scrollTop = 0; // focusing the button may have scrolled a long list
  backButton();
}

async function lessonScreen(c, slot) {
  const mine = ++turn;
  const known = c.lessons.find((x) => x.slot === slot);
  const cover = known && coverOf(c, known);
  // The player is on the page before the server answers: phones only let a video
  // start by itself inside the tap that asked for it.
  const player = known?.src && el("video", {
    src: known.src, poster: cover ? `${cover}.webp` : "", controls: true, playsInline: true, preload: "metadata", "aria-label": `${known.title}: dars videosi`,
  });
  const rest = el("div", {}, el("p", { className: "count", role: "status" }, "Matn ochilmoqda"), ...[80, 220].map((height) => {
    const block = el("div", { className: "sk" });
    block.style.cssText = `height:${height}px;margin-top:16px`;
    return block;
  }));
  draw([player, el("h1", {}, known?.title ?? "Dars"), rest]);
  player?.play()?.catch(() => {}); // refused: the cover and the play button stay
  let l;
  try {
    l = await api("lesson", { course: c.id, slot });
  } catch (err) {
    if (mine !== turn) return;
    if (!player) return failed(err.message, route);
    rest.replaceChildren(el("p", { className: "lead" }, err.message),
      el("div", { className: "stack" }, el("button", { className: "btn quiet", type: "button", onclick: route }, "Qayta urinish")));
    return;
  }
  if (mine !== turn) return;
  const after = c.lessons.find((x) => x.slot > slot && x.open && x.ready);
  const button = el("button", { className: "btn", type: "button" }, ...(known?.done ? [after ? "Keyingi dars" : "Darslarga qaytish"] : [icon("check"), "Bajardim"]));
  button.addEventListener("click", () => press(button, async () => {
    if (!known?.done) {
      home = await api("done", { course: c.id, slot });
      tg.HapticFeedback?.notificationOccurred("success");
      toast(after ? "Barakalla! Endi keyingi dars." : "Barakalla! Dars bajarildi.");
    }
    return () => go(c.id, after?.slot, true);
  }));
  const inChat = l.chatVideo && el("button", { className: "btn quiet", type: "button" }, icon("play"), "Videoni botda ko'rish");
  if (inChat) inChat.addEventListener("click", () => press(inChat, async () => {
    await api("video", { course: c.id, slot });
    toast("Video botga yuborildi. Ilovani yopsangiz ko'rinadi.");
  }));
  const guide = l.pdf && el("button", { className: "btn quiet", type: "button" }, icon("pdf"), "PDF qo'llanmani olish");
  if (guide) guide.addEventListener("click", () => press(guide, async () => {
    await api("pdf", { course: c.id, slot });
    toast("Qo'llanma botga yuborildi. Ilovani yopsangiz ko'rinadi.");
  }));
  const extras = [inChat, guide].filter(Boolean);
  // Filled in place: redrawing the page would stop a video that is already playing.
  rest.replaceChildren(...[extras.length > 0 && el("div", { className: "stack" }, ...extras), l.body && lessonText(l.body)].filter(Boolean));
  setBar(button);
}

async function buyScreen(c) {
  const mine = ++turn;
  waiting();
  let p;
  try {
    p = await api("buy", { course: c.id });
  } catch (err) {
    if (mine === turn) failed(err.message, () => go(c.id, undefined, true));
    return;
  }
  if (mine !== turn) return;
  draw([
    el("h1", {}, "To'liq kurs"),
    el("p", { className: "lead" }, `${p.title}. Narxi: ${tight(p.price)}.`),
    el("button", { className: "card-no", type: "button", onclick: () => copy(p.card) },
      el("span", {}, "Karta raqami"), el("b", {}, p.card), el("em", {}, icon("copy"), "Nusxalash")),
    el("ol", { className: "how" },
      el("li", {}, "Shu kartaga pul o'tkazing."),
      el("li", {}, "Chekni rasm yoki PDF qilib botga yuboring."),
      el("li", {}, "Saidburxon chekni ko'radi. Tasdiqlagach darslar ochiladi va botga xabar keladi.")),
    !p.told && el("p", { className: "note" }, icon("chat"), "Karta raqamini botga yubora olmadim. Shu yerdan nusxalab oling."),
  ], el("button", { className: "btn", type: "button", onclick: () => tg.close() }, "Botga qaytib, chek yuborish"));
}

// ---- moving between screens ------------------------------------------------
/** #bot, #bot/2, #bot/sotib. replace = the screen just left should not come back on "back". */
function go(course, part, replace = false) {
  const hash = `#${[course, part].filter(Boolean).join("/")}`;
  const [from, inside] = location.hash.slice(1).split("/");
  if (from && !inside) place = { id: from, y: scrollY };
  // Drawn at once, not on "hashchange": a lesson's video has to start inside the tap.
  history[replace ? "replaceState" : "pushState"](null, "", hash);
  route();
}
function up() {
  if (sheet) return sheet.close();
  const [course, part] = location.hash.slice(1).split("/");
  history.replaceState(null, "", part ? `#${course}` : "#");
  route();
}
/** With one course open there is nothing to choose: the app starts inside it. */
function onlyCourse() {
  const open = home.courses.filter((c) => c.visible && !c.ownerOnly);
  return open.length === 1 ? open[0] : null;
}
function backButton() {
  const [id, part] = location.hash.slice(1).split("/");
  const start = !id || (!part && id === onlyCourse()?.id);
  if (sheet || !start) tg.BackButton?.show();
  else tg.BackButton?.hide();
}
function route() {
  turn++;
  if (!home) return;
  sheet?.close();
  const at = () => location.hash.slice(1).split("/");
  let [id, part] = at();
  if (!home.courses.some((c) => c.id === id && c.visible)) {
    history.replaceState(null, "", `#${onlyCourse()?.id ?? ""}`);
    [id, part] = at();
  }
  const course = home.courses.find((c) => c.id === id && c.visible);
  backButton();
  if (!course) {
    place = null;
    return homeScreen();
  }
  if (part === "sotib") return buyScreen(course);
  if (Number(part)) return lessonScreen(course, Number(part));
  courseScreen(course);
}

async function load() {
  waiting();
  try {
    home = await api("home");
  } catch (err) {
    return failed(err.message, load);
  }
  route();
}

function theme() {
  document.documentElement.dataset.theme = tg.colorScheme === "dark" ? "dark" : "light";
  // Older Telegram apps refuse a hex colour here; the page works without it.
  const paper = getComputedStyle(document.documentElement).getPropertyValue("--paper").trim();
  for (const set of ["setHeaderColor", "setBackgroundColor", "setBottomBarColor"]) {
    try {
      tg[set]?.(paper);
    } catch {}
  }
}

if (tg?.initData) {
  // Telegram puts its own launch data in the hash; it is read by now.
  if (!/^#(\w{2,8})?(\/\w+)?$/.test(location.hash)) history.replaceState(null, "", "#");
  tg.ready();
  tg.expand();
  theme();
  tg.onEvent("themeChanged", theme);
  tg.BackButton?.onClick(up);
  addEventListener("hashchange", route);
  load();
} else {
  document.documentElement.dataset.theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  draw([
    el("div", { className: "state" }, el("h1", {}, "Kurs Telegram botda ochiladi"),
      el("p", { className: "lead" }, "Darslar va natijangiz sizning Telegram akkauntingizga bog'lanadi."),
      el("a", { className: "btn", href: BOT }, "Botni ochish")),
  ]);
}
