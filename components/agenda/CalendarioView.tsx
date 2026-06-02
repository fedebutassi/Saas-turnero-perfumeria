'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ChevronLeft, ChevronRight, Plus, MessageCircle, CheckCircle, XCircle } from 'lucide-react'
import { horaToMinutos, formatearFecha } from '@/lib/slots'
import { generarLinkWhatsApp, generarMensajeTurno } from '@/lib/whatsapp'
import type { Reserva, Configuracion } from '@/types'

type Vista = 'mes' | 'semana' | 'dia'

const DIAS_ABREV = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const MESES_NOMBRES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]
const HORA_PX = 64 // pixels per hour

// Convierte hex a RGB para poder aplicar opacidad
function hexToRgb(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return { r, g, b }
}

function colorBloque(color: string, estado: string) {
  if (estado === 'CANCELADA') return { backgroundColor: '#9ca3af', opacity: 0.6 }
  return { backgroundColor: color }
}

function colorChip(color: string, estado: string) {
  if (estado === 'CANCELADA') return { backgroundColor: '#f3f4f6', color: '#9ca3af' }
  const { r, g, b } = hexToRgb(color)
  return {
    backgroundColor: `rgba(${r},${g},${b},0.15)`,
    color: color,
  }
}

// ─── Date helpers ──────────────────────────────────────────────────

function toStr(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function fromStr(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function getMondayOfWeek(fecha: string): Date {
  const d = fromStr(fecha)
  const dow = d.getDay() // 0=Dom
  const diff = dow === 0 ? 6 : dow - 1
  const mon = new Date(d)
  mon.setDate(d.getDate() - diff)
  return mon
}

function getWeekDays(fecha: string): string[] {
  const mon = getMondayOfWeek(fecha)
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mon)
    d.setDate(mon.getDate() + i)
    return toStr(d)
  })
}

