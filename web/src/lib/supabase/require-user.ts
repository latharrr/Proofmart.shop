import "server-only";

import { redirect } from "next/navigation";
import { createClient, getVerifiedClaims, isSupabaseConfigured } from "./server";

/** The signed-in person, or off to sign in and back to `path`. */
export async function requireUser(path: string) {
  const login = `/login?next=${encodeURIComponent(path)}`;
  if (!isSupabaseConfigured()) redirect(login);
  const supabase = await createClient();
  const { data } = await getVerifiedClaims(supabase);
  const userId = data?.claims?.sub;
  if (typeof userId !== "string") redirect(login);
  const email = data?.claims?.email;
  return { supabase, userId, email: typeof email === "string" ? email : null };
}
