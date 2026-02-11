-- Align case_type taxonomy with work_type categories.
-- Safe even if works.work_type is still using legacy public.case_type.

do $$
declare
  labels text[];
  works_uses_case_type boolean := false;
begin
  -- Step 1: If works.work_type still depends on public.case_type, detach it first.
  select exists (
    select 1
    from pg_attribute a
    join pg_class c on c.oid = a.attrelid
    join pg_namespace n on n.oid = c.relnamespace
    join pg_type t on t.oid = a.atttypid
    where n.nspname = 'public'
      and c.relname = 'works'
      and a.attname = 'work_type'
      and not a.attisdropped
      and t.typname = 'case_type'
  )
  into works_uses_case_type;

  if works_uses_case_type then
    begin
      create type public.work_type as enum (
        'LITERARY_WORKS',
        'MUSICAL_WORKS',
        'AUDIOVISUAL_WORKS',
        'ARTISTIC_WORKS',
        'DRAMATIC_WORKS',
        'COMPUTER_PROGRAMS',
        'DERIVATIVE_WORKS'
      );
    exception when duplicate_object then
      null;
    end;

    alter table public.works
      alter column work_type type public.work_type
      using (
        case work_type::text
          when 'MOVIE_TV' then 'AUDIOVISUAL_WORKS'
          when 'MUSIC_AUDIO' then 'MUSICAL_WORKS'
          when 'SOFTWARE_GAME' then 'COMPUTER_PROGRAMS'
          when 'IMAGE_PHOTO' then 'ARTISTIC_WORKS'
          when 'ARTICLE_TEXT' then 'LITERARY_WORKS'
          when 'OTHER' then 'LITERARY_WORKS'
          when 'LITERARY_WORKS' then 'LITERARY_WORKS'
          when 'MUSICAL_WORKS' then 'MUSICAL_WORKS'
          when 'AUDIOVISUAL_WORKS' then 'AUDIOVISUAL_WORKS'
          when 'ARTISTIC_WORKS' then 'ARTISTIC_WORKS'
          when 'DRAMATIC_WORKS' then 'DRAMATIC_WORKS'
          when 'COMPUTER_PROGRAMS' then 'COMPUTER_PROGRAMS'
          when 'DERIVATIVE_WORKS' then 'DERIVATIVE_WORKS'
          else 'LITERARY_WORKS'
        end
      )::public.work_type;
  end if;

  -- Step 2: Migrate cases.case_type taxonomy.
  select array_agg(e.enumlabel order by e.enumsortorder)
    into labels
  from pg_type t
  join pg_namespace n on n.oid = t.typnamespace
  join pg_enum e on e.enumtypid = t.oid
  where n.nspname = 'public'
    and t.typname = 'case_type';

  if labels is null then
    raise notice 'Type public.case_type not found; skipping migration.';
    return;
  end if;

  begin
    create type public.case_type_new as enum (
      'LITERARY_WORKS',
      'MUSICAL_WORKS',
      'AUDIOVISUAL_WORKS',
      'ARTISTIC_WORKS',
      'DRAMATIC_WORKS',
      'COMPUTER_PROGRAMS',
      'DERIVATIVE_WORKS'
    );
  exception when duplicate_object then
    null;
  end;

  alter table public.cases
    alter column case_type type public.case_type_new
    using (
      case case_type::text
        when 'MOVIE_TV' then 'AUDIOVISUAL_WORKS'
        when 'MUSIC_AUDIO' then 'MUSICAL_WORKS'
        when 'SOFTWARE_GAME' then 'COMPUTER_PROGRAMS'
        when 'IMAGE_PHOTO' then 'ARTISTIC_WORKS'
        when 'ARTICLE_TEXT' then 'LITERARY_WORKS'
        when 'OTHER' then 'LITERARY_WORKS'
        when 'LITERARY_WORKS' then 'LITERARY_WORKS'
        when 'MUSICAL_WORKS' then 'MUSICAL_WORKS'
        when 'AUDIOVISUAL_WORKS' then 'AUDIOVISUAL_WORKS'
        when 'ARTISTIC_WORKS' then 'ARTISTIC_WORKS'
        when 'DRAMATIC_WORKS' then 'DRAMATIC_WORKS'
        when 'COMPUTER_PROGRAMS' then 'COMPUTER_PROGRAMS'
        when 'DERIVATIVE_WORKS' then 'DERIVATIVE_WORKS'
        else 'LITERARY_WORKS'
      end
    )::public.case_type_new;

  drop type public.case_type;
  alter type public.case_type_new rename to case_type;
end $$;

