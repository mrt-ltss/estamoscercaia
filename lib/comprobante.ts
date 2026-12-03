// Datos del comprobante de atención de la DEMO (ficticios), calculados a partir del pedido.
// Lo usan el comprobante, el PDF para compartir y el portal de estudios.
import { buscarAT, coordenadas } from "./at-data";
import { fechaLarga } from "./fechas";
import type { Pedido } from "./pedidos";

// Tarifas de EJEMPLO de la demo (pesos argentinos)
const TARIFA_HORA = 9500;
const TARIFA_KM = 650;
const CARGO_SERVICIO = 2000;

// Según lo que se pidió: qué servicio fue y qué tipo de profesional atendió
export function servicio(necesidad: string) {
  const n = necesidad.toLowerCase();
  if (n.includes("sangre") || n.includes("análisis") || n.includes("analisis") || n.includes("laboratorio"))
    return { practica: "Extracción de sangre y análisis clínicos", especialidad: "Bioquímica", horas: 2, resultados: "Resultados en 48 a 72 h hábiles en el portal del laboratorio." };
  if (n.includes("sedación") || n.includes("sedacion"))
    return { practica: "Estudio con sedación", especialidad: "Gastroenterología", horas: 4, resultados: "Informe del estudio en 5 días hábiles. Reposo de 12 h indicado por el centro." };
  if (n.includes("imágenes") || n.includes("imagenes") || n.includes("ecograf") || n.includes("resonancia"))
    return { practica: "Estudio por imágenes", especialidad: "Diagnóstico por imágenes", horas: 2, resultados: "Imágenes e informe en 72 h hábiles en el portal del centro médico." };
  if (n.includes("diálisis") || n.includes("dialisis"))
    return { practica: "Sesión de hemodiálisis", especialidad: "Nefrología", horas: 5, resultados: "Próxima sesión según el plan del servicio de nefrología." };
  if (n.includes("rehabilit") || n.includes("kinesio"))
    return { practica: "Sesión de rehabilitación / kinesiología", especialidad: "Kinesiología", horas: 2, resultados: "Plan de ejercicios entregado en el centro." };
  if (n.includes("postoperatorio"))
    return { practica: "Control postoperatorio", especialidad: "Cirugía general", horas: 2, resultados: "Próximo control indicado en la orden del cirujano." };
  if (n.includes("salud mental"))
    return { practica: "Consulta de salud mental", especialidad: "Psiquiatría", horas: 2, resultados: "Indicaciones entregadas por el profesional en la consulta." };
  if (n.includes("guardia") || n.includes("urgencia"))
    return { practica: "Atención en guardia", especialidad: "Emergentología", horas: 4, resultados: "Epicrisis de la guardia entregada al alta." };
  if (n.includes("pami") || n.includes("trámite") || n.includes("tramite") || n.includes("obra social"))
    return { practica: "Gestión administrativa (PAMI / obra social)", especialidad: "Atención al afiliado", horas: 2, resultados: "Constancia del trámite entregada por la agencia." };
  // Si nombró una especialidad, el profesional es de esa especialidad
  const especialidades: [string, string][] = [
    ["traumat", "Traumatología"], ["cardio", "Cardiología"], ["dermat", "Dermatología"], ["oftalm", "Oftalmología"],
    ["ginec", "Ginecología"], ["pediat", "Pediatría"], ["neurol", "Neurología"], ["oncol", "Oncología"],
    ["odont", "Odontología"], ["urolog", "Urología"], ["endocrin", "Endocrinología"], ["otorrino", "Otorrinolaringología"],
  ];
  const encontrada = especialidades.find(([clave]) => n.includes(clave));
  if (encontrada) return { practica: necesidad, especialidad: encontrada[1], horas: 2, resultados: "Indicaciones y próximos pasos entregados por el profesional en la consulta." };
  return { practica: necesidad || "Consulta médica", especialidad: "Clínica médica", horas: 2, resultados: "Indicaciones entregadas por el profesional en la consulta." };
}

// Nombres de profesionales de ejemplo (ficticios)
export const PROFESIONALES = ["Dra. Laura Méndez", "Dr. Martín Ríos", "Dra. Sofía Paredes", "Dr. Pablo Quiroga", "Dra. Valeria Sosa", "Dr. Andrés Molina"];

export function sumarHoras(hora: string, horas: number) {
  const [h, m] = hora.split(":").map(Number);
  const total = h * 60 + m + horas * 60;
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function distanciaKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = 6371, dLat = ((b.lat - a.lat) * Math.PI) / 180, dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(x));
}

export const pesos = (n: number) => n.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });


// Tipo de estudio que se ve en el portal
export function tipoDeEstudio(practica: string): "imagen" | "laboratorio" | "informe" {
  const p = practica.toLowerCase();
  if (p.includes("imágenes") || p.includes("imagenes")) return "imagen";
  if (p.includes("análisis") || p.includes("analisis") || p.includes("sangre")) return "laboratorio";
  return "informe";
}

export function datosComprobante(pedido: Pedido) {
  const at = buscarAT(pedido.atId)!;
  const s = servicio(pedido.necesidad);
  const semilla = [...pedido.id].reduce((a, c) => a + c.charCodeAt(0), 0);
  const profesional = PROFESIONALES[semilla % PROFESIONALES.length];
  const inicio = sumarHoras(pedido.hora, -0.5); // te pasa a buscar 30 min antes
  const fin = sumarHoras(pedido.hora, s.horas - 0.5);
  const km = Math.max(
    3,
    Math.round(distanciaKm(coordenadas(at.zona), coordenadas(pedido.zona)) + distanciaKm(coordenadas(pedido.zona), coordenadas(pedido.lugar))) * 2
  );
  const items = [
    { concepto: `Acompañamiento (${s.horas} h × ${pesos(TARIFA_HORA)})`, monto: s.horas * TARIFA_HORA },
    { concepto: `Traslado ida y vuelta (${km} km × ${pesos(TARIFA_KM)})`, monto: km * TARIFA_KM },
    { concepto: "Cargo de servicio EstamosCercaIA", monto: CARGO_SERVICIO },
  ];
  const total = items.reduce((a, i) => a + i.monto, 0);
  const registro = [
    { hora: inicio, texto: `${at.nombre.split(" ")[0]} pasó a buscar al paciente por ${pedido.zona}.` },
    { hora: pedido.hora, texto: `Ingreso a ${pedido.lugar} y presentación de DNI, credencial y orden médica.` },
    { hora: sumarHoras(pedido.hora, s.horas - 1.5), texto: `Fin de la práctica: ${s.practica.toLowerCase()}.` },
    { hora: fin, texto: "Regreso al domicilio. Aviso enviado a la familia." },
  ];
  return {
    numero: `EC-${pedido.id}`,
    at,
    s,
    profesional,
    inicio,
    fin,
    km,
    items,
    total,
    registro,
    fecha: fechaLarga(pedido.fecha),
    estudio: tipoDeEstudio(s.practica),
  };
}

// Enlace al chat con el profesional (canal administrativo del centro médico)
export function enlaceProfesional(nombre: string, especialidad: string, centro: string) {
  return `/mensajes?${new URLSearchParams({ prof: nombre, esp: especialidad, centro })}`;
}
