# Ojalá

Una tipografía que da color y otro trazo a las palabras castellanas de origen árabe mientras escribes. Es un proyecto tipográfico que quiere dar visibilidad a la riqueza de nuestro idioma.

**Pruébala y descárgala en [ojalatipografia.es](https://ojalatipografia.es/).**

## Qué hay aquí

- `index.html`, `estilo.css`, `app.js`: la web. Es estática y no necesita compilación.
- `fuente/`: la tipografía en TTF y WOFF2, la lista de palabras que usa la web y `ojala.zip`, que incluye el código con el que se genera.
- `actualiza.py`: pasa una versión nueva de la tipografía a la web.

## Verla en tu ordenador

    python3 -m http.server

Y abre http://localhost:8000.

## Actualizar la tipografía

    python3 actualiza.py ojala-X.Y.zip arabismos.csv

Cambia los archivos de `fuente/`, la versión y las cifras de `index.html`. Los nombres propios se cuentan con `nombres.csv`, que debe estar junto a `arabismos.csv`. Al subir el cambio a `main`, GitHub Pages actualiza la web.

## Licencias

Ojalá tiene la licencia [SIL Open Font License 1.1](OFL.txt), como la [Ibarra Real Nova](https://github.com/googlefonts/ibarrareal), de José María Ribagorda y Octavio Pardo, de la que es una variación. La web usa además OpenMono, con la misma licencia. Las formas de cada palabra se generan con el diccionario rla-es; su licencia está dentro de `ojala.zip`.

## Los enlaces con texto

La web está en Cloudflare Pages (proyecto `ojala-texto`), que en cada cambio de `main` ejecuta `enlaces/monta.sh`. «Compartir» lleva el texto comprimido en la dirección, `ojalatipografia.es/<código>`. De esas direcciones se ocupa `enlaces/`: devuelve la propia web con los datos de la vista previa cambiados y dibuja la imagen con la tipografía. No se guarda ninguna lista de textos; las imágenes ya dibujadas quedan una semana en la caché. Los enlaces antiguos, con `#z=` o en texto.ojalatipografia.es, siguen funcionando.

Al cambiar la tipografía o la cabecera de la web hay que ejecutar `python3 enlaces/prepara.py`, que deja los glifos ya dibujados. Para probarlo: `sh monta.sh && npx wrangler pages dev` dentro de `enlaces/`. HarfBuzz (`enlaces/servidor/harfbuzz.wasm`) viene de [harfbuzzjs](https://github.com/harfbuzz/harfbuzzjs) 1.6.4, con licencia MIT.
