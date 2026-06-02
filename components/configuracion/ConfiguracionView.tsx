'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Pencil, Trash2, Plus, Check, X, Save } from 'lucide-react'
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

function SelectorColor({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div>
      <Label>Color</Label>
      <div className="flex flex-wrap gap-2 mt-2">
        {PALETA.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => onChange(c)}
            title={c}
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

const FORM_VACIO = { nombre: '', duracion: '', costo: '', empleoCargo: '', color: '#8b5cf6' }

// Draft para edición rápida (color + precio) por servicio
interface Draft { color: string; costo: string }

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
  const [nuevoServicio, setNuevoServicio] = useState(false)
  const [servicioForm, setServicioForm] = useState(FORM_VACIO)
  const [editandoServicio, setEditandoServicio] = useState<string | null>(null)
  const [editServicioForm, setEditServicioForm] = useState(FORM_VACIO)
  const [colorPickerId, setColorPickerId] = useState<string | null>(null)
  // Drafts de edición rápida: { [id]: { color, costo } }
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const [guardandoId, setGuardandoId] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState('')

  // ─── Helpers de draft ────────────────────────────────────────────

  const getDraft = (s: Servicio): Draft =>
    drafts[s.id] ?? { color: s.color ?? '#8b5cf6', costo: s.costo != null ? String(s.costo) : '' }

  const setDraft = (id: string, patch: Partial<Draft>) =>
    setDrafts((prev) => ({ ...prev, [id]: { ...getDraftById(id), ...patch } }))

  const getDraftById = (id: string) => {
    const s = servicios.find((sv) => sv.id === id)!
    return drafts[id] ?? { color: s.color ?? '#8b5cf6', costo: s.costo != null ? String(s.costo) : '' }
  }

  const tieneCambios = (s: Servicio): boolean => {
    if (!drafts[s.id]) return false
    const d = drafts[s.id]
    const colorOrig = s.color ?? '#8b5cf6'
    const costoOrig = s.costo != null ? String(s.costo) : ''
    return d.color !== colorOrig || d.costo !== costoOrig
  }

  const descartarDraft = (id: string) => {
    setDrafts((prev) => { const n = { ...prev }; delete n[id]; return n })
    setColorPickerId(null)
  }

  // ─── Config ──────────────────────────────────────────────────────

  const guardarConfig = async () => {
    setGuardando(true)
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
        setMensaje('Configuración guardada')
        setTimeout(() => setMensaje(''), 3000)
      }
    } finally {
      setGuardando(false)
    }
  }

  // ─── Servicios: CRUD completo ────────────────────────────────────

  const crearServicio = async () => {
    if (!servicioForm.nombre || !servicioForm.duracion) return
    setGuardando(true)
    try {
      const res = await fetch('/api/servicios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: servicioForm.nombre,
          duracion: parseInt(servicioForm.duracion),
          costo: servicioForm.costo ? parseFloat(servicioForm.costo) : null,
          empleoCargo: servicioForm.empleoCargo || null,
          color: servicioForm.color,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        setServicios((prev) => [...prev, data].sort((a, b) => a.nombre.localeCompare(b.nombre)))
        setServicioForm(FORM_VACIO)
        setNuevoServicio(false)
      }
    } finally {
      setGuardando(false)
    }
  }

  const actualizarServicio = async (id: string) => {
    setGuardando(true)
    try {
      const res = await fetch(`/api/servicios/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: editServicioForm.nombre,
          duracion: parseInt(editServicioForm.duracion),
          costo: editServicioForm.costo ? parseFloat(editServicioForm.costo) : null,
          empleoCargo: editServicioForm.empleoCargo || null,
          color: editServicioForm.color,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        setServicios((prev) => prev.map((s) => (s.id === id ? data : s)))
        descartarDraft(id)
        setEditandoServicio(null)
      }
    } finally {
      setGuardando(false)
    }
  }

  // Guardar solo color + precio desde la edición rápida
  const guardarCambiosRapidos = async (s: Servicio) => {
    const d = drafts[s.id]
    if (!d) return
    setGuardandoId(s.id)
    try {
      const res = await fetch(`/api/servicios/${s.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          color: d.color,
          costo: d.costo ? parseFloat(d.costo) : null,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        setServicios((prev) => prev.map((sv) => (sv.id === s.id ? data : sv)))
        descartarDraft(s.id)
        setMensaje('Cambios guardados')
        setTimeout(() => setMensaje(''), 2500)
      }
    } finally {
      setGuardandoId(null)
    }
  }

  const eliminarServicio = async (id: string) => {
    if (!confirm('¿Eliminar este servicio?')) return
    const res = await fetch(`/api/servicios/${id}`, { method: 'DELETE' })
    if (res.ok) {
      setServicios((prev) => prev.filter((s) => s.id !== id))
      descartarDraft(id)
    }
  }

  const iniciarEditServicio = (s: Servicio) => {
    setEditandoServicio(s.id)
    setColorPickerId(null)
    setEditServicioForm({
      nombre: s.nombre,
      duracion: String(s.duracion),
      costo: s.costo ? String(s.costo) : '',
      empleoCargo: s.empleoCargo ?? '',
      color: s.color ?? '#8b5cf6',
    })
  }

  return (
    <div className="space-y-8 max-w-2xl">
      {mensaje && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-2 rounded-lg text-sm font-medium">
          ✓ {mensaje}
        </div>
      )}

      {/* ─── Horario ─────────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Horario de atención
            {!editandoConfig && (
              <Button size="sm" variant="outline" onClick={() => setEditandoConfig(true)}>
                <Pencil className="h-4 w-4 mr-1" />Editar
              </Button>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {editandoConfig ? (
            <>
              <div>
                <Label>Nombre del local</Label>
                <Input value={configForm.nombreLocal} onChange={(e) => setConfigForm((p) => ({ ...p, nombreLocal: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Apertura</Label>
                  <Input type="time" value={configForm.horarioApertura} onChange={(e) => setConfigForm((p) => ({ ...p, horarioApertura: e.target.value }))} />
                </div>
                <div>
                  <Label>Cierre</Label>
                  <Input type="time" value={configForm.horarioCierre} onChange={(e) => setConfigForm((p) => ({ ...p, horarioCierre: e.target.value }))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Receso desde (opcional)</Label>
                  <Input type="time" value={configForm.recesoDesde} onChange={(e) => setConfigForm((p) => ({ ...p, recesoDesde: e.target.value }))} />
                </div>
                <div>
                  <Label>Receso hasta (opcional)</Label>
                  <Input type="time" value={configForm.recesoHasta} onChange={(e) => setConfigForm((p) => ({ ...p, recesoHasta: e.target.value }))} />
                </div>
              </div>
              <div className="flex gap-2">
                <Button onClick={guardarConfig} disabled={guardando} className="bg-purple-600 hover:bg-purple-700">
                  <Check className="h-4 w-4 mr-1" />Guardar
                </Button>
                <Button variant="ghost" onClick={() => setEditandoConfig(false)}>
                  <X className="h-4 w-4 mr-1" />Cancelar
                </Button>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="col-span-2">
                <span className="text-gray-500">Local:</span> <strong>{config?.nombreLocal}</strong>
              </div>
              <div><span className="text-gray-500">Apertura:</span> <strong>{config?.horarioApertura}</strong></div>
              <div><span className="text-gray-500">Cierre:</span> <strong>{config?.horarioCierre}</strong></div>
              {config?.recesoDesde && (
                <div className="col-span-2">
                  <span className="text-gray-500">Receso:</span> <strong>{config.recesoDesde} – {config.recesoHasta}</strong>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ─── Servicios ───────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Servicios
            <Button
              size="sm"
              variant="outline"
              onClick={() => { setNuevoServicio(true); setServicioForm(FORM_VACIO); setColorPickerId(null) }}
            >
              <Plus className="h-4 w-4 mr-1" />Agregar
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">

          {/* Formulario alta */}
          {nuevoServicio && (
            <div className="border rounded-xl p-4 space-y-4 bg-gray-50 mb-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Nombre</Label>
                  <Input autoFocus value={servicioForm.nombre} onChange={(e) => setServicioForm((p) => ({ ...p, nombre: e.target.value }))} placeholder="Ej: Corte" />
                </div>
                <div>
                  <Label>Duración (min)</Label>
                  <Input type="number" value={servicioForm.duracion} onChange={(e) => setServicioForm((p) => ({ ...p, duracion: e.target.value }))} placeholder="30" />
                </div>
                <div>
                  <Label>Costo (opcional)</Label>
                  <Input type="number" value={servicioForm.costo} onChange={(e) => setServicioForm((p) => ({ ...p, costo: e.target.value }))} placeholder="3500" />
                </div>
                <div>
                  <Label>Empleo/Cargo (opcional)</Label>
                  <Input value={servicioForm.empleoCargo} onChange={(e) => setServicioForm((p) => ({ ...p, empleoCargo: e.target.value }))} />
                </div>
              </div>
              <SelectorColor value={servicioForm.color} onChange={(c) => setServicioForm((p) => ({ ...p, color: c }))} />
              <div className="flex gap-2">
                <Button onClick={crearServicio} disabled={guardando} size="sm" className="bg-purple-600 hover:bg-purple-700">
                  <Check className="h-4 w-4 mr-1" />Guardar
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setNuevoServicio(false)}>
                  <X className="h-4 w-4 mr-1" />Cancelar
                </Button>
              </div>
            </div>
          )}

          {/* Lista de servicios */}
          {servicios.map((s, i) => {
            const draft = getDraft(s)
            const hayNuevo = tieneCambios(s)

            return (
              <div key={s.id}>
                {i > 0 && <Separator />}

                {editandoServicio === s.id ? (
                  /* ── Edición completa (nombre, duración, etc.) ── */
                  <div className="py-3 space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>Nombre</Label>
                        <Input value={editServicioForm.nombre} onChange={(e) => setEditServicioForm((p) => ({ ...p, nombre: e.target.value }))} />
                      </div>
                      <div>
                        <Label>Duración (min)</Label>
                        <Input type="number" value={editServicioForm.duracion} onChange={(e) => setEditServicioForm((p) => ({ ...p, duracion: e.target.value }))} />
                      </div>
                      <div>
                        <Label>Costo</Label>
                        <Input type="number" value={editServicioForm.costo} onChange={(e) => setEditServicioForm((p) => ({ ...p, costo: e.target.value }))} />
                      </div>
                      <div>
                        <Label>Empleo/Cargo</Label>
                        <Input value={editServicioForm.empleoCargo} onChange={(e) => setEditServicioForm((p) => ({ ...p, empleoCargo: e.target.value }))} />
                      </div>
                    </div>
                    <SelectorColor value={editServicioForm.color} onChange={(c) => setEditServicioForm((p) => ({ ...p, color: c }))} />
                    <div className="flex gap-2">
                      <Button onClick={() => actualizarServicio(s.id)} disabled={guardando} size="sm" className="bg-purple-600 hover:bg-purple-700">
                        <Check className="h-4 w-4 mr-1" />Guardar
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setEditandoServicio(null)}>
                        <X className="h-4 w-4 mr-1" />Cancelar
                      </Button>
                    </div>
                  </div>
                ) : (
                  /* ── Vista / edición rápida ── */
                  <div className="py-2.5">
                    <div className="flex items-center gap-3">

                      {/* Círculo de color — muestra el draft si hay cambios pendientes */}
                      <button
                        type="button"
                        title="Cambiar color"
                        onClick={() => setColorPickerId(colorPickerId === s.id ? null : s.id)}
                        className="w-5 h-5 rounded-full shrink-0 transition-transform hover:scale-125 ring-1 ring-black/10 shadow-sm"
                        style={{ backgroundColor: draft.color }}
                      />

                      {/* Nombre y duración */}
                      <div className="flex-1 min-w-0">
                        <span className="font-medium">{s.nombre}</span>
                        <span className="text-sm text-gray-500 ml-2">{s.duracion} min</span>
                        {s.empleoCargo && (
                          <span className="text-xs text-gray-400 ml-2">({s.empleoCargo})</span>
                        )}
                      </div>

                      {/* Precio editable inline */}
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-sm text-gray-500">$</span>
                        <input
                          type="number"
                          value={draft.costo}
                          onChange={(e) => setDraft(s.id, { costo: e.target.value })}
                          placeholder="—"
                          className="w-24 text-sm border rounded-md px-2 py-1 text-right focus:outline-none focus:ring-1 focus:ring-purple-400"
                        />
                      </div>

                      {/* Botones fijos */}
                      <div className="flex gap-1 shrink-0">
                        <Button size="icon" variant="ghost" onClick={() => iniciarEditServicio(s)} title="Editar todo">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" className="text-red-500" onClick={() => eliminarServicio(s.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Paleta de colores */}
                    {colorPickerId === s.id && (
                      <div className="mt-3 p-3 bg-gray-50 border rounded-xl">
                        <p className="text-xs text-gray-500 font-medium mb-2">Elegir color</p>
                        <div className="flex flex-wrap gap-2">
                          {PALETA.map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => { setDraft(s.id, { color: c }); setColorPickerId(null) }}
                              className={`w-7 h-7 rounded-full transition-transform hover:scale-110 ${
                                draft.color === c ? 'ring-2 ring-offset-1 ring-gray-800 scale-110' : ''
                              }`}
                              style={{ backgroundColor: c }}
                            />
                          ))}
                        </div>
                        <button onClick={() => setColorPickerId(null)} className="mt-2 text-xs text-gray-400 hover:text-gray-600">
                          Cerrar
                        </button>
                      </div>
                    )}

                    {/* Botón Guardar cambios — aparece solo cuando hay modificaciones */}
                    {hayNuevo && (
                      <div className="mt-2 flex items-center gap-2">
                        <div className="flex items-center gap-1.5 text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1">
                          <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          Cambios sin guardar
                        </div>
                        <Button
                          size="sm"
                          className="bg-purple-600 hover:bg-purple-700 h-7 text-xs"
                          disabled={guardandoId === s.id}
                          onClick={() => guardarCambiosRapidos(s)}
                        >
                          <Save className="h-3 w-3 mr-1" />
                          {guardandoId === s.id ? 'Guardando...' : 'Guardar cambios'}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 text-xs text-gray-500"
                          onClick={() => descartarDraft(s.id)}
                        >
                          Descartar
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </CardContent>
      </Card>
    </div>
  )
}
