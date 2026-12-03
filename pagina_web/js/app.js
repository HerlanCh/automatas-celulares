/* =====================================================================
   APP: navegación entre pasos, teclado y barra superior.
   Muestra el paso actual usando la información de pasos.js.
   ===================================================================== */

const $ = (selector) => document.querySelector(selector);

const el = {
  estudio: $(".estudio"),
  bloques: $("#bloques"),
  marcas: $("#marcas"),
  numero: $("#numero-paso"),
  total: $("#total-pasos"),
  figura: $("#figura"),
  leyendaFigura: $("#leyenda-figura"),
  escena: $("#escena"),
  pie: $("#pie"),
  contenido: $("#contenido"),
  titulo: $("#titulo"),
  idea: $("#idea"),
  texto: $("#texto"),
  extra: $("#extra"),
  anterior: $("#anterior"),
  siguiente: $("#siguiente"),
};

const BLOQUES = [
  { id: "incendio", nombre: "Incendio forestal" },
  { id: "rumores", nombre: "Noticias falsas" },
  { id: "cierre", nombre: "Conclusión" },
];

let actual = -1;
let reproductor = null; // el reproductor del paso actual (si tiene)
let limpiar = null;     // qué detener al salir del paso (animaciones que corren solas)

// Nombres cortos para la leyenda que acompaña a cada figura
const LEYENDA_CORTA = {
  incendio: ["Vacío", "Sano", "En llamas", "Quemado"],
  rumor: ["Desinformado", "Difusor", "Verificador", "Desinteresado"],
};
function pintarLeyendaFigura(tipo) {
  el.leyendaFigura.hidden = !tipo;
  el.leyendaFigura.innerHTML = !tipo ? "" : [0, 1, 2, 3]
    .map((e) => `<li><span class="muestra muestra--${tipo} e${e}" aria-hidden="true"></span>${LEYENDA_CORTA[tipo][e]}</li>`)
    .join("");
}

/** Marca (o desmarca) un botón como el actual, también para lectores de pantalla. */
function marcarActual(boton, esActual, valor) {
  if (esActual) boton.setAttribute("aria-current", valor);
  else boton.removeAttribute("aria-current");
}

/** Reinicia una animación de CSS quitando y volviendo a poner su clase. */
function reanimar(elemento, clase) {
  elemento.classList.remove(clase);
  void elemento.offsetWidth; // fuerza al navegador a "olvidar" la animación anterior
  elemento.classList.add(clase);
}

/* ------------------------- barra superior ------------------------- */
function armarBarra() {
  el.total.textContent = PASOS.length;
  el.bloques.innerHTML = BLOQUES.map((b) =>
    `<button type="button" data-bloque="${b.id}">${b.nombre}</button>`).join("");
  el.bloques.addEventListener("click", (evento) => {
    const boton = evento.target.closest("button");
    if (boton) irA(PASOS.findIndex((p) => p.bloque === boton.dataset.bloque));
  });

  // una pequeña separación cada vez que empieza un bloque nuevo
  el.marcas.innerHTML = PASOS.map((p, i) => {
    const nuevo = i > 0 && p.bloque !== PASOS[i - 1].bloque ? "nuevo-bloque" : "";
    return `<li class="${nuevo}"><button type="button" data-i="${i}" title="${i + 1}. ${p.titulo}" aria-label="Paso ${i + 1}: ${p.titulo}"><span></span></button></li>`;
  }).join("");
  el.marcas.addEventListener("click", (evento) => {
    const boton = evento.target.closest("button");
    if (boton) irA(Number(boton.dataset.i));
  });
}

