# Captain X

Página de fans en inglés con diseño adaptado a PC y móvil. Incluye cuenta atrás, enlace al teaser oficial, votaciones, cronología, publicaciones y reacciones.

## Ejecutar

Requiere Node.js 22.13 o posterior. Desde esta carpeta, ejecuta `npm start` y abre <http://localhost:5173>. El proyecto utiliza las bibliotecas incluidas en Node.js y arranca sin instalar paquetes. Para reiniciar el servidor automáticamente al modificar el código, utiliza `npm run dev`.

## Editar

- `public/index.html` contiene la estructura, el enlace al teaser y el pie de página.
- `public/style.css` define el diseño y sus adaptaciones para móvil.
- `public/content.js` contiene las cuatro teorías, los capítulos de la cronología, las intervenciones editoriales y la hora de la revelación.
- `public/assets/` contiene las ilustraciones optimizadas, el título vectorial, el emblema y los iconos.
- `public/app.js` controla el contador, la navegación y la participación.

## Datos y comprobaciones

El servidor guarda los datos en `data/community.sqlite`. Una cookie anónima identifica el voto de cada navegador y permite cambiarlo. Las reacciones y publicaciones se comparten entre visitantes. Los tres comentarios iniciales llevan la etiqueta «Fan concept».

Ejecuta `npm test` para comprobar cambios de voto, reacciones, publicaciones y persistencia. `npm run build` genera la versión para Workers en `dist/`. El servidor local también puede ejecutarse con alojamiento Node y disco persistente. `PORT` configura el puerto y `CAPTAIN_DATA_DIR` el directorio de datos.

La hora del evento proviene del [anuncio oficial de Fortnite](https://www.fortnite.com/news/out-of-time-chapter-finale-event-or-december-5).
