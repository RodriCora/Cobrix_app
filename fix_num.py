import io, re
p = 'src/app/nueva-ruta.tsx'
s = io.open(p, encoding='utf-8').read()
s, n = re.subn(r"(cantidadInput: \{[^}]*?)fontSize: 16,", r"\1fontSize: 15,\n    paddingHorizontal: 0,\n    paddingVertical: 0,", s, count=1, flags=re.S)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print(n)
