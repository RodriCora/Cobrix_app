import io, re
p = 'src/app/configuracion.tsx'
s = io.open(p, encoding='utf-8').read()
s, n1 = re.subn(r"Share,", "Share, TextInput,", s, count=1)
s, n2 = re.subn(r"(const \[ciclo[^\n]*\n)", r"\1  const [modalCicloVisible, setModalCicloVisible] = useState(false);\n  const [diaInicio, setDiaInicio] = useState('1');\n  const [diaFin, setDiaFin] = useState('31');\n", s, count=1)
s, n3 = re.subn(r"if \(perfil\.ciclo\) setCiclo\('Del dia ' \+ perfil\.ciclo\.inicio \+ ' al ' \+ perfil\.ciclo\.fin\);",
  "if (perfil.ciclo) { setCiclo('Del dia ' + perfil.ciclo.inicio + ' al ' + perfil.ciclo.fin); setDiaInicio(String(perfil.ciclo.inicio)); setDiaFin(String(perfil.ciclo.fin)); }", s, count=1)

fn = """
  const guardarCiclo = async () => {
    const ini = parseInt(diaInicio, 10);
    const fin = parseInt(diaFin, 10);
    if (!ini || !fin || ini < 1 || ini > 31 || fin < 1 || fin > 31) {
      mostrarAlerta('Dias invalidos', 'Ingresa dias entre 1 y 31.');
      return;
    }
    try {
      const data = await AsyncStorage.getItem('@cobriflex_perfil_unico');
      if (!data) return;
      const perfil = JSON.parse(data);
      perfil.ciclo = { inicio: String(ini), fin: String(fin) };
      await AsyncStorage.setItem('@cobriflex_perfil_unico', JSON.stringify(perfil));
      setCiclo('Del dia ' + ini + ' al ' + fin);
      setModalCicloVisible(false);
      mostrarAlerta('Ciclo guardado', 'Del dia ' + ini + ' al ' + fin + '.', undefined, true);
    } catch (e) { mostrarAlerta('Error', 'No se pudo guardar el ciclo.'); }
  };
"""
s, n4 = re.subn(r"(\n  const money =)", fn + r"\1", s, count=1)
s, n5 = re.subn(r"(<Ionicons name='calendar-outline')", r"<Ionicons name='calendar-outline'", s, count=1)
s = s.replace("onPress={() => router.push('/editar-perfil')} activeOpacity={0.8}>\n              <Ionicons name='calendar-outline'",
              "onPress={() => setModalCicloVisible(true)} activeOpacity={0.8}>\n              <Ionicons name='calendar-outline'", 1)

modal = """<Modal animationType='fade' transparent visible={modalCicloVisible} onRequestClose={() => setModalCicloVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Ciclo de Facturacion</Text>
            <Text style={styles.modalMessage}>Dias del mes que abarca cada ciclo.</Text>
            <View style={{ flexDirection: 'row', gap: 12, width: '100%', marginBottom: 20 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#12c07a', fontSize: 11, fontWeight: '700', marginBottom: 6 }}>DESDE EL DIA</Text>
                <TextInput style={{ backgroundColor: 'rgba(18,192,122,0.08)', borderWidth: 1, borderColor: 'rgba(18,192,122,0.35)', borderRadius: 12, color: '#ffffff', fontSize: 18, fontWeight: '700', textAlign: 'center', paddingVertical: 12 }} value={diaInicio} onChangeText={setDiaInicio} keyboardType='number-pad' maxLength={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#12c07a', fontSize: 11, fontWeight: '700', marginBottom: 6 }}>HASTA EL DIA</Text>
                <TextInput style={{ backgroundColor: 'rgba(18,192,122,0.08)', borderWidth: 1, borderColor: 'rgba(18,192,122,0.35)', borderRadius: 12, color: '#ffffff', fontSize: 18, fontWeight: '700', textAlign: 'center', paddingVertical: 12 }} value={diaFin} onChangeText={setDiaFin} keyboardType='number-pad' maxLength={2} />
              </View>
            </View>
            <View style={styles.modalButtonsRow}>
              <TouchableOpacity style={[styles.modalButtonOption, styles.cancelButtonOption]} onPress={() => setModalCicloVisible(false)} activeOpacity={0.8}>
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButtonOption, styles.modalButtonPrimary, { width: undefined }]} onPress={guardarCiclo} activeOpacity={0.85}>
                <Text style={styles.modalButtonPrimaryText}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal animationType='fade' transparent visible={modalAvisoVisible}"""
s, n6 = re.subn(r"<Modal animationType='fade' transparent visible=\{modalAvisoVisible\}", modal.replace('\\', '\\\\'), s, count=1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print(n1, n2, n3, n4, n6, 'setModalCicloVisible(true)' in s)
