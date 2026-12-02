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
    experiencia: 1,
    especialidades: ["Turnos médicos", "Buen manejo de trámites PAMI"],
    horarios: "Martes y Jueves, 7:00 a 12:00",
    verificado: true,
    documentacion: ["DNI validado", "Antecedentes penales",],
    descripcion: "Acompaña a adultos mayores a estudios y consultas. Con experiencia en trámites PAMI, organizada con la documentación.",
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
    documentacion: ["DNI validado", "Antecedentes penales", "Experiencia con adulto mayores en sillas de ruedas"],
    descripcion: "Experiencia en traslados y acompañamiento de personas con movilidad reducida. Con vehiculo",
  },

];