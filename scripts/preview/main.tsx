import { StrictMode, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import RevealObserver from "@/components/layout/RevealObserver";
import GeoAuditModal from "@/components/conversion/GeoAuditModal";
import Analytics from "@/components/analytics/Analytics";
import CookieBanner from "@/components/analytics/CookieBanner";
import HomePage from "@/app/page";
import AboutPage from "@/app/about/page";
import GeoAeoPage from "@/app/geo-aeo/page";
import PaidMediaPage from "@/app/paid-media/page";
import AiAgentsPage from "@/app/ai-agents/page";
import ContactPage from "@/app/contact/page";
import PrivacyPage from "@/app/privacy/page";
import { pageMeta } from "@/lib/site";
import { useRoute, type Page } from "./router";

const views: Record<Page, () => React.ReactNode> = {
  home: () => <HomePage />,
  about: () => <AboutPage />,
  "geo-aeo": () => <GeoAeoPage />,
  "paid-media": () => <PaidMediaPage />,
  "ai-agents": () => <AiAgentsPage />,
  contact: () => <ContactPage />,
  privacy: () => <PrivacyPage />,
};

function App() {
  const route = useRoute();
  const last = useRef<Page | null>(null);

  useEffect(() => {
    document.title = pageMeta[route.page].title;
    const changed = last.current !== route.page;
    last.current = route.page;
    requestAnimationFrame(() => {
      const target = route.section ? document.getElementById(route.section) : null;
      if (target) target.scrollIntoView();
      else if (changed) window.scrollTo(0, 0);
    });
  }, [route.page, route.section]);

  return (
    <>
      <Navbar />
      <main id="main" tabIndex={-1} className="outline-none">
        <div key={route.page} className="page-in">
          {views[route.page]()}
        </div>
      </main>
      <Footer />
      <RevealObserver />
      <GeoAuditModal />
      <Analytics />
      <CookieBanner />
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
