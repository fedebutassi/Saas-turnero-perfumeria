export type EstadoReserva = 'PENDIENTE' | 'COMPLETADA' | 'CANCELADA'

export interface Cliente {
  id: string
  nombre: string
  telefono: string
  creadoEn: string
}

export interface Servicio {
  id: string
  nombre: string
  duracion: number
  costo?: number | null
  empleoCargo?: string | null
  color: string
}

export interface Reserva {
  id: string
  clienteId: string
  servicioId: string
  fecha: string
  horaInicio: string
  horaFin: string
  estado: EstadoReserva
  empleado?: string | null
  notas?: string | null
  creadoEn: string
  actualizadoEn: string
  cliente: Cliente
  servicio: Servicio
}

export interface Configuracion {
  id: string
  horarioApertura: string
  horarioCierre: string
  recesoDesde?: string | null
  recesoHasta?: string | null
  nombreLocal: string
}
