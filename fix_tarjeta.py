import io, re
p = 'src/app/historial.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace("<Text numberOfLines={1} ellipsizeMode='tail' style={styles.conceptLabel}", "<Text numberOfLines={2} ellipsizeMode='tail' style={styles.conceptLabel}", 1)
s, n = re.subn(r"<Text numberOfLines=\{1\} ellipsizeMode='tail' style=\{styles\.conceptTarifaText\}>.*?</Text>",
  "<Text numberOfLines={1} style={styles.conceptTarifaText}>{item.fecha ? new Date(item.fecha).toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit'}) + ' hs' : ''}</Text>",
  s, count=1, flags=re.S)
s, n2 = re.subn(r"(<Text\s+style=\{\s*styles\.historialMontoText\s*\})",
  "<Text numberOfLines={1} adjustsFontSizeToFit style={styles.historialMontoText}", s, count=1)
s = s.replace("    historialMontoWrapper: {\n        alignItems: 'flex-end',\n    },",
              "    historialMontoWrapper: {\n        alignItems: 'flex-end',\n        width: 112,\n        flexShrink: 0,\n    },", 1)
s = s.replace("        fontSize: 20,\n        fontWeight: 'bold',\n        marginBottom: 2,",
              "        fontSize: 18,\n        fontWeight: 'bold',\n        marginBottom: 2,", 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print(n, n2)
