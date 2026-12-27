-- Esports DZ. The site talks to these tables with the signed-in visitor's own
-- token, so everything a visitor may or may not do is decided here.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to anon, authenticated;

-- Whoever confirms one of these addresses becomes an admin. Filled by hand, never from the site.
create table private.admin_emails (
  email text primary key check (email = lower(email)),
  -- Id this person had in the old JSON files, so their old entries can be handed over.
  legacy_id text
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null check (char_length(username) between 3 and 24),
  country text not null check (char_length(country) between 2 and 60),
  role text not null default 'user' check (role in ('user', 'organizer', 'admin')),
  status text not null default 'Active' check (status in ('Active', 'Banned')),
  created_at timestamptz not null default now()
);
create unique index profiles_username_key on public.profiles (lower(username));

create table public.tournaments (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid references public.profiles (id) on delete set null,
  data jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 1000000),
  -- Raised by every write; an update names the version it read, so two at once cannot overwrite each other.
  version integer not null default 0,
  created_at timestamptz not null default now()
);
create index tournaments_creator_id_idx on public.tournaments (creator_id);

create table public.site_settings (
  id boolean primary key default true check (id),
  data jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 200000)
);

---------------------------------------------------------------- who is asking

create function private.is_active() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and status = 'Active');
$$;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and status = 'Active' and role = 'admin');
$$;

revoke all on function private.is_active(), private.is_admin() from public;
grant execute on function private.is_active(), private.is_admin() to anon, authenticated;

---------------------------------------------------------------- row level security

alter table private.admin_emails enable row level security;
alter table public.profiles enable row level security;
alter table public.tournaments enable row level security;
alter table public.site_settings enable row level security;

revoke all on public.profiles, public.tournaments, public.site_settings from anon, authenticated;
grant select on public.profiles, public.tournaments, public.site_settings to anon, authenticated;
grant insert, update, delete on public.tournaments to authenticated;
grant insert, update on public.site_settings to authenticated;

create policy "Profiles are public" on public.profiles for select using (true);
create policy "Tournaments are public" on public.tournaments for select using (true);
create policy "Settings are public" on public.site_settings for select using (true);

create policy "Members create their own tournaments" on public.tournaments for insert to authenticated
  with check (creator_id = (select auth.uid()) and (select private.is_active()));
create policy "Creators and admins edit" on public.tournaments for update to authenticated
  using ((creator_id = (select auth.uid()) and (select private.is_active())) or (select private.is_admin()))
  with check ((creator_id = (select auth.uid()) and (select private.is_active())) or (select private.is_admin()));
create policy "Creators and admins delete" on public.tournaments for delete to authenticated
  using ((creator_id = (select auth.uid()) and (select private.is_active())) or (select private.is_admin()));

create policy "Admins add settings" on public.site_settings for insert to authenticated with check ((select private.is_admin()));
create policy "Admins edit settings" on public.site_settings for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

---------------------------------------------------------------- accounts

-- A profile exists only once the email address is confirmed, so unconfirmed
-- sign-ups cannot reserve names, and nobody becomes admin without the code.
create function private.on_email_confirmed() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  wanted text := left(btrim(coalesce(new.raw_user_meta_data ->> 'username', '')), 24);
  home text := left(btrim(coalesce(new.raw_user_meta_data ->> 'country', '')), 60);
  admin_row private.admin_emails%rowtype;
begin
  if new.email_confirmed_at is null or exists (select 1 from public.profiles where id = new.id) then
    return new;
  end if;

  if char_length(wanted) < 3 then
    wanted := 'player-' || left(new.id::text, 8);
  elsif exists (select 1 from public.profiles where lower(username) = lower(wanted)) then
    -- Someone else confirmed this name first.
    wanted := left(wanted, 18) || '-' || left(new.id::text, 5);
  end if;

  select * into admin_row from private.admin_emails where email = lower(new.email);
  insert into public.profiles (id, username, country, role)
  values (new.id, wanted, case when char_length(home) < 2 then 'Algeria' else home end,
          case when admin_row.email is null then 'user' else 'admin' end);

  if admin_row.legacy_id is not null then
    update public.tournaments
       set data = replace(data::text, admin_row.legacy_id, new.id::text)::jsonb,
           creator_id = coalesce(creator_id, new.id),
           version = version + 1
     where position(admin_row.legacy_id in data::text) > 0;
    update private.admin_emails set legacy_id = null where email = admin_row.email;
  end if;
  return new;
