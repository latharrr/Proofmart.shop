import Link from "next/link";
import AuthPage from "@/components/auth/auth-page";
import { EmailField, SubmitButton } from "@/components/auth/fields";
import { requestPasswordReset } from "./actions";

export const metadata = { title: "Reset your password · ProofMart" };

const foot = (
  <>
    Remembered it? <Link href="/login">Back to sign in</Link>
  </>
);

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ sent?: string | string[]; busy?: string | string[] }> }) {
  const { sent, busy } = await searchParams;
  const [title, lede] = busy
    ? ["That email didn’t go out", "A lot of reset emails are being sent right now. Wait a few minutes, then send yours again. Your password hasn’t changed."]
    : sent
      ? ["Check your inbox", "If that address has a ProofMart account, we send a reset link to it. Open the link in this browser to choose a new password."]
      : ["Reset your password", "Enter the email you sign in with and we’ll send you a link."];

  return (
    <AuthPage title={title} lede={lede} foot={foot}>
      <form action={requestPasswordReset} className="form" data-main>
        {sent && !busy && (
          <p role="status">
            <b>Nothing after a few minutes?</b> Look in spam or promotions, or send it again.
          </p>
        )}
        <EmailField restore autoFocus={!sent && !busy} />
        <SubmitButton pendingLabel="Sending">{sent || busy ? "Send the link again" : "Send the link"}</SubmitButton>
      </form>
      <p className="note">
        Signed up with Google? There’s no password to reset. <Link href="/login">Continue with Google</Link>
      </p>
    </AuthPage>
  );
}
