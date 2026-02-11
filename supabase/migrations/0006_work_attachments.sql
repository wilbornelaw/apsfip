-- Optional copyrighted document attachments for Reference Library works.

alter table public.works
  add column if not exists attachments jsonb not null default '[]'::jsonb;

