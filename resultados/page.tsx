import Link from "next/link";
import { ATS } from "@/lib/at-data";

export default function Resultados() {
  return (
    <main className="pagina">
      <header className="encabezado">
        <Link href="/" className="logo">estamoscercaIA</Link>
        <Link href="/solicitar" className="enlace">Nuevo pedido</Link>
      </header>

      <section className="lista">
        <h2>Acompañantes recomendados para vos</h2>
        <p className="subtitulo-chico">Disponibles en tu zona para el horario que pediste.</p>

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
              {/* TODO (compañero): acá mostrar el motivo que devuelve la IA */}
              <Link href={`/at/${a.id}`} className="enlace">Ver perfil</Link>
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}