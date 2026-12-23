import Link from "next/link";
import AccountOrHome from "@/components/site/account-or-home";
import Bar from "@/components/site/bar";

export const metadata = { title: "Page not found · ProofMart" };

// Stays sync with no session read: an async getClaims here made the shared
// not-found boundary dynamic and opted every route out of static rendering.
export default function NotFound() {
  return (
    <>
      <Bar cta={false} />
      <main id="main" className="lost">
        <div>
          <h1 className="t-1">This page doesn’t add up.</h1>
          <p className="lede">There’s nothing at this address. The link may be mistyped, or the report may have been deleted.</p>
          <div className="row">
            <Link href="/check" className="btn">
              Check a statement
            </Link>
            <AccountOrHome />
          </div>
        </div>
        <div className="lost-sheet" aria-hidden="true">
          <span>404</span>
        </div>
      </main>
    </>
  );
}
