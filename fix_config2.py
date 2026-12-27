import io, re
p = 'src/app/configuracion.tsx'
s = io.open(p, encoding='utf-8').read()

fn = """
  const borrarHistorial = () => {
    mostrarConfirmacion('Borrar Historial', 'Seguro que queres borrar todas las jornadas guardadas? El perfil y las tarifas quedan como estan.', async () => {
      try {
        await AsyncStorage.removeItem('@cobriflex_historial_jornadas');
        mostrarAlerta('Historial borrado', 'Se borraron todas las jornadas.', undefined, true);
      } catch (e) { mostrarAlerta('Error', 'No se pudo borrar el historial.'); }
    });
  };
"""
s, n1 = re.subn(r"(\n  const money =)", fn + r"\1", s, count=1)

titulo = """<View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, alignSelf: 'center', width: '100%', maxWidth: 520, paddingHorizontal: 20 }}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()} activeOpacity={0.8}>
          <Ionicons name='arrow-back' size={20} color='#12c07a' />
        </TouchableOpacity>
        <Text style={styles.screenTitle}>Configuracion</Text>
      </View>"""
s, n2 = re.subn(r"<Text style=\{\[styles\.screenTitle.*?\]\}>Configuracion</Text>", titulo.replace('\\', '\\\\'), s, count=1)

boton = """<TouchableOpacity style={styles.menuButton} onPress={borrarHistorial} activeOpacity={0.8}>
              <Ionicons name='time-outline' size={28} color='#12c07a' style={{ marginRight: 14 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.menuButtonText}>Borrar Historial</Text>
                <Text style={styles.menuButtonSub}>Elimina las jornadas, conserva el perfil</Text>
              </View>
              <Ionicons name='chevron-forward' size={22} color='#12c07a' />
            </TouchableOpacity>

            <TouchableOpacity style={[styles.menuButton, styles.deleteButton]}"""
s, n3 = re.subn(r"<TouchableOpacity style=\{\[styles\.menuButton, styles\.deleteButton\]\}", boton.replace('\\', '\\\\'), s, count=1)

s, n4 = re.subn(r"backButton: \{ marginRight: 14,", "backButton: {", s, count=1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print(n1, n2, n3, n4)
