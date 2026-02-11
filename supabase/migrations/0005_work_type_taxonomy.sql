-- Introduce dedicated work_type taxonomy for Reference Library.

do $$ begin
  create type public.work_type as enum (
    'LITERARY_WORKS',
    'MUSICAL_WORKS',
    'AUDIOVISUAL_WORKS',
    'ARTISTIC_WORKS',
    'DRAMATIC_WORKS',
    'COMPUTER_PROGRAMS',
    'DERIVATIVE_WORKS'
  );
exception when duplicate_object then null;
end $$;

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
      else 'LITERARY_WORKS'
    end
  )::public.work_type;

