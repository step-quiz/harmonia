#!/bin/bash
# Torna a entrenar i a ajustar tot el que surt de Billboard, en l'únic ordre que val (cada pas fa servir els pesos de l'anterior), i enganxa cada pes al
# seu lloc. Tres hores. Abans, les gravacions inventades (fabrica.py i fabrica2.py). Des de l'arrel del repositori:
#   bash tools/entrenament/refes.sh /tmp/billboard           tot
#   bash tools/entrenament/refes.sh /tmp/billboard dubtes    des d'un pas: xarxa · entorn · dubtes · centre · buits · parts · setimes · avalua
# Si només canvia un paràmetre del descodificador, comença a «dubtes». Els informes de cada pas queden a /tmp/refes-*.txt
set -e
B=$1; PAS=${2:-xarxa}; T=tools/entrenament; ordre=(xarxa entorn dubtes centre buits parts setimes avalua)
[ -d "$B" ] && [ -f js/motor/descodifica.js ] || { echo "Ús, des de l'arrel: bash $T/refes.sh CARPETA_DE_BILLBOARD [pas]"; exit 1; }
toca() { local i a=-1 b=-1; for i in "${!ordre[@]}"; do [ "${ordre[$i]}" = "$PAS" ] && a=$i; [ "${ordre[$i]}" = "$1" ] && b=$i; done; [ "$a" -ge 0 ] || { echo "No conec el pas «$PAS»"; exit 1; }; [ "$b" -ge "$a" ]; }
# posa PES_X informe: copia la línia «var PES_X = […];» de l'informe a descodifica.js
posa() { python3 - "$1" "$2" <<'P'
import re, sys
f = 'js/motor/descodifica.js'; s = open(f).read(); v = [l for l in open(sys.argv[2]) if l.startswith('var ' + sys.argv[1] + ' = ')][0].split(' = ', 1)[1].strip().rstrip(';')
s, n = re.subn(r'(\b' + sys.argv[1] + r' = )\[[^\]]*\]', lambda m: m.group(1) + v, s); assert n == 1; open(f, 'w').write(s); print(sys.argv[1], v)
P
}
if toca xarxa; then for m in --meitat --altra ''; do python3 $T/entrena.py "$B" $m | tail -2; done; fi
if toca entorn; then for m in --meitat --altra ''; do python3 $T/entorn.py $m | tail -1; done; fi                                 # necessita PyTorch
if toca dubtes; then node $T/dubtes.js /tmp/harmonia-meitat > /tmp/refes-dubtes.txt; posa PES_DUBTE /tmp/refes-dubtes.txt; fi
if toca centre; then node $T/centre.js /tmp/harmonia-meitat > /tmp/refes-centre.txt; posa PES_CENTRE /tmp/refes-centre.txt; fi
if toca buits; then rm -rf /tmp/harmonia-parts; node $T/buits.js "$B" > /tmp/refes-buits.txt; posa PES_BUIT /tmp/refes-buits.txt; fi
if toca parts; then python3 $T/parts.py "$B" > /tmp/refes-parts.txt 2>&1; fi
if toca setimes; then rm -rf /tmp/harmonia-setimes; python3 $T/setimes.py "$B" > /tmp/refes-setimes.txt 2>&1; fi
if toca avalua; then
  node $T/avalua.js /tmp/harmonia-meitat
  if [ -f /tmp/refes-centre.txt ]; then head -10 /tmp/refes-centre.txt; fi; if [ -f /tmp/refes-buits.txt ]; then tail -2 /tmp/refes-buits.txt | head -1; fi
  node $T/parts.js avalua "$B" /tmp/harmonia-parts; node $T/setimes.js avalua "$B" /tmp/harmonia-setimes
fi
echo 'Fet. Ara: node tests/run-all.js, i les gravacions de David (TODO.md, «Start here»)'
