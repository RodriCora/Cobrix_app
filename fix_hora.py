import io, re
p = 'src/app/historial.tsx'
s = io.open(p, encoding='utf-8').read()
s, n = re.subn(r"\s*<Text numberOfLines=\{1\} style=\{styles\.conceptTarifaText\}>.*?</Text>", "", s, count=1, flags=re.S)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print(n)
