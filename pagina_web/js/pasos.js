/* =====================================================================
   PASOS DE LA PRESENTACIÓN (el "guion" de la página)
   Cada paso tiene:
     bloque   -> "inicio", "incendio", "rumores" o "cierre"
     titulo   -> título grande del panel derecho
     texto    -> 1 a 3 frases cortas
     idea     -> la frase principal, justo debajo del título
     figura   -> pie de la figura principal
     leyenda  -> (opcional) "incendio" o "rumor": muestra qué significa cada color
     ancho    -> (opcional) true si la simulación necesita más espacio
     montar   -> función que arma la simulación del paso
   Para cambiar un texto, solo hay que editar este archivo.
   ===================================================================== */

const { DATOS } = window;

// Historias de cada experimento (todas las generaciones), calculadas una sola vez.
const H = {
  exp1: AC.simularIncendio(DATOS.incendio.exp1, AC.MOORE),
  exp2A: AC.simularIncendio(DATOS.incendio.exp2A, AC.MOORE),
  exp2B: AC.simularIncendio(DATOS.incendio.exp2B, AC.MOORE),
  exp3: AC.simularIncendio(DATOS.incendio.exp1, AC.VON_NEUMANN),
  caso1: AC.simularRumor(DATOS.rumores.caso1),
  caso2: AC.simularRumor(DATOS.rumores.caso2),
  caso3: AC.simularRumor(DATOS.rumores.caso3),
};
const VELOCIDAD_INCENDIO = 650; // milisegundos por generación
const VELOCIDAD_RUMOR = 300;

const ultima = (historia) => historia[historia.length - 1];
const enGen = (historia, gen) => historia[Math.min(gen, historia.length - 1)];
const pct = (valor, total) => `${((100 * valor) / total).toLocaleString("es", { maximumFractionDigits: 1 })} %`;

/* ---------------------------------------------------------------------
   PIEZAS REUTILIZABLES
   --------------------------------------------------------------------- */

/** Crea un panel por cuadrícula. `etiqueta` = título encima; `cifra` = número debajo. */
function paneles(escena, lista) {
  escena.style.setProperty("--cols", lista.length);
  escena.classList.toggle("escena--varias", lista.length > 1);
  return lista.map(({ nombre, tipo, tamano, etiqueta = "", cifra = "" }) => {
    const panel = document.createElement("figure");
    panel.className = "panel";
    if (etiqueta) {
      panel.classList.add("panel--con-cinta");
      panel.insertAdjacentHTML("beforeend", `<figcaption class="panel__cinta">${etiqueta}</figcaption>`);
    }
    const marco = document.createElement("div");
    marco.className = "panel__marco";
    panel.append(marco);
    if (cifra) {
      panel.classList.add("panel--con-cifra");
      panel.insertAdjacentHTML("beforeend", `<p class="panel__cifra"><b></b><span>${cifra}</span></p>`);
    }
    escena.append(panel);
    return { panel, cuadricula: new Cuadricula(marco, { tipo, tamano, nombre }), cifra: panel.querySelector(".panel__cifra b") };
  });
}

/** Pequeño cuadrado con el color e ícono de un estado. */
const muestra = (tipo, estado) => `<span class="muestra muestra--${tipo} e${estado}" aria-hidden="true"></span>`;

const ORDEN_ESTADOS = [1, 2, 3, 0]; // en los marcadores: primero los que cambian

/** Marcador de conteos de una sola cuadrícula. */
function tablero(extra, tipo) {
  const el = document.createElement("dl");
  el.className = "tablero";
  el.innerHTML = ORDEN_ESTADOS
    .map((e) => `<div class="tablero__fila">${muestra(tipo, e)}<dt>${NOMBRES[tipo][e]}</dt><dd data-e="${e}">0</dd></div>`)
    .join("");
  extra.append(el);
  return (grilla) => {
    const n = AC.contar(grilla);
    el.querySelectorAll("dd").forEach((dd) => (dd.textContent = n[dd.dataset.e]));
  };
}

/**
 * Marcador para comparar varias cuadrículas lado a lado.
 * columnas: [{ nombre, historia }]   filasExtra: [{ nombre, valor: (columna, gen) => texto }]
 */
function marcadorComparado(extra, tipo, columnas, filasExtra = []) {
  const tabla = document.createElement("table");
  tabla.className = `marcador marcador--${columnas.length}`;
  const encabezado = columnas.map((c) => `<th scope="col">${c.nombre}</th>`).join("");
  const filasEstados = ORDEN_ESTADOS.map((e) => `<tr><th scope="row">${muestra(tipo, e)}${NOMBRES[tipo][e]}</th>${
    columnas.map((_, i) => `<td data-e="${e}" data-i="${i}"></td>`).join("")}</tr>`).join("");
  const filasAgregadas = filasExtra.map((f, k) => `<tr class="marcador__extra"><th scope="row">${f.nombre}</th>${
    columnas.map((_, i) => `<td data-k="${k}" data-i="${i}"></td>`).join("")}</tr>`).join("");
  tabla.innerHTML = `<thead><tr><td></td>${encabezado}</tr></thead><tbody>${filasEstados}${filasAgregadas}</tbody>`;
  extra.append(tabla);
  return (gen) => {
    const conteos = columnas.map((c) => AC.contar(enGen(c.historia, gen)));
    tabla.querySelectorAll("td[data-e]").forEach((td) => (td.textContent = conteos[td.dataset.i][td.dataset.e]));
    tabla.querySelectorAll("td[data-k]").forEach((td) => (td.textContent = filasExtra[td.dataset.k].valor(Number(td.dataset.i), gen)));
  };
}

