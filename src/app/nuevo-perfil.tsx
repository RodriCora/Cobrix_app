import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface JornadaItem {
    fecha: string;
    perfil: string;
    zona: string;
    cantidades: { [key: string]: any };
    totalFinal: number;
}

const CONCEPTOS_LABELS_DEFAULT: { [key: string]: string } = {
    paquete: '📦 Paquete',
    tarjeta: '💳 Tarjeta',
    movistar: '📱 Movistar',
    hora: '⏱️ Hora',
    kilometro: '📍 Kilómetro',
    viaje: '🚚 Viaje',
    pedido: '🛵 Pedido',
    retiro: '💰 Retiro',
    combustible: '⛽ Combustible',
    descuento_porcentaje: '📉 Descuento (%)',
};

export default function HistorialScreen() {
    const router = useRouter();
    const [jornadas, setJornadas] = useState<JornadaItem[]>([]);
    const [cargando, setCargando] = useState(true);

    const [modalDetalleVisible, setModalDetalleVisible] = useState(false);
    const [jornadaSeleccionada, setJornadaSeleccionada] = useState<JornadaItem | null>(null);
    const [esEdicion, setEsEdicion] = useState(false);
    
    const [zonaEditada, setZonaEditada] = useState('');
    const [cantidadesEditadas, setCantidadesEditadas] = useState<{ [key: string]: string }>({});
    const [conceptosJornada, setConceptosJornada] = useState<{ id: string; label: string }[]>([]);
    const [zonasDisponibles, setZonasDisponibles] = useState<string[]>([]);

    const [diaEditado, setDiaEditado] = useState('');
    const [mesEditado, setMesEditado] = useState('');
    const [anioEditado, setAnioEditado] = useState('');

    const [mostrarSelectorZona, setMostrarSelectorZona] = useState(false);

    const [modalAvisoVisible, setModalAvisoVisible] = useState(false);
    const [tituloAviso, setTituloAviso] = useState('');
    const [mensajeAviso, setMensajeAviso] = useState('');
    const [callbackAviso, setCallbackAviso] = useState<(() => void) | null>(null);

    useFocusEffect(
        useCallback(() => {
            cargarHistorial();
        }, [])
    );

    const cargarHistorial = async () => {
        try {
            setCargando(true);
            const data = await AsyncStorage.getItem('@cobriflex_historial_jornadas');
            if (data) {
                const lista = JSON.parse(data);
                lista.sort((a: JornadaItem, b: JornadaItem) => new Date(b.fecha || 0).getTime() - new Date(a.fecha || 0).getTime());
                setJornadas(lista);
            } else {
                setJornadas([]);
            }
        } catch (error) {
            mostrarAlerta('Error', 'No se pudo cargar el historial de jornadas.');
        } finally {
            setCargando(false);
        }
    };

    const mostrarAlerta = (titulo: string, mensaje: string, onOk?: () => void) => {
        setTituloAviso(titulo);
        setMensajeAviso(mensaje);
        setCallbackAviso(() => onOk || null);
        setModalAvisoVisible(true);
    };

    const abrirDetalleJornada = async (jornada: JornadaItem) => {
        setJornadaSeleccionada(jornada);
        setZonaEditada(jornada.zona || '');
        
        if (jornada.fecha) {
            const d = new Date(jornada.fecha);
            if (!isNaN(d.getTime())) {
                setDiaEditado(String(d.getDate()).padStart(2, '0'));
                setMesEditado(String(d.getMonth() + 1).padStart(2, '0'));
                setAnioEditado(String(d.getFullYear()));
            } else {
                const hoy = new Date();
                setDiaEditado(String(hoy.getDate()).padStart(2, '0'));
                setMesEditado(String(hoy.getMonth() + 1).padStart(2, '0'));
                setAnioEditado(String(hoy.getFullYear()));
            }
        }

        let zonasNombres: string[] = [];
        try {
            const perfilData = await AsyncStorage.getItem('@cobriflex_perfil_unico');
            if (perfilData) {
                const perfil = JSON.parse(perfilData);
                if (perfil.zonas && Array.isArray(perfil.zonas)) {
                    zonasNombres = perfil.zonas.map((z: any) => z.nombre);
                }
            }
        } catch (e) {}
        setZonasDisponibles(zonasNombres);

        const conceptosLista: { id: string; label: string }[] = [];
        const cantidadesMapeadas: { [key: string]: string } = {};

        if (jornada.cantidades) {
            Object.keys(jornada.cantidades).forEach((key) => {
                let labelFinal = CONCEPTOS_LABELS_DEFAULT[key];
                if (!labelFinal && key.startsWith('custom_')) {
                    labelFinal = key.replace('custom_', '✨ ');
                }
                conceptosLista.push({
                    id: key,
                    label: labelFinal || key.toUpperCase()
                });
                cantidadesMapeadas[key] = String(jornada.cantidades[key]);
            });
        }

        setConceptosJornada(conceptosLista);
        setCantidadesEditadas(cantidadesMapeadas);
        setEsEdicion(false);
        setModalDetalleVisible(true);
    };

    const guardarCambiosJornada = async () => {
        if (!jornadaSeleccionada) return;

        const d = parseInt(diaEditado, 10);
        const m = parseInt(mesEditado, 10);
        const a = parseInt(anioEditado, 10);

        if (isNaN(d) || isNaN(m) || isNaN(a) || d < 1 || d > 31 || m < 1 || m > 12 || a < 2000) {
            mostrarAlerta('Fecha inválida', 'Por favor ingresá un día, mes y año válidos.');
            return;
        }

        const nuevaFechaObj = new Date(a, m - 1, d);
        if (isNaN(nuevaFechaObj.getTime())) {
            mostrarAlerta('Fecha inválida', 'La combinación de fecha ingresada no es correcta.');
            return;
        }

        try {
            const data = await AsyncStorage.getItem('@cobriflex_historial_jornadas');
            if (data) {
                let lista: JornadaItem[] = JSON.parse(data);

                lista = lista.map((j) => {
                    if (j.fecha === jornadaSeleccionada.fecha) {
                        return {
                            ...j,
                            zona: zonaEditada,
                            fecha: nuevaFechaObj.toISOString(),
                            cantidades: cantidadesEditadas,
                        };
                    }
                    return j;
                });

                await AsyncStorage.setItem('@cobriflex_historial_jornadas', JSON.stringify(lista));
                setModalDetalleVisible(false);
                setEsEdicion(false);
                cargarHistorial();
                mostrarAlerta('Éxito', 'La jornada se actualizó correctamente.');
            }
        } catch (error) {
            mostrarAlerta('Error', 'No se pudieron guardar los cambios.');
        }
    };

    const confirmarBorrarJornadaIndividual = () => {
        if (!jornadaSeleccionada) return;
        mostrarAlerta(
            'Eliminar Jornada',
            '¿Estás seguro de que querés eliminar esta jornada del historial?',
            () => borrarJornadaIndividual()
        );
    };

    const borrarJornadaIndividual = async () => {
        if (!jornadaSeleccionada) return;
        try {
            const data = await AsyncStorage.getItem('@cobriflex_historial_jornadas');
            if (data) {
                let lista: JornadaItem[] = JSON.parse(data);
                lista = lista.filter((j) => j.fecha !== jornadaSeleccionada.fecha);
                await AsyncStorage.setItem('@cobriflex_historial_jornadas', JSON.stringify(lista));
                setModalDetalleVisible(false);
                setEsEdicion(false);
                cargarHistorial();
                mostrarAlerta('Éxito', 'La jornada fue eliminada correctamente.');
            }
        } catch (error) {
            mostrarAlerta('Error', 'No se pudo eliminar la jornada.');
        }
    };

    const confirmarBorrarHistorial = () => {
        mostrarAlerta(
            'Vaciar Historial',
            '¿Estás seguro de que querés borrar todo el historial guardado? Esta acción no se puede deshacer.',
            () => borrarHistorialCompleto()
        );
    };

    const borrarHistorialCompleto = async () => {
        try {
            await AsyncStorage.removeItem('@cobriflex_historial_jornadas');
            setJornadas([]);
            mostrarAlerta('Historial vaciado', 'Se eliminaron todos los registros correctamente.');
        } catch (error) {
            mostrarAlerta('Error', 'No se pudo vaciar el historial.');
        }
    };

    if (cargando) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#bb86fc" />
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <View style={styles.headerContainer}>
                <View style={styles.headerTopRow}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton} activeOpacity={0.7}>
                        <Text style={styles.backButtonText}>←</Text>
                    </TouchableOpacity>
                    <Text style={styles.screenTitle}>Historial</Text>
                    {jornadas.length > 0 && (
                        <TouchableOpacity onPress={confirmarBorrarHistorial} style={styles.trashButton} activeOpacity={0.7}>
                            <Text style={styles.trashIconText}>🗑️</Text>
                        </TouchableOpacity>
                    )}
                </View>
                <Text style={styles.headerSubtitle}>Registro de Jornadas</Text>
            </View>

            {jornadas.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <View style={styles.emptyIconContainer}>
                        <Text style={styles.emptyIconText}>📋</Text>
                    </View>
                    <Text style={styles.emptyTitle}>Sin registros</Text>
                    <Text style={styles.emptySubtitle}>No hay jornadas guardadas todavía. Completá una nueva jornada para verla reflejada aquí.</Text>
                </View>
            ) : (
                <FlatList
                    data={jornadas}
                    keyExtractor={(_, index) => index.toString()}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    renderItem={({ item }) => {
                        const fechaFormateada = item.fecha 
                            ? new Date(item.fecha).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                            : 'Fecha desconocida';

                        return (
                            <TouchableOpacity 
                                style={styles.conceptCard} 
                                activeOpacity={0.85}
                                onPress={() => abrirDetalleJornada(item)}
                            >
                                <View style={styles.cardIndicator} />
                                <View style={styles.conceptInfoContainer}>
                                    <Text style={styles.conceptLabel}>📍 {item.zona || 'Zona Principal'}</Text>
                                    <Text style={styles.conceptTarifaText}>{fechaFormateada} • {item.perfil}</Text>
                                </View>
                                <View style={styles.historialMontoWrapper}>
                                    <Text style={styles.historialMontoText}>${Number(item.totalFinal || 0).toLocaleString('es-AR')}</Text>
                                    <Text style={styles.historialVerDetalle}>Ver detalle ›</Text>
                                </View>
                            </TouchableOpacity>
                        );
                    }}
                />
            )}

            {/* MODAL DETALLE / TICKET */}
            <Modal animationType="slide" transparent={true} visible={modalDetalleVisible} onRequestClose={() => setModalDetalleVisible(false)}>
                <KeyboardAvoidingView 
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
                    style={styles.modalOverlay}
                >
                    <View style={styles.ticketCard}>
                        {/* Cabecera estilo Ticket */}
                        <View style={styles.ticketHeader}>
                            <View style={styles.ticketTopRow}>
                                <View style={{ width: 24 }} />
                                <Text style={styles.ticketBadge}>RESUMEN DE JORNADA</Text>
                                <TouchableOpacity onPress={confirmarBorrarJornadaIndividual} activeOpacity={0.7} style={styles.ticketTrashButton}>
                                    <Text style={{ fontSize: 16 }}>🗑️</Text>
                                </TouchableOpacity>
                            </View>
                            <Text style={styles.ticketTitle}>{esEdicion ? 'Modificar Jornada' : 'Detalle Registrado'}</Text>

                            {esEdicion ? (
                                <View style={styles.edicionHeaderContainer}>
                                    <View style={{ flex: 1.2 }}>
                                        <Text style={styles.labelInputEdicion}>Zona:</Text>
                                        <TouchableOpacity 
                                            style={styles.dropdownSelector} 
                                            onPress={() => setMostrarSelectorZona(!mostrarSelectorZona)}
                                        >
                                            <Text style={{ color: '#fff', fontSize: 12 }} numberOfLines={1}>{zonaEditada || 'Seleccionar...'}</Text>
                                            <Text style={{ color: '#bb86fc', fontSize: 10 }}>▼</Text>
                                        </TouchableOpacity>

                                        {mostrarSelectorZona && (
                                            <View style={styles.dropdownList}>
                                                {zonasDisponibles.length > 0 ? (
                                                    zonasDisponibles.map((z, idx) => (
                                                        <TouchableOpacity 
                                                            key={idx} 
                                                            style={styles.dropdownItem} 
                                                            onPress={() => {
                                                                setZonaEditada(z);
                                                                setMostrarSelectorZona(false);
                                                            }}
                                                        >
                                                            <Text style={{ color: '#fff', fontSize: 12 }}>{z}</Text>
                                                        </TouchableOpacity>
                                                    ))
                                                ) : (
                                                    <View style={styles.dropdownItem}>
                                                        <Text style={{ color: '#8c95c8', fontSize: 11 }}>Sin zonas cargadas</Text>
                                                    </View>
                                                )}
                                            </View>
                                        )}
                                    </View>

                                    <View style={{ flex: 1.3 }}>
                                        <Text style={styles.labelInputEdicion}>Fecha (DD/MM/AAAA):</Text>
                                        <View style={styles.fechaInputsRow}>
                                            <TextInput
                                                style={styles.inputFechaMini}
                                                value={diaEditado}
                                                onChangeText={setDiaEditado}
                                                placeholder="DD"
                                                placeholderTextColor="#555"
                                                keyboardType="numeric"
                                                maxLength={2}
                                            />
                                            <Text style={{ color: '#bb86fc', fontWeight: 'bold' }}>/</Text>
                                            <TextInput
                                                style={styles.inputFechaMini}
                                                value={mesEditado}
                                                onChangeText={setMesEditado}
                                                placeholder="MM"
                                                placeholderTextColor="#555"
                                                keyboardType="numeric"
                                                maxLength={2}
                                            />
                                            <Text style={{ color: '#bb86fc', fontWeight: 'bold' }}>/</Text>
                                            <TextInput
                                                style={[styles.inputFechaMini, { width: 42 }]}
                                                value={anioEditado}
                                                onChangeText={setAnioEditado}
                                                placeholder="AAAA"
                                                placeholderTextColor="#555"
                                                keyboardType="numeric"
                                                maxLength={4}
                                            />
                                        </View>
                                    </View>
                                </View>
                            ) : (
                                <View style={styles.ticketInfoBox}>
                                    <Text style={styles.ticketInfoText}>📍 {jornadaSeleccionada?.zona || 'Zona Principal'}</Text>
                                    <Text style={styles.ticketInfoText}>👤 {jornadaSeleccionada?.perfil}</Text>
                                    <Text style={styles.ticketInfoText}>
                                        📅 {jornadaSeleccionada?.fecha ? new Date(jornadaSeleccionada.fecha).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                                    </Text>
                                </View>
                            )}
                        </View>

                        {/* Cuerpo del ticket (Conceptos) */}
                        <ScrollView 
                            style={styles.ticketScrollBody} 
                            showsVerticalScrollIndicator={false} 
                            keyboardShouldPersistTaps="handled"
                        >
                            <Text style={styles.ticketSectionTitle}>
                                {esEdicion ? 'Conceptos y cantidades:' : 'Desglose de conceptos:'}
                            </Text>

                            {conceptosJornada.length === 0 ? (
                                <Text style={{ color: '#8c95c8', fontSize: 12, textAlign: 'center', marginVertical: 10 }}>No hay conceptos guardados en esta jornada.</Text>
                            ) : (
                                conceptosJornada.map((concepto, idx) => (
                                    <View key={idx} style={styles.ticketItemRow}>
                                        <Text style={styles.ticketItemLabel}>{concepto.label.toUpperCase()}</Text>
                                        {esEdicion ? (
                                            <TextInput
                                                style={styles.inputCantidadEdicion}
                                                value={cantidadesEditadas[concepto.id] !== undefined ? cantidadesEditadas[concepto.id] : ''}
                                                keyboardType="numeric"
                                                onChangeText={(text) => {
                                                    setCantidadesEditadas(prev => ({ ...prev, [concepto.id]: text }));
                                                }}
                                                placeholder="0"
                                                placeholderTextColor="#555"
                                            />
                                        ) : (
                                            <Text style={styles.ticketItemVal}>
                                                {jornadaSeleccionada?.cantidades && jornadaSeleccionada.cantidades[concepto.id] !== undefined 
                                                    ? String(jornadaSeleccionada.cantidades[concepto.id]) 
                                                    : '0'}
                                            </Text>
                                        )}
                                    </View>
                                ))
                            )}

                            <View style={styles.ticketDivider} />

                            <View style={styles.ticketTotalContainer}>
                                <Text style={styles.ticketTotalLabel}>TOTAL FINAL</Text>
                                <Text style={styles.ticketTotalValue}>
                                    ${Number(jornadaSeleccionada?.totalFinal || 0).toLocaleString('es-AR')}
                                </Text>
                            </View>
                        </ScrollView>

                        {/* Botones de Acción inferior */}
                        <View style={styles.ticketButtonsContainer}>
                            {esEdicion ? (
                                <>
                                    <TouchableOpacity 
                                        style={[styles.modalButtonPrimary, { marginBottom: 8 }]} 
                                        onPress={guardarCambiosJornada} 
                                        activeOpacity={0.85}
                                    >
                                        <Text style={styles.modalButtonPrimaryText}>Guardar Cambios</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity 
                                        style={styles.ticketCancelButton} 
                                        onPress={() => setEsEdicion(false)} 
                                        activeOpacity={0.8}
                                    >
                                        <Text style={styles.ticketCancelButtonText}>Cancelar Edición</Text>
                                    </TouchableOpacity>
                                </>
                            ) : (
                                <>
                                    <TouchableOpacity 
                                        style={styles.ticketEditButton} 
                                        onPress={() => setEsEdicion(true)} 
                                        activeOpacity={0.85}
                                    >
                                        <Text style={styles.ticketEditButtonText}>Modificar Jornada</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity 
                                        style={styles.modalButtonPrimary} 
                                        onPress={() => setModalDetalleVisible(false)} 
                                        activeOpacity={0.85}
                                    >
                                        <Text style={styles.modalButtonPrimaryText}>Cerrar</Text>
                                    </TouchableOpacity>
                                </>
                            )}
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            {/* MODAL DE AVISO / ALERTA */}
            <Modal animationType="fade" transparent={true} visible={modalAvisoVisible} onRequestClose={() => setModalAvisoVisible(false)}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalIconContainer}>
                            <Text style={styles.modalIconText}>✨</Text>
                        </View>
                        <Text style={styles.modalTitle}>{tituloAviso}</Text>
                        <Text style={styles.modalMessage}>{mensajeAviso}</Text>

                        <View style={{ flexDirection: 'row', gap: 10, width: '100%' }}>
                            {callbackAviso && (
                                <TouchableOpacity 
                                    style={[styles.ticketCancelButton, { flex: 1 }]} 
                                    onPress={() => setModalAvisoVisible(false)} 
                                    activeOpacity={0.8}
                                >
                                    <Text style={styles.ticketCancelButtonText}>Cancelar</Text>
                                </TouchableOpacity>
                            )}
                            <TouchableOpacity 
                                style={[styles.modalButtonPrimary, callbackAviso ? { flex: 1 } : { width: '100%' }]} 
                                onPress={() => {
                                    setModalAvisoVisible(false);
                                    if (callbackAviso) callbackAviso();
                                }} 
                                activeOpacity={0.85}
                            >
                                <Text style={styles.modalButtonPrimaryText}>Aceptar</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#0f0c1b' },
    loadingContainer: { flex: 1, backgroundColor: '#0f0c1b', justifyContent: 'center', alignItems: 'center' },

    headerContainer: {
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 14,
        backgroundColor: '#0f0c1b',
        borderBottomWidth: 1,
        borderBottomColor: '#1d1530',
    },
    headerTopRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    backButton: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: '#1b132d',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#2d204a',
    },
    backButtonText: { color: '#bb86fc', fontSize: 20, fontWeight: 'bold' },
    screenTitle: { fontSize: 24, fontWeight: 'bold', color: '#f8f9fa' },
    trashButton: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: '#1b132d',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#2d204a',
    },
    trashIconText: { fontSize: 16 },
    headerSubtitle: { fontSize: 13, color: '#9fa8da', textTransform: 'uppercase', letterSpacing: 1 },

    scrollContent: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24 },

    conceptCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#161026',
        borderRadius: 16,
        paddingVertical: 14,
        paddingHorizontal: 14,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#251b3d',
        overflow: 'hidden',
        elevation: 3,
    },
    cardIndicator: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, backgroundColor: '#bb86fc' },
    conceptInfoContainer: { flex: 1, marginLeft: 6, marginRight: 12 },
    conceptLabel: { color: '#ffffff', fontSize: 16, fontWeight: '600', marginBottom: 3 },
    conceptTarifaText: { color: '#8c95c8', fontSize: 12 },

    historialMontoWrapper: { alignItems: 'flex-end' },
    historialMontoText: { color: '#ffffff', fontSize: 17, fontWeight: 'bold', marginBottom: 2 },
    historialVerDetalle: { color: '#bb86fc', fontSize: 11, fontWeight: '600' },

    emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 30 },
    emptyIconContainer: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: '#1b132d',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#2d204a',
    },
    emptyIconText: { fontSize: 28 },
    emptyTitle: { fontSize: 18, fontWeight: 'bold', color: '#f8f9fa', marginBottom: 6, textAlign: 'center' },
    emptySubtitle: { fontSize: 14, color: '#9fa8da', textAlign: 'center', lineHeight: 20 },

    modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.85)', justifyContent: 'center', alignItems: 'center', padding: 15 },
    
    // Estilos del Ticket de Resumen
    ticketCard: {
        backgroundColor: '#161026',
        borderRadius: 22,
        padding: 18,
        width: '100%',
        maxWidth: 390,
        maxHeight: '92%',
        borderWidth: 1,
        borderColor: '#3b2b5a',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.5,
        shadowRadius: 10,
        elevation: 10,
    },
    ticketHeader: { alignItems: 'center', marginBottom: 12, borderBottomWidth: 1, borderBottomColor: '#241a3a', paddingBottom: 12 },
    ticketTopRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', alignItems: 'center', marginBottom: 4 },
    ticketBadge: { color: '#bb86fc', fontSize: 10, fontWeight: '800', letterSpacing: 2, textAlign: 'center' },
    ticketTrashButton: { width: 24, alignItems: 'flex-end' },
    ticketTitle: { fontSize: 19, fontWeight: 'bold', color: '#ffffff', marginBottom: 6, textAlign: 'center' },
    
    ticketInfoBox: {
        backgroundColor: '#0f0c1b',
        borderRadius: 10,
        paddingVertical: 8,
        paddingHorizontal: 12,
        width: '100%',
        borderWidth: 1,
        borderColor: '#221936',
        alignItems: 'center',
        gap: 2,
    },
    ticketInfoText: { fontSize: 12, color: '#b0b8df', textAlign: 'center' },

    ticketScrollBody: { maxHeight: 220, marginBottom: 12 },
    ticketSectionTitle: { color: '#8c95c8', fontSize: 11, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: '600' },
    
    ticketItemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    ticketItemLabel: { color: '#ffffff', fontSize: 13, fontWeight: '600' },
    ticketItemVal: { color: '#bb86fc', fontSize: 13, fontWeight: 'bold' },
    ticketDivider: { height: 1, backgroundColor: '#241a3a', marginVertical: 10 },
    
    ticketTotalContainer: {
        backgroundColor: '#0f0c1b',
        borderRadius: 12,
        paddingVertical: 10,
        paddingHorizontal: 14,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#bb86fc',
    },
    ticketTotalLabel: { color: '#bb86fc', fontSize: 12, fontWeight: 'bold', letterSpacing: 1 },
    ticketTotalValue: { color: '#ffffff', fontSize: 17, fontWeight: '900' },

    ticketButtonsContainer: { borderTopWidth: 1, borderTopColor: '#241a3a', paddingTop: 12 },
    
    ticketEditButton: {
        backgroundColor: '#2d204a',
        borderRadius: 12,
        paddingVertical: 12,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#bb86fc',
        marginBottom: 8,
    },
    ticketEditButtonText: { color: '#bb86fc', fontSize: 15, fontWeight: 'bold' },

    modalButtonPrimary: {
        backgroundColor: '#bb86fc',
        borderRadius: 12,
        paddingVertical: 12,
        alignItems: 'center',
    },
    modalButtonPrimaryText: { color: '#0f0c1b', fontSize: 15, fontWeight: 'bold' },
    
    ticketCancelButton: {
        backgroundColor: 'transparent',
        borderRadius: 12,
        paddingVertical: 10,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#3b2b5a',
    },
    ticketCancelButtonText: { color: '#9fa8da', fontSize: 14, fontWeight: '600' },

    // Edición Inputs
    edicionHeaderContainer: { width: '100%', flexDirection: 'row', gap: 10, marginTop: 4 },
    labelInputEdicion: { color: '#8c95c8', fontSize: 10, marginBottom: 3, fontWeight: '600' },
    dropdownSelector: {
        backgroundColor: '#0f0c1b',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#3b2b5a',
        paddingHorizontal: 8,
        height: 34,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    dropdownList: {
        position: 'absolute',
        top: 50,
        left: 0,
        right: 0,
        backgroundColor: '#161026',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#bb86fc',
        zIndex: 99,
        maxHeight: 120,
    },
    dropdownItem: { paddingVertical: 8, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: '#241a3a' },
    fechaInputsRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    inputFechaMini: {
        backgroundColor: '#0f0c1b',
        borderWidth: 1,
        borderColor: '#3b2b5a',
        borderRadius: 8,
        color: '#fff',
        fontSize: 12,
        textAlign: 'center',
        height: 34,
        width: 32,
        padding: 0,
    },
    inputCantidadEdicion: {
        backgroundColor: '#0f0c1b',
        borderWidth: 1,
        borderColor: '#bb86fc',
        borderRadius: 8,
        color: '#fff',
        fontSize: 13,
        textAlign: 'center',
        height: 32,
        width: 60,
        padding: 0,
    },

    modalContent: {
        backgroundColor: '#161026',
        borderRadius: 20,
        padding: 20,
        width: '85%',
        maxWidth: 320,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#3b2b5a',
    },
    modalIconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#1b132d',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#bb86fc',
    },
    modalIconText: { fontSize: 20 },
    modalTitle: { fontSize: 17, fontWeight: 'bold', color: '#f8f9fa', marginBottom: 6, textAlign: 'center' },
    modalMessage: { fontSize: 13, color: '#9fa8da', textAlign: 'center', marginBottom: 16, lineHeight: 18 },
});