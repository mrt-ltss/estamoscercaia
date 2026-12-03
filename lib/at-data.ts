// Datos de EJEMPLO para la demo: no son personas ni profesionales reales.
// Avatares: estilo "Notionists" de Zoish vía DiceBear, licencia CC0 1.0 (dominio público).
// Fotos: caras generadas por IA de personas que NO existen (generated.photos, uso no comercial con atribución).

export type Dia = "lun" | "mar" | "mie" | "jue" | "vie" | "sab" | "dom";

export type AT = {
  id: string;
  nombre: string;
  tipo: string;
  avatar: string; // ilustración CC0 dentro de /public/avatars (respaldo)
  foto: string; // foto realista dentro de /public/fotos (si no existe, se usa el avatar)
  edad: number;
  zona: string;
  experiencia: number; // años
  especialidades: string[];
  horarios: string; // texto que lee la IA
  disponibilidad: Partial<Record<Dia, [number, number]>>; // hora de inicio y fin por día
  verificado: boolean;
  documentacion: string[];
  descripcion: string;
  formacion: string[];
  idiomas: string[];
  movilidad: string;
  estadisticas: {
    casosAtendidos: number;
    calificacion: number; // de 1 a 5
    opiniones: number;
    puntualidad: number; // % de llegadas a tiempo
    respuestaMin: number; // minutos promedio para aceptar un pedido
    repiten: number; // % de familias que lo vuelven a elegir
  };
  tiposDeCaso: { tipo: string; cantidad: number }[];
};

export const DIAS: { clave: Dia; nombre: string }[] = [
  { clave: "lun", nombre: "Lun" },
  { clave: "mar", nombre: "Mar" },
  { clave: "mie", nombre: "Mié" },
  { clave: "jue", nombre: "Jue" },
  { clave: "vie", nombre: "Vie" },
  { clave: "sab", nombre: "Sáb" },
  { clave: "dom", nombre: "Dom" },
];

const todosLosDias = (desde: number, hasta: number) =>
  Object.fromEntries(DIAS.map((d) => [d.clave, [desde, hasta]])) as AT["disponibilidad"];

