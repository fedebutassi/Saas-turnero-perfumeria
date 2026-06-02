# CLAUDE.md — Sistema de Reservas Peluquería

> Antes de escribir cualquier línea de código, leer completo:
> - Este archivo (`CLAUDE.md`)
> - `peluqueria-reservas.md` (fuente de verdad del proyecto)

---

## Qué es este proyecto

Aplicación web de escritorio para gestión interna de turnos de una peluquería. Corre **exclusivamente en local**, en una sola PC ubicada en el mostrador. La opera la dueña o un empleado. No hay usuarios externos, no hay login, no hay deploy en la nube.

El flujo principal es:
1. Cliente termina su servicio y pide próximo turno.
2. Operadora abre la app, selecciona la fecha deseada.
3. El sistema muestra los turnos ocupados y los horarios disponibles.
4. Operadora carga la reserva: cliente + servicio + horario.
5. El sistema genera un link de WhatsApp con el mensaje del turno pre-armado.
6. Operadora hace click → se abre WhatsApp → aprieta Enviar.

---

## Stack

| Capa | Tecnología |
|------|-----------|
| Framework | Next.js 14, App Router, TypeScript |
| Estilos | Tailwind CSS + shadcn/ui |
| Backend | API Routes dentro del mismo proyecto Next.js |
| Base de datos | SQLite (permanente, nunca va a producción) |
| ORM | Prisma |
| Validación | Zod |

**No usar:** ninguna base de datos externa, ningún servicio en la nube, ninguna API de terceros, ningún sistema de autenticación.

---

## Reglas de negocio — NO ignorar

1. No pueden existir dos reservas que se superpongan en el mismo horario.
2. La `horaFin` se calcula siempre automáticamente: `horaInicio + duracion del servicio`.
3. Una reserva solo puede editarse si está en estado `PENDIENTE`.
4. Los estados posibles de una reserva son únicamente: `PENDIENTE`, `COMPLETADA`, `CANCELADA`.
5. No se hace eliminación física de reservas en esta versión. Solo cancelación.
6. El teléfono del cliente se guarda como string en formato `549XXXXXXXXXX`.
7. El horario de atención es configurable. Los slots disponibles deben respetarlo.

---

## Notificaciones WhatsApp

No usar ninguna API de WhatsApp. La notificación se implementa así:

```ts
// lib/whatsapp.ts
export function generarLinkWhatsApp(telefono: string, mensaje: string): string {
  return `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`;
}
```

Mensaje pre-armado:
```
Hola {nombre}! 👋
Te confirmamos tu turno en la peluquería:

📅 Fecha: {fecha}
🕐 Hora: {hora}
✂️ Servicio: {servicio}
💰 Costo: ${costo}

¡Te esperamos! Cualquier consulta escribinos. 😊
```

El botón "Notificar al cliente" abre este link en una nueva pestaña (`target="_blank"`).

---

## Estructura de carpetas — respetar esta estructura

```
/
├── app/
│   ├── (dashboard)/
│   │   ├── page.tsx                  # Vista principal: agenda del día
│   │   ├── reservas/
│   │   │   ├── nueva/page.tsx        # Alta de reserva
│   │   │   └── [id]/page.tsx         # Edición de reserva
│   │   ├── clientes/
│   │   │   └── page.tsx              # Listado y gestión de clientes
│   │   └── configuracion/
│   │       └── page.tsx              # Servicios y horario de atención
│   └── api/
│       ├── reservas/route.ts
│       ├── clientes/route.ts
│       └── servicios/route.ts
├── components/
│   ├── agenda/                       # Componentes de la vista de día
│   ├── reservas/                     # Formularios y cards de reserva
│   └── ui/                           # Componentes shadcn (no editar manualmente)
├── lib/
│   ├── prisma.ts                     # Cliente Prisma singleton
│   └── whatsapp.ts                   # Generador de link wa.me
├── prisma/
│   └── schema.prisma
└── types/
    └── index.ts                      # Tipos compartidos del dominio
```

---

## Schema de Prisma — implementar exactamente así

