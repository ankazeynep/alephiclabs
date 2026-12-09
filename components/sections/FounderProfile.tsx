import { ArrowUpRight } from "lucide-react";
import Container from "@/components/layout/Container";
import { people } from "@/lib/site";

const expertise = ["Econometrics", "Game theory", "Market design", "Applied statistics"];

export default function FounderProfile() {
  return (
    <section aria-labelledby="founder-title" className="section !pt-0 bg-bg">
      <Container>
        <div className="separator mb-16 max-md:mb-12" role="presentation" />
        <div className="grid-site gap-y-6" data-reveal>
          <div className="col-span-4 md:col-span-6 lg:col-span-4">
            <h2 id="founder-title" className="t-h2">
              {people.alperen.name}
            </h2>
            <p className="t-label mt-2 text-fg-muted">Founder, Alephic Labs</p>
          </div>
          <div className="col-span-4 md:col-span-6 lg:col-span-6 lg:col-start-5">
            <div className="t-body space-y-4 text-fg-2">
              <p>
                Alperen graduated with honors in Mathematics and Mathematical Economics from the University of
                Rochester in New York.
              </p>
              <p>
                His background spans econometrics, game theory, market design and applied statistics, alongside more
                than six years of industry experience, including Warner Bros. and his current role as a Growth
                Marketing Manager at Google.
              </p>
              <p>He is based in San Francisco, California, where Alephic Labs is headquartered.</p>
            </div>
            <ul className="mt-8 flex flex-wrap gap-y-3 border-y border-line py-4" aria-label="Areas of expertise">
              {expertise.map((e, i) => (
                <li
                  key={e}
                  className={`t-label px-4 text-fg-2 first:pl-0 ${i > 0 ? "border-l border-line" : ""}`}
                >
                  {e}
                </li>
              ))}
            </ul>
            <a
              href={people.alperen.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="text-link mt-6 inline-flex min-h-11 items-center gap-1.5 text-[14px]"
            >
              LinkedIn
              <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </div>
        </div>
      </Container>
    </section>
  );
}
