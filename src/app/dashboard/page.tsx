'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import type { SupabaseClient } from '@supabase/supabase-js'
import {
  GlucoseReading, InsulinDose,
  getGlucoseStatus, getGlucoseLabel, getGlucoseBadgeClass,
  formatDateTime, nowLocalInput
} from '@/lib/types'
import { Activity, Syringe, LogOut, Droplets } from 'lucide-react'

const INSULIN_TYPES = ['Rápida (Regular)', 'NPH', 'Glargina (Lantus)', 'Lispro (Humalog)', 'Aspart (NovoLog)', 'Outra']

export default function DashboardPage() {
  const router = useRouter()
  const [userId, setUserId] = useState<string | null>(null)
  const [glucoseReadings, setGlucoseReadings] = useState<GlucoseReading[]>([])
  const [insulinDoses, setInsulinDoses] = useState<InsulinDose[]>([])
  const [loading, setLoading] = useState(true)

  const [glucoseValue, setGlucoseValue] = useState('')
  const [glucoseTime, setGlucoseTime] = useState('')
  const [glucoseNotes, setGlucoseNotes] = useState('')
  const [savingGlucose, setSavingGlucose] = useState(false)

  const [insulinType, setInsulinType] = useState(INSULIN_TYPES[0])
  const [insulinDose, setInsulinDose] = useState('')
  const [insulinTime, setInsulinTime] = useState('')
  const [insulinNotes, setInsulinNotes] = useState('')
  const [savingInsulin, setSavingInsulin] = useState(false)

  const [activeTab, setActiveTab] = useState<'glucose' | 'insulin'>('glucose')
  const [feedback, setFeedback] = useState('')

  const loadData = useCallback(async (supabase: SupabaseClient, uid: string) => {
    const [{ data: gr }, { data: id }] = await Promise.all([
      supabase.from('glucose_readings').select('*').eq('user_id', uid).order('measured_at', { ascending: false }).limit(20),
      supabase.from('insulin_doses').select('*').eq('user_id', uid).order('applied_at', { ascending: false }).limit(20),
    ])
    if (gr) setGlucoseReadings(gr)
    if (id) setInsulinDoses(id)
  }, [])

  useEffect(() => {
    setGlucoseTime(nowLocalInput())
    setInsulinTime(nowLocalInput())

    async function init() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.replace('/login'); return }

      const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
      if (profile?.role === 'parent') { router.replace('/pais'); return }

      setUserId(user.id)
      await loadData(supabase, user.id)
      setLoading(false)
    }
    init()
  }, [router, loadData])

  async function saveGlucose(e: React.FormEvent) {
    e.preventDefault()
    if (!userId || !glucoseValue) return
    setSavingGlucose(true)

    const supabase = createClient()
    const { error } = await supabase.from('glucose_readings').insert({
      user_id: userId,
      value_mgdl: parseInt(glucoseValue),
      measured_at: new Date(glucoseTime).toISOString(),
      notes: glucoseNotes || null,
    })

    setSavingGlucose(false)
    if (error) { setFeedback('Erro ao salvar. Tente novamente.'); return }

    setGlucoseValue('')
    setGlucoseTime(nowLocalInput())
    setGlucoseNotes('')
    setFeedback('Glicemia registrada!')
    setTimeout(() => setFeedback(''), 3000)
    await loadData(supabase, userId)
  }

  async function saveInsulin(e: React.FormEvent) {
    e.preventDefault()
    if (!userId || !insulinDose) return
    setSavingInsulin(true)

    const supabase = createClient()
    const { error } = await supabase.from('insulin_doses').insert({
      user_id: userId,
      insulin_type: insulinType,
      dose_units: parseFloat(insulinDose),
      applied_at: new Date(insulinTime).toISOString(),
      notes: insulinNotes || null,
    })

    setSavingInsulin(false)
    if (error) { setFeedback('Erro ao salvar. Tente novamente.'); return }

    setInsulinDose('')
    setInsulinTime(nowLocalInput())
    setInsulinNotes('')
    setFeedback('Insulina registrada!')
    setTimeout(() => setFeedback(''), 3000)
    await loadData(supabase, userId)
  }

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  const lastReading = glucoseReadings[0]
  const lastStatus = lastReading ? getGlucoseStatus(lastReading.value_mgdl) : null

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-sm" style={{ color: '#5a7a99' }}>Carregando...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-4 pb-8">
      <div className="max-w-lg mx-auto">

        <div className="flex items-center justify-between mb-6 pt-2">
          <div className="flex items-center gap-2">
            <Activity size={22} color="#00b4ff" />
            <span className="font-bold text-lg" style={{ color: '#00b4ff' }}>GlicemiaApp</span>
          </div>
          <button onClick={handleLogout} className="flex items-center gap-1 text-sm" style={{ color: '#5a7a99' }}>
            <LogOut size={16} /> Sair
          </button>
        </div>

        {lastReading && lastStatus && (
          <div className="glass-card p-5 mb-6">
            <p className="text-xs font-semibold mb-1" style={{ color: '#5a7a99', letterSpacing: '0.08em' }}>ÚLTIMA MEDIÇÃO</p>
            <div className="flex items-end gap-3">
              <span className="text-5xl font-bold glow-text" style={{ color: '#00b4ff' }}>{lastReading.value_mgdl}</span>
              <span className="text-lg mb-1" style={{ color: '#5a7a99' }}>mg/dL</span>
              <span className={getGlucoseBadgeClass(lastStatus)}>{getGlucoseLabel(lastStatus)}</span>
            </div>
            <p className="text-xs mt-2" style={{ color: '#5a7a99' }}>{formatDateTime(lastReading.measured_at)}</p>
          </div>
        )}

        {feedback && (
          <div className="mb-4 text-center text-sm font-semibold py-2 rounded-lg"
            style={{ background: 'rgba(0,255,150,0.1)', color: '#00ff96', border: '1px solid rgba(0,255,150,0.2)' }}>
            {feedback}
          </div>
        )}

        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setActiveTab('glucose')}
            className="flex-1 py-2 rounded-lg text-sm font-semibold transition-all"
            style={activeTab === 'glucose'
              ? { background: 'rgba(0,180,255,0.15)', color: '#00b4ff', border: '1px solid rgba(0,180,255,0.4)' }
              : { background: 'transparent', color: '#5a7a99', border: '1px solid rgba(0,180,255,0.1)' }}>
            <Droplets size={14} className="inline mr-1" /> Glicemia
          </button>
          <button
            onClick={() => setActiveTab('insulin')}
            className="flex-1 py-2 rounded-lg text-sm font-semibold transition-all"
            style={activeTab === 'insulin'
              ? { background: 'rgba(0,180,255,0.15)', color: '#00b4ff', border: '1px solid rgba(0,180,255,0.4)' }
              : { background: 'transparent', color: '#5a7a99', border: '1px solid rgba(0,180,255,0.1)' }}>
            <Syringe size={14} className="inline mr-1" /> Insulina
          </button>
        </div>

        {activeTab === 'glucose' && (
          <div className="glass-card p-5 mb-6">
            <h2 className="font-semibold mb-4" style={{ color: '#e0f0ff' }}>Registrar Glicemia</h2>
            <form onSubmit={saveGlucose} className="flex flex-col gap-3">
              <div>
                <label className="block text-xs font-semibold mb-2" style={{ color: '#5a7a99', letterSpacing: '0.08em' }}>VALOR (mg/dL)</label>
                <input type="number" className="input-field" placeholder="Ex: 120" min="20" max="600"
                  value={glucoseValue} onChange={e => setGlucoseValue(e.target.value)} required />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-2" style={{ color: '#5a7a99', letterSpacing: '0.08em' }}>DATA E HORA</label>
                <input type="datetime-local" className="input-field"
                  value={glucoseTime} onChange={e => setGlucoseTime(e.target.value)} required />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-2" style={{ color: '#5a7a99', letterSpacing: '0.08em' }}>OBSERVAÇÕES (opcional)</label>
                <input type="text" className="input-field" placeholder="Ex: antes do almoço"
                  value={glucoseNotes} onChange={e => setGlucoseNotes(e.target.value)} />
              </div>
              <button type="submit" className="btn-primary mt-1" disabled={savingGlucose}>
                {savingGlucose ? 'Salvando...' : 'Salvar Medição'}
              </button>
            </form>
          </div>
        )}

        {activeTab === 'insulin' && (
          <div className="glass-card p-5 mb-6">
            <h2 className="font-semibold mb-4" style={{ color: '#e0f0ff' }}>Registrar Insulina</h2>
            <form onSubmit={saveInsulin} className="flex flex-col gap-3">
              <div>
                <label className="block text-xs font-semibold mb-2" style={{ color: '#5a7a99', letterSpacing: '0.08em' }}>TIPO DE INSULINA</label>
                <select className="input-field" value={insulinType} onChange={e => setInsulinType(e.target.value)}>
                  {INSULIN_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-2" style={{ color: '#5a7a99', letterSpacing: '0.08em' }}>DOSE (unidades)</label>
                <input type="number" className="input-field" placeholder="Ex: 10" min="0.5" max="100" step="0.5"
                  value={insulinDose} onChange={e => setInsulinDose(e.target.value)} required />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-2" style={{ color: '#5a7a99', letterSpacing: '0.08em' }}>DATA E HORA</label>
                <input type="datetime-local" className="input-field"
                  value={insulinTime} onChange={e => setInsulinTime(e.target.value)} required />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-2" style={{ color: '#5a7a99', letterSpacing: '0.08em' }}>OBSERVAÇÕES (opcional)</label>
                <input type="text" className="input-field" placeholder="Ex: após o jantar"
                  value={insulinNotes} onChange={e => setInsulinNotes(e.target.value)} />
              </div>
              <button type="submit" className="btn-primary mt-1" disabled={savingInsulin}>
                {savingInsulin ? 'Salvando...' : 'Salvar Dose'}
              </button>
            </form>
          </div>
        )}

        <div className="glass-card p-5">
          <h2 className="font-semibold mb-4" style={{ color: '#e0f0ff' }}>Histórico Recente</h2>

          {glucoseReadings.length === 0 && insulinDoses.length === 0 && (
            <p className="text-sm text-center py-4" style={{ color: '#5a7a99' }}>Nenhum registro ainda.</p>
          )}

          {glucoseReadings.slice(0, 5).map(r => {
            const status = getGlucoseStatus(r.value_mgdl)
            return (
              <div key={r.id} className="flex items-center justify-between py-3"
                style={{ borderBottom: '1px solid rgba(0,180,255,0.08)' }}>
                <div className="flex items-center gap-2">
                  <Droplets size={14} color="#00b4ff" />
                  <div>
                    <span className="font-semibold" style={{ color: '#e0f0ff' }}>{r.value_mgdl} mg/dL</span>
                    {r.notes && <p className="text-xs" style={{ color: '#5a7a99' }}>{r.notes}</p>}
                  </div>
                </div>
                <div className="text-right flex flex-col items-end gap-1">
                  <span className={getGlucoseBadgeClass(status)}>{getGlucoseLabel(status)}</span>
                  <span className="text-xs" style={{ color: '#5a7a99' }}>{formatDateTime(r.measured_at)}</span>
                </div>
              </div>
            )
          })}

          {insulinDoses.slice(0, 5).map(d => (
            <div key={d.id} className="flex items-center justify-between py-3"
              style={{ borderBottom: '1px solid rgba(0,180,255,0.08)' }}>
              <div className="flex items-center gap-2">
                <Syringe size={14} color="#00ffcc" />
                <div>
                  <span className="font-semibold" style={{ color: '#e0f0ff' }}>{d.dose_units}u {d.insulin_type}</span>
                  {d.notes && <p className="text-xs" style={{ color: '#5a7a99' }}>{d.notes}</p>}
                </div>
              </div>
              <span className="text-xs" style={{ color: '#5a7a99' }}>{formatDateTime(d.applied_at)}</span>
            </div>
          ))}
        </div>

      </div>
    </div>
  )
}
