import Link from "next/link";
import Container from "@/components/layout/Container";
import BookCallButton from "@/components/conversion/BookCallButton";
import GeoAuditButton from "@/components/conversion/GeoAuditButton";
import ServiceModelIllustration from "@/components/diagrams/ServiceModelIllustration";

const models = [
  {
    variant: "learn" as const,
    title: "Learn it.",
    href: "/services#teaching",
    body: "For businesses, marketers and agencies that would rather develop their own GEO capabilities.",
    label: "Recorded or private live training.",
    audit: false,
  },
  {
    variant: "guide" as const,
    title: "Get guidance.",
    href: "/services#strategy",
    body: "You have the hands. You just need to know where to put them.",
    label: "Hourly strategy consulting.",
    audit: false,
  },
  {
    variant: "execute" as const,
    title: "Leave it to us.",
    href: "/services#execution",
    body: "You've got a business to run. You don't need another thing to become an expert in.",
    label: "End-to-end execution.",
    audit: true,
  },
];

export default function EngagementModels() {
  return (
    <section aria-labelledby="models-title" className="section bg-bg">
      <Container>
        <div className="max-w-[640px]" data-reveal>
          <h2 id="models-title" className="t-h2">
            How can we help? Oh, boy, how can we not?!
          </h2>
          <p className="t-body mt-4 text-fg-2">
            <span className="text-fg">The more important question is: How involved do you want to be?</span> We can
            teach you how to do it, help you figure out what to do, or take the whole thing off your hands.
          </p>
        </div>
        <ul className="mt-12 grid gap-12 md:gap-10 lg:grid-cols-3 lg:gap-6">
          {models.map((m, i) => (
            <li
              key={m.variant}
              className="flex flex-col md:grid md:grid-cols-2 md:gap-8 lg:flex lg:gap-0"
              data-reveal
              style={{ ["--i" as string]: i }}
            >
              <ServiceModelIllustration variant={m.variant} />
              <div className="mt-6 flex flex-1 flex-col md:mt-0 lg:mt-6">
                <h3 className="t-h3">
                  <Link href={m.href} className="text-link">
                    {m.title}
                  </Link>
                </h3>
                <p className="t-body mt-3 text-fg-2">{m.body}</p>
                <p className="t-label mt-4 text-fg-muted">{m.label}</p>
                <div className="mt-auto flex flex-col gap-3 pt-6 xs:flex-row xs:flex-wrap">
                  <BookCallButton variant="secondary" icon={false} className="w-full xs:w-auto" />
                  {m.audit && <GeoAuditButton variant="secondary" className="w-full xs:w-auto" />}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
