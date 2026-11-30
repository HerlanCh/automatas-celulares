"""
PRUEBA CON 100 SEMILLAS: ¿las conclusiones dependen de la suerte del sorteo?
Repite los experimentos con las semillas 0 a 99 y muestra mínimo, promedio y máximo.

Cómo ejecutar (tarda alrededor de un minuto):   python prueba_semillas.py
"""

import os
import sys
from statistics import mean

import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, "parte1_incendio"))
sys.path.insert(0, os.path.join(AQUI, "parte2_rumores"))
import incendio_forestal as inc  # noqa: E402
import rumores as rum  # noqa: E402

SEMILLAS = range(100)


def resumen(valores):
    return f"mín {min(valores):g}  promedio {mean(valores):.1f}  máx {max(valores):g}"


# ---------------- Parte 1: incendio ----------------
print("PARTE 1 · INCENDIO (100 semillas)")
for nombre, armar, vecindad in (("1  azar, Moore", inc.bosque_uniforme, inc.MOORE),
                                ("2A bloque", inc.bosque_vacios_en_bloque, inc.MOORE),
                                ("2B franja", inc.bosque_vacios_en_franja, inc.MOORE),
                                ("3  azar, Von Neumann", inc.bosque_uniforme, inc.VON_NEUMANN)):
    salvados, generaciones = [], []
    for inc.SEMILLA in SEMILLAS:
        historia = inc.simular(armar(), vecindad)
        salvados.append(inc.contar(historia[-1])[inc.SANO])
        generaciones.append(len(historia) - 1)
    print(f"  {nombre:22s} salvados: {resumen(salvados):38s} generaciones: {resumen(generaciones)}")


# ---------------- Parte 2: rumores ----------------
def porcentaje_que_compartio(poblacion):
    historia = rum.simular(poblacion)
    return 100 * np.any([p == rum.DIFUSOR for p in historia], axis=0).mean()


for umbral in (3, 2):
    rum.UMBRAL_VERDAD = umbral
    dispersos = []
    for rum.SEMILLA in SEMILLAS:
        dispersos.append(porcentaje_que_compartio(rum.verificadores_dispersos()))
    juntos = porcentaje_que_compartio(rum.verificadores_agrupados())
    ganan = sum(d > juntos for d in dispersos)
    print(f"\nPARTE 2 · RUMORES, umbral de la verdad = {umbral}")
    print(f"  20 dispersos: {resumen(dispersos)} % compartió el rumor")
    print(f"  20 agrupados: {juntos:g} %   ->  agrupar fue mejor en {ganan} de 100 semillas")
