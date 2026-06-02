import { notFound } from 'next/navigation'
import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ArrowLeft } from 'lucide-react'
import { formatearFecha } from '@/lib/slots'

export const dynamic = 'force-dynamic'

const ESTADO_COLORS: Record<string, string> = {
  PENDIENTE: 'bg-blue-100 text-blue-800',
  COMPLETADA: 'bg-green-100 text-green-800',
  CANCELADA: 'bg-red-100 text-red-800',
}

export default async function ClienteDetallePage({ params }: { params: { id: string } }) {
  const cliente = await prisma.cliente.findUnique({
    where: { id: params.id },
    include: {
      reservas: {
        include: { servicio: true },
        orderBy: { creadoEn: 'desc' },
      },
    },
  })

  if (!cliente) notFound()

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/clientes">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">{cliente.nombre}</h1>
          <p className="text-gray-500">{cliente.telefono}</p>
        </div>
      </div>

      <div>
        <h2 className="font-semibold text-lg mb-3">Historial de reservas ({cliente.reservas.length})</h2>
        {cliente.reservas.length === 0 ? (
          <p className="text-gray-400 text-center py-8">Sin reservas aún</p>
        ) : (
          <div className="space-y-2">
            {cliente.reservas.map((r) => (
              <Card key={r.id}>
                <CardContent className="pt-3 pb-3 flex items-center justify-between">
                  <div>
                    <div className="font-medium capitalize">{formatearFecha(r.fecha)}</div>
                    <div className="text-sm text-gray-500">{r.horaInicio} — {r.servicio.nombre}</div>
                  </div>
                  <Badge className={ESTADO_COLORS[r.estado]}>{r.estado}</Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
