-- Campus Capsule M5.9: run ONCE in Supabase SQL Editor before enabling login.
-- Every archive ZIP is private in Supabase Storage. Public access is disabled.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('campus-capsule-archives', 'campus-capsule-archives', false, 52428800, array['application/zip'])
on conflict (id) do update set public = false, file_size_limit = 52428800,
  allowed_mime_types = array['application/zip'];

create table if not exists public.capsule_archives (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null default 0 check (revision >= 0),
  object_path text not null,
  updated_at timestamptz not null default now()
);
alter table public.capsule_archives enable row level security;
revoke all on public.capsule_archives from anon, authenticated;
grant select on public.capsule_archives to authenticated;
drop policy if exists "Read own archives" on public.capsule_archives;
create policy "Read own archives" on public.capsule_archives for select to authenticated
  using ((select auth.uid()) = user_id);

-- RLS: only the authenticated user's own folder can be accessed.
drop policy if exists "Archive upload to own folder" on storage.objects;
create policy "Archive upload to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'campus-capsule-archives' and
    (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Archive download from own folder" on storage.objects;
create policy "Archive download from own folder" on storage.objects for select to authenticated
  using (bucket_id = 'campus-capsule-archives' and
    (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Archive delete from own folder" on storage.objects;
create policy "Archive delete from own folder" on storage.objects for delete to authenticated
  using (bucket_id = 'campus-capsule-archives' and
    (storage.foldername(name))[1] = (select auth.uid())::text);

-- Owner-only and optimistic-locking: no silent clobbering from another device.
create or replace function public.commit_capsule_archive(expected_revision bigint, next_object_path text)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  result_revision bigint;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  if next_object_path !~ ('^' || uid::text || '/[0-9a-f-]{36}[.]zip$') then
    raise exception 'Invalid archive path';
  end if;
  if not exists (select 1 from storage.objects
    where bucket_id = 'campus-capsule-archives' and name = next_object_path)
  then raise exception 'Archive upload not found'; end if;
  if expected_revision is null then
    insert into public.capsule_archives(user_id, revision, object_path)
    values (uid, 1, next_object_path) on conflict (user_id) do nothing
    returning revision into result_revision;
  else
    update public.capsule_archives
    set revision = revision + 1, object_path = next_object_path, updated_at = now()
    where user_id = uid and revision = expected_revision
    returning revision into result_revision;
  end if;
  if result_revision is null then
    raise exception 'ARCHIVE_CONFLICT: another device updated the archive';
  end if;
  return result_revision;
end;
$$;
revoke all on function public.commit_capsule_archive(bigint,text) from public, anon;
grant execute on function public.commit_capsule_archive(bigint,text) to authenticated;
