"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/**
 * Who is signed in. Public pages are static and shared by every visitor, so the
 * server always sends them signed out and the browser swaps the account in
 * after hydration. Pass `known` where the server already checked.
 */
export function useSessionEmail(known?: string | null): string | null {
  const [email, setEmail] = useState<string | null>(null);
  useEffect(() => {
    if (known !== undefined || !isSupabaseConfigured()) return;
    const { auth } = createClient();
    void auth.getSession().then(({ data }) => setEmail(data.session?.user.email ?? null));
    const { data } = auth.onAuthStateChange((_event, session) => setEmail(session?.user.email ?? null));
    return () => data.subscription.unsubscribe();
  }, [known]);
  return known ?? email;
}
