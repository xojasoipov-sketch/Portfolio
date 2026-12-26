import { PROJECTS, type Project } from "@/data/projects";
import { Arrow } from "@/components/editorial/icons";
import { LoopVideo } from "./LoopVideo";
import { Reveal, Rise } from "./Reveal";

/**
 * The projects as large pictures and moving video, one line of text each:
 * the visitor sees the products before reading anything. The full story,
 * all screens and all prices stay in the ring further down (Orbit.tsx).
 *
 * `from` is the entry price from the project's own `pricing`, shortened.
 */
const TILES: {
  id: string;
  line: string;
  from?: string;
  wide?: boolean;
  beside?: boolean;
}[] = [
  {
    id: "prime-os",
    line: "Bitta buyruq berasiz, butun ish bajariladi.",
    from: "$49 / oydan",
    wide: true,
    beside: true,
  },
  {
    id: "hisobim",
    line: "Gapirasiz, pulingizni o'zi hisoblaydi.",
    from: "Bepul boshlanadi",
    wide: true,
  },
  {
    id: "dli",
    line: "Do'kon to'g'ridan-to'g'ri Telegram ichida.",
  },
  {
    id: "sadiprime",
    line: "O'quv markazi bitta oynada.",
    from: "299 000 so'm / oydan",
  },
  {
    id: "sahna-studio",
    line: "Videolar navbat bilan o'zi tayyor bo'ladi.",
    from: "Bepul",
  },
  {
    id: "portfolio",
    line: "Shu sayt, bot va kursni o'zingiz qurasiz.",
    from: "3 ta dars bepul",
  },
];

const nameOf = (p: Project) =>
  p.titleAlt ? `${p.title} ${p.titleAlt}` : p.title;

function Media({ project }: { project: Project }) {
  const videos = project.videos ?? [];
  if (videos.length === 0) {
    return (
      <img
        className="hx-tile-img"
        src={project.shot ?? undefined}
        alt={`${nameOf(project)} ekrani`}
        width={1400}
        height={788}
        loading="lazy"
        decoding="async"
      />
    );
  }
  if (!videos[0].vertical) return <LoopVideo {...videos[0]} />;
  return (
    <div className="hx-reels">
      {videos.map((v) => (
        <LoopVideo key={v.src} {...v} />
      ))}
    </div>
  );
}

export function Showcase() {
  return (
    <section id="loyihalar" className="hx-section hx-show">
      <div className="hx-shell">
        <div className="hx-head">
          <Reveal as="p" className="hx-label">
            Loyihalarim
          </Reveal>
          <Rise
            className="hx-h2"
            i={1}
            parts={[{ t: "O'zim" }, { t: "qurgan mahsulotlar", b: true }]}
          />
        </div>

        <ul className="hx-tiles">
          {TILES.map((tile, i) => {
            const project = PROJECTS.find((p) => p.id === tile.id);
            if (!project) return null;
            const href =
              project.site ??
              (project.bot ? `https://t.me/${project.bot}` : undefined);
            return (
              <Reveal
                as="li"
                key={tile.id}
                i={i % 2}
                className="hx-tile"
                data-wide={tile.wide || undefined}
                data-beside={tile.beside || undefined}
              >
                <div className="hx-tile-media">
                  <Media project={project} />
                </div>
                <div className="hx-tile-cap">
                  <div>
                    <h3 className="hx-tile-name">{nameOf(project)}</h3>
                    <p className="hx-tile-line">{tile.line}</p>
                  </div>
                  <div className="hx-tile-side">
                    {tile.from && (
                      <span className="hx-tile-from">{tile.from}</span>
                    )}
                    {href && (
                      <a
                        className="hx-tile-go"
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`${nameOf(project)}: ${project.site ? "saytni ochish" : "botni ochish"}`}
                      >
                        <Arrow direction="upRight" />
                      </a>
                    )}
                  </div>
                </div>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