/** Conteo pequeño debajo de una cuadrícula: ícono y cantidad de cada estado. */
function conteoBajo(panel, tipo) {
  const el = document.createElement("ul");
  el.className = "panel__conteo";
  el.innerHTML = ORDEN_ESTADOS
    .map((e) => `<li>${muestra(tipo, e)}<span class="solo-lector">${NOMBRES[tipo][e]}: </span><b data-e="${e}">0</b></li>`)
    .join("");
  panel.append(el);
  return (grilla) => {
    const n = AC.contar(grilla);
    el.querySelectorAll("b").forEach((b) => (b.textContent = n[b.dataset.e]));
  };
}

/** Texto de resultado que aparece cuando la simulación termina. */
function resultado(extra, html) {
  const el = document.createElement("div");
  el.className = "resultado";
  el.setAttribute("aria-live", "polite");
  el.innerHTML = `<p class="resultado__espera">Presiona <b>Reproducir</b> para ver el resultado.</p>
                  <div class="resultado__texto">${html}</div>`;
  extra.append(el);
  return (terminado) => el.classList.toggle("listo", terminado);
}

/** Lista de estados que, al tocarlos, filtran la cuadrícula. */
function leyenda(extra, tipo, cuadriculas, grilla) {
  const descripcion = {
    incendio: ["nunca cambia", "puede incendiarse", "contagia a sus vecinos", "ya no puede arder"],
    rumor: ["aún no escuchó el rumor", "lo cree y lo comparte", "lo desmiente", "dejó de compartirlo"],
  }[tipo];
  const n = AC.contar(grilla);
  const el = document.createElement("div");
  el.className = "leyenda";
  el.setAttribute("role", "group");
  el.setAttribute("aria-label", "Mostrar solo un estado");
  el.innerHTML = [0, 1, 2, 3]
    .map((e) => `<button type="button" class="leyenda__item" data-e="${e}" aria-pressed="false">
        ${muestra(tipo, e)}<span><b>${NOMBRES[tipo][e]}</b> ${descripcion[e]}</span><span class="leyenda__n">${n[e]}</span>
      </button>`)
    .join("");
  // elegido = null muestra todos los estados (salir del foco)
  const elegir = (elegido) => {
    el.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.e) === elegido)));
    cuadriculas.forEach((c) => c.filtrar(elegido));
    foco.salir = elegido === null ? null : () => elegir(null);
  };
  el.addEventListener("click", (evento) => {
    const boton = evento.target.closest("button");
    if (!boton) return;
    const activo = boton.getAttribute("aria-pressed") === "true";
    elegir(activo ? null : Number(boton.dataset.e)); // tocarlo otra vez lo suelta
  });
  extra.append(el);
}

/** Lista de reglas escritas en palabras: "Regla 1 · si ... ⇒ estado A pasa a estado B". */
function listaReglas(extra, tipo, reglas) {
  const el = document.createElement("ol");
  el.className = "reglas";
  el.innerHTML = reglas
    .map(({ regla, texto, de, a }) => `<li data-regla="${regla}">
        <span class="reglas__id">${regla}</span>
        <span class="reglas__si">${texto}</span>
        <span class="reglas__flecha">${muestra(tipo, de)}${icono("siguiente")}${muestra(tipo, a)}
          <span class="solo-lector">${NOMBRES[tipo][de]} pasa a ${NOMBRES[tipo][a]}</span></span>
      </li>`)
    .join("");
  extra.append(el);
  return el;
}

