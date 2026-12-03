"use client";
import { useEffect, useState } from "react";
import { escucharPedidos, ultimasResenas, type Resena } from "@/lib/pedidos";
import Estrellas from "@/app/components/Estrellas";

// Últimas 5 opiniones que dejaron los usuarios al terminar un acompañamiento
export default function Opiniones({ atId, nombre }: { atId: string; nombre: string }) {
  const [lista, setLista] = useState<Resena[]>([]);
  useEffect(() => {
    const cargar = () => setLista(ultimasResenas(atId, 5));
    cargar();
    return escucharPedidos(cargar);
  }, [atId]);

  if (lista.length === 0) {
    return <p className="subtitulo-chico">Todavía no hay opiniones escritas desde esta cuenta. Cuando termines un acompañamiento con {nombre}, vas a poder calificarlo acá.</p>;
  }
  return (
    <ul className="opiniones">
      {lista.map((r) => (
        <li key={r.fecha} className="opinion">
          <div className="opinion-cabecera">
            <b>{r.autor}</b>
            <Estrellas valor={r.estrellas} />
            <span className="subtitulo-chico">{new Date(r.fecha).toLocaleDateString("es-AR")}</span>
          </div>
          {r.nota && <p>{r.nota}</p>}
        </li>
      ))}
    </ul>
  );
}
