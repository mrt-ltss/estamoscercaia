"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Encabezado from "@/app/components/Encabezado";
import Seguimiento from "./Seguimiento";

function ConPedido() {
  const id = useSearchParams().get("id") ?? "";
  // key={id}: cada pedido arranca con su propio estado (no hereda los tildes de otro)
  return <Seguimiento key={id} id={id} />;
}

export default function PaginaSeguimiento() {
  return (
    <main className="pagina">
      <Encabezado />
      <Suspense fallback={<p className="formulario">Cargando…</p>}>
        <ConPedido />
      </Suspense>
    </main>
  );
}
