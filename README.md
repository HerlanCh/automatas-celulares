# Autómatas celulares: un incendio y una noticia falsa

Dos modelos de propagación hechos con autómatas celulares, con una página interactiva que los explica paso a paso.

**Ver la página:** https://herlanch.github.io/automatas-celulares/

## Contenido

| Carpeta | Qué contiene |
|---|---|
| `pagina_web/` | Página interactiva de 14 pasos (HTML, CSS y JavaScript, sin dependencias) |
| `parte1_incendio/` | Incendio forestal en una cuadrícula de 10 × 10 (Python) |
| `parte2_rumores/` | Propagación de una noticia falsa en una cuadrícula de 20 × 20 (Python) |
| `prueba_semillas.py` | Repite los experimentos con 100 semillas |

## Ejecutar el código Python

```
pip install -r requirements.txt
python parte1_incendio/incendio_forestal.py
python parte2_rumores/rumores.py
python prueba_semillas.py
```

La página también funciona sin internet: basta abrir `pagina_web/index.html`.
