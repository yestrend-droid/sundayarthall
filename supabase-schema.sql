-- ============================================
-- 선데이아트홀 (Sunday Art Hall) Database Schema
-- ============================================

-- Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text,
  avatar_url text,
  role text not null default 'bidder' check (role in ('bidder', 'artist', 'admin')),
  bank_name text,
  bank_account text,
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "Public profiles are viewable by everyone"
  on public.profiles for select using (true);

create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

-- Artworks
create table if not exists public.artworks (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  artist_id uuid references public.profiles(id) on delete cascade not null,
  artist_name text not null,
  description text,
  image_url text not null,
  medium text,
  dimensions text,
  year int,
  starting_price int not null default 50000,
  created_at timestamptz default now()
);

alter table public.artworks enable row level security;

create policy "Artworks are viewable by everyone"
  on public.artworks for select using (true);

create policy "Artists can insert their artworks"
  on public.artworks for insert
  with check (auth.uid() = artist_id);

-- Auctions
create table if not exists public.auctions (
  id uuid default gen_random_uuid() primary key,
  artwork_id uuid references public.artworks(id) on delete cascade not null,
  status text not null default 'active' check (status in ('upcoming', 'active', 'closed', 'settled')),
  start_time timestamptz not null default now(),
  end_time timestamptz not null,
  current_price int not null,
  winner_id uuid references public.profiles(id),
  created_at timestamptz default now()
);

alter table public.auctions enable row level security;

create policy "Auctions are viewable by everyone"
  on public.auctions for select using (true);

-- Bids
create table if not exists public.bids (
  id uuid default gen_random_uuid() primary key,
  auction_id uuid references public.auctions(id) on delete cascade not null,
  bidder_id uuid references public.profiles(id) on delete cascade not null,
  bidder_name text not null,
  amount int not null,
  created_at timestamptz default now()
);

alter table public.bids enable row level security;

create policy "Bids are viewable by everyone"
  on public.bids for select using (true);

create policy "Authenticated users can place bids"
  on public.bids for insert
  with check (auth.uid() = bidder_id);

-- Settlements (정산)
create table if not exists public.settlements (
  id uuid default gen_random_uuid() primary key,
  auction_id uuid references public.auctions(id) on delete cascade not null unique,
  artwork_title text not null,
  artist_name text not null,
  artist_id uuid references public.profiles(id) not null,
  winner_id uuid references public.profiles(id) not null,
  winner_name text not null,
  final_amount int not null,
  artist_share int not null,   -- 75%
  platform_share int not null, -- 15%
  curator_share int not null,  -- 10%
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed')),
  toss_order_id text,
  toss_payment_key text,
  created_at timestamptz default now(),
  settled_at timestamptz
);

alter table public.settlements enable row level security;

create policy "Settlements viewable by participants and admins"
  on public.settlements for select
  using (
    auth.uid() = winner_id
    or auth.uid() = artist_id
    or exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Function: place bid and update auction
create or replace function public.place_bid(
  p_auction_id uuid,
  p_bidder_id uuid,
  p_bidder_name text,
  p_amount int
) returns public.bids as $$
declare
  v_auction public.auctions;
  v_bid public.bids;
begin
  select * into v_auction from public.auctions where id = p_auction_id for update;

  if v_auction.status != 'active' then
    raise exception 'Auction is not active';
  end if;

  if now() > v_auction.end_time then
    raise exception 'Auction has ended';
  end if;

  if p_amount <= v_auction.current_price then
    raise exception 'Bid must be higher than current price: %', v_auction.current_price;
  end if;

  insert into public.bids (auction_id, bidder_id, bidder_name, amount)
  values (p_auction_id, p_bidder_id, p_bidder_name, p_amount)
  returning * into v_bid;

  update public.auctions
  set current_price = p_amount, winner_id = p_bidder_id
  where id = p_auction_id;

  return v_bid;
end;
$$ language plpgsql security definer;

-- Sample artworks (for demo)
-- Run after setting up auth and creating an artist account

-- Enable realtime for bids and auctions
alter publication supabase_realtime add table public.bids;
alter publication supabase_realtime add table public.auctions;
