import { prisma } from '@/lib/prisma'
import ConfiguracionView from '@/components/configuracion/ConfiguracionView'

export const dynamic = 'force-dynamic'

export default async function ConfiguracionPage() {
  const [servicios, config] = await Promise.all([
    prisma.servicio.findMany({ orderBy: { nombre: 'asc' } }),
    prisma.configuracion.findUnique({ where: { id: 'default' } }),
  ])

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Configuración</h1>
      <ConfiguracionView
        servicios={JSON.parse(JSON.stringify(servicios))}
        config={JSON.parse(JSON.stringify(config))}
      />
    </div>
  )
}
