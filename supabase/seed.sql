-- Seed platform catalog (idempotent)
insert into public.platforms (name, category, icon_key, is_active)
values
  ('Facebook','SOCIAL',null,true),
  ('Instagram','SOCIAL',null,true),
  ('TikTok','SOCIAL',null,true),
  ('YouTube','SOCIAL',null,true),
  ('X (Twitter)','SOCIAL',null,true),
  ('Reddit','SOCIAL',null,true),
  ('Telegram','SOCIAL',null,true),
  ('Discord','SOCIAL',null,true),

  ('Google Search','SEARCH',null,true),
  ('Bing','SEARCH',null,true),

  ('Cloudflare','HOSTING',null,true),
  ('GitHub','HOSTING',null,true),
  ('GitLab','HOSTING',null,true),
  ('Dropbox','HOSTING',null,true),
  ('Google Drive','HOSTING',null,true),

  ('Google Play','APP_STORE',null,true),
  ('Apple App Store','APP_STORE',null,true),

  ('Website/Domain','WEBSITE',null,true),

  ('Forums/Blogs','OTHER',null,true),
  ('App download sites','OTHER',null,true)
on conflict (name) do update
set category = excluded.category,
    icon_key = excluded.icon_key,
    is_active = excluded.is_active;

