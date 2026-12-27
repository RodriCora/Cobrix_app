import io, re
p = 'src/app/nueva-ruta.tsx'
s = io.open(p, encoding='utf-8').read()
s = re.sub(r"modalOverlay: \{[^}]*\}",
"""modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 15,
  }""", s, count=1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('revertido')
