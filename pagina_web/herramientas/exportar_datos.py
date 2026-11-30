"""
Exporta las cuadrículas iniciales de Python a JavaScript (js/datos.js).

¿Por qué? Python y JavaScript generan números aleatorios distintos aunque usen
la misma semilla. Para que la página web muestre EXACTAMENTE los mismos
resultados que el informe, copiamos las cuadrículas iniciales que arma Python.

Cómo ejecutar (desde la carpeta pagina_web):   python herramientas/exportar_datos.py
"""

import json
import os
import sys

import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
PROYECTO = os.path.dirname(os.path.dirname(AQUI))
sys.path.insert(0, os.path.join(PROYECTO, "parte1_incendio"))
sys.path.insert(0, os.path.join(PROYECTO, "parte2_rumores"))

import incendio_forestal as inc  # noqa: E402
import rumores as rum  # noqa: E402


def a_lista(matriz):
    return [[int(v) for v in fila] for fila in matriz]


def resumen_incendio(inicial, vecindad):
    historia = inc.simular(inicial, vecindad)
    ini, fin = inc.contar(inicial), inc.contar(historia[-1])
    return {"generaciones": len(historia) - 1,
            "destruidos": fin[inc.QUEMADO] - ini[inc.QUEMADO],
            "salvados": fin[inc.SANO]}


def resumen_rumor(inicial):
    historia = rum.simular(inicial)
    # personas que en algún momento fueron difusoras
    alguna_vez = int(np.sum(np.any([p == rum.DIFUSOR for p in historia], axis=0)))
    return {"generaciones": len(historia) - 1,
            "compartieron": alguna_vez,
            "verificadores": rum.contar(historia[-1])[rum.VERIFICADOR]}


exp1 = inc.bosque_uniforme()
exp2A = inc.bosque_vacios_en_bloque()
exp2B = inc.bosque_vacios_en_franja()
caso1 = rum.sin_verificadores()
caso2 = rum.verificadores_dispersos()
caso3 = rum.verificadores_agrupados()

datos = {
    "incendio": {"exp1": a_lista(exp1), "exp2A": a_lista(exp2A), "exp2B": a_lista(exp2B)},
    "rumores": {"caso1": a_lista(caso1), "caso2": a_lista(caso2), "caso3": a_lista(caso3)},
    # Resultados que dio Python: la página los usa para comprobarse a sí misma
    "esperado": {
        "exp1": resumen_incendio(exp1, inc.MOORE),
        "exp2A": resumen_incendio(exp2A, inc.MOORE),
        "exp2B": resumen_incendio(exp2B, inc.MOORE),
        "exp3": resumen_incendio(exp1, inc.VON_NEUMANN),
        "caso1": resumen_rumor(caso1),
        "caso2": resumen_rumor(caso2),
        "caso3": resumen_rumor(caso3),
    },
}

salida = os.path.join(os.path.dirname(AQUI), "js", "datos.js")
os.makedirs(os.path.dirname(salida), exist_ok=True)
with open(salida, "w", encoding="utf-8") as f:
    f.write("// Archivo generado por herramientas/exportar_datos.py — no editar a mano.\n")
    f.write("// Cuadrículas iniciales copiadas de Python (mismas semillas que el informe).\n")
    f.write("window.DATOS = " + json.dumps(datos, separators=(",", ":")) + ";\n")
print("Escrito:", salida)
print(json.dumps(datos["esperado"], indent=1))
