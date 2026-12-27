import io
p = 'src/app/nueva-ruta.tsx'
lines = io.open(p, encoding='utf-8').read().split('\n')
assert "tipo === 'suma'" in lines[642], lines[642]
lines[642] = '          datosCalculados.itemsDesglose.map('
assert "i.id !== 'combustible'" in lines[1066], lines[1066]
lines[1066] = lines[1066].replace("i.id !== 'combustible'", "i.tipo === 'suma'")
s = '\n'.join(lines)
s = s.replace('maxHeight: 220,', 'maxHeight: 150,', 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')
