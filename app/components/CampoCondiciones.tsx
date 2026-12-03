"use client";
import { CONDICIONES } from "@/lib/auth";

// Apoyos que la persona necesita: opcionales, para elegir mejor al acompañante
export default function CampoCondiciones({
  marcadas,
  otra,
  onCambiar,
}: {
  marcadas: string[];
  otra: string;
  onCambiar: (marcadas: string[], otra: string) => void;
}) {
  return (
    <fieldset className="condiciones">
      <legend>¿Necesitás algún apoyo especial? <span className="opcional">(opcional)</span></legend>
      <p className="ayuda">Nos ayuda a elegir un acompañante con experiencia. Solo lo ven los acompañantes que elijas.</p>
      {CONDICIONES.map((c) => (
        <label key={c} className="opcion-check">
          <input
            type="checkbox"
            checked={marcadas.includes(c)}
            onChange={(e) => onCambiar(e.target.checked ? [...marcadas, c] : marcadas.filter((x) => x !== c), otra)}
          />
          {c}
        </label>
      ))}
      <label htmlFor="condicion-otra">Otra situación o detalle</label>
      <input
        id="condicion-otra"
        maxLength={120}
        value={otra}
        onChange={(e) => onCambiar(marcadas, e.target.value)}
        placeholder="Ej.: uso oxígeno portátil"
      />
    </fieldset>
  );
}
