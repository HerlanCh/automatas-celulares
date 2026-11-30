"""
=====================================================================
 PARTE 2 - ESCENARIO PROPIO: PROPAGACIÓN DE RUMORES / NOTICIAS FALSAS
 Autómata Celular (AC) en una cuadrícula de 20 x 20 (400 personas)
=====================================================================

 Idea: una noticia falsa empieza en un pequeño grupo (por ejemplo, un
 grupo de WhatsApp) y se contagia de persona a persona. Algunas personas
 son "verificadoras": revisan fuentes, no creen el rumor y lo desmienten.

 Estados de cada celda (cada celda = una persona):
     0 = DESINFORMADO : todavía no escuchó el rumor.
     1 = DIFUSOR      : cree la noticia falsa y la comparte.
     2 = VERIFICADOR  : sabe que es falsa y lo desmiente.
     3 = DESINTERESADO: ya compartió el rumor y dejó de hacerlo.

 Reglas (D = vecinos difusores, V = vecinos verificadores):
     1. DESINFORMADO -> DIFUSOR      si D >= 1 y D > V
                        (a la mentira le basta UN contacto)
        DESINFORMADO -> VERIFICADOR  si no pasa lo anterior y V >= 3
                        (la verdad necesita TRES personas que la confirmen)
     2. DIFUSOR      -> VERIFICADOR  si V >= 3   (lo convencen de que era falso)
        DIFUSOR      -> DESINTERESADO si no tiene vecinos desinformados
                        (ya no tiene a quién contárselo)
     3. VERIFICADOR permanece verificador.
     4. DESINTERESADO permanece desinteresado.
     5. Vecindad de Moore (8 vecinos).

 Cómo ejecutar:   python rumores.py
 Resultado:       imágenes y GIFs en la carpeta "resultados/"
=====================================================================
"""

import os
import random

import numpy as np
import matplotlib.pyplot as plt
from matplotlib.patches import Circle, Patch
from PIL import Image


# =====================================================================
# 1. CONFIGURACIÓN DEL AUTÓMATA
# =====================================================================

TAMANO = 20                     # cuadrícula de 20 x 20 = 400 personas

# Los 4 estados posibles
DESINFORMADO = 0
DIFUSOR = 1
VERIFICADOR = 2
DESINTERESADO = 3

# El rumor nace en un grupo de 3 personas (fila, columna)
DIFUSORES_INICIALES = [(3, 3), (3, 4), (4, 3)]
CANTIDAD_VERIFICADORES = 20
SEMILLA = 3                     # semilla aleatoria: así siempre sale igual
UMBRAL_VERDAD = 3               # vecinos verificadores necesarios para convencer a alguien


# =====================================================================
# 2. VECINDAD DE MOORE (8 vecinos)
#     X X X
#     X o X
#     X X X
# =====================================================================

MOORE = [(-1, -1), (-1, 0), (-1, 1),
         (0, -1),           (0, 1),
         (1, -1),  (1, 0),  (1, 1)]


def contar_vecinos(poblacion, fila, col, estado_buscado):
    """Cuenta cuántos vecinos de la persona (fila, col) están en 'estado_buscado'."""
    total = 0
    for df, dc in MOORE:
        f = fila + df
        c = col + dc
        # Borde fijo: fuera de la cuadrícula no hay personas
        if 0 <= f < TAMANO and 0 <= c < TAMANO:
            if poblacion[f, c] == estado_buscado:
                total += 1
    return total


# =====================================================================
# 3. REGLAS DE TRANSICIÓN
#    Se lee la generación actual y se escribe en una copia nueva
#    (actualización síncrona: todos cambian al mismo tiempo).
# =====================================================================

