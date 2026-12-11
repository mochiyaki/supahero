-- SupaHero global leaderboard: every finished battle can post one row.
create table if not exists public.scores (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 16),
  hero text not null check (char_length(hero) <= 24),
  difficulty text not null default 'normal' check (char_length(difficulty) <= 24),
  win boolean not null default false,
  kos int not null check (kos between 0 and 5000),
  max_chain int not null default 0 check (max_chain between 0 and 5000),
  time_s int not null default 0 check (time_s between 0 and 36000),
  rank text check (rank is null or char_length(rank) <= 2),
  score int not null check (score between 0 and 200000),
  created_at timestamptz not null default now()
);
create index if not exists scores_score_idx on public.scores (score desc);
alter table public.scores enable row level security;
drop policy if exists "anyone can read scores" on public.scores;
create policy "anyone can read scores" on public.scores for select to anon, authenticated using (true);
drop policy if exists "anyone can post a score" on public.scores;
create policy "anyone can post a score" on public.scores for insert to anon, authenticated with check (true);
grant select, insert on public.scores to anon, authenticated;
alter publication supabase_realtime add table public.scores;
