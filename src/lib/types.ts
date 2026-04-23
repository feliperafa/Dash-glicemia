export type UserRole = 'patient' | 'parent'

export interface Profile {
  id: string
  role: UserRole
  full_name: string | null
}

export interface GlucoseReading {
  id: string
  user_id: string
  value_mgdl: number
  measured_at: string
  notes: string | null
  created_at: string
}

export interface InsulinDose {
  id: string
  user_id: string
  insulin_type: string
  dose_units: number
  applied_at: string
  notes: string | null
  created_at: string
}

export type GlucoseStatus = 'low' | 'normal' | 'high'

export function getGlucoseStatus(value: number): GlucoseStatus {
  if (value < 70) return 'low'
  if (value > 180) return 'high'
  return 'normal'
}

export function getGlucoseLabel(status: GlucoseStatus): string {
  if (status === 'low') return 'HIPOGLICEMIA'
  if (status === 'high') return 'HIPERGLICEMIA'
  return 'NORMAL'
}

export function getGlucoseBadgeClass(status: GlucoseStatus): string {
  if (status === 'low') return 'badge-low'
  if (status === 'high') return 'badge-high'
  return 'badge-normal'
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function nowLocalInput(): string {
  const now = new Date()
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
  return now.toISOString().slice(0, 16)
}
