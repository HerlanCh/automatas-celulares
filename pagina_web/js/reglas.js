/* =====================================================================
   REGLAS DE LOS AUTÓMATAS CELULARES
   Es la MISMA lógica que los archivos de Python (incendio_forestal.py y
   rumores.py), traducida a JavaScript. Si entiendes uno, entiendes el otro.
   ===================================================================== */

// ---------------------------------------------------------------------
// 1. ESTADOS (un número por cada cosa que puede ser una celda)
// ---------------------------------------------------------------------
const VACIO = 0, SANO = 1, INCENDIADO = 2, QUEMADO = 3;                   // incendio
const DESINFORMADO = 0, DIFUSOR = 1, VERIFICADOR = 2, DESINTERESADO = 3;  // rumores

const UMBRAL_VERDAD = 3;   // vecinos verificadores necesarios para convencer a alguien

// ---------------------------------------------------------------------
// 2. VECINDADES: desplazamientos [fila, columna] desde la celda central
// ---------------------------------------------------------------------
//   Moore (8 vecinos)      Von Neumann (4 vecinos)
//     X X X                    . X .
//     X o X                    X o X
//     X X X                    . X .
const MOORE = [[-1, -1], [-1, 0], [-1, 1],
               [0, -1],           [0, 1],
               [1, -1],  [1, 0],  [1, 1]];
const VON_NEUMANN = [[-1, 0], [0, -1], [0, 1], [1, 0]];

/** Cuenta cuántos vecinos de (fila, col) están en `estadoBuscado`. */
function contarVecinos(grilla, fila, col, estadoBuscado, vecindad) {
  const tamano = grilla.length;
  let total = 0;
  for (const [df, dc] of vecindad) {
    const f = fila + df;
    const c = col + dc;
    // Borde fijo: lo que está fuera de la cuadrícula no existe
    if (f >= 0 && f < tamano && c >= 0 && c < tamano) {
      if (grilla[f][c] === estadoBuscado) total++;
    }
  }
  return total;
}

/** Copia una cuadrícula (para escribir la nueva generación sin tocar la actual). */
function copiar(grilla) {
  return grilla.map((fila) => fila.slice());
}

// ---------------------------------------------------------------------
// 3. REGLAS DEL INCENDIO
//    Leemos SIEMPRE `bosque` (generación actual) y escribimos en `nuevo`:
//    así todas las celdas cambian al mismo tiempo (actualización síncrona).
// ---------------------------------------------------------------------
function siguienteIncendio(bosque, vecindad) {
  const nuevo = copiar(bosque);
  for (let fila = 0; fila < bosque.length; fila++) {
    for (let col = 0; col < bosque.length; col++) {
      const estado = bosque[fila][col];

      if (estado === SANO) {
        // Regla 1: sano con al menos 1 vecino incendiado -> se incendia
        if (contarVecinos(bosque, fila, col, INCENDIADO, vecindad) >= 1) {
          nuevo[fila][col] = INCENDIADO;
        }
      } else if (estado === INCENDIADO) {
        // Regla 2: incendiado -> quemado
        nuevo[fila][col] = QUEMADO;
      }
      // Reglas 3 y 4: QUEMADO y VACIO no cambian
    }
  }
  return nuevo;
}

// ---------------------------------------------------------------------
// 4. REGLAS DEL RUMOR   (D = vecinos difusores, V = vecinos verificadores)
// ---------------------------------------------------------------------
function siguienteRumor(poblacion) {
  const nueva = copiar(poblacion);
  for (let fila = 0; fila < poblacion.length; fila++) {
    for (let col = 0; col < poblacion.length; col++) {
      const estado = poblacion[fila][col];
      const D = contarVecinos(poblacion, fila, col, DIFUSOR, MOORE);
      const V = contarVecinos(poblacion, fila, col, VERIFICADOR, MOORE);

      if (estado === DESINFORMADO) {
        if (D >= 1 && D > V) nueva[fila][col] = DIFUSOR;                 // Regla 1a: se cree el rumor
        else if (V >= UMBRAL_VERDAD) nueva[fila][col] = VERIFICADOR;     // Regla 1b: le llega la verdad
      } else if (estado === DIFUSOR) {
        if (V >= UMBRAL_VERDAD) nueva[fila][col] = VERIFICADOR;          // Regla 2a: lo convencen
        else if (contarVecinos(poblacion, fila, col, DESINFORMADO, MOORE) === 0) {
          nueva[fila][col] = DESINTERESADO;                              // Regla 2b: ya no tiene a quién contarle
        }
      }
      // Reglas 3 y 4: VERIFICADOR y DESINTERESADO no cambian
    }
  }
  return nueva;
}

// ---------------------------------------------------------------------
// 5. SIMULAR: guardar todas las generaciones en una lista ("historia")
// ---------------------------------------------------------------------
function hayEstado(grilla, estado) {
  return grilla.some((fila) => fila.includes(estado));
}

function iguales(a, b) {
  return a.every((fila, f) => fila.every((v, c) => v === b[f][c]));
}

