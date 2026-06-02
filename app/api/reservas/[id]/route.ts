import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { calcularHoraFin, horaToMinutos } from '@/lib/slots'

export const dynamic = 'force-dynamic'

const editarSchema = z.object({
  clienteId: z.string().uuid().optional(),
  servicioId: z.string().uuid().optional(),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  horaInicio: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  empleado: z.string().optional().nullable(),
  notas: z.string().optional().nullable(),
})

const estadoSchema = z.object({
  estado: z.enum(['PENDIENTE', 'COMPLETADA', 'CANCELADA']),
})

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const reserva = await prisma.reserva.findUnique({
    where: { id: params.id },
    include: { cliente: true, servicio: true },
  })

  if (!reserva) return NextResponse.json({ error: 'No encontrada' }, { status: 404 })
  return NextResponse.json(reserva)
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const reservaActual = await prisma.reserva.findUnique({ where: { id: params.id } })
  if (!reservaActual) return NextResponse.json({ error: 'No encontrada' }, { status: 404 })
  if (reservaActual.estado !== 'PENDIENTE') {
    return NextResponse.json({ error: 'Solo se pueden editar reservas PENDIENTES' }, { status: 400 })
  }

  const body = await req.json()
  const parsed = editarSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const { servicioId, horaInicio, fecha } = parsed.data

  const servicioIdFinal = servicioId ?? reservaActual.servicioId
  const horaInicioFinal = horaInicio ?? reservaActual.horaInicio
  const fechaFinal = fecha ?? reservaActual.fecha

  const servicio = await prisma.servicio.findUnique({ where: { id: servicioIdFinal } })
  if (!servicio) return NextResponse.json({ error: 'Servicio no encontrado' }, { status: 404 })
  const horaFin = calcularHoraFin(horaInicioFinal, servicio.duracion)

  // Verificar superposición (excluyendo la reserva actual)
  const reservasDelDia = await prisma.reserva.findMany({
    where: { fecha: fechaFinal, estado: { not: 'CANCELADA' }, id: { not: params.id } },
  })

  const inicioNuevo = horaToMinutos(horaInicioFinal)
  const finNuevo = horaToMinutos(horaFin)

  for (const r of reservasDelDia) {
    const rInicio = horaToMinutos(r.horaInicio)
    const rFin = horaToMinutos(r.horaFin)
    if (inicioNuevo < rFin && finNuevo > rInicio) {
      return NextResponse.json(
        { error: `Horario superpuesto (${r.horaInicio} - ${r.horaFin})` },
        { status: 409 }
      )
    }
  }

  const reserva = await prisma.reserva.update({
    where: { id: params.id },
    data: { ...parsed.data, horaFin },
    include: { cliente: true, servicio: true },
  })

  return NextResponse.json(reserva)
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const body = await req.json()
  const parsed = estadoSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const reserva = await prisma.reserva.update({
    where: { id: params.id },
    data: { estado: parsed.data.estado },
    include: { cliente: true, servicio: true },
  })

  return NextResponse.json(reserva)
}
