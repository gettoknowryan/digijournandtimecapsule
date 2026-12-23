-- Run once in a new Supabase project. Entries are drafts until explicitly sealed.
begin;
create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  title text not null check (length(trim(title)) between 1 and 120),
  unlock_at timestamptz,
  unique(owner_id, id)
);
create index journal_by_date on public.journal_entries(owner_id, created_at desc);

create table public.journal_content (
  entry_id uuid primary key,
  owner_id uuid not null default auth.uid(),
  body text not null default '' check(length(body)<=30000),
  category text not null default 'Personal' check(length(category) between 1 and 40),
  mood text not null default 'Happy',
  theme smallint not null default 0 check(theme between 0 and 2),
  sticker text not null default '',
  favorite boolean not null default false,
  foreign key(owner_id,entry_id) references public.journal_entries(owner_id,id) on delete cascade
);
alter table public.journal_entries enable row level security;
alter table public.journal_content enable row level security;
revoke all on public.journal_entries,public.journal_content from anon,authenticated,public;
grant select,insert(title),update(title,unlock_at),delete on public.journal_entries to authenticated;
grant select,insert,update(body,category,mood,theme,sticker,favorite),delete on public.journal_content to authenticated;

create policy own_headers on public.journal_entries for select to authenticated
  using (owner_id=(select auth.uid()));
create policy create_draft on public.journal_entries for insert to authenticated
  with check (owner_id=(select auth.uid()) and unlock_at is null);
create policy edit_or_seal on public.journal_entries for update to authenticated
  using (owner_id=(select auth.uid()) and (unlock_at is null or unlock_at<=now()))
  with check (owner_id=(select auth.uid()));
create policy remove_open on public.journal_entries for delete to authenticated
  using (owner_id=(select auth.uid()) and (unlock_at is null or unlock_at<=now()));

-- Security invoker. The same predicate protects content and private storage.
create function public.journal_is_open(target text) returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists(select 1 from public.journal_entries
    where id::text=target and owner_id=auth.uid() and (unlock_at is null or unlock_at<=now()))
$$;
revoke all on function public.journal_is_open(text) from public;
grant execute on function public.journal_is_open(text) to authenticated;
create policy own_open_content on public.journal_content for all to authenticated
  using (owner_id=(select auth.uid()) and public.journal_is_open(entry_id::text))
  with check (owner_id=(select auth.uid()) and public.journal_is_open(entry_id::text));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('tomoni-private','tomoni-private',false,8388608,
 array['image/jpeg','image/png','image/gif','image/webp','audio/webm','audio/mpeg','audio/ogg','audio/wav','audio/mp4','video/webm','video/mp4','video/quicktime']);
-- Object key = user UUID / entry UUID / random file name.
create policy own_open_media on storage.objects for all to authenticated
  using (bucket_id='tomoni-private' and split_part(name,'/',1)=(select auth.uid())::text
    and public.journal_is_open(split_part(name,'/',2)))
  with check (bucket_id='tomoni-private' and split_part(name,'/',1)=(select auth.uid())::text
    and public.journal_is_open(split_part(name,'/',2)));
commit;
