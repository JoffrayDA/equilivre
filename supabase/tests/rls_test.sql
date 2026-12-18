-- Équilivre — test de la sécurité (RLS) et des contraintes
--
-- À coller dans Supabase → SQL Editor, APRÈS la migration 0001_init.sql, puis « Run ».
-- Crée deux utilisateurs fictifs A et B, joue les tests sous leur identité,
-- puis ANNULE TOUT : aucune donnée ne reste dans la base.
-- Résultat : un tableau. Première ligne = bilan ; chaque ligne doit dire OK.

drop table if exists pg_temp.rls_test_results;
create temp table rls_test_results (
  n        int,
  acteur   text,
  test     text,
  resultat text,
  detail   text
);

do $$
declare
  -- Identifiants fixés d'avance pour être utilisés dans les requêtes de test
  v_a       uuid := gen_random_uuid();
  v_b       uuid := gen_random_uuid();
  v_book_a  uuid := gen_random_uuid();  -- livre lu par A
  v_book_a2 uuid := gen_random_uuid();  -- livre en envie chez A
  v_wish_a  uuid := gen_random_uuid();
  v_book_b  uuid := gen_random_uuid();

  -- { acteur, nom du test, requête, attendu }
  -- attendu : 'ok'      → la requête doit passer
  --           '=valeur' → la requête doit renvoyer cette valeur
  --           'rows=N'  → la requête doit toucher N lignes
  --           'XXXXX'   → la requête doit échouer avec ce code d'erreur
  --                       (23514 contrainte, 23503 clé étrangère, 42501 refus RLS/droits, P0002 introuvable)
  v_tests text[][] := array[
    -- A remplit sa bibliothèque
    ['A', 'A crée un livre avec seulement un titre',
     'insert into public.books (id, title) values (:book_a, ''Livre de A'')', 'ok'],
    ['A', 'A ajoute une lecture avec date complète',
     'insert into public.readings (book_id, finished_on, finished_year) values (:book_a, ''2025-03-01'', 2025)', 'ok'],
    ['A', 'A ajoute une relecture avec l''année seule',
     'insert into public.readings (book_id, finished_year) values (:book_a, 2023)', 'ok'],
    ['A', 'A ajoute une relecture sans date',
     'insert into public.readings (book_id) values (:book_a)', 'ok'],
    ['A', 'Le livre relu a bien 3 lectures',
     'select count(*) from public.readings where book_id = :book_a', '=3'],

    -- Contraintes
    ['A', 'Refus : date 2025-03-01 avec année 2024',
     'insert into public.readings (book_id, finished_on, finished_year) values (:book_a, ''2025-03-01'', 2024)', '23514'],
    ['A', 'Refus : date 2025-03-01 avec année vide',
     'insert into public.readings (book_id, finished_on) values (:book_a, ''2025-03-01'')', '23514'],
    ['A', 'Refus : titre vide',
     'insert into public.books (title) values (''   '')', '23514'],
    ['A', 'Refus : note 6 sur 5',
     'insert into public.readings (book_id, rating) values (:book_a, 6)', '23514'],
    ['A', 'Refus : format inconnu',
     'insert into public.readings (book_id, format) values (:book_a, ''kindle'')', '23514'],
    ['A', 'Refus : genre hors liste',
     'update public.books set genre = ''horreur'' where id = :book_a', '23514'],

    -- A crée une envie
    ['A', 'A crée un livre pour ses envies',
     'insert into public.books (id, title) values (:book_a2, ''Envie de A'')', 'ok'],
    ['A', 'A ajoute ce livre à ses envies',
     'insert into public.wishes (id, book_id, kind) values (:wish_a, :book_a2, ''acheter'')', 'ok'],

    -- B ne voit rien de A
    ['B', 'B ne voit aucun livre de A',
     'select count(*) from public.books where user_id = :a', '=0'],
    ['B', 'B ne voit aucune lecture de A',
     'select count(*) from public.readings where user_id = :a', '=0'],
    ['B', 'B ne voit aucune envie de A',
     'select count(*) from public.wishes where user_id = :a', '=0'],

    -- B ne peut rien modifier chez A
    ['B', 'B ne peut pas modifier le livre de A',
     'update public.books set title = ''Piraté'' where id = :book_a', 'rows=0'],
    ['B', 'B ne peut pas supprimer le livre de A',
     'delete from public.books where id = :book_a', 'rows=0'],
    ['B', 'B ne peut pas modifier une lecture de A',
     'update public.readings set rating = 1 where book_id = :book_a', 'rows=0'],
    ['B', 'B ne peut pas supprimer l''envie de A',
     'delete from public.wishes where id = :wish_a', 'rows=0'],
    ['B', 'Refus : B crée un livre au nom de A',
     'insert into public.books (user_id, title) values (:a, ''Faux'')', '42501'],
    ['B', 'Refus : B ajoute une lecture sur le livre de A',
     'insert into public.readings (book_id) values (:book_a)', '23503'],
    ['B', 'Refus : B ajoute une lecture au nom de A',
     'insert into public.readings (user_id, book_id) values (:a, :book_a)', '42501'],
    ['B', 'Refus : B met le livre de A dans ses envies',
     'insert into public.wishes (book_id) values (:book_a)', '23503'],
    ['B', 'Refus : B transforme l''envie de A en lecture',
     'select public.mark_wish_read(:wish_a, ''2026-01-01'')', 'P0002'],
    ['B', 'B crée son propre livre',
     'insert into public.books (id, title) values (:book_b, ''Livre de B'')', 'ok'],
    ['B', 'Refus : B donne son livre à A',
     'update public.books set user_id = :a where id = :book_b', '42501'],

    -- Les données de A sont intactes
    ['A', 'Le livre de A n''a pas été modifié',
     'select title from public.books where id = :book_a', '=Livre de A'],
    ['A', 'A ne voit pas le livre de B',
     'select count(*) from public.books where id = :book_b', '=0'],
    ['A', 'L''envie de A existe toujours',
     'select count(*) from public.wishes where id = :wish_a', '=1'],

    -- « Je l'ai lu »
    ['A', 'A transforme son envie en lecture',
     'select public.mark_wish_read(:wish_a, ''2026-06-15'') is not null', '=true'],
    ['A', 'L''envie a disparu',
     'select count(*) from public.wishes where id = :wish_a', '=0'],
    ['A', 'La lecture est rangée en 2026',
     'select count(*) from public.readings where book_id = :book_a2 and finished_year = 2026', '=1'],

    -- Suppression en cascade
    ['A', 'A supprime son livre',
     'delete from public.books where id = :book_a', 'rows=1'],
    ['A', 'Ses lectures sont supprimées avec lui',
     'select count(*) from public.readings where book_id = :book_a', '=0'],

    -- Visiteur non connecté
    ['anon', 'Refus : un visiteur non connecté lit les livres',
     'select count(*) from public.books', '42501'],
    ['anon', 'Refus : un visiteur non connecté crée un livre',
     'insert into public.books (title) values (''Anonyme'')', '42501']
  ];

  v_results text[][] := array[]::text[][];
  v_actor   text;
  v_name    text;
  v_sql     text;
  v_expect  text;
  v_value   text;
  v_rows    bigint;
  v_ok      boolean;
  v_detail  text;
