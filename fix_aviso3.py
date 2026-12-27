import io
p = 'src/app/nueva-ruta.tsx'
lines = io.open(p, encoding='utf-8').read().split('\n')
i = next(n for n, l in enumerate(lines) if 'visible={modalAvisoVisible}' in l)
ini = i
while '<Modal' not in lines[ini]:
    ini -= 1
fin = i
while lines[fin].strip() != '>':
    fin += 1
lines[ini:fin+1] = ["      {modalAvisoVisible && (",
                    "        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999, elevation: 999 }}>"]
j = max(n for n, l in enumerate(lines) if '</Modal>' in l)
lines[j] = lines[j].replace('</Modal>', '</View>)}')
io.open(p, 'w', encoding='utf-8', newline='').write('\n'.join(lines))
print('ok', ini+1, j+1)
