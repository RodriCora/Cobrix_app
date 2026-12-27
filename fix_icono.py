import io
p = 'src/app/historial.tsx'
lineas = io.open(p, encoding='utf-8').read().split('\n')
# sacar lineas sueltas dentro del subtitulo
i = next(i for i,l in enumerate(lineas) if 'styles.headerSubtitle' in l)
del lineas[i+1:i+4]
# sacar icono mal ubicado
i = next(i for i,l in enumerate(lineas) if "download-outline" in l)
del lineas[i-3:i+2]
# insertar junto al tacho: despues del titulo Historial
i_tit = next(i for i,l in enumerate(lineas) if l.strip() == 'Historial')
i_cond = next(i for i in range(i_tit, len(lineas)) if '{jornadas.length' in lineas[i])
icono = [
"                    {jornadas.length > 0 && (",
"                        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>",
"                            <TouchableOpacity onPress={() => setModalExportarVisible(true)} activeOpacity={0.7} style={styles.trashButton}>",
"                                <Ionicons name='download-outline' size={18} color='#12c07a' />",
"                            </TouchableOpacity>",
]
lineas[i_cond:i_cond] = icono
i_trash = next(i for i in range(i_cond, len(lineas)) if 'styles.trashIconText' in lineas[i])
i_cierre = next(i for i in range(i_trash, len(lineas)) if lineas[i].strip() == ')}')
lineas.insert(i_cierre+1, "                        </View>")
lineas.insert(i_cierre+2, "                    )}")
io.open(p, 'w', encoding='utf-8', newline='').write('\n'.join(lineas))
print('ok')
