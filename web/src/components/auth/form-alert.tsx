import type { ReactNode } from "react";
import Link from "next/link";

/** A message that sits right by the control it is about. */
export default function FormAlert({
  tone,
  id,
  title,
  body,
  action,
  children,
}: {
  tone: "error" | "success" | "busy";
  id?: string;
  title: string;
  body?: string;
  action?: { label: string; href: string };
  /** Extra controls, e.g. a resend button. */
  children?: ReactNode;
}) {
  return (
    <div id={id} className="alert" data-tone={tone} role={tone === "error" ? "alert" : "status"}>
      <p>
        <b>{title}</b> {body}
      </p>
      {action && (
        <Link href={action.href} className="textbtn">
          {action.label}
        </Link>
      )}
      {children}
    </div>
  );
}
