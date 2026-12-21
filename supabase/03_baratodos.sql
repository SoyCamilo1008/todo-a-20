-- =========================================================
-- BARATODOS · cupones y clientes que piden su cupón
-- (ya aplicado en el proyecto de Supabase; se guarda como referencia)
-- =========================================================
create table if not exists public.cupones (
  codigo text primary key,
  porcentaje integer not null default 20 check (porcentaje between 1 and 90),
  activo boolean not null default true,
  descripcion text default '',
  created_at timestamptz not null default now()
);
create table if not exists public.leads_cupon (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 1 and 80),
  telefono text not null check (char_length(telefono) between 7 and 20),
  cupon text,
  created_at timestamptz not null default now()
);
alter table public.cupones enable row level security;
alter table public.leads_cupon enable row level security;
create policy "todos ven cupones activos" on public.cupones for select using (activo or public.es_admin());
create policy "admin edita cupones" on public.cupones for all using (public.es_admin()) with check (public.es_admin());
create policy "cualquiera pide cupon" on public.leads_cupon for insert with check (true);
create policy "admin ve leads cupon" on public.leads_cupon for select using (public.es_admin());
create policy "admin borra leads cupon" on public.leads_cupon for delete using (public.es_admin());
grant select on public.cupones to anon, authenticated;
grant insert, update, delete on public.cupones to authenticated;
grant insert on public.leads_cupon to anon, authenticated;
grant select, delete on public.leads_cupon to authenticated;
insert into public.cupones (codigo, porcentaje, activo, descripcion) values ('BARA20', 20, true, 'Cupón de bienvenida BaraTodos') on conflict do nothing;
update public.lineas set nombre = 'BaraTodos' where slug = 'todo-a-20';
update public.lineas set nombre = 'Premium' where slug = 'premium-1-1';
