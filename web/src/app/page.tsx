import DropAnywhere from "@/components/check/drop-anywhere";
import { FromYourCode, LastCall, Limits, Pricing, WhatYouGet } from "@/components/home/closing";
import Questions from "@/components/home/questions";
import Recount from "@/components/home/recount";
import Bar from "@/components/site/bar";
import Footer from "@/components/site/footer";

export default function Home() {
  return (
    <>
      <Bar />
      <main id="main">
        <section className="hero">
          <Recount />
        </section>
        <Questions />
        <WhatYouGet />
        <Limits />
        <Pricing />
        <FromYourCode />
        <div className="last-band">
          <LastCall />
        </div>
      </main>
      <Footer />
      <DropAnywhere />
    </>
  );
}
