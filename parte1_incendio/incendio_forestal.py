"""
=====================================================================
 PARTE 1 - ESCENARIO B: PROPAGACIÓN DE INCENDIOS FORESTALES
 Autómata Celular (AC) en una cuadrícula de 10 x 10
=====================================================================

 Estados de cada celda:
     0 = espacio vacío      1 = árbol sano
     2 = árbol incendiado   3 = árbol quemado

 Reglas:
     1. Un árbol sano se incendia si tiene AL MENOS 1 vecino incendiado.
     2. Un árbol incendiado pasa a quemado en la siguiente generación.
     3. Un árbol quemado permanece quemado.
     4. Los espacios vacíos no cambian.
     5. Vecindad de Moore (8 vecinos) -> en el Exp. 3, Von Neumann (4).

 Condición inicial: 80 sanos, 10 vacíos, 9 quemados y 1 incendiado.

 Cómo ejecutar:   python incendio_forestal.py
 Resultado:       imágenes y GIFs en la carpeta "resultados/"
=====================================================================
"""

import os
import random

import numpy as np
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, Circle, Patch
from PIL import Image


# =====================================================================
# 1. CONFIGURACIÓN DEL AUTÓMATA
# =====================================================================

TAMANO = 10                     # la cuadrícula es de 10 x 10 = 100 celdas

# Los 4 estados posibles
VACIO = 0
SANO = 1
INCENDIADO = 2
QUEMADO = 3

FUEGO_INICIAL = (4, 2)          # (fila, columna) del único árbol que arde al inicio
SEMILLA = 7                     # semilla aleatoria: así siempre sale el mismo bosque


# =====================================================================
# 2. VECINDADES
#    Cada vecino se describe como un desplazamiento (fila, columna)
#    respecto a la celda central.
# =====================================================================

#   Moore: 8 vecinos             Von Neumann: 4 vecinos
#     X X X                          . X .
#     X o X                          X o X
#     X X X                          . X .

MOORE = [(-1, -1), (-1, 0), (-1, 1),
         (0, -1),           (0, 1),
         (1, -1),  (1, 0),  (1, 1)]

VON_NEUMANN = [(-1, 0),
               (0, -1), (0, 1),
               (1, 0)]


def contar_vecinos(bosque, fila, col, estado_buscado, vecindad):
    """Cuenta cuántos vecinos de la celda (fila, col) están en 'estado_buscado'."""
    total = 0
    for df, dc in vecindad:
        f = fila + df
        c = col + dc
        # Borde fijo: lo que está fuera de la cuadrícula no existe (no se cuenta)
        if 0 <= f < TAMANO and 0 <= c < TAMANO:
            if bosque[f, c] == estado_buscado:
                total += 1
    return total


# =====================================================================
# 3. REGLAS DE TRANSICIÓN
#    Se lee SIEMPRE la generación actual y se escribe en una copia nueva,
#    así todas las celdas cambian "al mismo tiempo" (actualización síncrona).
# =====================================================================

def siguiente_generacion(bosque, vecindad):
    nuevo = bosque.copy()

    for fila in range(TAMANO):
        for col in range(TAMANO):
            estado = bosque[fila, col]

            # Regla 1: SI es SANO y tiene >= 1 vecino INCENDIADO -> INCENDIADO
            if estado == SANO:
                if contar_vecinos(bosque, fila, col, INCENDIADO, vecindad) >= 1:
                    nuevo[fila, col] = INCENDIADO

            # Regla 2: SI es INCENDIADO -> QUEMADO
            elif estado == INCENDIADO:
                nuevo[fila, col] = QUEMADO

            # Reglas 3 y 4: QUEMADO y VACÍO se quedan igual (no hacemos nada)

    return nuevo


def simular(bosque_inicial, vecindad):
    """Avanza generación por generación hasta que ya no queda fuego."""
    historia = [bosque_inicial]
    while np.any(historia[-1] == INCENDIADO):
        historia.append(siguiente_generacion(historia[-1], vecindad))
    return historia


