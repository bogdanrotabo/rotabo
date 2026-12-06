-- get_own_listing handed every live listing's contact details to anyone.
--
-- It is SECURITY DEFINER, granted to anon, and answered for any listing id
-- with name, phone, email, city, country, address and note -- no token, no
-- session, no ownership check. The id is not a secret: list_public_members()
-- (0010) returns it for every live listing, on purpose, because "the id alone
-- unlocks nothing". With this function it unlocked everything. Audit of
-- 2026-12-06, run as the anon role against production (counts only):
--
--   select count(*), count(o.phone), count(o.email), count(o.address)
--   from list_public_members() m, lateral get_own_listing(m.id) o;
--   -> 20 | 20 | 20 | 20
--
-- i.e. the phone, email and address behind the paid viewer gate, for every
-- live listing, for free, in two requests.
--
-- Now: the private columns come back only to the signed-in owner of the row
-- (auth.uid() = user_id, the same rule as the "owners can read their own
-- listings" policy). Anyone else holding an id gets what the privacy page
-- already calls public -- first name, town, country -- plus visible_until,
-- which get_listing_status already answers for any id. phone and email are
-- never returned: browse.html, the only caller, does not read them.
--
-- Same signature and return type, so create or replace is enough and the
-- existing grants stay as they are.

create or replace function public.get_own_listing(p_id uuid)
returns table (
  name          text,
  phone         text,
  email         text,
  city          text,
  country       text,
  address       text,
  note          text,
  visible_until timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    case when l.user_id is not null and l.user_id = (select auth.uid())
         then l.name
         else (regexp_split_to_array(btrim(coalesce(l.name, '')), '\s+'))[1]
    end,
    null::text,
    null::text,
    l.city,
    l.country,
    case when l.user_id is not null and l.user_id = (select auth.uid()) then l.address end,
    case when l.user_id is not null and l.user_id = (select auth.uid()) then l.note end,
    l.visible_until
  from public.listings l
  where l.id = p_id and l.visible_until is not null;
$$;
