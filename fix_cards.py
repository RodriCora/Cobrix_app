import io, re
p = 'src/app/historial.tsx'
s = io.open(p, encoding='utf-8').read()
s, n1 = re.subn(r"(<Text\s+style=\{\s*styles\.conceptLabel\s*\})", r"<Text numberOfLines={1} ellipsizeMode='tail' style={styles.conceptLabel}", s, count=1)
s, n2 = re.subn(r"(<Text\s+style=\{\s*styles\.conceptTarifaText\s*\})", r"<Text numberOfLines={1} ellipsizeMode='tail' style={styles.conceptTarifaText}", s, count=1)
s = s.replace("        paddingVertical: 18,\n        paddingHorizontal: 14,\n        marginBottom: 12,", "        height: 88,\n        paddingHorizontal: 14,\n        marginBottom: 12,", 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print(n1, n2)
