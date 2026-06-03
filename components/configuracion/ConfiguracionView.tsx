'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Trash2, Plus, Check, X, Pencil, Save } from 'lucide-react'
import type { Servicio, Configuracion } from '@/types'

interface Props {
  servicios: Servicio[]
  config: Configuracion | null
}

const PALETA = [
  '#ef4444', '#f43f5e', '#fb7185', '#e11d48',
  '#f97316', '#fb923c', '#ea580c',
  '#eab308', '#facc15', '#84cc16', '#65a30d',
  '#22c55e', '#16a34a', '#4ade80', '#14b8a6',
  '#06b6d4', '#0ea5e9', '#3b82f6', '#2563eb',
  '#6366f1', '#8b5cf6', '#7c3aed', '#a855f7',
  '#ec4899', '#db2777', '#c084fc', '#a78bfa',
  '#64748b', '#475569', '#374151', '#6b7280',
]

interface Draft {
  nombre: string
  duracion: string
  costo: string
  empleoCargo: string
  color: string
}

function draftDesdeServicio(s: Servicio): Draft {
  return {
    nombre: s.nombre,
    duracion: String(s.duracion),
    costo: s.costo != null ? String(s.costo) : '',
    empleoCargo: s.empleoCargo ?? '',
    color: s.color ?? '#8b5cf6',
  }
}

function isDirty(s: Servicio, d: Draft | undefined): boolean {
  if (!d) return false
  return (
    d.nombre !== s.nombre ||
    d.duracion !== String(s.duracion) ||
    d.costo !== (s.costo != null ? String(s.costo) : '') ||
    d.empleoCargo !== (s.empleoCargo ?? '') ||
    d.color !== (s.color ?? '#8b5cf6')
  )
}

const FORM_VACIO: Draft = {
  nombre: '', duracion: '', costo: '', empleoCargo: '', color: '#8b5cf6',
}

function SelectorColor({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div className="mt-2 p-3 bg-gray-50 border rounded-xl">
      <p className="text-xs text-gray-500 font-medium mb-2">Elegir color</p>
      <div className="flex flex-wrap gap-2">
        {PALETA.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => onChange(c)}
            className={`w-7 h-7 rounded-full transition-transform hover:scale-110 ${
              value === c ? 'ring-2 ring-offset-1 ring-gray-800 scale-110' : ''
            }`}
            style={{ backgroundColor: c }}
          />
        ))}
      </div>
    </div>
  )
}

