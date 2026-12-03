"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ATS, CENTROS_MEDICOS, LOCALIDADES, NECESIDADES } from "@/lib/at-data";
import { obtenerSesion, textoCondiciones, type Sesion } from "@/lib/auth";
import { crearPedido } from "@/lib/pedidos";
import { calcularEdad, fechaLarga, hoyISO } from "@/lib/fechas";
import FotoAT from "@/app/components/FotoAT";

type Mensaje = { de: "yo" | "ia"; texto: string };
type Recomendacion = { id: string; puntaje: number; motivo: string };

// Cómo se responde cada pregunta:
// "opciones" = caja de texto + desplegable al costado; "fecha" = calendario; "hora" = reloj
type Pregunta = {
  clave: "necesidad" | "dia" | "hora" | "lugar" | "zona";
  texto: string;
  tipo: "opciones" | "fecha" | "hora";
  opciones?: string[];
};

export default function ChatBox() {
  const router = useRouter();
  const [preguntas, setPreguntas] = useState<Pregunta[]>([]);
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [valor, setValor] = useState("");
  const [respuestas, setRespuestas] = useState<string[]>([]); // valores crudos (fecha ISO, hora HH:MM, etc.)
  const [edad, setEdad] = useState<number | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [recomendaciones, setRecomendaciones] = useState<Recomendacion[] | null>(null);
  const [sesion, setSesion] = useState<Sesion | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  const [usada, setUsada] = useState(false); // true cuando ya se eligió acompañante con esta consulta

  // Para usar el chat hay que haber ingresado
  useEffect(() => {
    const sesion = obtenerSesion();
    if (!sesion) {
      router.replace("/login");
      return;
    }
    /* eslint-disable-next-line react-hooks/set-state-in-effect -- la sesión solo existe en el navegador */
    setSesion(sesion);
    const nombre = sesion.nombre.split(" ")[0];
    // La localidad registrada aparece primera en la lista
    const localidades = [
      sesion.localidad,
      ...LOCALIDADES.map((l) => l.nombre).filter((l) => l.toLowerCase() !== sesion.localidad.toLowerCase()),
    ].filter(Boolean);

    const lista: Pregunta[] = [
      {
        clave: "necesidad",
        texto: `¡Hola, ${nombre}! Soy el asistente de EstamosCercaIA. ¿Qué necesitás? Escribilo o elegí una opción de la lista.`,
        tipo: "opciones",
        opciones: NECESIDADES,
      },
      { clave: "dia", texto: "¿Para qué día es? Elegilo en el calendario.", tipo: "fecha" },
      { clave: "hora", texto: "¿A qué hora? Marcala en el reloj.", tipo: "hora" },
      { clave: "lugar", texto: "¿En qué hospital o centro médico?", tipo: "opciones", opciones: CENTROS_MEDICOS },
      {
        clave: "zona",
        texto: "¿En qué localidad estás? Así buscamos acompañantes cerca tuyo.",
        tipo: "opciones",
        opciones: localidades,
      },
    ];
    /* eslint-disable react-hooks/set-state-in-effect -- la sesión solo se puede leer en el navegador */
    setEdad(sesion.fechaNacimiento ? calcularEdad(sesion.fechaNacimiento) : null);
    setPreguntas(lista);

    // "Pedir acompañante" abre /chat?nuevo=1: empieza de cero.
    // Si en cambio volvés con la flecha "atrás", se recupera la conversación anterior.
    // Solo se empieza de cero si la conversación anterior ya terminó en un pedido;
    // si estabas a mitad de completar, se recupera tal cual.
    if (new URLSearchParams(window.location.search).has("nuevo")) {
      if (leerConversacion(sesion.email)?.usada) borrarConversacion(sesion.email);
      router.replace("/chat");
    }
    const guardada = leerConversacion(sesion.email);
    if (guardada) {
      setMensajes(guardada.mensajes);
      setRespuestas(guardada.respuestas);
      setRecomendaciones(guardada.recomendaciones);
      setUsada(!!guardada.usada);
    } else {
      setMensajes([{ de: "ia", texto: lista[0].texto }]);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [router]);

  // Guarda la conversación cada vez que cambia (dura mientras la pestaña esté abierta)
  useEffect(() => {
    if (!sesion || mensajes.length === 0) return;
    guardarConversacion(sesion.email, { mensajes, respuestas, recomendaciones, usada });
  }, [sesion, mensajes, respuestas, recomendaciones, usada]);

  // La caja queda seleccionada, lista para escribir, al entrar y después de cada envío
  useEffect(() => {
    campo.current?.focus();
  }, [respuestas.length, preguntas.length]);

  if (preguntas.length === 0) return <p className="subtitulo-chico">Cargando…</p>;

  const terminado = respuestas.length === preguntas.length;
  const actual = preguntas[respuestas.length];

  // Cómo se muestra cada respuesta en la burbuja
  function mostrar(p: Pregunta, v: string) {
    if (p.tipo === "fecha") return fechaLarga(v);
    if (p.tipo === "hora") return `${v} hs`;
    return v;
  }

  async function enviar(e?: React.FormEvent) {
    e?.preventDefault();
    if (!valor.trim() || terminado) return;

    const nuevas = [...respuestas, valor.trim()];
    const nuevos: Mensaje[] = [...mensajes, { de: "yo", texto: mostrar(actual, valor.trim()) }];
    setValor("");

    if (nuevas.length < preguntas.length) {
      nuevos.push({ de: "ia", texto: preguntas[nuevas.length].texto });
      setMensajes(nuevos);
      setRespuestas(nuevas);
      return;
    }

    // Última respuesta: le pedimos a la IA el matching
    nuevos.push({ de: "ia", texto: "Buscando los acompañantes más adecuados para vos..." });
    setMensajes(nuevos);
    setRespuestas(nuevas);
    setBuscando(true);

    const [necesidad, dia, hora, lugar, zona] = nuevas;
    let lista: Recomendacion[] = [];
    try {
      const res = await fetch("/api/matching", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // La IA recibe el día escrito ("martes 8 de diciembre") para cruzarlo con los horarios
        body: JSON.stringify({
          necesidad,
          dia: fechaLarga(dia),
          hora,
          lugar,
          zona,
          edad,
          condicion: sesion ? textoCondiciones(sesion) : "",
        }),
      });
      const datos = await res.json();
      lista = datos.recomendaciones ?? [];
    } catch {
      lista = ATS.map((a) => ({ id: a.id, puntaje: 0, motivo: "" }));
    }

    setRecomendaciones(lista);
    setBuscando(false);
    setMensajes((prev) => [
      ...prev,
      {
        de: "ia",
        texto:
          lista.length > 0
            ? "¡Listo! Estos son los acompañantes que mejor se ajustan a tu pedido. Tocá la foto o el nombre para ver su perfil."
            : "No encontré acompañantes disponibles para ese día y horario. Probá con otro horario.",
      },
    ]);
  }

  const [necesidad, dia, hora, lugar, zona] = respuestas;

  // Cada "Elegir" crea un pedido NUEVO, con su propia línea de tiempo
  function elegir(atId: string) {
    if (!sesion) return;
    const pedido = crearPedido({ email: sesion.email, atId, necesidad, fecha: dia, hora, lugar, zona });
    setUsada(true);
    guardarConversacion(sesion.email, { mensajes, respuestas, recomendaciones, usada: true });
    router.push(`/seguimiento?id=${pedido.id}`);
  }

  function nuevaConsulta() {
    if (sesion) borrarConversacion(sesion.email);
    setRespuestas([]);
    setRecomendaciones(null);
    setUsada(false);
    setValor("");
    setMensajes([{ de: "ia", texto: preguntas[0].texto }]);
  }

  // Vuelve a la pregunta anterior y deja su respuesta lista para corregir
  function volverAtras() {
    if (respuestas.length === 0 || buscando) return;
    const anterior = respuestas[respuestas.length - 1];
    const sinUltima = respuestas.slice(0, -1);
    // Saca los mensajes desde la última respuesta del usuario en adelante
    const ultimoYo = mensajes.map((m) => m.de).lastIndexOf("yo");
    setMensajes(mensajes.slice(0, ultimoYo));
    setRespuestas(sinUltima);
    setRecomendaciones(null);
    setUsada(false);
    setValor(anterior);
  }

  return (
    <div className="chat">
      <div className="mensajes" aria-live="polite">
        {mensajes.map((m, i) => (
          <div key={i} className={m.de === "yo" ? "burbuja yo" : "burbuja ia"}>
            {m.texto}
          </div>
        ))}
      </div>

      {!terminado && actual && (
        <form className="fila" onSubmit={enviar}>
          {actual.tipo === "opciones" && (
            <>
              <label htmlFor="opciones" className="solo-lectores">Opciones sugeridas</label>
              <select
                id="opciones"
                className="selector"
                value=""
                onChange={(e) => {
                  setValor(e.target.value);
                  campo.current?.focus();
                }}
              >
                <option value="" disabled>Opciones ▾</option>
                {actual.opciones?.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
              <label htmlFor="respuesta" className="solo-lectores">Tu respuesta</label>
              <input
                id="respuesta"
                ref={campo}
                className="campo-chat"
                value={valor}
                onChange={(e) => setValor(e.target.value)}
                placeholder="Escribí tu respuesta y apretá Enter"
                autoComplete="off"
                enterKeyHint="send"
              />
            </>
          )}

          {actual.tipo === "fecha" && (
            <>
              <label htmlFor="fecha" className="solo-lectores">Día del turno</label>
              <input id="fecha" ref={campo} className="campo-chat" type="date" required min={hoyISO()} value={valor} onChange={(e) => setValor(e.target.value)} />
            </>
          )}

          {actual.tipo === "hora" && (
            <>
              <label htmlFor="hora" className="solo-lectores">Hora del turno</label>
              <input id="hora" ref={campo} className="campo-chat" type="time" required step={900} value={valor} onChange={(e) => setValor(e.target.value)} />
            </>
          )}

          <button type="submit" className="boton" disabled={!valor.trim()}>Enviar</button>
        </form>
      )}

      {!terminado && respuestas.length > 0 && (
        <div className="chat-controles">
          <button type="button" className="enlace boton-texto" onClick={volverAtras}>↩ Volver a la pregunta anterior</button>
          <button type="button" className="enlace boton-texto" onClick={nuevaConsulta}>↺ Reformular consulta</button>
        </div>
      )}

      {terminado && !buscando && recomendaciones && (
        <div>
          <div className="resumen">
            <p>
              <b>Tu pedido:</b> {necesidad} · {fechaLarga(dia)} · {hora} hs · {lugar} · {zona}
            </p>
          </div>
          <div className="chat-controles">
            <button type="button" className="enlace boton-texto" onClick={volverAtras}>↩ Cambiar la última respuesta</button>
            <button type="button" className="enlace boton-texto" onClick={nuevaConsulta}>↺ Reformular consulta</button>
          </div>
          {recomendaciones.map((r) => {
            const a = ATS.find((x) => x.id === r.id);
            if (!a) return null;
            return (
              <div key={a.id} className="at-card">
                <a href={`/at/${a.id}`} target="_blank" rel="noopener" aria-label={`Ver perfil de ${a.nombre} (pestaña nueva)`}>
                  <FotoAT at={a} className="avatar-img" />
                </a>
                <div className="at-info">
                  <h3>
                    <a href={`/at/${a.id}`} target="_blank" rel="noopener" className="nombre-link">{a.nombre}</a>{" "}
                    <span className="sello">✔ Verificado/a</span>
                  </h3>
                  <p>
                    {a.zona} · {a.experiencia} {a.experiencia === 1 ? "año" : "años"} de experiencia · ★{" "}
                    {a.estadisticas.calificacion.toFixed(1)}
                  </p>
                  <div className="etiquetas">
                    {a.especialidades.map((e) => (
                      <span key={e} className="etiqueta">{e}</span>
                    ))}
                  </div>
                  {r.motivo && <p className="motivo">✨ {r.motivo}</p>}
                  <a href={`/at/${a.id}`} target="_blank" rel="noopener" className="enlace">Ver perfil ↗</a>
                  <button type="button" className="boton-chico" onClick={() => elegir(a.id)}>Elegir</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---- Conversación guardada en sessionStorage (se borra al cerrar la pestaña) ----
type Conversacion = { mensajes: Mensaje[]; respuestas: string[]; recomendaciones: Recomendacion[] | null; usada?: boolean };

function leerConversacion(email: string): Conversacion | null {
  try {
    const t = sessionStorage.getItem(`ec_chat_${email}`);
    return t ? (JSON.parse(t) as Conversacion) : null;
  } catch {
    return null;
  }
}
function guardarConversacion(email: string, c: Conversacion) {
  try {
    sessionStorage.setItem(`ec_chat_${email}`, JSON.stringify(c));
  } catch {}
}
function borrarConversacion(email: string) {
  try {
    sessionStorage.removeItem(`ec_chat_${email}`);
  } catch {}
}
