import AppPage from "@/components/app/app-page";
import { PLANS } from "@/lib/billing/plans";
import { isRazorpayConfigured } from "@/lib/billing/razorpay";
import { checkUsageQuota } from "@/lib/billing/usage";
import { formatDay } from "@/lib/format-date";
import { rupees } from "@/lib/sample-statement";
import { requireUser } from "@/lib/supabase/require-user";
import CreateCheckoutButton from "./create-checkout-button";

export const metadata = { title: "Billing · ProofMart" };

/** The quota runs by calendar month in UTC (lib/billing/usage.ts). */
function nextReset(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
}

const calls = (n: number) => n.toLocaleString("en-IN");

export default async function BillingPage() {
  const { userId, email } = await requireUser("/account/billing");
  const { plan, used, limit } = await checkUsageQuota(userId);
  const left = Math.max(0, limit - used);
  const reset = formatDay(nextReset());

  return (
    <AppPage title="Billing" lede="Your plan sets how many API calls you get each month. Checking statements in the browser is free and never counts." current="/account/billing" email={email}>
      <section className="usage" data-state={left === 0 ? "out" : undefined} aria-labelledby="usage">
        <h2 id="usage" className="t-3">
          {left === 0 ? "You’ve used every API call this month." : `${calls(left)} API calls left this month`}
        </h2>
        <progress max={limit} value={Math.min(used, limit)} aria-label="API calls used this month" />
        <p>
          {calls(used)} of {calls(limit)} used on the {PLANS[plan].name} plan.{" "}
          {left === 0 ? (
            <>
              Calls are turned away with <code>402 quota_exceeded</code> until {reset}.
            </>
          ) : (
            `The count starts again on ${reset}.`
          )}
        </p>
      </section>

      {plan === "free" ? (
        <section className="upgrade">
          <div>
            <h2 className="t-2">
              {rupees(PLANS.pro.priceInPaise / 100)} once. {calls(PLANS.pro.monthlyVerifyLimit)} calls every month.
            </h2>
            <p className="lede">One payment through Razorpay. Nothing renews, and Pro stays on your account.</p>
          </div>
          <div>
            <ul className="ticks">
              <li>Goes from {calls(PLANS.free.monthlyVerifyLimit)} to {calls(PLANS.pro.monthlyVerifyLimit)} calls as soon as the payment clears.</li>
              <li>Priority email support.</li>
              <li>The same six checks. Free and Pro get the same answers.</li>
            </ul>
            {isRazorpayConfigured() ? <CreateCheckoutButton /> : <p className="alert">You can’t upgrade yet: payments aren’t switched on.</p>}
          </div>
        </section>
      ) : (
        <p className="lede">You paid once for Pro. Nothing renews.</p>
      )}

      <section className="guide">
        <h2 className="t-3">What counts</h2>
        <ul className="ticks">
          <li>
            Every call to <code>/v1/verify</code>, <code>/v1/inspect</code> or <code>/v1/extract</code>, across all your keys.
          </li>
          <li>Not checks in the browser, checking a saved report again, opening reports, or webhook deliveries.</li>
          <li>Each key can also make up to 60 verify calls a minute, on every plan.</li>
        </ul>
      </section>
    </AppPage>
  );
}
