-- Équilivre — schéma initial
-- books    : un livre (l'œuvre)
-- readings : une lecture terminée d'un livre (un livre relu = plusieurs lectures)
-- wishes   : un livre à acheter ou à lire
-- Chaque ligne appartient à un utilisateur ; la RLS ne laisse voir que les siennes.

-- ---------------------------------------------------------------------------
-- Mise à jour automatique de updated_at
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- books
-- ---------------------------------------------------------------------------

create table public.books (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title      text not null check (length(trim(title)) > 0 and length(title) <= 500),
  author     text check (length(author) <= 300),
  genre      text check (genre in (
               'roman', 'policier', 'science-fiction', 'fantasy', 'classique',
               'historique', 'biographie', 'essai', 'poesie', 'theatre',
               'bd', 'jeunesse', 'developpement-personnel', 'autre'
             )),
  pages      integer check (pages > 0 and pages < 100000),
  cover_url  text check (cover_url ~ '^https://'),
  isbn       text check (isbn ~ '^[0-9]{13}$'),
  source     text check (source in ('openlibrary', 'google', 'manual')),
  source_id  text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Cible des clés étrangères composites : une lecture ou une envie
  -- ne peut pointer que vers un livre du même utilisateur.
  unique (id, user_id)
);

create index books_user_title_idx on public.books (user_id, lower(title));
create index books_user_isbn_idx  on public.books (user_id, isbn);

create trigger books_set_updated_at
  before update on public.books
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- readings
-- ---------------------------------------------------------------------------

create table public.readings (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  book_id       uuid not null,
  format        text check (format in ('papier', 'liseuse', 'audio')),
  finished_on   date,
  finished_year smallint check (finished_year between 1900 and 2200),
  rating        smallint check (rating between 1 and 5),
  favorite      boolean not null default false,
  comment       text check (length(comment) <= 5000),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),

  foreign key (book_id, user_id) references public.books (id, user_id) on delete cascade,

  -- Trois cas : date complète (les deux remplis et cohérents), année seule,
  -- ou inconnue (les deux vides). Une date sans année est refusée.
  constraint readings_date_coherente check (
    finished_on is null
    or (finished_year is not null and finished_year = extract(year from finished_on))
  )
);

create index readings_user_year_idx on public.readings (user_id, finished_year);
create index readings_book_idx      on public.readings (book_id);

create trigger readings_set_updated_at
  before update on public.readings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- wishes
-- ---------------------------------------------------------------------------

create table public.wishes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  book_id    uuid not null,
  kind       text not null default 'lire' check (kind in ('acheter', 'lire')),
  note       text check (length(note) <= 2000),
  created_at timestamptz not null default now(),

  foreign key (book_id, user_id) references public.books (id, user_id) on delete cascade,
  unique (user_id, book_id)
);

create index wishes_book_idx on public.wishes (book_id);

-- ---------------------------------------------------------------------------
-- Sécurité : RLS, chacun ne voit et ne modifie que ses lignes
-- ---------------------------------------------------------------------------

alter table public.books    enable row level security;
alter table public.readings enable row level security;
alter table public.wishes   enable row level security;

-- Visiteurs non connectés : aucun accès. Utilisateurs connectés : accès filtré par la RLS.
revoke all on public.books, public.readings, public.wishes from anon;
grant select, insert, update, delete on public.books, public.readings, public.wishes to authenticated;

create policy "books: lire les siens" on public.books
  for select to authenticated using (user_id = (select auth.uid()));
create policy "books: créer les siens" on public.books
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "books: modifier les siens" on public.books
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "books: supprimer les siens" on public.books
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "readings: lire les siennes" on public.readings
  for select to authenticated using (user_id = (select auth.uid()));
create policy "readings: créer les siennes" on public.readings
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "readings: modifier les siennes" on public.readings
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "readings: supprimer les siennes" on public.readings
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "wishes: lire les siennes" on public.wishes
  for select to authenticated using (user_id = (select auth.uid()));
create policy "wishes: créer les siennes" on public.wishes
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "wishes: modifier les siennes" on public.wishes
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "wishes: supprimer les siennes" on public.wishes
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- « Je l'ai lu » : l'envie devient une lecture, en une seule transaction.
-- security invoker : la fonction s'exécute avec les droits de l'appelant,
-- donc la RLS s'applique (impossible de toucher l'envie d'un autre).
-- ---------------------------------------------------------------------------

create or replace function public.mark_wish_read(
  p_wish_id       uuid,
  p_finished_on   date     default null,
  p_finished_year smallint default null,
  p_format        text     default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_book_id    uuid;
  v_reading_id uuid;
begin
  delete from public.wishes
   where id = p_wish_id
  returning book_id into v_book_id;

  if v_book_id is null then
    raise exception 'Envie introuvable' using errcode = 'P0002';
  end if;

  insert into public.readings (book_id, finished_on, finished_year, format)
  values (
    v_book_id,
    p_finished_on,
    coalesce(p_finished_year, extract(year from p_finished_on)::smallint),
    p_format
  )
  returning id into v_reading_id;

  return v_reading_id;
end;
$$;

revoke execute on function public.mark_wish_read(uuid, date, smallint, text) from public, anon;
grant execute on function public.mark_wish_read(uuid, date, smallint, text) to authenticated;
