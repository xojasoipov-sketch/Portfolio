import smmShot from "@/assets/capabilities/smm.webp";
import dayShot from "@/assets/capabilities/kun.webp";
import flowShot from "@/assets/capabilities/ssenariy.webp";
import { Reveal, Rise } from "./Reveal";

/**
 * What the shipped systems already do for a business, each shown with a
 * real screen from the product that does it (DLI Shop's AI SMM admin and
 * primeos.uz). Copy stays in the owner's spoken Uzbek, no invented numbers.
 */
const CAPABILITIES = [
  {
    no: "01",
    name: "Instagram va YouTube avtomatlashtirish",
    note: "Post, Reels va video ssenariy o'zi yoziladi. 5 kundan 30 kungacha kontent reja va joylash kalendari tuziladi, siz faqat tasdiqlaysiz.",
    from: "DLI Shop AI SMM, PRIME",
    shot: smmShot,
    alt: "DLI Shop AI SMM: kontent yaratish, kontent strategiyasi va kalendar ekranlari",
  },
  {
    no: "02",
    name: "Biznesingizni tizimlashtirish",
    note: "Ertalab kun rejasi keladi. Mijozga javob qoralanadi, hisob-faktura tayyorlanadi, Excel o'zi saralanadi.",
    from: "PRIME, SadiPrime, HISOBIM",
    shot: dayShot,
    alt: "PRIME: ertalabdan kechgacha siz o'rningizda ishlaydi",
  },
  {
    no: "03",
    name: "Bitta buyruq, butun ish",
    note: "«Yangi kelgan mahsulotni katalogga qo'sh va kanalga post tayyorla» deysiz. Qolgan qadamlar o'zi bajariladi, joylashdan oldin sizdan so'raladi.",
    from: "PRIME ssenariylari",
    shot: flowShot,
    alt: "PRIME ssenariylari: bitta buyruq, butun ish",
  },
] as const;

export function Capabilities() {
  return (
    <section id="imkoniyatlar" className="hx-section hx-cap">
      <div className="hx-shell">
        <div className="hx-head">
          <Reveal as="p" className="hx-label">
            Imkoniyatlar
          </Reveal>
          <Rise
            className="hx-h2"
            i={1}
            parts={[
              { t: "Sizning" },
              { t: "o'rningizga" },
              { t: "ishlaydigan", b: true },
              { t: "yordamchi" },
            ]}
          />
          <Reveal as="p" className="hx-cap-intro" i={2}>
            Takroriy ishni tizimga topshirasiz, vaqtingiz mijoz va o'sishga
            qoladi. Quyidagilar ishlab turgan loyihalarimdan olingan haqiqiy
            ekranlar.
          </Reveal>
        </div>

        <ul className="hx-cap-list">
          {CAPABILITIES.map((c, i) => (
            <Reveal as="li" key={c.no} i={i} className="hx-cap-item">
              <figure className="hx-cap-shot">
                <img
                  src={c.shot}
                  alt={c.alt}
                  width={1200}
                  height={675}
                  loading="lazy"
                  decoding="async"
                />
              </figure>
              <div className="hx-cap-copy">
                <span className="hx-row-no">{c.no}</span>
                <h3 className="hx-cap-name">{c.name}</h3>
                <p className="hx-cap-note">{c.note}</p>
                <p className="hx-cap-from">{c.from}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
