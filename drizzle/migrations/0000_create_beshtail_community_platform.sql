create type public.app_role as enum ('admin','user','driver','doctor','teacher','craftsman','shop_owner','delivery');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  area text not null default 'بشتيل',
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique(user_id, role)
);
grant select, insert, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create index user_roles_user_id_idx on public.user_roles(user_id);

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "profiles read own or admin" on public.profiles for select to authenticated
using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "profiles insert own" on public.profiles for insert to authenticated
with check (id = (select auth.uid()));
create policy "profiles update own or admin" on public.profiles for update to authenticated
using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')))
with check (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "roles read own or admin" on public.user_roles for select to authenticated
using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "users add non admin roles" on public.user_roles for insert to authenticated
with check ((user_id = (select auth.uid()) and role <> 'admin') or (select public.has_role((select auth.uid()), 'admin')));
create policy "admins delete roles" on public.user_roles for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name) values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', '')) on conflict (id) do nothing;
  insert into public.user_roles (user_id, role) values (new.id, 'user') on conflict do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.providers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  category text not null,
  name text not null,
  role_label text not null,
  service text not null,
  description text not null default '',
  area text not null,
  price numeric not null default 0,
  schedule text not null default '',
  phone text not null,
  address text not null default '',
  latitude double precision,
  longitude double precision,
  vehicle_type text,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  approved_at timestamptz
);
grant select on public.providers to anon;
grant select, insert, update, delete on public.providers to authenticated;
grant all on public.providers to service_role;
alter table public.providers enable row level security;
create index providers_owner_created_idx on public.providers(owner_id, created_at desc);
create index providers_public_idx on public.providers(status, category, area);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  description text not null default '',
  price numeric not null default 0,
  stock integer not null default 0,
  area text not null,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);
grant select on public.products to anon;
grant select, insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create index products_owner_created_idx on public.products(owner_id, created_at desc);
create index products_provider_idx on public.products(provider_id);

create or replace function public.enforce_listing_moderation() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.status is distinct from old.status and not public.has_role(auth.uid(), 'admin') then
    raise exception 'Only administrators can change moderation status';
  end if;
  if tg_op = 'UPDATE' and new.owner_id is distinct from old.owner_id then
    raise exception 'Ownership cannot be changed';
  end if;
  if tg_op = 'UPDATE' and new.status = 'approved' and old.status is distinct from 'approved' then new.approved_at = now(); end if;
  return new;
end;
$$;
create trigger providers_moderation before update on public.providers for each row execute function public.enforce_listing_moderation();

