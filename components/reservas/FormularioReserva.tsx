'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { generarLinkWhatsApp, generarMensajeTurno } from '@/lib/whatsapp'
import { generarSlots, formatearFecha } from '@/lib/slots'
import { MessageCircle, ArrowLeft } from 'lucide-react'
import type { Servicio, Configuracion, Cliente, Reserva } from '@/types'

interface Props {
  fechaInicial: string
  servicios: Servicio[]
  config: Configuracion | null
  reservaId?: string
  valoresIniciales?: {
    clienteId: string
    clienteNombre: string
    clienteTelefono: string
    servicioId: string
    horaInicio: string
    empleado?: string
    notas?: string
  }
}

export default function FormularioReserva({ fechaInicial, servicios, config, reservaId, valoresIniciales }: Props) {
  const router = useRouter()
  const [fecha, setFecha] = useState(fechaInicial)
  const [servicioId, setServicioId] = useState(valoresIniciales?.servicioId ?? '')
  const [horaInicio, setHoraInicio] = useState(valoresIniciales?.horaInicio ?? '')
  const [empleado, setEmpleado] = useState(valoresIniciales?.empleado ?? '')
  const [notas, setNotas] = useState(valoresIniciales?.notas ?? '')
  const [busqueda, setBusqueda] = useState(valoresIniciales?.clienteNombre ?? '')
  const [clienteSeleccionado, setClienteSeleccionado] = useState<Cliente | null>(null)
  const [clientesEncontrados, setClientesEncontrados] = useState<Cliente[]>([])
  const [nuevoTelefono, setNuevoTelefono] = useState(valoresIniciales?.clienteTelefono ?? '')
  const [slots, setSlots] = useState<{ hora: string; disponible: boolean }[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [reservaCreada, setReservaCreada] = useState<Reserva | null>(null)
  const [buscando, setBuscando] = useState(false)

  const servicioSeleccionado = servicios.find((s) => s.id === servicioId)

  // Buscar clientes
  useEffect(() => {
    if (busqueda.length < 2) {
      setClientesEncontrados([])
      return
    }
    const timer = setTimeout(async () => {
      setBuscando(true)
      try {
        const res = await fetch(`/api/clientes?q=${encodeURIComponent(busqueda)}`)
        const data = await res.json()
        setClientesEncontrados(data)
      } finally {
        setBuscando(false)
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [busqueda])

  // Calcular slots disponibles
  useEffect(() => {
    if (!servicioSeleccionado || !fecha || !config) return

    const cargarSlots = async () => {
      const res = await fetch(`/api/reservas?fecha=${fecha}`)
      const reservas = await res.json()
      const slotsCalculados = generarSlots({
        apertura: config.horarioApertura,
        cierre: config.horarioCierre,
        recesoDesde: config.recesoDesde,
        recesoHasta: config.recesoHasta,
        duracion: servicioSeleccionado.duracion,
        reservas: (reservas as Reserva[]).filter((r) => reservaId ? r.id !== reservaId : true),
      })
      setSlots(slotsCalculados)
    }
    cargarSlots()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fecha, servicioId, config, reservaId, servicioSeleccionado])

  const seleccionarCliente = (cliente: Cliente) => {
    setClienteSeleccionado(cliente)
    setBusqueda(cliente.nombre)
    setNuevoTelefono(cliente.telefono)
    setClientesEncontrados([])
  }

  const limpiarCliente = () => {
    setClienteSeleccionado(null)
    setBusqueda('')
    setNuevoTelefono('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      let clienteId = clienteSeleccionado?.id ?? valoresIniciales?.clienteId

      // Si no hay cliente seleccionado, crear uno nuevo
      if (!clienteId) {
        if (!busqueda || !nuevoTelefono) {
          setError('Ingresá nombre y teléfono del cliente')
          return
        }
        const res = await fetch('/api/clientes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nombre: busqueda, telefono: nuevoTelefono }),
        })
        if (!res.ok) {
          const data = await res.json()
          setError('Error creando cliente: ' + JSON.stringify(data.error))
          return
        }
        const nuevoCliente = await res.json()
        clienteId = nuevoCliente.id
      }

      const url = reservaId ? `/api/reservas/${reservaId}` : '/api/reservas'
      const method = reservaId ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clienteId, servicioId, fecha, horaInicio, empleado: empleado || null, notas: notas || null }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error ?? 'Error al guardar la reserva')
        return
      }

      setReservaCreada(data)
    } finally {
      setLoading(false)
    }
  }

  if (reservaCreada) {
    const whatsappUrl = generarLinkWhatsApp(
      reservaCreada.cliente.telefono,
      generarMensajeTurno({
        nombre: reservaCreada.cliente.nombre,
        fecha: formatearFecha(reservaCreada.fecha),
        hora: reservaCreada.horaInicio,
        servicio: reservaCreada.servicio.nombre,
        costo: reservaCreada.servicio.costo,
      })
    )

    return (
      <Card>
        <CardContent className="pt-6 text-center space-y-4">
          <div className="text-green-600 text-5xl">✅</div>
          <h2 className="text-xl font-bold">¡Reserva {reservaId ? 'actualizada' : 'creada'}!</h2>
          <div className="text-gray-600">
            <p><strong>{reservaCreada.cliente.nombre}</strong></p>
            <p>{reservaCreada.servicio.nombre} — {reservaCreada.horaInicio} a {reservaCreada.horaFin}</p>
            <p>{formatearFecha(reservaCreada.fecha)}</p>
          </div>
          <div className="flex gap-3 justify-center">
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
              <Button className="bg-green-600 hover:bg-green-700">
                <MessageCircle className="h-4 w-4 mr-2" />
                Notificar al cliente
              </Button>
            </a>
            <Button variant="outline" onClick={() => router.push(`/?fecha=${reservaCreada.fecha}`)}>
              Volver a la agenda
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Button type="button" variant="ghost" onClick={() => router.back()} className="mb-2">
        <ArrowLeft className="h-4 w-4 mr-2" />
        Volver
      </Button>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Fecha */}
      <Card>
        <CardContent className="pt-4 space-y-3">
          <Label>Fecha</Label>
          <Input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} required />
        </CardContent>
      </Card>

      {/* Servicio */}
      <Card>
        <CardContent className="pt-4 space-y-3">
          <Label>Servicio</Label>
          <div className="grid grid-cols-2 gap-2">
            {servicios.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => { setServicioId(s.id); setHoraInicio('') }}
                className={`p-3 rounded-lg border text-left transition-colors ${
                  servicioId === s.id
                    ? 'border-purple-500 bg-purple-50 text-purple-900'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="font-medium">{s.nombre}</div>
                <div className="text-sm text-gray-500">{s.duracion} min{s.costo ? ` · $${s.costo.toLocaleString('es-AR')}` : ''}</div>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Horario */}
      {servicioSeleccionado && (
        <Card>
          <CardContent className="pt-4 space-y-3">
            <Label>Horario disponible</Label>
            {slots.length === 0 ? (
              <p className="text-gray-500 text-sm">No hay slots disponibles para este día y servicio.</p>
            ) : (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {slots.filter(s => s.disponible).map((slot) => (
                  <button
                    key={slot.hora}
                    type="button"
                    onClick={() => setHoraInicio(slot.hora)}
                    className={`p-2 rounded border text-sm font-medium transition-colors ${
                      horaInicio === slot.hora
                        ? 'border-purple-500 bg-purple-600 text-white'
                        : 'border-gray-200 hover:border-purple-300 hover:bg-purple-50'
                    }`}
                  >
                    {slot.hora}
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Cliente */}
      <Card>
        <CardContent className="pt-4 space-y-3">
          <Label>Cliente</Label>
          <div className="relative">
            <Input
              placeholder="Buscar por nombre o teléfono..."
              value={busqueda}
              onChange={(e) => { setBusqueda(e.target.value); setClienteSeleccionado(null) }}
              disabled={!!clienteSeleccionado}
            />
            {clienteSeleccionado && (
              <button
                type="button"
                onClick={limpiarCliente}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            )}
            {clientesEncontrados.length > 0 && !clienteSeleccionado && (
              <div className="absolute z-10 w-full bg-white border rounded-lg shadow-lg mt-1">
                {clientesEncontrados.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => seleccionarCliente(c)}
                    className="w-full text-left px-4 py-2 hover:bg-gray-50 text-sm"
                  >
                    <span className="font-medium">{c.nombre}</span>
                    <span className="text-gray-400 ml-2">{c.telefono}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          {!clienteSeleccionado && busqueda.length >= 2 && clientesEncontrados.length === 0 && !buscando && (
            <div className="space-y-2">
              <p className="text-sm text-gray-500">Cliente nuevo — ingresá el teléfono:</p>
              <Input
                placeholder="Ej: 3571327923"
                value={nuevoTelefono}
                onChange={(e) => setNuevoTelefono(e.target.value)}
              />
            </div>
          )}
          {clienteSeleccionado && (
            <p className="text-sm text-green-600">✓ {clienteSeleccionado.nombre} ({clienteSeleccionado.telefono})</p>
          )}
        </CardContent>
      </Card>

      {/* Opcional */}
      <Card>
        <CardContent className="pt-4 space-y-3">
          <Label>Empleado (opcional)</Label>
          <Input placeholder="Nombre del empleado" value={empleado} onChange={(e) => setEmpleado(e.target.value)} />
          <Label>Notas internas (opcional)</Label>
          <Textarea placeholder="Observaciones..." value={notas} onChange={(e) => setNotas(e.target.value)} rows={2} />
        </CardContent>
      </Card>

      <Button
        type="submit"
        disabled={loading || !servicioId || !horaInicio || (!clienteSeleccionado && (!busqueda || !nuevoTelefono))}
        className="w-full bg-purple-600 hover:bg-purple-700 h-12 text-base"
      >
        {loading ? 'Guardando...' : reservaId ? 'Actualizar reserva' : 'Confirmar reserva'}
      </Button>
    </form>
  )
}
