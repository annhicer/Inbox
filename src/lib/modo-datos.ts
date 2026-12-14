/**
 * Interruptor demo/real de TODOS los datos que vienen de SIBOX (rastreo, sucursales, código postal…).
 * Por defecto es **demo**: datos simulados con la forma real de la API, así el sitio y las previews
 * funcionan aunque SIBOX no sea alcanzable. Con `NEXT_PUBLIC_SIBOX_REAL=1` se usa el BFF (`/api/*`).
 *
 * Es un interruptor de comportamiento, NO un secreto: por eso puede ser `NEXT_PUBLIC_*` (las
 * credenciales de SIBOX jamás lo son). Next lo sustituye al compilar, así que el servidor y el
 * navegador siempre coinciden (no hay diferencia de hidratación). Se lee en cada llamada y no al
 * cargar el módulo para poder probarlo.
 */
export function siboxEsDemo(): boolean {
  return process.env.NEXT_PUBLIC_SIBOX_REAL !== "1";
}
