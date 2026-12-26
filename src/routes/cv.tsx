import { createFileRoute, Link } from "@tanstack/react-router";
import { CV_PROFILE, CV_PROJECTS, CV_SKILLS, CV_TEACHING } from "@/data/cv";
import { CERTIFICATES } from "@/data/certificates";
import { PROJECTS } from "@/data/projects";
import { CLOSEUP } from "@/components/home/media";
import { Arrow } from "@/components/editorial/icons";
import { asset } from "@/lib/asset";

const TITLE = "CV — Saidburxon Xojasoipov";
const DESCRIPTION =
  "Saidburxon Xojasoipov — AI master, AI injener. Tanlangan loyihalar, texnologiyalar va xizmat yo'nalishlari.";

export const Route = createFileRoute("/cv")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: Cv,
});

function Cv() {
  return (
    <main className="cv-page">
      <div className="cv-sheet">
        <TopBar />
        <Header />
        <Projects />
        <Teaching />
        <Certificates />
        <Skills />
      </div>
    </main>
  );
}

const CV_PDF = asset("Saidburxon-Xojasoipov-CV.pdf");
/** One plain column in English, for recruiters' parsing systems (ATS). */
const CV_PDF_EN = asset("Saidburxon-Xojasoipov-CV-EN.pdf");

/** Screen-only controls; hidden when printing or saving to PDF. */
function TopBar() {
  return (
    <div className="cv-toolbar">
      <Link to="/" className="ed-label ed-navlink">
        <Arrow direction="left" size="0.8em" /> Portfolio
      </Link>
      <div className="cv-toolbar-actions">
        {/* window.print() renders from the live page, so it can never be
            out of date; the static file is there for clients who just want
            a document to keep (and for the bot to send). */}
        <button type="button" className="ed-btn" onClick={() => window.print()}>
          Chop etish
        </button>
        <a className="ed-btn" href={CV_PDF_EN} download>
          English / ATS
        </a>
        <a
          className="ed-btn"
          href={CV_PDF}
          download
          style={{
            background: "var(--ed-red-br)",
            borderColor: "var(--ed-red-br)",
            color: "var(--ed-offwhite)",
          }}
        >
          PDF yuklab olish <Arrow direction="down" size="0.85em" />
        </a>
      </div>
    </div>
  );
}

const FACTS = [
  { value: PROJECTS.length, label: "loyiha" },
  { value: CERTIFICATES.length, label: "sertifikat" },
  { value: "3 600+", label: "avtomat test yozilgan" },
  { value: "8", label: "darslik mualliflik kursi" },
];

function Header() {
  return (
    <header className="cv-head">
      <img
        className="cv-photo"
        src={CLOSEUP}
        alt={CV_PROFILE.name}
        width={932}
        height={1165}
      />
      <div className="cv-intro">
        <h1 className="cv-name">{CV_PROFILE.name}</h1>
        <p className="cv-role">{CV_PROFILE.title}</p>
        <p className="cv-founder">{CV_PROFILE.founder}</p>
        <p className="cv-summary">{CV_PROFILE.summary}</p>
        <ul className="cv-contact">
          <li>
            <a href={`tel:${CV_PROFILE.phone.replace(/\s/g, "")}`}>
              {CV_PROFILE.phone}
            </a>
          </li>
          <li>
            <a href={`https://t.me/${CV_PROFILE.telegram.replace(/^@/, "")}`}>
              {CV_PROFILE.telegram}
            </a>
          </li>
          <li>
            <a href={`mailto:${CV_PROFILE.email}`}>{CV_PROFILE.email}</a>
          </li>
          <li>
            <a href={`https://www.${CV_PROFILE.linkedin}/`}>
              {CV_PROFILE.linkedin}
            </a>
          </li>
          <li>
            <a href={`https://${CV_PROFILE.site}/`}>{CV_PROFILE.site}</a>
          </li>
          <li>{CV_PROFILE.location}</li>
        </ul>
      </div>
      <dl className="cv-facts">
        {FACTS.map((f) => (
          <div key={f.label}>
            <dt>{f.label}</dt>
            <dd>{f.value}</dd>
          </div>
        ))}
      </dl>
    </header>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="cv-section">
      <h2 className="cv-section-title">{title}</h2>
      {children}
    </section>
  );
}

function Projects() {
  return (
    <Section title="Loyihalar">
      <ul className="cv-projects">
        {CV_PROJECTS.map((item) => {
          const project = PROJECTS.find((p) => p.id === item.id);
          return (
            <li key={item.id} className="cv-project">
              {project?.shot && (
                <img
                  src={project.shot}
                  alt={`${item.title} ekrani`}
                  width={1400}
                  height={788}
                />
              )}
              <h3 className="cv-project-title">{item.title}</h3>
              <p className="cv-project-role">{item.role}</p>
              <p className="cv-metric">
                <strong>{item.metric.value}</strong> {item.metric.label}
                <span>{item.since}dan</span>
              </p>
              <ul className="cv-points">
                {item.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
              <p className="cv-project-tech">
                {project?.tech.slice(0, 5).join(", ")}
              </p>
              {item.link && (
                <a className="cv-project-link" href={`https://${item.link}`}>
                  {item.link}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

function Teaching() {
  return (
    <Section title="O'qitish">
      <div className="cv-teach">
        <div>
          <h3 className="cv-project-title">{CV_TEACHING.title}</h3>
          <p className="cv-project-role">{CV_TEACHING.role}</p>
          <a className="cv-project-link" href={`https://${CV_TEACHING.link}`}>
            {CV_TEACHING.link}
          </a>
        </div>
        <ul className="cv-points">
          {CV_TEACHING.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

function Certificates() {
  return (
    <Section title="Sertifikatlar">
      <ul className="cv-certs">
        {CERTIFICATES.map((c) => (
          <li key={c.id}>
            <a href={c.url} data-issuer={c.issuer}>
              <strong>{c.title}</strong>
              <span>
                {c.school}, {c.issued.toLowerCase()}
                {c.expires && ` (${c.expires} gacha)`}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Skills() {
  return (
    <Section title="Texnologiyalar">
      <dl className="cv-skills">
        {CV_SKILLS.map((s) => (
          <div key={s.group}>
            <dt>{s.group}</dt>
            <dd>{s.items.join(", ")}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
