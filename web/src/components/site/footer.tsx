import Link from "next/link";
import Logo from "./logo";

const LINKS = [
  [
    { href: "/check", label: "Check a statement" },
    { href: "/#how", label: "How it works" },
    { href: "/#pricing", label: "Pricing" },
    { href: "/developers", label: "Developers" },
  ],
  [
    { href: "/security", label: "Security" },
    { href: "/privacy", label: "Privacy" },
    { href: "/terms", label: "Terms" },
    { href: "/refunds", label: "Refunds" },
    { href: "/contact", label: "Contact" },
  ],
];

export default function Footer() {
  return (
    <footer className="foot">
      <div className="foot-in">
        <div>
          <Logo />
          <p>Adds up every row of a PDF bank statement and shows you where the numbers stop agreeing.</p>
        </div>
        <nav className="foot-cols" aria-label="Footer">
          {LINKS.map((links, i) => (
            <ul key={i}>
              {links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href}>{l.label}</Link>
                </li>
              ))}
            </ul>
          ))}
        </nav>
        <small>Statements shown on this site are samples. No real person, account or bank is behind them.</small>
      </div>
    </footer>
  );
}
