import { Suspense } from "react";
import Encabezado from "@/app/components/Encabezado";
import Mapa from "./Mapa";

export default function PaginaMapa() {
  return (
    <main className="pagina">
      <Encabezado />
      <Suspense fallback={<p className="formulario">Cargando mapa…</p>}>
        <Mapa />
      </Suspense>
    </main>
  );
}
