-- Supabase Storage: private buckets. Supabase-only (skipped by the local Postgres test harness).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('opportunity-docs', 'opportunity-docs', false, 52428800,
   array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/msword','text/plain']),
  ('vendor-docs', 'vendor-docs', false, 20971520,
   array['application/pdf','image/png','image/jpeg'])
on conflict (id) do nothing;

create policy "staff read opportunity docs" on storage.objects for select to authenticated
  using (bucket_id in ('opportunity-docs','vendor-docs') and public.is_staff());
create policy "staff write opportunity docs" on storage.objects for insert to authenticated
  with check (bucket_id in ('opportunity-docs','vendor-docs') and public.is_staff());
