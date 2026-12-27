import io, re
p = 'src/app/nueva-ruta.tsx'
s = io.open(p, encoding='utf-8').read()
s, n1 = re.subn(r"(cantidadesActuales\[\s*concepto\.id\s*\]) \?\? ''", r"\1 || '0'", s, count=1)
s, n2 = re.subn(r'keyboardType="decimal-pad"', 'keyboardType="decimal-pad"\n                        selectTextOnFocus', s, count=1)
s, n3 = re.subn(r"(cantidadInput: \{[^}]*?)fontSize: 15,", r"\1fontSize: 15,\n    fontWeight: '700',", s, count=1, flags=re.S)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print(n1, n2, n3)
