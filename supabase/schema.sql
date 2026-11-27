create table if not exists public.consultas (
 id uuid primary key default gen_random_uuid(),
 creado timestamptz not null default now(),
 area text not null check (char_length(area) between 1 and 120),
 tipo text not null check (char_length(tipo) between 1 and 160),
 plazo text not null check (char_length(plazo) between 1 and 120),
 preferencia text not null check (char_length(preferencia) between 1 and 80),
 origen text not null check (char_length(origen) between 1 and 160)
);
alter table public.consultas enable row level security;
revoke all on public.consultas from anon, authenticated;
grant insert on public.consultas to service_role;
