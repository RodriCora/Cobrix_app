import io
p = 'src/app/nueva-ruta.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace("zIndex: 999, elevation: 999 }}>",
              "zIndex: 999, elevation: 999, backgroundColor: '#000000' }}>", 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')
