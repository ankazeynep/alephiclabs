import Link from "next/link";
import Container from "@/components/layout/Container";

const industries: { title: string; body: string; facts?: string[]; href?: string }[] = [
  {
    title: "Mobile app production",
    body: "We build and operate our own AI-powered mobile apps for users in Tier 1 markets.",
    facts: ["5M+ total users", "75%+ in the United States"],
  },
  {
    title: "Agentic AI infrastructure",
    href: "/ai-agents",
    body: "We set up AI infrastructure that automates and optimizes company operations, built to the same standards our founder applies to enterprise-scale AI infrastructure in his day-to-day work.",
  },
  {
    title: "AI model training",
    body: "We place subject-matter experts on AI model training projects. The experts are paid for their knowledge, and the models get smarter.",
  },
];

/** About page: the other areas Alephic AI works in, beyond GEO and AEO. */
export default function OtherIndustries() {
  return (
    <section aria-labelledby="industries-title" className="section !pt-0 bg-bg">
      <Container>
        <div className="separator mb-16 max-md:mb-12" role="presentation" />
        <div className="grid-site gap-y-8">
          <div className="col-span-4 md:col-span-6 lg:col-span-4" data-reveal>
            <h2 id="industries-title" className="t-h2">
              Beyond GEO and AEO.
            </h2>
            <p className="t-body mt-4 text-fg-2">
              GEO and AEO are one part of our work. We also operate in three adjacent areas of AI.
            </p>
          </div>
          <ul className="col-span-4 border-t border-line md:col-span-6 lg:col-span-6 lg:col-start-7">
            {industries.map((x, i) => (
              <li key={x.title} className="border-b border-line py-6" data-reveal style={{ ["--i" as string]: i }}>
                <h3 className="t-h4">
                  {x.href ? (
                    <Link href={x.href} className="text-link">
                      {x.title}
                    </Link>
                  ) : (
                    x.title
                  )}
                </h3>
                <p className="t-support mt-2.5 text-fg-2">{x.body}</p>
                {x.facts && (
                  <ul className="mt-4 flex flex-wrap gap-y-2" aria-label={`${x.title} in numbers`}>
                    {x.facts.map((f, j) => (
                      <li key={f} className={`t-label px-4 text-fg first:pl-0 ${j > 0 ? "border-l border-line" : ""}`}>
                        {f}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
