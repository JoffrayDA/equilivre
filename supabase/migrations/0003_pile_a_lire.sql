-- Équilivre — 0003 : « pas encore lu » (pile à lire) et liste « à acheter »
--
-- À coller dans Supabase → SQL Editor, APRÈS 0002, puis « Run ».
-- Ne supprime aucune ligne.
--
-- Avant : une envie était « à lire » ou « à acheter », sans dire si l'on avait le livre.
-- Après : « acheter » = je ne l'ai pas (liste de la librairie) ;
--         « pile »    = je l'ai, pas encore lu (dans ma bibliothèque).
-- Les anciennes envies « à lire » étaient toutes des livres pas encore achetés :
-- elles passent dans « acheter ».

begin;

alter table public.wishes drop constraint if exists wishes_kind_check;

update public.wishes set kind = 'acheter' where kind = 'lire';

alter table public.wishes
  alter column kind set default 'acheter',
  add constraint wishes_kind_check check (kind in ('acheter', 'pile'));

commit;
