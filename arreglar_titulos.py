import io
for nombre in ['facturacion', 'estadisticas']:
    p = 'src/app/' + nombre + '.tsx'
    s = io.open(p, encoding='utf-8').read()
    s = s.replace('>Facturaci\\u00F3n<', ">{'Facturaci\\u00F3n'}<")
    s = s.replace('>Estad\\u00EDsticas<', ">{'Estad\\u00EDsticas'}<")
    s = s.replace('>Pr\\u00F3ximamente<', ">{'Pr\\u00F3ximamente'}<")
    io.open(p, 'w', encoding='utf-8', newline='').write(s)
    print(nombre, 'ok')
