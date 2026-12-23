import { redirect } from "next/navigation";
import AuthPage from "@/components/auth/auth-page";
import { updatePasswordError } from "@/components/auth/auth-errors";
import { PasswordField, SubmitButton } from "@/components/auth/fields";
import FormAlert from "@/components/auth/form-alert";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { updatePassword } from "./actions";

export const metadata = { title: "Choose a new password · ProofMart" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function UpdatePasswordPage({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  const error = one((await searchParams).error);

  if (!isSupabaseConfigured()) redirect("/account/reset-password");
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/account/reset-password");

  const email = typeof data.claims.email === "string" ? data.claims.email : null;
  // The query text is only matched against known causes, never printed.
  const err = error ? updatePasswordError(error) : null;
  const alert = err && <FormAlert id="update-error" tone="error" title={err.title} body={err.body} action={err.action} />;
  const onField = err?.field === "password";

  return (
    <AuthPage title="Choose a new password" lede={email ? `For ${email}. You’ll stay signed in.` : "You’ll stay signed in."}>
      <form action={updatePassword} className="form" data-main>
        {!onField && alert}
        {/* Lets password managers file the new password under the right account. */}
        {email && <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />}
        <PasswordField
          label="New password"
          autoComplete="new-password"
          minLength={6}
          hint="At least 6 characters."
          invalid={onField}
          describedBy={err ? "update-error" : undefined}
          error={onField && alert}
          autoFocus
        />
        <SubmitButton pendingLabel="Saving">Save new password</SubmitButton>
      </form>
    </AuthPage>
  );
}
