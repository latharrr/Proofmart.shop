import type { ReactNode } from "react";
import { signInWithGoogle } from "@/app/login/actions";
import SubmitButton from "@/components/site/submit-button";
import GoogleMark from "./google-mark";

export default function GoogleForm({ children, error }: { children: ReactNode; error?: ReactNode }) {
  return (
    <form action={signInWithGoogle} className="form">
      <SubmitButton className="btn btn-line" pendingLabel="Opening Google">
        <GoogleMark />
        {children}
      </SubmitButton>
      {error}
    </form>
  );
}
