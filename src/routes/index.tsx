import { createFileRoute } from "@tanstack/react-router";
import { Header } from "@/components/home/Header";
import { Hero } from "@/components/home/Hero";
import { Showcase } from "@/components/home/Showcase";
import { Facts } from "@/components/home/Facts";
import { Certificates } from "@/components/home/Certificates";
import { Work } from "@/components/home/Work";
import { Capabilities } from "@/components/home/Capabilities";
import { About } from "@/components/home/About";
import { Contact } from "@/components/home/Contact";
import { Footer } from "@/components/home/Footer";
import { Testimonials } from "@/components/editorial/Testimonials";

const TITLE = "Saidburxon Xojasoipov | Full-stack Developer & AI Builder";
const DESCRIPTION =
  "Saidburxon Xojasoipov, full-stack dasturchi va AI-yechimlar mutaxassisi. Web, AI tizimlar, SaaS mahsulotlar va biznes avtomatlashtirish.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  // Pictures first: the owner asked for a page people look at rather than
  // read. A hook, then the products as video and large screens, the
  // certificates, the night scene with the full project ring, and a single
  // call to action. Styles live in src/home.css.
  return (
    <main className="hx">
      <Header />
      <Hero />
      <Showcase />
      <Facts />
      <Certificates />
      <Work />
      <Capabilities />
      <About />
      {/* Renders only once real testimonials exist. */}
      <Testimonials />
      <Contact />
      <Footer />
    </main>
  );
}