/** Inspector: al tocar una celda explica, en palabras, qué regla le toca. */
function inspector(extra, tipo, cuadricula, explicar, vecindad, listaDeReglas) {
  const el = document.createElement("div");
  el.className = "inspector";
  el.setAttribute("aria-live", "polite");
  const vacio = `<p class="inspector__vacio">Usa <b>Paso</b> para avanzar, o <b>toca una celda</b> para saber qué le pasará y por qué.</p>`;
  el.innerHTML = vacio;
  extra.prepend(el); // va antes de la lista de reglas, para que siempre se vea

  let elegida = null; // última celda tocada: se vuelve a explicar en cada generación
  const salir = () => {
    elegida = null;
    foco.salir = null;
    cuadricula.limpiarMarcas();
    el.innerHTML = vacio;
    listaDeReglas.querySelectorAll("li").forEach((li) => li.classList.remove("activa"));
  };
  const mostrar = (fila, col, animar) => {
    elegida = [fila, col];
    foco.salir = salir;
    const estado = cuadricula.grilla[fila][col];
    const r = explicar(cuadricula.grilla, fila, col);
    cuadricula.marcar(fila, col, vecindad, animar);
    const cambia = r.siguiente !== estado;
    el.innerHTML = `
      <p class="inspector__celda">Fila ${fila + 1}, columna ${col + 1}</p>
      <p class="inspector__cambio">${muestra(tipo, estado)} ${NOMBRES[tipo][estado]}
        ${cambia ? `${icono("siguiente")} ${muestra(tipo, r.siguiente)} ${NOMBRES[tipo][r.siguiente]}` : "<span>(no cambia)</span>"}</p>
      <p class="inspector__motivo"><b>${r.regla}:</b> ${r.motivo}.</p>`;
    listaDeReglas.querySelectorAll("li").forEach((li) => li.classList.toggle("activa", li.dataset.regla === r.regla));
    if (animar && !sinMovimiento.matches) {
      el.animate([{ opacity: 0.35, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: EASE_OUT });
    }
  };
  cuadricula.alTocar = (fila, col) => {
    const esLaMisma = elegida && elegida[0] === fila && elegida[1] === col;
    if (esLaMisma) salir(); // tocar otra vez la misma celda la suelta
    else mostrar(fila, col, true);
  };
  cuadricula.alPintar = () => { if (elegida) mostrar(...elegida, false); };
}

/**
 * Pizarra de resultados: una fila por experimento con su estado final,
 * cifras grandes y barras. La fila `ganador` queda destacada.
 */
function pizarraResultados(escena, tipo, filas) {
  escena.classList.add("escena--pizarra");
  const pizarra = document.createElement("div");
  pizarra.className = "pizarra";
  filas.forEach((fila, i) => {
    const fil = document.createElement("article");
    fil.className = `pizarra__fila${fila.ganador ? " pizarra__fila--ganador" : ""}`;
    fil.style.setProperty("--i", i); // para que las filas entren una tras otra
    const mini = document.createElement("div");
    mini.className = "pizarra__mini";
    const cuad = new Cuadricula(mini, { tipo, tamano: fila.grilla.length, nombre: `${fila.nombre}, estado final` });
    cuad.el.classList.add("cuadricula--mini");
    cuad.pintar(fila.grilla);
    fil.append(mini);
    fil.insertAdjacentHTML("beforeend", `
      <div class="pizarra__cuerpo">
        <h2 class="pizarra__nombre">${fila.nombre}${fila.ganador ? ' <span class="pizarra__sello">Mejor resultado</span>' : ""}</h2>
        <dl class="pizarra__cifras">${fila.cifras.map((c) => `
          <div class="${c.barra ? "con-barra" : ""}">
            <dt>${c.etiqueta}</dt>
            <dd><b>${c.valor}</b>${c.barra ? `<span class="pizarra__barra" style="--v:${c.barra.v}%;--color:${c.barra.color}"></span>` : ""}</dd>
          </div>`).join("")}
        </dl>
      </div>`);
    pizarra.append(fil);
  });
  escena.append(pizarra);
}

/* Código Python real (copiado de parte1_incendio/incendio_forestal.py
   con sus números de línea). Lo genera una herramienta: no editar a mano. */
const CODIGO_INCENDIO = {"archivo": "parte1_incendio/incendio_forestal.py", "funciones": {"contar": {"inicio": 70, "lineas": ["def contar_vecinos(bosque, fila, col, estado_buscado, vecindad):", "    \"\"\"Cuenta cuántos vecinos de la celda (fila, col) están en 'estado_buscado'.\"\"\"", "    total = 0", "    for df, dc in vecindad:", "        f = fila + df", "        c = col + dc", "        # Borde fijo: lo que está fuera de la cuadrícula no existe (no se cuenta)", "        if 0 <= f < TAMANO and 0 <= c < TAMANO:", "            if bosque[f, c] == estado_buscado:", "                total += 1", "    return total"]}, "siguiente": {"inicio": 89, "lineas": ["def siguiente_generacion(bosque, vecindad):", "    nuevo = bosque.copy()", "", "    for fila in range(TAMANO):", "        for col in range(TAMANO):", "            estado = bosque[fila, col]", "", "            # Regla 1: SI es SANO y tiene >= 1 vecino INCENDIADO -> INCENDIADO", "            if estado == SANO:", "                if contar_vecinos(bosque, fila, col, INCENDIADO, vecindad) >= 1:", "                    nuevo[fila, col] = INCENDIADO", "", "            # Regla 2: SI es INCENDIADO -> QUEMADO", "            elif estado == INCENDIADO:", "                nuevo[fila, col] = QUEMADO", "", "            # Reglas 3 y 4: QUEMADO y VACÍO se quedan igual (no hacemos nada)", "", "    return nuevo"]}, "simular": {"inicio": 110, "lineas": ["def simular(bosque_inicial, vecindad):", "    \"\"\"Avanza generación por generación hasta que ya no queda fuego.\"\"\"", "    historia = [bosque_inicial]", "    while np.any(historia[-1] == INCENDIADO):", "        historia.append(siguiente_generacion(historia[-1], vecindad))", "    return historia"]}}};

/** Colorea una línea de Python: palabras clave, textos, constantes, números y comentarios. */
function colorearPython(linea) {
  const escapar = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const corte = linea.indexOf("#");
  const codigo = corte >= 0 ? linea.slice(0, corte) : linea;
  const comentario = corte >= 0 ? `<span class="py-comentario">${escapar(linea.slice(corte))}</span>` : "";
  const partes = codigo.split(/("""[^"]*"""|"[^"]*"|'[^']*')/); // separa los textos entre comillas
  const html = partes.map((parte, i) => (i % 2 === 1
    ? `<span class="py-texto">${escapar(parte)}</span>`
    : escapar(parte)
      .replace(/\b(def|for|in|if|elif|else|return|while|and|or|not)\b/g, '<span class="py-clave">$1</span>')
      .replace(/(<span class="py-clave">def<\/span>\s+)(\w+)/, '$1<span class="py-funcion">$2</span>')
      .replace(/\b([A-Z][A-Z_]{2,})\b/g, '<span class="py-constante">$1</span>')
      .replace(/\b(\d+)\b/g, '<span class="py-numero">$1</span>'))).join("");
  return html + comentario;
}

/**
 * Muestra código y una lista de "piezas": al elegir una pieza se ve su función
 * y se resaltan sus líneas. piezas: [{ titulo, texto, funcion, lineas: [números] }]
 */
function mostrarCodigo(escena, extra, codigo, piezas) {
  escena.classList.add("escena--codigo");
  const panel = document.createElement("div");
  panel.className = "codigo";
  panel.innerHTML = `<p class="codigo__archivo"></p><pre class="codigo__pre"><code></code></pre>`;
  escena.append(panel);

  const lista = document.createElement("ol");
  lista.className = "ingredientes piezas";
  lista.innerHTML = piezas.map((pz, i) => `<li><button type="button" class="ingrediente" data-i="${i}" aria-pressed="false">
      <b>${pz.titulo}</b><span>${pz.texto}</span></button></li>`).join("");
  extra.append(lista);

  let funcionVisible = null;
  const elegir = (i) => {
    const pieza = piezas[i];
    const fn = codigo.funciones[pieza.funcion];
    if (funcionVisible !== pieza.funcion) {
      funcionVisible = pieza.funcion;
      const nombre = fn.lineas[0].match(/def (\w+)/)[1];
      panel.querySelector(".codigo__archivo").innerHTML = `${codigo.archivo} · <b>${nombre}()</b>`;
      panel.querySelector("code").innerHTML = fn.lineas.map((linea, k) =>
        `<span class="codigo__linea" data-n="${fn.inicio + k}"><span class="codigo__num">${fn.inicio + k}</span>${colorearPython(linea) || " "}</span>`).join("");
      if (!sinMovimiento.matches) {
        panel.animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: 200, easing: EASE_OUT });
      }
    }
    panel.querySelectorAll(".codigo__linea").forEach((l) =>
      l.classList.toggle("resaltada", pieza.lineas.includes(Number(l.dataset.n))));
    lista.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.i) === i)));
  };
  lista.addEventListener("click", (evento) => {
    const boton = evento.target.closest("button");
    if (boton) elegir(Number(boton.dataset.i));
  });
  elegir(0);
}

