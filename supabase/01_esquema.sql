-- =========================================================
-- TODO A 20 · Esquema de base de datos (Supabase / Postgres)
-- Pegar completo en Supabase > SQL Editor > Run
-- =========================================================

-- Administradores (solo estos correos pueden editar)
create table if not exists public.admins (
  email text primary key
);

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where lower(email) = lower(auth.jwt() ->> 'email'));
$$;

-- Líneas de producto (Todo a 20, y a futuro Premium 1.1, etc.)
create table if not exists public.lineas (
  slug text primary key,
  nombre text not null,
  precio_base integer not null default 20000,
  activa boolean not null default true,
  orden integer not null default 0
);

-- Prendas
create table if not exists public.productos (
  id uuid primary key default gen_random_uuid(),
  codigo text unique,
  nombre text not null,
  categoria text not null,
  genero text not null default 'Mujer' check (genero in ('Mujer','Hombre','Unisex')),
  linea text not null default 'todo-a-20' references public.lineas(slug) on update cascade,
  precio integer not null default 20000,
  tallas text default '',
  descripcion text default '',
  imagen_url text,
  nuevo boolean not null default true,
  activo boolean not null default true,
  agotado boolean not null default false,
  orden integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists productos_activo_idx on public.productos (activo, linea);

-- Contactos de mayoristas
create table if not exists public.mayoristas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  telefono text not null,
  ciudad text,
  tipo_negocio text,
  cantidad text,
  mensaje text,
  created_at timestamptz not null default now()
);

-- ---------- Seguridad (RLS) ----------
alter table public.admins     enable row level security;
alter table public.lineas     enable row level security;
alter table public.productos  enable row level security;
alter table public.mayoristas enable row level security;

drop policy if exists "admins ven admins" on public.admins;
create policy "admins ven admins" on public.admins for select using (public.es_admin());

drop policy if exists "todos ven lineas" on public.lineas;
create policy "todos ven lineas" on public.lineas for select using (true);
drop policy if exists "admin edita lineas" on public.lineas;
create policy "admin edita lineas" on public.lineas for all using (public.es_admin()) with check (public.es_admin());

drop policy if exists "todos ven prendas visibles" on public.productos;
create policy "todos ven prendas visibles" on public.productos for select using (activo or public.es_admin());
drop policy if exists "admin edita prendas" on public.productos;
create policy "admin edita prendas" on public.productos for all using (public.es_admin()) with check (public.es_admin());

drop policy if exists "cualquiera deja contacto" on public.mayoristas;
create policy "cualquiera deja contacto" on public.mayoristas for insert with check (true);
drop policy if exists "admin ve contactos" on public.mayoristas;
create policy "admin ve contactos" on public.mayoristas for select using (public.es_admin());
drop policy if exists "admin borra contactos" on public.mayoristas;
create policy "admin borra contactos" on public.mayoristas for delete using (public.es_admin());

-- ---------- Fotos (Storage) ----------
insert into storage.buckets (id, name, public) values ('prendas', 'prendas', true)
on conflict (id) do update set public = true;

drop policy if exists "fotos publicas" on storage.objects;
create policy "fotos publicas" on storage.objects for select using (bucket_id = 'prendas');
drop policy if exists "admin sube fotos" on storage.objects;
create policy "admin sube fotos" on storage.objects for insert with check (bucket_id = 'prendas' and public.es_admin());
drop policy if exists "admin cambia fotos" on storage.objects;
create policy "admin cambia fotos" on storage.objects for update using (bucket_id = 'prendas' and public.es_admin());
drop policy if exists "admin borra fotos" on storage.objects;
create policy "admin borra fotos" on storage.objects for delete using (bucket_id = 'prendas' and public.es_admin());

-- ---------- Datos base ----------
insert into public.lineas (slug, nombre, precio_base, activa, orden) values
  ('todo-a-20', 'Todo a 20', 20000, true, 0),
  ('premium-1-1', 'Premium 1.1 alto gramaje', 45000, false, 1)
on conflict (slug) do nothing;

-- CAMBIA este correo por el tuyo (el mismo con el que creas el usuario en Authentication)
insert into public.admins (email) values ('camilin8465@gmail.com') on conflict do nothing;
