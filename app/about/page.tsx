import Container from "@/components/layout/Container";
import BookCallButton from "@/components/conversion/BookCallButton";
import FounderProfile from "@/components/sections/FounderProfile";
import OtherIndustries from "@/components/sections/OtherIndustries";
import MethodologyDiagram from "@/components/diagrams/MethodologyDiagram";
import { buildMetadata } from "@/lib/site";

export const metadata = buildMetadata("about");

const principles = [
  { title: "Evidence over enthusiasm.", body: "Being excited about a technology is not a business strategy." },
  {
    title: "Results over vanity metrics.",
    body: "A number looking good in a report doesn't necessarily mean it's doing your business any good.",
  },
  {
    title: "Accountability over promises.",
    body: "We can control the quality of our work. We can't control how AI platforms will respond in the future.",
  },
];

export default function AboutPage() {
  return (
    <>
      <section aria-labelledby="about-title" className="section-intro">
        <Container className="grid-site">
          <div className="col-span-4 md:col-span-6 lg:col-span-8">
            <h1 id="about-title" className="t-h1 hero-in">
              Who we are.
            </h1>
            <div className="t-body hero-in mt-6 max-w-[640px] space-y-4 text-fg-2" style={{ ["--i" as string]: 1 }}>
              <p>
                We&apos;re a boutique marketing agency and app studio with a focus on technology, mathematics and
                rigorous analysis.
              </p>
              <p>
                We avoid guesswork. We rely on numbers, evidence, experiments and, above all,
                results.
              </p>
              <p>
                In a field where claims of AI expertise are increasingly common, we believe that distinction
                matters.
              </p>
            </div>
          </div>
        </Container>
      </section>

      <FounderProfile />

      <OtherIndustries />

      <section aria-labelledby="method-title" className="section bg-bg-2">
        <Container>
          <div className="max-w-[640px]" data-reveal>
            <h2 id="method-title" className="t-h2">
              Our methodology.
            </h2>
            <p className="t-body mt-4 text-fg-2">
              We&apos;d rather test a hypothesis than build an entire strategy around an assumption.
            </p>
          </div>
          <div className="mt-10">
            <MethodologyDiagram />
          </div>
        </Container>
      </section>

      <section aria-labelledby="principles-title" className="section bg-bg">
        <Container>
          <h2 id="principles-title" className="t-h2 max-w-[640px]" data-reveal>
            A few things we believe in.
          </h2>
          <ul className="mt-10 grid md:grid-cols-3">
            {principles.map((p, i) => (
              <li
                key={p.title}
                className="border-line py-6 first:pt-0 max-md:border-t max-md:first:border-t-0 md:border-l md:px-6 md:py-0 md:first:border-l-0 md:first:pl-0"
                data-reveal
                style={{ ["--i" as string]: i }}
              >
                <h3 className="t-h4">{p.title}</h3>
                <p className="t-support mt-2.5 text-fg-2">{p.body}</p>
              </li>
            ))}
          </ul>
          <div className="mt-12" data-reveal>
            <BookCallButton className="max-xs:w-full" />
          </div>
        </Container>
      </section>
    </>
  );
}
