"use client";

// Muestra estrellas; si recibe onCambiar, se pueden elegir (como botones de radio)
export default function Estrellas({ valor, onCambiar }: { valor: number; onCambiar?: (n: number) => void }) {
  if (!onCambiar) {
    return (
      <span className="estrellas" aria-label={`${valor} de 5 estrellas`}>
        {"★".repeat(valor)}
        <span className="estrellas-vacias">{"★".repeat(5 - valor)}</span>
      </span>
    );
  }
  return (
    <fieldset className="estrellas-elegir">
      <legend className="solo-lectores">Calificación</legend>
      {[1, 2, 3, 4, 5].map((n) => (
        <label key={n} className={n <= valor ? "llena" : ""}>
          <input type="radio" name="estrellas" value={n} checked={valor === n} onChange={() => onCambiar(n)} className="solo-lectores" />
          <span aria-hidden="true">★</span>
          <span className="solo-lectores">{n} {n === 1 ? "estrella" : "estrellas"}</span>
        </label>
      ))}
    </fieldset>
  );
}
