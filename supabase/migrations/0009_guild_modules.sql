-- Ohnivo - guild modules
-- Free, toggleable guild add-ons. Config is validated by @ohnivo/shared before
-- it is written through the service role; clients only get read access.

create table if not exists public.guild_modules (
  guild_id text not null references public.guilds(id) on delete cascade,
  module_key text not null
    check (module_key in ('welcome', 'moderation', 'tickets', 'reaction_roles', 'levels')),
  enabled boolean not null default false,
  config jsonb not null default '{}'::jsonb,
  updated_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (guild_id, module_key)
);

create trigger guild_modules_set_updated_at
before update on public.guild_modules
for each row execute function public.set_updated_at();

create index if not exists guild_modules_enabled_idx
  on public.guild_modules(guild_id)
  where enabled;

alter table public.guild_modules enable row level security;

-- Members of the guild may read module state. Writes go through the service role.
create policy guild_modules_select_member on public.guild_modules
  for select to authenticated
  using (
    exists (
      select 1 from public.guild_members gm
      where gm.guild_id = guild_modules.guild_id and gm.user_id = auth.uid()
    )
  );