export default function ConfiguracionView({ servicios: initialServicios, config: initialConfig }: Props) {
  const [servicios, setServicios] = useState(initialServicios)
  const [config, setConfig] = useState(initialConfig)
  const [editandoConfig, setEditandoConfig] = useState(false)
  const [configForm, setConfigForm] = useState({
    nombreLocal: initialConfig?.nombreLocal ?? '',
    horarioApertura: initialConfig?.horarioApertura ?? '09:00',
    horarioCierre: initialConfig?.horarioCierre ?? '20:00',
    recesoDesde: initialConfig?.recesoDesde ?? '',
    recesoHasta: initialConfig?.recesoHasta ?? '',
  })

  // Cuál servicio está en modo edición (lápiz)
  const [editandoId, setEditandoId] = useState<string | null>(null)
  // Drafts de cambios por servicio
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  // Color picker abierto para qué servicio
  const [colorPickerId, setColorPickerId] = useState<string | null>(null)

  const [nuevoServicio, setNuevoServicio] = useState(false)
  const [nuevoForm, setNuevoForm] = useState(FORM_VACIO)
  const [guardando, setGuardando] = useState(false)
  const [guardandoConfig, setGuardandoConfig] = useState(false)
  const [guardandoNuevo, setGuardandoNuevo] = useState(false)
  const [mensaje, setMensaje] = useState('')

  const mostrarMensaje = (txt: string) => {
    setMensaje(txt)
    setTimeout(() => setMensaje(''), 2500)
  }

  // ─── Editar servicio (lápiz) ──────────────────────────────────────

  const abrirEdicion = (s: Servicio) => {
    setEditandoId(s.id)
    setDrafts(prev => ({ ...prev, [s.id]: draftDesdeServicio(s) }))
    setColorPickerId(null)
  }

  const cancelarEdicion = (id: string) => {
    setEditandoId(null)
    setDrafts(prev => { const n = { ...prev }; delete n[id]; return n })
    setColorPickerId(null)
  }

  const patchDraft = (id: string, patch: Partial<Draft>) => {
    setDrafts(prev => {
      const base = prev[id] ?? draftDesdeServicio(servicios.find(s => s.id === id)!)
      return { ...prev, [id]: { ...base, ...patch } }
    })
  }

  // ─── Hay algún servicio con cambios sin guardar ───────────────────

  const anyDirty = servicios.some(s => isDirty(s, drafts[s.id]))

  // ─── Guardar todos los servicios con cambios ──────────────────────

  const guardarTodos = async () => {
    const sucios = servicios.filter(s => isDirty(s, drafts[s.id]))
    for (const s of sucios) {
      const d = drafts[s.id]!
      if (!d.nombre.trim() || !d.duracion) {
        alert(`Nombre y duración son obligatorios (${s.nombre})`)
        return
      }
    }

    setGuardando(true)
    try {
      for (const s of sucios) {
        const d = drafts[s.id]!
        const res = await fetch(`/api/servicios/${s.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            nombre: d.nombre.trim(),
            duracion: parseInt(d.duracion),
            costo: d.costo ? parseFloat(d.costo) : null,
            empleoCargo: d.empleoCargo || null,
            color: d.color,
          }),
        })
        if (res.ok) {
          const data = await res.json()
          setServicios(prev => prev.map(sv => sv.id === s.id ? data : sv))
          setDrafts(prev => { const n = { ...prev }; delete n[s.id]; return n })
        } else {
          const err = await res.json()
          alert('Error al guardar ' + s.nombre + ': ' + (err.error ?? JSON.stringify(err)))
        }
      }
      setEditandoId(null)
      setColorPickerId(null)
      mostrarMensaje('Cambios guardados')
    } finally {
      setGuardando(false)
    }
  }

  // ─── Config ──────────────────────────────────────────────────────

  const guardarConfig = async () => {
    setGuardandoConfig(true)
    try {
      const res = await fetch('/api/configuracion', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...configForm,
          recesoDesde: configForm.recesoDesde || null,
          recesoHasta: configForm.recesoHasta || null,
        }),
      })
      if (res.ok) {
        setConfig(await res.json())
        setEditandoConfig(false)
        mostrarMensaje('Configuración guardada')
      }
    } finally {
      setGuardandoConfig(false)
    }
  }

  // ─── Nuevo servicio ──────────────────────────────────────────────

  const crearServicio = async () => {
    if (!nuevoForm.nombre.trim() || !nuevoForm.duracion) return
    setGuardandoNuevo(true)
    try {
      const res = await fetch('/api/servicios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: nuevoForm.nombre.trim(),
          duracion: parseInt(nuevoForm.duracion),
          costo: nuevoForm.costo ? parseFloat(nuevoForm.costo) : null,
          empleoCargo: nuevoForm.empleoCargo || null,
          color: nuevoForm.color,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        setServicios(prev => [...prev, data].sort((a, b) => a.nombre.localeCompare(b.nombre)))
        setNuevoForm(FORM_VACIO)
        setNuevoServicio(false)
        mostrarMensaje('Servicio creado')
      }
    } finally {
      setGuardandoNuevo(false)
    }
  }

  // ─── Eliminar ────────────────────────────────────────────────────

  const eliminarServicio = async (id: string) => {
    if (!confirm('¿Eliminar este servicio?')) return
    const res = await fetch(`/api/servicios/${id}`, { method: 'DELETE' })
    if (res.ok) {
      setServicios(prev => prev.filter(s => s.id !== id))
      setDrafts(prev => { const n = { ...prev }; delete n[id]; return n })
      if (editandoId === id) setEditandoId(null)
    }
  }

  // ─── Render ──────────────────────────────────────────────────────

  return (
    <div className="space-y-8 max-w-2xl">
      {mensaje && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-2 rounded-lg text-sm font-medium">
          ✓ {mensaje}
        </div>
      )}

      {/* ── Horario ─────────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Horario de atención
            {!editandoConfig && (
              <Button size="sm" variant="outline" onClick={() => setEditandoConfig(true)}>
                Editar
              </Button>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {editandoConfig ? (
            <>
              <div>
                <Label>Nombre del local</Label>
                <Input value={configForm.nombreLocal} onChange={e => setConfigForm(p => ({ ...p, nombreLocal: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Apertura</Label>
                  <Input type="time" value={configForm.horarioApertura} onChange={e => setConfigForm(p => ({ ...p, horarioApertura: e.target.value }))} />
                </div>
                <div>
                  <Label>Cierre</Label>
                  <Input type="time" value={configForm.horarioCierre} onChange={e => setConfigForm(p => ({ ...p, horarioCierre: e.target.value }))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Receso desde (opcional)</Label>
                  <Input type="time" value={configForm.recesoDesde} onChange={e => setConfigForm(p => ({ ...p, recesoDesde: e.target.value }))} />
                </div>
                <div>
                  <Label>Receso hasta (opcional)</Label>
                  <Input type="time" value={configForm.recesoHasta} onChange={e => setConfigForm(p => ({ ...p, recesoHasta: e.target.value }))} />
                </div>
              </div>
              <div className="flex gap-2">
                <Button onClick={guardarConfig} disabled={guardandoConfig} className="bg-purple-600 hover:bg-purple-700">
                  <Check className="h-4 w-4 mr-1" />Guardar
                </Button>
                <Button variant="ghost" onClick={() => setEditandoConfig(false)}>
                  <X className="h-4 w-4 mr-1" />Cancelar
                </Button>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="col-span-2"><span className="text-gray-500">Local:</span> <strong>{config?.nombreLocal}</strong></div>
              <div><span className="text-gray-500">Apertura:</span> <strong>{config?.horarioApertura}</strong></div>
              <div><span className="text-gray-500">Cierre:</span> <strong>{config?.horarioCierre}</strong></div>
              {config?.recesoDesde && (
                <div className="col-span-2"><span className="text-gray-500">Receso:</span> <strong>{config.recesoDesde} – {config.recesoHasta}</strong></div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Servicios ────────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Servicios
            <Button size="sm" variant="outline" onClick={() => { setNuevoServicio(true); setNuevoForm(FORM_VACIO) }}>
              <Plus className="h-4 w-4 mr-1" />Agregar
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">

          {/* ── Formulario nuevo servicio ── */}
          {nuevoServicio && (
            <div className="border rounded-xl p-4 space-y-3 bg-gray-50 mb-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <Label>Nombre</Label>
                  <Input autoFocus value={nuevoForm.nombre} onChange={e => setNuevoForm(p => ({ ...p, nombre: e.target.value }))} placeholder="Ej: Corte" />
                </div>
                <div>
                  <Label>Duración (min)</Label>
                  <Input type="number" value={nuevoForm.duracion} onChange={e => setNuevoForm(p => ({ ...p, duracion: e.target.value }))} placeholder="30" />
                </div>
                <div>
                  <Label>Costo (opcional)</Label>
                  <Input type="number" value={nuevoForm.costo} onChange={e => setNuevoForm(p => ({ ...p, costo: e.target.value }))} placeholder="3500" />
                </div>
                <div className="col-span-2">
                  <Label>Empleo/Cargo (opcional)</Label>
                  <Input value={nuevoForm.empleoCargo} onChange={e => setNuevoForm(p => ({ ...p, empleoCargo: e.target.value }))} />
                </div>
              </div>
              <div>
                <Label>Color</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {PALETA.map(c => (
                    <button key={c} type="button" onClick={() => setNuevoForm(p => ({ ...p, color: c }))}
                      className={`w-7 h-7 rounded-full transition-transform hover:scale-110 ${nuevoForm.color === c ? 'ring-2 ring-offset-1 ring-gray-800 scale-110' : ''}`}
                      style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                <Button onClick={crearServicio} disabled={guardandoNuevo} className="bg-purple-600 hover:bg-purple-700">
                  <Check className="h-4 w-4 mr-1" />{guardandoNuevo ? 'Guardando...' : 'Guardar'}
                </Button>
                <Button variant="ghost" onClick={() => setNuevoServicio(false)}>
                  <X className="h-4 w-4 mr-1" />Cancelar
                </Button>
              </div>
            </div>
          )}

          {/* ── Lista de servicios ── */}
          {servicios.map((s, i) => {
            const enEdicion = editandoId === s.id
            const d = drafts[s.id] ?? draftDesdeServicio(s)

            return (
              <div key={s.id}>
                {i > 0 && <Separator />}

                {enEdicion ? (
                  /* ── Modo edición ── */
                  <div className="py-3 space-y-3">
                    <div className="flex items-center gap-2">
                      {/* Círculo de color */}
                      <button
                        type="button"
                        title="Cambiar color"
                        onClick={() => setColorPickerId(colorPickerId === s.id ? null : s.id)}
                        className="w-6 h-6 rounded-full shrink-0 transition-transform hover:scale-125 ring-1 ring-black/10 shadow-sm"
                        style={{ backgroundColor: d.color }}
                      />
                      {/* Nombre */}
                      <input
                        autoFocus
                        value={d.nombre}
                        onChange={e => patchDraft(s.id, { nombre: e.target.value })}
                        className="flex-1 min-w-0 text-sm font-medium border rounded-md px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-purple-400"
                      />
                      {/* Duración */}
                      <input
                        type="number"
                        value={d.duracion}
                        onChange={e => patchDraft(s.id, { duracion: e.target.value })}
                        className="w-16 text-sm border rounded-md px-2 py-1.5 text-center focus:outline-none focus:ring-1 focus:ring-purple-400"
                        title="Duración en minutos"
                      />
                      <span className="text-xs text-gray-400 shrink-0">min</span>
                      {/* Precio */}
                      <span className="text-sm text-gray-400 shrink-0">$</span>
                      <input
                        type="number"
                        value={d.costo}
                        onChange={e => patchDraft(s.id, { costo: e.target.value })}
                        placeholder="—"
                        className="w-24 text-sm border rounded-md px-2 py-1.5 text-right focus:outline-none focus:ring-1 focus:ring-purple-400"
                        title="Precio"
                      />
                      {/* Cancelar edición */}
                      <button
                        type="button"
                        onClick={() => cancelarEdicion(s.id)}
                        className="text-gray-400 hover:text-gray-600 shrink-0 p-1"
                        title="Cancelar edición"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Cargo */}
                    <div className="flex items-center gap-2 pl-8">
                      <input
                        value={d.empleoCargo}
                        onChange={e => patchDraft(s.id, { empleoCargo: e.target.value })}
                        placeholder="Empleo / cargo (opcional)"
                        className="flex-1 text-xs text-gray-500 border rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-purple-400 placeholder:text-gray-300"
                      />
                    </div>

                    {/* Selector de color */}
                    {colorPickerId === s.id && (
                      <div className="pl-8">
                        <SelectorColor
                          value={d.color}
                          onChange={c => { patchDraft(s.id, { color: c }); setColorPickerId(null) }}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  /* ── Modo visualización ── */
                  <div className="py-3 flex items-center gap-3">
                    {/* Círculo de color */}
                    <span
                      className="w-4 h-4 rounded-full shrink-0 ring-1 ring-black/10"
                      style={{ backgroundColor: s.color ?? '#8b5cf6' }}
                    />
                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{s.nombre}</p>
                      <p className="text-xs text-gray-400">
                        {s.duracion} min
                        {s.costo != null ? ` · $${s.costo}` : ''}
                        {s.empleoCargo ? ` · ${s.empleoCargo}` : ''}
                      </p>
                    </div>
                    {/* Acciones */}
                    <button
                      type="button"
                      onClick={() => abrirEdicion(s)}
                      className="text-gray-400 hover:text-purple-600 transition-colors p-1"
                      title="Editar"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => eliminarServicio(s.id)}
                      className="text-gray-400 hover:text-red-500 transition-colors p-1"
                      title="Eliminar"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            )
          })}

          {/* ── Botón Guardar Cambios al final de toda la lista ── */}
          {anyDirty && (
            <div className="pt-4 border-t mt-2">
              <Button
                className="w-full bg-purple-600 hover:bg-purple-700"
                disabled={guardando}
                onClick={guardarTodos}
              >
                <Save className="h-4 w-4 mr-2" />
                {guardando ? 'Guardando...' : 'Guardar cambios'}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
