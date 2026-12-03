"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { buscarAT } from "@/lib/at-data";
import { fechaLarga } from "@/lib/fechas";
import { obtenerSesion } from "@/lib/auth";
import {
  MS_POR_PASO,
  PASOS,
  actualizarPedido,
  calificar,
  cancelarPedido,
  escucharPedidos,
  obtenerPedido,
  pasoActual,
  type Pedido,
} from "@/lib/pedidos";
import FotoAT from "@/app/components/FotoAT";
import Estrellas from "@/app/components/Estrellas";

const MOTIVOS = [
  "Cambié la fecha u hora del turno",
  "Ya no necesito el acompañamiento",
  "Conseguí a alguien que me acompañe",
  "El/la acompañante me canceló",
  "Otro motivo",
];
const MOTIVO_RECLAMO = "El/la acompañante me canceló";
const ESPERA_COMPROBANTE_MS = 6000; // en la demo el comprobante "llega" a los pocos segundos

export default function Seguimiento({ id }: { id: string }) {
  const router = useRouter();
  const [pedido, setPedido] = useState<Pedido | null | undefined>(undefined);
  const [ahora, setAhora] = useState(0);
  const [cancelando, setCancelando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [detalle, setDetalle] = useState("");
  const [estrellas, setEstrellas] = useState(0);
  const [nota, setNota] = useState("");

  // Carga el pedido y se mantiene al día
  useEffect(() => {
    if (!obtenerSesion()) {
      router.replace("/login");
      return;
    }
    const cargar = () => setPedido(obtenerPedido(id) ?? null);
    cargar();
    return escucharPedidos(cargar);
  }, [id, router]);

  // Reloj de la simulación
  useEffect(() => {
    const tic = () => setAhora(Date.now());
    tic();
    const t = setInterval(tic, 500);
    return () => clearInterval(t);
  }, []);

  // Cuando la simulación llega al final, el pedido queda finalizado
  const paso = pedido ? pasoActual(pedido, ahora) : 0;
  useEffect(() => {
    if (pedido?.estado === "en_curso" && paso === PASOS.length - 1) actualizarPedido(pedido.id, { estado: "finalizado" });
  }, [pedido, paso]);

  if (pedido === undefined) return <p className="formulario">Cargando…</p>;
  if (pedido === null) {
    return (
      <section className="formulario">
        <h2>No encontramos ese pedido</h2>
        <Link href="/chat?nuevo=1" className="boton">Hacer un pedido</Link>
      </section>
    );
  }

  const at = buscarAT(pedido.atId)!;
  const nombre = at.nombre.split(" ")[0];
  const cancelado = pedido.estado === "cancelado";
  const finalizado = pedido.estado === "finalizado";
  const mapa = `/seguimiento/mapa?${new URLSearchParams({ at: at.id, zona: pedido.zona, lugar: pedido.lugar })}`;
  const finSimulacion = pedido.inicioSimulacion ? pedido.inicioSimulacion + MS_POR_PASO * (PASOS.length - 1) : 0;
  const comprobanteListo = finalizado && ahora - finSimulacion > ESPERA_COMPROBANTE_MS;

  function confirmarCancelacion(e: React.FormEvent) {
    e.preventDefault();
    if (!pedido || !motivo) return;
    cancelarPedido(pedido, motivo, detalle.trim(), motivo === MOTIVO_RECLAMO);
    setCancelando(false);
  }

  function enviarCalificacion(e: React.FormEvent) {
    e.preventDefault();
    const s = obtenerSesion();
    if (!pedido || !s || estrellas === 0) return;
    calificar(pedido, s.nombre.split(" ")[0], estrellas, nota.trim());
  }

  return (
    <section className="formulario">
      <div className="seguimiento-cabecera">
        <a href={`/at/${at.id}`} target="_blank" rel="noopener" aria-label={`Ver perfil de ${at.nombre} (pestaña nueva)`}>
          <FotoAT at={at} className="avatar-img" />
        </a>
        <div>
          <h2>
            Tu acompañante:{" "}
            <a href={`/at/${at.id}`} target="_blank" rel="noopener" className="nombre-link">{at.nombre}</a>
          </h2>
          <p className="subtitulo-chico">
            Pedido {pedido.id} · <a href={`/mensajes?at=${at.id}`} target="_blank" rel="noopener" className="enlace">💬 Escribirle a {nombre}</a>
          </p>
        </div>
      </div>

      {cancelado ? (
        <div className="cancelado">
          <h3>Pedido cancelado</h3>
          <p>Motivo: {pedido.cancelacion?.motivo}</p>
          {pedido.cancelacion?.detalle && <p>“{pedido.cancelacion.detalle}”</p>}
          {pedido.cancelacion?.reclamo && (
            <p className="aviso">📝 Registramos tu reclamo sobre {at.nombre}. El equipo de EstamosCercaIA lo va a revisar.</p>
          )}
          <Link href="/chat?nuevo=1" className="boton">Pedir otro acompañante</Link>
        </div>
      ) : (
        <>
          <div className="linea">
            {PASOS.map((p, i) => (
              <div key={p.titulo} className={i <= paso ? "paso hecho" : "paso"}>
                <div className="punto">{i < paso || finalizado || (i === 0 && paso === 0) ? "✓" : i + 1}</div>
                <div className="paso-texto">
                  <b>{p.titulo}</b>
                  {i === 0 && (
                    <p className="encuentro">
                      📅 {fechaLarga(pedido.fecha)} · 🕒 {pedido.hora} hs · 🏥 {pedido.lugar}
                    </p>
                  )}
                  {i === 1 && i <= paso && (
                    <a href={mapa} target="_blank" rel="noopener" className="enlace-mapa">🗺️ Seguir el recorrido ↗</a>
                  )}
                  {i <= paso && <p className="aviso">📲 Aviso enviado: {nombre} {p.aviso}</p>}
                </div>
              </div>
            ))}
          </div>

          {/* Antes de que salga: se puede cancelar o simular el día del turno */}
          {pedido.estado === "confirmado" && !cancelando && (
            <div className="acciones">
              <button type="button" className="boton" onClick={() => actualizarPedido(pedido.id, { estado: "en_curso", inicioSimulacion: Date.now() })}>
                ▶ Simular el día del turno
              </button>
              <button type="button" className="boton-gris" onClick={() => setCancelando(true)}>Cancelar pedido</button>
            </div>
          )}

          {cancelando && (
            <form className="caja" onSubmit={confirmarCancelacion}>
              <fieldset>
                <legend>¿Por qué cancelás?</legend>
                {MOTIVOS.map((m) => (
                  <label key={m} className="opcion-radio">
                    <input type="radio" name="motivo" value={m} checked={motivo === m} onChange={() => setMotivo(m)} required />
                    {m}
                  </label>
                ))}
              </fieldset>
              {motivo === MOTIVO_RECLAMO && (
                <p className="aviso">Se va a registrar un reclamo sobre <b>{at.nombre}</b>, que te iba a acompañar.</p>
              )}
              <label htmlFor="detalle">Contanos un poco más {motivo === MOTIVO_RECLAMO ? "(obligatorio para el reclamo)" : "(opcional)"}</label>
              <textarea id="detalle" rows={3} maxLength={400} required={motivo === MOTIVO_RECLAMO} value={detalle} onChange={(e) => setDetalle(e.target.value)} />
              <div className="acciones">
                <button type="submit" className="boton">Confirmar cancelación</button>
                <button type="button" className="boton-gris" onClick={() => setCancelando(false)}>Volver</button>
              </div>
            </form>
          )}

          {/* Al terminar: calificación y comprobante */}
          {finalizado && (
            <>
              {pedido.calificacion ? (
                <div className="caja">
                  <h3>Tu opinión</h3>
                  <Estrellas valor={pedido.calificacion.estrellas} />
                  {pedido.calificacion.nota && <p>“{pedido.calificacion.nota}”</p>}
                  <p className="subtitulo-chico">¡Gracias! Se publica en el perfil de {nombre}.</p>
                </div>
              ) : (
                <form className="caja" onSubmit={enviarCalificacion}>
                  <h3>¿Cómo te fue con {nombre}?</h3>
                  <Estrellas valor={estrellas} onCambiar={setEstrellas} />
                  <label htmlFor="nota">Dejale una nota (opcional)</label>
                  <textarea id="nota" rows={3} maxLength={300} value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Ej.: Muy puntual y paciente con mi mamá." />
                  <button type="submit" className="boton" disabled={estrellas === 0}>Enviar calificación</button>
                </form>
              )}

              <div className="caja comprobante-aviso">
                <h3>📄 Comprobante y estudios</h3>
                {comprobanteListo ? (
                  <>
                    <p>
                      Disponible desde el {fechaLarga(pedido.fecha)} · registro de la atención, duración, profesional y montos.
                    </p>
                    <a href={`/comprobante?id=${pedido.id}`} target="_blank" rel="noopener" className="boton-chico">Ver comprobante ↗</a>
                  </>
                ) : (
                  <p className="cargando">⏳ El centro médico está cargando la información de la atención…</p>
                )}
              </div>

              <Link href="/chat?nuevo=1" className="boton">Pedir otro acompañamiento</Link>
            </>
          )}
        </>
      )}

      <p className="nota">
        En esta demo los pasos y los avisos avanzan mucho más rápido que en la realidad. En la app real, tu familia recibe
        cada aviso en el momento en que ocurre.
      </p>
    </section>
  );
}
