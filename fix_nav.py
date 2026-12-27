import io
p = 'src/app/_layout.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace(", '/configuracion'", "", 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('configuracion' in s)