begin
  begin
    -- Deux utilisateurs fictifs (annulés à la fin)
    insert into auth.users (id, email, aud, role)
    values (v_a, 'rls-a-' || v_a || '@example.invalid', 'authenticated', 'authenticated'),
           (v_b, 'rls-b-' || v_b || '@example.invalid', 'authenticated', 'authenticated');

    for i in 1 .. array_length(v_tests, 1) loop
      v_actor  := v_tests[i][1];
      v_name   := v_tests[i][2];
      v_expect := v_tests[i][4];
      v_sql := replace(replace(replace(replace(replace(replace(v_tests[i][3],
                 ':book_a2', quote_literal(v_book_a2)),
                 ':book_a',  quote_literal(v_book_a)),
                 ':book_b',  quote_literal(v_book_b)),
                 ':wish_a',  quote_literal(v_wish_a)),
                 ':a',       quote_literal(v_a)),
                 ':b',       quote_literal(v_b));

      -- Se mettre dans la peau de l'acteur, comme une requête venant de l'app
      reset role;
      if v_actor = 'anon' then
        perform set_config('request.jwt.claims', '', true);
        set local role anon;
      else
        perform set_config(
          'request.jwt.claims',
          json_build_object('sub', case v_actor when 'A' then v_a else v_b end, 'role', 'authenticated')::text,
          true
        );
        set local role authenticated;
      end if;

      begin
        if v_expect like '=%' then
          execute v_sql into v_value;
          v_ok := v_value = substr(v_expect, 2);
          v_detail := format('obtenu « %s », attendu « %s »', v_value, substr(v_expect, 2));
        elsif v_expect like 'rows=%' then
          execute v_sql;
          get diagnostics v_rows = row_count;
          v_ok := v_rows::text = substr(v_expect, 6);
          v_detail := format('%s ligne(s) touchée(s)', v_rows);
        else
          execute v_sql;
          v_ok := v_expect = 'ok';
          v_detail := case when v_ok then 'accepté' else 'accepté, alors que l''erreur ' || v_expect || ' était attendue' end;
        end if;
      exception when others then
        v_ok := sqlstate = v_expect;
        v_detail := format('%s : %s', sqlstate, sqlerrm);
      end;

      v_results := v_results || array[[i::text, v_actor, v_name, case when v_ok then 'OK' else 'ÉCHEC' end, v_detail]];
    end loop;

    -- Annule tout ce qui précède (utilisateurs, livres, lectures, envies)
    raise exception using errcode = 'RLSRB', message = 'annulation volontaire';
  exception
    when sqlstate 'RLSRB' then null;
    when others then
      v_results := v_results || array[['999', '-', 'Erreur inattendue du script', 'ÉCHEC', sqlstate || ' : ' || sqlerrm]];
  end;

  reset role;
  for i in 1 .. coalesce(array_length(v_results, 1), 0) loop
    insert into rls_test_results (n, acteur, test, resultat, detail)
    values (v_results[i][1]::int, v_results[i][2], v_results[i][3], v_results[i][4], v_results[i][5]);
  end loop;
end;
$$;

select 0 as n,
       'BILAN' as acteur,
       count(*) || ' tests' as test,
       case when count(*) > 0 and bool_and(resultat = 'OK') then 'OK' else 'ÉCHEC' end as resultat,
       count(*) filter (where resultat <> 'OK') || ' échec(s)' as detail
from rls_test_results
union all
select n, acteur, test, resultat, detail from rls_test_results
order by n;
