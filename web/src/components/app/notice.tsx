import Link from "next/link";
import type { ReactNode } from "react";

/** A page or list that has nothing to show, and the way on from there. */
export default function Notice({ title, children, action, alert }: { title: string; children: ReactNode; action?: { label: string; href: string }; alert?: boolean }) {
  return (
    <div className="notice" role={alert ? "alert" : undefined}>
      <h2 className="t-3">{title}</h2>
      <p>{children}</p>
      {action && (
        <Link href={action.href} className="btn btn-sm btn-line">
          {action.label}
        </Link>
      )}
    </div>
  );
}