def siguiente_generacion(poblacion):
    nueva = poblacion.copy()

    for fila in range(TAMANO):
        for col in range(TAMANO):
            estado = poblacion[fila, col]
            D = contar_vecinos(poblacion, fila, col, DIFUSOR)
            V = contar_vecinos(poblacion, fila, col, VERIFICADOR)

            # Regla 1: la persona aún no conoce el rumor
            if estado == DESINFORMADO:
                if D >= 1 and D > V:
                    nueva[fila, col] = DIFUSOR          # se cree el rumor
                elif V >= UMBRAL_VERDAD:
                    nueva[fila, col] = VERIFICADOR      # le llega primero la verdad

            # Regla 2: la persona está compartiendo el rumor
            elif estado == DIFUSOR:
                if V >= UMBRAL_VERDAD:
                    nueva[fila, col] = VERIFICADOR      # la convencen de que es falso
                elif contar_vecinos(poblacion, fila, col, DESINFORMADO) == 0:
                    nueva[fila, col] = DESINTERESADO    # ya no tiene a quién contarle

            # Reglas 3 y 4: VERIFICADOR y DESINTERESADO no cambian

    return nueva


def simular(poblacion_inicial):
    """Avanza hasta que la población ya no cambia (estado estable)."""
    historia = [poblacion_inicial]
    while True:
        nueva = siguiente_generacion(historia[-1])
        if np.array_equal(nueva, historia[-1]):
            break
        historia.append(nueva)
    return historia


# =====================================================================
# 4. CONDICIONES INICIALES DE CADA CASO
# =====================================================================

def poblacion_base():
    """Todos desinformados, excepto el grupo donde nace el rumor."""
    poblacion = np.full((TAMANO, TAMANO), DESINFORMADO)
    for f, c in DIFUSORES_INICIALES:
        poblacion[f, c] = DIFUSOR
    return poblacion


def sin_verificadores():
    """Caso 1: nadie verifica la información."""
    return poblacion_base()


def verificadores_dispersos():
    """Caso 2: 20 verificadores repartidos al azar (personas aisladas)."""
    random.seed(SEMILLA)
    poblacion = poblacion_base()
    libres = [(f, c) for f in range(TAMANO) for c in range(TAMANO)
              if poblacion[f, c] == DESINFORMADO]
    for f, c in random.sample(libres, CANTIDAD_VERIFICADORES):
        poblacion[f, c] = VERIFICADOR
    return poblacion


def verificadores_agrupados():
    """Caso 3: los mismos 20 verificadores, pero juntos en un bloque de 4 x 5
    (por ejemplo, un colegio o un medio de comunicación que desmiente)."""
    poblacion = poblacion_base()
    poblacion[8:12, 9:14] = VERIFICADOR        # filas 8-11, columnas 9-13
    return poblacion


# =====================================================================
# 5. DIBUJO  (solo presentación: no cambia la lógica del autómata)
# =====================================================================

NOMBRES = {DESINFORMADO: "Desinformado", DIFUSOR: "Difusor",
           VERIFICADOR: "Verificador", DESINTERESADO: "Desinteresado"}
COLORES = {DESINFORMADO: "#D5DBE3", DIFUSOR: "#E53935",
           VERIFICADOR: "#1E88E5", DESINTERESADO: "#A495BC"}
ICONOS = {DIFUSOR: "!", VERIFICADOR: "✓", DESINTERESADO: "z"}
FONDO = "#F7F8FB"
TEXTO = "#24292F"

CARPETA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "resultados")


def contar(poblacion):
    return {e: int(np.sum(poblacion == e)) for e in (DESINFORMADO, DIFUSOR, VERIFICADOR, DESINTERESADO)}


def dibujar_poblacion(ax, poblacion, titulo, tam_icono=6.5):
    """Cada persona se dibuja como un círculo de color con un pequeño ícono."""
    ax.set_xlim(0, TAMANO)
    ax.set_ylim(TAMANO, 0)
    ax.set_aspect("equal")
    ax.axis("off")

    for f in range(TAMANO):
        for c in range(TAMANO):
            estado = poblacion[f, c]
            ax.add_patch(Circle((c + 0.5, f + 0.5), 0.43, facecolor=COLORES[estado], edgecolor="none"))
            if estado in ICONOS:
                ax.text(c + 0.5, f + 0.52, ICONOS[estado], ha="center", va="center",
                        color="white", fontsize=tam_icono, fontweight="bold")

    n = contar(poblacion)
    ax.set_title(titulo, fontsize=12.5, fontweight="bold", color=TEXTO, pad=8)
    ax.text(TAMANO / 2, TAMANO + 1.0,
            f"Desinf. {n[DESINFORMADO]} · Difus. {n[DIFUSOR]} · "
            f"Verif. {n[VERIFICADOR]} · Desint. {n[DESINTERESADO]}",
            ha="center", va="top", fontsize=8.5, color="#57606A")


