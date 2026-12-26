/**
 * Identity facts the deployed bot imports directly: PROJECTS for /post and
 * CONTACT for the contact reply.
 *
 * The rest of the knowledge base -- catalogue, packages, terms, FAQ -- lives
 * in knowledgeSeed.ts, which seedKnowledge.ts upserts into
 * xbot_knowledge_items. The agent reads that table at runtime, so shipping a
 * second copy inside the edge function duplicated the source of truth, and
 * meant a pricing edit could be live in one place and stale in the other.
 * Nothing here is invented; it mirrors the portfolio site.
 */

export const PROFILE = {
  name: "Saidburxon Xojasoipov",
  title: "Full-stack Developer & AI Solutions Developer",
  tagline: "Bizneslarni raqamli raqobatda yetakchi qilaman",
  location: "Toshkent, O'zbekiston",
  bio:
    "Men — to'liq stack (frontend, backend, mobil) dasturchiman. So'nggi yillarda asosiy yo'nalishim — " +
    "sun'iy intellekt bilan integratsiya qilingan tizimlar: AI mijozlarga xizmat botlari, ko'p-provayderli AI " +
    "infratuzilma, avtomatlashtirilgan SMM tizimlari " +
    "va CRM'lar. Zamonaviy AI-yordamchi vositalar bilan ishlaganim uchun loyihalarni an'anaviy agentliklarga " +
    "nisbatan sezilarli tezroq yetkazib bera olaman.",
  principle: "Ishimning yadrosi — avval chuqur audit, keyin aniq yechim. Har bir taklif taxmin emas, real tekshiruv natijasiga asoslanadi.",
} as const;

/** Real project data — mirrors src/data/projects.ts in the portfolio site. */
export const PROJECTS = [
  {
    key: "sadiprime",
    title: "SadiPrime",
    category: "AI SaaS / Education",
    summary: "O'quv markazlari uchun AI-quvvatli boshqaruv platformasi.",
    detail: "Ko'p-tenantli CRM: o'qituvchilar, guruhlar, o'quvchilar, davomat, to'lov davrlari va obunalar. Ishlab turgan mahsulot: sadiprime-tizim.uz",
    tech: ["TanStack Start", "TypeScript", "PostgreSQL", "Cloudflare", "Docker"],
  },
  {
    key: "dli",
    title: "DLI Shop",
    category: "E-Commerce",
    summary: "To'liq e-commerce platformasi va unga ulangan Telegram do'koni.",
    detail: "Katalog, qidiruv, narx oralig'i va saralash filtrlari; JWT autentifikatsiya, ko'p tilli interfeys va admin dashboard.",
    tech: ["React", "FastAPI", "MongoDB", "Telegram Mini App", "JWT", "i18n"],
  },
  {
    key: "hisobim",
    title: "Hisobim",
    category: "AI Moliya / Telegram",
    summary: "O'zbekcha ovozli xabarni tushunadigan Telegram buxgalter va Mini App.",
    detail: "Bitta ovozli xabardan bir nechta tranzaksiya ajraladi. AI faqat gapni strukturaga soladi; balans, sof foyda va valyuta hisobini backend bilan PostgreSQL deterministik sanaydi, so'm bilan dollar aralashmaydi. Qarz berish-qaytarish, tabiiy tilda tuzatish va audit jurnali bor. Mini App va PWA dashboard, Markaziy bank kursi, push-bildirishnoma. Bot: @Hisobimaibot",
    tech: ["TypeScript", "Hono", "grammY", "Supabase PostgreSQL", "React", "Whisper STT", "Railway"],
  },
  {
    key: "prime-os",
    title: "PRIME OS",
    category: "AI / Operatsion tizim",
    summary: "Chatbot emas, AI operatsion tizim: bitta buyruq bilan rejalaydi, bajaradi va natijani tekshiradi.",
    detail: "Kompyuterda ishlaydi: ovoz yoki matn bilan buyruq berasiz, PRIME reja tuzadi, kerakli AI model va agentlarni ishga soladi. Telegram, brauzer va fayllar bilan ishlaydi. Sayt: primeos.uz",
    tech: ["Python", "JavaScript", "Claude", "Chrome Extension", "Telegram"],
  },
  {
    key: "sahna-studio",
    title: "Sahna Studio",
    category: "Chrome kengaytma / AI video",
    summary: "Google Flow uchun yon panel — sahnalar navbat bilan yaratiladi.",
    detail: "Promptlarni ro'yxatga yig'ib yoki XLSX'dan import qilib navbatga qo'yadi: to'xtatish, davom ettirish, chiqmagan sahnani avtomatik qayta yuborish. Prompt ustaxonasi, media galereya, tezkor montaj va ovoz bilan boshqaruv. AI uchun foydalanuvchining o'z OpenAI, Gemini yoki OpenRouter kaliti ulanadi; promptlar qurilmada qoladi, oraliq server yo'q.",
    tech: ["Chrome MV3", "Side Panel API", "JavaScript", "Service Worker", "Web Speech API", "SheetJS"],
  },
] as const;

export const CONTACT = {
  email: "xojasoipov@gmail.com",
  telegram: "@xojasoipov",
} as const;
