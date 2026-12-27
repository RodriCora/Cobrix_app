import io, re
p = 'src/app/nueva-ruta.tsx'
s = io.open(p, encoding='utf-8').read()
s = re.sub(r"modalOverlay: \{[^}]*\}",
"""modalOverlay: {
    position: 'fixed' as any,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 15,
  }""", s, count=1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')
