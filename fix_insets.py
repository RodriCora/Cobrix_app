import io
p = 'src/app/nueva-ruta.tsx'
s = io.open(p, encoding='utf-8').read()
s, n = s.replace('<View style={styles.footerBar}>', '<View style={[styles.footerBar, { paddingBottom: insets.bottom + 12 }]}>', 1), 1
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('footerBar' in s)
