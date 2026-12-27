import io
p = 'src/app/historial.tsx'
lineas = io.open(p, encoding='utf-8').read().split('\n')
i_exp = next(i for i,l in enumerate(lineas) if 'setModalExportarVisible(true)' in l)
i_bus = next(i for i,l in enumerate(lineas) if 'styles.buscadorBox' in l)
i_fin = next(i for i in range(i_bus, len(lineas)) if lineas[i].strip() == '</View>')
bloque_exp = lineas[i_exp:i_bus]
bloque_bus = lineas[i_bus:i_fin+1]
lineas[i_exp:i_fin+1] = bloque_bus + bloque_exp
io.open(p, 'w', encoding='utf-8', newline='').write('\n'.join(lineas))
print(i_exp, i_bus, i_fin)
