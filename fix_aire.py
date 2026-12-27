import io
p = 'src/app/configuracion.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace('paddingBottom: insets.bottom }', 'paddingBottom: insets.bottom + 18 }', 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('insets.bottom + 18' in s)
