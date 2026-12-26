import sadiprimeShot from "@/assets/projects/sadiprime.webp";
import dliShot from "@/assets/projects/dli.webp";
import hisobimShot from "@/assets/projects/hisobim.webp";
import primeOsShot from "@/assets/projects/prime-os.webp";
import sahnaStudioShot from "@/assets/projects/sahna-studio.webp";
import portfolioKursShot from "@/assets/projects/portfolio-kurs.webp";
import hisobimHero from "@/assets/projects/gallery/hisobim-hero.webp";
import hisobimPanel from "@/assets/projects/gallery/hisobim-panel.webp";
import hisobimNarx from "@/assets/projects/gallery/hisobim-narx.webp";
import primeHero from "@/assets/projects/gallery/prime-hero.webp";
import primeAgent from "@/assets/projects/gallery/prime-agent.webp";
import sahnaApp from "@/assets/projects/gallery/sahna-app.webp";
import primeKun from "@/assets/projects/gallery/prime-kun.webp";
import primeEkotizim from "@/assets/projects/gallery/prime-ekotizim.webp";
import dliCatalog from "@/assets/projects/gallery/dli-catalog.webp";
import primeVideo from "@/assets/capabilities/prime-video.webp";
import smmShot from "@/assets/capabilities/smm.webp";
import dliSmm from "@/assets/projects/gallery/dli-adm-ads-content.webp";

/**
 * Project data — sourced from the actual repositories, not marketing copy.
 * `shot` points at a screenshot in src/assets/projects; when it is null the
 * panel falls back to its typographic composition.
 */
export type Project = {
  id: string;
  index: string;
  title: string;
  /** Second line of the display title, when the name breaks across two lines. */
  titleAlt?: string;
  category: string;
  summary: string;
  detail: string;
  /** What the product is and what it does, in plain words (Capabilities.tsx). */
  what: string;
  does: string[];
  tech: string[];
  /** Telegram username (no @) of the project's own bot, when it has one. */
  bot?: string;
  site?: string;
  /** Route on this site, for a project a visitor can open and operate here. */
  demo?: string;
  shot?: string | null;
  /**
   * True when `shot` is a drawn poster rather than a real screenshot. The
   * home page shows posters in grey tones, so only real screens carry colour.
   */
  poster?: boolean;
  /** Real screens of the product (1200×675), shown in the open card. */
  gallery?: { src: string; alt: string }[];
  /**
   * The product's own promo videos, as files in public/ (paths go through
   * asset()). `vertical` marks 9:16 reels.
   */
  videos?: { src: string; poster: string; title: string; vertical?: boolean }[];
  /**
   * The product's own prices, copied from its repository (price constants,
   * landing page or plan server defaults). Never invented here.
   */
  pricing?: {
    plans: { name: string; price: string; note?: string }[];
    note?: string;
  };
};

