import { GoogleGenAI } from "@google/genai";
import { ATS } from "@/lib/at-data";

// Datos que manda el chat
type Pedido = {
  necesidad: string;
  dia: string;
  hora: string;
  lugar: string;
  zona: string;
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
    return Response.json({ recomendaciones: respaldo(), conIA: false, error: "No se encontró GEMINI_API_KEY" });
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  const prompt = `
Sos el sistema de matching de EstamosCercaIA, una app que conecta a personas que
deben ir a un turno médico, estudio o gestión de salud con acompañantes (no médicos).

PEDIDO DEL USUARIO
- Qué necesita: ${pedido.necesidad}
- Día: ${pedido.dia}
- Hora: ${pedido.hora}
- Hospital o centro médico: ${pedido.lugar}
- Zona donde vive: ${pedido.zona}

ACOMPAÑANTES DISPONIBLES (JSON)
${JSON.stringify(ATS)}

INSTRUCCIONES
1. Descartá a quien no trabaje ese día u horario según "horarios".
2. Ordená al resto con estas prioridades, de mayor a menor peso:
   a) CERCANÍA (lo más importante): quien vive en la misma localidad que el usuario va primero.
      Después, quien vive cerca del hospital o centro médico. Quien está lejos va último.
   b) Afinidad de "especialidades" y "descripcion" con lo que necesita el usuario.
   c) Experiencia en años.
3. "puntaje" de 0 a 100 coherente con ese orden (el primero tiene el más alto).
4. Para cada uno escribí un "motivo" breve (máx. 20 palabras), en español rioplatense,
   dirigido al usuario, explicando por qué se lo recomendás.
5. Usá SOLO datos que figuran en el JSON, tal cual. No exageres ni inventes:
   - Con 1 o 2 años de experiencia no digas "gran" ni "amplia" experiencia; decí la cantidad exacta.
   - No inventes cercanías: si no sabés si dos localidades son vecinas, no lo afirmes.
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
  return Response.json({ recomendaciones: respaldo(), conIA: false, error: errores });
}

// Plan B: todos los acompañantes, sin ranking de la IA
function respaldo(): Recomendacion[] {
  return ATS.map((a) => ({ id: a.id, puntaje: 0, motivo: "" }));
}
