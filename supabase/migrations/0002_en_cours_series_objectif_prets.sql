-- Équilivre — 0002 : lectures en cours, séries, gravure choisie, prêts, objectif annuel
--
-- À coller dans Supabase → SQL Editor, APRÈS 0001_init.sql, puis « Run ».
-- Ne supprime rien : ajoute des colonnes facultatives et deux tables.

-- ---------------------------------------------------------------------------
-- Livres : série, gravure choisie, prêt
-- ---------------------------------------------------------------------------

alter table public.books
  add column series       text check (length(trim(series)) > 0 and length(series) <= 300),
  add column series_index numeric(6, 1) check (series_index > 0 and series_index < 10000),
  -- Gravure choisie à la main (sinon choisie d'après le genre et le titre). Liste tenue par l'application.
  add column cover_motif  text check (cover_motif ~ '^[a-z0-9-]{1,40}$'),
  add column lent_to      text check (length(trim(lent_to)) > 0 and length(lent_to) <= 200),
  add column lent_on      date,
  add constraint books_tome_avec_serie check (series_index is null or series is not null),
  add constraint books_date_pret_avec_nom check (lent_on is null or lent_to is not null);

create index books_series_idx on public.books (user_id, series) where series is not null;

-- ---------------------------------------------------------------------------
-- Lectures en cours : au plus une par livre. « J'ai fini » la remplace par une lecture.
-- ---------------------------------------------------------------------------

create table public.current_reads (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  book_id      uuid not null,
  started_on   date not null default current_date,
  current_page integer check (current_page >= 0 and current_page < 100000),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  foreign key (book_id, user_id) references public.books (id, user_id) on delete cascade,
  unique (user_id, book_id)
);

create index current_reads_book_idx on public.current_reads (book_id);

create trigger current_reads_set_updated_at
  before update on public.current_reads
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Objectif de l'année : nombre de livres visé
-- ---------------------------------------------------------------------------

create table public.reading_goals (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  year    smallint not null check (year between 1900 and 2200),
  target  smallint not null check (target between 1 and 1000),
  primary key (user_id, year)
);

-- ---------------------------------------------------------------------------
-- Sécurité : mêmes règles que les autres tables
-- ---------------------------------------------------------------------------

alter table public.current_reads enable row level security;
alter table public.reading_goals enable row level security;

revoke all on public.current_reads, public.reading_goals from anon;
grant select, insert, update, delete on public.current_reads, public.reading_goals to authenticated;

create policy "current_reads: lire les siennes" on public.current_reads
  for select to authenticated using (user_id = (select auth.uid()));
create policy "current_reads: créer les siennes" on public.current_reads
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "current_reads: modifier les siennes" on public.current_reads
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "current_reads: supprimer les siennes" on public.current_reads
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "reading_goals: lire les siens" on public.reading_goals
  for select to authenticated using (user_id = (select auth.uid()));
create policy "reading_goals: créer les siens" on public.reading_goals
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "reading_goals: modifier les siens" on public.reading_goals
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "reading_goals: supprimer les siens" on public.reading_goals
  for delete to authenticated using (user_id = (select auth.uid()));
