import Link from "next/link";
import AuthPage from "@/components/auth/auth-page";
import { resendNotice, signupError } from "@/components/auth/auth-errors";
import { EmailField, PasswordField, SubmitButton } from "@/components/auth/fields";
import FormAlert from "@/components/auth/form-alert";
import GoogleForm from "@/components/auth/google-form";
import { PLANS } from "@/lib/billing/plans";
import { resendConfirmation, signup } from "./actions";

export const metadata = { title: "Create an account · ProofMart" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const signIn = (
  <>
    Already have an account? <Link href="/login">Sign in</Link>
  </>
);

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[]; "check-email"?: string | string[]; resend?: string | string[] }>;
}) {
  const params = await searchParams;

  if (one(params["check-email"])) {
    const resend = one(params.resend);
    const notice = resendNotice(resend);
    return (
      <AuthPage title="Check your inbox" lede="We’ve emailed you a link. Open it in this browser and you’ll be signed in." foot={signIn}>
        <form action={resendConfirmation} className="form" data-main>
          <p>
            <b>Nothing after a minute?</b> Look in spam or promotions, or send it again.
          </p>
          <EmailField
            restore
            label="Email you signed up with"
            invalid={resend === "missing" || resend === "error"}
            describedBy={notice ? "resend-notice" : undefined}
            error={notice && <FormAlert id="resend-notice" {...notice} />}
          />
          <SubmitButton pendingLabel="Sending">Send the link again</SubmitButton>
        </form>
        <p className="note">
          Typed the wrong address? <Link href="/signup">Start again</Link>
        </p>
      </AuthPage>
    );
  }

  const error = one(params.error);
  // The query text is only matched against known causes, never printed.
  const err = error ? signupError(error) : null;
  const at = (field: string) => err?.field === field && <FormAlert id="signup-error" tone="error" title={err.title} body={err.body} action={err.action} />;
  const props = (field: string) => ({ invalid: err?.field === field, describedBy: err?.field === field ? "signup-error" : undefined, autoFocus: err?.field === field, error: at(field) });

  return (
    <AuthPage
      title="Keep every report"
      lede={`A free account saves each check with a signed PDF for the loan file, and gives you ${PLANS.free.monthlyVerifyLimit} API calls a month. No card.`}
      foot={signIn}
    >
      <GoogleForm error={at("google")}>Continue with Google</GoogleForm>
      <p className="or">or with your email</p>
      <form action={signup} className="form" data-main>
        {at("form")}
        <EmailField restore={!!err} {...props("email")} />
        <PasswordField label="Choose a password" autoComplete="new-password" minLength={6} hint="At least 6 characters." {...props("password")} />
        <SubmitButton pendingLabel="Creating your account">Create account</SubmitButton>
      </form>
      <p className="note">
        By creating an account you agree to the <Link href="/terms">terms</Link> and the <Link href="/privacy">privacy policy</Link>.
      </p>
    </AuthPage>
  );
}
