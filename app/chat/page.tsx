import ChatBox from "./ChatBox";
import Encabezado from "@/app/components/Encabezado";

export default function Chat() {
  return (
    <main className="pagina">
      <Encabezado />
      <section className="formulario">
        <h2>Asistente de EstamosCercaIA</h2>
        <ChatBox />
      </section>
    </main>
  );
}
