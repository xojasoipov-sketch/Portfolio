-- Courses inside @Xojasoipovbot. RLS on with no policies, like every xbot_*
-- table: only the edge function's service-role key reads or writes them.

create table if not exists public.xbot_courses (
  id text primary key check (id ~ '^[a-z]{2,8}$'),
  title text not null,
  tagline text not null default '',
  sort int not null default 0,
  published boolean not null default false,
  price text,
  created_at timestamptz not null default now()
);

create table if not exists public.xbot_course_lessons (
  course_id text not null references public.xbot_courses(id) on delete cascade,
  slot int not null check (slot between 1 and 99),
  title text not null,
  body text not null default '',
  is_free boolean not null default false,
  video text,
  primary key (course_id, slot)
);

create table if not exists public.xbot_course_members (
  user_id uuid not null references public.xbot_users(id) on delete cascade,
  course_id text not null references public.xbot_courses(id) on delete cascade,
  telegram_user_id bigint not null,
  status text not null default 'none'
    check (status in ('none', 'waitlist', 'waitpaid', 'awaiting', 'pending', 'approved', 'rejected')),
  price text,
  attempt int not null default 0,
  receipt_file_id text,
  receipt_unique_id text,
  decided_by bigint,
  decided_at timestamptz,
  done int[] not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (user_id, course_id)
);
create index if not exists xbot_course_members_status on public.xbot_course_members (course_id, status);
create index if not exists xbot_course_members_receipt on public.xbot_course_members (receipt_unique_id);

alter table public.xbot_courses enable row level security;
alter table public.xbot_course_lessons enable row level security;
alter table public.xbot_course_members enable row level security;

insert into public.xbot_courses (id, title, tagline, sort) values
  ('bot', 'Claude bilan bot va sayt', 'Kod yozmasdan o''z sahifangiz va Telegram botingizni qurasiz.', 1),
  ('reels', 'AI bilan reels va motion video', 'Kamerasiz video: g''oya, ovoz va montaj.', 2),
  ('youtube', 'YouTube yuritish', 'Kanal, mavzu, muqova va video rejasi.', 3),
  ('insta', 'Instagramni avtomatlashtirish', 'Izohga avtomatik javob va post jadvali.', 4)
on conflict (id) do nothing;