export const ATS: AT[] = [
  {
    id: "1",
    nombre: "María G.",
    tipo: "Acompañante",
    avatar: "/avatars/1.svg",
    foto: "/fotos/1.jpg",
    edad: 34,
    zona: "Belén de Escobar",
    experiencia: 1,
    especialidades: ["Turnos médicos", "Trámites PAMI"],
    horarios: "Martes y jueves, 7:00 a 12:00",
    disponibilidad: { mar: [7, 12], jue: [7, 12] },
    verificado: true,
    documentacion: ["DNI validado", "Antecedentes penales"],
    descripcion:
      "Acompaña a adultos mayores a estudios y consultas. Con experiencia en trámites PAMI, organizada con la documentación.",
    formacion: ["Curso de Acompañante Terapéutico (en curso)", "Primeros auxilios"],
    idiomas: ["Español"],
    movilidad: "Transporte público",
    estadisticas: { casosAtendidos: 38, calificacion: 4.6, opiniones: 21, puntualidad: 95, respuestaMin: 25, repiten: 62 },
    tiposDeCaso: [
      { tipo: "Turnos médicos", cantidad: 22 },
      { tipo: "Trámites PAMI", cantidad: 11 },
      { tipo: "Análisis clínicos", cantidad: 5 },
    ],
  },
  {
    id: "2",
    nombre: "Julián R.",
    tipo: "Acompañante",
    avatar: "/avatars/2.svg",
    foto: "/fotos/2.jpg",
    edad: 41,
    zona: "Garín",
    experiencia: 3,
    especialidades: ["Movilidad reducida", "Silla de ruedas"],
    horarios: "Todos los días, 8:00 a 20:00",
    disponibilidad: todosLosDias(8, 20),
    verificado: true,
    documentacion: ["DNI validado", "Antecedentes penales", "Experiencia con adultos mayores en silla de ruedas"],
    descripcion: "Experiencia en traslados y acompañamiento de personas con movilidad reducida. Con vehículo.",
    formacion: ["Sin estudios profesionales", "Traslado seguro de pacientes"],
    idiomas: ["Español"],
    movilidad: "Auto propio adaptado",
    estadisticas: { casosAtendidos: 214, calificacion: 4.8, opiniones: 132, puntualidad: 97, respuestaMin: 12, repiten: 78 },
    tiposDeCaso: [
      { tipo: "Movilidad reducida", cantidad: 120 },
      { tipo: "Estudios por imágenes", cantidad: 54 },
      { tipo: "Turnos médicos", cantidad: 40 },
    ],
  },
  {
    id: "3",
    nombre: "Lucía F.",
    tipo: "Acompañante",
    avatar: "/avatars/3.svg",
    foto: "/fotos/3.jpg",
    edad: 29,
    zona: "Pilar",
    experiencia: 5,
    especialidades: ["Estudios con sedación", "Oncología", "Contención emocional"],
    horarios: "Lunes a viernes, 6:00 a 14:00",
    disponibilidad: { lun: [6, 14], mar: [6, 14], mie: [6, 14], jue: [6, 14], vie: [6, 14] },
    verificado: true,
    documentacion: ["DNI validado", "Antecedentes penales", "Matrícula de Acompañante Terapéutico"],
    descripcion:
      "Acompaña a pacientes en estudios que requieren sedación y tratamientos largos. Muy cuidadosa con la contención de pacientes y familias.",
    formacion: ["Tecnicatura en Acompañamiento Terapéutico", "Taller de cuidados paliativos"],
    idiomas: ["Español", "Inglés"],
    movilidad: "Auto propio",
    estadisticas: { casosAtendidos: 356, calificacion: 4.9, opiniones: 201, puntualidad: 99, respuestaMin: 9, repiten: 84 },
    tiposDeCaso: [
      { tipo: "Estudios con sedación", cantidad: 160 },
      { tipo: "Oncología", cantidad: 120 },
      { tipo: "Turnos médicos", cantidad: 76 },
    ],
  },
  {
    id: "4",
    nombre: "Roberto S.",
    tipo: "Acompañante",
    avatar: "/avatars/4.svg",
    foto: "/fotos/4.jpg",
    edad: 58,
    zona: "Del Viso",
    experiencia: 12,
    especialidades: ["Adultos mayores", "Deterioro cognitivo", "Trámites PAMI"],
    horarios: "Lunes, miércoles y viernes, 8:00 a 18:00",
    disponibilidad: { lun: [8, 18], mie: [8, 18], vie: [8, 18] },
    verificado: true,
    documentacion: ["DNI validado", "Antecedentes penales", "Certificado de cuidador domiciliario"],
    descripcion:
      "Enfermero jubilado. Acompaña a adultos mayores con deterioro cognitivo y ayuda a la familia a organizar turnos y medicación registrada.",
    formacion: ["Enfermería (jubilado)", "Cuidador domiciliario certificado"],
    idiomas: ["Español", "Italiano"],
    movilidad: "Auto propio",
    estadisticas: { casosAtendidos: 612, calificacion: 4.9, opiniones: 340, puntualidad: 98, respuestaMin: 20, repiten: 88 },
    tiposDeCaso: [
      { tipo: "Adultos mayores", cantidad: 380 },
      { tipo: "Trámites PAMI", cantidad: 150 },
      { tipo: "Internaciones breves", cantidad: 82 },
    ],
  },
  {
    id: "5",
    nombre: "Camila V.",
    tipo: "Acompañante",
    avatar: "/avatars/5.svg",
    foto: "/fotos/5.jpg",
    edad: 26,
    zona: "Derqui",
    experiencia: 2,
    especialidades: ["Niños y adolescentes", "Salud mental", "Turnos médicos"],
    horarios: "Lunes a sábado, 14:00 a 21:00",
    disponibilidad: { lun: [14, 21], mar: [14, 21], mie: [14, 21], jue: [14, 21], vie: [14, 21], sab: [14, 21] },
    verificado: true,
    documentacion: ["DNI validado", "Antecedentes penales", "Estudiante avanzada de Psicología"],
    descripcion:
      "Estudiante de Psicología. Acompaña a chicos y adolescentes a turnos, y a personas que necesitan apoyo en consultas de salud mental.",
    formacion: ["Psicología (5.º año)", "Curso de Acompañante Terapéutico"],
    idiomas: ["Español", "Lengua de Señas Argentina (básica)"],
    movilidad: "Transporte público",
    estadisticas: { casosAtendidos: 71, calificacion: 4.7, opiniones: 40, puntualidad: 94, respuestaMin: 15, repiten: 70 },
    tiposDeCaso: [
      { tipo: "Niños y adolescentes", cantidad: 36 },
      { tipo: "Salud mental", cantidad: 24 },
      { tipo: "Turnos médicos", cantidad: 11 },
    ],
  },
  {
    id: "6",
    nombre: "Diego M.",
    tipo: "Acompañante",
    avatar: "/avatars/6.svg",
    foto: "/fotos/6.jpg",
    edad: 37,
    zona: "Ingeniero Maschwitz",
    experiencia: 6,
    especialidades: ["Rehabilitación y kinesiología", "Movilidad reducida", "Postoperatorio"],
    horarios: "Lunes a viernes, 9:00 a 19:00",
    disponibilidad: { lun: [9, 19], mar: [9, 19], mie: [9, 19], jue: [9, 19], vie: [9, 19] },
    verificado: true,
    documentacion: ["DNI validado", "Antecedentes penales"],
    descripcion:
      "Acompaña a personas en rehabilitación y controles postoperatorios. Ayuda con sillas de ruedas y andadores.",
    formacion: ["Acompañante Terapéutico", "Asistente de kinesiología"],
    idiomas: ["Español"],
    movilidad: "Camioneta propia",
    estadisticas: { casosAtendidos: 289, calificacion: 4.7, opiniones: 150, puntualidad: 96, respuestaMin: 18, repiten: 74 },
    tiposDeCaso: [
      { tipo: "Rehabilitación", cantidad: 140 },
      { tipo: "Postoperatorio", cantidad: 95 },
      { tipo: "Movilidad reducida", cantidad: 54 },
    ],
  },
  {
    id: "7",
    nombre: "Ana P.",
    tipo: "Acompañante",
    avatar: "/avatars/7.svg",
    foto: "/fotos/7.jpg",
    edad: 45,
    zona: "Tortuguitas",
    experiencia: 9,
    especialidades: ["Diálisis", "Análisis clínicos", "Adultos mayores"],
    horarios: "Todos los días, 5:00 a 13:00",
    disponibilidad: todosLosDias(5, 13),
    verificado: true,
    documentacion: ["DNI validado", "Antecedentes penales", "Matrícula de Acompañante Terapéutico"],
    descripcion:
      "Acompaña a pacientes en tratamientos de diálisis y análisis de madrugada. Puntual y con mucha paciencia.",
    formacion: ["Tecnicatura en Acompañamiento Terapéutico", "Primeros auxilios y RCP"],
    idiomas: ["Español", "Guaraní"],
    movilidad: "Auto propio",
    estadisticas: { casosAtendidos: 498, calificacion: 4.8, opiniones: 260, puntualidad: 99, respuestaMin: 10, repiten: 86 },
    tiposDeCaso: [
      { tipo: "Diálisis", cantidad: 260 },
      { tipo: "Análisis clínicos", cantidad: 150 },
      { tipo: "Adultos mayores", cantidad: 88 },
    ],
  },
  {
    id: "8",
    nombre: "Tomás B.",
    tipo: "Acompañante",
    avatar: "/avatars/8.svg",
    foto: "/fotos/8.jpg",
    edad: 31,
    zona: "Maquinista Savio",
    experiencia: 4,
    especialidades: ["Guardias y urgencias", "Turnos médicos", "Discapacidad"],
    horarios: "Viernes, sábados y domingos, 0:00 a 24:00",
    disponibilidad: { vie: [0, 24], sab: [0, 24], dom: [0, 24] },
    verificado: true,
    documentacion: ["DNI validado", "Antecedentes penales"],
    descripcion:
      "Disponible fines de semana y noches para guardias, urgencias y turnos. Experiencia con personas con discapacidad.",
    formacion: ["Acompañante Terapéutico", "Brigadista de emergencias (voluntario)"],
    idiomas: ["Español", "Portugués"],
    movilidad: "Moto",
    estadisticas: { casosAtendidos: 167, calificacion: 4.6, opiniones: 88, puntualidad: 93, respuestaMin: 7, repiten: 65 },
    tiposDeCaso: [
      { tipo: "Guardias y urgencias", cantidad: 90 },
      { tipo: "Turnos médicos", cantidad: 45 },
      { tipo: "Discapacidad", cantidad: 32 },
    ],
  },
];