```prisma
model Cliente {
  id        String     @id @default(uuid())
  nombre    String
  telefono  String
  creadoEn  DateTime   @default(now())
  reservas  Reserva[]
}

model Servicio {
  id          String    @id @default(uuid())
  nombre      String
  duracion    Int       // en minutos
  costo       Float?
  empleoCargo String?
  reservas    Reserva[]
}

model Reserva {
  id             String        @id @default(uuid())
  clienteId      String
  servicioId     String
  fecha          String        // YYYY-MM-DD
  horaInicio     String        // HH:MM
  horaFin        String        // HH:MM — calculado al crear
  estado         EstadoReserva @default(PENDIENTE)
  empleado       String?
  notas          String?
  creadoEn       DateTime      @default(now())
  actualizadoEn  DateTime      @updatedAt

  cliente        Cliente       @relation(fields: [clienteId], references: [id])
  servicio       Servicio      @relation(fields: [servicioId], references: [id])
}

model Configuracion {
  id            String  @id @default("default")
  horarioApertura String  // HH:MM
  horarioCierre   String  // HH:MM
  recesoDesdee    String? // HH:MM — opcional
  recesoHasta     String? // HH:MM — opcional
  nombreLocal     String
}

enum EstadoReserva {
  PENDIENTE
  COMPLETADA
  CANCELADA
}
```

---

## Orden de desarrollo — seguir estas fases

### Fase 1 — Setup y base (arrancar acá)
- [ ] Inicializar proyecto Next.js 14 con TypeScript y Tailwind
- [ ] Instalar y configurar shadcn/ui
- [ ] Instalar Prisma con SQLite, aplicar schema
- [ ] Seed inicial: cargar los 6 servicios base del documento
- [ ] Crear cliente Prisma singleton en `lib/prisma.ts`
- [ ] Crear `lib/whatsapp.ts`
- [ ] Crear tipos compartidos en `types/index.ts`

### Fase 2 — API Routes
- [ ] `GET/POST /api/reservas`
- [ ] `GET/PUT/PATCH /api/reservas/[id]` (editar + cambiar estado)
- [ ] `GET/POST /api/clientes`
- [ ] `PUT /api/clientes/[id]`
- [ ] `GET/POST/PUT/DELETE /api/servicios`
- [ ] Validación con Zod en todos los endpoints
- [ ] Lógica de validación de superposición de turnos en POST /api/reservas

### Fase 3 — Vista principal (agenda del día)
- [ ] Selector de fecha (anterior / hoy / siguiente)
- [ ] Listado de reservas del día con estado visual
- [ ] Slots disponibles según duración del servicio seleccionado
- [ ] Botón "Nueva reserva" que lleva a `/reservas/nueva` con la fecha pre-cargada

### Fase 4 — Alta y edición de reserva
- [ ] Formulario: buscar o crear cliente (nombre + teléfono)
- [ ] Selector de servicio
- [ ] Selector de horario disponible (basado en la fecha elegida)
- [ ] Confirmar reserva → generar botón WhatsApp
- [ ] Edición de reserva existente (solo si está PENDIENTE)
- [ ] Cambio de estado: Completar / Cancelar

### Fase 5 — Gestión de clientes y configuración
- [ ] Listado de clientes con búsqueda
- [ ] Historial de reservas por cliente
- [ ] CRUD de servicios desde configuración
- [ ] Configuración de horario de atención y recesos
- [ ] Configuración del nombre del local

---

## Convenciones de código

- Todos los componentes en **PascalCase**.
- Todas las funciones utilitarias en **camelCase**.
- Usar **Server Components** por defecto. Solo `"use client"` cuando sea estrictamente necesario (formularios, interacciones).
- Las API Routes validan siempre con Zod antes de tocar Prisma.
- Nunca hardcodear el nombre del local ni el horario de atención: leerlo siempre desde `Configuracion` en la base de datos.
- Manejar siempre los estados de carga y error en los componentes de UI.

---

## Lo que NO hacer

- No implementar sistema de login ni autenticación de ningún tipo.
- No conectar a ninguna base de datos externa ni servicio en la nube.
- No usar la API de WhatsApp ni ninguna librería de mensajería.
- No generar vistas para múltiples peluquerías (es un sistema mono-local).
- No agregar features que no estén en `peluqueria-reservas.md` sin consultar primero.

---

*Proyecto iniciado: 02/06/2026 — nextlevel.*
