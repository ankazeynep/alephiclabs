import type { ReactNode } from "react";
import Link from "next/link";
import Container from "@/components/layout/Container";
import { buildMetadata, privacyEmail } from "@/lib/site";

export const metadata = buildMetadata("privacy");

/*
 * Keep this page in step with what the site does: lib/geoAuditForm.ts (form answers),
 * app/api/geo-audit (storage), lib/consent.ts, lib/analytics.ts, lib/metaPixel.ts
 * and lib/linkedinInsight.ts (tracking).
 */
const LAST_UPDATED = "December 22, 2026";

const cookies = [
  {
    name: "_ga, _ga_*",
    by: "Google Analytics",
    use: "Tells visits apart so we can count them.",
    time: "Up to 2 years",
  },
  { name: "_fbp", by: "Meta", use: "Recognizes a browser so we can measure our ads.", time: "Up to 90 days" },
  { name: "_fbc", by: "Meta", use: "Records that a visit came from one of our ads.", time: "Up to 90 days" },
  {
    name: "li_fat_id, li_giant",
    by: "LinkedIn",
    use: "Records that a visit came from one of our ads.",
    time: "Up to 30 days",
  },
  {
    name: "li_adsId",
    by: "LinkedIn",
    use: "Recognizes a browser so we can measure our ads. Kept in your browser's storage.",
    time: "Until you clear it or decline cookies",
  },
  {
    name: "alephic-cookie-consent",
    by: "This website",
    use: "Remembers your cookie choice. Kept in your browser's storage and not sent to us.",
    time: "Until you clear it",
  },
];

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-link">
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

function List({ items }: { items: ReactNode[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((x, i) => (
        <li
          key={i}
          className="relative pl-5 before:absolute before:left-0 before:top-[0.8em] before:h-1 before:w-1 before:rounded-full before:bg-fg-3"
        >
          {x}
        </li>
      ))}
    </ul>
  );
}

const email = privacyEmail ? (
  <a href={`mailto:${privacyEmail}`} className="text-link">
    {privacyEmail}
  </a>
) : (
  <strong className="font-semibold text-fg">[privacy contact email]</strong>
);

const b = (s: string) => <strong className="font-medium text-fg">{s}</strong>;

