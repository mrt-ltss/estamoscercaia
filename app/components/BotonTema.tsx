"use client";
import { useEffect } from "react";

const CLAVE = "color-scheme";

function meta() {
  return document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
}

function aplicar(valor: string | null) {
  const m = meta();
  if (m) m.content = valor ?? "light dark";
}

// Botón de dos estados: "lo que diga el sistema" o "lo contrario de lo que ves ahora".
export default function BotonTema() {
  // Si se cambia el tema en otra pestaña, esta se sincroniza
  useEffect(() => {
    const alCambiar = (e: StorageEvent) => {
      if (e.key === CLAVE) aplicar(e.newValue);
    };
    window.addEventListener("storage", alCambiar);
    return () => window.removeEventListener("storage", alCambiar);
  }, []);

  function alternar() {
    const sistemaOscuro = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const actual = meta()?.content;
    const seVeOscuro = actual === "dark" || (actual !== "light" && sistemaOscuro);
    const destino = seVeOscuro ? "light" : "dark";
    const coincideConSistema = (destino === "dark") === sistemaOscuro;
    try {
      // Si vuelve a lo mismo que el sistema, se borra la preferencia guardada
      if (coincideConSistema) localStorage.removeItem(CLAVE);
      else localStorage.setItem(CLAVE, destino);
    } catch {
      // almacenamiento bloqueado: igual se aplica el tema en esta visita
    }
    aplicar(coincideConSistema ? null : destino);
  }

  return (
    <button type="button" className="tema" onClick={alternar}>
      <span className="a-oscuro" aria-hidden="true">🌙</span>
      <span className="a-oscuro solo-lectores">Cambiar a modo oscuro</span>
      <span className="a-claro" aria-hidden="true">☀️</span>
      <span className="a-claro solo-lectores">Cambiar a modo claro</span>
    </button>
  );
}
