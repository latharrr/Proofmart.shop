import Link from "next/link";

/** Two sheets printed a little out of register: the statement in blue, the recount in pink, ink where they agree. */
export function LogoMark() {
  return (
    <svg viewBox="0 0 25 28" aria-hidden="true">
      <rect data-plate="a" width="17" height="21" fill="#2a3bff" />
      <rect data-plate="b" x="8" y="7" width="17" height="21" fill="#ff7fae" />
      <rect x="8" y="7" width="9" height="14" fill="#1b1147" />
    </svg>
  );
}

export default function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="brand" aria-label="ProofMart home">
      <LogoMark />
      <span>ProofMart</span>
    </Link>
  );
}
