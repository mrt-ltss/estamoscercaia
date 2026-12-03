import { GoogleGenAI } from "@google/genai";
import { ATS } from "@/lib/at-data";

// Datos que manda el chat
type Pedido = {
  necesidad: string;
  dia: string;
  hora: string;
  lugar: string;
  zona: string;
  edad?: number | null;
  condicion?: string;
};

// Lo que devolvemos al chat
type Recomendacion = { id: string; puntaje: number; motivo: string };

// Modelos a probar en orden: si uno está saturado (503) o no existe, pasa al siguiente
const MODELOS = [
  process.env.GEMINI_MODEL,
  "gemini-3.5-flash-lite", // rápido y con menos demanda: va primero
  "gemini-3.6-flash",
  "gemini-3.8-flash",
  "gemini-flash-latest",
].filter((m, i, lista): m is string => !!m && lista.indexOf(m) === i);

// Tiempo máximo por intento, para que el chat no quede colgado
const TIEMPO_MAXIMO_MS = 12000;

export async function POST(request: Request) {
  const pedido = (await request.json()) as Pedido;

  // Si no hay clave, devolvemos todos sin ordenar para que la demo no se rompa
  if (!process.env.GEMINI_API_KEY) {
    return Response.json({ recomendaciones: respaldo(pedido), conIA: false, error: "No se encontró GEMINI_API_KEY" });
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  // El ORDEN lo calcula el código (reglas claras); la IA filtra por horario y explica
  const puntajes = new Map(ATS.map((a) => [a.id, puntajeCodigo(a, pedido)]));
  const ordenados = [...ATS].sort((a, b) => puntajes.get(b.id)! - puntajes.get(a.id)!);

  const prompt = `
Sos el sistema de matching de EstamosCercaIA, una app que conecta a personas que
deben ir a un turno médico, estudio o gestión de salud con acompañantes (no médicos).

PEDIDO DEL USUARIO
- Qué necesita: ${pedido.necesidad}
- Día: ${pedido.dia}
- Hora: ${pedido.hora}
- Hospital o centro médico: ${pedido.lugar}
- Zona donde vive: ${pedido.zona}
- Edad de quien pide: ${pedido.edad ?? "no informada"}
- Apoyos que necesita (opcional): ${pedido.condicion || "ninguno informado"}

ACOMPAÑANTES, YA ORDENADOS POR CERCANÍA, AFINIDAD Y EXPERIENCIA (JSON)
${JSON.stringify(
  ordenados.map((a) => ({
    id: a.id,
    nombre: a.nombre,
    zona: a.zona,
    experiencia: a.experiencia,
    especialidades: a.especialidades,
    horarios: a.horarios,
    descripcion: a.descripcion,
    movilidad: a.movilidad,
  }))
)}

INSTRUCCIONES
1. Descartá (no incluyas) a quien no trabaje ese día u horario según "horarios".
2. Devolvé al resto en el MISMO ORDEN en que vienen. No los reordenes.
3. Para cada uno escribí un "motivo" breve (máx. 20 palabras), en español rioplatense,
   dirigido al usuario, explicando por qué le sirve. Si vive en la misma localidad que
   el usuario, mencionalo primero. Si el usuario informó apoyos (silla de ruedas, etc.)
   y el acompañante tiene experiencia en eso, mencionalo con respeto.
4. Usá SOLO datos que figuran en el JSON, tal cual. No exageres ni inventes:
   - Decí los años de experiencia exactos. Nunca "gran" ni "amplia" experiencia.
   - No inventes cercanías entre localidades.
5. En "puntaje" poné 0 (lo calcula el sistema).
6. Usá solo los "id" de la lista. No inventes acompañantes.
7. No des consejos médicos.`;

  const errores: string[] = [];

  for (const modelo of MODELOS) {
    try {
      const respuesta = await ai.models.generateContent({
        model: modelo,
        contents: prompt,
        config: {
          abortSignal: AbortSignal.timeout(TIEMPO_MAXIMO_MS),
          temperature: 0.2,
          responseMimeType: "application/json",
          responseJsonSchema: {
            type: "object",
            properties: {
              recomendaciones: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "string" },
                    puntaje: { type: "number", description: "0 a 100" },
                    motivo: { type: "string" },
                  },
                  required: ["id", "puntaje", "motivo"],
                },
              },
            },
            required: ["recomendaciones"],
          },
        },
      });

      const datos = JSON.parse(respuesta.text ?? "{}") as { recomendaciones?: Recomendacion[] };

      // Nos quedamos solo con ids que existen de verdad
      const idsValidos = new Set(ATS.map((a) => a.id));
      const recomendaciones = (datos.recomendaciones ?? [])
        .filter((r) => idsValidos.has(r.id))
        .map((r) => ({ ...r, puntaje: puntajes.get(r.id)! }))
        .sort((a, b) => b.puntaje - a.puntaje);

      return Response.json({ recomendaciones, conIA: true, modelo });
    } catch (error) {
      const detalle = error instanceof Error ? error.message : String(error);
      console.error(`Error con el modelo ${modelo}:`, detalle);
      errores.push(`${modelo}: ${detalle}`);
      // Sigue con el próximo modelo de la lista
    }
  }

  // Ningún modelo respondió: plan B
  return Response.json({ recomendaciones: respaldo(pedido), conIA: false, error: errores });
}

// Plan B: todos los acompañantes ordenados por el puntaje del código, sin motivo de la IA
function respaldo(pedido: Pedido): Recomendacion[] {
  return ATS.map((a) => ({ id: a.id, puntaje: puntajeCodigo(a, pedido), motivo: "" })).sort(
    (a, b) => b.puntaje - a.puntaje
  );
}

// Pasa a minúsculas y saca acentos: "Garín" y "garin" quedan iguales
function normalizar(texto: string): string {
  return texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

// Puntaje de 0 a 100 calculado con reglas fijas
function puntajeCodigo(a: (typeof ATS)[number], pedido: Pedido): number {
  const zonaAT = normalizar(a.zona);
  const zonaUsuario = normalizar(pedido.zona ?? "");
  const lugar = normalizar(pedido.lugar ?? "");
  const necesidad = normalizar(`${pedido.necesidad ?? ""} ${pedido.condicion ?? ""}`);
  let puntaje = 0;

  // Vive en la misma localidad que el usuario: lo más importante (+45)
  if (zonaUsuario && (zonaAT.includes(zonaUsuario) || zonaUsuario.includes(zonaAT))) puntaje += 45;

  // El hospital queda en la localidad del acompañante, ej. "Hospital de Escobar" y "Belén de Escobar" (+20)
  const palabrasZona = zonaAT.split(/\s+/).filter((p) => p.length > 3);
  if (palabrasZona.some((p) => lugar.includes(p))) puntaje += 20;

  // Afinidad: palabras de lo que necesita que aparecen en su perfil (+10 por palabra, hasta 20)
  const perfil = normalizar(
    [...a.especialidades, a.descripcion, ...a.tiposDeCaso.map((t) => t.tipo)].join(" ")
  );
  const palabrasNecesidad = necesidad.split(/[^a-z0-9]+/).filter((p) => p.length > 4);
  const coincidencias = palabrasNecesidad.filter((p) => perfil.includes(p.slice(0, 6))).length;
  puntaje += Math.min(coincidencias * 10, 25);

  // Experiencia: 2 puntos por año, hasta 15
  puntaje += Math.min(a.experiencia * 2, 15);

  return Math.min(puntaje, 100);
}
