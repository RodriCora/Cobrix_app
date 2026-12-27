import re, subprocess, collections, itertools, pathlib

danados = {
    'src/app/configuracion.tsx': ('c', 's'),
    'src/app/editar-perfil.tsx': ('c', 's'),
    'src/app/estadisticas.tsx': ('i', 't'),
    'src/app/facturacion.tsx': ('i', 't'),
}

vocab = collections.Counter()
def sumar(texto):
    for w in re.findall(r'[A-Za-z]+', texto):
        vocab[w] += 1

for p in pathlib.Path('src').rglob('*.tsx'):
    if str(p).replace('\\', '/') not in danados:
        sumar(p.read_text(encoding='utf-8', errors='ignore'))
for p in danados:
    try:
        sumar(subprocess.check_output(['git', 'show', 'HEAD:' + p], text=True, errors='ignore'))
    except Exception:
        pass
for bak in pathlib.Path('src/app').glob('*.bak'):
    sumar(bak.read_text(encoding='utf-8', errors='ignore'))

for ruta, (mal, bien) in danados.items():
    texto = pathlib.Path(ruta).read_text(encoding='utf-8')
    sin_resolver = collections.Counter()
    def arreglar(m):
        w = m.group(0)
        if mal not in w:
            return w
        pos = [i for i, ch in enumerate(w) if ch == mal]
        if len(pos) > 12:
            sin_resolver[w] += 1
            return w
        mejor, mejor_n = None, 0
        for r in range(len(pos) + 1):
            for combo in itertools.combinations(pos, r):
                cand = list(w)
                for i in combo:
                    cand[i] = bien
                cand = ''.join(cand)
                if vocab[cand] > mejor_n:
                    mejor, mejor_n = cand, vocab[cand]
        if mejor is None:
            sin_resolver[w] += 1
            return w
        return mejor
    nuevo = re.sub(r'[A-Za-z]+', arreglar, texto)
    pathlib.Path(ruta).write_text(nuevo, encoding='utf-8', newline='')
    print(ruta, 'sin resolver:', dict(sin_resolver))
