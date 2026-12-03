"use client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { datosComprobante, enlaceProfesional, pesos } from "@/lib/comprobante";
import { cambiosDelPedido, obtenerPedido, solicitarCambio, type Pedido, type SolicitudCambio } from "@/lib/pedidos";

// jsPDF arma el PDF en el navegador. Se carga desde un CDN solo cuando hace falta.
const JSPDF = "https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js";
type DocPDF = {
  setFont: (f: string, e: string) => void;
  setFontSize: (n: number) => void;
  setTextColor: (r: number, g: number, b: number) => void;
  text: (t: string | string[], x: number, y: number, o?: { align?: string }) => void;
  splitTextToSize: (t: string, w: number) => string[];
  line: (x1: number, y1: number, x2: number, y2: number) => void;
  output: (tipo: "blob") => Blob;
  save: (nombre: string) => void;
};
function cargarJsPDF(): Promise<new () => DocPDF> {
  const w = window as unknown as { jspdf?: { jsPDF: new () => DocPDF } };
  if (w.jspdf) return Promise.resolve(w.jspdf.jsPDF);
  return new Promise((ok, error) => {
    const s = document.createElement("script");
    s.src = JSPDF;
    s.onload = () => ok((window as unknown as { jspdf: { jsPDF: new () => DocPDF } }).jspdf.jsPDF);
    s.onerror = error;
    document.head.appendChild(s);
  });
}

// Qué se puede pedir corregir del comprobante
const CAMPOS = ["Acompañante", "Fecha", "Horario o duración", "Centro médico", "Práctica realizada", "Profesional a cargo", "Montos cobrados", "Otro"];

