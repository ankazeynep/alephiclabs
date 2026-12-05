import Container from "@/components/layout/Container";
import Accordion from "@/components/ui/Accordion";
import JsonLd from "@/components/seo/JsonLd";
import { faqs } from "@/lib/faq";
import { faqSchema } from "@/lib/schema";

export default function FAQ() {
  return (
    <section aria-labelledby="faq-title" className="section bg-bg">
      <Container className="grid-site gap-y-8">
        <h2 id="faq-title" className="t-h2 col-span-4 md:col-span-6 lg:col-span-4 lg:pr-6" data-reveal>
          If we were you, we&apos;d have questions, too.
        </h2>
        <div className="col-span-4 md:col-span-6 lg:col-span-8" data-reveal>
          <Accordion
            items={faqs.map((f, i) => ({
              id: `faq-${i}`,
              title: f.question,
              content: f.answer.map((p) => <p key={p.slice(0, 24)}>{p}</p>),
            }))}
          />
        </div>
      </Container>
      <JsonLd data={faqSchema(faqs)} />
    </section>
  );
}
