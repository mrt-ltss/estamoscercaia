"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { datosComprobante, enlaceProfesional } from "@/lib/comprobante";
import { obtenerPedido, type Pedido } from "@/lib/pedidos";

// Radiografía de tórax de dominio público (CC0) — Mikael Häggström, Wikimedia Commons.
// Primero se busca la copia guardada en el proyecto (public/estudios); si no está, la de Wikimedia.
const RADIOGRAFIA_LOCAL = "/estudios/radiografia-torax.jpg";
const RADIOGRAFIA =
  "https://upload.wikimedia.org/wikipedia/commons/a/a1/Normal_posteroanterior_%28PA%29_chest_radiograph_%28X-ray%29.jpg";
const FUENTE_RADIOGRAFIA = "https://commons.wikimedia.org/wiki/File:Normal_posteroanterior_(PA)_chest_radiograph_(X-ray).jpg";

// Valores de EJEMPLO para la demo
const LABORATORIO = [
  ["Hemoglobina", "13,8 g/dL", "12 – 16"],
  ["Glucemia en ayunas", "92 mg/dL", "70 – 110"],
  ["Colesterol total", "185 mg/dL", "< 200"],
  ["Triglicéridos", "120 mg/dL", "< 150"],
  ["Creatinina", "0,9 mg/dL", "0,6 – 1,2"],
  ["Leucocitos", "6.800 /mm³", "4.500 – 11.000"],
];

export default function Portal() {
  const id = useSearchParams().get("id") ?? "";
  const [pedido, setPedido] = useState<Pedido | null | undefined>(undefined);
  const [intento, setIntento] = useState(0); // 0 = copia local, 1 = Wikimedia, 2 = falló todo
  // eslint-disable-next-line react-hooks/set-state-in-effect -- los pedidos viven en el navegador
  useEffect(() => setPedido(obtenerPedido(id) ?? null), [id]);

  if (pedido === undefined) return <p className="formulario">Cargando…</p>;
  if (!pedido || pedido.estado !== "finalizado") return <p className="formulario">Todavía no hay estudios disponibles para este pedido.</p>;

  const d = datosComprobante(pedido);
  const archivo = `${d.numero}-${d.estudio === "imagen" ? "radiografia" : d.estudio === "laboratorio" ? "laboratorio" : "informe"}`;

  return (
    <section className="ticket portal">
      <header className="ticket-cabecera">
        <div>
          <p className="ticket-etiqueta">Portal de pacientes (demo)</p>
          <h1>{pedido.lugar}</h1>
        </div>
        <div className="ticket-numero">
          <span>Estudio</span> {archivo}
          <span className="ticket-estado">✔ Disponible</span>
        </div>
      </header>

      <div className="ticket-grilla">
        <div><span className="ticket-etiqueta">Práctica</span><span>{d.s.practica}</span></div>
        <div><span className="ticket-etiqueta">Fecha</span><span>{d.fecha}</span></div>
        <div>
          <span className="ticket-etiqueta">Profesional</span>
          <a href={enlaceProfesional(d.profesional, d.s.especialidad, pedido.lugar)} target="_blank" rel="noopener" className="nombre-link">{d.profesional}</a>
        </div>
        <div><span className="ticket-etiqueta">Especialidad</span><span>{d.s.especialidad}</span></div>
      </div>

      {d.estudio === "imagen" && (
        <>
          <h2>Imagen del estudio</h2>
          {intento >= 2 ? (
            <p className="error">No se pudo cargar la imagen. Revisá tu conexión a internet.</p>
          ) : (
            <figure className="portal-figura">
              <img
                src={intento === 0 ? RADIOGRAFIA_LOCAL : RADIOGRAFIA}
                alt="Radiografía de tórax de frente (imagen de ejemplo)"
                referrerPolicy="no-referrer"
                onError={() => setIntento((n) => n + 1)}
              />
              <figcaption>
                Imagen de ejemplo: radiografía de tórax de Mikael Häggström,{" "}
                <a href={FUENTE_RADIOGRAFIA} target="_blank" rel="noopener">CC0, Wikimedia Commons</a>.
              </figcaption>
            </figure>
          )}
          <a href={intento === 0 ? RADIOGRAFIA_LOCAL : RADIOGRAFIA} download={`${archivo}.jpg`} target="_blank" rel="noopener" className="boton-chico">⬇️ Descargar imagen</a>
        </>
      )}

      {d.estudio === "laboratorio" && (
        <>
          <h2>Resultados</h2>
          <table className="ticket-tabla">
            <thead><tr><th>Determinación</th><th>Resultado</th><th>Referencia</th></tr></thead>
            <tbody>
              {LABORATORIO.map(([n, v, r]) => <tr key={n}><td>{n}</td><td>{v}</td><td>{r}</td></tr>)}
            </tbody>
          </table>
        </>
      )}

      <h2>Informe</h2>
      <p>
        {d.estudio === "imagen"
          ? "Estudio realizado sin complicaciones. Imágenes de buena calidad técnica, disponibles para tu médico tratante."
          : d.estudio === "laboratorio"
            ? "Muestra procesada correctamente. Los valores se informan junto al rango de referencia del laboratorio."
            : `Atención realizada el ${d.fecha}. Las indicaciones fueron entregadas en la consulta.`}
      </p>
      <p className="ticket-chico">
        La interpretación de los resultados la hace tu médico. Datos e imagen de ejemplo de la demo de EstamosCercaIA.
      </p>

      <div className="acciones">
        <button type="button" className="boton" onClick={() => window.print()}>🖨️ Imprimir o guardar como PDF</button>
      </div>
    </section>
  );
}
