import io
p = 'src/app/nueva-ruta.tsx'
lines = io.open(p, encoding='utf-8').read().split('\n')
assert '<Modal' in lines[1021], lines[1021]
assert 'modalOverlay' in lines[1031], lines[1031]
assert '</Modal>' in lines[1205], lines[1205]
lines[1031] = "        <View style={styles.modalOverlay}>"
lines[1021:1031] = ["      {modalTicketVisible && (",
                    "        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999, elevation: 999 }}>"]
# closing tag shifted by -8 lines
idx = 1205 - 8
assert '</Modal>' in lines[idx], lines[idx]
lines[idx] = "        </View>\n      )}"
io.open(p, 'w', encoding='utf-8', newline='').write('\n'.join(lines))
print('ok')
