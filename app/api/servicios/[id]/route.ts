import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

const servicioSchema = z.object({
  nombre: z.string().min(1).optional(),
  duracion: z.number().int().positive().optional(),
  costo: z.number().positive().optional().nullable(),
  empleoCargo: z.string().optional().nullable(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
})

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const body = await req.json()
  const parsed = servicioSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const servicio = await prisma.servicio.update({
    where: { id: params.id },
    data: parsed.data,
  })

  return NextResponse.json(servicio)
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  await prisma.servicio.delete({ where: { id: params.id } })
  return NextResponse.json({ ok: true })
}
