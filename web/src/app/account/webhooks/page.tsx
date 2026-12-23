import Link from "next/link";
import { Code } from "@/components/account/curl-example";
import AppPage from "@/components/app/app-page";
import Notice from "@/components/app/notice";
import ConfirmSubmitButton from "@/components/confirm-submit-button";
import SubmitButton from "@/components/site/submit-button";
import { formatAgo, formatDay, formatDayTime } from "@/lib/format-date";
import { requireUser } from "@/lib/supabase/require-user";
import { CHECK_SIGNATURE } from "@/lib/webhook-example";
import { deleteWebhook, toggleWebhook } from "./actions";
import CreateWebhookForm from "./create-webhook-form";

export const metadata = { title: "Webhooks · ProofMart" };

/** Mirrors MAX_WEBHOOKS_PER_USER in ./actions.ts (a "use server" module can only export actions). */
const WEBHOOK_LIMIT = 10;

interface WebhookRow {
  id: string;
  url: string;
  enabled: boolean;
  created_at: string;
}

interface DeliveryRow {
  webhook_endpoint_id: string;
  event_type: string;
  status: string;
  attempt_count: number;
  created_at: string;
}

function outcome(d: DeliveryRow): string {
  switch (d.status) {
    case "success":
      return "Delivered";
    case "failed":
      return "Failed";
    case "exhausted":
      return `Gave up after ${d.attempt_count} tries`;
    case "pending":
      return d.attempt_count > 0 ? "Trying again" : "Queued";
    default:
      return d.status;
  }
}

export default async function WebhooksPage() {
  const { supabase, email } = await requireUser("/account/webhooks");

  const { data, error } = await supabase.from("webhook_endpoints").select("id, url, enabled, created_at").order("created_at", { ascending: false }).returns<WebhookRow[]>();
  const hooks = data ?? [];

  // Bounded, but scaled to the number of endpoints, so one noisy endpoint
  // can't crowd out the rest. Each shows only its own latest five.
  const { data: deliveries } = await supabase
    .from("webhook_deliveries")
    .select("webhook_endpoint_id, event_type, status, attempt_count, created_at")
    .order("created_at", { ascending: false })
    .limit(Math.min(200, Math.max(20, hooks.length * 20)))
    .returns<DeliveryRow[]>();

  return (
    <AppPage
      title="Webhooks"
      lede="When a statement sent with your API key has been checked, we post the result to your server, so it doesn’t have to ask."
      current="/account/webhooks"
      email={email}
    >
      <CreateWebhookForm used={hooks.length} limit={WEBHOOK_LIMIT} />

      {error ? (
        <Notice alert title="We couldn’t load your addresses." action={{ label: "Reload", href: "/account/webhooks" }}>
          Deliveries carry on as normal. This is a problem on our side, so try again in a moment.
        </Notice>
      ) : hooks.length > 0 ? (
        <ul className="list" data-testid="webhook-list">
          {hooks.map((hook) => {
            const recent = (deliveries ?? []).filter((d) => d.webhook_endpoint_id === hook.id).slice(0, 5);
            return (
              <li key={hook.id} className="list-row" data-testid="webhook-row">
                <span className="list-tag">
                  <span className="tag" data-verdict={hook.enabled ? undefined : "INCONCLUSIVE"}>
                    {hook.enabled ? "On" : "Paused"}
                  </span>
                </span>
                <div>
                  <code className="list-name">{hook.url}</code>
                  <p className="note">
                    Added {formatDay(hook.created_at)}. {recent[0] ? `Last delivery: ${outcome(recent[0]).toLowerCase()}, ${formatAgo(recent[0].created_at)}.` : "Nothing sent yet."}
                  </p>
                  {recent.length > 0 && (
                    <details className="deliveries">
                      <summary className="textbtn">Latest deliveries</summary>
                      <ul>
                        {recent.map((d, i) => (
                          <li key={i} data-bad={d.status === "failed" || d.status === "exhausted" ? "" : undefined}>
                            <b>{outcome(d)}</b>
                            <code>{d.event_type}</code>
                            <time dateTime={d.created_at}>{formatDayTime(d.created_at)}</time>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
                <form action={toggleWebhook.bind(null, hook.id, !hook.enabled)}>
                  <SubmitButton className="textbtn" pendingLabel="Saving" aria-label={`${hook.enabled ? "Pause" : "Turn on"} deliveries to ${hook.url}`}>
                    {hook.enabled ? "Pause" : "Turn on"}
                  </SubmitButton>
                </form>
                <form action={deleteWebhook.bind(null, hook.id)}>
                  <ConfirmSubmitButton confirmMessage={`Delete ${hook.url}? It stops getting results right away. This can’t be undone.`} className="textbtn" aria-label={`Delete ${hook.url}`}>
                    Delete
                  </ConfirmSubmitButton>
                </form>
              </li>
            );
          })}
        </ul>
      ) : (
        <div data-testid="webhooks-empty">
          <Notice title="No addresses yet." action={{ label: "Get an API key", href: "/account/api-keys" }}>
            Add one above and save the signing secret it gives you. Then send a statement with your API key and the result arrives there.
          </Notice>
        </div>
      )}

      <section className="guide">
        <div>
          <h2 className="t-3">Check that it came from us</h2>
          <p>
            Work out the signature from the raw body and your secret, then compare it with the <code>x-proofmart-signature</code> header.
          </p>
          <p>
            Answer with any 2xx within 10 seconds. Anything else is tried again once a day, up to 5 more times. A paused address gets nothing, and we don’t save results up for it. The{" "}
            <Link href="/developers#webhooks">developer guide</Link> has the rest.
          </p>
        </div>
        <Code text={CHECK_SIGNATURE} />
      </section>
    </AppPage>
  );
}
