import io, re
p = 'src/app/nueva-ruta.tsx'
s = io.open(p, encoding='utf-8').read()
s2 = re.sub(r"\{!datosCalculados\.itemsDesglose\.some\(i => i\.id === 'combustible'\).*?\}\)\}", "", s, count=1)
print('ok', s2 != s)
io.open(p, 'w', encoding='utf-8', newline='').write(s2)
