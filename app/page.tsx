import Link from "next/link";

const pasos = [
  { n: "1", titulo: "Contanos qué necesitás", texto: "Un turno médico, estudios, una gestión. Elegís día y hora." },
  { n: "2", titulo: "Te recomendamos un AT", texto: "La IA elige al acompañante más adecuado de tu zona." },
  { n: "3", titulo: "Seguí todo en tiempo real", texto: "Te avisamos cuando llegó y cuando terminó." },
];

export default function Home() {
  return (
    <main className="pagina">
      <header className="encabezado">
        <span className="logo">Cerca</span>
        <Link href="/solicitar" className="enlace">Solicitar acompañante</Link>
      </header>

      <section className="portada">
        <h1 className="titulo">
          Nadie tiene que atravesar solo<br />
          <span className="resaltado">una situación de salud</span>
        </h1>
        <p className="subtitulo">
          Conectamos a personas que necesitan compañía con Acompañantes
          Terapéuticos verificados, cerca de su casa y en el momento justo.
        </p>
        <Link href="/solicitar" className="boton">Pedir un acompañante</Link>
      </section>

      <section className="pasos">
        {pasos.map((p) => (
          <div key={p.n} className="tarjeta">
            <div className="numero">{p.n}</div>
            <h3>{p.titulo}</h3>
            <p>{p.texto}</p>
          </div>
        ))}
      </section>

      <footer className="pie">
        El AT acompaña y asiste: no reemplaza al médico ni interpreta resultados.
      </footer>
    </main>
  );
}