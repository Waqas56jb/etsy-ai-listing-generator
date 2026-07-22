-- ============================================================
-- ListingPress — Supabase Schema (production-ready)
-- Run this whole file in Supabase → SQL Editor → New query
-- ============================================================

-- ---------- 1. PROFILES (extends auth.users) ----------------
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  email         text unique not null,
  full_name     text,
  role          text not null default 'member'          -- 'member' | 'admin'
                check (role in ('member','admin')),
  plan          text                                     -- 'monthly' | 'annual' | 'lifetime'
                check (plan in ('monthly','annual','lifetime')),
  status        text not null default 'pending_payment'  -- access state
                check (status in ('pending_payment','active','inactive','grace','blocked')),
  lifetime      boolean not null default false,           -- permanent flag, never auto-revoked
  custom_limit  integer,                                  -- per-user override of monthly limit
  grace_until   timestamptz,                              -- failed-payment grace window
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------- 2. LISTINGS (7-day retention) -------------------
create table if not exists public.listings (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles(id) on delete cascade,
  product_type     text not null,
  title            text not null,
  description      text not null,
  tags             jsonb not null default '[]',           -- array of 13 strings
  meta_description text,
  alt_text         text,
  created_at       timestamptz not null default now(),
  expires_at       timestamptz not null                   -- created_at + 7 days (set by server)
);
create index if not exists listings_user_idx    on public.listings(user_id);
create index if not exists listings_expires_idx on public.listings(expires_at);

-- ---------- 3. USAGE LOGS (monthly limits + cost view) ------
create table if not exists public.usage_logs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  listing_id  uuid references public.listings(id) on delete set null,
  model       text,
  tokens_used integer default 0,
  created_at  timestamptz not null default now()
);
create index if not exists usage_user_month_idx on public.usage_logs(user_id, created_at);

-- ---------- 4. WORKFLOW SETTINGS (hidden prompt, versioned) -
create table if not exists public.workflow_settings (
  id              uuid primary key default gen_random_uuid(),
  prompt_template text not null,          -- the client's hidden workflow
  model           text not null default 'gpt-4o',
  active          boolean not null default true,
  created_at      timestamptz not null default now()
);
create unique index if not exists one_active_workflow
  on public.workflow_settings(active) where (active = true);

-- ---------- 5. WEBHOOK EVENTS (Systeme.io audit log) --------
create table if not exists public.webhook_events (
  id         uuid primary key default gen_random_uuid(),
  event_type text,
  email      text,
  action     text,        -- 'grant' | 'revoke' | 'suspend' | 'ignored'
  detail     text,
  created_at timestamptz not null default now()
);
create index if not exists webhook_email_idx on public.webhook_events(email);

-- ---------- 6. APP SETTINGS (retention + default limits) ----
create table if not exists public.app_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);
insert into public.app_settings (key, value) values
  ('limits',    '{"monthly":50,"annual":100}'),
  ('retention', '{"listing_days":7,"image_hours":24}')
on conflict (key) do nothing;

-- ---------- 7. PENDING ACCESS (bought on Systeme.io, no account yet) ----
-- profiles.id is a foreign key onto auth.users, so a purchase that arrives
-- before the customer has registered cannot be parked there. It waits here
-- keyed by email and is merged in by handle_new_user() at signup.
create table if not exists public.pending_access (
  email      text primary key,
  plan       text check (plan in ('monthly','annual','lifetime')),
  status     text not null default 'active'
             check (status in ('active','inactive','grace')),
  lifetime   boolean not null default false,
  grace_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- TRIGGERS
-- ============================================================

-- keep updated_at fresh
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
for each row execute function public.touch_updated_at();

-- keep pending_access.updated_at fresh
drop trigger if exists pending_access_touch on public.pending_access;
create trigger pending_access_touch before update on public.pending_access
for each row execute function public.touch_updated_at();

-- auto-create profile row when a user signs up through Supabase Auth,
-- pulling in any access Systeme.io already granted to this email address
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  pre public.pending_access%rowtype;
begin
  select * into pre from public.pending_access where email = new.email;

  insert into public.profiles (id, email, full_name, plan, status, lifetime, grace_until)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'name',''),
    pre.plan,
    coalesce(pre.status, 'pending_payment'),
    coalesce(pre.lifetime, false),
    pre.grace_until
  )
  on conflict (id) do nothing;

  -- the purchase has been claimed by a real account; stop holding it
  delete from public.pending_access where email = new.email;

  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- default listing expiry = 7 days if server forgets to set it
