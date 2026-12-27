import io
p = 'src/app/nueva-ruta.tsx'
lines = io.open(p, encoding='utf-8').read().split('\n')
i = next(n for n, l in enumerate(lines) if 'modalAvisoVisible &&' in l)
assert 'zIndex: 999' in lines[i+1], lines[i+1]
lines[i+1] = lines[i+1].replace('elevation: 999 }}>', "elevation: 999, backgroundColor: '#000000' }}>")
io.open(p, 'w', encoding='utf-8', newline='').write('\n'.join(lines))
print('ok', i+2)