# =====================================================================
# 4. CONDICIONES INICIALES DE CADA EXPERIMENTO
#    Todas tienen: 80 sanos, 10 vacíos, 9 quemados y 1 incendiado.
# =====================================================================

def bosque_lleno():
    """Bosque de 100 árboles sanos con el fuego inicial ya encendido."""
    bosque = np.full((TAMANO, TAMANO), SANO)
    bosque[FUEGO_INICIAL] = INCENDIADO
    return bosque


def colocar_al_azar(bosque, estado, cantidad):
    """Convierte 'cantidad' árboles sanos, elegidos al azar, al 'estado' indicado."""
    sanos = [(f, c) for f in range(TAMANO) for c in range(TAMANO) if bosque[f, c] == SANO]
    for f, c in random.sample(sanos, cantidad):
        bosque[f, c] = estado


def bosque_uniforme():
    """Exp. 1 y 3: los 10 vacíos y los 9 quemados repartidos al azar por todo el bosque."""
    random.seed(SEMILLA)
    bosque = bosque_lleno()
    colocar_al_azar(bosque, VACIO, 10)
    colocar_al_azar(bosque, QUEMADO, 9)
    return bosque


def bosque_vacios_en_bloque():
    """Exp. 2A: los 10 vacíos juntos formando un bloque de 2 x 5 (un claro en el bosque)."""
    random.seed(SEMILLA)
    bosque = bosque_lleno()
    bosque[4:6, 4:9] = VACIO           # filas 4-5, columnas 4-8
    colocar_al_azar(bosque, QUEMADO, 9)
    return bosque


def bosque_vacios_en_franja():
    """Exp. 2B: los 10 vacíos juntos formando una franja vertical (un cortafuegos)."""
    random.seed(SEMILLA)
    bosque = bosque_lleno()
    bosque[:, 5] = VACIO               # toda la columna 5
    colocar_al_azar(bosque, QUEMADO, 9)
    return bosque


# =====================================================================
# 5. DIBUJO  (solo presentación: no cambia la lógica del autómata)
# =====================================================================

NOMBRES = {VACIO: "Vacío", SANO: "Árbol sano", INCENDIADO: "Incendiado", QUEMADO: "Quemado"}
COLORES = {VACIO: "#EADFC8", SANO: "#2E7D32", INCENDIADO: "#F4511E", QUEMADO: "#3E3A3F"}
FONDO = "#FBF8F2"
TEXTO = "#2B2B2B"

CARPETA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "resultados")


def contar(bosque):
    return {estado: int(np.sum(bosque == estado)) for estado in (VACIO, SANO, INCENDIADO, QUEMADO)}


def dibujar_bosque(ax, bosque, titulo, tam_icono=15):
    """Dibuja la cuadrícula: cada celda es un cuadrado redondeado de color."""
    ax.set_xlim(0, TAMANO)
    ax.set_ylim(TAMANO, 0)
    ax.set_aspect("equal")
    ax.axis("off")

    for f in range(TAMANO):
        for c in range(TAMANO):
            estado = bosque[f, c]
            ax.add_patch(FancyBboxPatch((c + 0.07, f + 0.07), 0.86, 0.86,
                                        boxstyle="round,pad=0,rounding_size=0.2",
                                        facecolor=COLORES[estado], edgecolor="none"))
            if estado == SANO:          # copa del árbol
                ax.text(c + 0.5, f + 0.53, "♣", ha="center", va="center",
                        color="#8BC98F", fontsize=tam_icono)
            elif estado == INCENDIADO:  # núcleo de la llama
                ax.add_patch(Circle((c + 0.5, f + 0.5), 0.24, color="#FFCA28"))
                ax.add_patch(Circle((c + 0.5, f + 0.5), 0.11, color="#FFF3C4"))

    n = contar(bosque)
    ax.set_title(titulo, fontsize=13, fontweight="bold", color=TEXTO, pad=8)
    ax.text(TAMANO / 2, TAMANO + 0.55,
            f"Sanos {n[SANO]}  ·  Ardiendo {n[INCENDIADO]}  ·  Quemados {n[QUEMADO]}",
            ha="center", va="top", fontsize=9.5, color="#555555")


