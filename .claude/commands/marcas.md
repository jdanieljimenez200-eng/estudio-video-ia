---
description: Lista las marcas del estudio y qué les falta a cada una
---

Revisa el estado de todas las marcas del estudio. Esta tarea es **solo de lectura**: no modifiques nada.

1. Lista las carpetas de `marcas/` excepto `_plantilla-marca`. Si no hay ninguna, dilo y sugiere
   `/nueva-marca [nombre]`.

2. Para cada marca, revisa:
   - **Ficha** (`marca.md`): cuántos `[PENDIENTE]` quedan y en qué secciones. Marca como críticos los
     que bloquean producir: colores, fuentes, estilo de subtítulos, uso del logo, formatos.
   - **Logos** (`logos/`): ¿hay logo principal, versión blanca e ícono?
   - **Fuentes** (`fuentes/`): ¿están los archivos de las fuentes que nombra la ficha? (No hace falta
     si la ficha dice que son de Google Fonts.)
   - **Música** (`musica/`): número de pistas.
   - **Recursos** (`recursos/`): número de archivos.
   - **Referencias** (`referencias/`): número de archivos y cuántos están ya analizados en la tabla
     "Referencias de estilo" de la ficha (los no analizados se señalan como pendientes de revisar).
   - **Plantillas** (`plantillas/`): número de plantillas aprobadas.
   - **Entrada** (`entrada/[marca]/`): videos crudos presentes (no los toques).
   - **Salida**: total de videos en `salida/[marca]/` y fecha del último según `registro.md`.

3. Muestra una tabla resumen:

   | Marca | Ficha | Logos | Fuentes | Música | Referencias | Plantillas | Crudos | Producidos | Estado |
   |---|---|---|---|---|---|---|---|---|---|

   Estado: ✅ lista para producir · ⚠️ le faltan datos no críticos · ❌ falta algo crítico.

4. Debajo, por cada marca que no esté ✅, una lista corta y concreta de lo que falta y la ruta donde
   va cada archivo.
