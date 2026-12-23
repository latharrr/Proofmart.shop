import Link from "next/link";
import CurlExample from "@/components/account/curl-example";
import AppPage from "@/components/app/app-page";
import Notice from "@/components/app/notice";
import Pager from "@/components/app/pager";
import ConfirmSubmitButton from "@/components/confirm-submit-button";
import { formatAgo, formatDay } from "@/lib/format-date";
import { requireUser } from "@/lib/supabase/require-user";
import { revokeApiKey } from "./actions";
import CreateKeyForm from "./create-key-form";

export const metadata = { title: "API keys · ProofMart" };

const PAGE_SIZE = 25;
const REVOKED_SHOWN = 20;
/** Past this many active keys the list gets a name filter. */
const SEARCH_THRESHOLD = 8;

const COLUMNS = "id, name, key_prefix, created_at, last_used_at, revoked_at";

interface ApiKeyRow {
  id: string;
  name: string;
  key_prefix: string;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
}

/** `%` and `_` are ILIKE wildcards; a name filter should match them literally. */
const likePattern = (q: string) => `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;

function keysHref(page: number, q: string): string {
  const sp = new URLSearchParams();
  if (q) sp.set("q", q);
  if (page > 1) sp.set("page", String(page));
  return sp.size ? `/account/api-keys?${sp}` : "/account/api-keys";
}

export default async function ApiKeysPage({ searchParams }: { searchParams: Promise<{ page?: string; q?: string }> }) {
  const { supabase, email } = await requireUser("/account/api-keys");
  const params = await searchParams;
  const page = Math.max(1, Math.trunc(Number(params.page)) || 1);
  const q = String(params.q ?? "").trim().slice(0, 80);
  const from = (page - 1) * PAGE_SIZE;

  let query = supabase.from("api_keys").select(COLUMNS, { count: "exact" }).is("revoked_at", null);
  if (q) query = query.ilike("name", likePattern(q));

  const [active, revoked] = await Promise.all([
    query
      .order("created_at", { ascending: false })
      .range(from, from + PAGE_SIZE - 1)
      .returns<ApiKeyRow[]>(),
    supabase
      .from("api_keys")
      .select(COLUMNS, { count: "exact" })
      .not("revoked_at", "is", null)
      .order("revoked_at", { ascending: false })
      .limit(REVOKED_SHOWN)
      .returns<ApiKeyRow[]>(),
  ]);

  const keys = active.data ?? [];
  const total = active.count ?? 0;
  const gone = revoked.data ?? [];

  return (
    <AppPage
      title="API keys"
      lede="A key lets your own system send statements to ProofMart. Keep it on your server, never in a browser or an app."
      current="/account/api-keys"
      email={email}
    >
      <CreateKeyForm />

      {(total > SEARCH_THRESHOLD || q) && (
        <form method="get" action="/account/api-keys" className="maker" role="search">
          <div className="field">
            <label htmlFor="q">Find a key by name</label>
            <input id="q" name="q" type="search" defaultValue={q} autoComplete="off" />
          </div>
          <button type="submit" className="btn btn-line">
            Find
          </button>
          {q && <Link href="/account/api-keys">Show all keys</Link>}
        </form>
      )}

      {active.error ? (
        <Notice alert title="We couldn’t load your keys." action={{ label: "Reload", href: keysHref(page, q) }}>
          Every key still works. This is a problem on our side, so try again in a moment.
        </Notice>
      ) : keys.length > 0 ? (
        <>
          <ul className="list" data-testid="api-key-list">
            {keys.map((key) => (
              <li key={key.id} className="list-row" data-testid="api-key-row">
                <div>
                  <b className="list-name">{key.name}</b>
                  <p className="note">
                    <code>{key.key_prefix}…</code>
                  </p>
                </div>
                <p className="note">
                  {key.last_used_at ? (
                    <>
                      Last used <time dateTime={key.last_used_at}>{formatAgo(key.last_used_at)}</time>
                    </>
                  ) : (
                    "Never used"
                  )}
                </p>
                <p className="note">
                  Created <time dateTime={key.created_at}>{formatDay(key.created_at)}</time>
                </p>
                <form action={revokeApiKey.bind(null, key.id)}>
                  <ConfirmSubmitButton
                    confirmMessage={`Revoke "${key.name}"? Anything using this key stops working right away. This can’t be undone.`}
                    className="textbtn"
                    aria-label={`Revoke ${key.name} (${key.key_prefix}…)`}
                  >
                    Revoke
                  </ConfirmSubmitButton>
                </form>
              </li>
            ))}
          </ul>
          <Pager page={page} pages={Math.ceil(total / PAGE_SIZE)} href={(n) => keysHref(n, q)} />
        </>
      ) : q ? (
        <Notice title={`No key is named like “${q}”.`} action={{ label: "Show all keys", href: "/account/api-keys" }}>
          The search looks at any part of a key’s name.
        </Notice>
      ) : page > 1 ? (
        <Notice title={`There’s nothing on page ${page}.`} action={{ label: "Back to the newest", href: "/account/api-keys" }}>
          The keys that were here may have been revoked.
        </Notice>
      ) : (
        <div data-testid="api-keys-empty">
          <Notice title={gone.length ? "You have no working keys." : "No keys yet."}>
            {gone.length ? "Every key you made has been revoked. Create one above to start again." : "Create one above. Use a different key for each place it runs, so you can revoke one without breaking the rest."}
          </Notice>
        </div>
      )}

      {gone.length > 0 && (
        <div className="more">
          <details>
            <summary>Revoked keys ({revoked.count ?? gone.length})</summary>
            <p className="note">
              Calls with these get <code>401 revoked_api_key</code>. They stay listed so you can tell which key a failing system is using.
            </p>
            <ul className="list">
              {gone.map((key) => (
                <li key={key.id} className="list-row">
                  <div>
                    <b className="list-name">{key.name}</b>
                    <p className="note">
                      <code>{key.key_prefix}…</code>
                    </p>
                  </div>
                  <p className="note">{key.last_used_at ? `Last used ${formatDay(key.last_used_at)}` : "Never used"}</p>
                  <p className="note">{key.revoked_at && `Revoked ${formatDay(key.revoked_at)}`}</p>
                </li>
              ))}
            </ul>
            {(revoked.count ?? 0) > gone.length && <p className="note">These are the {gone.length} most recent.</p>}
          </details>
        </div>
      )}

      <section className="guide">
        <div>
          <h2 className="t-3">Send your first statement</h2>
          <p>
            The verdict and its reasons come back in the response. The <Link href="/developers">developer guide</Link> has the full reply, the error codes and the command line tool.
          </p>
        </div>
        <CurlExample />
      </section>
    </AppPage>
  );
}