/* --------------------------- mostrar paso -------------------------- */
function irA(indice) {
  if (indice < 0 || indice >= PASOS.length || indice === actual) return;
  if (limpiar) limpiar();
  limpiar = null;
  reproductor = null;
  foco.salir = null; // el foco del paso anterior ya no existe
  actual = indice;
  const paso = PASOS[indice];

  // 1. limpiar lo anterior
  el.escena.replaceChildren();
  el.escena.className = "toma__escena";
  el.escena.style.removeProperty("--cols");
  el.pie.replaceChildren();
  el.extra.replaceChildren();

  // 2. textos del panel derecho
  el.figura.textContent = paso.figura;
  pintarLeyendaFigura(paso.leyenda);
  el.titulo.innerHTML = paso.titulo;
  el.texto.innerHTML = paso.texto.map((t) => `<p>${t}</p>`).join("");
  el.texto.hidden = paso.texto.length === 0;
  el.idea.textContent = paso.idea;
  el.contenido.scrollTop = 0;

  // 3. armar la simulación del paso
  el.estudio.classList.toggle("estudio--ancho", Boolean(paso.ancho));
  const devuelto = paso.montar({ escena: el.escena, pie: el.pie, extra: el.extra, irA });
  reproductor = devuelto instanceof Reproductor ? devuelto : null;
  if (devuelto && typeof devuelto.destruir === "function") limpiar = () => devuelto.destruir();
  el.pie.hidden = !reproductor;

  // 4. barra superior, botones y dirección (#paso-5)
  el.numero.textContent = indice + 1;
  el.bloques.querySelectorAll("button").forEach((b) =>
    marcarActual(b, b.dataset.bloque === paso.bloque, "true"));
  el.marcas.querySelectorAll("button").forEach((b, i) => {
    b.dataset.estado = i < indice ? "visto" : i === indice ? "actual" : "";
    marcarActual(b, i === indice, "step");
  });
  el.anterior.hidden = indice === 0;
  el.siguiente.innerHTML = indice === 0 ? `<span>Comenzar</span>${icono("siguiente")}`
    : indice === PASOS.length - 1 ? `${icono("reiniciar")}<span>Volver al inicio</span>`
    : `<span>Siguiente</span>${icono("siguiente")}`;
  try { history.replaceState(null, "", `#paso-${indice + 1}`); } catch { /* algunos navegadores lo bloquean en file:// */ }
  document.title = `${indice + 1}. ${paso.titulo} · Autómatas celulares`;

  // 5. el contenido del paso aparece suavemente
  reanimar(el.estudio, "entra");
}

/* ----------------------------- teclado ----------------------------- */
document.addEventListener("keydown", (evento) => {
  if (evento.altKey || evento.ctrlKey || evento.metaKey) return;
  const enBarraDeTiempo = evento.target.matches?.('input[type="range"]');
  const enBoton = evento.target.matches?.("button");

  switch (evento.key) {
    case "ArrowRight":
    case "PageDown":
      if (enBarraDeTiempo) return;
      evento.preventDefault();
      irA(actual + 1);
      break;
    case "ArrowLeft":
    case "PageUp":
      if (enBarraDeTiempo) return;
      evento.preventDefault();
      irA(actual - 1);
      break;
    case "Home":
      if (enBarraDeTiempo) return;
      irA(0);
      break;
    case "End":
      if (enBarraDeTiempo) return;
      irA(PASOS.length - 1);
      break;
    case " ":
      if (enBoton || !reproductor) return; // en un botón, Espacio lo presiona
      evento.preventDefault();
      reproductor.alternar();
      break;
    case ".":
      if (reproductor) reproductor.paso();
      break;
    case "Escape":
      if (foco.salir) foco.salir();
      break;
    case "r":
    case "R":
      if (reproductor) reproductor.reiniciar();
      break;
  }
});

// Salir del foco haciendo clic fuera de la cuadrícula.
// Los demás controles (Paso, Reproducir, Siguiente...) no quitan la selección.
document.addEventListener("click", (evento) => {
  if (!foco.salir) return;
  const enAlgoUtil = evento.target.closest(".cuadricula, .inspector, .nota, .reproductor, button");
  if (!enAlgoUtil) foco.salir();
});

el.anterior.addEventListener("click", () => irA(actual - 1));
// en el último paso, el botón vuelve al inicio
el.siguiente.addEventListener("click", () => irA(actual === PASOS.length - 1 ? 0 : actual + 1));

/* ------------------------------ inicio ----------------------------- */
armarBarra();
const desdeDireccion = Number((location.hash.match(/paso-(\d+)/) || [])[1]);
irA(desdeDireccion >= 1 && desdeDireccion <= PASOS.length ? desdeDireccion - 1 : 0);
