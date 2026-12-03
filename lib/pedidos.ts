"use client";
// Pedidos, opiniones, reclamos y mensajes de la DEMO, guardados en el navegador (localStorage).
// En la app real esto viviría en una base de datos.

import { buscarAT } from "./at-data";

export type EstadoPedido = "confirmado" | "en_curso" | "finalizado" | "cancelado";

export type Pedido = {
  id: string;
  email: string; // dueño del pedido
  atId: string;
  necesidad: string;
  fecha: string; // AAAA-MM-DD
  hora: string; // HH:MM
  lugar: string;
  zona: string;
  creado: number;
  estado: EstadoPedido;
  inicioSimulacion?: number; // cuándo arrancó la simulación del día del turno
  calificacion?: { estrellas: number; nota: string; fecha: number };
  cancelacion?: { motivo: string; detalle: string; reclamo: boolean; fecha: number };
};

export type Resena = { atId: string; autor: string; estrellas: number; nota: string; fecha: number };
export type Reclamo = { pedidoId: string; atId: string; email: string; motivo: string; detalle: string; fecha: number };
export type MensajeChat = { de: "yo" | "at"; texto: string; fecha: number };
export type SolicitudCambio = { numero: string; pedidoId: string; campo: string; correcto: string; detalle: string; fecha: number };

const K = { pedidos: "ec_pedidos", resenas: "ec_resenas", reclamos: "ec_reclamos", chats: "ec_chats", cambios: "ec_cambios" };
export const EVENTO_PEDIDOS = "ec-pedidos";

// En la demo cada paso dura unos segundos; en la app real dependería del recorrido real.
export const MS_POR_PASO = 4000;
export const PASOS = [
  { titulo: "Pedido confirmado", aviso: "aceptó tu pedido." },
  { titulo: "En camino", aviso: "salió hacia tu domicilio." },
  { titulo: "Llegó a buscarte", aviso: "llegó a tu domicilio." },
  { titulo: "En el centro médico", aviso: "llegó con vos al centro médico." },
  { titulo: "Turno finalizado", aviso: "terminó el acompañamiento. ¡Todo salió bien!" },
];

function leer<T>(clave: string, porDefecto: T): T {
  try {
    const t = localStorage.getItem(clave);
    return t ? (JSON.parse(t) as T) : porDefecto;
  } catch {
    return porDefecto;
  }
}
function guardar(clave: string, valor: unknown) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch {}
  window.dispatchEvent(new Event(EVENTO_PEDIDOS));
}

// ---------- Pedidos ----------
export function listarPedidos(email: string): Pedido[] {
  return leer<Pedido[]>(K.pedidos, []).filter((p) => p.email === email);
}

export function obtenerPedido(id: string): Pedido | undefined {
  return leer<Pedido[]>(K.pedidos, []).find((p) => p.id === id);
}

export function crearPedido(datos: Omit<Pedido, "id" | "creado" | "estado">): Pedido {
  const pedido: Pedido = {
    ...datos,
    id: `P${Date.now().toString(36).toUpperCase()}`,
    creado: Date.now(),
    estado: "confirmado",
  };
  guardar(K.pedidos, [...leer<Pedido[]>(K.pedidos, []), pedido]);
  return pedido;
}

export function actualizarPedido(id: string, cambios: Partial<Pedido>) {
  const todos = leer<Pedido[]>(K.pedidos, []).map((p) => (p.id === id ? { ...p, ...cambios } : p));
  guardar(K.pedidos, todos);
}

// En qué paso va la simulación (0 = confirmado ... 4 = finalizado)
export function pasoActual(p: Pedido, ahora = Date.now()): number {
  if (p.estado === "finalizado") return PASOS.length - 1;
  if (!p.inicioSimulacion) return 0;
  return Math.min(PASOS.length - 1, Math.max(1, 1 + Math.floor((ahora - p.inicioSimulacion) / MS_POR_PASO)));
}

// ---------- Opiniones ----------
export function calificar(p: Pedido, autor: string, estrellas: number, nota: string) {
  const fecha = Date.now();
  actualizarPedido(p.id, { calificacion: { estrellas, nota, fecha } });
  guardar(K.resenas, [...leer<Resena[]>(K.resenas, []), { atId: p.atId, autor, estrellas, nota, fecha }]);
}

export function ultimasResenas(atId: string, cantidad = 5): Resena[] {
  return leer<Resena[]>(K.resenas, [])
    .filter((r) => r.atId === atId)
    .sort((a, b) => b.fecha - a.fecha)
    .slice(0, cantidad);
}

// ---------- Cancelaciones y reclamos ----------
export function cancelarPedido(p: Pedido, motivo: string, detalle: string, reclamo: boolean) {
  actualizarPedido(p.id, { estado: "cancelado", cancelacion: { motivo, detalle, reclamo, fecha: Date.now() } });
  if (reclamo) {
    guardar(K.reclamos, [
      ...leer<Reclamo[]>(K.reclamos, []),
      { pedidoId: p.id, atId: p.atId, email: p.email, motivo, detalle, fecha: Date.now() },
    ]);
  }
}

export function listarReclamos(email: string): Reclamo[] {
  return leer<Reclamo[]>(K.reclamos, []).filter((r) => r.email === email);
}

