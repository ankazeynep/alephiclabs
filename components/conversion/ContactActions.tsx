import FormEmbed from "./FormEmbed";
import { ctaLabels, embedUrl, formEmbedMinHeight, isExternal, conversionConfig, type Intent } from "@/lib/conversion";
import Button from "@/components/ui/Button";
import GeoAuditButton from "./GeoAuditButton";
import { people } from "@/lib/site";

const panels: { intent: Intent; body: string }[] = [
  {
    intent: "call",
    body: "Whether you're interested in learning GEO, need some guidance or want us to handle it altogether, we can figure out what makes sense for your business.",
  },
  {
    intent: "audit",
    body: "Not sure where you stand across AI platforms? Let's establish where your business is showing up, where it isn't and what might be worth looking into.",
  },
];

const directUrl = (intent: Intent) =>
  (intent === "call" ? conversionConfig.bookCallUrl : conversionConfig.geoAuditUrl).trim();

/**
 * Where each contact button leads, in order of preference:
 * ("Request a Free GEO Audit" always opens the site-wide GEO audit form modal;
 * the rules below apply to "Book a Free Call" only.)
 * 1. an embedded form (…EmbedUrl), shown further down this page;
 * 2. an external form or booking page (…Url), opened in a new tab;
 * 3. nothing configured yet: the button jumps to the LinkedIn profiles below.
 */
function destination(intent: Intent): { href: string; embed?: string } {
  const embed = embedUrl(intent);
  if (embed) return { href: `#form-${intent}`, embed };
  const direct = directUrl(intent);
  if (direct && isExternal(direct)) return { href: direct };
  return { href: "#people" };
}

export default function ContactActions() {
  const targets = { call: destination("call"), audit: destination("audit") };
  // The GEO audit form is built into the site, so visitors can always reach us online.
  const configured = true;

  return (
    <div>
      <ul className="grid gap-4 md:grid-cols-2 md:gap-6">
        {panels.map((p) => {
          const t = targets[p.intent];
          const label = p.intent === "call" ? ctaLabels.bookCall : ctaLabels.geoAudit;
          return (
            <li key={p.intent} className="card flex flex-col p-6 sm:p-7">
              <p className="t-body text-fg-2">{p.body}</p>
              <div className="mt-auto pt-6">
                {p.intent === "audit" ? (
                  <GeoAuditButton className="w-full xs:w-auto" />
                ) : (
                  <Button
                    href={t.href}
                    variant={p.intent === "call" ? "primary" : "secondary"}
                    icon={p.intent === "call"}
                    className="w-full xs:w-auto"
                    track="book_call_click"
                  >
                    {label}
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {!configured && (
        <p className="t-support mt-6 text-fg-muted" role="note">
          Online booking is currently being set up. You can reach us directly on{" "}
          <a href={people.alperen.linkedin} className="text-link" target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>{" "}
          in the meantime.
        </p>
      )}

      {panels.map((p) => {
        const t = targets[p.intent];
        return t.embed && p.intent === "call" ? (
          <div key={p.intent} id={`form-${p.intent}`} className="mt-10 scroll-mt-24">
            <FormEmbed
              src={t.embed}
              title={p.intent === "call" ? "Book a free call form" : "Request a free GEO audit form"}
              minHeight={formEmbedMinHeight}
            />
          </div>
        ) : null;
      })}
    </div>
  );
}
