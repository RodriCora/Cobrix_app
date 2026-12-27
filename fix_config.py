import io, re
p = 'src/app/configuracion.tsx'
s = io.open(p, encoding='utf-8').read()
s, n1 = re.subn(r"container: \{ flex: 1, backgroundColor: '#030805' \}", "container: { flex: 1, backgroundColor: 'transparent' }", s, count=1)
s, n2 = re.subn(r"\s*<View style=\{styles\.statsRow\}>.*?</View>\s*(?=<View style=\{styles\.menuContainer\})", "\n\n          ", s, count=1, flags=re.S)
s, n3 = re.subn(r"\s*<View style=\{styles\.footer\}>.*?</View>", "", s, count=1, flags=re.S)
s, n4 = re.subn(r"\s*<Image source=\{require\('\.\./\.\./assets/logo-transparente\.png'\)\} style=\{\{ width: 82, height: 47 \}\} resizeMode='contain' />", "", s, count=1)
s, n5 = re.subn(r"paddingBottom: 90", "paddingBottom: 20", s, count=1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print(n1, n2, n3, n4, n5)
