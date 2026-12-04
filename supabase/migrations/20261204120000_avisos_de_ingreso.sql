-- Dispositivos desde los que entró cada persona que administra una organización. Sirve para avisarle por correo y al
-- celular cuando su cuenta entra desde uno nuevo. Se guarda la huella SHA-256 del identificador aleatorio que el
-- navegador o la app guarda en el equipo (nunca el identificador en sí), una descripción corta (por ejemplo "Chrome en
-- Windows") y las fechas del primer y del último ingreso. No se guarda la dirección IP. Solo la escribe y la lee la
-- función phishguard-avisar-ingreso con service_role; se borra con la cuenta.

create table if not exists public.admin_dispositivos (
  usuario_id uuid not null references auth.users (id) on delete cascade,
  huella text not null check (huella ~ '^[0-9a-f]{64}$'),
  descripcion text not null default '' check (char_length(descripcion) <= 80),
  primer_ingreso timestamptz not null default now(),
  ultimo_ingreso timestamptz not null default now(),
  primary key (usuario_id, huella)
);

alter table public.admin_dispositivos enable row level security;

revoke all on public.admin_dispositivos from public, anon, authenticated;
