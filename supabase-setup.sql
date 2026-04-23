-- Execute este script no Supabase SQL Editor
-- Acesse: https://supabase.com → seu projeto → SQL Editor

-- Tabela de perfis de usuário (patient ou parent)
create table profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  role text not null check (role in ('patient', 'parent')),
  full_name text,
  created_at timestamptz default now()
);

-- Tabela de medições de glicemia
create table glucose_readings (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  value_mgdl integer not null check (value_mgdl > 0 and value_mgdl < 1000),
  measured_at timestamptz not null,
  notes text,
  created_at timestamptz default now()
);

-- Tabela de doses de insulina
create table insulin_doses (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  insulin_type text not null,
  dose_units numeric(5,1) not null check (dose_units > 0),
  applied_at timestamptz not null,
  notes text,
  created_at timestamptz default now()
);

-- Índices para melhorar performance das consultas
create index glucose_readings_measured_at_idx on glucose_readings(measured_at desc);
create index insulin_doses_applied_at_idx on insulin_doses(applied_at desc);

-- Habilitar Row Level Security
alter table profiles enable row level security;
alter table glucose_readings enable row level security;
alter table insulin_doses enable row level security;

-- Políticas de acesso para profiles
create policy "Usuário vê seu próprio perfil"
  on profiles for select using (auth.uid() = id);

-- Políticas para glucose_readings
-- Paciente: acesso total aos seus próprios dados
create policy "Paciente gerencia suas medições"
  on glucose_readings for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Pais: somente leitura de todos os dados
create policy "Pais leem todas as medições"
  on glucose_readings for select
  using (
    exists (
      select 1 from profiles
      where profiles.id = auth.uid()
      and profiles.role = 'parent'
    )
  );

-- Políticas para insulin_doses
create policy "Paciente gerencia suas doses"
  on insulin_doses for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Pais leem todas as doses"
  on insulin_doses for select
  using (
    exists (
      select 1 from profiles
      where profiles.id = auth.uid()
      and profiles.role = 'parent'
    )
  );
