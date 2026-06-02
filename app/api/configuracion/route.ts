import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

const configSchema = z.object({
  nombreLocal: z.string().min(1).optional(),
  horarioApertura: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  horarioCierre: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  recesoDesde: z.string().regex(/^\d{2}:\d{2}$/).optional().nullable(),
  recesoHasta: z.string().regex(/^\d{2}:\d{2}$/).optional().nullable(),
})

export async function GET() {
  const config = await prisma.configuracion.findUnique({ where: { id: 'default' } })
  return NextResponse.json(config)
}

export async function PUT(req: NextRequest) {
  const body = await req.json()
  const parsed = configSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const config = await prisma.configuracion.upsert({
    where: { id: 'default' },
    update: parsed.data,
    create: {
      id: 'default',
      nombreLocal: parsed.data.nombreLocal ?? 'Peluquería',
      horarioApertura: parsed.data.horarioApertura ?? '09:00',
      horarioCierre: parsed.data.horarioCierre ?? '20:00',
      ...parsed.data,
    },
  })

  return NextResponse.json(config)
}
