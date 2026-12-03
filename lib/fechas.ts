// Utilidades de fechas SIN zona horaria.
// Ojo: new Date("2026-12-08") lo interpreta como medianoche UTC y en Argentina
// puede mostrarse como el día anterior. Por eso armamos la fecha con sus partes.

export function partesDeFecha(iso: string): { anio: number; mes: number; dia: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  return { anio: Number(m[1]), mes: Number(m[2]), dia: Number(m[3]) };
}

// "2026-12-08" -> "martes 8 de diciembre"
export function fechaLarga(iso: string): string {
  const p = partesDeFecha(iso);
  if (!p) return iso;
  const fecha = new Date(p.anio, p.mes - 1, p.dia); // fecha local, sin UTC
  return fecha.toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });
}

// Fecha de hoy en formato AAAA-MM-DD (hora local)
export function hoyISO(restarAnios = 0): string {
  const h = new Date();
  const anio = h.getFullYear() - restarAnios;
  return `${anio}-${String(h.getMonth() + 1).padStart(2, "0")}-${String(h.getDate()).padStart(2, "0")}`;
}

// Edad cumplida a partir de "AAAA-MM-DD"
export function calcularEdad(iso: string): number | null {
  const p = partesDeFecha(iso);
  if (!p) return null;
  const h = new Date();
  let edad = h.getFullYear() - p.anio;
  const yaCumplio = h.getMonth() + 1 > p.mes || (h.getMonth() + 1 === p.mes && h.getDate() >= p.dia);
  if (!yaCumplio) edad--;
  return edad;
}

// "1990-05-01" -> "1 de mayo de 1990" (sin día de la semana, para fechas de nacimiento)
export function fechaConAnio(iso: string): string {
  const p = partesDeFecha(iso);
  if (!p) return iso;
  return new Date(p.anio, p.mes - 1, p.dia).toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" });
}
