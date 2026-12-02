export type AT = {
  id: string;
  nombre: string;
  tipo: string;
  zona: string;
  experiencia: number;
  especialidades: string[];
  horarios: string;
  verificado: boolean;
  documentacion: string[];
  descripcion: string;
};

export const ATS: AT[] = [
  {
    id: "1",
    nombre: "María G.",
    tipo: "Acompañante",
    zona: "Belén de Escobar",
    experiencia: 4,
    especialidades: ["Turnos médicos", "Camina con bastón"],
    horarios: "Lunes a viernes, 7:00 a 18:00",
    verificado: true,
    documentacion: ["DNI validado", "Antecedentes penales", "Referencias verificadas"],
    descripcion: "Acompaña a adultos mayores a estudios y consultas. Paciente y muy organizada con la documentación.",
  },
  {
    id: "2",
    nombre: "Julián R.",
    tipo: "Acompañante",
    zona: "Garín",
    experiencia: 3,
    especialidades: ["Movilidad reducida", "Silla de ruedas"],
    horarios: "Todos los días, 8:00 a 20:00",
    verificado: true,
    documentacion: ["DNI validado", "Antecedentes penales", "Experiencia acreditada"],
    descripcion: "Experiencia en traslados y acompañamiento de personas con movilidad reducida.",
  },
  {
    id: "3",
    nombre: "Lucía P.",
    tipo: "Acompañante",
    zona: "Pilar",
    experiencia: 6,
    especialidades: ["Demencia y Alzheimer", "Contención emocional"],
    horarios: "Martes a sábado, 9:00 a 17:00",
    verificado: true,
    documentacion: ["DNI validado", "Antecedentes penales", "Acompañante terapéutica matriculada"],
    descripcion: "Trayectoria en acompañamiento de personas con deterioro cognitivo. Muy buena contención emocional.",
  },
];