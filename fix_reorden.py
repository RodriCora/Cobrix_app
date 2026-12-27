import io
p = 'src/app/nueva-ruta.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace("itemsDesglose.filter(i => i.id !== 'combustible')",
              "itemsDesglose.filter(i => i.tipo !== 'porcentaje')", 1)
lines = s.split('\n')
def borrar(marca):
    i = next(n for n, l in enumerate(lines) if marca in l)
    # bloque: condicion, view, texto, monto, /view, )}
    assert '/View' in lines[i+4] and ')}' in lines[i+5], lines[i:i+6]
    del lines[i:i+6]
borrar('totalRestas > 0')
borrar("some(i => i.id === 'combustible')")
io.open(p, 'w', encoding='utf-8', newline='').write('\n'.join(lines))
print('ok')
