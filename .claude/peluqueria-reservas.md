# 💈 Sistema de Gestión de Reservas — Peluquería

> Proyecto iniciado: 02 de junio de 2026  
> Stack: Next.js 14 · TypeScript · Node.js  
> Desarrollado por: nextlevel.

---

## 1. Descripción General

Aplicación web de escritorio orientada a la gestión interna de turnos de una peluquería. Opera desde una computadora ubicada en el mostrador, manejada por la dueña o empleados. El flujo principal es: cliente termina su servicio → solicita próximo turno → operadora consulta disponibilidad → carga la reserva → notifica al cliente vía WhatsApp con un click.

---

## 2. Objetivos del Proyecto

- Reemplazar la consulta manual en Google Calendar por un sistema propio y optimizado.
- Visualizar de forma inmediata los turnos ocupados y los horarios disponibles de un día dado.
- Registrar clientes con datos mínimos (nombre + teléfono) para asociarlos a reservas.
- Permitir alta, edición, cancelación y cambio de estado de cada reserva.
- Notificar al cliente los detalles del turno mediante un link de WhatsApp pre-armado.

---

## 3. Entidades del Sistema

### 3.1 Cliente

| Campo      | Tipo     | Requerido | Notas                        |
|------------|----------|-----------|------------------------------|
| `id`       | UUID     | ✅        | Generado automáticamente     |
| `nombre`   | string   | ✅        |                              |
| `telefono` | string   | ✅        | Formato: 549XXXXXXXXXX       |
| `creadoEn` | datetime | ✅        | Timestamp de alta            |

---

### 3.2 Servicio

| Campo        | Tipo    | Requerido | Notas                                      |
|--------------|---------|-----------|--------------------------------------------|
| `id`         | UUID    | ✅        |                                            |
| `nombre`     | string  | ✅        | Ej: "Corte", "Corte y barba", "Mechas"     |
| `duracion`   | number  | ✅        | En minutos. Ej: 30, 60, 90                 |
| `costo`      | number  | ❌        | Precio en pesos, opcional                  |
| `empleoCargo`| string  | ❌        | Cargo requerido para el servicio, opcional |

**Servicios iniciales sugeridos:**

| Nombre              | Duración estimada |
|---------------------|-------------------|
| Corte               | 30 min            |
| Corte y barba       | 45 min            |
| Corte mujer         | 45 min            |
| Lavado              | 20 min            |
| Mechas              | 90 min            |
| Teñido              | 60 min            |

---

### 3.3 Reserva

| Campo        | Tipo     | Requerido | Notas                                         |
|--------------|----------|-----------|-----------------------------------------------|
| `id`         | UUID     | ✅        |                                               |
| `clienteId`  | UUID     | ✅        | Referencia a Cliente                          |
| `servicioId` | UUID     | ✅        | Referencia a Servicio                         |
| `fecha`      | date     | ✅        | Formato: YYYY-MM-DD                           |
| `horaInicio` | time     | ✅        | Formato: HH:MM                                |
| `horaFin`    | time     | ✅        | Calculado: horaInicio + duracion del servicio |
| `estado`     | enum     | ✅        | Ver estados abajo                             |
| `empleado`   | string   | ❌        | Nombre del empleado asignado, opcional        |
| `notas`      | string   | ❌        | Observaciones internas                        |
| `creadoEn`   | datetime | ✅        |                                               |
| `actualizadoEn` | datetime | ✅     |                                               |

**Estados de reserva:**

```
PENDIENTE → COMPLETADA
PENDIENTE → CANCELADA
```

| Estado      | Descripción                                  |
|-------------|----------------------------------------------|
| `PENDIENTE` | Turno reservado, aún no realizado            |
| `COMPLETADA`| Servicio realizado exitosamente              |
| `CANCELADA` | Turno cancelado (por cliente o por el local) |

---

## 4. Funcionalidades del Sistema

### 4.1 Gestión de Reservas

- **Alta de reserva**: Selección de fecha → visualización de disponibilidad → selección de horario → selección de servicio → asignación de cliente (nuevo o existente) → confirmar.
- **Edición de reserva**: Modificar fecha, hora, servicio o empleado de una reserva en estado `PENDIENTE`.
- **Cancelación**: Cambio de estado a `CANCELADA`. No se elimina el registro.
- **Completar**: Cambio de estado a `COMPLETADA` una vez realizado el servicio.
- **Eliminación física**: Solo para registros en `CANCELADA`, y solo desde panel de administración (opcional, fase 2).

### 4.2 Vista de Disponibilidad

- Selector de fecha con navegación por día (anterior / siguiente / hoy).
- Vista del día seleccionado mostrando:
  - Bloques de tiempo ocupados (con nombre de cliente y servicio).
  - Bloques de tiempo libres disponibles.
  - Duración del servicio seleccionado aplicada automáticamente al slot.
- Horario de atención configurable (ej: 09:00 a 20:00, con receso opcional).
- Slots calculados dinámicamente según duración del servicio elegido.