function getMonthCells(year: number, month: number): Array<{ date: string; curr: boolean }> {
  const first = new Date(year, month - 1, 1)
  const last = new Date(year, month, 0)
  const startOff = (first.getDay() + 6) % 7 // lunes=0
  const cells: Array<{ date: string; curr: boolean }> = []

  for (let i = startOff - 1; i >= 0; i--) {
    const d = new Date(year, month - 1, -i)
    cells.push({ date: toStr(d), curr: false })
  }
  for (let d = 1; d <= last.getDate(); d++) {
    cells.push({
      date: `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      curr: true,
    })
  }
  const rem = 42 - cells.length
  for (let i = 1; i <= rem; i++) {
    const d = new Date(year, month, i)
    cells.push({ date: toStr(d), curr: false })
  }
  return cells
}

// ─── Componente principal ──────────────────────────────────────────

interface Props {
  fechaInicial: string
  config: Configuracion | null
}

export default function CalendarioView({ fechaInicial, config }: Props) {
  const [vista, setVista] = useState<Vista>('mes')
  const [fecha, setFecha] = useState(fechaInicial)
  const [reservas, setReservas] = useState<Reserva[]>([])
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const hoy = toStr(new Date())

  const apertura = config?.horarioApertura ?? '09:00'
  const cierre = config?.horarioCierre ?? '20:00'
  const aperturaMin = horaToMinutos(apertura)
  const cierreMin = horaToMinutos(cierre)
  const gridH = ((cierreMin - aperturaMin) / 60) * HORA_PX

  const horas: string[] = []
  for (let m = aperturaMin; m < cierreMin; m += 60) {
    horas.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:00`)
  }

  // ─── Fetch ──────────────────────────────────────────────────────

  const fetchReservas = useCallback(async (desde: string, hasta: string) => {
    try {
      // cache: 'no-store' garantiza datos frescos (colores de servicios actualizados, etc.)
      const res = await fetch(`/api/reservas?fechaDesde=${desde}&fechaHasta=${hasta}`, { cache: 'no-store' })
      const data = await res.json()
      setReservas(Array.isArray(data) ? data : [])
    } catch {
      setReservas([])
    }
  }, [])

  useEffect(() => {
    if (vista === 'dia') {
      fetchReservas(fecha, fecha)
    } else if (vista === 'semana') {
      const days = getWeekDays(fecha)
      fetchReservas(days[0], days[6])
    } else {
      const [y, m] = fecha.split('-').map(Number)
      const last = new Date(y, m, 0)
      const desde = `${y}-${String(m).padStart(2, '0')}-01`
      fetchReservas(desde, toStr(last))
    }
  }, [vista, fecha, fetchReservas])

  // ─── Navegación ─────────────────────────────────────────────────

  const navegar = (n: number) => {
    const d = fromStr(fecha)
    if (vista === 'dia') d.setDate(d.getDate() + n)
    else if (vista === 'semana') d.setDate(d.getDate() + n * 7)
    else d.setMonth(d.getMonth() + n)
    setFecha(toStr(d))
  }

  const irADia = (d: string) => {
    setFecha(d)
    setVista('dia')
  }

  // ─── Acciones sobre reservas ─────────────────────────────────────

  const cambiarEstado = async (id: string, estado: 'COMPLETADA' | 'CANCELADA') => {
    if (!confirm(`¿Confirmar cambio a ${estado === 'COMPLETADA' ? 'Completada' : 'Cancelada'}?`)) return
    setLoadingId(id)
    try {
      const res = await fetch(`/api/reservas/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado }),
      })
      if (res.ok) {
        const updated = await res.json()
        setReservas(prev => prev.map(r => (r.id === id ? updated : r)))
      }
    } finally {
      setLoadingId(null)
    }
  }

  // ─── Utilidades de posicionamiento ──────────────────────────────

  const getBlockStyle = (r: Reserva) => {
    const top = ((horaToMinutos(r.horaInicio) - aperturaMin) / 60) * HORA_PX
    const height = Math.max(
      ((horaToMinutos(r.horaFin) - horaToMinutos(r.horaInicio)) / 60) * HORA_PX,
      24
    )
    return { top, height }
  }

  const whatsappUrl = (r: Reserva) =>
    generarLinkWhatsApp(
      r.cliente.telefono,
      generarMensajeTurno({
        nombre: r.cliente.nombre,
        fecha: formatearFecha(r.fecha),
        hora: r.horaInicio,
        servicio: r.servicio.nombre,
        costo: r.servicio.costo,
      })
    )

  // ─── Título de navegación ────────────────────────────────────────

  const tituloNav = () => {
    if (vista === 'dia') {
      return fromStr(fecha).toLocaleDateString('es-AR', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
      })
    }
    if (vista === 'semana') {
      const days = getWeekDays(fecha)
      const d1 = fromStr(days[0])
      const d7 = fromStr(days[6])
      if (d1.getMonth() === d7.getMonth()) {
        return `${d1.getDate()} – ${d7.getDate()} de ${MESES_NOMBRES[d1.getMonth()]} ${d1.getFullYear()}`
      }
      return `${d1.getDate()} ${MESES_NOMBRES[d1.getMonth()]} – ${d7.getDate()} ${MESES_NOMBRES[d7.getMonth()]} ${d7.getFullYear()}`
    }
    const [y, m] = fecha.split('-').map(Number)
    return `${MESES_NOMBRES[m - 1]} ${y}`
  }

  // ─── Header ─────────────────────────────────────────────────────

  const header = (
    <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" onClick={() => navegar(-1)}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-lg font-bold capitalize min-w-[220px] text-center select-none">
          {tituloNav()}
        </h1>
        <Button variant="outline" size="icon" onClick={() => navegar(1)}>
          <ChevronRight className="h-4 w-4" />
        </Button>
        {fecha !== hoy && (
          <Button variant="ghost" size="sm" onClick={() => setFecha(hoy)}>
            Hoy
          </Button>
        )}
      </div>
      <div className="flex items-center gap-2">
        {/* Vista selector */}
        <div className="flex rounded-lg border overflow-hidden text-sm">
          {(['mes', 'semana', 'dia'] as Vista[]).map((v) => (
            <button
              key={v}
              onClick={() => setVista(v)}
              className={`px-3 py-1.5 font-medium transition-colors ${
                vista === v
                  ? 'bg-purple-600 text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-50'
              }`}
            >
              {v === 'dia' ? 'Día' : v === 'semana' ? 'Semana' : 'Mes'}
            </button>
          ))}
        </div>
        <Link href={vista === 'mes' ? `/reservas/nueva?fecha=${hoy}` : `/reservas/nueva?fecha=${fecha}`}>
          <Button className="bg-purple-600 hover:bg-purple-700">
            <Plus className="h-4 w-4 mr-1" />
            Nueva
          </Button>
        </Link>
      </div>
    </div>
  )

  // ─── VISTA MES ───────────────────────────────────────────────────

  if (vista === 'mes') {
    const [y, m] = fecha.split('-').map(Number)
    const cells = getMonthCells(y, m)
    const byDate: Record<string, Reserva[]> = {}
    reservas.forEach(r => {
      if (!byDate[r.fecha]) byDate[r.fecha] = []
      byDate[r.fecha].push(r)
    })

    return (
      <div>
        {header}
        <div className="bg-white border rounded-xl overflow-hidden shadow-sm">
          {/* Cabecera días */}
          <div className="grid grid-cols-7 border-b bg-gray-50">
            {DIAS_ABREV.map(d => (
              <div key={d} className="py-2.5 text-center text-xs font-semibold text-gray-500 uppercase tracking-wide">
                {d}
              </div>
            ))}
          </div>
          {/* Celdas */}
          <div className="grid grid-cols-7">
            {cells.map(({ date, curr }, i) => {
              const day = parseInt(date.split('-')[2])
              const isHoy = date === hoy
              const rs = byDate[date] ?? []
              const visible = rs.slice(0, 3)
              const extra = rs.length - 3

              return (
                <div
                  key={date}
                  onClick={() => irADia(date)}
                  className={`min-h-[110px] p-1.5 border-b border-r cursor-pointer hover:bg-purple-50/40 transition-colors ${
                    i % 7 === 6 ? 'border-r-0' : ''
                  } ${!curr ? 'bg-gray-50/60' : ''}`}
                >
                  {/* Número del día */}
                  <div
                    className={`w-7 h-7 flex items-center justify-center rounded-full text-sm font-semibold mb-1 ${
                      isHoy
                        ? 'bg-purple-600 text-white'
                        : curr
                        ? 'text-gray-900 hover:bg-gray-100'
                        : 'text-gray-400'
                    }`}
                  >
                    {day}
                  </div>
                  {/* Chips de reservas */}
                  <div className="space-y-0.5">
                    {visible.map(r => (
                      <div
                        key={r.id}
                        onClick={e => { e.stopPropagation(); irADia(date) }}
                        className={`text-xs px-1.5 py-0.5 rounded truncate font-medium leading-tight ${r.estado === 'CANCELADA' ? 'line-through' : ''}`}
                        style={colorChip(r.servicio.color ?? '#8b5cf6', r.estado)}
                        title={`${r.horaInicio} – ${r.cliente.nombre} (${r.servicio.nombre})`}
                      >
                        {r.horaInicio} {r.cliente.nombre.split(' ')[0]}
                      </div>
                    ))}
                    {extra > 0 && (
                      <div className="text-xs text-gray-400 px-1 font-medium">+{extra} más</div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  // ─── TIME GRID (semana y día) ────────────────────────────────────

  const days = vista === 'semana' ? getWeekDays(fecha) : [fecha]

  const timeGrid = (
    <div className="bg-white border rounded-xl overflow-hidden shadow-sm">
      {/* Cabecera columnas (solo semana) */}
      {vista === 'semana' && (
        <div
          className="grid border-b bg-gray-50"
          style={{ gridTemplateColumns: '52px repeat(7, 1fr)' }}
        >
          <div className="border-r" />
          {days.map(d => {
            const date = fromStr(d)
            const isHoy = d === hoy
            return (
              <div
                key={d}
                className="py-2 text-center border-l cursor-pointer hover:bg-purple-50 transition-colors"
                onClick={() => irADia(d)}
              >
                <div className="text-[11px] text-gray-500 uppercase tracking-wide font-medium">
                  {DIAS_ABREV[(date.getDay() + 6) % 7]}
                </div>
                <div
                  className={`text-xl font-bold mx-auto w-9 h-9 flex items-center justify-center rounded-full ${
                    isHoy ? 'bg-purple-600 text-white' : 'text-gray-800'
                  }`}
                >
                  {date.getDate()}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Grid de tiempo */}
      <div className="overflow-y-auto" style={{ maxHeight: 'calc(100vh - 280px)' }}>
        <div
          className="relative flex"
          style={{ height: `${gridH}px` }}
        >
          {/* Columna de horas */}
          <div className="relative shrink-0 border-r bg-white" style={{ width: '52px' }}>
            {horas.map((h, i) => (
              <div
                key={h}
                className="absolute w-full flex items-start justify-end pr-2"
                style={{ top: i * HORA_PX - 8 }}
              >
                <span className="text-[10px] text-gray-400 font-medium">{h}</span>
              </div>
            ))}
          </div>

          {/* Columnas de días */}
          {days.map(d => {
            const dayReservas = reservas.filter(r => r.fecha === d)
            const isHoy = d === hoy

            return (
              <div
                key={d}
                className={`flex-1 relative border-r last:border-r-0 ${isHoy ? 'bg-purple-50/20' : ''}`}
              >
                {/* Líneas de horas */}
                {horas.map((_, i) => (
                  <div
                    key={i}
                    className="absolute left-0 right-0 border-t border-gray-100"
                    style={{ top: i * HORA_PX }}
                  />
                ))}
                {/* Media hora */}
                {horas.map((_, i) => (
                  <div
                    key={`m${i}`}
                    className="absolute left-0 right-0 border-t border-gray-50"
                    style={{ top: i * HORA_PX + HORA_PX / 2 }}
                  />
                ))}

                {/* Reservas */}
                {dayReservas.map(r => {
                  const { top, height } = getBlockStyle(r)
                  const bStyle = colorBloque(r.servicio.color ?? '#8b5cf6', r.estado)
                  return (
                    <div
                      key={r.id}
                      className="absolute left-0.5 right-0.5 rounded-md px-1.5 py-0.5 overflow-hidden text-xs cursor-pointer text-white"
                      style={{ top, height, ...bStyle }}
                      onClick={() => irADia(d)}
                      title={`${r.horaInicio}–${r.horaFin} ${r.cliente.nombre} (${r.servicio.nombre})`}
                    >
                      <div className="font-semibold truncate leading-tight">{r.cliente.nombre}</div>
                      {height > 32 && (
                        <div className="opacity-90 truncate leading-tight">{r.servicio.nombre}</div>
                      )}
                      {height > 50 && (
                        <div className="opacity-80 text-[10px]">{r.horaInicio}–{r.horaFin}</div>
                      )}
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )

  // ─── VISTA SEMANA ────────────────────────────────────────────────

  if (vista === 'semana') {
    return (
      <div>
        {header}
        {timeGrid}
      </div>
    )
  }

  // ─── VISTA DÍA ───────────────────────────────────────────────────

  const dayReservas = reservas
    .filter(r => r.fecha === fecha)
    .sort((a, b) => a.horaInicio.localeCompare(b.horaInicio))

  return (
    <div>
      {header}
      {timeGrid}

      {/* Lista detallada */}
      <div className="mt-4 space-y-3">
        {dayReservas.length === 0 ? (
          <div className="text-center py-12 text-gray-400 bg-white border rounded-xl">
            <p className="text-base">No hay reservas para este día</p>
            <Link href={`/reservas/nueva?fecha=${fecha}`}>
              <Button className="mt-3 bg-purple-600 hover:bg-purple-700">
                <Plus className="h-4 w-4 mr-2" />
                Agregar reserva
              </Button>
            </Link>
          </div>
        ) : (
          dayReservas.map(r => (
            <div
              key={r.id}
              className="bg-white rounded-xl border p-4 flex items-start justify-between gap-4 shadow-sm"
            >
              <div className="flex gap-3 items-start min-w-0">
                <div
                  className="w-1 self-stretch rounded-full shrink-0"
                  style={{ backgroundColor: r.estado === 'CANCELADA' ? '#9ca3af' : (r.servicio.color ?? '#8b5cf6') }}
                />
                <div className="min-w-0">
                  <div className="font-semibold text-gray-900">{r.cliente.nombre}</div>
                  <div className="text-sm text-gray-600">{r.servicio.nombre}</div>
                  <div className="text-sm text-purple-700 font-medium">
                    {r.horaInicio} – {r.horaFin}
                  </div>
                  {r.empleado && (
                    <div className="text-xs text-gray-400 mt-0.5">Empleado: {r.empleado}</div>
                  )}
                  {r.notas && (
                    <div className="text-xs text-gray-400 mt-0.5">📝 {r.notas}</div>
                  )}
                </div>
              </div>
              <div className="flex gap-2 flex-wrap justify-end shrink-0">
                <a href={whatsappUrl(r)} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" variant="outline" className="text-green-600 border-green-300 hover:bg-green-50">
                    <MessageCircle className="h-3.5 w-3.5 mr-1" />
                    WA
                  </Button>
                </a>
                {r.estado === 'PENDIENTE' && (
                  <>
                    <Link href={`/reservas/${r.id}`}>
                      <Button size="sm" variant="outline">Editar</Button>
                    </Link>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-green-600 border-green-300 hover:bg-green-50"
                      disabled={loadingId === r.id}
                      onClick={() => cambiarEstado(r.id, 'COMPLETADA')}
                    >
                      <CheckCircle className="h-3.5 w-3.5 mr-1" />
                      Completar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-red-500 border-red-300 hover:bg-red-50"
                      disabled={loadingId === r.id}
                      onClick={() => cambiarEstado(r.id, 'CANCELADA')}
                    >
                      <XCircle className="h-3.5 w-3.5 mr-1" />
                      Cancelar
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
