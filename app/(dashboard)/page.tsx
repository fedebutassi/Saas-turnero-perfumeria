import { prisma } from '@/lib/prisma'
import CalendarioView from '@/components/agenda/CalendarioView'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const hoy = new Date().toISOString().split('T')[0]
  const config = await prisma.configuracion.findUnique({ where: { id: 'default' } })

  return (
    <CalendarioView
      fechaInicial={hoy}
      config={JSON.parse(JSON.stringify(config))}
    />
  )
}
