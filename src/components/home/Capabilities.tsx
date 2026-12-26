import primeVideo from "@/assets/capabilities/prime-video.webp";
import primeDay from "@/assets/capabilities/kun.webp";
import primeFlow from "@/assets/capabilities/ssenariy.webp";
import hisobimPanel from "@/assets/projects/gallery/hisobim-panel.webp";
import dliCatalog from "@/assets/projects/gallery/dli-catalog.webp";
import sadiprimeShot from "@/assets/projects/sadiprime.webp";
import sahnaApp from "@/assets/projects/gallery/sahna-app.webp";
import portfolioShot from "@/assets/projects/portfolio-kurs.webp";
import { Arrow } from "@/components/editorial/icons";
import { PROJECTS } from "@/data/projects";
import { Reveal, Rise } from "./Reveal";

/**
 * What every project does, one block each: the product's name, what it is in
 * one line, and its abilities as short ticks beside a real screen. The words
 * live in src/data/projects.ts (`what`, `does`); this file picks the screens
 * and the order.
 */
const SCREENS: { id: string; shots: { src: string; alt: string }[] }[] = [
  {
    id: "prime-os",
    shots: [
      {
        src: primeVideo,
        alt: "PRIME SMM paneli: tayyor video Instagram Reels va YouTube'ga joylash uchun tasdiq kutyapti",
      },
      {
        src: primeDay,
        alt: "PRIME: ertalabdan kechgacha siz o'rningizda ishlaydi",
      },
      { src: primeFlow, alt: "PRIME ssenariylari: bitta buyruq, butun ish" },
    ],
  },
  {
    id: "hisobim",
    shots: [
      {
        src: hisobimPanel,
        alt: "HISOBIM paneli: balans, xarajatlar va qarzlar",
      },
    ],
  },
  {
    id: "dli",
    shots: [
      { src: dliCatalog, alt: "DLI Shop: bosh sahifa, katalog va mahsulot" },
    ],
  },
  {
    id: "sadiprime",
    shots: [{ src: sadiprimeShot, alt: "SadiPrime sayti va boshqaruv paneli" }],
  },
  {
    id: "sahna-studio",
    shots: [
      {
        src: sahnaApp,
        alt: "Sahna Studio ish paneli: prompt yaratish va navbat",
      },
    ],
  },
  {
    id: "portfolio",
    shots: [
      { src: portfolioShot, alt: "Portfolio sayti va bot ichidagi kurslar" },
    ],
  },
];

export function Capabilities() {
  return (
    <section id="imkoniyatlar" className="hx-section hx-cap">
      <div className="hx-shell">
        <div className="hx-head">
          <Reveal as="p" className="hx-label">
            Loyihalarim imkoniyatlari
          </Reveal>
          <Rise
            className="hx-h2"
            i={1}
            parts={[{ t: "Har bir loyiham" }, { t: "nima qiladi", b: true }]}
          />
          <Reveal as="p" className="hx-cap-intro" i={2}>
            Ekranlar mahsulotlarning o'zidan, undagi raqamlar misol uchun.
          </Reveal>
        </div>

        <ul className="hx-cap-list">
          {SCREENS.map(({ id, shots }, i) => {
            const project = PROJECTS.find((p) => p.id === id);
            if (!project) return null;
            const name = project.titleAlt
              ? `${project.title} ${project.titleAlt}`
              : project.title;
            const href =
              project.site ??
              (project.bot ? `https://t.me/${project.bot}` : undefined);
            return (
              <Reveal as="li" key={id} className="hx-cap-item">
                <div className="hx-cap-media">
                  {shots.map((shot) => (
                    <figure key={shot.src} className="hx-cap-shot">
                      <img
                        src={shot.src}
                        alt={shot.alt}
                        width={1200}
                        height={675}
                        loading="lazy"
                        decoding="async"
                      />
                    </figure>
                  ))}
                </div>
                <div className="hx-cap-copy">
                  <span className="hx-row-no">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="hx-cap-name">{name}</h3>
                  <p className="hx-cap-note">{project.what}</p>
                  <ul className="hx-cap-does">
                    {project.does.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  {href && (
                    <a
                      className="hx-cap-link"
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${name}: ${project.site ? "saytni ochish" : "botni ochish"}`}
                    >
                      {project.site ? "Saytni ochish" : "Botni ochish"}
                      <Arrow direction="upRight" />
                    </a>
                  )}
                </div>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
