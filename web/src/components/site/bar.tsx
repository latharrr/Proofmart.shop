"use client";

import Link from "next/link";
import { signOutAction } from "@/components/app/actions";
import Logo from "./logo";
import Menu from "./menu";
import { useSessionEmail } from "./use-session-email";

const SITE = [
  { href: "/#how", label: "How it works" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/developers", label: "Developers" },
];

export const APP = [
  { href: "/documents", label: "Reports" },
  { href: "/account/api-keys", label: "API keys" },
  { href: "/account/webhooks", label: "Webhooks" },
  { href: "/account/billing", label: "Billing" },
];

/**
 * The one header. Public pages show the site links; signed-in pages pass
 * `app` and the address they already verified on the server.
 */
export default function Bar({ app = false, current, email: known, cta = true }: { app?: boolean; current?: string; email?: string | null; cta?: boolean }) {
  const email = useSessionEmail(known);
  const signedIn = app || email !== null;
  const links = app ? APP : signedIn ? [...SITE, APP[0]] : SITE;

  const nav = links.map((l) => (
    <Link key={l.href} href={l.href} aria-current={l.href === current ? "page" : undefined}>
      {l.label}
    </Link>
  ));
  const account = (
    <>
      <p className="menu-who">{email ?? "Your account"}</p>
      <Link href="/account/update-password">Change password</Link>
      <form action={signOutAction}>
        <button type="submit">Sign out</button>
      </form>
    </>
  );

  return (
    <header className="bar" data-tone={app ? "paper" : undefined}>
      <div className="bar-in">
        <Logo href={app ? "/documents" : "/"} />
        <nav className="bar-links" aria-label="Main">
          {nav}
          {signedIn ? (
            <Menu label="Account" summary="Account">
              {account}
            </Menu>
          ) : (
            <Link href="/login">Sign in</Link>
          )}
        </nav>
        {cta && (
          <Link href="/check" className="btn btn-sm">
            Check a statement
          </Link>
        )}
        <Menu
          className="bar-phone"
          label="Menu"
          summary={
            <svg width="22" height="14" viewBox="0 0 22 14" aria-hidden="true">
              <path d="M0 1.5h22M0 12.5h22" stroke="currentColor" strokeWidth="2.6" />
            </svg>
          }
        >
          {nav}
          {signedIn ? (
            account
          ) : (
            <>
              <Link href="/login">Sign in</Link>
              <Link href="/signup">Create account</Link>
            </>
          )}
        </Menu>
      </div>
    </header>
  );
}
