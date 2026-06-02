export function generarLinkWhatsApp(telefono: string, mensaje: string): string {
  // Normalizar: quitar +, espacios, guiones y paréntesis
  const tel = telefono.replace(/[\s+\-()]/g, '')
  return `https://wa.me/${tel}?text=${encodeURIComponent(mensaje)}`
}

export function generarMensajeTurno({
  nombre,
  fecha,
  hora,
  servicio,
  costo,
}: {
  nombre: string
  fecha: string
  hora: string
  servicio: string
  costo?: number | null
}): string {
  const costoStr = costo ? `$${costo.toLocaleString('es-AR')}` : 'a consultar'
  return `Hola ${nombre}! 👋\nTe confirmamos tu turno en la peluquería:\n\n📅 Fecha: ${fecha}\n🕐 Hora: ${hora}\n✂️ Servicio: ${servicio}\n💰 Costo: ${costoStr}\n\n¡Te esperamos! Cualquier consulta escribinos. 😊`
}
