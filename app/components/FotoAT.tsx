"use client";
import { useEffect, useRef, useState } from "react";
import type { AT } from "@/lib/at-data";

// Muestra la foto realista (public/fotos/N.jpg) y, si todavía no está, el avatar ilustrado.
export default function FotoAT({ at, className }: { at: AT; className: string }) {
  const [fallo, setFallo] = useState(false);
  const img = useRef<HTMLImageElement>(null);

  // En páginas generadas de antemano, la imagen puede fallar ANTES de que React escuche
  // el evento onError: por eso también lo revisamos al montar.
  useEffect(() => {
    const el = img.current;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (el && el.complete && el.naturalWidth === 0) setFallo(true);
  }, []);

  return (
    <img
      ref={img}
      src={fallo ? at.avatar : at.foto}
      alt={`Foto de ${at.nombre}`}
      className={className}
      onError={() => setFallo(true)}
    />
  );
}
