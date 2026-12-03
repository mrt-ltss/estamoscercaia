"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { buscarAT, telefonoLaboral } from "@/lib/at-data";
import { obtenerSesion, type Sesion } from "@/lib/auth";
import { enviarMensaje, mensajesChat, responderAutomatico, responderProfesional, type MensajeChat } from "@/lib/pedidos";
import FotoAT from "@/app/components/FotoAT";

const SUGERENCIAS_PROFESIONAL = [
  "¿Ya están mis resultados?",
  "¿Cuándo tengo que volver a control?",
  "¿Me pueden renovar la receta?",
];

const SUGERENCIAS = [
  "¿Qué documentación tengo que llevar?",
  "¿A qué hora pasás a buscarme?",
  "Uso silla de ruedas, ¿hay algún problema?",
  "¿Tengo que ir en ayunas?",
];

export default function Mensajes() {
  const router = useRouter();
  const parametros = useSearchParams();
  const at = buscarAT(parametros.get("at") ?? "");
  // Chat con un profesional del centro médico (desde el comprobante)
  const prof = parametros.get("prof");
  const especialidad = parametros.get("esp") ?? "";
  const centro = parametros.get("centro") ?? "";
  const contacto = prof ? `prof:${prof}` : at?.id ?? "";
  const [sesion, setSesion] = useState<Sesion | null>(null);
  const [lista, setLista] = useState<MensajeChat[]>([]);
  const [texto, setTexto] = useState("");
  const [escribiendo, setEscribiendo] = useState(false);
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const s = obtenerSesion();
    if (!s) {
      router.replace("/login");
      return;
    }
    /* eslint-disable react-hooks/set-state-in-effect -- datos guardados en el navegador */
    setSesion(s);
    if (contacto) setLista(mensajesChat(s.email, contacto));
    /* eslint-enable react-hooks/set-state-in-effect */
    campo.current?.focus();
  }, [contacto, router]);

  if (!at && !prof) return <p className="formulario">No encontramos ese contacto.</p>;
  const nombre = prof ?? at!.nombre.split(" ")[0];

  function enviar(e?: React.FormEvent, contenido = texto) {
    e?.preventDefault();
    if (!sesion || !contacto || !contenido.trim()) return;
    setLista(enviarMensaje(sesion.email, contacto, contenido.trim()));
    setTexto("");
    setEscribiendo(true);
    campo.current?.focus();
    // Respuesta simulada a los pocos segundos
    setTimeout(() => {
      setLista(
        prof
          ? responderProfesional(sesion.email, contacto, prof, contenido)
          : responderAutomatico(sesion.email, contacto, contenido)
      );
      setEscribiendo(false);
    }, 1800);
  }

  return (
    <section className="formulario">
      {prof ? (
        <div className="seguimiento-cabecera">
          <div className="perfil-inicial chico" aria-hidden="true">{prof.replace(/^Dra?\. /, "")[0]}</div>
          <div>
            <h2>Chat con {prof}</h2>
            <p className="subtitulo-chico">{especialidad} · {centro} · Canal administrativo del centro médico</p>
          </div>
        </div>
      ) : (
        <div className="seguimiento-cabecera">
          <a href={`/at/${at!.id}`} target="_blank" rel="noopener" aria-label={`Ver perfil de ${at!.nombre} (pestaña nueva)`}>
            <FotoAT at={at!} className="avatar-img" />
          </a>
          <div>
            <h2>Chat con {at!.nombre}</h2>
            <p className="subtitulo-chico">Canal laboral de EstamosCercaIA · 📞 {telefonoLaboral(at!)}</p>
          </div>
        </div>
      )}

      <div className="mensajes" aria-live="polite">
        <div className="burbuja ia">
          {prof
            ? `Hola, te escribe el equipo de ${prof}. Podés consultar por tus resultados, turnos de control o recetas. Por este canal no se evalúan síntomas.`
            : `Hola, soy ${nombre}. Por acá podés consultarme qué documentación llevar, a qué hora paso a buscarte o cualquier cuidado especial para el encuentro.`}
        </div>
        {lista.map((m, i) => (
          <div key={i} className={m.de === "yo" ? "burbuja yo" : "burbuja ia"}>{m.texto}</div>
        ))}
        {escribiendo && <div className="burbuja ia escribiendo">{nombre} está escribiendo…</div>}
      </div>

      <div className="sugerencias">
        {(prof ? SUGERENCIAS_PROFESIONAL : SUGERENCIAS).map((s) => (
          <button key={s} type="button" className="etiqueta boton-sugerencia" onClick={() => enviar(undefined, s)}>{s}</button>
        ))}
      </div>

      <form className="fila" onSubmit={enviar}>
        <label htmlFor="mensaje" className="solo-lectores">Mensaje</label>
        <input id="mensaje" ref={campo} className="campo-chat" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={`Escribile a ${nombre} y apretá Enter`} autoComplete="off" enterKeyHint="send" />
        <button type="submit" className="boton" disabled={!texto.trim()}>Enviar</button>
      </form>
      <p className="nota">
        {prof
          ? "En la demo las respuestas son automáticas. En la app real, este canal lo atiende la secretaría del centro médico."
          : "En la demo las respuestas son automáticas. En la app real, el chat y la línea telefónica son laborales y quedan registrados por la empresa: nunca se comparten números personales."}
      </p>
    </section>
  );
}
