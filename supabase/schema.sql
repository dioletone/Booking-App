-- Booking-App — Postgres schema for Supabase (translated from api/models/*.js).
-- DRAFT — verify in the migration build session. Run in the Supabase SQL editor.
--
-- Design notes:
--   * Mongo ObjectId _id -> uuid (gen_random_uuid()).
--   * Mongo arrays of scalars -> Postgres text[]/uuid[].
--   * Room.roomNumbers (array of subdocs) -> jsonb (pragmatic for a prototype;
--     normalize to room_numbers/unavailable_dates tables later if needed).
--   * Comment.replies is dropped (derive from parent_comment_id self-ref).
--   * Custom JWT auth is KEPT (passwords live in users.password); this is NOT
--     Supabase Auth. Use the SERVICE ROLE key from the serverless functions only.

create extension if not exists "pgcrypto"; -- gen_random_uuid()

-- ───────────────────────── users ─────────────────────────
do $$ begin
  create type user_status as enum ('active', 'disabled');
exception when duplicate_object then null; end $$;

create table if not exists users (
  id                       uuid primary key default gen_random_uuid(),
  username                 text not null unique,
  email                    text not null unique,
  password                 text not null,
  fname                    text,
  lname                    text,
  country                  text,
  city                     text,
  phone                    text,
  img                      text,
  status                   user_status not null default 'disabled',
  is_admin                 boolean not null default false,
  activation_token         text,
  activation_expires       timestamptz,
  reset_password_otp       text,
  reset_password_expires   timestamptz,
  date                     timestamptz,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);

-- ───────────────────────── hotels ─────────────────────────
create table if not exists hotels (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  type            text not null,
  city            text not null,
  address         text not null,
  distance        numeric,
  photos          text[] not null default '{}',
  title           text not null,
  "desc"          text not null,
  rating          numeric not null default 0,
  facilities      text[] not null default '{}',
  reviews_count   integer not null default 0,
  cheapest_price  numeric not null,
  featured        boolean not null default false,
  created_at      timestamptz not null default now()
);

-- ───────────────────────── rooms ─────────────────────────
-- Mongo stored room IDs on hotel.rooms[]; here rooms reference their hotel.
create table if not exists rooms (
  id              uuid primary key default gen_random_uuid(),
  hotel_id        uuid references hotels(id) on delete cascade,
  title           text not null,
  price           numeric not null,
  max_people      integer not null,
  "desc"          text not null,
  room_numbers    jsonb not null default '[]', -- [{ number, unavailableDates:[], booked }]
  capacity_check  boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- ───────────────────────── bookings ─────────────────────────
create table if not exists bookings (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references users(id) on delete cascade,
  hotel_id         uuid not null references hotels(id) on delete cascade,
  room_id          uuid not null references rooms(id) on delete cascade,
  room_number      integer,
  check_in_date    timestamptz,
  check_out_date   timestamptz,
  guests_adults    integer not null,
  guests_children  integer not null default 0,
  total_price      numeric not null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- ───────────────────────── comments ─────────────────────────
create table if not exists comments (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references users(id) on delete cascade,
  hotel_id           uuid not null references hotels(id) on delete cascade,
  parent_comment_id  uuid references comments(id) on delete cascade,
  rating             integer check (rating between 0 and 5), -- nullable: replies carry no rating
  text               text not null,
  likes              integer not null default 0,
  liked_by           uuid[] not null default '{}', -- normalize to comment_likes later
  created_at         timestamptz not null default now()
);

-- ───────────────────────── indexes ─────────────────────────
create index if not exists idx_rooms_hotel     on rooms(hotel_id);
create index if not exists idx_bookings_user    on bookings(user_id);
create index if not exists idx_bookings_hotel   on bookings(hotel_id);
create index if not exists idx_bookings_room    on bookings(room_id);
create index if not exists idx_comments_hotel   on comments(hotel_id);
create index if not exists idx_comments_parent  on comments(parent_comment_id);
create index if not exists idx_hotels_city      on hotels(city);
create index if not exists idx_hotels_featured  on hotels(featured);
