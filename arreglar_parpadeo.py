import io
p = 'src/app/index.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace('          setCargando(true);\n', '', 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('queda setCargando(true):', 'setCargando(true)' in s)
