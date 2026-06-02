import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

const clienteSchema = z.object({
  nombre: z.string().min(1).optional(),
  telefono: z.string().min(6).optional(),
})

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const cliente = await prisma.cliente.findUnique({
    where: { id: params.id },
    include: { reservas: { include: { servicio: true }, orderBy: { creadoEn: 'desc' } } },
  })

  if (!cliente) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
  return NextResponse.json(cliente)
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const body = await req.json()
  const parsed = clienteSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const cliente = await prisma.cliente.update({
    where: { id: params.id },
    data: parsed.data,
  })

  return NextResponse.json(cliente)
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  const count = await prisma.reserva.count({ where: { clienteId: params.id } })
  if (count > 0) {
    return NextResponse.json(
      { error: `No se puede eliminar: el cliente tiene ${count} reserva${count !== 1 ? 's' : ''} asociada${count !== 1 ? 's' : ''}.` },
      { status: 409 }
    )
  }
  await prisma.cliente.delete({ where: { id: params.id } })
  return NextResponse.json({ ok: true })
}
