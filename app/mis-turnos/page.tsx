"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Encabezado from "@/app/components/Encabezado";
import { obtenerSesion } from "@/lib/auth";
import { buscarAT } from "@/lib/at-data";
import { fechaLarga, partesDeFecha } from "@/lib/fechas";
import { escucharPedidos, listarPedidos, type Pedido } from "@/lib/pedidos";

const DIAS_SEMANA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const ESTADOS: Record<Pedido["estado"], string> = {
  confirmado: "Confirmado",
  en_curso: "En curso",
  finalizado: "Finalizado",
  cancelado: "Cancelado",
};

export default function MisTurnos() {
  const router = useRouter();
  const [pedidos, setPedidos] = useState<Pedido[] | null>(null);
  const [mes, setMes] = useState<{ anio: number; mes: number } | null>(null); // mes: 1-12

  useEffect(() => {
    const s = obtenerSesion();
    if (!s) {
      router.replace("/login");
      return;
    }
    const cargar = () => setPedidos(listarPedidos(s.email));
    cargar();
    const hoy = new Date();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- el mes actual se calcula en el navegador
    setMes({ anio: hoy.getFullYear(), mes: hoy.getMonth() + 1 });
    return escucharPedidos(cargar);
  }, [router]);

  if (!pedidos || !mes) return <main className="pagina"><Encabezado /><p className="formulario">Cargando…</p></main>;

  // Celdas del calendario: arranca el lunes
  const primerDia = new Date(mes.anio, mes.mes - 1, 1);
  const diasEnMes = new Date(mes.anio, mes.mes, 0).getDate();
  const huecos = (primerDia.getDay() + 6) % 7;
  const celdas = [...Array(huecos).fill(null), ...Array.from({ length: diasEnMes }, (_, i) => i + 1)];
  const delDia = (d: number) =>
    pedidos
      .filter((p) => {
        const f = partesDeFecha(p.fecha);
        return f && f.anio === mes.anio && f.mes === mes.mes && f.dia === d;
      })
      .sort((a, b) => a.hora.localeCompare(b.hora));
  const nombreMes = primerDia.toLocaleDateString("es-AR", { month: "long" });
  const titulo = `${nombreMes[0].toUpperCase()}${nombreMes.slice(1)} ${mes.anio}`;
  const hoy = new Date();
  const esHoy = (d: number) => hoy.getFullYear() === mes.anio && hoy.getMonth() + 1 === mes.mes && hoy.getDate() === d;
  const cambiarMes = (delta: number) => {
    const n = new Date(mes.anio, mes.mes - 1 + delta, 1);
    setMes({ anio: n.getFullYear(), mes: n.getMonth() + 1 });
  };

  const ordenados = [...pedidos].sort((a, b) => `${a.fecha} ${a.hora}`.localeCompare(`${b.fecha} ${b.hora}`));

  return (
    <main className="pagina">
      <Encabezado />
      <section className="perfil">
        <h1>Mis turnos</h1>
        <p className="subtitulo-chico">Tus encuentros con acompañantes, en el calendario. Tocá uno para ver el seguimiento.</p>

        <div className="calendario">
          <div className="calendario-cabecera">
            <button type="button" className="boton-gris" onClick={() => cambiarMes(-1)} aria-label="Mes anterior">←</button>
            <h2>{titulo}</h2>
            <button type="button" className="boton-gris" onClick={() => cambiarMes(1)} aria-label="Mes siguiente">→</button>
          </div>
          <div className="calendario-grilla">
            {DIAS_SEMANA.map((d) => <div key={d} className="calendario-dia-nombre">{d}</div>)}
            {celdas.map((d, i) =>
              d === null ? (
                <div key={`h${i}`} className="calendario-celda vacia" />
              ) : (
                <div key={d} className={`calendario-celda${esHoy(d) ? " hoy" : ""}`}>
                  <span className="calendario-numero">{d}</span>
                  {delDia(d).map((p) => (
                    <Link key={p.id} href={`/seguimiento?id=${p.id}`} className={`turno-chip ${p.estado}`}>
                      {p.hora} {buscarAT(p.atId)?.nombre.split(" ")[0]}
                    </Link>
                  ))}
                </div>
              )
            )}
          </div>
        </div>

        <h2>Todos mis pedidos</h2>
        {ordenados.length === 0 ? (
          <p className="subtitulo-chico">
            Todavía no pediste ningún acompañamiento. <Link href="/chat?nuevo=1" className="enlace">Hacer un pedido</Link>
          </p>
        ) : (
          <ul className="lista-turnos">
            {ordenados.map((p) => {
              const at = buscarAT(p.atId);
              return (
                <li key={p.id}>
                  <Link href={`/seguimiento?id=${p.id}`} className="turno-fila">
                    <span className={`estado ${p.estado}`}>{ESTADOS[p.estado]}</span>
                    <span>
                      <b>{fechaLarga(p.fecha)} · {p.hora} hs</b>
                      <br />
                      {p.necesidad} con {at?.nombre} · {p.lugar}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
