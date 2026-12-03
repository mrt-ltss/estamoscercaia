import { Suspense } from "react";
import Encabezado from "@/app/components/Encabezado";
import Portal from "./Portal";

export default function PaginaPortal() {
  return (
    <main className="pagina">
      <Encabezado />
      <div className="pagina-ticket">
      <Suspense fallback={<p className="formulario">Cargando…</p>}>
        <Portal />
      </Suspense>
      </div>
    </main>
  );
}
