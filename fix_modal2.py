import io
p = 'src/app/nueva-ruta.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace("""      <Modal
        animationType="fade"
        transparent
        visible={modalTicketVisible}""",
"""      <Modal
        animationType="fade"
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        visible={modalTicketVisible}""", 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok', 'statusBarTranslucent' in s)
