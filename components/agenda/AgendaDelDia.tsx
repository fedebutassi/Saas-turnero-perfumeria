'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { ChevronLeft, ChevronRight, Plus, MessageCircle, CheckCircle, XCircle } from 'lucide-react'
import { formatearFecha } from '@/lib/slots'
import { generarLinkWhatsApp, generarMensajeTurno } from '@/lib/whatsapp'
import type { Reserva, Configuracion } from '@/types'

interface Props {
  fecha: string
  reservas: Reserva[]
  config?: Configuracion | null
}

const ESTADO_COLORS: Record<string, string> = {
  PENDIENTE: 'bg-blue-100 text-blue-800',
  COMPLETADA: 'bg-green-100 text-green-800',
  CANCELADA: 'bg-red-100 text-red-800',
}

const ESTADO_LABELS: Record<string, string> = {
  PENDIENTE: 'Pendiente',
  COMPLETADA: 'Completada',
  CANCELADA: 'Cancelada',
}

export default function AgendaDelDia({ fecha, reservas: initialReservas }: Props) {
  const router = useRouter()
  const [reservas, setReservas] = useState(initialReservas)
  const [loading, setLoading] = useState<string | null>(null)

  const fechaDate = new Date(fecha + 'T00:00:00')
  const hoy = new Date().toISOString().split('T')[0]

  const navegarFecha = (dias: number) => {
    const nueva = new Date(fechaDate)
    nueva.setDate(nueva.getDate() + dias)
    const nuevaStr = nueva.toISOString().split('T')[0]
    router.push(`/?fecha=${nuevaStr}`)
  }

  const cambiarEstado = async (id: string, estado: 'COMPLETADA' | 'CANCELADA') => {
    if (!confirm(`¿Confirmar cambio a ${ESTADO_LABELS[estado]}?`)) return
    setLoading(id)
    try {
      const res = await fetch(`/api/reservas/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado }),
      })
      if (res.ok) {
        const updated = await res.json()
        setReservas((prev) => prev.map((r) => (r.id === id ? updated : r)))
      }
    } finally {
      setLoading(null)
    }
  }

  const reservasPendientes = reservas.filter((r) => r.estado === 'PENDIENTE')
  const reservasCompletadas = reservas.filter((r) => r.estado === 'COMPLETADA')
  const reservasCanceladas = reservas.filter((r) => r.estado === 'CANCELADA')

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" onClick={() => navegarFecha(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold capitalize">{formatearFecha(fecha)}</h1>
            {fecha === hoy && <span className="text-sm text-purple-600 font-medium">Hoy</span>}
          </div>
          <Button variant="outline" size="icon" onClick={() => navegarFecha(1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          {fecha !== hoy && (
            <Button variant="ghost" size="sm" onClick={() => router.push('/')}>
              Hoy
            </Button>
          )}
        </div>
        <Link href={`/reservas/nueva?fecha=${fecha}`}>
          <Button className="bg-purple-600 hover:bg-purple-700">
            <Plus className="h-4 w-4 mr-2" />
            Nueva reserva
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-4 text-center">
            <div className="text-3xl font-bold text-blue-600">{reservasPendientes.length}</div>
            <div className="text-sm text-gray-500">Pendientes</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 text-center">
            <div className="text-3xl font-bold text-green-600">{reservasCompletadas.length}</div>
            <div className="text-sm text-gray-500">Completadas</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 text-center">
            <div className="text-3xl font-bold text-red-500">{reservasCanceladas.length}</div>
            <div className="text-sm text-gray-500">Canceladas</div>
          </CardContent>
        </Card>
      </div>

      {/* Reservas */}
      {reservas.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-gray-400">
            <p className="text-lg">No hay reservas para este día</p>
            <Link href={`/reservas/nueva?fecha=${fecha}`}>
              <Button className="mt-4 bg-purple-600 hover:bg-purple-700">
                <Plus className="h-4 w-4 mr-2" />
                Agregar reserva
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {reservas.map((reserva) => {
            const whatsappUrl = generarLinkWhatsApp(
              reserva.cliente.telefono,
              generarMensajeTurno({
                nombre: reserva.cliente.nombre,
                fecha: formatearFecha(reserva.fecha),
                hora: reserva.horaInicio,
                servicio: reserva.servicio.nombre,
                costo: reserva.servicio.costo,
              })
            )

            return (
              <Card
                key={reserva.id}
                className={reserva.estado === 'CANCELADA' ? 'opacity-60' : ''}
              >
                <CardContent className="pt-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex gap-4 items-start">
                      <div className="text-center min-w-[60px]">
                        <div className="text-2xl font-bold text-purple-600">{reserva.horaInicio}</div>
                        <div className="text-xs text-gray-400">hasta {reserva.horaFin}</div>
                      </div>
                      <div>
                        <div className="font-semibold text-gray-900">{reserva.cliente.nombre}</div>
                        <div className="text-sm text-gray-600">{reserva.servicio.nombre}</div>
                        {reserva.empleado && (
                          <div className="text-xs text-gray-400">Empleado: {reserva.empleado}</div>
                        )}
                        {reserva.notas && (
                          <div className="text-xs text-gray-400 mt-1">Notas: {reserva.notas}</div>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Badge className={ESTADO_COLORS[reserva.estado]}>
                        {ESTADO_LABELS[reserva.estado]}
                      </Badge>
                      <div className="flex gap-2 flex-wrap justify-end">
                        <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                          <Button size="sm" variant="outline" className="text-green-600 border-green-300 hover:bg-green-50">
                            <MessageCircle className="h-4 w-4 mr-1" />
                            WhatsApp
                          </Button>
                        </a>
                        {reserva.estado === 'PENDIENTE' && (
                          <>
                            <Link href={`/reservas/${reserva.id}`}>
                              <Button size="sm" variant="outline">
                                Editar
                              </Button>
                            </Link>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-green-600 border-green-300"
                              disabled={loading === reserva.id}
                              onClick={() => cambiarEstado(reserva.id, 'COMPLETADA')}
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Completar
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-red-500 border-red-300"
                              disabled={loading === reserva.id}
                              onClick={() => cambiarEstado(reserva.id, 'CANCELADA')}
                            >
                              <XCircle className="h-4 w-4 mr-1" />
                              Cancelar
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
