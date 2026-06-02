import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import FormularioReserva from '@/components/reservas/FormularioReserva'

export const dynamic = 'force-dynamic'

export default async function EditarReservaPage({ params }: { params: { id: string } }) {
  const [reserva, servicios, config] = await Promise.all([
    prisma.reserva.findUnique({
      where: { id: params.id },
      include: { cliente: true, servicio: true },
    }),
    prisma.servicio.findMany({ orderBy: { nombre: 'asc' } }),
    prisma.configuracion.findUnique({ where: { id: 'default' } }),
  ])

  if (!reserva) notFound()
  if (reserva.estado !== 'PENDIENTE') {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <p className="text-gray-500">Esta reserva no puede editarse (estado: {reserva.estado}).</p>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Editar Reserva</h1>
      <FormularioReserva
        fechaInicial={reserva.fecha}
        servicios={JSON.parse(JSON.stringify(servicios))}
        config={JSON.parse(JSON.stringify(config))}
        reservaId={params.id}
        valoresIniciales={{
          clienteId: reserva.clienteId,
          clienteNombre: reserva.cliente.nombre,
          clienteTelefono: reserva.cliente.telefono,
          servicioId: reserva.servicioId,
          horaInicio: reserva.horaInicio,
          empleado: reserva.empleado ?? '',
          notas: reserva.notas ?? '',
        }}
      />
    </div>
  )
}
