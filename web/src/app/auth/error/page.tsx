import Link from "next/link";
import AuthPage from "@/components/auth/auth-page";
import { linkError } from "@/components/auth/auth-errors";
import { EmailField, SubmitButton } from "@/components/auth/fields";
import GoogleForm from "@/components/auth/google-form";
import HashForward from "@/components/auth/hash-forward";
import { resendConfirmation } from "@/app/signup/actions";

export const metadata = { title: "That link didn’t work · ProofMart", robots: { index: false } };

// The PKCE callback lands here when a mailed or OAuth link can't be exchanged
// for a session. Each cause gets the one next step that fits it. Only when the
// cause doesn't say which flow the person was in do we ask.

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[]; error_code?: string | string[]; error_description?: string | string[] }>;
}) {
  const sp = await searchParams;
  const { kind, title, body, reference } = linkError({ error: one(sp.error), error_code: one(sp.error_code), error_description: one(sp.error_description) });

  return (
    <AuthPage
      title={title}
      lede={body}
      foot={
        reference && (
          <>
            If you write to us about this, mention <code>{reference}</code>.
          </>
        )
      }
    >
      {kind === "missing" && <HashForward />}

      {kind === "cancelled" && (
        <>
          <GoogleForm>Try Google again</GoogleForm>
          <Link href="/login" className="btn">
            Sign in with email
          </Link>
        </>
      )}

      {kind === "server" && (
        <>
          <Link href="/login" className="btn">
            Try again
          </Link>
          <p className="note">
            Were you resetting your password? <Link href="/account/reset-password">Send a new link</Link>
          </p>
        </>
      )}

      {kind === "expired" && (
        <>
          <form action={resendConfirmation} className="form" data-main>
            <b>Confirming your email?</b>
            <EmailField restore label="Email you signed up with" />
            <SubmitButton pendingLabel="Sending">Send a new link</SubmitButton>
          </form>
          <p className="note">
            Resetting your password instead? <Link href="/account/reset-password">Send a reset link</Link>
          </p>
        </>
      )}

      {(kind === "browser" || kind === "missing" || kind === "unknown") && (
        <>
          <h2 className="t-3">What were you doing?</h2>
          <Link href="/login" className="btn">
            Signing in
          </Link>
          <Link href="/signup?check-email=1" className="btn btn-line">
            Confirming my email
          </Link>
          <Link href="/account/reset-password" className="btn btn-line">
            Resetting my password
          </Link>
        </>
      )}
    </AuthPage>
  );
}