end;
$$;
revoke all on function private.on_email_confirmed() from public;

create trigger on_email_confirmed
  after insert or update of email_confirmed_at on auth.users
  for each row execute function private.on_email_confirmed();

create function public.username_available(name text) returns boolean
language sql stable security invoker set search_path = '' as $$
  select not exists (select 1 from public.profiles where lower(username) = lower(btrim(name)));
$$;

---------------------------------------------------------------- tournaments

create function private.on_tournament_created() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set role = 'organizer' where id = new.creator_id and role = 'user';
  return new;
end;
$$;
revoke all on function private.on_tournament_created() from public;

create trigger on_tournament_created
  after insert on public.tournaments
  for each row execute function private.on_tournament_created();

-- Players may not edit a tournament, only add themselves to it.
create function public.join_tournament(tournament_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles%rowtype;
  t jsonb;
  closes text;
begin
  select * into me from public.profiles where id = (select auth.uid()) and status = 'Active';
  if me.id is null then raise exception 'Log in to enter this tournament'; end if;

  select data into t from public.tournaments where id = tournament_id for update;
  if t is null then raise exception 'Tournament not found'; end if;
  if t ->> 'status' <> 'registration' then raise exception 'Registration for this tournament has closed'; end if;

  closes := t ->> 'registrationDeadline';
  if closes ~ '^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$'
     and to_char(now() at time zone 'Africa/Algiers', 'YYYY-MM-DD') > closes then
    raise exception 'The registration deadline has passed';
  end if;
  if exists (select 1 from jsonb_array_elements(t -> 'participants') p where p ->> 'userId' = me.id::text) then
    raise exception 'Already joined this tournament';
  end if;
  if jsonb_array_length(t -> 'participants') >= (t ->> 'maxPlayers')::int then
    raise exception 'Tournament is full';
  end if;

  update public.tournaments
     set data = jsonb_set(t, '{participants}', (t -> 'participants') || jsonb_build_object(
           'userId', me.id, 'username', me.username, 'status', 'pending')),
         version = version + 1
   where id = tournament_id;
end;
$$;

---------------------------------------------------------------- admin

create function public.admin_list_users()
returns table (id uuid, username text, email text, country text, role text, status text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Admins only'; end if;
  return query
    select p.id, p.username, u.email::text, p.country, p.role, p.status, p.created_at
      from public.profiles p join auth.users u on u.id = p.id order by p.created_at;
end;
$$;

create function public.admin_toggle_ban(user_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare result text;
begin
  if not private.is_admin() then raise exception 'Admins only'; end if;
  update public.profiles set status = case status when 'Banned' then 'Active' else 'Banned' end
   where id = user_id and role <> 'admin' returning status into result;
  if result is null then raise exception 'This account cannot be banned'; end if;
  return result;
end;
$$;

create function public.admin_delete_user(user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Admins only'; end if;
  if not exists (select 1 from public.profiles where id = user_id and role <> 'admin') then
    raise exception 'This account cannot be deleted';
  end if;
  delete from auth.users where id = user_id;
end;
$$;

revoke all on function public.join_tournament(uuid), public.admin_list_users(), public.admin_toggle_ban(uuid),
  public.admin_delete_user(uuid), public.username_available(text) from public, anon, authenticated;
grant execute on function public.username_available(text) to anon, authenticated;
grant execute on function public.join_tournament(uuid), public.admin_list_users(), public.admin_toggle_ban(uuid),
  public.admin_delete_user(uuid) to authenticated;

---------------------------------------------------------------- uploaded images

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('images', 'images', true, 4194304,
        array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif', 'image/x-icon', 'image/vnd.microsoft.icon'])
on conflict (id) do nothing;

-- Files are read through the public URL; each member writes only inside a folder named after their id.
create policy "Organizers upload into their folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'images' and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.profiles where id = (select auth.uid()) and status = 'Active' and role in ('organizer', 'admin')));
