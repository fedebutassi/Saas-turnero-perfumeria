'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Search, Phone, Calendar, Pencil, Trash2, Plus, Check, X } from 'lucide-react'

interface ClienteConCount {
  id: string
  nombre: string
  telefono: string
  creadoEn: string
  _count: { reservas: number }
}

export default function ClientesView({ clientes: inicial }: { clientes: ClienteConCount[] }) {
  const [clientes, setClientes] = useState(inicial)
  const [query, setQuery] = useState('')
  const [creando, setCreando] = useState(false)
  const [nuevoNombre, setNuevoNombre] = useState('')
  const [nuevoTelefono, setNuevoTelefono] = useState('')
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [editNombre, setEditNombre] = useState('')
  const [editTelefono, setEditTelefono] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  const filtrados = clientes.filter(
    (c) =>
      c.nombre.toLowerCase().includes(query.toLowerCase()) ||
      c.telefono.includes(query)
  )

  // ─── Crear ───────────────────────────────────────────────────────

  const crear = async () => {
    if (!nuevoNombre.trim() || !nuevoTelefono.trim()) {
      setError('Nombre y teléfono son obligatorios')
      return
    }
    setError('')
    setGuardando(true)
    try {
      const res = await fetch('/api/clientes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: nuevoNombre.trim(), telefono: nuevoTelefono.trim() }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error?.fieldErrors?.telefono?.[0] ?? data.error ?? 'Error al crear')
        return
      }
      setClientes(prev =>
        [...prev, { ...data, _count: { reservas: 0 } }].sort((a, b) =>
          a.nombre.localeCompare(b.nombre)
        )
      )
      setNuevoNombre('')
      setNuevoTelefono('')
      setCreando(false)
    } finally {
      setGuardando(false)
    }
  }

  // ─── Editar ──────────────────────────────────────────────────────

  const iniciarEdicion = (c: ClienteConCount) => {
    setEditandoId(c.id)
    setEditNombre(c.nombre)
    setEditTelefono(c.telefono)
    setError('')
  }

  const guardarEdicion = async (id: string) => {
    if (!editNombre.trim() || !editTelefono.trim()) {
      setError('Nombre y teléfono son obligatorios')
      return
    }
    setError('')
    setGuardando(true)
    try {
      const res = await fetch(`/api/clientes/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: editNombre.trim(), telefono: editTelefono.trim() }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Error al guardar')
        return
      }
      setClientes(prev =>
        prev.map(c => c.id === id ? { ...c, nombre: data.nombre, telefono: data.telefono } : c)
          .sort((a, b) => a.nombre.localeCompare(b.nombre))
      )
      setEditandoId(null)
    } finally {
      setGuardando(false)
    }
  }

  // ─── Eliminar ────────────────────────────────────────────────────

  const eliminar = async (id: string, nombre: string) => {
    if (!confirm(`¿Eliminar a "${nombre}"? Esta acción no se puede deshacer.`)) return
    const res = await fetch(`/api/clientes/${id}`, { method: 'DELETE' })
    const data = await res.json()
    if (!res.ok) {
      alert(data.error ?? 'Error al eliminar')
      return
    }
    setClientes(prev => prev.filter(c => c.id !== id))
  }

  return (
    <div className="space-y-4">
      {/* Barra superior */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            className="pl-9"
            placeholder="Buscar por nombre o teléfono..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Button
          className="bg-purple-600 hover:bg-purple-700 shrink-0"
          onClick={() => { setCreando(true); setError('') }}
        >
          <Plus className="h-4 w-4 mr-2" />
          Nuevo cliente
        </Button>
      </div>

      {/* Error global */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Formulario de alta */}
      {creando && (
        <div className="bg-purple-50 border border-purple-200 rounded-xl p-4 flex gap-3 items-end flex-wrap">
          <div className="flex-1 min-w-[160px]">
            <label className="text-xs font-medium text-gray-600 mb-1 block">Nombre</label>
            <Input
              placeholder="Nombre completo"
              value={nuevoNombre}
              onChange={(e) => setNuevoNombre(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && crear()}
              autoFocus
            />
          </div>
          <div className="flex-1 min-w-[160px]">
            <label className="text-xs font-medium text-gray-600 mb-1 block">Teléfono</label>
            <Input
              placeholder="Ej: 3571327923"
              value={nuevoTelefono}
              onChange={(e) => setNuevoTelefono(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && crear()}
            />
          </div>
          <div className="flex gap-2">
            <Button onClick={crear} disabled={guardando} className="bg-purple-600 hover:bg-purple-700">
              <Check className="h-4 w-4 mr-1" />
              Guardar
            </Button>
            <Button variant="ghost" onClick={() => { setCreando(false); setError('') }}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <p className="text-sm text-gray-500">
        {filtrados.length} cliente{filtrados.length !== 1 ? 's' : ''}
      </p>

      {/* Lista */}
      <div className="space-y-2">
        {filtrados.map((cliente) =>
          editandoId === cliente.id ? (
            /* Fila en modo edición */
            <div
              key={cliente.id}
              className="bg-white border border-purple-300 rounded-xl p-4 flex gap-3 items-end flex-wrap shadow-sm"
            >
              <div className="flex-1 min-w-[160px]">
                <label className="text-xs font-medium text-gray-600 mb-1 block">Nombre</label>
                <Input
                  value={editNombre}
                  onChange={(e) => setEditNombre(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && guardarEdicion(cliente.id)}
                  autoFocus
                />
              </div>
              <div className="flex-1 min-w-[160px]">
                <label className="text-xs font-medium text-gray-600 mb-1 block">Teléfono</label>
                <Input
                  value={editTelefono}
                  onChange={(e) => setEditTelefono(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && guardarEdicion(cliente.id)}
                />
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => guardarEdicion(cliente.id)}
                  disabled={guardando}
                  className="bg-purple-600 hover:bg-purple-700"
                >
                  <Check className="h-4 w-4 mr-1" />
                  Guardar
                </Button>
                <Button variant="ghost" onClick={() => setEditandoId(null)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ) : (
            /* Fila normal */
            <div
              key={cliente.id}
              className="bg-white border rounded-xl px-4 py-3 flex items-center justify-between gap-4 shadow-sm hover:border-gray-300 transition-colors"
            >
              <div className="min-w-0">
                <div className="font-semibold text-gray-900 truncate">{cliente.nombre}</div>
                <div className="flex items-center gap-4 text-sm text-gray-500 mt-0.5">
                  <span className="flex items-center gap-1">
                    <Phone className="h-3 w-3" />
                    {cliente.telefono}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {cliente._count.reservas} reserva{cliente._count.reservas !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                <Link href={`/clientes/${cliente.id}`}>
                  <Button variant="outline" size="sm">Historial</Button>
                </Link>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => iniciarEdicion(cliente)}
                  title="Editar"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="text-red-500 border-red-200 hover:bg-red-50"
                  onClick={() => eliminar(cliente.id, cliente.nombre)}
                  title="Eliminar"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )
        )}
      </div>

      {filtrados.length === 0 && !creando && (
        <div className="text-center py-12 text-gray-400">
          <p>{query ? 'No se encontraron clientes' : 'No hay clientes aún'}</p>
        </div>
      )}
    </div>
  )
}
