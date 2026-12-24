# bo3-zombies-guide

Guía en español de los mapas de Black Ops 3 y Zombies Chronicles: https://gajeeldev.github.io/bo3-zombies-guide/

- `npm install` y `npm run dev` para trabajar en local.
- `npm run build` compila y comprueba enlaces y secciones.
- Cada mapa es un archivo de `src/content/maps/`. Los videos se añaden en su cabecera:

```yaml
videos:
  - { title: "Título del video", id: "ID de 11 caracteres de YouTube" }
```

Cada cambio en `main` se publica solo en GitHub Pages.
