import io
p = 'src/app/nueva-ruta.tsx'
lines = io.open(p, encoding='utf-8').read().split('\n')
# sacar el cierre anticipado (linea 611 aprox)
i = next(n for n, l in enumerate(lines) if 'setModalTicketVisible(false);' in l and n > 600)
del lines[i]
# cerrar junto con el aviso de exito
j = next(n for n, l in enumerate(lines) if 'Jornada guardada' in l)
k = j
while 'mostrarAlerta(' not in lines[k]:
    k -= 1
lines.insert(k, '      setModalTicketVisible(false);')
io.open(p, 'w', encoding='utf-8', newline='').write('\n'.join(lines))
print('ok', i+1, k+1)
