-- 0022: HAULS is free and everyone can track up to 50 products. Run in the Supabase SQL editor after 0021. Safe to run twice.
-- Only the number changes: the same function as 0018 (live rows are capped; all rows of a person, deleted ones included, stay capped at 500).
-- No existing row is touched. The extension enforces the same limit (analysis.js LIMITS).
create or replace function public.ext_watchlist_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare cap constant int := 50; live int; total int;
begin
  if tg_op = 'UPDATE' and (new.deleted_at is not null or old.deleted_at is null) then return new; end if; -- delete / edit of an existing row: neither count changes
  perform pg_advisory_xact_lock(hashtext(new.user_id::text));
  if tg_op = 'INSERT' and not exists (select 1 from public.ext_watchlist w where w.user_id = new.user_id and w.product_key = new.product_key) then -- a genuinely new row
    select count(*) into total from public.ext_watchlist w where w.user_id = new.user_id;
    if total >= 500 then
      delete from public.ext_watchlist w where w.user_id = new.user_id and w.deleted_at is not null and w.deleted_at < now() - interval '24 hours';
      select count(*) into total from public.ext_watchlist w where w.user_id = new.user_id;
      if total >= 500 then
        raise exception 'watchlist_limit_reached' using errcode = 'P0001', hint = 'at most 500 watchlist rows (including deleted ones) per account';
      end if;
    end if;
  end if;
  if new.deleted_at is not null then return new; end if;                       -- soft-deleted row: never counts
  if tg_op = 'INSERT' and exists (select 1 from public.ext_watchlist w
       where w.user_id = new.user_id and w.product_key = new.product_key and w.deleted_at is null)
    then return new; end if;                                                   -- upsert onto a live row = an edit
  select count(*) into live from public.ext_watchlist w where w.user_id = new.user_id and w.deleted_at is null;
  if live >= cap then
    raise exception 'watchlist_limit_reached' using errcode = 'P0001', hint = format('you can track up to %s products', cap);
  end if;
  return new;
end $$;
comment on function public.ext_watchlist_limit() is 'HAULS ext: at most 50 live watchlist rows per account, and a hard ceiling of 500 rows including tombstones.';
