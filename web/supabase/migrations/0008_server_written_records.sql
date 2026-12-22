-- Verification results and dossier signatures are written by the server
-- (service role) only. Owners keep read and delete on their documents.
-- Apply after deploying the code that writes through the service client.

drop policy if exists "documents are insertable by their owner" on public.documents;
drop policy if exists "documents are updatable by their owner" on public.documents;
revoke insert, update on public.documents from anon, authenticated;

drop policy if exists "signatures are insertable by their owner" on public.verification_signatures;
revoke insert, update, delete on public.verification_signatures from anon, authenticated;

-- Only the server calls the rate limiter.
revoke execute on function public.check_rate_limit(text, timestamptz, integer) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, timestamptz, integer) to service_role;
