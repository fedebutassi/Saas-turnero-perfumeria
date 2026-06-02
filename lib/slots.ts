export function calcularHoraFin(horaInicio: string, duracionMinutos: number): string {
  const [h, m] = horaInicio.split(':').map(Number)
  const totalMinutes = h * 60 + m + duracionMinutos
  const hFin = Math.floor(totalMinutes / 60)
  const mFin = totalMinutes % 60
  return `${String(hFin).padStart(2, '0')}:${String(mFin).padStart(2, '0')}`
}

export function horaToMinutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number)
  return h * 60 + m
}

export function generarSlots({
  apertura,
  cierre,
  recesoDesde,
  recesoHasta,
  duracion,
  reservas,
}: {
  apertura: string
  cierre: string
  recesoDesde?: string | null
  recesoHasta?: string | null
  duracion: number
  reservas: { horaInicio: string; horaFin: string; estado: string }[]
}): { hora: string; disponible: boolean }[] {
  const slots: { hora: string; disponible: boolean }[] = []
  const inicioMin = horaToMinutos(apertura)
  const cierreMin = horaToMinutos(cierre)
  const recesoDesdeMin = recesoDesde ? horaToMinutos(recesoDesde) : null
  const recesoHastaMin = recesoHasta ? horaToMinutos(recesoHasta) : null

  const reservasActivas = reservas.filter((r) => r.estado !== 'CANCELADA')

  for (let min = inicioMin; min + duracion <= cierreMin; min += 15) {
    const slotFin = min + duracion
    const hora = `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

    // Check receso
    let enReceso = false
    if (recesoDesdeMin !== null && recesoHastaMin !== null) {
      enReceso = min < recesoHastaMin && slotFin > recesoDesdeMin
    }

    // Check superposicion con reservas
    let superpuesto = false
    for (const reserva of reservasActivas) {
      const rInicio = horaToMinutos(reserva.horaInicio)
      const rFin = horaToMinutos(reserva.horaFin)
      if (min < rFin && slotFin > rInicio) {
        superpuesto = true
        break
      }
    }

    if (!enReceso && !superpuesto) {
      slots.push({ hora, disponible: true })
    } else if (!enReceso) {
      slots.push({ hora, disponible: false })
    }
  }

  return slots
}

export function formatearFecha(fecha: string): string {
  const [year, month, day] = fecha.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.toLocaleDateString('es-AR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}
