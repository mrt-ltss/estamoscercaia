"use client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { buscarAT, coordenadas } from "@/lib/at-data";

// Leaflet (mapas) y OpenStreetMap (calles): gratis y sin clave. Se cargan desde un CDN.
const LEAFLET_JS = "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js";
const LEAFLET_CSS = "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css";
const DURACION_MS = 60000; // la simulación del viaje dura 1 minuto

type LeafletGlobal = {
  map: (el: HTMLElement, opciones?: object) => LMapa;
  tileLayer: (url: string, opciones: object) => { addTo: (m: LMapa) => void };
  circleMarker: (p: [number, number], opciones: object) => LMarcador;
  polyline: (p: [number, number][], opciones: object) => { addTo: (m: LMapa) => void };
  latLngBounds: (p: [number, number][]) => unknown;
};
type LMapa = { fitBounds: (b: unknown, o?: object) => void; remove: () => void };
type LMarcador = {
  addTo: (m: LMapa) => LMarcador;
  setLatLng: (p: [number, number]) => void;
  bindTooltip: (t: string, o?: object) => LMarcador;
};

function cargarLeaflet(): Promise<LeafletGlobal> {
  const w = window as unknown as { L?: LeafletGlobal };
  if (w.L) return Promise.resolve(w.L);
  if (!document.querySelector(`link[href="${LEAFLET_CSS}"]`)) {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = LEAFLET_CSS;
    document.head.appendChild(css);
  }
  return new Promise((ok, error) => {
    const s = document.createElement("script");
    s.src = LEAFLET_JS;
    s.onload = () => ok((window as unknown as { L: LeafletGlobal }).L);
    s.onerror = error;
    document.head.appendChild(s);
  });
}

const normal = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

// Distancia aproximada en km entre dos puntos
function distanciaKm(a: [number, number], b: [number, number]) {
  const r = 6371;
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLng = ((b[1] - a[1]) * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos((a[0] * Math.PI) / 180) * Math.cos((b[0] * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(x));
}

export default function Mapa() {
  const parametros = useSearchParams();
  const at = buscarAT(parametros.get("at") ?? "");
  const zonaUsuario = parametros.get("zona") || "Pilar";
  const contenedor = useRef<HTMLDivElement>(null);
  const [progreso, setProgreso] = useState(0);
  const [error, setError] = useState(false);

  const desde = at ? coordenadas(at.zona) : null;
  const origen: [number, number] | null = desde ? [desde.lat, desde.lng] : null;
  const hasta = coordenadas(zonaUsuario);
  // Si viven en la misma localidad, el punto de partida queda un poco corrido para que se vea el viaje
  const destino: [number, number] =
    origen && origen[0] === hasta.lat && origen[1] === hasta.lng ? [hasta.lat - 0.012, hasta.lng + 0.015] : [hasta.lat, hasta.lng];

  useEffect(() => {
    if (!origen || !contenedor.current) return;
    let mapa: LMapa | null = null;
    let animacion = 0;
    let cancelado = false;

    cargarLeaflet()
      .then((L) => {
        if (cancelado || !contenedor.current) return;
        mapa = L.map(contenedor.current, { scrollWheelZoom: false });
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 18,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        }).addTo(mapa);
        L.polyline([origen, destino], { color: "#0f766e", weight: 4, dashArray: "8 8" }).addTo(mapa);
        L.circleMarker(destino, { radius: 10, color: "#f59e0b", fillColor: "#f59e0b", fillOpacity: 1 })
          .addTo(mapa)
          .bindTooltip("Vos", { permanent: true, direction: "top" });
        const auto = L.circleMarker(origen, { radius: 11, color: "#0f766e", fillColor: "#14b8a6", fillOpacity: 1 })
          .addTo(mapa)
          .bindTooltip(at!.nombre.split(" ")[0], { permanent: true, direction: "top" });
        mapa.fitBounds(L.latLngBounds([origen, destino]), { padding: [60, 60] });

        const inicio = performance.now();
        const mover = (ahora: number) => {
          const t = Math.min((ahora - inicio) / DURACION_MS, 1);
          auto.setLatLng([origen[0] + (destino[0] - origen[0]) * t, origen[1] + (destino[1] - origen[1]) * t]);
          setProgreso(t);
          if (t < 1) animacion = requestAnimationFrame(mover);
        };
        animacion = requestAnimationFrame(mover);
      })
      .catch(() => setError(true));

    return () => {
      cancelado = true;
      cancelAnimationFrame(animacion);
      mapa?.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at?.id, zonaUsuario]);

  if (!at || !origen) return <p className="formulario">No encontramos ese acompañante.</p>;

  const km = distanciaKm(origen, destino);
  const minutosTotales = Math.max(5, Math.round((km / 30) * 60)); // a unos 30 km/h promedio
  const faltan = Math.ceil(minutosTotales * (1 - progreso));
  const nombre = at.nombre.split(" ")[0];

  return (
    <section className="mapa-pagina">
      <div className="mapa-info">
        <h2>{progreso < 1 ? `${nombre} está en camino` : `${nombre} llegó 🎉`}</h2>
        <p className="subtitulo-chico">
          {normal(at.zona) === normal(zonaUsuario) ? `Sale desde cerca de tu casa, en ${at.zona}` : `Sale de ${at.zona} hacia ${zonaUsuario}`} ·{" "}
          {km.toFixed(1)} km ·{" "}
          {progreso < 1 ? `llega en ~${faltan} min` : "ya está en tu puerta"} · {at.movilidad}
        </p>
        <div className="progreso" role="progressbar" aria-valuenow={Math.round(progreso * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Progreso del viaje">
          <div style={{ width: `${progreso * 100}%` }} />
        </div>
      </div>
      {error ? (
        <p className="error">No se pudo cargar el mapa. Revisá tu conexión a internet.</p>
      ) : (
        <div ref={contenedor} className="mapa" aria-label="Mapa del recorrido" />
      )}
      <p className="nota">
        Mapa de demostración: la ubicación y el recorrido son simulados (centro aproximado de cada localidad).
      </p>
    </section>
  );
}
