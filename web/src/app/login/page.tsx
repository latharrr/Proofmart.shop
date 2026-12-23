import Link from "next/link";
import AuthPage from "@/components/auth/auth-page";
import { loginError } from "@/components/auth/auth-errors";
import { EmailField, PasswordField, ResendButton, SubmitButton } from "@/components/auth/fields";
import FormAlert from "@/components/auth/form-alert";
import GoogleForm from "@/components/auth/google-form";
import { resendConfirmation } from "@/app/signup/actions";
import { safeNext } from "@/lib/safe-next";
import { login } from "./actions";

export const metadata = { title: "Sign in · ProofMart" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string | string[]; next?: string | string[] }> }) {
  const params = await searchParams;
  const next = safeNext(one(params.next));
  const error = one(params.error);
  // The query text is only matched against known causes, never printed.
  const err = error ? loginError(error) : null;
  const at = (field: string) =>
    err?.field === field && (
      <FormAlert id="login-error" tone="error" title={err.title} body={err.body} action={err.action}>
        {err.resend && <ResendButton action={resendConfirmation} />}
      </FormAlert>
    );
  const props = (field: string) => ({ invalid: err?.field === field, describedBy: err?.field === field ? "login-error" : undefined, autoFocus: err?.field === field, error: at(field) });

  return (
    <AuthPage
      title="Sign in"
      lede={next === "/check" ? "Then we’ll check your statement again and keep the report." : "Your reports are where you left them."}
      foot={
        <>
          New to ProofMart? <Link href="/signup">Create a free account</Link>
        </>
      }
    >
      <GoogleForm error={at("google")}>Continue with Google</GoogleForm>
      <p className="or">or with your email</p>
      <form action={login} className="form" data-main>
        {at("form")}
        <input type="hidden" name="next" value={next} />
        <EmailField restore={!!err} {...props("email")} />
        <PasswordField
          autoComplete="current-password"
          {...props("password")}
          aside={
            !err?.action && (
              <Link href="/account/reset-password" className="field-aside">
                Forgot password?
              </Link>
            )
          }
        />
        <SubmitButton pendingLabel="Signing in">Sign in</SubmitButton>
      </form>
    </AuthPage>
  );
}
