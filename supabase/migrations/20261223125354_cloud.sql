begin;
alter table public.journal_content add column attachments text[] not null default '{}'
  check (cardinality(attachments)<=8);
grant update(attachments) on public.journal_content to authenticated;

-- Upload files against an open header, then write content and seal in one transaction.
create function public.save_journal(target uuid, doc jsonb, files text[], opens timestamptz)
returns void language plpgsql security invoker set search_path='' as $$
declare
  previous timestamptz;
begin
  select unlock_at into previous from public.journal_entries
    where id=target and owner_id=auth.uid() for update;
  if not found or previous>now() then
    raise exception 'Entry missing or sealed';
  end if;
  if opens is distinct from previous and opens is not null and opens<=now() then
    raise exception 'Choose a future date';
  end if;
  if exists(select 1 from unnest(files) f where f is null or f !~ '^[a-f0-9-]{36}$') then
    raise exception 'Invalid attachment';
  end if;
  insert into public.journal_content(entry_id,body,category,mood,theme,sticker,favorite,attachments)
  values(target,doc->>'body',btrim(doc->>'category'),doc->>'mood',(doc->>'theme')::smallint,
    doc->>'sticker',(doc->>'favorite')::boolean,files)
  on conflict(entry_id) do update set body=excluded.body,category=excluded.category,
    mood=excluded.mood,theme=excluded.theme,sticker=excluded.sticker,
    favorite=excluded.favorite,attachments=excluded.attachments;
  update public.journal_entries set title=btrim(doc->>'title'),unlock_at=opens where id=target;
end $$;
revoke all on function public.save_journal(uuid,jsonb,text[],timestamptz) from public;
grant execute on function public.save_journal(uuid,jsonb,text[],timestamptz) to authenticated;
commit;
