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

-- ============================================================
--  Agenda: preferencias del cliente + confirmación del doctor
-- ============================================================
alter table public.reservas add column if not exists preferencias jsonb;              -- horarios que prefirió el cliente: ["YYYY-MM-DDTHH:MM", ...]
alter table public.reservas add column if not exists confirmada boolean not null default false; -- el doctor ya asignó fecha/hora definitiva
alter table public.reservas add column if not exists recordatorio_enviado boolean not null default false; -- recordatorio de 24h ya enviado

-- Configuración del doctor (disponibilidad semanal, días bloqueados, etc.)
create table if not exists public.config (
  clave      text primary key,     -- ej: 'disponibilidad'
  valor      jsonb not null,       -- ej: {"dias":[1,2,3,4,5],"inicio":"14:00","fin":"18:00","intervalo":30,"ventanaSemanas":4,"bloqueados":[]}
  updated_at timestamptz not null default now()
);
alter table public.config enable row level security;

-- Solo el admin autenticado lee y edita la configuración.
drop policy if exists "admin_config_lee" on public.config;
create policy "admin_config_lee" on public.config for select to authenticated using ( true );
drop policy if exists "admin_config_edita" on public.config;
create policy "admin_config_edita" on public.config for all to authenticated using ( true ) with check ( true );

-- Valor inicial de disponibilidad (Lun–Vie, 2:00–6:00 pm). El doctor lo cambia desde el panel.
insert into public.config (clave, valor)
  values ('disponibilidad', '{"dias":[1,2,3,4,5],"inicio":"14:00","fin":"18:00","intervalo":30,"ventanaSemanas":4,"bloqueados":[]}')
  on conflict (clave) do nothing;

-- Nota: el webhook de pago y los endpoints /api/slots, /api/preferencias y /api/confirm-cita
-- usan la service_role key (omiten RLS). El cliente nunca lee la tabla 'reservas' directamente:
-- /api/slots le entrega solo los turnos libres, sin datos de otros pacientes.
-- Crea el usuario administrador en Supabase → Authentication → Users → Add user.
