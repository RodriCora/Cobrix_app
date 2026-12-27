import io
p = 'src/app/nueva-ruta.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace("backgroundColor: 'rgba(0,0,0,0.88)',", "backgroundColor: '#000000',", 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')
