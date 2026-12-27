import io
p = 'src/app/historial.tsx'
lineas = io.open(p, encoding='utf-8').read().split('\n')
i = next(i for i,l in enumerate(lineas) if 'styles.headerSubtitle' in l)
lineas.insert(i+1, '                    }')
io.open(p, 'w', encoding='utf-8', newline='').write('\n'.join(lineas))
print('ok')
