# Página web: Autómatas celulares (Edición especial)

Versión web e interactiva del proyecto. Las simulaciones **corren en vivo** con las mismas reglas y los mismos números que el código en Python y el informe.

## Cómo abrirla

Doble clic en **`index.html`**. No hace falta instalar nada ni tener internet.
Recomendado: Chrome o Edge en pantalla completa (tecla **F11**).

## Cómo presentarla

| Tecla | Acción |
|---|---|
| **→** o **←** | Paso siguiente o anterior (también sirven los clickers de presentación) |
| **Espacio** | Reproducir o pausar la simulación |
| **.** (punto) | Avanzar una sola generación |
| **R** | Volver a la generación 0 |
| **Esc** | Quitar la selección de una celda o de un estado |

También se puede hacer clic en las marcas de la barra superior para saltar a un paso, o en *Incendio forestal / Noticias falsas / Conclusión* para saltar a un bloque.

**Inspector de celdas:** en los pasos 5 y 11 (reglas) se puede **tocar cualquier celda**. El panel derecho explica en palabras qué le pasará y por qué. Por ejemplo: *"Árbol sano → Árbol en llamas. Regla 1: tiene 1 vecino en llamas, así que se incendia"*, o *"Regla 1a: 3 vecinos le cuentan el rumor y nadie lo desmiente, así que se lo cree"*.

Para salir de la selección: tecla **Esc**, tocar otra vez la misma celda o estado, o hacer clic fuera de la cuadrícula.

Junto al título de cada figura hay una **leyenda de colores**, así siempre se sabe qué significa cada color. Cuando una celda cambia de estado da un pequeño salto, para que se vea por dónde avanza el fuego o el rumor.

## Los 14 pasos

| Paso | Qué muestra |
|---|---|
| 1 | Portada con el Experimento 1 en vivo y los atajos de teclado |
| 2 | Qué es un autómata celular: sus 4 ingredientes |
| 3 | Los 4 estados del bosque (tocar uno filtra la cuadrícula) |
| 4 | Vecindad de Moore o Von Neumann (tocar una celda muestra a quién mira) |
| 5 | Las reglas, generación a generación, con el inspector de celdas |
| 6 | Experimento 1: distribución uniforme |
| 7 | Experimento 2: vacíos en bloque o en franja, lado a lado |
| 8 | Experimento 3: Moore o Von Neumann, lado a lado |
| 9 | Tabla de resultados del incendio |
| 10 | Escenario propio: la noticia falsa (estados e idea clave) |
| 11 | Reglas del rumor con el inspector de celdas |
| 12 | Los tres casos de rumor, lado a lado |
| 13 | Tabla de resultados del rumor |
| 14 | Conclusión: con la misma cantidad, la ubicación cambia el resultado |

## Cómo está hecho el código (para explicarlo)

```
pagina_web/
├── index.html          estructura: barra superior, simulación, panel derecho y rótulo inferior
├── css/
│   ├── estilos.css     colores, tamaños y la animación del rótulo
│   └── fuentes.css     tipografías incrustadas (para que funcione sin internet)
├── js/
│   ├── datos.js        cuadrículas iniciales copiadas de Python (archivo generado)
│   ├── reglas.js       EL AUTÓMATA: estados, vecindades y reglas, igual que en Python
│   ├── cuadricula.js   dibuja la cuadrícula y el reproductor (Reproducir / Paso / Reiniciar)
│   ├── pasos.js        el guion: título, texto y simulación de cada uno de los 14 pasos
│   └── app.js          navegación entre pasos y teclado
└── herramientas/
    └── exportar_datos.py   vuelve a generar js/datos.js desde el código Python
```

Para explicarlo, sigan este orden:

1. **`reglas.js` es el autómata.** Tiene las mismas funciones que Python: `contarVecinos`, `siguienteIncendio`, `siguienteRumor`. Cada regla del enunciado es un `if`. La nueva generación se escribe en una **copia**, para que todas las celdas cambien al mismo tiempo.
2. **`datos.js` sale de Python.** JavaScript y Python generan números aleatorios distintos aunque usen la misma semilla. Por eso copiamos las cuadrículas iniciales que arma Python, y la página da exactamente los mismos resultados que el informe.
3. **`cuadricula.js` solo dibuja.** Cada celda es un cuadrado con el color y el ícono de su estado. El reproductor guarda todas las generaciones en una lista (`historia`) y muestra una por una.
4. **`pasos.js` es el guion.** Para cambiar un texto o el nombre del equipo, se edita este archivo.

### Cambiar el nombre del equipo

En `js/pasos.js`, paso 01, reemplacen `[Integrantes del equipo]` por los nombres.

### Si cambian el código Python

Si cambian las semillas o las condiciones iniciales en Python, ejecuten desde la carpeta `pagina_web`:

```
python herramientas/exportar_datos.py
```

## Verificación

Comprobamos que la página reproduce exactamente los resultados de Python:

| Experimento | Generaciones | Resultado |
|---|---|---|
| Exp. 1 (Moore) | 8 | 81 árboles quemados, 0 salvados |
| Exp. 2A (bloque) | 8 | 81 quemados, 0 salvados |
| Exp. 2B (franja) | 6 | 45 quemados, 36 salvados |
| Exp. 3 (Von Neumann) | 13 | 81 quemados, 0 salvados |
| Caso 1 (sin verificadores) | 17 | 400 compartieron el rumor |
| Caso 2 (20 dispersos) | 19 | 268 compartieron, 150 verificadores al final |
| Caso 3 (20 agrupados) | 22 | 182 compartieron, 243 verificadores al final |
