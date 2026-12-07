-- Rotabo is free for everyone (operator's decision, 2026-12-07): no account,
-- no payment, anyone sees every listing -- offers and requests -- with its
-- contact details. The access checks now always say yes, and the detail
-- RPCs no longer need a viewer token.

create or replace function public.viewer_has_access(p_token text)
 returns boolean
 language sql
 stable security definer
 set search_path to 'public'
as $function$ select true; $function$;

create or replace function public.viewer_has_access_for(p_token text, p_category text)
 returns boolean
 language sql
 stable security definer
 set search_path to 'public'
as $function$ select true; $function$;

create or replace function public.get_listing_details_by_id(p_id uuid, p_token text default null)
 returns table(phone text, address text, note text, email text)
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select l.phone, l.address, l.note, l.email
  from public.listings l
  where l.id = p_id and l.visible_until is not null and l.visible_until > now();
$function$;

create or replace function public.get_listing_details(p_number bigint, p_token text default null)
 returns table(number bigint, name text, category text, role text, city text, country text, phone text, address text, note text, email text)
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select rn.number, l.name, l.category, l.role, l.city, l.country, l.phone, l.address, l.note, l.email
  from public.listings l
  join public.rotabo_numbers rn on rn.email = lower(trim(l.email))
  where rn.number = p_number
    and l.visible_until is not null and l.visible_until > now()
  order by l.created_at desc;
$function$;
