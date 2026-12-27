import io
p = 'src/app/nueva-ruta.tsx'
lines = io.open(p, encoding='utf-8').read().split('\n')
assert 'Descuento' in lines[1146], lines[1146]
assert 'Combustible' in lines[1150], lines[1150]
lines[1145] = '              {datosCalculados.descuentoMonto > 0 && ('
lines.insert(1149, '              )}')
# tras insertar, la fila combustible corre una linea
lines.insert(1150, "              {datosCalculados.itemsDesglose.some(i => i.id === 'combustible') && (")
lines.insert(1155, '              )}')
io.open(p, 'w', encoding='utf-8', newline='').write('\n'.join(lines))
print('ok')