// Puntuación como paciente: arranca en 5 y baja con las cancelaciones hechas por el paciente
export function puntuacionPaciente(email: string) {
  const pedidos = listarPedidos(email);
  const finalizados = pedidos.filter((p) => p.estado === "finalizado").length;
  const cancelacionesPropias = pedidos.filter((p) => p.estado === "cancelado" && !p.cancelacion?.reclamo).length;
  const puntaje = Math.max(1, 5 - cancelacionesPropias * 0.3);
  return { puntaje, finalizados, cancelacionesPropias };
}

// ---------- Chat con el acompañante (simulado) ----------
export function mensajesChat(email: string, atId: string): MensajeChat[] {
  return leer<Record<string, MensajeChat[]>>(K.chats, {})[`${email}|${atId}`] ?? [];
}

export function enviarMensaje(email: string, atId: string, texto: string): MensajeChat[] {
  const todos = leer<Record<string, MensajeChat[]>>(K.chats, {});
  const clave = `${email}|${atId}`;
  const lista = [...(todos[clave] ?? []), { de: "yo" as const, texto, fecha: Date.now() }];
  todos[clave] = lista;
  guardar(K.chats, todos);
  return lista;
}

export function responderAutomatico(email: string, atId: string, ultimo: string): MensajeChat[] {
  const at = buscarAT(atId);
  const t = ultimo.toLowerCase();
  let respuesta = `Hola, soy ${at?.nombre.split(" ")[0] ?? "tu acompañante"}. Gracias por escribir: lo consulto y te respondo enseguida. Para algo urgente, llamá a la línea de la empresa.`;
  if (/(ayun|comer|desayun|agua|preparaci)/.test(t))
    respuesta = "El ayuno y la preparación los indica el centro médico en la orden (por ejemplo, para análisis de sangre suelen pedir 8 a 12 h de ayuno). Revisá tu orden o consultalo con el centro; si querés, lo vemos juntos antes del turno.";
  else if (/(document|papel|llevar|orden|dni)/.test(t))
    respuesta = "Para el turno conviene llevar: DNI, credencial de la obra social o PAMI, la orden médica y los estudios anteriores. Si tomás medicación, una lista con las dosis.";
  else if (/(hora|llego|llegar|pas[oa]s? a buscar|temprano)/.test(t))
    respuesta = "Paso a buscarte 30 minutos antes del turno. Te aviso por acá cuando salgo y cuando estoy llegando.";
  else if (/(silla|movilidad|bast[oó]n|andador|escalera)/.test(t))
    respuesta = "Sin problema: tengo experiencia con movilidad reducida. Si hay escaleras o algo a tener en cuenta en tu casa, contame así lo preveo.";
  return agregarRespuesta(email, atId, respuesta);
}

function agregarRespuesta(email: string, contacto: string, texto: string): MensajeChat[] {
  const todos = leer<Record<string, MensajeChat[]>>(K.chats, {});
  const clave = `${email}|${contacto}`;
  const lista = [...(todos[clave] ?? []), { de: "at" as const, texto, fecha: Date.now() }];
  todos[clave] = lista;
  guardar(K.chats, todos);
  return lista;
}

// Respuestas del profesional (canal administrativo del centro médico: no da diagnósticos por chat)
export function responderProfesional(email: string, contacto: string, nombre: string, ultimo: string): MensajeChat[] {
  const t = ultimo.toLowerCase();
  let r = `Hola, te escribe el equipo de ${nombre}. Recibimos tu consulta y te respondemos dentro de las 48 h hábiles.`;
  if (/(resultado|informe|estudio|placa|imagen|an[aá]lisis)/.test(t))
    r = `Tus estudios ya están en el portal del centro. ${nombre} los revisa en el próximo control: pedí turno y llevalos impresos o en el celular.`;
  else if (/(turno|control|cita)/.test(t))
    r = "Podés pedir el turno de control por la mesa de turnos del centro. Si necesitás acompañante, pedilo de nuevo desde EstamosCercaIA.";
  else if (/(dolor|fiebre|mal|urgen|sangr)/.test(t))
    r = "Por este chat no podemos evaluar síntomas. Si te sentís mal, acercate a la guardia o llamá al 107 (SAME) o al servicio de emergencias de tu obra social.";
  else if (/(receta|medicaci|remedio)/.test(t))
    r = "Las recetas se gestionan en consulta. Pedí un turno de control y llevá la lista de la medicación que tomás.";
  return agregarRespuesta(email, contacto, r);
}

// ---------- Solicitudes de cambio en un comprobante ----------
export function solicitarCambio(pedidoId: string, campo: string, correcto: string, detalle: string): SolicitudCambio {
  const solicitud = { numero: `SC-${Date.now().toString(36).toUpperCase()}`, pedidoId, campo, correcto, detalle, fecha: Date.now() };
  guardar(K.cambios, [...leer<SolicitudCambio[]>(K.cambios, []), solicitud]);
  return solicitud;
}

export function cambiosDelPedido(pedidoId: string): SolicitudCambio[] {
  return leer<SolicitudCambio[]>(K.cambios, []).filter((c) => c.pedidoId === pedidoId);
}

export function escucharPedidos(callback: () => void) {
  window.addEventListener(EVENTO_PEDIDOS, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENTO_PEDIDOS, callback);
    window.removeEventListener("storage", callback);
  };
}