insert into public.xbot_course_lessons (course_id, slot, title, is_free, body) values
('bot', 1, 'Birinchi sahifangiz', true,
'Natija: do''stingizga yuborsa bo''ladigan havola.

1. claude.ai ga kiring. Bepul tarif yetadi.
2. Pastdagi matnni nusxalang, [ ] ichini o''zingiznikiga almashtiring va yuboring. Mahsulot suratingiz bo''lsa, qo''shib yuboring.
3. Sahifa chiqqach narxlarni o''qib chiqing va telefonda oching. Yoqmagan joyini oddiy gap bilan ayting.
4. Publish yoki Share tugmasini bosing va havolani oling.
5. Bepul hisobda bu tugma chiqmasa: sahifani index.html fayl qilib yuklab oling, bitta papkaga soling va app.netlify.com/drop ga tashlang. Ro''yxatdan o''ting, shunda havola hammaga ochiladi.

<b>Tayyor matn:</b>
<pre>Menga bitta sahifali sayt yasab ber.
Men kimman: [uyda tort pishiraman, Toshkent]
Nima sotaman: [shokoladli tort 250 000 so''m, asalli tort 220 000 so''m, yetkazib berish sharti]
Bitta tugma: "Telegramda yozish", havolasi [t.me/sizning_nomingiz]
Ko''rinishi: [och fon, katta rasmlar, telefonda qulay]
Bilmagan ma''lumotingni o''ylab topma, mendan so''ra.</pre>

⚠️ Sahifa chiqmasa: Sozlamalar, Capabilities bo''limida fayl yaratish yoqilganini tekshiring.

<b>Vazifa:</b> havolani bitta odamga yuboring va nima sotayotganingizni so''rang. Tushunmasa, birinchi qatorni o''zgartiring.'),
('bot', 2, 'Telegram botingiz javob beradi', true,
'Natija: /start bosgan odamga javob beradigan o''z botingiz.

1. Telegramda @BotFather ni oching va /newbot yozing.
2. Bot nomini, keyin manzilini yozing. Manzil "bot" bilan tugaydi va keyin o''zgarmaydi, shoshilmang.
3. BotFather uzun kalit (token) beradi. Uni hech kimga, Claude''ga ham yubormang.
4. python.org dan Python o''rnating.
5. Pastdagi matnni Claude''ga yuboring, chiqqan faylni alohida papkaga bot.py nomi bilan saqlang (bot.py.txt emas).
6. Papka tepasidagi manzil qatoriga <code>cmd</code> yozib, Enter bosing.
7. Qora oynaga <code>python bot.py</code> yozing. Topilmadi desa: <code>py bot.py</code>.
8. Kalitni sichqonchaning o''ng tugmasi bilan joylang va Enter bosing.

<b>Tayyor matn:</b>
<pre>Python''da bitta faylli Telegram bot yoz, nomi bot.py.
Faqat standart kutubxona ishlat.
Token ishga tushganda so''ralsin (getpass), kodga yozilmasin.
/start bosilganda salom bersin va 3 ta tugma chiqarsin: [Narxlar], [Manzil], [Buyurtma].
Har tugmaga javob: [javoblaringiz].
Internet uzilsa to''xtab qolmasin.
Oxirida Windows''da qanday ishga tushirishni qadam-baqadam yoz.</pre>

⚠️ Kalitni joylaganda ekranda hech narsa ko''rinmaydi, bu to''g''ri.
⚠️ Kompyuter o''chsa, bot ham to''xtaydi. Uni serverga qo''yish to''liq kursda.
⚠️ Kalit begonaga tushib qolsa, BotFather''dan shu botga yangi kalit oling.

<b>Vazifa:</b> botingizni do''stingizga bering va uchala tugmani bostiring.'),
('bot', 3, 'Claude «tayyor» dedi. Ishonmang', true,
'Natija: xatoni mijozdan oldin o''zingiz topasiz.

<b>5 ta sinov:</b>
1. Telefonda oching. Yozuv kesilmaganmi, tugma barmoqqa qulaymi?
2. Noto''g''ri narsa yozing: telefon o''rniga harf, bo''sh maydon.
3. Tugmani ikki marta tez bosing. Buyurtma ikkita bo''lib ketmadimi?
4. Internetni o''chirib bosing. Odam nima bo''lganini tushunadimi?
5. Begona odamga bering va jim turing. U to''xtab qolgan joy xato.

<b>Tayyor matn:</b>
<pre>Ishingni o''zing tekshir. Har band uchun "o''tdi" yoki "o''tmadi" deb yoz va qanday tekshirganingni ko''rsat:
1) telefonda ko''rinishi 2) noto''g''ri ma''lumot 3) ikki marta bosish 4) internet uzilishi
Tekshira olmaganingni "tekshirmadim" deb ochiq yoz.
Keyin faqat topilgan xatolarni tuzat, boshqa joyga tegma.</pre>

⚠️ Claude o''z xatosini o''tkazib yuborishi mumkin. Oxirgi sinov doim sizniki.

<b>Vazifa:</b> sahifangizda 1 va 5-sinovni, botingizda 2, 3 va 4-sinovni qiling. Topgan birinchi xatongizni Claude''ga tuzattiring.'),
('bot', 4, 'Buyurtma qabul qiladigan bot', false, ''),
('bot', 5, 'Ma''lumot yo''qolmaydi: baza', false, ''),
('bot', 6, 'To''lov cheki va tasdiqlash', false, ''),
('bot', 7, 'Botni serverga qo''yish', false, ''),
('bot', 8, 'Mijozga topshirish va narx', false, '')
on conflict (course_id, slot) do nothing;
