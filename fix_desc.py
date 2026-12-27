import io
p = 'src/app/nueva-ruta.tsx'
lines = io.open(p, encoding='utf-8').read().split('\n')
assert 'descuentoMonto > 0' in lines[1145], lines[1145]
lines.insert(1146, "              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>")
io.open(p, 'w', encoding='utf-8', newline='').write('\n'.join(lines))
print('ok')
