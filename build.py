#!/usr/bin/env python3
"""Reconstruit screens.js à partir des fichiers .dc.html du dossier screens/.
Usage : python3 build.py   (à lancer dans le dossier seve-app)"""
import json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'screens')

# identifiants d'images du canevas -> clé de images.js
BLOBS = {
    '32ac03bed752c978306eda7aff533651': 'basilic',
    'fbd9dc7b3a7eae00d17bedc84aa1f4b0': 'basilic_ivoire',
    'afaed893e5053b769a990c901eee425e': 'coriandre',
    '5f59a6c31eae0f14e8dbdba4845d6f4b': 'coriandre_sauge',
    '0ceefd5657aacc2a727c7fffb3749f8c': 'ciboulette',
    '1299f8084b37b5c3fd18c6cac0019e3f': 'persil',
    '2dbba931672cce2748218ecfd75de310': 'roquette',
    '4c97625fc46bf5cef25c87e08eefa0f0': 'thym_jeune',
    '9f7a5588939dcb0304041ce21148ff2b': 'feuillage',
    'f30e2f1246c8b431af6bee3689edd118': 'feuillage_shiso',
    '1cc11145ebde3c51ea167881e0534e76': 'potager',
    'ceb3bf736ff7001967040909c9ce1c03': 'plat_burrata',
    'c444d25b51c3816e99346d520dd6adf9': 'plat_ceviche',
    'b7ece02ee371c05086ef81f1b5cdcd95': 'plat_linguine',
    '26b0c820865e4fe31c468ac89f7e9d88': 'plat_taboule',
    'b272db763b04fd83bf5f8d2b6e8875bc': 'shiso',
    'c5a49c8ba701579568123e71b4777a80': 'mertensia',
    'b96bf02ffb66f5997306f18033763256': 'basilic_cannelle',
    '5d9bbd2fda6e43a8850c8043bc3d6ea7': 'thym',
    '65894c88ee04887e9848e8fa736fd8a2': 'persil_plat',
}

def blobs(s):
    return re.sub(r'/_blob/([0-9a-f]{32})', lambda m: 'img:' + BLOBS[m.group(1)], s)

out = {}
for f in sorted(os.listdir(SRC)):
    if not f.endswith('.dc.html'):
        continue
    name = f[:-8]
    s = blobs(open(os.path.join(SRC, f), encoding='utf-8').read())
    body = re.search(r'<x-dc>(.*)</x-dc>', s, re.S).group(1)
    helm = re.search(r'<helmet>(.*?)</helmet>', body, re.S)
    css = ''
    if helm:
        css = '\n'.join(re.findall(r'<style>(.*?)</style>', helm.group(1), re.S))
        body = body.replace(helm.group(0), '')
    js = re.search(r'<script type="text/x-dc" data-dc-script[^>]*>(.*?)</script>', s, re.S).group(1)
    out[name] = {'tpl': body.strip(), 'css': css.strip(), 'js': js.strip()}

with open(os.path.join(HERE, 'screens.js'), 'w', encoding='utf-8') as fh:
    fh.write('/* Généré par build.py — ne pas modifier à la main, modifier screens/*.dc.html */\n')
    fh.write('window.SEVE_SCREENS = ' + json.dumps(out, ensure_ascii=False) + ';\n')
print('screens.js :', len(out), 'écrans')
