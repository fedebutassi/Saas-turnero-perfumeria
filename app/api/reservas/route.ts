import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { calcularHoraFin, horaToMinutos } from '@/lib/slots'

export const dynamic = 'force-dynamic'

const reservaSchema = z.object({
  clienteId: z.string().uuid(),
  servicioId: z.string().uuid(),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  horaInicio: z.string().regex(/^\d{2}:\d{2}$/),
  empleado: z.string().optional().nullable(),
  notas: z.string().optional().nullable(),
})

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const fecha = searchParams.get('fecha')
  const fechaDesde = searchParams.get('fechaDesde')
  const fechaHasta = searchParams.get('fechaHasta')

  const where = fecha
    ? { fecha }
    : fechaDesde && fechaHasta
    ? { fecha: { gte: fechaDesde, lte: fechaHasta } }
    : undefined

  const reservas = await prisma.reserva.findMany({
    where,
    include: { cliente: true, servicio: true },
    orderBy: [{ fecha: 'asc' }, { horaInicio: 'asc' }],
  })

  return NextResponse.json(reservas)
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const parsed = reservaSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const { clienteId, servicioId, fecha, horaInicio, empleado, notas } = parsed.data

  const servicio = await prisma.servicio.findUnique({ where: { id: servicioId } })
  if (!servicio) return NextResponse.json({ error: 'Servicio no encontrado' }, { status: 404 })

  const horaFin = calcularHoraFin(horaInicio, servicio.duracion)

  // Verificar superposición
  const reservasDelDia = await prisma.reserva.findMany({
    where: { fecha, estado: { not: 'CANCELADA' } },
  })

  const inicioNuevo = horaToMinutos(horaInicio)
  const finNuevo = horaToMinutos(horaFin)

  for (const r of reservasDelDia) {
    const rInicio = horaToMinutos(r.horaInicio)
    const rFin = horaToMinutos(r.horaFin)
    if (inicioNuevo < rFin && finNuevo > rInicio) {
      return NextResponse.json(
        { error: `Horario superpuesto con otra reserva (${r.horaInicio} - ${r.horaFin})` },
        { status: 409 }
      )
    }
  }

  const reserva = await prisma.reserva.create({
    data: { clienteId, servicioId, fecha, horaInicio, horaFin, empleado, notas },
    include: { cliente: true, servicio: true },
  })

  return NextResponse.json(reserva, { status: 201 })
}
