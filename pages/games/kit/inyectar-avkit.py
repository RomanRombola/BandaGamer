#!/usr/bin/env python3
"""Copia el AVKit (avkit.js + avkit.css) adentro de cada juego que lo usa.

Cada juego tiene que seguir siendo un solo .html que anda sin internet, así que el kit
no se carga con <script src>: se pega entre las marcas

    /*AVKIT:CSS*/ ... /*AVKIT:CSS:FIN*/   (en el <style>)
    /*AVKIT:JS*/  ... /*AVKIT:JS:FIN*/    (en el <script>, después de const AV_CONFIG)

Uso (desde la raíz del repo):  python3 pages/games/kit/inyectar-avkit.py
"""
import pathlib, re, sys

KIT = pathlib.Path(__file__).resolve().parent
JUEGOS = KIT.parent
css = (KIT / 'avkit.css').read_text(encoding='utf-8').rstrip('\n')
js = (KIT / 'avkit.js').read_text(encoding='utf-8').rstrip('\n')

def pegar(txt, marca, contenido):
    ini, fin = f'/*AVKIT:{marca}*/', f'/*AVKIT:{marca}:FIN*/'
    patron = re.compile(re.escape(ini) + r'.*?' + re.escape(fin), re.S)
    if not patron.search(txt):
        return txt, False
    return patron.sub(lambda _: f'{ini}\n{contenido}\n    {fin}', txt, count=1), True

hechos = []
for f in sorted(JUEGOS.glob('*.html')):
    t = f.read_text(encoding='utf-8')
    t2, a = pegar(t, 'CSS', css)
    t2, b = pegar(t2, 'JS', js)
    if a or b:
        f.write_text(t2, encoding='utf-8')
        hechos.append(f.name)
print('AVKit inyectado en:', ', '.join(hechos) if hechos else '(ninguno)')
sys.exit(0)
