// Convierte errores de la base en mensajes claros. Las reglas del consultorio ya vienen en español.
export function traducirError(mensaje: string): string {
  if (mensaje.includes('paciente_curp_check')) return 'La CURP no tiene un formato válido (18 caracteres).'
  if (mensaje.includes('paciente_fecha_nacimiento_check')) return 'La fecha de nacimiento no es válida.'
  if (mensaje.includes('paciente_tipo_sangre_check')) return 'Tipo de sangre no válido.'
  if (mensaje.includes('equipo_correo_check')) return 'El correo no es válido.'
  if (mensaje.includes('equipo_medico_id_correo_key')) return 'Ese correo ya está en tu equipo.'
  if (mensaje.includes('medico_duracion_min_check')) return 'La duración de la cita debe ser de 10 a 180 minutos.'
  if (mensaje.includes('cita_check')) return 'La hora de fin debe ser después del inicio.'
  if (mensaje.includes('row-level security') || mensaje.includes('permission denied')) return 'No tienes permiso para esta acción.'
  if (mensaje.includes('Invalid login credentials')) return 'Contraseña incorrecta.'
  return mensaje
}
