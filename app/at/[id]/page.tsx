import Link from "next/link";
import { notFound } from "next/navigation";
import { ATS, DIAS, buscarAT, telefonoLaboral } from "@/lib/at-data";
import Encabezado from "@/app/components/Encabezado";
import FotoAT from "@/app/components/FotoAT";
import Opiniones from "./Opiniones";

// Genera de antemano una página por cada acompañante
export function generateStaticParams() {
  return ATS.map((a) => ({ id: a.id }));
}

export default async function PerfilAT({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const at = buscarAT(id);
  if (!at) notFound();

  const e = at.estadisticas;
  const maxCasos = Math.max(...at.tiposDeCaso.map((t) => t.cantidad));
  const estrellas = "★".repeat(Math.round(e.calificacion)) + "☆".repeat(5 - Math.round(e.calificacion));

  return (
    <main className="pagina">
      <Encabezado />

      <section className="perfil">
        <Link href="/chat" className="volver">← Volver</Link>

        {/* Cabecera del perfil */}
        <div className="perfil-cabecera">
          <FotoAT at={at} className="perfil-foto" />
          <div>
            <h1>{at.nombre}</h1>
            <p className="perfil-sub">
              {at.tipo} · {at.edad} años · {at.zona}
            </p>
            {at.verificado && <span className="sello">✔ Identidad y antecedentes verificados</span>}
            <p className="perfil-estrellas">
              <span>{estrellas}</span> {e.calificacion.toFixed(1)} ({e.opiniones} opiniones)
            </p>
          </div>
        </div>

        <p className="perfil-descripcion">{at.descripcion}</p>

        {/* Contacto laboral, siempre a través de la empresa */}
        <div className="contacto">
          <div>
            <span className="ticket-etiqueta">Contacto laboral (EstamosCercaIA)</span>
            <b>📞 {telefonoLaboral(at)}</b>
            <span className="subtitulo-chico">Consultas sobre documentación para el médico o la empresa y cuidados para el encuentro.</span>
          </div>
          <a href={`/mensajes?at=${at.id}`} className="boton-chico">💬 Chatear con {at.nombre.split(" ")[0]}</a>
        </div>

        {/* Estadísticas */}
        <h2>Estadísticas</h2>
        <div className="stats">
          <Stat valor={e.casosAtendidos} etiqueta="Casos atendidos" />
          <Stat valor={`${at.experiencia} ${at.experiencia === 1 ? "año" : "años"}`} etiqueta="De experiencia" />
          <Stat valor={`${e.puntualidad}%`} etiqueta="Llega a tiempo" />
          <Stat valor={`${e.respuestaMin} min`} etiqueta="Tarda en responder" />
          <Stat valor={`${e.repiten}%`} etiqueta="Familias que repiten" />
          <Stat valor={e.calificacion.toFixed(1)} etiqueta="Calificación" />
        </div>

        {/* Casos por tipo */}
        <h2>Casos atendidos por tipo</h2>
        <div className="barras">
          {at.tiposDeCaso.map((t) => (
            <div key={t.tipo} className="barra-fila">
              <span className="barra-nombre">{t.tipo}</span>
              <div className="barra-fondo">
                <div className="barra" style={{ width: `${(t.cantidad / maxCasos) * 100}%` }} />
              </div>
              <span className="barra-valor">{t.cantidad}</span>
            </div>
          ))}
        </div>

        {/* Disponibilidad semanal */}
        <h2>Disponibilidad</h2>
        <p className="perfil-sub">{at.horarios}</p>
        <div className="semana">
          {DIAS.map((d) => {
            const rango = at.disponibilidad[d.clave];
            return (
              <div key={d.clave} className="dia">
                <div className="dia-columna">
                  {rango && (
                    <div
                      className="dia-franja"
                      style={{ top: `${(rango[0] / 24) * 100}%`, height: `${((rango[1] - rango[0]) / 24) * 100}%` }}
                      title={`${rango[0]}:00 a ${rango[1]}:00`}
                    />
                  )}
                </div>
                <span className="dia-nombre">{d.nombre}</span>
                <span className="dia-horas">{rango ? `${rango[0]}–${rango[1]} h` : "—"}</span>
              </div>
            );
          })}
        </div>

        {/* Datos */}
        <h2>Especializaciones</h2>
        <div className="etiquetas">
          {at.especialidades.map((esp) => (
            <span key={esp} className="etiqueta">{esp}</span>
          ))}
        </div>

        <div className="datos">
          <Dato titulo="Formación" items={at.formacion} />
          <Dato titulo="Documentación verificada" items={at.documentacion} />
          <Dato titulo="Idiomas" items={at.idiomas} />
          <Dato titulo="Movilidad" items={[at.movilidad]} />
        </div>

        <h2>Últimas opiniones</h2>
        <Opiniones atId={at.id} nombre={at.nombre.split(" ")[0]} />

        <div className="perfil-acciones">
          <Link href="/chat?nuevo=1" className="boton">Pedir un acompañamiento</Link>
        </div>

        <p className="nota">
          Perfil de ejemplo para la demo: no es una persona real. El acompañante no reemplaza al médico ni
          interpreta resultados. Fotos: personas que no existen, generadas por IA —{" "}
          <a href="https://generated.photos" target="_blank" rel="noopener">generated.photos</a>.
        </p>
      </section>
    </main>
  );
}

function Stat({ valor, etiqueta }: { valor: string | number; etiqueta: string }) {
  return (
    <div className="stat">
      <span className="stat-valor">{valor}</span>
      <span className="stat-etiqueta">{etiqueta}</span>
    </div>
  );
}

function Dato({ titulo, items }: { titulo: string; items: string[] }) {
  return (
    <div className="dato">
      <h3>{titulo}</h3>
      <ul>
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  );
}
