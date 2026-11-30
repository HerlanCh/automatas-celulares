/* =====================================================================
   CUADRÍCULA Y REPRODUCTOR
   - Cuadricula: dibuja una grilla de celdas y la "pinta" con una generación.
   - Reproductor: botones Reproducir / Paso / Reiniciar y la línea de tiempo.
   No contiene reglas: solo muestra lo que calcula reglas.js.
   ===================================================================== */

const NOMBRES = {
  incendio: ["Espacio vacío", "Árbol sano", "Árbol en llamas", "Árbol quemado"],
  rumor: ["Desinformado", "Difusor", "Verificador", "Desinteresado"],
};

// Si la persona pidió "reducir movimiento" en su sistema, no animamos.
const sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)");
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";

/** Pequeño "salto" de una celda que acaba de cambiar (ayuda a seguir la propagación). */
function saltar(celda, retraso = 0) {
  if (sinMovimiento.matches) return;
  celda.animate(
    [{ transform: "scale(0.7)" }, { transform: "scale(1.08)", offset: 0.6 }, { transform: "scale(1)" }],
    { duration: 320, delay: retraso, easing: EASE_OUT },
  );
}

// Foco: cuando se elige una celda o un estado, aquí se guarda cómo salir.
// app.js lo usa con la tecla Escape y al hacer clic fuera de la cuadrícula.
const foco = { salir: null };

class Cuadricula {
  /**
   * @param {HTMLElement} contenedor  dónde se dibuja
   * @param {{tipo: "incendio"|"rumor", tamano: number, nombre: string}} opciones
   */
  constructor(contenedor, { tipo, tamano, nombre }) {
    this.tipo = tipo;
    this.tamano = tamano;
    this.nombre = nombre;
    this.grilla = null;
    this.alTocar = null; // función (fila, col) que se llama al tocar una celda

    this.el = document.createElement("div");
    this.el.className = `cuadricula cuadricula--${tipo}`;
    this.el.style.setProperty("--n", tamano);
    this.el.setAttribute("role", "img");

    this.celdas = [];
    for (let f = 0; f < tamano; f++) {
      for (let c = 0; c < tamano; c++) {
        const celda = document.createElement("div");
        celda.dataset.f = f;
        celda.dataset.c = c;
        this.el.append(celda);
        this.celdas.push(celda);
      }
    }
    this.el.addEventListener("click", (evento) => {
      const celda = evento.target.closest("[data-f]");
      if (celda && this.alTocar) this.alTocar(Number(celda.dataset.f), Number(celda.dataset.c));
    });
    contenedor.append(this.el);
  }

  /**
   * Pinta una generación.
   * @param anterior  generación previa (para saber qué celdas cambiaron)
   * @param marcar    deja un borde en las celdas que cambiaron (modo "Paso")
   * @param animar    las celdas que cambiaron dan un pequeño salto
   */
  pintar(grilla, anterior = null, { marcar = false, animar = false } = {}) {
    this.grilla = grilla;
    this.celdas.forEach((celda, i) => {
      const f = Math.floor(i / this.tamano);
      const c = i % this.tamano;
      const cambio = anterior !== null && anterior[f][c] !== grilla[f][c];
      celda.className = `celda e${grilla[f][c]}${cambio && marcar ? " cambio" : ""}`;
      if (cambio && animar) saltar(celda);
    });
    const n = AC.contar(grilla);
    const resumen = NOMBRES[this.tipo].map((nombre, e) => `${n[e]} ${nombre.toLowerCase()}`).join(", ");
    this.el.setAttribute("aria-label", `${this.nombre}: ${resumen}`);
    if (this.alPintar) this.alPintar(); // p. ej. el inspector se actualiza con la nueva generación
  }

  /** Resalta una celda central y sus vecinas (para explicar la vecindad). */
  marcar(fila, col, vecindad, animar = false) {
    this.limpiarMarcas();
    this.el.classList.add("con-marca");
    const centro = this.celdas[fila * this.tamano + col];
    centro.dataset.marca = "centro";
    if (animar) saltar(centro);
    vecindad.forEach(([df, dc], k) => {
      const f = fila + df;
      const c = col + dc;
      if (f >= 0 && f < this.tamano && c >= 0 && c < this.tamano) {
        const vecina = this.celdas[f * this.tamano + c];
        vecina.dataset.marca = "vecino";
        if (animar) saltar(vecina, 40 + k * 25); // las vecinas se encienden una tras otra
      }
    });
  }

  limpiarMarcas() {
    this.el.classList.remove("con-marca");
    this.celdas.forEach((celda) => delete celda.dataset.marca);
  }

