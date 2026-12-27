const fs = require('fs');
let conf = fs.readFileSync('src/app/configuracion.tsx', 'utf8');
let hist = fs.readFileSync('src/app/historial.tsx', 'utf8');
const rep = (s, buscar, poner) => s.replace(buscar, () => poner);

const ini = conf.indexOf('  const obtenerJornadas');
const fin = conf.indexOf('  const eliminarPerfil');
let funciones = conf.slice(ini, fin);
funciones = funciones.replace(/\(perfilNombre \? perfilNombre \+ '[^']*' : ''\)/, () => "''");

hist = rep(hist, '    Modal,\n', '    Modal,\n    Platform,\n    Share,\n');
hist = rep(hist,
  "const [busquedaHistorial, setBusquedaHistorial] = useState('');",
  "const [busquedaHistorial, setBusquedaHistorial] = useState('');\n    const [modalExportarVisible, setModalExportarVisible] = useState(false);\n" + funciones);

const boton = `<TouchableOpacity onPress={() => setModalExportarVisible(true)} activeOpacity={0.85} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#12c07a', borderRadius: 12, paddingVertical: 12, marginTop: 10, marginBottom: 10 }}>
                        <Ionicons name="download-outline" size={20} color="#030805" />
                        <Text style={{ color: '#030805', fontWeight: 'bold', fontSize: 15 }}>Exportar historial</Text>
                    </TouchableOpacity>
                    `;
hist = rep(hist, '<View style={styles.buscadorBox}>', boton + '<View style={styles.buscadorBox}>');

const modal = `
            <Modal animationType="fade" transparent visible={modalExportarVisible} onRequestClose={() => setModalExportarVisible(false)}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Image source={require('../../assets/logo.png')} style={{ width: 120, height: 68, marginBottom: 8 }} resizeMode="contain" />
                        <Text style={styles.modalTitle}>Exportar historial</Text>
                        <Text style={styles.modalMessage}>Elegi como queres compartirlo.</Text>
                        <TouchableOpacity style={[styles.modalButtonPrimary, { marginBottom: 10, width: '100%' }]} onPress={exportarPDF} activeOpacity={0.85}>
                            <Text style={{ color: '#030805', fontWeight: 'bold', fontSize: 15 }}>Descargar PDF</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.modalButtonPrimary, { marginBottom: 10, width: '100%', backgroundColor: '#25d366' }]} onPress={enviarWhatsApp} activeOpacity={0.85}>
                            <Text style={{ color: '#030805', fontWeight: 'bold', fontSize: 15 }}>Enviar por WhatsApp</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={{ width: '100%', borderRadius: 12, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(18,192,122,0.35)' }} onPress={() => setModalExportarVisible(false)} activeOpacity={0.8}>
                            <Text style={{ color: '#12c07a', fontWeight: 'bold', fontSize: 15 }}>Cancelar</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
`;
const cierre = hist.lastIndexOf('</SafeAreaView>');
hist = hist.slice(0, cierre) + modal + hist.slice(cierre);

conf = conf.slice(0, ini) + conf.slice(fin);
conf = conf.replace(/.*const \[modalExportarVisible.*\n/, () => '');
conf = conf.replace(/<TouchableOpacity style=\{styles\.menuButton\} onPress=\{\(\) => setModalExportarVisible\(true\)\}[\s\S]*?<\/TouchableOpacity>/, () => '');
conf = conf.replace(/<Modal[^>]*visible=\{modalExportarVisible\}[\s\S]*?<\/Modal>/, () => '');
conf = rep(conf, 'Modal, Platform, ScrollView, Share,', 'Modal, ScrollView,');

fs.writeFileSync('src/app/historial.tsx', hist);
fs.writeFileSync('src/app/configuracion.tsx', conf);
console.log('Listo, lineas historial:', hist.split('\n').length);
