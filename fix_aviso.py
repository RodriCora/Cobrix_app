import io, re
p = 'src/app/nueva-ruta.tsx'
lines = io.open(p, encoding='utf-8').read().split('\n')
for i, l in enumerate(lines):
    if 'logo-transparente' in l and 'modalContent' in l:
        lines[i] = re.sub(r"<Image source=\{require\('\.\./\.\./assets/humo-transparente\.png'\)\}.*?as any\)\} />", "", l)
        print('humo fuera linea', i+1, 'humo' not in lines[i])
s = '\n'.join(lines)
s = s.replace('{!volverDespuesDelAviso && (', '{true && (', 1)
s = s.replace("modalContent: { overflow: 'hidden', backgroundColor: '#030805', borderRadius: 26, padding: 34,",
              "modalContent: { overflow: 'hidden', backgroundColor: '#030805', borderRadius: 26, padding: 28,", 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')