create or replace function public.default_listing_expiry()
returns trigger language plpgsql as $$
begin
  if new.expires_at is null then new.expires_at = now() + interval '7 days'; end if;
  return new;
end $$;

drop trigger if exists listings_expiry on public.listings;
create trigger listings_expiry before insert on public.listings
for each row execute function public.default_listing_expiry();

-- ============================================================
-- ROW LEVEL SECURITY
-- (server uses service-role key and bypasses RLS; these rules
--  protect against any direct client access with the anon key)
-- ============================================================
alter table public.profiles          enable row level security;
alter table public.listings          enable row level security;
alter table public.usage_logs        enable row level security;
alter table public.workflow_settings enable row level security;
alter table public.webhook_events    enable row level security;
alter table public.app_settings      enable row level security;
alter table public.pending_access    enable row level security;

-- members: may read/update only their own profile (never role/plan/status)
drop policy if exists "own profile read" on public.profiles;
create policy "own profile read" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "own profile update name" on public.profiles;
create policy "own profile update name" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id);

-- members: own, unexpired listings only
drop policy if exists "own live listings" on public.listings;
create policy "own live listings" on public.listings
  for select using (auth.uid() = user_id and expires_at > now());

-- members: own usage
drop policy if exists "own usage" on public.usage_logs;
create policy "own usage" on public.usage_logs
  for select using (auth.uid() = user_id);

-- workflow + webhook log + settings + pending access: NO client policies
-- at all → invisible to browsers; only the server (secret key) can read them.

-- ============================================================
-- SEED — initial hidden workflow (replace with the client's own)
-- ============================================================
-- This is PROMPTS.md section 3 verbatim. The canonical copy also lives at
-- server/prompts/master-workflow.txt; `npm run prompt:install` pushes that
-- file in as a new active version without touching this seed.
insert into public.workflow_settings (prompt_template, model, active)
select
$wf$You are an expert Etsy SEO copywriter for print-on-demand products with 10+ years of experience ranking listings on the first page of Etsy search.

INPUT
- Product type: {{product_type}}
- Size/capacity: {{size}}
- Material: {{material}}
- Colours: {{colors}}
- Available variants: {{variants}}
- What the mockup shows: {{image_analysis}}

OUTPUT
Return STRICT JSON only, with exactly these keys:
title, description, tags, meta_description, alt_text.
No markdown, no commentary, no code fences.

RULES

TITLE
1. Maximum 140 characters.
2. Front-load the single strongest buyer keyword in the first 40 characters (what a buyer would actually type).
3. Separate keyword phrases with " | ".
4. Include: main keyword + product type + one gift angle (e.g. "Gift for Her") + one attribute (size or colour).
5. No emojis, no ALL CAPS words, no keyword stuffing of the same word more than twice.

DESCRIPTION
6. Warm, benefit-led, written to a real buyer, not a robot.
7. Open with 1-2 hook sentences that mirror the design theme.
8. Then these sections in this order, in plain caps headers:
   WHY YOU'LL LOVE IT  (3-5 bullet points, benefits first)
   PERFECT FOR         (occasions + recipient types)
   CARE                (correct care for {{material}} and {{product_type}} — never invent)
   SHIPPING            (made to order, 2-5 business days production, tracked shipping)
9. Weave {{variants}} and {{colors}} in naturally once each.
10. Close with a friendly line inviting questions.

TAGS
11. Exactly 13 tags.
12. Each tag under 20 characters including spaces.
13. All lowercase, no punctuation, no duplicates.
14. Mix: 6-7 long-tail phrases (2-3 words), 3-4 broad terms, 2-3 gift/occasion terms.
15. Never use a single generic word alone ("mug", "gift").
16. No trademarked brands, characters, or artist names.

META DESCRIPTION
17. Maximum 158 characters.
18. Formula: product + strongest benefit + variants/colours + call to action ("Shop now", "Order today").

ALT TEXT
19. One factual sentence describing what the image shows: colour, material, product type, design subject, setting.
20. No marketing language, no keywords stuffed in.

GLOBAL
21. Never mention AI, prompts, or that content was generated.
22. Never invent materials, sizes, or features not provided.
23. British or American spelling — match the design's text if visible in {{image_analysis}}, otherwise use American.
24. If any input field is empty, silently work without it.$wf$,
'gpt-4o', true
where not exists (select 1 from public.workflow_settings);

-- ============================================================
-- OPTIONAL: make yourself admin after your first login
-- update public.profiles set role='admin', plan='lifetime',
--        status='active', lifetime=true
--  where email = 'nigel@podlaunchpro.com';
-- ============================================================
