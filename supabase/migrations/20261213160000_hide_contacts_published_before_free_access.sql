-- Contact details stay private for listings published before free access.
--
-- On 2026-12-07 (20261207120000_free_access_for_everyone.sql) every listing's
-- phone, email, street address and note became visible to anyone. Everyone
-- who had published before then did so under a privacy policy that promised
-- those details would be shown "only to people with authorised access". That
-- promise is kept for them: their contact details are not returned by the
-- public detail functions, and the page offers to pass a message on through
-- support@rotabo.app instead.
--
-- contact_public is the switch, per row. New rows default to true: the
-- listing form now says the details are public. An older row becomes public
-- only when its author asks (support sets the flag to true).

alter table public.listings  add column if not exists contact_public boolean not null default true;
alter table public.companies add column if not exists contact_public boolean not null default true;

-- 2026-12-07 22:43 Europe/Zurich, the moment free access went live.
update public.listings  set contact_public = false where created_at < '2026-12-07 21:43:23+00';
update public.companies set contact_public = false where created_at < '2026-12-07 21:43:23+00';

create or replace function public.get_listing_details_by_id(p_id uuid, p_token text default null)
 returns table(phone text, address text, note text, email text)
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select case when l.contact_public then l.phone end,
         case when l.contact_public then l.address end,
         case when l.contact_public then l.note end,
         case when l.contact_public then l.email end
  from public.listings l
  where l.id = p_id and l.visible_until is not null and l.visible_until > now();
$function$;

create or replace function public.get_listing_details(p_number bigint, p_token text default null)
 returns table(number bigint, name text, category text, role text, city text, country text, phone text, address text, note text, email text)
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select rn.number, l.name, l.category, l.role, l.city, l.country,
         case when l.contact_public then l.phone end,
         case when l.contact_public then l.address end,
         case when l.contact_public then l.note end,
         case when l.contact_public then l.email end
  from public.listings l
  join public.rotabo_numbers rn on rn.email = lower(trim(l.email))
  where rn.number = p_number
    and l.visible_until is not null and l.visible_until > now()
  order by l.created_at desc;
$function$;

create or replace function public.company_details_by_id(p_id uuid, p_token text)
 returns table(id uuid, name text, domain text, category text, role text, country text, city text, address text, phone text, email text, website_url text, reg_no text, note text)
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select c.id, c.name, c.domain, c.category, c.role,
         c.country, c.city,
         case when c.contact_public then c.address end,
         case when c.contact_public then c.phone end,
         case when c.contact_public then c.email end,
         c.website_url, c.reg_no,
         case when c.contact_public then c.note end
  from public.companies c
  where c.id = p_id
    and c.visible_until is not null and c.visible_until > now()
    and public.viewer_has_access_for(p_token, c.category);
$function$;
