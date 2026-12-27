import io
p = 'src/app/nueva-ruta.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace("        statusBarTranslucent\n        visible={modalTicketVisible}",
              "        statusBarTranslucent\n        navigationBarTranslucent\n        visible={modalTicketVisible}", 1)
s = s.replace("<View style={styles.modalOverlay}>",
              "<View style={[styles.modalOverlay, { marginBottom: -insets.bottom }]}>", 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok', 'marginBottom: -insets.bottom' in s)
