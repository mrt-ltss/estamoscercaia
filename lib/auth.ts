"use client";
// Login SIMULADO para la demo: los usuarios se guardan en el navegador (localStorage).
// No hay servidor ni base de datos. No usar contraseñas reales.

export type Usuario = {
  nombre: string;
  email: string;
  password: string;
  localidad: string;
  fechaNacimiento: string; // AAAA-MM-DD
  rol: "familiar" | "paciente";
  condiciones?: string[]; // opcional: apoyos que necesita (silla de ruedas, etc.)
  condicionOtra?: string;
  direccion?: string;
};

// Opciones de apoyo que se pueden marcar (todas opcionales)
export const CONDICIONES = [
  "Uso silla de ruedas",
  "Movilidad reducida (bastón, andador, muletas)",
  "Amputación o ausencia de un miembro",
  "Discapacidad visual",
  "Discapacidad auditiva o hipoacusia",
  "Deterioro cognitivo o problemas de memoria",
  "Necesito acompañamiento en salud mental",
];

export type Sesion = Omit<Usuario, "password">;

const CLAVE_USUARIOS = "ec_usuarios";
const CLAVE_SESION = "ec_sesion";
const EVENTO = "ec-sesion"; // avisa a la página que cambió la sesión

function leer<T>(clave: string, porDefecto: T): T {
  try {
    const texto = localStorage.getItem(clave);
    return texto ? (JSON.parse(texto) as T) : porDefecto;
  } catch {
    return porDefecto;
  }
}

function guardar(clave: string, valor: unknown) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    // modo incógnito o almacenamiento bloqueado: seguimos sin guardar
  }
}

export function obtenerSesion(): Sesion | null {
  return leer<Sesion | null>(CLAVE_SESION, null);
}

function iniciarSesion(u: Usuario) {
  const { password: _oculta, ...sesion } = u; // la contraseña nunca va a la sesión
  void _oculta;
  guardar(CLAVE_SESION, sesion);
  window.dispatchEvent(new Event(EVENTO));
}

export function registrar(u: Usuario): string | null {
  const usuarios = leer<Usuario[]>(CLAVE_USUARIOS, []);
  const email = u.email.trim().toLowerCase();
  if (usuarios.some((x) => x.email === email)) return "Ya existe una cuenta con ese email.";
  const nuevo = { ...u, email, nombre: u.nombre.trim(), localidad: u.localidad.trim() };
  guardar(CLAVE_USUARIOS, [...usuarios, nuevo]);
  iniciarSesion(nuevo);
  return null;
}

export function ingresar(email: string, password: string): string | null {
  const usuarios = leer<Usuario[]>(CLAVE_USUARIOS, []);
  const u = usuarios.find((x) => x.email === email.trim().toLowerCase());
  if (!u || u.password !== password) return "Email o contraseña incorrectos.";
  iniciarSesion(u);
  return null;
}

// Mi perfil: solo se pueden cambiar la condición, la dirección y la contraseña
export function actualizarPerfil(
  email: string,
  cambios: Pick<Usuario, "condiciones" | "condicionOtra" | "direccion" | "localidad">
): string | null {
  const usuarios = leer<Usuario[]>(CLAVE_USUARIOS, []);
  const u = usuarios.find((x) => x.email === email);
  if (!u) return "No encontramos tu cuenta.";
  const actualizado = { ...u, ...cambios };
  guardar(CLAVE_USUARIOS, usuarios.map((x) => (x.email === email ? actualizado : x)));
  iniciarSesion(actualizado);
  return null;
}

export function cambiarPassword(email: string, actual: string, nueva: string): string | null {
  const usuarios = leer<Usuario[]>(CLAVE_USUARIOS, []);
  const u = usuarios.find((x) => x.email === email);
  if (!u || u.password !== actual) return "La contraseña actual no es correcta.";
  if (nueva.length < 6) return "La nueva contraseña tiene que tener al menos 6 caracteres.";
  guardar(CLAVE_USUARIOS, usuarios.map((x) => (x.email === email ? { ...x, password: nueva } : x)));
  return null;
}

// Texto con las condiciones, para mostrar o mandar a la IA
export function textoCondiciones(s: Pick<Usuario, "condiciones" | "condicionOtra">): string {
  return [...(s.condiciones ?? []), s.condicionOtra?.trim()].filter(Boolean).join(", ");
}

export function cerrarSesion() {
  try {
    localStorage.removeItem(CLAVE_SESION);
  } catch {}
  window.dispatchEvent(new Event(EVENTO));
}

// Para que los componentes se enteren cuando alguien entra o sale
export function escucharSesion(callback: () => void) {
  window.addEventListener(EVENTO, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENTO, callback);
    window.removeEventListener("storage", callback);
  };
}