export default function Comprobante() {
  const id = useSearchParams().get("id") ?? "";
  const [pedido, setPedido] = useState<Pedido | null | undefined>(undefined);
  const [estadoPdf, setEstadoPdf] = useState("");
  const [cambios, setCambios] = useState<SolicitudCambio[]>([]);
  const [campo, setCampo] = useState("");
  const [correcto, setCorrecto] = useState("");
  const [detalle, setDetalle] = useState("");
  const [enviada, setEnviada] = useState<SolicitudCambio | null>(null);
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- los pedidos viven en el navegador */
    setPedido(obtenerPedido(id) ?? null);
    setCambios(cambiosDelPedido(id));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [id]);

  if (pedido === undefined) return <p className="formulario">Cargando…</p>;
  if (!pedido || pedido.estado !== "finalizado") return <p className="formulario">Este comprobante todavía no está disponible.</p>;

  const d = datosComprobante(pedido);
  const chatProfesional = enlaceProfesional(d.profesional, d.s.especialidad, pedido.lugar);

  async function armarPdf(): Promise<{ doc: DocPDF; nombre: string }> {
    const JsPDF = await cargarJsPDF();
    const doc = new JsPDF();
    let y = 20;
    const linea = (t: string, tam = 11, negrita = false) => {
      doc.setFont("helvetica", negrita ? "bold" : "normal");
      doc.setFontSize(tam);
      const partes = doc.splitTextToSize(t, 175);
      doc.text(partes, 18, y);
      y += partes.length * (tam * 0.45) + 2;
    };
    doc.setTextColor(15, 118, 110);
    linea("EstamosCercaIA", 18, true);
    doc.setTextColor(30, 30, 30);
    linea(`Comprobante de atención  N.º ${d.numero}`, 14, true);
    doc.line(18, y, 192, y);
    y += 6;
    linea(`Fecha: ${d.fecha}      Horario: ${d.inicio} a ${d.fin} hs (${d.s.horas} h)`);
    linea(`Centro médico: ${pedido!.lugar}`);
    linea(`Práctica: ${d.s.practica}`);
    linea(`Profesional a cargo: ${d.profesional} (${d.s.especialidad})`);
    linea(`Acompañante: ${d.at.nombre} (verificado/a)`);
    linea(`Retiro y regreso: ${pedido!.zona} - ${pedido!.lugar}`);
    y += 3;
    linea("Registro del acompañamiento", 12, true);
    d.registro.forEach((r) => linea(`${r.hora}  ${r.texto}`));
    y += 3;
    linea("Estudios y devolución", 12, true);
    linea(d.s.resultados);
    y += 3;
    linea("Detalle de cargos", 12, true);
    d.items.forEach((i) => linea(`${i.concepto}:  ${pesos(i.monto)}`));
    linea(`${d.s.practica}: cubierto por tu obra social (lo factura el centro médico)`);
    linea(`TOTAL ABONADO: ${pesos(d.total)}`, 13, true);
    y += 6;
    doc.setTextColor(110, 110, 110);
    linea("Comprobante de ejemplo generado por la demo de EstamosCercaIA: profesionales, montos y datos son ficticios.", 9);
    return { doc, nombre: `comprobante-${d.numero}.pdf` };
  }

  // Compartir: adjunta el PDF en el menú de compartir del dispositivo (WhatsApp, mail, Drive...)
  async function compartir() {
    setEstadoPdf("Generando PDF…");
    try {
      const { doc, nombre } = await armarPdf();
      const archivo = new File([doc.output("blob")], nombre, { type: "application/pdf" });
      if (navigator.canShare?.({ files: [archivo] })) {
        await navigator.share({ files: [archivo], title: `Comprobante ${d.numero}`, text: `Comprobante de atención ${d.numero} · EstamosCercaIA` });
        setEstadoPdf("");
      } else {
        doc.save(nombre);
        setEstadoPdf("Este navegador no permite compartir archivos: descargamos el PDF para que lo envíes desde tu dispositivo.");
      }
    } catch (e) {
      // Cerrar el menú de compartir no es un error
      setEstadoPdf(e instanceof DOMException && e.name === "AbortError" ? "" : "No se pudo generar el PDF. Revisá tu conexión a internet.");
    }
  }

  function abrirCambio() {
    setEnviada(null);
    setCampo("");
    setCorrecto("");
    setDetalle("");
    dialogo.current?.showModal();
  }

  function enviarCambio(e: React.FormEvent) {
    e.preventDefault();
    if (!pedido || !campo) return;
    const s = solicitarCambio(pedido.id, campo, correcto.trim(), detalle.trim());
    setEnviada(s);
    setCambios(cambiosDelPedido(pedido.id));
  }

  return (
    <>
      <article className="ticket" aria-labelledby="titulo-ticket">
        <header className="ticket-cabecera">
          <div>
            <p className="logo">EstamosCercaIA</p>
            <h1 id="titulo-ticket">Comprobante de atención</h1>
          </div>
          <div className="ticket-numero">
            <span>N.º</span> {d.numero}
            <span className="ticket-estado">✔ Finalizado</span>
          </div>
        </header>

        <section className="ticket-grilla">
          <Dato t="Fecha" v={d.fecha} />
          <Dato t="Horario" v={`${d.inicio} a ${d.fin} hs (${d.s.horas} h)`} />
          <Dato t="Centro médico" v={pedido.lugar} />
          <Dato t="Práctica" v={d.s.practica} />
          <Dato t="Profesional a cargo">
            <a href={chatProfesional} target="_blank" rel="noopener" className="nombre-link">{d.profesional}</a> · {d.s.especialidad}
          </Dato>
          <Dato t="Acompañante">
            <a href={`/at/${d.at.id}`} target="_blank" rel="noopener" className="nombre-link">{d.at.nombre}</a> · {d.at.tipo} verificado/a
          </Dato>
          <Dato t="Retiro y regreso" v={`${pedido.zona} ↔ ${pedido.lugar}`} />
          <Dato t="Turno solicitado" v={`${pedido.hora} hs`} />
        </section>

        <h2>Registro del acompañamiento</h2>
        <ol className="ticket-registro">
          {d.registro.map((r) => (
            <li key={r.hora + r.texto}><b>{r.hora}</b> — {r.texto}</li>
          ))}
        </ol>

        <h2>Estudios y devolución</h2>
        <div className="ticket-resultados">
          <p>🧾 {d.s.resultados}</p>
          <a href={`/portal?id=${pedido.id}`} target="_blank" rel="noopener" className="enlace-mapa">
            {d.estudio === "imagen" ? "🩻 Ver imágenes e informe en el portal ↗" : d.estudio === "laboratorio" ? "🧪 Ver resultados en el portal ↗" : "📄 Ver el informe en el portal ↗"}
          </a>
        </div>
        <p className="ticket-chico">
          El acompañante no interpreta resultados ni da indicaciones médicas: ante cualquier duda, consultá con{" "}
          <a href={chatProfesional} target="_blank" rel="noopener" className="enlace-subrayado">{d.profesional}</a>.
        </p>

        <h2>Detalle de cargos</h2>
        <table className="ticket-tabla">
          <tbody>
            {d.items.map((i) => (
              <tr key={i.concepto}><td>{i.concepto}</td><td>{pesos(i.monto)}</td></tr>
            ))}
            <tr className="ticket-cubierto"><td>{d.s.practica} (la factura el centro médico a tu obra social)</td><td>Cubierto</td></tr>
          </tbody>
          <tfoot>
            <tr><td>Total abonado</td><td>{pesos(d.total)}</td></tr>
          </tfoot>
        </table>

        {cambios.length > 0 && (
          <>
            <h2>Solicitudes de cambio</h2>
            <ul className="ticket-registro">
              {cambios.map((c) => (
                <li key={c.numero}>
                  <b>{c.numero}</b> · {c.campo}{c.correcto ? ` → “${c.correcto}”` : ""} · <span className="estado confirmado">En revisión</span>
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="ticket-acciones acciones">
          <button type="button" className="boton" onClick={() => window.print()}>🖨️ Imprimir comprobante o guardar como PDF</button>
          <button type="button" className="boton-gris" onClick={compartir}>📤 Compartir PDF</button>
        </div>
        {estadoPdf && <p className="ayuda" role="status">{estadoPdf}</p>}
        <p className="ticket-chico">
          Comprobante de ejemplo generado por la demo de EstamosCercaIA: profesionales, montos y datos son ficticios.
        </p>
      </article>

      {/* Botón fijo abajo a la derecha */}
      <button type="button" className="boton-flotante" onClick={abrirCambio}>✏️ Solicitar un cambio</button>

      <dialog ref={dialogo} className="dialogo" aria-labelledby="titulo-cambio">
        {enviada ? (
          <div>
            <h1 id="titulo-cambio">Solicitud enviada</h1>
            <p>
              Registramos tu pedido <b>{enviada.numero}</b> para corregir <b>{enviada.campo.toLowerCase()}</b>. Te avisamos por
              mail cuando lo revisemos; si corresponde, emitimos un comprobante corregido.
            </p>
            <form method="dialog"><button className="boton" autoFocus>Cerrar</button></form>
          </div>
        ) : (
          <form onSubmit={enviarCambio}>
            <h1 id="titulo-cambio">Solicitar un cambio</h1>
            <p className="ayuda">Si algo del comprobante no coincide con lo que pasó, contanos qué y lo revisamos.</p>
            <label htmlFor="campo">¿Qué dato está mal?</label>
            <select id="campo" required value={campo} onChange={(e) => setCampo(e.target.value)} autoFocus>
              <option value="" disabled>Elegí una opción</option>
              {CAMPOS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <label htmlFor="correcto">¿Cuál es el dato correcto? (opcional)</label>
            <input id="correcto" maxLength={120} value={correcto} onChange={(e) => setCorrecto(e.target.value)} placeholder="Ej.: el turno terminó a las 11:00" />
            <label htmlFor="detalle-cambio">Contanos qué pasó</label>
            <textarea id="detalle-cambio" rows={3} required maxLength={400} value={detalle} onChange={(e) => setDetalle(e.target.value)} />
            <div className="acciones">
              <button type="submit" className="boton">Enviar solicitud</button>
              <button type="button" className="boton-gris" onClick={() => dialogo.current?.close()}>Cancelar</button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}

function Dato({ t, v, children }: { t: string; v?: string; children?: React.ReactNode }) {
  return (
    <div>
      <span className="ticket-etiqueta">{t}</span>
      <span>{children ?? v}</span>
    </div>
  );
}
