import { Suspense } from "react";
import Encabezado from "@/app/components/Encabezado";
import Comprobante from "./Comprobante";

export default function PaginaComprobante() {
  return (
    <main className="pagina">
      <Encabezado />
      <div className="pagina-ticket">
      <Suspense fallback={<p className="formulario">Cargando…</p>}>
        <Comprobante />
      </Suspense>
      </div>
    </main>
  );
}
