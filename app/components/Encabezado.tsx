"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cerrarSesion, escucharSesion, obtenerSesion, type Sesion } from "@/lib/auth";
import BotonTema from "./BotonTema";

export default function Encabezado() {
  const router = useRouter();
  const [sesion, setSesion] = useState<Sesion | null>(null);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    const actualizar = () => {
      setSesion(obtenerSesion());
      setListo(true);
    };
    actualizar();
    return escucharSesion(actualizar);
  }, []);

  function salir() {
    cerrarSesion();
    router.push("/");
  }

  return (
    <header className="encabezado">
      <Link href="/" className="logo">
  <img src="/logo.png" alt="" className="logo-img" />
  EstamosCercaIA
</Link>
      <nav className="menu">
        {!listo ? null : sesion ? (
          <>
            <Link href="/chat?nuevo=1" className="enlace">Pedir acompañante</Link>
            <Link href="/mis-turnos" className="enlace">Mis turnos</Link>
            <Link href="/perfil" className="usuario" aria-label="Mi perfil">
              <span className="usuario-inicial">{sesion.nombre[0]?.toUpperCase()}</span>
              <span className="usuario-nombre">Mi perfil</span>
            </Link>
            <button onClick={salir} className="enlace boton-texto">Salir</button>
          </>
        ) : (
          <>
            <Link href="/login" className="enlace">Ingresar</Link>
            <Link href="/registro" className="boton-chico">Registrarse</Link>
          </>
        )}
        <BotonTema />
      </nav>
    </header>
  );
}
