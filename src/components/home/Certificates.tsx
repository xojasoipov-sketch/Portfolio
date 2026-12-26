import { CERTIFICATES } from "@/data/certificates";
import { Arrow } from "@/components/editorial/icons";
import { Reveal, Rise } from "./Reveal";

/**
 * A shelf of certificates. OpenAI entries show the issuer's own badge;
 * the Claude Academy ones are set in type, because the badge artwork is not
 * at hand and a lookalike would be a fake. Each card opens the issuer's
 * verification page.
 */
export function Certificates() {
  return (
    <section id="sertifikatlar" className="hx-section hx-certs">
      <div className="hx-shell">
        <div className="hx-head">
          <Reveal as="p" className="hx-label">
            Sertifikatlar
          </Reveal>
          <Rise
            className="hx-h2"
            i={1}
            parts={[
              { t: "Anthropic" },
              { t: "va" },
              { t: "OpenAI" },
              { t: "sertifikatlari", b: true },
            ]}
          />
        </div>

        <ul className="hx-cert-list">
          {CERTIFICATES.map((c, i) => (
            <Reveal as="li" key={c.id} i={i % 3} className="hx-cert-item">
              <a
                className="hx-cert"
                data-issuer={c.issuer}
                href={c.url}
                target="_blank"
                rel="noreferrer"
                aria-label={`${c.title}, ${c.school}: sertifikatni tekshirish`}
              >
                <span className="hx-cert-face">
                  {c.badge ? (
                    <img
                      src={c.badge}
                      alt=""
                      width={380}
                      height={380}
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <span className="hx-cert-type">
                      <span>{c.school}</span>
                      <strong>{c.title}</strong>
                    </span>
                  )}
                </span>
                <span className="hx-cert-name">{c.title}</span>
                <span className="hx-cert-topic">{c.topic}</span>
                <span className="hx-cert-meta">
                  <span>
                    {c.issuer} · {c.issued}
                  </span>
                  <Arrow direction="upRight" />
                </span>
              </a>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
