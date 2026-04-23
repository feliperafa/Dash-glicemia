'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import type { SupabaseClient } from '@supabase/supabase-js'
import {
  GlucoseReading, InsulinDose,
  getGlucoseStatus, getGlucoseLabel, getGlucoseBadgeClass,
  formatDateTime
} from '@/lib/types'
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ReferenceLine
} from 'recharts'
import { Activity, Droplets, Syringe, LogOut } from 'lucide-react'

function GlucoseChart({ readings }: { readings: GlucoseReading[] }) {
  const data = [...readings]
    .reverse()
    .map(r => ({
      time: new Date(r.measured_at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }),
      value: r.value_mgdl,
    }))

  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,180,255,0.08)" />
        <XAxis dataKey="time" tick={{ fill: '#5a7a99', fontSize: 10 }} tickLine={false} interval="preserveStartEnd" />
        <YAxis tick={{ fill: '#5a7a99', fontSize: 11 }} tickLine={false} domain={[40, 'auto']} />
        <Tooltip
          contentStyle={{ background: '#0a1628', border: '1px solid rgba(0,180,255,0.3)', borderRadius: 8, color: '#e0f0ff', fontSize: 13 }}
          labelStyle={{ color: '#5a7a99', fontSize: 11 }}
          formatter={(v) => [`${v} mg/dL`, 'Glicemia']}
        />
        <ReferenceLine y={70} stroke="#ff4d6d" strokeDasharray="4 2" strokeOpacity={0.6} />
        <ReferenceLine y={180} stroke="#ffb347" strokeDasharray="4 2" strokeOpacity={0.6} />
        <Line type="monotone" dataKey="value" stroke="#00b4ff" strokeWidth={2}
          dot={{ fill: '#00b4ff', r: 3 }} activeDot={{ r: 5, fill: '#00ffcc' }} />
      </LineChart>
    </ResponsiveContainer>
  )
}

export default function PaisPage() {
  const router = useRouter()
  const [glucoseReadings, setGlucoseReadings] = useState<GlucoseReading[]>([])
  const [insulinDoses, setInsulinDoses] = useState<InsulinDose[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'glucose' | 'insulin'>('glucose')

  const loadData = useCallback(async (supabase: SupabaseClient) => {
    const [{ data: gr }, { data: id }] = await Promise.all([
      supabase.from('glucose_readings').select('*').order('measured_at', { ascending: false }).limit(50),
      supabase.from('insulin_doses').select('*').order('applied_at', { ascending: false }).limit(30),
    ])
    if (gr) setGlucoseReadings(gr)
    if (id) setInsulinDoses(id)
  }, [])

  useEffect(() => {
    async function init() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.replace('/login'); return }

      const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
      if (profile?.role === 'patient') { router.replace('/dashboard'); return }

      await loadData(supabase)
      setLoading(false)
    }
    init()
  }, [router, loadData])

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
            <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(0,255,204,0.1)', color: '#00ffcc', border: '1px solid rgba(0,255,204,0.2)' }}>
              Família
            </span>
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

        {glucoseReadings.length > 1 && (
          <div className="glass-card p-5 mb-6">
            <p className="text-xs font-semibold mb-4" style={{ color: '#5a7a99', letterSpacing: '0.08em' }}>
              GRÁFICO DE GLICEMIA
              <span className="ml-2 font-normal" style={{ color: '#3a5a70' }}>— vermelho: 70 | laranja: 180 mg/dL</span>
            </p>
            <GlucoseChart readings={glucoseReadings.slice(0, 20)} />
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
          <div className="glass-card p-5">
            <h2 className="font-semibold mb-4" style={{ color: '#e0f0ff' }}>Histórico de Glicemia</h2>
            {glucoseReadings.length === 0 && (
              <p className="text-sm text-center py-4" style={{ color: '#5a7a99' }}>Nenhum registro ainda.</p>
            )}
            {glucoseReadings.map(r => {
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
          </div>
        )}

        {activeTab === 'insulin' && (
          <div className="glass-card p-5">
            <h2 className="font-semibold mb-4" style={{ color: '#e0f0ff' }}>Histórico de Insulina</h2>
            {insulinDoses.length === 0 && (
              <p className="text-sm text-center py-4" style={{ color: '#5a7a99' }}>Nenhum registro ainda.</p>
            )}
            {insulinDoses.map(d => (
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
        )}

      </div>
    </div>
  )
}