  /** Muestra solo las celdas de un estado (null = todas). */
  filtrar(estado) {
    if (estado === null) delete this.el.dataset.filtro;
    else this.el.dataset.filtro = estado;
  }
}

/* ------------------------------------------------------------------ */

const icono = (nombre) => `<svg aria-hidden="true"><use href="#i-${nombre}"></use></svg>`;

class Reproductor {
  /**
   * @param {HTMLElement} contenedor
   * @param {{pistas: {historia: number[][][], cuadricula: Cuadricula}[], intervalo: number,
   *          alCambiar?: (gen: number, terminado: boolean) => void, bucle?: boolean}} opciones
   *  Una "pista" es una cuadrícula con su historia. Varias pistas avanzan juntas.
   */
  constructor(contenedor, { pistas, intervalo, alCambiar = () => {}, bucle = false }) {
    this.pistas = pistas;
    this.intervalo = intervalo;
    this.alCambiar = alCambiar;
    this.bucle = bucle;
    this.total = Math.max(...pistas.map((p) => p.historia.length - 1));
    this.gen = 0;
    this.reloj = null;

    this.el = document.createElement("div");
    this.el.className = "reproductor";
    this.el.innerHTML = `
      <button type="button" class="boton boton--primario" data-accion="alternar" title="Reproducir o pausar (Espacio)">
        ${icono("reproducir")}<span>Reproducir</span></button>
      <button type="button" class="boton" data-accion="paso" title="Avanzar una sola generación (tecla punto)">
        ${icono("paso")}<span>Paso</span></button>
      <button type="button" class="boton boton--icono" data-accion="reiniciar" title="Volver a la generación 0 (tecla R)" aria-label="Volver a la generación 0">
        ${icono("reiniciar")}</button>
      <label class="linea-tiempo">
        <span class="solo-lector">Generación</span>
        <input type="range" min="0" max="${this.total}" value="0" step="1">
      </label>
      <output class="contador-gen">Generación <b>0</b> de ${this.total}</output>`;
    contenedor.append(this.el);

    this.botonAlternar = this.el.querySelector('[data-accion="alternar"]');
    this.barra = this.el.querySelector("input");
    this.contador = this.el.querySelector(".contador-gen b");

    this.el.addEventListener("click", (evento) => {
      const boton = evento.target.closest("[data-accion]");
      if (boton) this[boton.dataset.accion]();
    });
    this.barra.addEventListener("input", () => {
      this.pausar();
      this.ir(Number(this.barra.value));
    });
    this.ir(0);
  }

  /**
   * Muestra la generación `gen` en todas las pistas.
   * marcar: bordes en lo que cambió (Paso).  animar: las celdas nuevas dan un salto.
   */
  ir(gen, { marcar = false, animar = false } = {}) {
    this.gen = gen;
    for (const { historia, cuadricula } of this.pistas) {
      const i = Math.min(gen, historia.length - 1);
      const anterior = gen > 0 ? historia[Math.min(gen - 1, historia.length - 1)] : null;
      cuadricula.pintar(historia[i], anterior, { marcar, animar });
    }
    this.barra.value = gen;
    this.barra.style.setProperty("--avance", `${(gen / this.total) * 100}%`);
    this.contador.textContent = gen;
    this.alCambiar(gen, gen === this.total);
  }

  reproducir() {
    if (this.reloj) return;
    if (this.gen === this.total) this.ir(0);
    this.reloj = setInterval(() => {
      if (this.gen < this.total) this.ir(this.gen + 1, { animar: true });
      else if (this.bucle) this.ir(0);
      else this.pausar();
    }, this.intervalo);
    this.mostrarEstado(true);
  }

  pausar() {
    clearInterval(this.reloj);
    this.reloj = null;
    this.mostrarEstado(false);
  }

  alternar() {
    if (this.reloj) this.pausar();
    else this.reproducir();
  }

  paso() {
    this.pausar();
    if (this.gen < this.total) this.ir(this.gen + 1, { marcar: true, animar: true });
  }

  reiniciar() {
    this.pausar();
    this.ir(0);
  }

  mostrarEstado(reproduciendo) {
    this.botonAlternar.innerHTML = reproduciendo
      ? `${icono("pausa")}<span>Pausar</span>`
      : `${icono("reproducir")}<span>Reproducir</span>`;
    this.botonAlternar.setAttribute("aria-pressed", reproduciendo);
    // avisa a la página (el punto de "En vivo" se enciende mientras corre)
    document.dispatchEvent(new CustomEvent("reproduccion", { detail: reproduciendo }));
  }

  destruir() {
    this.pausar();
  }
}

window.NOMBRES = NOMBRES;
window.Cuadricula = Cuadricula;
window.Reproductor = Reproductor;
window.icono = icono;
window.saltar = saltar;
