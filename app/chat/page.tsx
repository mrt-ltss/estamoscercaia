import Link from "next/link";
import ChatBox from "./ChatBox";

export default function Chat() {
  return (
    <main className="pagina">
      <header className="encabezado">
        <Link href="/" className="logo">estamoscercaIA</Link>
      </header>
      <section className="formulario">
        <h2>Asistente de estamoscercaIA</h2>
        <ChatBox />
      </section>
    </main>
  );
}