const sections: { id: string; title: string; body: ReactNode }[] = [
  {
    id: "summary",
    title: "In short",
    body: (
      <List
        items={[
          "We collect what you send us, and basic information about how the site is used.",
          "Analytics and advertising cookies are set only if you accept them.",
          "We do not sell your personal information for money.",
          "You can change your cookie choice or ask us to delete your information at any time.",
        ]}
      />
    ),
  },
  {
    id: "you-give",
    title: "Information you give us",
    body: (
      <>
        <p>
          {b("GEO audit requests.")} Your name, work email, company, website, a description of your business, the
          markets and locations you serve, your competitors and any notes you add.
        </p>
        <p>
          {b("Calls.")} Booking takes place on Calendly. We receive the details you enter there, such as your name,
          email, chosen time and answers. Calendly handles that information under its own privacy policy.
        </p>
        <p>{b("Messages.")} What you write when you contact us by email or on LinkedIn, and your contact details.</p>
        <p>The figures you enter in the revenue calculator are processed in your browser. We do not collect them.</p>
      </>
    ),
  },
  {
    id: "automatic",
    title: "Information collected automatically",
    body: (
      <>
        <p>
          {b("Technical information.")} Our hosting provider processes your IP address, browser type and the pages
          requested in order to deliver and protect the site. We also use your IP address for a short time to limit
          repeated form submissions.
        </p>
        <p>
          {b("Analytics.")} If you accept cookies, Google Analytics records the pages you visit, how you arrived, your
          approximate location, your device type and actions such as clicking a button or submitting a form.
        </p>
        <p>
          {b("Advertising.")} If you accept cookies, the Meta Pixel and the LinkedIn Insight Tag tell Meta and LinkedIn
          about the pages you view and the buttons you click. We also tell Meta when you send an audit request. These
          companies may link this to your Facebook, Instagram or LinkedIn account, including by using a scrambled
          (hashed) version of contact details entered on this site. We use the results to measure our ads and show them
          to relevant people.
        </p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies",
    body: (
      <>
        <p>
          We ask before setting any analytics or advertising cookie. To change your answer, open {b("Cookie settings")}{" "}
          at the bottom of any page. If you accept, Google, Meta and LinkedIn may also set or read cookies on their own
          domains.
        </p>
        <dl className="border-t border-line">
          {cookies.map((c) => (
            <div
              key={c.name}
              className="grid gap-x-6 gap-y-1 border-b border-line py-4 sm:grid-cols-[190px_minmax(0,1fr)]"
            >
              <dt className="t-label break-words pt-1 text-fg">{c.name}</dt>
              <dd>
                {c.use}
                <span className="t-caption mt-1 block text-fg-muted">
                  {c.by}. {c.time}.
                </span>
              </dd>
            </div>
          ))}
        </dl>
        <p>
          {b("If you decline,")} these analytics and advertising cookies are not set, and the Meta Pixel and LinkedIn
          Insight Tag are not loaded. Google&apos;s script still loads and may send Google limited information without
          cookies, such as the page visited, the time and your browser type. Google uses it to estimate overall traffic.
        </p>
      </>
    ),
  },
  {
    id: "use",
    title: "How we use information",
    body: (
      <List
        items={[
          "To prepare your GEO audit, hold calls and reply to you.",
          "To follow up about the services you asked about.",
          "To understand how the site is used and improve it.",
          "To measure and improve our advertising.",
          "To keep the site secure and prevent spam.",
          "To meet our legal obligations.",
        ]}
      />
    ),
  },
  {
    id: "sharing",
    title: "Who receives it",
    body: (
      <>
        <p>We share information with the companies that help us run this site and our business:</p>
        <List
          items={[
            <>{b("Vercel")} hosts the website.</>,
            <>{b("Notion")} stores GEO audit requests.</>,
            <>{b("Calendly")} manages call bookings.</>,
            <>{b("Google")} provides analytics and our business email.</>,
            <>
              {b("Meta")} and {b("LinkedIn")} provide ad measurement and delivery, if you accept cookies.
            </>,
          ]}
        />
        <p>
          We may also disclose information when the law requires it, to protect our rights or the safety of others, or
          as part of a merger or sale of the business.
        </p>
      </>
    ),
  },
  {
    id: "rights",
    title: "Your choices and rights",
    body: (
      <>
        <p>
          You can ask us for a copy of your information, or ask us to correct or delete it. Write to {email}. We may
          need to confirm your identity first. We will not treat you differently for making a request.
        </p>
        <p>
          {b("California and other US states.")} We do not sell personal information for money. Some state laws treat
          the use of advertising cookies as &ldquo;sharing&rdquo; or &ldquo;selling&rdquo; information. To opt out,
          choose Decline in Cookie settings.
        </p>
        <p>
          {b("EEA, UK and Switzerland.")} We rely on your consent for analytics and advertising cookies, on steps taken
          at your request to prepare audits and calls, and on our legitimate interests in answering messages and keeping
          the site secure. You can withdraw consent, object to or restrict our use of your information, ask to receive
          it in a portable format, and complain to your local data protection authority.
        </p>
        <p>
          {b("Do Not Track.")} The site does not respond to Do Not Track browser signals. Analytics and advertising
          cookies stay off for everyone until they are accepted.
        </p>
        <p>
          Google offers a <Ext href="https://tools.google.com/dlpage/gaoptout">browser add-on</Ext> that turns off
          Google Analytics. You can also manage your ad settings on{" "}
          <Ext href="https://www.facebook.com/adpreferences">Meta</Ext> and{" "}
          <Ext href="https://www.linkedin.com/psettings/advertising">LinkedIn</Ext>.
        </p>
      </>
    ),
  },
  {
    id: "retention",
    title: "How long we keep it",
    body: (
      <p>
        We keep audit requests, booking details and messages for as long as we need them to respond, provide our
        services and keep business records. After that we delete them. You can ask us to delete them sooner.
      </p>
    ),
  },
  {
    id: "where",
    title: "Where it is processed, and security",
    body: (
      <>
        <p>
          We are based in the United States. Your information is processed there and in other countries where our
          providers operate, which may have different data protection laws from yours.
        </p>
        <p>
          The site uses encrypted connections, and we use established providers to store information. No online service
          can guarantee complete security.
        </p>
      </>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: (
      <p>
        This website is for businesses. It is not directed to children, and we do not knowingly collect personal
        information from anyone under 16.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: <p>If we change this policy, we will post the new version here and update the date at the top.</p>,
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <p>
        For privacy questions or requests, write to Alephic AI, San Francisco, California, at {email}. For anything
        else, see our{" "}
        <Link href="/contact" className="text-link">
          Contact page
        </Link>
        .
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <section aria-labelledby="privacy-title" className="pb-20 pt-16 max-md:pb-12 max-md:pt-10">
      <Container>
        <div className="hero-in max-w-[680px]">
          <h1 id="privacy-title" className="t-h1">
            Privacy Policy
          </h1>
          <p className="t-label mt-4 text-fg-muted">Last updated: {LAST_UPDATED}</p>
          <p className="t-body mt-5 text-fg-2">
            This policy explains what Alephic AI collects through this website, why we collect it, who receives it and
            what you can do about it. It does not cover our mobile apps or other websites we link to.
          </p>
        </div>
        <div className="mt-12">
          {sections.map((s) => (
            <section
              key={s.id}
              aria-labelledby={`privacy-${s.id}`}
              className="grid-site gap-y-4 border-t border-line py-9 max-md:py-7"
            >
              <h2 id={`privacy-${s.id}`} className="t-h3 col-span-4 md:col-span-6 lg:col-span-4">
                {s.title}
              </h2>
              <div className="t-body col-span-4 space-y-4 text-fg-2 md:col-span-6 lg:col-span-7 lg:col-start-6">
                {s.body}
              </div>
            </section>
          ))}
        </div>
      </Container>
    </section>
  );
}