export function buscarAT(id: string): AT | undefined {
  return ATS.find((a) => a.id === id);
}

// Localidades que cubre la app, con coordenadas aproximadas (para el mapa de la demo)
export const LOCALIDADES: { nombre: string; lat: number; lng: number }[] = [
  { nombre: "Pilar", lat: -34.4587, lng: -58.9142 },
  { nombre: "Belén de Escobar", lat: -34.3486, lng: -58.7965 },
  { nombre: "Garín", lat: -34.4246, lng: -58.7577 },
  { nombre: "Del Viso", lat: -34.4489, lng: -58.7934 },
  { nombre: "Derqui", lat: -34.4893, lng: -58.8579 },
  { nombre: "Ingeniero Maschwitz", lat: -34.3826, lng: -58.7553 },
  { nombre: "Tortuguitas", lat: -34.4733, lng: -58.7542 },
  { nombre: "Maquinista Savio", lat: -34.4096, lng: -58.7889 },
];

export const CENTROS_MEDICOS = [
  "Hospital Universitario Austral (Pilar)",
  "Hospital Sanguinetti (Pilar)",
  "Hospital Erill (Belén de Escobar)",
  "Hospital Falcón (Del Viso)",
  "Centro de salud de mi barrio",
  "Laboratorio de análisis clínicos",
];

export const NECESIDADES = [
  "Turno médico",
  "Análisis de sangre",
  "Estudio por imágenes (ecografía, resonancia)",
  "Estudio con sedación",
  "Diálisis",
  "Rehabilitación o kinesiología",
  "Control postoperatorio",
  "Consulta de salud mental",
  "Trámite PAMI u obra social",
  "Guardia o urgencia",
];

export function coordenadas(localidad: string) {
  const n = localidad.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return (
    LOCALIDADES.find((l) => n.includes(l.nombre.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""))) ??
    LOCALIDADES[0]
  );
}

// Línea LABORAL de la empresa con el interno del acompañante (nunca su número personal). Ficticia para la demo.
export function telefonoLaboral(a: AT): string {
  return `0800-345-2372 · interno ${100 + Number(a.id)}`;
}
