import io
p = 'src/app/nueva-ruta.tsx'
s = io.open(p, encoding='utf-8').read()
n = s.count('transparent\n')
s = s.replace('transparent\n', 'transparent\n        statusBarTranslucent\n        navigationBarTranslucent\n')
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('modales:', n)
