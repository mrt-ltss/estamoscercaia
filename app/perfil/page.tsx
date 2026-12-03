"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Encabezado from "@/app/components/Encabezado";
import CampoCondiciones from "@/app/components/CampoCondiciones";
import Estrellas from "@/app/components/Estrellas";
import { actualizarPerfil, cambiarPassword, obtenerSesion, textoCondiciones, type Sesion } from "@/lib/auth";
import { buscarAT } from "@/lib/at-data";
import { calcularEdad, fechaConAnio, fechaLarga, hoyISO } from "@/lib/fechas";
import { listarPedidos, listarReclamos, puntuacionPaciente, type Pedido, type Reclamo } from "@/lib/pedidos";

export default function MiPerfil() {
  const router = useRouter();
  const [sesion, setSesion] = useState<Sesion | null>(null);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [reclamos, setReclamos] = useState<Reclamo[]>([]);
  const [hoy, setHoy] = useState("");
  // Campos editables
  const [condiciones, setCondiciones] = useState<string[]>([]);
  const [otra, setOtra] = useState("");
  const [direccion, setDireccion] = useState("");
  const [guardado, setGuardado] = useState("");
  const [passActual, setPassActual] = useState("");
  const [passNueva, setPassNueva] = useState("");
  const [msgPass, setMsgPass] = useState<{ ok: boolean; texto: string } | null>(null);

  useEffect(() => {
    const s = obtenerSesion();
    if (!s) {
      router.replace("/login");
      return;
    }
    /* eslint-disable react-hooks/set-state-in-effect -- datos guardados en el navegador */
    setSesion(s);
    setCondiciones(s.condiciones ?? []);
    setOtra(s.condicionOtra ?? "");
    setDireccion(s.direccion ?? "");
    setPedidos(listarPedidos(s.email));
    setReclamos(listarReclamos(s.email));
    setHoy(hoyISO());
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [router]);

  if (!sesion) return <main className="pagina"><Encabezado /><p className="formulario">Cargando…</p></main>;

  const edad = sesion.fechaNacimiento ? calcularEdad(sesion.fechaNacimiento) : null;
  const { puntaje, finalizados, cancelacionesPropias } = puntuacionPaciente(sesion.email);
  // Turnos que ya pasaron: finalizados y cancelados, del más nuevo al más viejo
  const anteriores = pedidos
    .filter((p) => p.estado === "finalizado" || p.estado === "cancelado")
    .sort((a, b) => `${b.fecha} ${b.hora}`.localeCompare(`${a.fecha} ${a.hora}`));
  const proximos = pedidos
    .filter((p) => p.estado === "confirmado" && p.fecha >= hoy)
    .sort((a, b) => `${a.fecha} ${a.hora}`.localeCompare(`${b.fecha} ${b.hora}`))
    .slice(0, 3);

  function guardarDatos(e: React.FormEvent) {
    e.preventDefault();
    if (!sesion) return;
    const error = actualizarPerfil(sesion.email, { condiciones, condicionOtra: otra.trim(), direccion: direccion.trim(), localidad: sesion.localidad });
    setGuardado(error ?? "✔ Cambios guardados.");
    setSesion(obtenerSesion());
  }

  function guardarPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!sesion) return;
    const error = cambiarPassword(sesion.email, passActual, passNueva);
    setMsgPass(error ? { ok: false, texto: error } : { ok: true, texto: "✔ Contraseña actualizada." });
    if (!error) {
      setPassActual("");
      setPassNueva("");
    }
  }

  return (
    <main className="pagina">
      <Encabezado />
      <section className="perfil">
        <div className="perfil-cabecera">
          <div className="perfil-inicial" aria-hidden="true">{sesion.nombre[0]?.toUpperCase()}</div>
          <div>
            <h1>{sesion.nombre}</h1>
            <p className="perfil-sub">
              {edad !== null ? `${edad} años · ` : ""}{sesion.localidad} · {sesion.rol === "paciente" ? "Pide para sí" : "Pide para un familiar"}
            </p>
          </div>
        </div>

        {/* Puntuación como paciente */}
        <h2>Mi puntuación como paciente</h2>
        <div className="stats">
          <div className="stat">
            <span className="stat-valor">{puntaje.toFixed(1)}</span>
            <Estrellas valor={Math.round(puntaje)} />
            <span className="stat-etiqueta">La ven los acompañantes</span>
          </div>
          <div className="stat"><span className="stat-valor">{finalizados}</span><span className="stat-etiqueta">Acompañamientos finalizados</span></div>
          <div className="stat"><span className="stat-valor">{cancelacionesPropias}</span><span className="stat-etiqueta">Cancelaciones propias</span></div>
        </div>
        <p className="ayuda">Arranca en 5 y baja 0,3 por cada cancelación tuya. Las cancelaciones del acompañante no te afectan.</p>

        {/* Próximos turnos */}
        <h2>Próximos turnos</h2>
        {proximos.length === 0 ? (
          <p className="subtitulo-chico">No tenés turnos próximos. <Link href="/chat?nuevo=1" className="enlace">Pedir un acompañante</Link></p>
        ) : (
          <ul className="lista-turnos">
            {proximos.map((p) => (
              <li key={p.id}>
                <Link href={`/seguimiento?id=${p.id}`} className="turno-fila">
                  <span className="estado confirmado">Confirmado</span>
                  <span><b>{fechaLarga(p.fecha)} · {p.hora} hs</b><br />{p.necesidad} con {buscarAT(p.atId)?.nombre}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link href="/mis-turnos" className="enlace">📅 Ver todos en el calendario →</Link>

        {/* Turnos anteriores con su comprobante */}
        <h2>Turnos anteriores y comprobantes</h2>
        {anteriores.length === 0 ? (
          <p className="subtitulo-chico">Cuando termines un acompañamiento, acá vas a ver su comprobante de atención.</p>
        ) : (
          <ul className="lista-turnos">
            {anteriores.map((p) => {
              const at = buscarAT(p.atId);
              const finalizado = p.estado === "finalizado";
              return (
                <li key={p.id} className="turno-fila turno-anterior">
                  <span className={`estado ${p.estado}`}>{finalizado ? "Finalizado" : "Cancelado"}</span>
                  <span className="turno-detalle">
                    <b>{fechaLarga(p.fecha)} · {p.hora} hs</b>
                    <br />
                    {p.necesidad} con {at?.nombre} · {p.lugar}
                    {p.calificacion && <> · <span className="estrellas">{"★".repeat(p.calificacion.estrellas)}</span></>}
                  </span>
                  <span className="turno-enlaces">
                    {finalizado ? (
                      <>
                        <a href={`/comprobante?id=${p.id}`} target="_blank" rel="noopener" className="enlace">📄 Comprobante de atención ↗</a>
                        <a href={`/portal?id=${p.id}`} target="_blank" rel="noopener" className="enlace">🩺 Estudios ↗</a>
                      </>
                    ) : (
                      <Link href={`/seguimiento?id=${p.id}`} className="enlace">Ver detalle</Link>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        {/* Datos personales */}
        <h2>Mis datos</h2>
        <div className="datos">
          <div className="dato"><h3>Nombre</h3><p>{sesion.nombre}</p></div>
          <div className="dato"><h3>Email</h3><p>{sesion.email}</p></div>
          <div className="dato"><h3>Fecha de nacimiento</h3><p>{sesion.fechaNacimiento ? `${fechaConAnio(sesion.fechaNacimiento)} (${edad} años)` : "—"}</p></div>
          <div className="dato"><h3>Apoyos informados</h3><p>{textoCondiciones(sesion) || "Ninguno"}</p></div>
        </div>
        <p className="ayuda">El nombre, el email y la fecha de nacimiento no se pueden cambiar.</p>

        <form className="formulario caja-perfil" onSubmit={guardarDatos}>
          <h3>Editar dirección y apoyos</h3>
          <label htmlFor="direccion">Dirección (para que te pasen a buscar)</label>
          <input id="direccion" autoComplete="street-address" maxLength={150} value={direccion} onChange={(e) => setDireccion(e.target.value)} placeholder={`Calle y número, ${sesion.localidad}`} />
          <CampoCondiciones marcadas={condiciones} otra={otra} onCambiar={(m, o) => { setCondiciones(m); setOtra(o); }} />
          <button type="submit" className="boton ancho">Guardar cambios</button>
          {guardado && <p className="ok" role="status">{guardado}</p>}
        </form>

        <form className="formulario caja-perfil" onSubmit={guardarPassword}>
          <h3>Cambiar contraseña</h3>
          <label htmlFor="pass-actual">Contraseña actual</label>
          <input id="pass-actual" type="password" autoComplete="current-password" required value={passActual} onChange={(e) => setPassActual(e.target.value)} />
          <label htmlFor="pass-nueva">Contraseña nueva</label>
          <input id="pass-nueva" type="password" autoComplete="new-password" required minLength={6} value={passNueva} onChange={(e) => setPassNueva(e.target.value)} />
          <button type="submit" className="boton ancho">Cambiar contraseña</button>
          {msgPass && <p className={msgPass.ok ? "ok" : "error"} role="status">{msgPass.texto}</p>}
        </form>

        {/* Reclamos */}
        <h2>Mis reclamos</h2>
        {reclamos.length === 0 ? (
          <p className="subtitulo-chico">No hiciste reclamos.</p>
        ) : (
          <ul className="opiniones">
            {reclamos.map((r) => (
              <li key={r.fecha} className="opinion">
                <div className="opinion-cabecera">
                  <b>{buscarAT(r.atId)?.nombre}</b>
                  <span className="subtitulo-chico">{new Date(r.fecha).toLocaleDateString("es-AR")} · Pedido {r.pedidoId} · En revisión</span>
                </div>
                <p>{r.motivo}{r.detalle ? `: “${r.detalle}”` : ""}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
