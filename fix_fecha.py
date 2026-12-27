import io, re
p = 'src/app/historial.tsx'
s = io.open(p, encoding='utf-8').read()
patron = r"<Text numberOfLines=\{1\} ellipsizeMode='tail' style=\{styles\.conceptTarifaText\}\s*>.*?</Text>"
nuevo = "<Text numberOfLines={1} style={styles.conceptTarifaText}>{item.fecha ? new Date(item.fecha).toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit'}) + ' hs' : ''}</Text>"
s, n = re.subn(patron, nuevo, s, count=1, flags=re.S)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print(n)
