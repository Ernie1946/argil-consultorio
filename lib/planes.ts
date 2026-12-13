// Precios públicos (IVA incluido). Los cobros reales los define Stripe con sus "precios";
// si cambias aquí, cambia también en Stripe.
export const PLANES = {
  mensual: { nombre: 'Mensual', precio: 199, periodo: 'mes', nota: 'Cancela cuando quieras' },
  anual: { nombre: 'Anual', precio: 1990, periodo: 'año', nota: 'Equivale a 10 meses: 2 meses gratis' },
} as const
export const DIAS_PRUEBA = 30
export const pesos = (n: number) => `$${n.toLocaleString('es-MX')}`
