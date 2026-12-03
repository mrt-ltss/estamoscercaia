"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ingresar } from "@/lib/auth";
import Encabezado from "@/app/components/Encabezado";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    const problema = ingresar(email, password);
    if (problema) return setError(problema);
    router.push("/chat?nuevo=1");
  }

  return (
    <main className="pagina">
      <Encabezado />
      <section className="formulario auth">
        <h2>Ingresar</h2>
        <p className="subtitulo-chico">Entrá para pedir un acompañante.</p>
        <form onSubmit={enviar}>
          <label htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />

          <label htmlFor="password">Contraseña</label>
          <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />

          {error && <p className="error" role="alert">{error}</p>}

          <button type="submit" className="boton ancho">Ingresar</button>
        </form>
        <p className="auth-pie">
          ¿No tenés cuenta? <Link href="/registro" className="enlace">Registrate</Link>
        </p>
        <p className="nota">Versión de demostración: la cuenta se guarda solo en este navegador. No uses una contraseña real.</p>
      </section>
    </main>
  );
}
