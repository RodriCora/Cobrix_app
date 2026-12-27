import io
p = 'src/app/historial.tsx'
s = io.open(p, encoding='utf-8').read()
lineas = s.split('\n')

# 1. Sacar boton exportar grande y buscador de abajo
i_exp = next(i for i,l in enumerate(lineas) if 'setModalExportarVisible(true)' in l)
i_fin_exp = next(i for i in range(i_exp, len(lineas)) if lineas[i].strip() == '</TouchableOpacity>')
del lineas[i_exp:i_fin_exp+1]
i_bus = next(i for i,l in enumerate(lineas) if 'styles.buscadorBox' in l)
i_fin_bus = next(i for i in range(i_bus, len(lineas)) if lineas[i].strip() == '</View>')
bloque_bus = lineas[i_bus:i_fin_bus+1]
del lineas[i_bus:i_fin_bus+1]

# 2. Buscador debajo del encabezado, antes del listado
i_listado = next(i for i,l in enumerate(lineas) if 'LISTADO' in l)
i_insert = i_listado - 1
envoltura = ["            {jornadas.length > 0 && (", "                <View style={[styles.resumenWrap, { marginBottom: 12 }]}>"] + bloque_bus + ["                </View>", "            )}"]
lineas[i_insert:i_insert] = envoltura

# 3. Icono exportar junto al tacho
i_trash = next(i for i,l in enumerate(lineas) if 'confirmarBorrarHistorial' in l and 'onPress' not in l or 'confirmarBorrarHistorial' in l)
i_cond = i_trash
while '{jornadas.length' not in lineas[i_cond]:
    i_cond -= 1
i_cierre = next(i for i in range(i_trash, len(lineas)) if lineas[i].strip() == ')}')
icono = [
"                    {jornadas.length > 0 && (",
"                        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>",
"                            <TouchableOpacity onPress={() => setModalExportarVisible(true)} activeOpacity={0.7} style={styles.trashButton}>",
"                                <Ionicons name='download-outline' size={18} color='#12c07a' />",
"                            </TouchableOpacity>",
]
lineas[i_cond:i_cond] = icono
# cerrar el View despues del condicional del tacho (se corrio por el icono)
lineas.insert(i_cierre + len(icono) + 1, "                        </View>")
lineas.insert(i_cierre + len(icono) + 2, "                    )}")
io.open(p, 'w', encoding='utf-8', newline='').write('\n'.join(lineas))
print('ok')