/** Incendio: avanza hasta que ya no queda fuego. */
function simularIncendio(inicial, vecindad) {
  const historia = [inicial];
  while (hayEstado(historia[historia.length - 1], INCENDIADO)) {
    historia.push(siguienteIncendio(historia[historia.length - 1], vecindad));
  }
  return historia;
}

/** Rumor: avanza hasta que la población deja de cambiar. */
function simularRumor(inicial) {
  const historia = [inicial];
  while (true) {
    const nueva = siguienteRumor(historia[historia.length - 1]);
    if (iguales(nueva, historia[historia.length - 1])) break;
    historia.push(nueva);
  }
  return historia;
}

/** Cuántas celdas hay de cada estado: [estado0, estado1, estado2, estado3]. */
function contar(grilla) {
  const n = [0, 0, 0, 0];
  for (const fila of grilla) for (const v of fila) n[v]++;
  return n;
}

// ---------------------------------------------------------------------
// 6. EXPLICAR UNA CELDA (para el inspector: "¿por qué cambia esta celda?")
// ---------------------------------------------------------------------
// "1 vecino" / "3 vecinos"
const vecinos = (n) => `${n} ${n === 1 ? "vecino" : "vecinos"}`;

function explicarIncendio(bosque, fila, col, vecindad) {
  const estado = bosque[fila][col];
  const enLlamas = contarVecinos(bosque, fila, col, INCENDIADO, vecindad);
  if (estado === SANO && enLlamas >= 1) {
    return { regla: "Regla 1", siguiente: INCENDIADO, motivo: `tiene ${vecinos(enLlamas)} en llamas, así que se incendia` };
  }
  if (estado === SANO) return { regla: "Regla 1", siguiente: SANO, motivo: "ningún vecino está en llamas, así que sigue sano" };
  if (estado === INCENDIADO) return { regla: "Regla 2", siguiente: QUEMADO, motivo: "ya ardió durante una generación, así que queda quemado" };
  if (estado === QUEMADO) return { regla: "Reglas 3 y 4", siguiente: QUEMADO, motivo: "un árbol quemado no vuelve a arder" };
  return { regla: "Reglas 3 y 4", siguiente: VACIO, motivo: "en un espacio vacío no hay nada que pueda arder" };
}

function explicarRumor(poblacion, fila, col) {
  const estado = poblacion[fila][col];
  const difunden = contarVecinos(poblacion, fila, col, DIFUSOR, MOORE);
  const desmienten = contarVecinos(poblacion, fila, col, VERIFICADOR, MOORE);
  const sinSaber = contarVecinos(poblacion, fila, col, DESINFORMADO, MOORE);
  const quienesDesmienten = desmienten === 0 ? "nadie lo desmiente" : `solo ${desmienten} lo ${desmienten === 1 ? "desmiente" : "desmienten"}`;

  if (estado === DESINFORMADO) {
    if (difunden >= 1 && difunden > desmienten) {
      return { regla: "Regla 1a", siguiente: DIFUSOR, motivo: `${vecinos(difunden)} le ${difunden === 1 ? "cuenta" : "cuentan"} el rumor y ${quienesDesmienten}, así que se lo cree` };
    }
    if (desmienten >= UMBRAL_VERDAD) {
      return { regla: "Regla 1b", siguiente: VERIFICADOR, motivo: `${vecinos(desmienten)} le explican que es falso, así que conoce la verdad` };
    }
    if (difunden === 0) return { regla: "Regla 1", siguiente: DESINFORMADO, motivo: "ningún vecino le ha contado el rumor todavía" };
    return { regla: "Regla 1", siguiente: DESINFORMADO, motivo: "los que le cuentan el rumor no superan a los que lo desmienten: todavía duda" };
  }
  if (estado === DIFUSOR) {
    if (desmienten >= UMBRAL_VERDAD) {
      return { regla: "Regla 2a", siguiente: VERIFICADOR, motivo: `${vecinos(desmienten)} verificadores lo convencen de que era falso` };
    }
    if (sinSaber === 0) {
      return { regla: "Regla 2b", siguiente: DESINTERESADO, motivo: "todos sus vecinos ya escucharon el rumor, así que deja de compartirlo" };
    }
    return { regla: "Regla 2", siguiente: DIFUSOR, motivo: `todavía tiene ${vecinos(sinSaber)} sin enterarse, así que sigue compartiendo` };
  }
  if (estado === VERIFICADOR) return { regla: "Regla 3", siguiente: VERIFICADOR, motivo: "un verificador no cambia de opinión" };
  return { regla: "Regla 4", siguiente: DESINTERESADO, motivo: "un desinteresado ya no vuelve a compartir" };
}

// Todo lo que usan los demás archivos
window.AC = {
  VACIO, SANO, INCENDIADO, QUEMADO, DESINFORMADO, DIFUSOR, VERIFICADOR, DESINTERESADO,
  UMBRAL_VERDAD, MOORE, VON_NEUMANN,
  contarVecinos, siguienteIncendio, siguienteRumor, simularIncendio, simularRumor,
  contar, explicarIncendio, explicarRumor,
};
