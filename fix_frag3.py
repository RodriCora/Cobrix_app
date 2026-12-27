import io, re
p = 'src/app/nueva-ruta.tsx'
s = io.open(p, encoding='utf-8').read()
s, n1 = re.subn(r"\) : \(\s*\{!esCombustible", ") : (\n                      <>\n                      {!esCombustible", s, count=1)
s, n2 = re.subn(r"(\+</Text>\s*</TouchableOpacity>\s*\)\})\s*\)\}", r"\1\n                      </>\n                    )}", s, count=1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print(n1, n2)
