import { Suspense } from "react";
import Encabezado from "@/app/components/Encabezado";
import Mensajes from "./Mensajes";

export default function PaginaMensajes() {
  return (
    <main className="pagina">
      <Encabezado />
      <Suspense fallback={<p className="formulario">Cargando…</p>}>
        <Mensajes />
      </Suspense>
    </main>
  );
}
