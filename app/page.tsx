import Link from "next/link";

const pasos = [
  { n: "1", titulo: "Contanos qué necesitás", texto: "Un turno médico, estudios, una gestión. Elegís día y hora." },
  { n: "2", titulo: "Te recomendamos un AT", texto: "La IA elige al acompañante más adecuado de tu zona." },
  { n: "3", titulo: "Seguí todo en tiempo real", texto: "Te avisamos cuando llegó y cuando terminó." },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-stone-50 text-stone-800">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <span className="text-2xl font-bold text-teal-700">Cerca</span>
        <Link href="/solicitar" className="text-lg font-medium text-teal-700 hover:underline">
          Solicitar acompañante
        </Link>
      </header>

      <section className="mx-auto max-w-5xl px-6 py-16 text-center">
        <h1 className="text-4xl font-bold leading-tight md:text-6xl">
          Nadie tiene que atravesar solo<br />
          <span className="text-teal-700">una situación de salud</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-xl text-stone-600">
          Conectamos a personas que necesitan compañía con Acompañantes
          Terapéuticos verificados, cerca de su casa y en el momento justo.
        </p>
        <Link
          href="/solicitar"
          className="mt-10 inline-block rounded-2xl bg-amber-500 px-10 py-5 text-xl font-semibold text-stone-900 shadow-md transition hover:bg-amber-400"
        >
          Pedir un acompañante
        </Link>
      </section>

      <section className="mx-auto grid max-w-5xl gap-6 px-6 pb-20 md:grid-cols-3">
        {pasos.map((p) => (
          <div key={p.n} className="rounded-2xl bg-white p-6 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-700 text-xl font-bold text-white">
              {p.n}
            </div>
            <h3 className="mt-4 text-xl font-semibold">{p.titulo}</h3>
            <p className="mt-2 text-lg text-stone-600">{p.texto}</p>
          </div>
        ))}
      </section>

      <footer className="pb-10 text-center text-stone-500">
        El AT acompaña y asiste: no reemplaza al médico ni interpreta resultados.
      </footer>
    </main>
  );
}