export const PROJECTS: Project[] = [
  {
    id: "sadiprime",
    index: "01",
    title: "SADIPRIME",
    category: "AI SaaS / Education",
    summary: "O'quv markazlari uchun AI-quvvatli boshqaruv platformasi.",
    detail:
      "Ko'p-tenantli CRM: o'qituvchilar, guruhlar, o'quvchilar, davomat, to'lov davrlari va obunalarni boshqaruvchi super-admin paneli. Ishlab turgan mahsulot: sadiprime-tizim.uz.",
    what: "O'quv markazini boshqaradigan tizim.",
    does: [
      "O'qituvchi, guruh va o'quvchilarni bitta joyda yuritadi",
      "Davomatni belgilaydi",
      "To'lov davrlarini hisoblab boradi",
      "Bir nechta markazni bitta paneldan boshqaradi",
    ],
    tech: [
      "TanStack Start",
      "TypeScript",
      "PostgreSQL",
      "Cloudflare",
      "Docker",
    ],
    bot: "sadiprimebot",
    site: "https://sadiprime-tizim.uz",
    shot: sadiprimeShot,
    pricing: {
      plans: [
        {
          name: "Starter",
          price: "299 000 so'm / oy",
          note: "100 tagacha o'quvchi",
        },
        {
          name: "Professional",
          price: "599 000 so'm / oy",
          note: "500 tagacha o'quvchi, AI tahlil",
        },
        {
          name: "Enterprise",
          price: "1 199 000 so'm / oy",
          note: "Cheksiz o'quvchi, Telegram bot",
        },
      ],
      note: "Har bir tarifda 14 kun bepul sinov, karta so'ralmaydi. Yillik to'lovda 20% arzon.",
    },
  },
  {
    id: "dli",
    index: "02",
    title: "DLI",
    titleAlt: "SHOP",
    category: "E-Commerce",
    summary:
      "Telegram ichidagi to'liq do'kon: katalog, tayyor looklar, to'lov va AI SMM admin.",
    detail:
      "Xaridor ilova o'rnatmaydi: botni ochadi va katalog, qidiruv, filtrlar, chegirmalar shu yerda. \"Look\" tizimi butun kiyim to'plamini bitta tugmada savatga qo'shadi. Buyurtma, kargo va to'lov cheki operator botga keladi, Click yoki Payme bilan to'lanadi. Admin panelida AI SMM bor: mahsulot suratidan kartochka yaratadi, Telegram, Instagram va Reels uchun post yozadi, kontent reja va joylash jadvalini tuzadi.",
    what: "Telegram ichida ishlaydigan kiyim do'koni.",
    does: [
      "Katalog, qidiruv va chegirmalarni ko'rsatadi",
      "Tayyor to'plamni bitta tugmada savatga qo'shadi",
      "Click yoki Payme orqali to'lov oladi",
      "Buyurtma va chekni operatorga yuboradi",
      "Mahsulot suratidan kartochka va post yozadi",
    ],
    tech: [
      "Telegram Mini App",
      "FastAPI",
      "Supabase",
      "Gemini AI",
      "Click / Payme",
    ],
    bot: "Dli_shinebot",
    shot: dliShot,
    gallery: [
      { src: dliCatalog, alt: "Dili Shop: bosh sahifa, katalog va mahsulot" },
      { src: dliSmm, alt: "Dili Shop: tayyor look, admin panel va AI SMM" },
      { src: smmShot, alt: "AI SMM: kontent yaratish, strategiya va kalendar" },
    ],
  },
  {
    id: "hisobim",
    index: "03",
    title: "HISOBIM",
    category: "Moliya / Hisob-kitob",
    summary:
      "Telegram'dagi AI shaxsiy buxgalter: ovoz yoki matn bilan yozasiz, hisobni o'zi yuritadi.",
    detail:
      "\"Taksiga 25 ming, ovqatga 48 ming ketdi, mijozdan 900 ming oldim\": bitta xabardan uchta alohida tranzaksiya. AI faqat o'zbekcha nutqni tuzilmaga aylantiradi; balans, foyda va qarz qoldiqlari backend va PostgreSQL'da aniq matematika bilan hisoblanadi, UZS va USD hech qachon aralashmaydi. Qarzlar, tabiiy tilda tuzatish, audit jurnali, Markaziy bank kursi bilan Telegram Mini App va o'rnatiladigan PWA.",
    what: "Telegramdagi shaxsiy buxgalteringiz.",
    does: [
      "Aytgan gapingizdan kirim va chiqimni yozadi",
      "Balans va foydani hisoblaydi",
      "Kim kimdan qarz ekanini eslab turadi",
      "So'm va dollarni alohida yuritadi",
    ],
    tech: [
      "TypeScript",
      "Hono",
      "grammY",
      "React",
      "Supabase PostgreSQL",
      "Whisper",
      "Telegram Mini App",
      "PWA",
    ],
    bot: "Hisobimaibot",
    site: "https://hisobimai.uz",
    shot: hisobimShot,
    gallery: [
      { src: hisobimHero, alt: "HISOBIM sayti: bosh ekran" },
      {
        src: hisobimPanel,
        alt: "HISOBIM paneli: balans, xarajatlar va qarzlar",
      },
      { src: hisobimNarx, alt: "HISOBIM narxlari" },
    ],
    videos: [
      {
        src: "videos/hisobim-01-target.mp4",
        poster: "videos/hisobim-01-target.jpg",
        title: "Pulingiz izsiz ketadi",
        vertical: true,
      },
      {
        src: "videos/hisobim-03-qarz.mp4",
        poster: "videos/hisobim-03-qarz.jpg",
        title: "Qarz. Lekin kim?",
        vertical: true,
      },
      {
        src: "videos/hisobim-04-chek.mp4",
        poster: "videos/hisobim-04-chek.jpg",
        title: "Chek cho'ntakda qoldi",
        vertical: true,
      },
    ],
    pricing: {
      plans: [
        { name: "Bepul", price: "0 so'm", note: "Kunlik kichik limit bilan" },
        { name: "Pro", price: "15 000 so'm / oy", note: "Yiliga 135 000 so'm" },
        {
          name: "Premium",
          price: "30 000 so'm / oy",
          note: "Yiliga 270 000 so'm, biznes uchun",
        },
      ],
      note: "Har bir yangi foydalanuvchiga 7 kun bepul Pro.",
    },
  },
  {
    id: "sahna-studio",
    index: "04",
    title: "SAHNA",
    titleAlt: "STUDIO",
    category: "Studio / Kreativ loyiha",
    summary:
      "Google Flow uchun Chrome kengaytmasi: AI video promptlarini navbat bilan ishlatadigan studiya paneli.",
    detail:
      "Brauzer yon panelida ishlaydi: promptlar ro'yxati navbatga qo'yiladi va Flow'da birma-bir bajariladi, tayyor media galereyaga yig'iladi va yuklab olinadi. AI yordamchi promptlarni yozib beradi: OpenAI, Gemini yoki OpenRouter kaliti bilan, ruxsat faqat kerak bo'lganda so'raladi. Ovozli boshqaruv, Excel'dan prompt import va video montaj bo'limi bor.",
    what: "Google Flow'da videolarni navbat bilan yaratadigan Chrome kengaytmasi.",
    does: [
      "Promptlarni navbatga qo'yib, birma-bir bajaradi",
      "Promptni AI bilan yozib beradi",
      "Tayyor videolarni galereyaga yig'adi",
      "Ovoz bilan boshqariladi, Excel'dan prompt oladi",
    ],
    tech: [
      "Chrome Extension (MV3)",
      "JavaScript",
      "Side Panel API",
      "OpenAI / Gemini / OpenRouter",
      "Web Speech",
      "SheetJS",
    ],
    shot: sahnaStudioShot,
    gallery: [
      {
        src: sahnaApp,
        alt: "Sahna Studio ish paneli: prompt yaratish va navbat",
      },
    ],
    pricing: {
      plans: [
        {
          name: "Free",
          price: "0 so'm",
          note: "Prompt navbati, galereya, ovozli boshqaruv",
        },
      ],
      note: "AI uchun o'zingizning OpenAI, Gemini yoki OpenRouter kalitingiz ishlatiladi. Studio Pro tarifi tayyorlanmoqda.",
    },
  },
  {
    id: "prime-os",
    index: "05",
    title: "PRIME OS",
    category: "AI / Operatsion tizim",
    summary:
      "Chatbot emas, AI operatsion tizim: bitta buyruq bilan rejalaydi, agentlar bilan bajaradi va natijani tekshiradi.",
    detail:
      "Kompyuterda ishlaydigan AI operatsion tizim: ovoz yoki matn bilan, o'zbek, rus va ingliz tilida buyruq berasiz. PRIME buyruqni tushunadi, reja tuzadi, kerakli AI model va agentlarni ishga soladi, keyin natijani dalil bilan tekshiradi. 25 dan ortiq tayyor agent (kotib, savdogar, hisobchi, kontentchi, tadqiqotchi), kompaniya uchun video va Reels tayyorlab, tasdiqdan keyin Instagram va YouTube'ga joylaydi. Telegram, brauzer va fayllar bilan ishlaydi, Obsidian qaydlarida ikkinchi miya. Yuborish, o'chirish va to'lovdan oldin har safar so'raydi, har amal jurnalga yoziladi. Windows, macOS va Linux'da.",
    what: "Biznesingizni tizimlashtiradigan shaxsiy AI yordamchi.",
    does: [
      "Video va Reels tayyorlaydi: ssenariy, ovoz, montaj",
      "Siz «ha» desangiz, Instagram va YouTube'ga joylaydi",
      "Kun rejasini tuzadi, mijozga javob tayyorlaydi",
      "Bitta buyruqdan butun ishni bajaradi va tekshiradi",
      "Yuborish va to'lovdan oldin sizdan so'raydi",
    ],
    tech: [
      "Python",
      "JavaScript",
      "Claude / Gemini",
      "Chrome Extension",
      "Telegram",
      "Obsidian",
    ],
    site: "https://primeos.uz",
    shot: primeOsShot,
    gallery: [
      {
        src: primeKun,
        alt: "PRIME: ertalabdan kechgacha siz o'rningizda ishlaydi",
      },
      {
        src: primeVideo,
        alt: "PRIME SMM paneli: tayyor video Instagram va YouTube'ga joylash uchun tasdiq kutyapti",
      },
      {
        src: primeEkotizim,
        alt: "PRIME ulanishlari: Telegram, Instagram, YouTube, Google",
      },
      { src: primeAgent, alt: "PRIME agentlari jamoasi" },
      { src: primeHero, alt: "primeos.uz: bosh ekran" },
    ],
    videos: [
      {
        src: "videos/prime-os-720.mp4",
        poster: "videos/prime-os.jpg",
        title: "70 soniyada PRIME qanday ishlaydi",
      },
    ],
    pricing: {
      plans: [
        {
          name: "O'rnatish",
          price: "$330 bir marta",
          note: "Biznesingizga borib o'rnatamiz, 3 jarayon va o'qitish",
        },
        {
          name: "PRIME CORE",
          price: "$49 / oy",
          note: "1 kompyuter, 1x quvvat",
        },
        {
          name: "PRIME ADVANCED",
          price: "$199 / oy",
          note: "2 kompyuter, 5x quvvat",
        },
        {
          name: "PRIME SIGNATURE",
          price: "$399 / oy",
          note: "3 kompyuter, 10x quvvat",
        },
      ],
      note: "Imkoniyatlar hamma tarifda bir xil, farq quvvatda. So'mda: CORE 590 000, o'rnatish 4 000 000 so'm.",
    },
  },
  {
    id: "portfolio",
    index: "06",
    title: "PORTFOLIO",
    titleAlt: "VA KURS",
    category: "Sayt + bot + kurs",
    summary:
      "Shaxsiy sayt, AI yordamchi bot va bot ichida sotiladigan kurs: bitta tizim.",
    detail:
      "Siz hozir shu saytdasiz: xizmatlar, narxlar va ishlar bir joyda. @Xojasoipovbot mijozning savoliga AI bilan javob beradi va arizani egasiga yetkazadi. Bot ichida kurslar ilovasi bor: \"Claude bilan bot va sayt\" kursi, 8 dars, video va PDF qo'llanmalar bilan, birinchi 3 tasi bepul. To'lov chekini egasi tasdiqlagandan keyingina darslar ochiladi: bot hech qachon o'zi \"to'landi\" demaydi. Kursning o'zi vibe coding'ni o'rgatadi: kod yozmasdan, Claude bilan sahifa va bot qurish.",
    what: "Shaxsiy sayt, AI bot va onlayn kurs: bitta tizim.",
    does: [
      "Sayt xizmat, narx va ishlarni ko'rsatadi",
      "Bot mijoz savoliga AI bilan javob beradi",
      "Arizani to'g'ridan-to'g'ri menga yetkazadi",
      "Kurs Claude bilan sayt va bot qurishni o'rgatadi",
    ],
    tech: [
      "TanStack Start",
      "React",
      "TypeScript",
      "grammY",
      "Gemini",
      "Supabase Edge Functions",
      "Telegram Mini App",
    ],
    bot: "Xojasoipovbot",
    shot: portfolioKursShot,
    pricing: {
      plans: [
        {
          name: "Birinchi 3 dars",
          price: "Bepul",
          note: "Sahifa, bot va tekshirish",
        },
      ],
      note: "To'liq kurs narxi botda e'lon qilinadi.",
    },
  },
];
