import { PrismaClient } from '@prisma/client'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import path from 'path'

const adapter = new PrismaBetterSqlite3({ url: path.join(__dirname, '../dev.db') })
const prisma = new PrismaClient({ adapter })

async function main() {
  // Configuracion default
  await prisma.configuracion.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      nombreLocal: 'Peluquería',
      horarioApertura: '09:00',
      horarioCierre: '20:00',
      recesoDesde: '13:00',
      recesoHasta: '14:00',
    },
  })

  // Servicios base
  const servicios = [
    { nombre: 'Corte', duracion: 30, costo: 3500 },
    { nombre: 'Corte y barba', duracion: 45, costo: 5000 },
    { nombre: 'Corte mujer', duracion: 45, costo: 4500 },
    { nombre: 'Lavado', duracion: 20, costo: 2000 },
    { nombre: 'Mechas', duracion: 90, costo: 12000 },
    { nombre: 'Teñido', duracion: 60, costo: 9000 },
  ]

  for (const s of servicios) {
    await prisma.servicio.create({ data: s })
  }

  console.log('Seed completado!')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
