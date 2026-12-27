import io
p = 'src/app/index.tsx'
lines = io.open(p, encoding='utf-8').read().split('\n')
i = next(n for n, l in enumerate(lines) if 'ACCIONES' in l)
bloque = lines[i:i+6]
assert 'buttonColumn' in bloque[1] and bloque[5].strip() == '</View>', bloque
del lines[i:i+6]
j = next(n for n, l in enumerate(lines) if 'SELECTOR DE' in l)
lines[j:j] = bloque + ['']
io.open(p, 'w', encoding='utf-8', newline='').write('\n'.join(lines))
print('ok', j+1)
