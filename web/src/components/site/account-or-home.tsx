"use client";

import Link from "next/link";
import { useSessionEmail } from "./use-session-email";

/** Back to where this person works: their reports, or the front page. */
export default function AccountOrHome() {
  const signedIn = useSessionEmail() !== null;
  return (
    <Link href={signedIn ? "/documents" : "/"} className="btn btn-line">
      {signedIn ? "Your reports" : "Go to the home page"}
    </Link>
  );
}
