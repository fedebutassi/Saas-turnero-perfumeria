import { prisma } from '@/lib/prisma'
import ClientesView from '@/components/clientes/ClientesView'

export const dynamic = 'force-dynamic'

export default async function ClientesPage() {
  const clientes = await prisma.cliente.findMany({
    orderBy: { nombre: 'asc' },
    include: {
      _count: { select: { reservas: true } },
    },
  })

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Clientes</h1>
      <ClientesView clientes={JSON.parse(JSON.stringify(clientes))} />
    </div>
  )
}