create policy "providers public approved" on public.providers for select to anon using (status = 'approved');
create policy "providers authenticated read" on public.providers for select to authenticated
using (status = 'approved' or owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "providers insert own pending" on public.providers for insert to authenticated
with check (owner_id = (select auth.uid()) and status = 'pending');
create policy "providers update own or admin" on public.providers for update to authenticated
using (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')))
with check (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "providers delete own or admin" on public.providers for delete to authenticated
using (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create or replace function public.enforce_product_moderation() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.status is distinct from old.status and not public.has_role(auth.uid(), 'admin') then
    raise exception 'Only administrators can change moderation status';
  end if;
  if tg_op = 'UPDATE' and new.owner_id is distinct from old.owner_id then raise exception 'Ownership cannot be changed'; end if;
  return new;
end;
$$;
create trigger products_moderation before update on public.products for each row execute function public.enforce_product_moderation();
create policy "products public approved" on public.products for select to anon
using (status = 'approved' and exists (select 1 from public.providers p where p.id = provider_id and p.status = 'approved'));
create policy "products authenticated read" on public.products for select to authenticated
using ((status = 'approved' and exists (select 1 from public.providers p where p.id = provider_id and p.status = 'approved')) or owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "products insert own pending" on public.products for insert to authenticated
with check (owner_id = (select auth.uid()) and status = 'pending' and exists (select 1 from public.providers p where p.id = provider_id and p.owner_id = (select auth.uid())));
create policy "products update own or admin" on public.products for update to authenticated
using (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')))
with check (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "products delete own or admin" on public.products for delete to authenticated
using (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  provider_id uuid references public.providers(id) on delete set null,
  category text not null,
  subtype text not null default '',
  status text not null default 'pending',
  area text not null,
  contact_phone text not null,
  address text not null default '',
  pickup text,
  destination text,
  pickup_lat double precision,
  pickup_lng double precision,
  destination_lat double precision,
  destination_lng double precision,
  scheduled_at timestamptz,
  total numeric not null default 0,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.requests to authenticated;
grant all on public.requests to service_role;
alter table public.requests enable row level security;
create index requests_requester_created_idx on public.requests(requester_id, created_at desc);
create index requests_provider_created_idx on public.requests(provider_id, created_at desc);
create index requests_category_status_idx on public.requests(category, status);

create policy "requests participant read" on public.requests for select to authenticated using (
  requester_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin'))
  or exists (select 1 from public.providers p where p.id = provider_id and p.owner_id = (select auth.uid()))
  or (provider_id is null and exists (select 1 from public.providers p where p.owner_id = (select auth.uid()) and p.category = requests.category and p.status = 'approved'))
);
create policy "requests insert own" on public.requests for insert to authenticated
with check (requester_id = (select auth.uid()) and status = 'pending');
create policy "requests participant update" on public.requests for update to authenticated using (
  requester_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin'))
  or exists (select 1 from public.providers p where p.id = provider_id and p.owner_id = (select auth.uid()))
  or (provider_id is null and exists (select 1 from public.providers p where p.owner_id = (select auth.uid()) and p.category = requests.category and p.status = 'approved'))
) with check (
  requester_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin'))
  or exists (select 1 from public.providers p where p.id = provider_id and p.owner_id = (select auth.uid()))
);
create policy "requests requester delete pending" on public.requests for delete to authenticated
using ((requester_id = (select auth.uid()) and status = 'pending') or (select public.has_role((select auth.uid()), 'admin')));

create or replace function public.validate_request_update() returns trigger
language plpgsql security definer set search_path = public as $$
declare owns_provider boolean;
begin
  new.updated_at = now();
  if public.has_role(auth.uid(), 'admin') then return new; end if;
  if auth.uid() = old.requester_id then
    if new.status = 'cancelled' and (to_jsonb(new) - 'status' - 'updated_at') = (to_jsonb(old) - 'status' - 'updated_at') then return new; end if;
    raise exception 'Requester can only cancel the request';
  end if;
  select exists(select 1 from public.providers p where p.owner_id = auth.uid() and p.status = 'approved' and (p.id = old.provider_id or (old.provider_id is null and p.category = old.category)) and (new.provider_id is null or new.provider_id = p.id)) into owns_provider;
  if owns_provider and new.status in ('accepted','rejected','completed') and (to_jsonb(new) - 'status' - 'updated_at' - 'provider_id') = (to_jsonb(old) - 'status' - 'updated_at' - 'provider_id') then return new; end if;
  raise exception 'Invalid provider request update';
end;
$$;
create trigger requests_validate_update before update on public.requests for each row execute function public.validate_request_update();

create table public.news (
  id uuid primary key default gen_random_uuid(), author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null, content text not null, area text not null, status text not null default 'pending', created_at timestamptz not null default now()
);
grant select on public.news to anon;
grant select, insert, delete on public.news to authenticated;
grant update on public.news to authenticated;
grant all on public.news to service_role;
alter table public.news enable row level security;
create index news_author_created_idx on public.news(author_id, created_at desc);
create policy "news public approved" on public.news for select to anon using (status = 'approved');
create policy "news authenticated read" on public.news for select to authenticated using (status = 'approved' or author_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "news insert pending" on public.news for insert to authenticated with check (author_id = (select auth.uid()) and status = 'pending');
create policy "news admin update" on public.news for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "news owner or admin delete" on public.news for delete to authenticated using (author_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create table public.emergencies (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
  description text not null, severity text not null, area text not null, address text not null default '',
  latitude double precision, longitude double precision, public_phone text, status text not null default 'pending', created_at timestamptz not null default now()
);
grant select on public.emergencies to anon;
grant select, insert, delete on public.emergencies to authenticated;
grant update on public.emergencies to authenticated;
grant all on public.emergencies to service_role;
alter table public.emergencies enable row level security;
create index emergencies_user_created_idx on public.emergencies(user_id, created_at desc);
create policy "emergencies public approved" on public.emergencies for select to anon using (status in ('approved','resolved'));
create policy "emergencies authenticated read" on public.emergencies for select to authenticated using (status in ('approved','resolved') or user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "emergencies insert pending" on public.emergencies for insert to authenticated with check (user_id = (select auth.uid()) and status = 'pending');
create policy "emergencies admin update" on public.emergencies for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "emergencies owner or admin delete" on public.emergencies for delete to authenticated using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create table public.emergency_contacts (
  emergency_id uuid primary key references public.emergencies(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  phone text not null, show_phone boolean not null default false
);
grant select, insert, update, delete on public.emergency_contacts to authenticated;
grant all on public.emergency_contacts to service_role;
alter table public.emergency_contacts enable row level security;
create index emergency_contacts_user_idx on public.emergency_contacts(user_id);
create policy "emergency contacts owner or admin" on public.emergency_contacts for select to authenticated using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "emergency contacts insert own" on public.emergency_contacts for insert to authenticated with check (user_id = (select auth.uid()));
create policy "emergency contacts update own or admin" on public.emergency_contacts for update to authenticated using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin'))) with check (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "emergency contacts delete own or admin" on public.emergency_contacts for delete to authenticated using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create table public.reports (
  id uuid primary key default gen_random_uuid(), reporter_id uuid not null references public.profiles(id) on delete cascade,
  report_type text not null, description text not null default '', street text not null, area text not null,
  latitude double precision not null, longitude double precision not null, severity text not null,
  status text not null default 'active', moderation_status text not null default 'pending', confirmations_count integer not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.reports to anon;
grant select, insert, update, delete on public.reports to authenticated;
grant all on public.reports to service_role;
alter table public.reports enable row level security;
create index reports_reporter_created_idx on public.reports(reporter_id, created_at desc);
create index reports_location_idx on public.reports(latitude, longitude);
create policy "reports public approved" on public.reports for select to anon using (moderation_status = 'approved');
create policy "reports authenticated read" on public.reports for select to authenticated using (moderation_status = 'approved' or reporter_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "reports insert pending" on public.reports for insert to authenticated with check (reporter_id = (select auth.uid()) and moderation_status = 'pending');
create policy "reports owner or admin update" on public.reports for update to authenticated using (reporter_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin'))) with check (reporter_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "reports owner or admin delete" on public.reports for delete to authenticated using (reporter_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create or replace function public.enforce_report_moderation() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.moderation_status is distinct from old.moderation_status and not public.has_role(auth.uid(), 'admin') then raise exception 'Only administrators can moderate reports'; end if;
  if new.reporter_id is distinct from old.reporter_id then raise exception 'Ownership cannot be changed'; end if;
  if not public.has_role(auth.uid(), 'admin') and (to_jsonb(new) - 'status') <> (to_jsonb(old) - 'status') then raise exception 'Only report status can be changed'; end if;
  return new;
end;
$$;
create trigger reports_moderation before update on public.reports for each row execute function public.enforce_report_moderation();

create table public.report_confirmations (
  report_id uuid not null references public.reports(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(), primary key(report_id, user_id)
);
grant select, insert, delete on public.report_confirmations to authenticated;
grant all on public.report_confirmations to service_role;
alter table public.report_confirmations enable row level security;
create index report_confirmations_user_idx on public.report_confirmations(user_id);
create policy "confirmations read own or admin" on public.report_confirmations for select to authenticated using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "confirmations insert own" on public.report_confirmations for insert to authenticated with check (user_id = (select auth.uid()));
create policy "confirmations delete own or admin" on public.report_confirmations for delete to authenticated using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create or replace function public.sync_report_confirmations() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then update public.reports set confirmations_count = confirmations_count + 1 where id = new.report_id; return new;
  else update public.reports set confirmations_count = greatest(0, confirmations_count - 1) where id = old.report_id; return old; end if;
end;
$$;
create trigger confirmations_count_sync after insert or delete on public.report_confirmations for each row execute function public.sync_report_confirmations();

create table public.lost_found (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null, title text not null, description text not null, area text not null, contact text not null,
  status text not null default 'open', created_at timestamptz not null default now()
);
grant select on public.lost_found to anon;
grant select, insert, update, delete on public.lost_found to authenticated;
grant all on public.lost_found to service_role;
alter table public.lost_found enable row level security;
create index lost_found_user_created_idx on public.lost_found(user_id, created_at desc);
create policy "lost found public read" on public.lost_found for select to anon using (true);
create policy "lost found authenticated read" on public.lost_found for select to authenticated using (true);
create policy "lost found insert own" on public.lost_found for insert to authenticated with check (user_id = (select auth.uid()));
create policy "lost found update own or admin" on public.lost_found for update to authenticated using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin'))) with check (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "lost found delete own or admin" on public.lost_found for delete to authenticated using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create table public.complaints (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null, description text not null, area text not null, status text not null default 'pending', created_at timestamptz not null default now()
);
grant select, insert, delete on public.complaints to authenticated;
grant update on public.complaints to authenticated;
grant all on public.complaints to service_role;
alter table public.complaints enable row level security;
create index complaints_user_created_idx on public.complaints(user_id, created_at desc);
create policy "complaints owner or admin read" on public.complaints for select to authenticated using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "complaints insert own" on public.complaints for insert to authenticated with check (user_id = (select auth.uid()) and status = 'pending');
create policy "complaints admin update" on public.complaints for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "complaints owner or admin delete" on public.complaints for delete to authenticated using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create table public.tool_records (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
  tool_type text not null, title text not null, data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.tool_records to authenticated;
grant all on public.tool_records to service_role;
alter table public.tool_records enable row level security;
create index tool_records_user_created_idx on public.tool_records(user_id, created_at desc);
create policy "tools owner read" on public.tool_records for select to authenticated using (user_id = (select auth.uid()));
create policy "tools owner insert" on public.tool_records for insert to authenticated with check (user_id = (select auth.uid()));
create policy "tools owner update" on public.tool_records for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "tools owner delete" on public.tool_records for delete to authenticated using (user_id = (select auth.uid()));

create table public.notifications (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null, body text not null default '', is_read boolean not null default false, created_at timestamptz not null default now()
);
grant select, update, delete on public.notifications to authenticated;
grant all on public.notifications to service_role;
alter table public.notifications enable row level security;
create index notifications_user_created_idx on public.notifications(user_id, created_at desc);
create policy "notifications owner read" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "notifications owner update" on public.notifications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "notifications owner delete" on public.notifications for delete to authenticated using (user_id = (select auth.uid()));

create table public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider_id uuid not null references public.providers(id) on delete cascade,
  created_at timestamptz not null default now(), primary key(user_id, provider_id)
);
grant select, insert, delete on public.favorites to authenticated;
grant all on public.favorites to service_role;
alter table public.favorites enable row level security;
create index favorites_provider_idx on public.favorites(provider_id);
create policy "favorites owner read" on public.favorites for select to authenticated using (user_id = (select auth.uid()));
create policy "favorites owner insert" on public.favorites for insert to authenticated with check (user_id = (select auth.uid()));
create policy "favorites owner delete" on public.favorites for delete to authenticated using (user_id = (select auth.uid()));

create or replace function public.notify_request_change() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status then insert into public.notifications(user_id, title, body) values (new.requester_id, 'تحديث على طلبك', 'حالة الطلب الآن: ' || new.status); end if;
  return new;
end;
$$;
create trigger request_status_notification after update on public.requests for each row execute function public.notify_request_change();
create or replace function public.notify_provider_change() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status then insert into public.notifications(user_id, title, body) values (new.owner_id, 'تحديث تسجيل الخدمة', 'حالة خدمتك الآن: ' || new.status); end if;
  return new;
end;
$$;
create trigger provider_status_notification after update on public.providers for each row execute function public.notify_provider_change();
