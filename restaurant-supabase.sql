-- ============================================================================
-- Maple Street Bistro — restaurant demo tables
-- Run this ONCE in the Supabase SQL Editor of the EXISTING project
-- (the same project the coffee demo uses — free plan has no third project).
-- These are separate restaurant_* tables, so restaurant data never mixes
-- with the other demo's data.
-- ============================================================================

-- ---- Orders ----
create table if not exists public.restaurant_orders (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  table_number integer,
  mode text not null default 'dine-in',
  customer_name text,
  customer_phone text,
  delivery_address text,
  items jsonb not null default '[]'::jsonb,
  total numeric not null default 0,
  payment_method text,
  status text not null default 'received',
  pickup_time text,
  order_code text,
  instructions text
);

-- ---- Service requests (water / bill / clean / call waiter) ----
create table if not exists public.restaurant_service_requests (
  id uuid primary key default gen_random_uuid(),
  table_number integer not null,
  type text not null,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- ---- Online chess (table vs table) ----
create table if not exists public.restaurant_chess_games (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  table_white integer not null,
  table_black integer,
  fen text not null,
  turn text not null default 'w',
  status text not null default 'waiting',
  result text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---- Table chat ----
create table if not exists public.restaurant_chat_messages (
  id bigint generated always as identity primary key,
  table_number integer not null,
  sender text not null,
  sender_name text not null,
  message text not null,
  kind text not null default 'text',
  bill_total numeric,
  created_at timestamptz not null default now()
);

-- ---- Staff login (name + 4-digit PIN) ----
create table if not exists public.restaurant_staff (
  id bigint generated always as identity primary key,
  name text not null unique,
  pin text not null,
  role text not null
);

insert into public.restaurant_staff (name, pin, role) values
  ('Owner', '1111', 'owner'),
  ('Manager', '2222', 'manager'),
  ('Waiter', '3333', 'waiter'),
  ('Kitchen', '4444', 'kitchen'),
  ('Cashier', '5555', 'cashier')
on conflict (name) do nothing;

-- ---- Row Level Security: OPEN demo policies ----
-- Anyone with the anon key can read/write these demo tables.
-- Tighten these before any real restaurant launch.
alter table public.restaurant_orders enable row level security;
alter table public.restaurant_service_requests enable row level security;
alter table public.restaurant_chess_games enable row level security;
alter table public.restaurant_chat_messages enable row level security;
alter table public.restaurant_staff enable row level security;

drop policy if exists "restaurant_orders demo all" on public.restaurant_orders;
create policy "restaurant_orders demo all" on public.restaurant_orders
  for all using (true) with check (true);

drop policy if exists "restaurant_service_requests demo all" on public.restaurant_service_requests;
create policy "restaurant_service_requests demo all" on public.restaurant_service_requests
  for all using (true) with check (true);

drop policy if exists "restaurant_chess_games demo all" on public.restaurant_chess_games;
create policy "restaurant_chess_games demo all" on public.restaurant_chess_games
  for all using (true) with check (true);

drop policy if exists "restaurant_chat_messages demo all" on public.restaurant_chat_messages;
create policy "restaurant_chat_messages demo all" on public.restaurant_chat_messages
  for all using (true) with check (true);

drop policy if exists "restaurant_staff demo read" on public.restaurant_staff;
create policy "restaurant_staff demo read" on public.restaurant_staff
  for select using (true);

-- ---- Realtime: live orders / requests / chess / chat ----
-- If you run this file again, these four lines may error with
-- "already member of publication" — that is fine, everything else still ran.
alter publication supabase_realtime add table public.restaurant_orders;
alter publication supabase_realtime add table public.restaurant_service_requests;
alter publication supabase_realtime add table public.restaurant_chess_games;
alter publication supabase_realtime add table public.restaurant_chat_messages;
