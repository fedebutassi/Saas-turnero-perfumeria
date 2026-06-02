import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

const servicioSchema = z.object({
  nombre: z.string().min(1, 'El nombre es requerido'),
  duracion: z.number().int().positive('La duración debe ser positiva'),
  costo: z.number().positive().optional().nullable(),
  empleoCargo: z.string().optional().nullable(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
})

export async function GET() {
  const servicios = await prisma.servicio.findMany({ orderBy: { nombre: 'asc' } })
  return NextResponse.json(servicios)
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const parsed = servicioSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const servicio = await prisma.servicio.create({ data: parsed.data })
  return NextResponse.json(servicio, { status: 201 })
}
