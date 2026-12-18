-- ============================================================
--  Panel de reservas · Dr. Luis Felipe Borda
--  Ejecuta este script en Supabase → SQL Editor (una sola vez).
-- ============================================================

create table if not exists public.reservas (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  referencia  text unique not null,                 -- referencia única de la transacción
  nombre      text not null,
  whatsapp    text not null,
  email       text not null,
  servicio    text not null,                        -- 'Valoración presencial' | 'Valoración virtual'
  monto       integer not null,                     -- en pesos COP (o el valor en USD si es PayPal)
  moneda      text not null default 'COP',          -- 'COP' | 'USD'
  pasarela    text,                                 -- 'wompi' | 'paypal'
  estado_pago text not null default 'pendiente',    -- 'pendiente' | 'pagado' | 'rechazado'
  payment_id  text,                                 -- id de la transacción en la pasarela
  fecha_cita  timestamptz,                          -- la asigna la secretaría/doctor
  estado      text not null default 'nueva',        -- 'nueva' | 'agendada' | 'atendida' | 'cancelada'
  notas       text
);

create index if not exists reservas_created_idx on public.reservas (created_at desc);
create index if not exists reservas_estado_idx  on public.reservas (estado);

-- ============================================================
--  Seguridad a nivel de fila (RLS)
-- ============================================================
alter table public.reservas enable row level security;

-- El público (clave anónima) solo puede CREAR reservas pendientes desde el sitio.
drop policy if exists "publico_inserta_reserva" on public.reservas;
create policy "publico_inserta_reserva"
  on public.reservas for insert
  to anon
  with check ( estado_pago = 'pendiente' and estado = 'nueva' );

-- Solo usuarios autenticados (panel admin) pueden ver y editar.
drop policy if exists "admin_lee" on public.reservas;
create policy "admin_lee"
  on public.reservas for select
  to authenticated using ( true );

drop policy if exists "admin_edita" on public.reservas;
create policy "admin_edita"
  on public.reservas for update
  to authenticated using ( true ) with check ( true );

drop policy if exists "admin_borra" on public.reservas;
create policy "admin_borra"
  on public.reservas for delete
  to authenticated using ( true );

-- El admin autenticado puede crear reservas manuales (pagos en efectivo, transferencia, WhatsApp).
drop policy if exists "admin_inserta" on public.reservas;
create policy "admin_inserta"
  on public.reservas for insert
  to authenticated with check ( true );

-- Nota: el webhook de pago usa la service_role key (omite RLS) para marcar 'pagado'.
-- Crea el usuario administrador en Supabase → Authentication → Users → Add user.
