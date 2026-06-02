import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { Scissors } from 'lucide-react'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const config = await prisma.configuracion.findUnique({ where: { id: 'default' } })
  const nombreLocal = config?.nombreLocal ?? 'Peluquería'

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scissors className="h-6 w-6 text-purple-600" />
            <span className="font-bold text-xl text-gray-900">{nombreLocal}</span>
          </div>
          <nav className="flex gap-6">
            <Link href="/" className="text-sm font-medium text-gray-600 hover:text-purple-600 transition-colors">
              Agenda
            </Link>
            <Link href="/clientes" className="text-sm font-medium text-gray-600 hover:text-purple-600 transition-colors">
              Clientes
            </Link>
            <Link href="/configuracion" className="text-sm font-medium text-gray-600 hover:text-purple-600 transition-colors">
              Configuración
            </Link>
          </nav>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-6">{children}</main>
    </div>
  )
}
