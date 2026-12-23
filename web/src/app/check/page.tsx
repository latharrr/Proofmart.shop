import type { Metadata } from "next";
import Check from "@/components/check/check";
import Bar from "@/components/site/bar";
import Footer from "@/components/site/footer";

export const metadata: Metadata = {
  title: "Check a bank statement",
  description: "Drop in a bank statement PDF. ProofMart adds up every row again and shows you where the numbers stop agreeing. Free, no account needed.",
};

export default function CheckPage() {
  return (
    <>
      <Bar cta={false} />
      <main id="main">
        <Check />
      </main>
      <Footer />
    </>
  );
}
