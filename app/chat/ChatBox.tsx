"use client";
import { useState } from "react";
import Link from "next/link";
import { ATS } from "@/lib/at-data";

type Mensaje = { de: "yo" | "ia"; texto: string };

// Las preguntas que hace el asistente, en orden
const PREGUNTAS = [
  "¡Hola! Soy el asistente de estamoscercaIA. ¿Qué necesitás? (por ejemplo: turno con el cardiólogo, análisis de sangre, estudios)",
  "¿Para qué día es?",
  "¿A qué hora?",
  "¿En qué hospital o centro médico?",
];

export default function ChatBox() {
  const [mensajes, setMensajes] = useState<Mensaje[]>([{ de: "ia", texto: PREGUNTAS[0] }]);
  const [texto, setTexto] = useState("");
  const [respuestas, setRespuestas] = useState<string[]>([]);

  // Cuando ya respondió todo, mostramos los acompañantes
  const terminado = respuestas.length === PREGUNTAS.length;

  function enviar() {
    if (!texto.trim() || terminado) return;

    const nuevasRespuestas = [...respuestas, texto];
    const nuevos: Mensaje[] = [...mensajes, { de: "yo", texto }];

    if (nuevasRespuestas.length < PREGUNTAS.length) {
      nuevos.push({ de: "ia", texto: PREGUNTAS[nuevasRespuestas.length] });
    } else {
      // ============================================================
      // TODO (compañero): acá va la IA real.
      // Mandar nuevasRespuestas a /api/match y mostrar los acompañantes
      // que devuelva, con el motivo de cada uno.
      // Por ahora se muestran todos los de la lista.
      // ============================================================
      nuevos.push({
        de: "ia",
        texto: "¡Listo! Con estos datos busqué los acompañantes más adecuados de tu zona. Elegí con quién querés ir:",
      });
    }

    setMensajes(nuevos);
    setRespuestas(nuevasRespuestas);
    setTexto("");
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

      {terminado && (
        <div>
          <div className="resumen">
            <p><b>Tu pedido:</b> {respuestas[0]} · {respuestas[1]} · {respuestas[2]} · {respuestas[3]}</p>
          </div>
          {ATS.map((a) => (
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
                <Link href={`/at/${a.id}`} className="enlace">Ver perfil</Link>
                <Link href={`/seguimiento?at=${a.id}`} className="boton-chico">Elegir</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}