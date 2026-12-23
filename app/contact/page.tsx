import { ArrowUpRight } from "lucide-react";
import Container from "@/components/layout/Container";
import Avatar from "@/components/ui/Avatar";
import ContactActions from "@/components/conversion/ContactActions";
import { buildMetadata, people } from "@/lib/site";

export const metadata = buildMetadata("contact");

export default function ContactPage() {
  return (
    <>
      <section aria-label="Book a call or request an audit" className="pb-20 pt-16 max-md:pb-12 max-md:pt-10">
        <Container>
          <div className="hero-in">
            <ContactActions />
          </div>
        </Container>
      </section>

      <section id="people" aria-labelledby="contact-title" className="section scroll-mt-16 bg-bg-2">
        <Container className="grid-site gap-y-8">
          <div className="col-span-4 md:col-span-6 lg:col-span-5" data-reveal>
            <h1 id="contact-title" className="t-h1">
              Have questions?
            </h1>
            <div className="t-body mt-5 space-y-1 text-fg-2">
              <p>Contact our team directly.</p>
              <p>You&apos;ll speak with a member of our team, not a chatbot.</p>
            </div>
          </div>
          <ul className="col-span-4 border-t border-line md:col-span-6 lg:col-span-6 lg:col-start-7 lg:self-end">
            {[people.alperen, people.umay].map((p) => (
              <li
                key={p.name}
                className="flex flex-col gap-2 border-b border-line py-5 xs:flex-row xs:items-center xs:justify-between"
                data-reveal
              >
                <div className="flex items-center gap-4">
                  <Avatar name={p.name} photo={p.photo} />
                  <div>
                    <h2 className="t-h4">{p.name}</h2>
                    <p className="t-caption mt-0.5 text-fg-muted">{p.role}</p>
                  </div>
                </div>
                <a
                  href={p.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-link inline-flex min-h-11 items-center gap-1.5 text-[14px]"
                >
                  LinkedIn
                  <span className="sr-only"> profile of {p.name} (opens in a new tab)</span>
                  <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </Container>
      </section>
    </>
  );
}
