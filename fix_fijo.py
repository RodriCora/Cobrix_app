import io
p = 'src/app/nueva-ruta.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace("itemsDesglose.filter(i => i.tipo !== 'porcentaje')",
              "itemsDesglose.filter(i => i.tipo === 'suma')", 1)
bloque = """              {datosCalculados.itemsDesglose.filter(i => i.tipo === 'resta').map((item) => (
                <View key={`resta-${item.id}`} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ color: '#12c07a', fontSize: 14, fontWeight: '700' }}>{item.label.replace(/^[^A-Za-z]+/, '')}</Text>
                  <Text style={{ color: '#ffffff', fontSize: 14, fontWeight: '700' }}>-{formatMoney(item.subtotal)}</Text>
                </View>
              ))}
"""
s = s.replace("              {datosCalculados.descuentoMonto > 0 && (",
              bloque + "              {datosCalculados.descuentoMonto > 0 && (", 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok', "tipo === 'suma'" in s, 'resta-' in s)
