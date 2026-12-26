import videoShot from "@/assets/capabilities/prime-video.webp";
import dayShot from "@/assets/capabilities/kun.webp";
import flowShot from "@/assets/capabilities/ssenariy.webp";
import { Reveal, Rise } from "./Reveal";

/**
 * What the shipped systems already do for a business, each shown with a
 * screen from the product that does it: PRIME's own SMM panel with sample
 * rows, and the worked examples on primeos.uz (their figures are samples).
 * Copy stays in the owner's spoken Uzbek, no invented numbers.
 */
const CAPABILITIES = [
  {
    no: "01",
    name: "Video va Reels: tayyorlash va joylash",
    note: "PRIME kompaniyangiz uchun video va Reels tayyorlaydi: ssenariy, ovoz, montaj. Siz «ha» deysiz, Instagram va YouTube'ga o'zi joylaydi.",
    from: "PRIME",
    shot: videoShot,
    alt: "PRIME SMM paneli: tayyor video Instagram Reels va YouTube'ga joylash uchun tasdiq kutyapti",
  },
  {
    no: "02",
    name: "Biznesingizni tizimlashtirish",
    note: "PRIME shaxsiy yordamchingiz: kun rejasi, mijozga javob, hisob-faktura. O'quvchi, davomat va to'lovlar SadiPrime'da. Kirim, chiqim va qarzlar HISOBIM'da.",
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
            qoladi. Quyidagi ekranlar o'z mahsulotlarimdan olingan, undagi
            raqamlar misol uchun.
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
