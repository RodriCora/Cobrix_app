import io
p = 'src/app/nueva-ruta.tsx'
lines = io.open(p, encoding='utf-8').read().split('\n')
i = next(n for n, l in enumerate(lines) if 'MODAL AVISO' in l)
j = next(n for n in range(i, len(lines)) if 'zIndex: 999' in lines[n])
lines[j] = lines[j].replace('elevation: 999 }}>', "elevation: 999, backgroundColor: '#000000' }}>")
io.open(p, 'w', encoding='utf-8', newline='').write('\n'.join(lines))
print('ok', j+1)
