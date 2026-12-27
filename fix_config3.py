import io, re
p = 'src/app/configuracion.tsx'
s = io.open(p, encoding='utf-8').read()
s, n1 = re.subn(r"import \{ Image, Modal,", "import { Image, Modal, Share,", s, count=1)
s, n2 = re.subn(r"(const \[perfilNombre[^\n]*\n)", r"\1  const [ciclo, setCiclo] = useState('');\n", s, count=1)
s, n3 = re.subn(r"(if \(perfil\.nombre\) setPerfilNombre\(perfil\.nombre\);)", r"\1\n        if (perfil.ciclo) setCiclo('Del dia ' + perfil.ciclo.inicio + ' al ' + perfil.ciclo.fin);", s, count=1)

botones = """<TouchableOpacity style={styles.menuButton} onPress={() => router.push('/editar-perfil')} activeOpacity={0.8}>
              <Ionicons name='calendar-outline' size={28} color='#12c07a' style={{ marginRight: 14 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.menuButtonText}>Ciclo de Facturacion</Text>
                <Text style={styles.menuButtonSub}>{ciclo || 'Sin configurar'}</Text>
              </View>
              <Ionicons name='chevron-forward' size={22} color='#12c07a' />
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuButton} onPress={() => Share.share({ message: 'Estoy usando Cobrix para gestionar mis cobranzas y jornadas. Probala!' })} activeOpacity={0.8}>
              <Ionicons name='share-social-outline' size={28} color='#12c07a' style={{ marginRight: 14 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.menuButtonText}>Compartir la App</Text>
                <Text style={styles.menuButtonSub}>Recomendala a un colega</Text>
              </View>
              <Ionicons name='chevron-forward' size={22} color='#12c07a' />
            </TouchableOpacity>

            <TouchableOpacity style={[styles.menuButton, styles.deleteButton]}"""
s, n4 = re.subn(r"<TouchableOpacity style=\{\[styles\.menuButton, styles\.deleteButton\]\}", botones.replace('\\', '\\\\'), s, count=1)

version = """</View>

          <Text style={{ color: '#5f7268', fontSize: 12, textAlign: 'center', marginTop: 22, letterSpacing: 1 }}>COBRIX - Version 1.0.0</Text>
        </View>
      </View>"""
s, n5 = re.subn(r"</View>\s*</View>\s*</View>", version.replace('\\', '\\\\'), s, count=1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print(n1, n2, n3, n4, n5)
