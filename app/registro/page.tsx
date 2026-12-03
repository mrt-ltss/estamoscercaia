"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { registrar, type Usuario } from "@/lib/auth";
import { calcularEdad, hoyISO } from "@/lib/fechas";
import { LOCALIDADES } from "@/lib/at-data";
import CampoCondiciones from "@/app/components/CampoCondiciones";
import Encabezado from "@/app/components/Encabezado";

export default function Registro() {
  const router = useRouter();
  const [datos, setDatos] = useState<Usuario>({
    nombre: "",
    email: "",
    password: "",
    localidad: "",
    fechaNacimiento: "",
    rol: "familiar",
    condiciones: [],
    condicionOtra: "",
  });
  const edad = datos.fechaNacimiento ? calcularEdad(datos.fechaNacimiento) : null;
  // Fecha máxima del calendario (hace 18 años): se calcula en el navegador, no al generar la página
  const [maxNacimiento, setMaxNacimiento] = useState<string | undefined>(undefined);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMaxNacimiento(hoyISO(18)), []);
  const [error, setError] = useState("");
  // Errores por campo: se muestran al salir del campo y se borran apenas se corrige
  const [errores, setErrores] = useState<Partial<Record<CampoValidado, string>>>({});

  function validarCampo(campo: CampoValidado, valor: string) {
    const mensaje = validar(campo, valor);
    setErrores((prev) => ({ ...prev, [campo]: mensaje }));
    return mensaje;
  }
  // Al salir del campo: valida si escribió algo (no molesta si solo pasó por encima)
  const alSalir = (campo: CampoValidado) => (e: React.FocusEvent<HTMLInputElement>) => {
    if (e.target.value !== "" || errores[campo]) validarCampo(campo, e.target.value);
  };
  // Mientras escribe: si había un error, se vuelve a revisar para borrarlo apenas está bien
  const alEscribir = (campo: CampoValidado) => (e: React.ChangeEvent<HTMLInputElement>) => {
    cambiar(campo)(e);
    if (errores[campo]) validarCampo(campo, e.target.value);
  };

  const cambiar = (campo: keyof Usuario) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setDatos({ ...datos, [campo]: e.target.value });

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    // Revisa todo y lleva el foco al primer campo con error
    const conError = (["nombre", "email", "password"] as CampoValidado[]).filter((c) => validarCampo(c, datos[c]));
    if (conError.length > 0) {
      document.getElementById(conError[0])?.focus();
      return setError("Revisá los campos marcados en rojo.");
    }
    if (edad === null || edad < 18) return setError("Para crear una cuenta tenés que ser mayor de 18 años.");
    if (!datos.localidad) return setError("Elegí tu localidad.");
    const problema = registrar(datos);
    if (problema) return setError(problema);
    router.push("/chat?nuevo=1");
  }

  return (
    <main className="pagina">
      <Encabezado />
      <section className="formulario auth">
        <h2>Crear cuenta</h2>
        <p className="subtitulo-chico">En un minuto podés pedir tu primer acompañante.</p>
        <form onSubmit={enviar} noValidate>
          <Etiqueta id="nombre" texto="Nombre y apellido" error={errores.nombre} />
          <input id="nombre" autoComplete="name" required value={datos.nombre} onChange={alEscribir("nombre")} onBlur={alSalir("nombre")}
            aria-invalid={!!errores.nombre} aria-describedby={errores.nombre ? "nombre-error" : undefined} />
          <MensajeError id="nombre" error={errores.nombre} />

          <Etiqueta id="email" texto="Email" error={errores.email} />
          <input id="email" type="email" autoComplete="email" required value={datos.email} onChange={alEscribir("email")} onBlur={alSalir("email")}
            aria-invalid={!!errores.email} aria-describedby={errores.email ? "email-error" : undefined} />
          <MensajeError id="email" error={errores.email} />

          <Etiqueta id="password" texto="Contraseña (mínimo 6 caracteres)" error={errores.password} />
          <input id="password" type="password" autoComplete="new-password" required minLength={6} value={datos.password} onChange={alEscribir("password")} onBlur={alSalir("password")}
            aria-invalid={!!errores.password} aria-describedby={errores.password ? "password-error" : undefined} />
          <MensajeError id="password" error={errores.password} />

          <label htmlFor="nacimiento">Fecha de nacimiento</label>
          <input
            id="nacimiento"
            type="date"
            autoComplete="bday"
            required
            min="1900-01-01"
            max={maxNacimiento}
            value={datos.fechaNacimiento}
            onChange={cambiar("fechaNacimiento")}
            aria-describedby="edad-ayuda"
          />
          <p id="edad-ayuda" className="ayuda">
            {edad !== null ? `Tenés ${edad} años.` : "Elegila en el calendario. Tenés que ser mayor de 18."}
          </p>

          <label htmlFor="localidad">Localidad</label>
          <select id="localidad" required value={datos.localidad} onChange={cambiar("localidad")}>
            <option value="" disabled>Elegí tu localidad</option>
            {LOCALIDADES.map((l) => (
              <option key={l.nombre} value={l.nombre}>{l.nombre}</option>
            ))}
          </select>

          <label htmlFor="rol">¿Para quién vas a pedir?</label>
          <select id="rol" value={datos.rol} onChange={cambiar("rol")}>
            <option value="familiar">Para un familiar</option>
            <option value="paciente">Para mí</option>
          </select>

          <CampoCondiciones
            marcadas={datos.condiciones ?? []}
            otra={datos.condicionOtra ?? ""}
            onCambiar={(m, o) => setDatos({ ...datos, condiciones: m, condicionOtra: o })}
          />

          {error && <p className="error" role="alert">{error}</p>}

          <button type="submit" className="boton ancho">Crear cuenta</button>
        </form>
        <p className="auth-pie">
          ¿Ya tenés cuenta? <Link href="/login" className="enlace">Ingresá</Link>
        </p>
        <p className="nota">Versión de demostración: la cuenta se guarda solo en este navegador. No uses una contraseña real.</p>
      </section>
    </main>
  );
}

type CampoValidado = "nombre" | "email" | "password";

function validar(campo: CampoValidado, valor: string): string {
  const v = valor.trim();
  if (campo === "nombre") {
    if (!v) return "Escribí tu nombre y apellido.";
    if (/[0-9]/.test(v)) return "El nombre no puede tener números.";
    if (!/^[\p{L}' .-]+$/u.test(v)) return "Usá solo letras, sin símbolos.";
    if (v.split(/\s+/).length < 2) return "Escribí tu nombre y también tu apellido.";
  }
  if (campo === "email") {
    if (!v) return "Escribí tu email.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return "Ese email no es válido. Ejemplo: nombre@gmail.com";
  }
  if (campo === "password" && valor.length < 6) return "La contraseña tiene que tener al menos 6 caracteres.";
  return "";
}

function Etiqueta({ id, texto, error }: { id: string; texto: string; error?: string }) {
  return (
    <label htmlFor={id}>
      {texto} {error && <span className="asterisco" aria-hidden="true">*</span>}
    </label>
  );
}

function MensajeError({ id, error }: { id: string; error?: string }) {
  return error ? <p id={`${id}-error`} className="error-campo">{error}</p> : null;
}
