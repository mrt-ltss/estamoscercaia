"use client";
import { useState } from "react";
import Link from "next/link";
import { ATS } from "@/lib/at-data";

type Mensaje = { de: "yo" | "ia"; texto: string };
type Recomendacion = { id: string; puntaje: number; motivo: string };

// Las preguntas que hace el asistente, en orden
const PREGUNTAS = [
  "¡Hola! Soy el asistente de EstamosCercaIA. ¿Qué necesitás? (por ejemplo: turno con el cardiólogo, análisis de sangre, estudios)",
  "¿Para qué día es?",
  "¿A qué hora?",
  "¿En qué hospital o centro médico?",
  "¿En qué localidad o barrio estás? Así buscamos acompañantes cerca tuyo.",
];

export default function ChatBox() {
  const [mensajes, setMensajes] = useState<Mensaje[]>([{ de: "ia", texto: PREGUNTAS[0] }]);
  const [texto, setTexto] = useState("");
  const [respuestas, setRespuestas] = useState<string[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [recomendaciones, setRecomendaciones] = useState<Recomendacion[] | null>(null);

  const terminado = respuestas.length === PREGUNTAS.length;

  async function enviar() {
    if (!texto.trim() || terminado) return;

    const nuevasRespuestas = [...respuestas, texto];
    const nuevos: Mensaje[] = [...mensajes, { de: "yo", texto }];

    if (nuevasRespuestas.length < PREGUNTAS.length) {
      nuevos.push({ de: "ia", texto: PREGUNTAS[nuevasRespuestas.length] });
      setMensajes(nuevos);
      setRespuestas(nuevasRespuestas);
      setTexto("");
      return;
    }

    // Última respuesta: le pedimos a la IA el matching
    nuevos.push({ de: "ia", texto: "Buscando los acompañantes más adecuados para vos..." });
    setMensajes(nuevos);
    setRespuestas(nuevasRespuestas);
    setTexto("");
    setBuscando(true);

    const [necesidad, dia, hora, lugar, zona] = nuevasRespuestas;
    let lista: Recomendacion[] = [];
    try {
      const res = await fetch("/api/matching", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ necesidad, dia, hora, lugar, zona }),
      });
      const datos = await res.json();
      lista = datos.recomendaciones ?? [];
    } catch {
      // Si falla la red, mostramos todos igual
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
            ? "¡Listo! Estos son los acompañantes que mejor se ajustan a tu pedido. Elegí con quién querés ir:"
            : "No encontré acompañantes disponibles para ese día y horario. Probá con otro horario.",
      },
    ]);
  }

  return (
    <div className="chat">
      <div className="mensajes">
        {mensajes.map((m, i) => (
          <div key={i} className={m.de === "yo" ? "burbuja yo" : "burbuja ia"}>
            {m.texto}
          </div>
        ))}
      </div>

      {!terminado && (
        <div className="fila">
          <input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && enviar()}
            placeholder="Escribí tu respuesta..."
          />
          <button className="boton" onClick={enviar}>Enviar</button>
        </div>
      )}

      {terminado && !buscando && recomendaciones && (
        <div>
          <div className="resumen">
            <p><b>Tu pedido:</b> {respuestas.join(" · ")}</p>
          </div>
          {recomendaciones.map((r) => {
            const a = ATS.find((x) => x.id === r.id);
            if (!a) return null;
            return (
              <div key={a.id} className="at-card">
                <div className="avatar">{a.nombre[0]}</div>
                <div className="at-info">
                  <h3>{a.nombre} <span className="sello">✔ Verificado/a</span></h3>
                  <p>{a.zona} · {a.experiencia} años de experiencia</p>
                  <div className="etiquetas">
                    {a.especialidades.map((e) => (
                      <span key={e} className="etiqueta">{e}</span>
                    ))}
                  </div>
                  {r.motivo && <p className="motivo">✨ {r.motivo}</p>}
                  <Link href={`/at/${a.id}`} className="enlace">Ver perfil</Link>
                  <Link href={`/seguimiento?at=${a.id}`} className="boton-chico">Elegir</Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