### 4.3 Gestión de Clientes

- Alta de cliente: nombre + teléfono.
- Búsqueda de cliente existente al crear reserva (por nombre o teléfono).
- Historial de reservas por cliente (listado simple).
- Edición de datos del cliente.

### 4.4 Gestión de Servicios

- CRUD completo de servicios desde panel de configuración.
- Campos: nombre, duración, costo (opcional), empleo/cargo (opcional).

### 4.5 Notificación por WhatsApp

- Al confirmar una reserva, el sistema muestra un botón **"Notificar al cliente"**.
- Al hacer click, abre WhatsApp Web (o app) con:
  - Número del cliente pre-cargado.
  - Mensaje pre-armado con los detalles del turno.
- La operadora solo presiona **Enviar** en WhatsApp.

**Formato del mensaje generado:**

```
Hola {nombre}! 👋
Te confirmamos tu turno en la peluquería:

📅 Fecha: {fecha}
🕐 Hora: {hora}
✂️ Servicio: {servicio}
💰 Costo: ${costo}

¡Te esperamos! Cualquier consulta escribinos. 😊
```

> Implementación: `https://wa.me/549{telefono}?text={mensaje_encoded}`

---

## 5. Arquitectura Técnica

### Stack

| Capa       | Tecnología                          |
|------------|-------------------------------------|
| Frontend   | Next.js 14 (App Router) + TypeScript |
| Estilos    | Tailwind CSS + shadcn/ui             |
| Backend    | API Routes de Next.js (mismo repo)  |
| Base de datos | SQLite (permanente, solo local)  |
| ORM        | Prisma                              |
| Validación | Zod                                 |

### Estructura de carpetas (tentativa)

```
/
├── app/
│   ├── (dashboard)/
│   │   ├── page.tsx              # Vista principal: agenda del día
│   │   ├── reservas/
│   │   │   ├── nueva/page.tsx    # Alta de reserva
│   │   │   └── [id]/page.tsx     # Edición de reserva
│   │   ├── clientes/
│   │   │   └── page.tsx          # Listado y gestión de clientes
│   │   └── configuracion/
│   │       └── page.tsx          # Servicios, horarios
│   └── api/
│       ├── reservas/route.ts
│       ├── clientes/route.ts
│       └── servicios/route.ts
├── components/
│   ├── agenda/
│   ├── reservas/
│   └── ui/                       # shadcn components
├── lib/
│   ├── prisma.ts
│   └── whatsapp.ts               # Generador de link wa.me
├── prisma/
│   └── schema.prisma
└── types/
    └── index.ts
```

---

## 6. Fases de Desarrollo

### Fase 1 — MVP Core *(prioridad)*

- [ ] Setup del proyecto (Next.js + Prisma + Tailwind + shadcn)
- [ ] Schema de base de datos (Prisma)
- [ ] API Routes: CRUD reservas, clientes, servicios
- [ ] Vista principal: agenda del día con disponibilidad
- [ ] Alta de reserva con selector de horario inteligente
- [ ] Cambio de estado de reserva (completar / cancelar)
- [ ] Generación de link WhatsApp con mensaje pre-armado

### Fase 2 — Mejoras operativas

- [ ] Búsqueda de clientes al crear reserva (autocompletado)
- [ ] Historial de reservas por cliente
- [ ] Edición de reserva existente
- [ ] Vista semanal de agenda
- [ ] Configuración de horario de atención y recesos

### Fase 3 — Nice to have *(a evaluar)*

- [ ] Gestión básica de empleados y asignación a turnos
- [ ] Reporte simple: reservas del día / semana
- [ ] Modo oscuro
- [ ] PWA para acceso desde celular

---

## 7. Reglas de Negocio

1. No pueden existir dos reservas que se superpongan en el mismo horario.
2. Una reserva solo puede editarse si está en estado `PENDIENTE`.
3. La `horaFin` se calcula automáticamente: `horaInicio + duracion del servicio`.
4. El teléfono del cliente debe estar en formato argentino: `549XXXXXXXXXX` (sin +, sin espacios).
5. No se elimina ningún registro físicamente en Fase 1 (soft delete o solo cancelación).
6. El horario de atención es configurable y los slots deben respetarlo.

---

## 8. Decisiones Técnicas Registradas

| Decisión | Opción elegida | Motivo |
|----------|---------------|--------|
| Notificaciones | Link `wa.me` | Sin costo, sin API externa, un click |
| Empleados | Campo opcional en reserva | Rotación variable, sin gestión compleja por ahora |
| Base de datos | SQLite permanente vía Prisma | App local, una sola PC, sin necesidad de servidor |
| Routing | App Router (Next 14) | Estándar actual, Server Components |
| Eliminación | Solo cancelación (Fase 1) | Preservar historial, evitar pérdida de datos |

---

*Documento generado el 02/06/2026 — nextlevel.*