def leyenda(fig, y=0.0):
    manijas = [Patch(facecolor=COLORES[e], label=f"{e} = {NOMBRES[e]}") for e in COLORES]
    fig.legend(handles=manijas, loc="lower center", ncol=4, frameon=False,
               fontsize=11, bbox_to_anchor=(0.5, y))


def guardar_generaciones(historia, caso):
    """Imagen con las generaciones 0, 1, 2, 3, una intermedia y la final."""
    final = len(historia) - 1
    gens = sorted({g for g in (0, 1, 2, 3, final // 2, final) if g <= final})

    fig, ejes = plt.subplots(1, len(gens), figsize=(3.5 * len(gens), 5.0), facecolor=FONDO)
    for ax, g in zip(np.atleast_1d(ejes), gens):
        etiqueta = f"Generación {g}" + ("  (final)" if g == final else "")
        dibujar_poblacion(ax, historia[g], etiqueta)

    fig.suptitle(caso["titulo"], fontsize=17, fontweight="bold", color=TEXTO, y=0.98)
    fig.text(0.5, 0.885, caso["descripcion"], ha="center", fontsize=11, color="#57606A")
    leyenda(fig)
    fig.subplots_adjust(left=0.02, right=0.98, top=0.78, bottom=0.17, wspace=0.12)
    fig.savefig(os.path.join(CARPETA, f"{caso['id']}_generaciones.png"), dpi=150, facecolor=FONDO)
    plt.close(fig)


def guardar_gif(historia, caso):
    """Animación con todas las generaciones (útil para la exposición)."""
    cuadros = []
    for g, poblacion in enumerate(historia):
        fig, ax = plt.subplots(figsize=(5.5, 6.3), facecolor=FONDO)
        dibujar_poblacion(ax, poblacion, f"{caso['titulo']}\nGeneración {g}", tam_icono=8)
        fig.subplots_adjust(left=0.03, right=0.97, top=0.86, bottom=0.08)
        fig.canvas.draw()
        cuadros.append(Image.fromarray(np.asarray(fig.canvas.buffer_rgba())).convert("RGB"))
        plt.close(fig)
    cuadros += [cuadros[-1]] * 3           # pausa al final
    cuadros[0].save(os.path.join(CARPETA, f"{caso['id']}_animacion.gif"),
                    save_all=True, append_images=cuadros[1:], duration=500, loop=0)


def guardar_evolucion(historia, caso):
    """Gráfica de cuántas personas hay en cada estado por generación."""
    gens = range(len(historia))
    fig, ax = plt.subplots(figsize=(8, 4.5), facecolor=FONDO)
    ax.set_facecolor(FONDO)
    for estado in (DESINFORMADO, DIFUSOR, VERIFICADOR, DESINTERESADO):
        valores = [contar(p)[estado] for p in historia]
        ax.plot(gens, valores, marker="o", markersize=4, linewidth=2.5,
                color=COLORES[estado] if estado != DESINFORMADO else "#8C959F",
                label=NOMBRES[estado])
    ax.set_title(f"{caso['titulo']}: evolución por generación", fontsize=13, fontweight="bold", color=TEXTO)
    ax.set_xlabel("Generación")
    ax.set_ylabel("Número de personas")
    ax.grid(alpha=0.3)
    ax.spines[["top", "right"]].set_visible(False)
    ax.legend(frameon=False)
    fig.tight_layout()
    fig.savefig(os.path.join(CARPETA, f"{caso['id']}_evolucion.png"), dpi=150, facecolor=FONDO)
    plt.close(fig)


def guardar_comparacion(resultados):
    """Gráfica final que compara los tres casos."""
    nombres = [r["corto"] for r in resultados]
    creyeron = [r["porcentaje"] for r in resultados]
    conocen_verdad = [100 * r["verificadores_final"] / TAMANO ** 2 for r in resultados]
    colores = ["#E53935", "#8E7CC3", "#1E88E5"]

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12, 5), facecolor=FONDO)
    for ax, datos, titulo, unidad in ((ax1, creyeron, "Población que compartió el rumor", "%"),
                                      (ax2, conocen_verdad, "Población que terminó conociendo la verdad", "%")):
        ax.set_facecolor(FONDO)
        barras = ax.bar(nombres, datos, color=colores[:len(datos)], width=0.6)
        ax.bar_label(barras, labels=[f"{d:.0f}{unidad}" for d in datos], padding=4,
                     fontsize=12, fontweight="bold")
        ax.set_title(titulo, fontsize=13, fontweight="bold", color=TEXTO)
        ax.spines[["top", "right", "left"]].set_visible(False)
        ax.set_yticks([])
        ax.set_ylim(0, max(datos) * 1.2)
    fig.suptitle("Comparación de casos: ¿cómo frenar una noticia falsa?",
                 fontsize=16, fontweight="bold", color=TEXTO)
    fig.tight_layout()
    fig.savefig(os.path.join(CARPETA, "comparacion_casos.png"), dpi=150, facecolor=FONDO)
    plt.close(fig)


# =====================================================================
# 6. CASOS A SIMULAR
# =====================================================================

CASOS = [
    {"id": "caso1", "corto": "Caso 1\nSin\nverificadores",
     "titulo": "Caso 1: sin verificadores",
     "descripcion": "El rumor nace en un grupo de 3 personas y nadie lo desmiente",
     "poblacion": sin_verificadores},

    {"id": "caso2", "corto": "Caso 2\n20 verificadores\ndispersos",
     "titulo": "Caso 2: 20 verificadores dispersos",
     "descripcion": "Los verificadores están repartidos al azar, cada uno por su cuenta",
     "poblacion": verificadores_dispersos},

    {"id": "caso3", "corto": "Caso 3\n20 verificadores\nagrupados",
     "titulo": "Caso 3: 20 verificadores agrupados",
     "descripcion": "Los mismos 20 verificadores, pero trabajando juntos en un bloque",
     "poblacion": verificadores_agrupados},
]


def main():
    os.makedirs(CARPETA, exist_ok=True)
    resultados = []

    for caso in CASOS:
        inicial = caso["poblacion"]()
        historia = simular(inicial)

        # Personas que en algún momento fueron difusoras (creyeron y compartieron)
        alguna_vez_difusor = np.any([p == DIFUSOR for p in historia], axis=0)
        compartieron = int(np.sum(alguna_vez_difusor))
        fin = contar(historia[-1])

        resultados.append({
            "corto": caso["corto"],
            "titulo": caso["titulo"],
            "generaciones": len(historia) - 1,
            "compartieron": compartieron,
            "porcentaje": 100 * compartieron / TAMANO ** 2,
            "pico": max(contar(p)[DIFUSOR] for p in historia),
            "verificadores_final": fin[VERIFICADOR],
        })

        guardar_generaciones(historia, caso)
        guardar_gif(historia, caso)
        guardar_evolucion(historia, caso)

    guardar_comparacion(resultados)

    lineas = ["RESULTADOS - PROPAGACIÓN DE RUMORES (400 personas)",
              f"{'Caso':40s} {'Gen.':>5s} {'Compartieron':>13s} {'%':>7s} {'Pico difus.':>12s} {'Verif. final':>13s}"]
    for r in resultados:
        lineas.append(f"{r['titulo']:40s} {r['generaciones']:5d} {r['compartieron']:13d} "
                      f"{r['porcentaje']:6.1f}% {r['pico']:12d} {r['verificadores_final']:13d}")
    texto = "\n".join(lineas)
    print(texto)
    with open(os.path.join(CARPETA, "resultados.txt"), "w", encoding="utf-8") as archivo:
        archivo.write(texto + "\n")
    print(f"\nImágenes guardadas en: {CARPETA}")


if __name__ == "__main__":
    main()
