import { ArrowUpRight } from "lucide-react";
import Container from "@/components/layout/Container";
import Avatar from "@/components/ui/Avatar";
import { people } from "@/lib/site";

const profiles = [
  {
    id: "founder",
    person: people.alperen,
    bio: [
      "Alperen graduated with honors in Mathematics and Mathematical Economics from the University of Rochester in New York.",
      "His background spans econometrics, game theory, market design and applied statistics, alongside more than six years of industry experience, including Warner Bros. and his current role as a Growth Marketing Manager at Google.",
      "He is based in San Francisco, California, where Alephic AI is headquartered.",
    ],
    expertise: ["Econometrics", "Game theory", "Market design", "Applied statistics"],
  },
  {
    id: "umay",
    person: people.umay,
    bio: [
      "Umay studied Psychology at Ege University in Türkiye and specializes in growth marketing built on psychology and behavioral finance, with a focus on how people actually make decisions.",
      "Before joining Alephic AI, Umay founded the marketing agency Kaira Digital Group and worked as a Growth Marketing Manager at Kodland, an international EdTech company, managing projects across Europe and the MENA region and coordinating a cross-functional team of 16.",
      "Umay is a Certified Associate in Project Management (CAPM) and works in English and Turkish.",
    ],
    expertise: ["Growth marketing", "Consumer psychology", "Behavioral finance", "Conversion optimization"],
  },
];

/** About page: the people behind Alephic AI. */
export default function TeamProfiles() {
  return profiles.map(({ id, person, bio, expertise }) => (
    <section key={id} aria-labelledby={`${id}-title`} className="section !pt-0 bg-bg">
      <Container>
        <div className="separator mb-16 max-md:mb-12" role="presentation" />
        <div className="grid-site gap-y-6" data-reveal>
          <div className="col-span-4 md:col-span-6 lg:col-span-4">
            <Avatar name={person.name} photo={person.photo} />
            <h2 id={`${id}-title`} className="t-h2 mt-5">
              {person.name}
            </h2>
            <p className="t-label mt-2 text-fg-muted">{person.role}, Alephic AI</p>
          </div>
          <div className="col-span-4 md:col-span-6 lg:col-span-6 lg:col-start-5">
            <div className="t-body space-y-4 text-fg-2">
              {bio.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            {/* The list is shifted left and clipped so a wrapped line never starts with a divider. */}
            <div className="mt-8 overflow-hidden border-y border-line py-4">
              <ul className="-ml-[17px] flex flex-wrap gap-y-3" aria-label="Areas of expertise">
                {expertise.map((e) => (
                  <li key={e} className="t-label border-l border-line px-4 text-fg-2">
                    {e}
                  </li>
                ))}
              </ul>
            </div>
            <a
              href={person.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="text-link mt-6 inline-flex min-h-11 items-center gap-1.5 text-[14px]"
            >
              LinkedIn
              <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
              <span className="sr-only"> profile of {person.name} (opens in a new tab)</span>
            </a>
          </div>
        </div>
      </Container>
    </section>
  ));
}