def leyenda(fig, y=0.02):
    manijas = [Patch(facecolor=COLORES[e], label=f"{e} = {NOMBRES[e]}") for e in COLORES]
    fig.legend(handles=manijas, loc="lower center", ncol=4, frameon=False,
               fontsize=11, bbox_to_anchor=(0.5, y))


def guardar_generaciones(historia, exp):
    """Imagen con las generaciones 0, 1, 2, 3 y la final, una al lado de la otra."""
    final = len(historia) - 1
    gens = [g for g in (0, 1, 2, 3) if g <= final]
    if final > 3:
        gens.append(final)

    fig, ejes = plt.subplots(1, len(gens), figsize=(3.6 * len(gens), 5.0), facecolor=FONDO)
    for ax, g in zip(np.atleast_1d(ejes), gens):
        etiqueta = f"Generación {g}" + ("  (final)" if g == final and g > 3 else "")
        dibujar_bosque(ax, historia[g], etiqueta)

    fig.suptitle(exp["titulo"], fontsize=17, fontweight="bold", color=TEXTO, y=0.98)
    fig.text(0.5, 0.885, exp["descripcion"], ha="center", fontsize=11, color="#666666")
    leyenda(fig, y=0.0)
    fig.subplots_adjust(left=0.02, right=0.98, top=0.78, bottom=0.17, wspace=0.12)
    fig.savefig(os.path.join(CARPETA, f"{exp['id']}_generaciones.png"), dpi=150, facecolor=FONDO)
    plt.close(fig)


def guardar_gif(historia, exp):
    """Animación con todas las generaciones (útil para la exposición)."""
    cuadros = []
    for g, bosque in enumerate(historia):
        fig, ax = plt.subplots(figsize=(5, 5.9), facecolor=FONDO)
        dibujar_bosque(ax, bosque, f"{exp['titulo']}\nGeneración {g}", tam_icono=17)
        fig.subplots_adjust(left=0.03, right=0.97, top=0.86, bottom=0.08)
        fig.canvas.draw()
        cuadros.append(Image.fromarray(np.asarray(fig.canvas.buffer_rgba())).convert("RGB"))
        plt.close(fig)
    cuadros += [cuadros[-1]] * 3           # pausa al final
    cuadros[0].save(os.path.join(CARPETA, f"{exp['id']}_animacion.gif"),
                    save_all=True, append_images=cuadros[1:], duration=700, loop=0)


def guardar_evolucion(historia, exp):
    """Gráfica de cuántas celdas hay en cada estado por generación."""
    gens = range(len(historia))
    fig, ax = plt.subplots(figsize=(8, 4.5), facecolor=FONDO)
    ax.set_facecolor(FONDO)
    for estado in (SANO, INCENDIADO, QUEMADO):
        valores = [contar(b)[estado] for b in historia]
        ax.plot(gens, valores, marker="o", linewidth=2.5, color=COLORES[estado], label=NOMBRES[estado])
    ax.set_title(f"{exp['titulo']}: evolución por generación", fontsize=13, fontweight="bold", color=TEXTO)
    ax.set_xlabel("Generación")
    ax.set_ylabel("Número de celdas")
    ax.set_xticks(list(gens))
    ax.grid(alpha=0.3)
    ax.spines[["top", "right"]].set_visible(False)
    ax.legend(frameon=False)
    fig.tight_layout()
    fig.savefig(os.path.join(CARPETA, f"{exp['id']}_evolucion.png"), dpi=150, facecolor=FONDO)
    plt.close(fig)


