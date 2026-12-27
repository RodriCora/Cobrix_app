import io
p = 'src/app/nueva-ruta.tsx'
s = io.open(p, encoding='utf-8').read()

if 'TouchableOpacity' not in s:
    s = s.replace('  TextInput,', '  TextInput,\n  TouchableOpacity,', 1)

menos = """{!esCombustible && (
                        <TouchableOpacity style={styles.stepperBtn} activeOpacity={0.7} onPress={() => { const v = parseFloat(String(cantidadesActuales[concepto.id] ?? '0').replace(',', '.')) || 0; handleCantidadChange(concepto.id, String(Math.max(0, v - 1))); }}>
                          <Text style={styles.stepperText}>-</Text>
                        </TouchableOpacity>
                      )}
                      <TextInput"""
s = s.replace('<TextInput', menos, 1)

mas = """placeholderTextColor="#555"
                      />
                      {!esCombustible && (
                        <TouchableOpacity style={styles.stepperBtn} activeOpacity={0.7} onPress={() => { const v = parseFloat(String(cantidadesActuales[concepto.id] ?? '0').replace(',', '.')) || 0; handleCantidadChange(concepto.id, String(v + 1)); }}>
                          <Text style={styles.stepperText}>+</Text>
                        </TouchableOpacity>
                      )}"""
s = s.replace('placeholderTextColor="#555"\n                      />', mas, 1)

s = s.replace('padding: 14,\n    marginBottom: 10,', 'paddingVertical: 9,\n    paddingHorizontal: 12,\n    marginBottom: 7,', 1)
s = s.replace('cantidadInput: {\n    width: 70,\n    height: 42,', 'cantidadInput: {\n    width: 54,\n    height: 38,\n    marginHorizontal: 6,', 1)
s = s.replace('valorFijoContainer: {\n    minWidth: 70,\n    height: 42,', 'valorFijoContainer: {\n    minWidth: 54,\n    height: 38,', 1)
s = s.replace('  valorFijoContainer: {', """  stepperBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#0a1f16',
    borderWidth: 1,
    borderColor: 'rgba(18,192,122,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  stepperText: {
    color: '#12c07a',
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 22,
  },

  valorFijoContainer: {""", 1)

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok', 'stepperBtn' in s)
