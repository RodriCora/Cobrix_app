import io
p = 'src/app/historial.tsx'
s = io.open(p, encoding='utf-8').read()
viejo = "{busquedaHistorial.length > 0 && (<TouchableOpacity onPress={() => setBusquedaHistorial('')}><Ionicons name=\"close-circle\" size={18} color=\"#8fa89c\" /></TouchableOpacity>)}"
nuevo = "{busquedaHistorial.length > 0 && (<TouchableOpacity onPress={() => setBusquedaHistorial('')} hitSlop={12} activeOpacity={0.7} style={{ width: 36, height: 36, justifyContent: 'center', alignItems: 'center' }}><Ionicons name=\"close-circle\" size={22} color=\"#8fa89c\" /></TouchableOpacity>)}"
print(viejo in s)
s = s.replace(viejo, nuevo, 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
