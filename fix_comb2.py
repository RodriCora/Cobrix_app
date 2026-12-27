import io
p = 'src/app/nueva-ruta.tsx'
lines = io.open(p, encoding='utf-8').read().split('\n')
assert 'Sin cargar' in lines[1132], lines[1132]
lines[1132] = '            </ScrollView>'
io.open(p, 'w', encoding='utf-8', newline='').write('\n'.join(lines))
print('ok')