/** Personas que en algún momento fueron difusoras, generación por generación. */
function acumuladoDifusores(historia) {
  const alguna = historia[0].map((fila) => fila.map(() => false));
  return historia.map((grilla) => {
    let total = 0;
    grilla.forEach((fila, f) => fila.forEach((v, c) => {
      if (v === AC.DIFUSOR) alguna[f][c] = true;
      if (alguna[f][c]) total++;
    }));
    return total;
  });
}

/** "1 árbol" / "36 árboles" */
const arboles = (n) => `${n} ${n === 1 ? "árbol" : "árboles"}`;

/* ---------------------------------------------------------------------
   LOS 15 PASOS
   --------------------------------------------------------------------- */

const PASOS = [
  // ---------------------------------------------------------------- 01
  {
    bloque: "inicio",
    titulo: "Un incendio y una noticia falsa",
    idea: "Dos fenómenos que se propagan de vecino en vecino.",
    texto: [
      "Primero un <b>incendio forestal</b> y después una <b>noticia falsa</b>. Los dos los simulamos con autómatas celulares, con las mismas reglas y números de nuestro código en Python.",
    ],
    figura: "Figura 1 · Los dos temas de la presentación",
    montar({ escena, extra, irA }) {
      const [fuego, rumor] = paneles(escena, [
        { nombre: "Incendio forestal", etiqueta: "1 · Incendio forestal", tipo: "incendio", tamano: 10 },
        { nombre: "Noticias falsas", etiqueta: "2 · Noticias falsas", tipo: "rumor", tamano: 20 },
      ]);
      extra.insertAdjacentHTML("beforeend", `
        <ul class="indice">
          <li><button type="button" class="ingrediente" data-bloque="incendio"><b>Incendio forestal</b><span>Las reglas y tres experimentos</span>${icono("siguiente")}</button></li>
          <li><button type="button" class="ingrediente" data-bloque="rumores"><b>Noticias falsas</b><span>Nuestro modelo y tres casos</span>${icono("siguiente")}</button></li>
          <li><button type="button" class="ingrediente" data-bloque="cierre"><b>Conclusión</b><span>Qué tienen en común</span>${icono("siguiente")}</button></li>
        </ul>`);
      extra.querySelectorAll("[data-bloque]").forEach((b) =>
        b.addEventListener("click", () => irA(PASOS.findIndex((q) => q.bloque === b.dataset.bloque))));
      // Las dos simulaciones corren solas, cada una a su ritmo y sin botones
      // (sus controles se crean en un elemento que no se muestra).
      const sinControles = document.createElement("div");
      const animaciones = [
        new Reproductor(sinControles, { pistas: [{ historia: H.exp1, cuadricula: fuego.cuadricula }], intervalo: VELOCIDAD_INCENDIO, bucle: true }),
        new Reproductor(sinControles, { pistas: [{ historia: H.caso3, cuadricula: rumor.cuadricula }], intervalo: VELOCIDAD_RUMOR, bucle: true }),
      ];
      animaciones.forEach((a) => a.reproducir());
      return { destruir: () => animaciones.forEach((a) => a.destruir()) }; // se detienen al cambiar de paso
    },
  },

  // ---------------------------------------------------------------- 02
  {
    bloque: "incendio",
    titulo: "¿Qué es un autómata celular?",
    idea: "Reglas locales simples producen un comportamiento global.",
    texto: [
      "Una cuadrícula que cambia por turnos, llamados <b>generaciones</b>. Se arma con cuatro ingredientes:",
    ],
    figura: "Figura 2 · El bosque, de 10 × 10 celdas",
    leyenda: "incendio",
    montar({ escena, extra, irA }) {
      const [p] = paneles(escena, [{ nombre: "Bosque de 10 por 10", tipo: "incendio", tamano: 10 }]);
      p.cuadricula.pintar(H.exp1[0]);
      extra.insertAdjacentHTML("beforeend", `
        <ol class="ingredientes">
          <li><div class="ingrediente"><b>Espacio celular</b><span>La cuadrícula: 10 × 10 celdas.</span></div></li>
          <li><button type="button" class="ingrediente" data-ir="2"><b>Estados</b><span>Lo que puede ser cada celda.</span>${icono("siguiente")}</button></li>
          <li><button type="button" class="ingrediente" data-ir="3"><b>Vecindad</b><span>A qué celdas mira cada una.</span>${icono("siguiente")}</button></li>
          <li><button type="button" class="ingrediente" data-ir="4"><b>Reglas</b><span>Cómo cambia cada celda.</span>${icono("siguiente")}</button></li>
        </ol>`);
      extra.querySelectorAll("[data-ir]").forEach((b) => b.addEventListener("click", () => irA(Number(b.dataset.ir))));
    },
  },

  // ---------------------------------------------------------------- 03
  {
    bloque: "incendio",
    titulo: "Los estados",
    idea: "Cada celda del bosque está en uno de cuatro estados.",
    texto: ["<b>Toca un estado</b> para ver dónde está en la cuadrícula."],
    figura: "Figura 3 · El bosque al empezar (generación 0)",
    montar({ escena, extra }) {
      const [p] = paneles(escena, [{ nombre: "Bosque al empezar", tipo: "incendio", tamano: 10 }]);
      p.cuadricula.pintar(H.exp1[0]);
      leyenda(extra, "incendio", [p.cuadricula], H.exp1[0]);
    },
  },

  // ---------------------------------------------------------------- 04
  {
    bloque: "incendio",
    titulo: "La vecindad",
    idea: "Cada celda solo mira a sus vecinas inmediatas.",
    texto: [
      "<b>Toca cualquier celda</b> para ver a quién mira. Moore incluye las diagonales; Von Neumann no.",
      "En los bordes no hay nada afuera, por eso una celda de la esquina tiene menos vecinas.",
    ],
    figura: "Figura 4 · La celda marcada y sus vecinas",
    leyenda: "incendio",
    montar({ escena, extra }) {
      const [p] = paneles(escena, [{ nombre: "Vecindad", tipo: "incendio", tamano: 10 }]);
      p.cuadricula.pintar(H.exp1[0]);
      extra.insertAdjacentHTML("beforeend", `
        <div class="selector" role="radiogroup" aria-label="Tipo de vecindad">
          <button type="button" role="radio" aria-checked="true" data-v="moore"><b>Moore</b><span>8 vecinas</span></button>
          <button type="button" role="radio" aria-checked="false" data-v="vn"><b>Von Neumann</b><span>4 vecinas</span></button>
        </div>
        <div class="nota" aria-live="polite"></div>`);
      const nota = extra.querySelector(".nota");
      let vecindad = AC.MOORE;
      let actual = [4, 4];
      const salir = () => {
        actual = null;
        foco.salir = null;
        p.cuadricula.limpiarMarcas();
        nota.textContent = "Toca una celda para ver a quién mira.";
      };
      const mostrar = (animar) => {
        if (!actual) return;
        const [f, c] = actual;
        foco.salir = salir;
        p.cuadricula.marcar(f, c, vecindad, animar);
        const total = vecindad.filter(([df, dc]) => f + df >= 0 && f + df < 10 && c + dc >= 0 && c + dc < 10).length;
        nota.innerHTML = `<span>La celda de la fila ${f + 1}, columna ${c + 1} mira a <b>${total} vecinas</b>.</span>`;
      };
      p.cuadricula.alTocar = (f, c) => {
        if (actual && actual[0] === f && actual[1] === c) { salir(); return; } // la misma celda: soltarla
        actual = [f, c];
        mostrar(true);
      };
      extra.querySelector(".selector").addEventListener("click", (evento) => {
        const boton = evento.target.closest("button");
        if (!boton) return;
        extra.querySelectorAll(".selector button").forEach((b) => b.setAttribute("aria-checked", String(b === boton)));
        vecindad = boton.dataset.v === "moore" ? AC.MOORE : AC.VON_NEUMANN;
        mostrar(true);
      });
      mostrar(false);
    },
  },

  // ---------------------------------------------------------------- 05
  {
    bloque: "incendio",
    titulo: "Las reglas",
    idea: "Todas las celdas cambian al mismo tiempo.",
    texto: [
          ],
    figura: "Figura 5 · Las reglas, paso a paso",
    leyenda: "incendio",
    montar({ escena, pie, extra }) {
      const [p] = paneles(escena, [{ nombre: "Bosque", tipo: "incendio", tamano: 10 }]);
      const lista = listaReglas(extra, "incendio", [
        { regla: "Regla 1", texto: "Sano con 1 o más vecinos en llamas: se incendia", de: AC.SANO, a: AC.INCENDIADO },
        { regla: "Regla 2", texto: "En llamas: al turno siguiente queda quemado", de: AC.INCENDIADO, a: AC.QUEMADO },
        { regla: "Reglas 3 y 4", texto: "Quemado o vacío: ya no cambian", de: AC.QUEMADO, a: AC.QUEMADO },
      ]);
      inspector(extra, "incendio", p.cuadricula, (g, f, c) => AC.explicarIncendio(g, f, c, AC.MOORE), AC.MOORE, lista);
      return new Reproductor(pie, { pistas: [{ historia: H.exp1, cuadricula: p.cuadricula }], intervalo: VELOCIDAD_INCENDIO });
    },
  },

  // ---------------------------------------------------------------- 06
  {
    bloque: "incendio",
    titulo: "Así está programado",
    idea: "Cuatro piezas de código hacen funcionar todo el autómata.",
    texto: ["Es el código real del proyecto, en Python. <b>Toca cada pieza</b> para ver sus líneas."],
    figura: "Figura 6 · El código del incendio",
    montar({ escena, extra }) {
      mostrarCodigo(escena, extra, CODIGO_INCENDIO, [
        { titulo: "Contar vecinos", funcion: "contar", lineas: [73, 74, 75, 76, 77, 78, 79],
          texto: "Recorre las 8 vecinas. Si una cae fuera de la cuadrícula, no se cuenta: así funciona el borde." },
        { titulo: "Trabajar sobre una copia", funcion: "siguiente", lineas: [90],
          texto: "Se lee la generación actual y se escribe en una copia, para que todas las celdas cambien a la vez." },
        { titulo: "Un if por regla", funcion: "siguiente", lineas: [96, 97, 98, 99, 101, 102, 103, 105],
          texto: "Sano con un vecino en llamas se incendia; en llamas queda quemado; lo demás no cambia." },
        { titulo: "Repetir hasta el final", funcion: "simular", lineas: [112, 113, 114],
          texto: "Aplica las reglas una y otra vez mientras quede fuego, y guarda cada generación." },
      ]);
    },
  },

  // ---------------------------------------------------------------- 07
  {
    bloque: "incendio",
    titulo: "Experimento 1: vacíos repartidos al azar",
    idea: "Con los vacíos dispersos, el fuego rodea los huecos.",
    texto: ["Los 10 vacíos y los 9 quemados están repartidos al azar. Cada celda mira a sus 8 vecinas (Moore)."],
    figura: "Figura 7 · Experimento 1",
    leyenda: "incendio",
    montar({ escena, pie, extra }) {
      const [p] = paneles(escena, [{ nombre: "Experimento 1", tipo: "incendio", tamano: 10 }]);
      const actualizar = tablero(extra, "incendio");
      const mostrarFin = resultado(extra, `<p>Se quemó el <b>100 %</b> del bosque en <b>8 generaciones</b>. No se salvó ningún árbol.</p>`);
      return new Reproductor(pie, {
        pistas: [{ historia: H.exp1, cuadricula: p.cuadricula }], intervalo: VELOCIDAD_INCENDIO,
        alCambiar: (gen, fin) => { actualizar(H.exp1[gen]); mostrarFin(fin); },
      });
    },
  },

  // ---------------------------------------------------------------- 08
  {
    bloque: "incendio",
    titulo: "Experimento 2: la forma de los vacíos",
    idea: "El fuego no puede saltar una columna vacía continua.",
    texto: ["Los <b>mismos 10 espacios vacíos</b>, en dos formas: un claro de 2&nbsp;×&nbsp;5 o una franja que cruza el bosque."],
    figura: "Figura 8 · Experimento 2, lado a lado",
    leyenda: "incendio",
    montar({ escena, pie, extra }) {
      const [a, b] = paneles(escena, [
        { nombre: "Experimento 2A, vacíos en bloque", etiqueta: "2A · Vacíos en un bloque", tipo: "incendio", tamano: 10 },
        { nombre: "Experimento 2B, vacíos en franja", etiqueta: "2B · Vacíos en una franja", tipo: "incendio", tamano: 10 },
      ]);
      const columnas = [{ nombre: "Bloque", historia: H.exp2A }, { nombre: "Franja", historia: H.exp2B }];
      const alcanzados = (g) => { const n = AC.contar(g); return n[AC.INCENDIADO] + n[AC.QUEMADO] - 9; };
      const actualizar = marcadorComparado(extra, "incendio", columnas, [
        { nombre: "Alcanzados por el fuego", valor: (i, gen) => alcanzados(enGen(columnas[i].historia, gen)) },
      ]);
      const mostrarFin = resultado(extra, `
        <p>Bloque: se quema el 100 %. Franja: se quema el 56 % y se salvan <b>${arboles(36)}</b>.</p>`);
      return new Reproductor(pie, {
        pistas: [{ historia: H.exp2A, cuadricula: a.cuadricula }, { historia: H.exp2B, cuadricula: b.cuadricula }],
        intervalo: VELOCIDAD_INCENDIO,
        alCambiar: (gen, fin) => { actualizar(gen); mostrarFin(fin); },
      });
    },
  },

  // ---------------------------------------------------------------- 09
  {
    bloque: "incendio",
    titulo: "Experimento 3: vecindad de Von Neumann",
    idea: "El fuego avanza en rombo y tarda más.",
    texto: ["El mismo bosque del Experimento 1, pero cada celda mira solo a <b>4 vecinas</b>, sin diagonales."],
    figura: "Figura 9 · Dos vecindades, lado a lado",
    leyenda: "incendio",
    montar({ escena, pie, extra }) {
      const [a, b] = paneles(escena, [
        { nombre: "Vecindad de Moore", etiqueta: "Moore · 8 vecinas", tipo: "incendio", tamano: 10 },
        { nombre: "Vecindad de Von Neumann", etiqueta: "Von Neumann · 4 vecinas", tipo: "incendio", tamano: 10 },
      ]);
      const columnas = [{ nombre: "Moore", historia: H.exp1 }, { nombre: "Von Neumann", historia: H.exp3 }];
      const actualizar = marcadorComparado(extra, "incendio", columnas, [
        { nombre: "¿Sigue el fuego?", valor: (i, gen) => (gen >= columnas[i].historia.length - 1 ? "Apagado" : "Sí") },
      ]);
      const mostrarFin = resultado(extra, `
        <p>Con Moore el fuego se apaga en <b>8 generaciones</b>; con Von Neumann tarda <b>13</b>. En los dos se quema todo.</p>`);
      return new Reproductor(pie, {
        pistas: [{ historia: H.exp1, cuadricula: a.cuadricula }, { historia: H.exp3, cuadricula: b.cuadricula }],
        intervalo: VELOCIDAD_INCENDIO,
        alCambiar: (gen, fin) => { actualizar(gen); mostrarFin(fin); },
      });
    },
  },

  // ---------------------------------------------------------------- 10
  {
    bloque: "incendio",
    titulo: "Resultados del incendio",
    idea: "Con los mismos 10 vacíos, la ubicación decide cuánto se quema.",
    texto: [
      "Solo la franja salvó árboles. En nuestro bosque, la vecindad cambió la <b>velocidad</b> del fuego, pero no el resultado final.",
      "Lo repetimos con 100 bosques al azar: la franja salvó siempre de 33 a 40 árboles; el bloque, ninguno.",
    ],
    figura: "Figura 10 · Cómo terminó cada experimento",
    leyenda: "incendio",
    montar({ escena }) {
      const naranja = "var(--fuego)", verde = "var(--sano)";
      const cifras = (gens, salvados, perdido, color) => [
        { etiqueta: "Generaciones hasta apagarse", valor: gens },
        { etiqueta: "Árboles salvados", valor: salvados },
        { etiqueta: "Bosque quemado", valor: `${perdido.toLocaleString("es")} %`, barra: { v: perdido, color } },
      ];
      pizarraResultados(escena, "incendio", [
        { nombre: "1 · Vacíos al azar (Moore)", grilla: ultima(H.exp1), cifras: cifras(8, 0, 100, naranja) },
        { nombre: "2A · Vacíos en un bloque", grilla: ultima(H.exp2A), cifras: cifras(8, 0, 100, naranja) },
        { nombre: "2B · Vacíos en una franja", grilla: ultima(H.exp2B), cifras: cifras(6, 36, 55.6, verde), ganador: true },
        { nombre: "3 · Vacíos al azar (Von Neumann)", grilla: ultima(H.exp3), cifras: cifras(13, 0, 100, naranja) },
      ]);
    },
  },

  // ---------------------------------------------------------------- 11
  {
    bloque: "rumores",
    titulo: "Nuestro escenario: una noticia falsa",
    idea: "Creer un rumor cuesta menos que desmentirlo.",
    texto: [
      "Son <b>400 personas</b> y el rumor nace en un grupo de 3. Basta <b>1 vecino</b> para creerlo; hacen falta <b>3</b> para desmentirlo.",
    ],
    figura: "Figura 11 · La población al empezar (Caso 3)",
    montar({ escena, extra }) {
      const [p] = paneles(escena, [{ nombre: "Población de 20 por 20", tipo: "rumor", tamano: 20 }]);
      p.cuadricula.pintar(H.caso3[0]);
      leyenda(extra, "rumor", [p.cuadricula], H.caso3[0]);
    },
  },

  // ---------------------------------------------------------------- 12
  {
    bloque: "rumores",
    titulo: "Las reglas del rumor",
    idea: "Basta 1 vecino para creer; hacen falta 3 para desmentir.",
    texto: [],
    figura: "Figura 12 · Las reglas, paso a paso",
    leyenda: "rumor",
    montar({ escena, pie, extra }) {
      const [p] = paneles(escena, [{ nombre: "Población", tipo: "rumor", tamano: 20 }]);
      const lista = listaReglas(extra, "rumor", [
        { regla: "Regla 1a", texto: "Más vecinos lo difunden que lo desmienten: se lo cree", de: AC.DESINFORMADO, a: AC.DIFUSOR },
        { regla: "Regla 1b", texto: "Si no, y 3 o más lo desmienten: conoce la verdad", de: AC.DESINFORMADO, a: AC.VERIFICADOR },
        { regla: "Regla 2a", texto: "3 o más vecinos lo desmienten: cambia de opinión", de: AC.DIFUSOR, a: AC.VERIFICADOR },
        { regla: "Regla 2b", texto: "Ya no tiene a quién contarle: deja de compartir", de: AC.DIFUSOR, a: AC.DESINTERESADO },
      ]);
      inspector(extra, "rumor", p.cuadricula, AC.explicarRumor, AC.MOORE, lista);
      return new Reproductor(pie, { pistas: [{ historia: H.caso3, cuadricula: p.cuadricula }], intervalo: VELOCIDAD_RUMOR });
    },
  },

  // ---------------------------------------------------------------- 13
  {
    bloque: "rumores",
    titulo: "Tres casos, el mismo rumor",
    idea: "Aquí, los mismos 20 verificadores rinden más si están juntos.",
    texto: [
      "El rumor nace siempre en el mismo lugar. Cambia si hay verificadores y <b>cómo se organizan</b>.",
    ],
    figura: "Figura 13 · Los tres casos, lado a lado",
    leyenda: "rumor",
    ancho: true,
    montar({ escena, pie, extra }) {
      const casos = [
        { h: H.caso1, etiqueta: "Caso 1 · Sin verificadores" },
        { h: H.caso2, etiqueta: "Caso 2 · 20 dispersos" },
        { h: H.caso3, etiqueta: "Caso 3 · 20 agrupados" },
      ];
      const ps = paneles(escena, casos.map((c) => ({
        nombre: c.etiqueta, etiqueta: c.etiqueta, tipo: "rumor", tamano: 20, cifra: "compartió el rumor" })));
      const acumulados = casos.map((c) => acumuladoDifusores(c.h));
      const conteos = ps.map((q) => conteoBajo(q.panel, "rumor"));
      const mostrarFin = resultado(extra, `<p>Un verificador solo no convence a nadie; <b>un grupo sí</b>.</p>`);
      return new Reproductor(pie, {
        pistas: casos.map((c, i) => ({ historia: c.h, cuadricula: ps[i].cuadricula })),
        intervalo: VELOCIDAD_RUMOR,
        alCambiar: (gen, fin) => {
          conteos.forEach((actualizar, i) => actualizar(enGen(casos[i].h, gen)));
          ps.forEach((p, i) => (p.cifra.textContent = pct(enGen(acumulados[i], gen), 400)));
          mostrarFin(fin);
        },
      });
    },
  },

  // ---------------------------------------------------------------- 14
  {
    bloque: "rumores",
    titulo: "Resultados del rumor",
    idea: "Con la misma cantidad, agruparse suele ser mejor.",
    texto: [
      "Sin verificadores, el rumor llega a todos. Con los mismos 20, juntarlos baja la difusión del 67 % al 45,5 %.",
      "Lo repetimos con 100 sorteos: agrupar fue mejor en <b>93 de 100</b>. Depende de un supuesto del modelo: que la verdad necesite 3 vecinos. Con 2, la ventaja desaparece.",
    ],
    figura: "Figura 14 · Cómo terminó cada caso",
    leyenda: "rumor",
    montar({ escena }) {
      const rojo = "var(--difusor)", azul = "var(--verificador)";
      const cifras = (gens, compartieron, verdad) => [
        { etiqueta: "Generaciones", valor: gens },
        { etiqueta: "Compartieron el rumor", valor: `${compartieron.toLocaleString("es")} %`, barra: { v: compartieron, color: rojo } },
        { etiqueta: "Conocen la verdad", valor: `${verdad.toLocaleString("es")} %`, barra: { v: verdad, color: azul } },
      ];
      pizarraResultados(escena, "rumor", [
        { nombre: "1 · Sin verificadores", grilla: ultima(H.caso1), cifras: cifras(17, 100, 0) },
        { nombre: "2 · 20 verificadores dispersos", grilla: ultima(H.caso2), cifras: cifras(19, 67, 37.5) },
        { nombre: "3 · 20 verificadores agrupados", grilla: ultima(H.caso3), cifras: cifras(22, 45.5, 60.8), ganador: true },
      ]);
    },
  },

  // ---------------------------------------------------------------- 15
  {
    bloque: "cierre",
    titulo: "Con la misma cantidad, la ubicación cambia el resultado",
    idea: "En los dos modelos, lo que cambió fue dónde están los elementos.",
    texto: [
      "Con los vacíos en bloque no se salva ningún árbol; con verificadores dispersos, el rumor llegó al 67 %.",
      "En nuestro modelo, un grupo de verificadores juntos puede actuar como un <b>cortafuegos</b> contra el rumor.",
    ],
    figura: "Figura 15 · Estado final de los dos modelos",
    montar({ escena }) {
      const [a, b] = paneles(escena, [
        { nombre: "Experimento 2B, estado final", etiqueta: "Incendio · Vacíos en franja", tipo: "incendio", tamano: 10, cifra: "árboles salvados" },
        { nombre: "Caso 3, estado final", etiqueta: "Rumor · Verificadores juntos", tipo: "rumor", tamano: 20, cifra: "compartió el rumor" },
      ]);
      a.cuadricula.pintar(ultima(H.exp2B));
      b.cuadricula.pintar(ultima(H.caso3));
      a.cifra.textContent = "36";
      b.cifra.textContent = "45,5 %";
    },
  },
];

window.PASOS = PASOS;
