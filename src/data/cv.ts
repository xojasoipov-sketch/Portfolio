/**
 * CV content.
 *
 * Every fact here traces back to something already published on this site or
 * in the bot's approved knowledge base (src/data/projects.ts,
 * bot/src/ai/knowledgeData.ts). Nothing is invented: there is deliberately no
 * fabricated employment history, no invented dates, and no "N years of
 * experience" claim, because none of that is on record anywhere. A
 * project-led CV is the honest shape for a freelance developer, and it is
 * also the shape a client actually reads.
 */

export const CV_PROFILE = {
  name: "Saidburxon Xojasoipov",
  title: "Full-stack dasturchi va AI-yechimlar mutaxassisi",
  founder: "PRIME OS va HISOBIM asoschisi",
  location: "Toshkent, O'zbekiston",
  email: "xojasoipov@gmail.com",
  phone: "+998 88 555 66 04",
  telegram: "@xojasoipov",
  linkedin: "linkedin.com/in/saidburxon-xojasoipov-411991432",
  // No web address on purpose. The only host this site currently has is the
  // code-hosting URL, which carries the owner's account name -- that name is
  // closed information the bot is explicitly instructed never to reveal
  // (bot/src/ai/systemPrompt.ts), so printing it on the CV would be the site
  // leaking what the bot guards. Restore a `site` field once a neutral domain exists.
  summary:
    "Biznesga kunda ishlaydigan mahsulotlar quraman: AI agentlar, CRM, Telegram ilovalar va avtomatlashtirish. Har ish muammoni audit qilishdan boshlanadi va ishga tushirish bilan tugaydi.",
} as const;

export interface CvProject {
  /** Matches Project.id in projects.ts, which owns the picture and tech. */
  id: string;
  title: string;
  role: string;
  points: string[];
  link?: string;
}

/** Selected work: the same projects the site shows, condensed. */
export const CV_PROJECTS: CvProject[] = [
  {
    id: "prime-os",
    title: "PRIME OS",
    role: "O'zbek tilidagi AI operatsion tizim",
    points: [
      "Bitta buyruqni rejalaydi, 25+ agent bilan bajaradi, natijani tekshiradi",
      "O'zbek, rus va ingliz tilida, ovoz bilan ishlaydi",
      "Muhim amaldan oldin tasdiq so'raydi, har amal jurnalga yoziladi",
    ],
    link: "primeos.uz",
  },
  {
    id: "hisobim",
    title: "HISOBIM AI",
    role: "Telegram'dagi AI buxgalter",
    points: [
      "Ovozli xabardan kirim, chiqim va qarzlarni ajratadi",
      "Hisobni AI emas, backend va PostgreSQL aniq sanaydi",
      "Telegram Mini App va o'rnatiladigan ilova (PWA)",
    ],
    link: "hisobimai.uz",
  },
  {
    id: "sadiprime",
    title: "SadiPrime",
    role: "O'quv markazlari uchun CRM",
    points: [
      "O'qituvchi, guruh, o'quvchi, davomat va to'lovlar bir joyda",
      "Ko'p markazli tizim: har markaz ma'lumoti alohida",
      "Obunalar uchun super-admin paneli",
    ],
    link: "sadiprime-tizim.uz",
  },
  {
    id: "dli",
    title: "DLI Shop",
    role: "Telegram ichidagi do'kon",
    points: [
      "Katalog, filtr, tayyor looklar, savat va buyurtma",
      "Buyurtma va to'lov cheki operator botga keladi",
      "AI SMM admin: post, Reels matni va kontent reja",
    ],
    link: "t.me/Dli_shinebot",
  },
  {
    id: "sahna-studio",
    title: "Sahna Studio",
    role: "Google Flow uchun Chrome kengaytma",
    points: [
      "Video promptlarni navbat bilan o'zi yuboradi",
      "Chiqmagan sahnani avtomatik qayta yuboradi",
    ],
  },
  {
    id: "portfolio",
    title: "Portfolio va kurs",
    role: "Sayt, AI bot va kurs mini-ilovasi",
    points: [
      "Mijozga javob beradigan Telegram bot",
      "Bot ichida 8 darslik kurs",
    ],
    link: "t.me/Xojasoipovbot",
  },
];

export interface CvSkillGroup {
  group: string;
  items: string[];
}

export const CV_SKILLS: CvSkillGroup[] = [
  {
    group: "Frontend",
    items: ["React", "Next.js", "TanStack Start", "TypeScript", "Tailwind CSS"],
  },
  {
    group: "Backend",
    items: ["Node.js", "Python", "FastAPI", "Hono", "REST API"],
  },
  {
    group: "Ma'lumotlar bazasi",
    items: ["PostgreSQL", "Supabase", "MongoDB", "Redis", "pgvector"],
  },
  {
    group: "AI",
    items: [
      "LLM API integratsiya",
      "AI agentlar",
      "Multi-provider routing",
      "Ollama",
    ],
  },
  {
    group: "Infratuzilma",
    items: ["Docker", "Cloudflare Workers", "Vercel", "Railway", "Hetzner"],
  },
  {
    group: "Telegram",
    items: ["Bot API", "Mini App", "Webhook arxitektura", "grammY"],
  },
];
