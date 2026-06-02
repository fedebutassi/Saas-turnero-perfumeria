import { prisma } from '@/lib/prisma'
import FormularioReserva from '@/components/reservas/FormularioReserva'

export const dynamic = 'force-dynamic'

export default async function NuevaReservaPage({
  searchParams,
}: {
  searchParams: { fecha?: string }
}) {
  const hoy = new Date().toISOString().split('T')[0]
  const fecha = searchParams.fecha ?? hoy

  const [servicios, config] = await Promise.all([
    prisma.servicio.findMany({ orderBy: { nombre: 'asc' } }),
    prisma.configuracion.findUnique({ where: { id: 'default' } }),
  ])

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Nueva Reserva</h1>
      <FormularioReserva
        fechaInicial={fecha}
        servicios={JSON.parse(JSON.stringify(servicios))}
        config={JSON.parse(JSON.stringify(config))}
      />
    </div>
  )
}
