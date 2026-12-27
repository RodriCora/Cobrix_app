import io, re
p = 'src/app/configuracion.tsx'
s = io.open(p, encoding='utf-8').read()

s, n1 = re.subn(r"\s*<TouchableOpacity style=\{\[styles\.menuButton, styles\.deleteButton\]\} onPress=\{eliminarPerfil\}.*?</TouchableOpacity>", "", s, count=1, flags=re.S)

tachito = """</View>
              <TouchableOpacity onPress={eliminarPerfil} activeOpacity={0.8} style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: 'rgba(255,138,128,0.1)', borderWidth: 1, borderColor: 'rgba(255,138,128,0.4)', justifyContent: 'center', alignItems: 'center' }}>
                <Ionicons name='trash-outline' size={20} color='#ff8a80' />
              </TouchableOpacity>
            </View>"""
s, n2 = re.subn(r"(activeProfileName[^<]*\{perfilNombre\}</Text>\s*)</View>\s*</View>", r"\1" + tachito.replace('\\', '\\\\'), s, count=1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print(n1, n2)
