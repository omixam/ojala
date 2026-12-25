#!/bin/sh
# Lo ejecuta Cloudflare Pages en cada publicación: reúne en publico/ los archivos de la web.
set -e
cd "$(dirname "$0")"
rm -rf publico && mkdir publico
cp -r ../index.html ../404.html ../app.js ../estilo.css ../favicon.ico ../manifest.webmanifest ../robots.txt ../OFL.txt ../fuente ../img _routes.json publico/