def guardar_comparacion(resultados):
    """Gráfica final que compara todos los experimentos."""
    nombres = [r["corto"] for r in resultados]
    perdidos = [r["porcentaje"] for r in resultados]
    duracion = [r["generaciones"] for r in resultados]
    colores = ["#F4511E", "#FB8C00", "#43A047", "#1E88E5"]

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(13, 5), facecolor=FONDO)
    for ax, datos, titulo, unidad in ((ax1, perdidos, "Bosque destruido por el fuego", "%"),
                                      (ax2, duracion, "Generaciones hasta que se apaga", "")):
        ax.set_facecolor(FONDO)
        barras = ax.bar(nombres, datos, color=colores[:len(datos)], width=0.6)
        ax.bar_label(barras, labels=[f"{d:.0f}{unidad}" for d in datos], padding=4,
                     fontsize=12, fontweight="bold")
        ax.set_title(titulo, fontsize=13, fontweight="bold", color=TEXTO)
        ax.spines[["top", "right", "left"]].set_visible(False)
        ax.set_yticks([])
        ax.set_ylim(0, max(datos) * 1.2)
    fig.suptitle("Comparación de experimentos", fontsize=17, fontweight="bold", color=TEXTO)
    fig.tight_layout()
    fig.savefig(os.path.join(CARPETA, "comparacion_experimentos.png"), dpi=150, facecolor=FONDO)
    plt.close(fig)


# =====================================================================
# 6. EXPERIMENTOS
# =====================================================================

EXPERIMENTOS = [
    {"id": "exp1", "corto": "Exp 1\nUniforme\n(Moore)",
     "titulo": "Experimento 1: distribución uniforme",
     "descripcion": "Vacíos y quemados repartidos al azar  ·  Vecindad de Moore (8 vecinos)",
     "bosque": bosque_uniforme, "vecindad": MOORE},

    {"id": "exp2A", "corto": "Exp 2A\nVacíos en\nbloque",
     "titulo": "Experimento 2A: vacíos agrupados en un bloque",
     "descripcion": "Los 10 vacíos forman un claro de 2 x 5  ·  Vecindad de Moore",
     "bosque": bosque_vacios_en_bloque, "vecindad": MOORE},

    {"id": "exp2B", "corto": "Exp 2B\nVacíos en\nfranja",
     "titulo": "Experimento 2B: vacíos agrupados en una franja",
     "descripcion": "Los 10 vacíos forman una columna completa (cortafuegos)  ·  Vecindad de Moore",
     "bosque": bosque_vacios_en_franja, "vecindad": MOORE},

    {"id": "exp3", "corto": "Exp 3\nUniforme\n(Von Neumann)",
     "titulo": "Experimento 3: vecindad de Von Neumann",
     "descripcion": "Mismo bosque que el Exp. 1  ·  Vecindad de Von Neumann (4 vecinos)",
     "bosque": bosque_uniforme, "vecindad": VON_NEUMANN},
]


def main():
    os.makedirs(CARPETA, exist_ok=True)
    resultados = []

    for exp in EXPERIMENTOS:
        inicial = exp["bosque"]()
        historia = simular(inicial, exp["vecindad"])

        ini, fin = contar(inicial), contar(historia[-1])
        arboles_iniciales = ini[SANO] + ini[INCENDIADO]          # 80 + 1 = 81
        destruidos = fin[QUEMADO] - ini[QUEMADO]                  # los que quemó ESTE fuego
        resultados.append({
            "corto": exp["corto"],
            "titulo": exp["titulo"],
            "generaciones": len(historia) - 1,
            "destruidos": destruidos,
            "salvados": fin[SANO],
            "porcentaje": 100 * destruidos / arboles_iniciales,
        })

        guardar_generaciones(historia, exp)
        guardar_gif(historia, exp)
        guardar_evolucion(historia, exp)

    guardar_comparacion(resultados)

    # Tabla de resultados en consola y en archivo de texto
    lineas = ["RESULTADOS - INCENDIO FORESTAL",
              f"{'Experimento':50s} {'Gen.':>5s} {'Quemados':>9s} {'Salvados':>9s} {'% perdido':>10s}"]
    for r in resultados:
        lineas.append(f"{r['titulo']:50s} {r['generaciones']:5d} {r['destruidos']:9d} "
                      f"{r['salvados']:9d} {r['porcentaje']:9.1f}%")
    texto = "\n".join(lineas)
    print(texto)
    with open(os.path.join(CARPETA, "resultados.txt"), "w", encoding="utf-8") as archivo:
        archivo.write(texto + "\n")
    print(f"\nImágenes guardadas en: {CARPETA}")


if __name__ == "__main__":
    main()
