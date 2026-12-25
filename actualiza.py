"""Cambia la fuente de la web sin tocar nada más.

    python3 actualiza.py ../ojala-forma/ojala-0.2.zip [../fuente-arabismos/arabismos.csv]

Del zip salen la fuente, la descarga completa y la lista de palabras con la que la página cuenta.
"""
import csv, io, json, re, sys, zipfile
from collections import Counter
from pathlib import Path

AQUI = Path(__file__).parent
F = AQUI / "fuente"; F.mkdir(exist_ok=True)
origen = Path(sys.argv[1])
z = zipfile.ZipFile(origen)
dentro = {Path(n).name: n for n in z.namelist()}
for n in ("Ojala", "Ojala-Negrita", "Ojala-Nota"):
    for x in (".ttf", ".woff2"): (F / (n + x)).write_bytes(z.read(dentro[n + x]))
(F / "ojala.zip").write_bytes(origen.read_bytes())

filas = [l.split("\t") for l in z.read(dentro["formas.tsv"]).decode().splitlines()]
lex = {
    "seguras": " ".join(p for p, t, _, m in filas if t == "segura" and m != "mayúscula"),
    "dudosas": " ".join(p for p, t, _, m in filas if t == "dudosa" and m != "mayúscula"),
    "minusculas": " ".join(p for p, _, _, m in filas if m == "minúscula"),   # solo si empiezan por minúscula
    # nombres propios: solo si empiezan por mayúscula
    "nombresSeguros": " ".join(p.lower() for p, t, _, m in filas if t == "segura" and m == "mayúscula"),
    "nombresDudosos": " ".join(p.lower() for p, t, _, m in filas if t == "dudosa" and m == "mayúscula"),
}
(F / "lexico.json").write_text(json.dumps(lex, ensure_ascii=False))

previa = json.loads((F / "fuente.json").read_text()) if (F / "fuente.json").exists() else {}
v = re.search(r"(\d+(?:\.\d+)+)", origen.stem)
previa |= {"version": v[1] if v else previa.get("version", ""), "formas": sum(m != "mayúscula" for *_, m in filas),
           "nombres": sum(m == "mayúscula" for *_, m in filas)}
if len(sys.argv) > 2:
    r = list(csv.reader(io.StringIO(Path(sys.argv[2]).read_text("utf-8-sig")), delimiter=";"))[1:]
    c = Counter(x[1] for x in r if not x[4])
    previa |= {"revisadas": sum(c.values()), "seguras": c["segura"], "dudosas": c["dudosa"], "fuera": c["fuera"]}
    n = Path(sys.argv[2]).with_name("nombres.csv")   # algunos nombres ya están en el léxico común: aquí van todos
    if n.exists(): previa["nombres"] = sum(1 for l in n.read_text("utf-8-sig").splitlines() if l.strip()) - 1
(F / "fuente.json").write_text(json.dumps(previa))

# Las cifras y la versión que se leen en «Sobre Ojalá»
h = (AQUI / "index.html").read_text()
h = re.sub(r'(data-n="(\w+)">)[\d.]+', lambda m: m[1] + f"{previa[m[2]]:,}".replace(",", "."), h)
h = re.sub(r'(id="version">)[\d.]+', lambda m: m[1] + previa["version"], h)
(AQUI / "index.html").write_text(h)
print(previa)
print("Falta rehacer las imágenes de los enlaces: python3 enlaces/prepara.py")
