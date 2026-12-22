import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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

interface Concepto {
  id: string;
  label: string;
  tipo: 'suma' | 'resta' | 'porcentaje';
  desc: string;
}

interface Zona {
  nombre: string;
  valores: { [key: string]: string | boolean };
  conceptosActivos: { [key: string]: boolean };
}

const CONCEPTOS_INICIALES: Concepto[] = [
  { id: 'paquete', label: '📦 Paquete', tipo: 'suma', desc: 'Tarifa' },
  { id: 'tarjeta', label: '💳 Tarjeta', tipo: 'suma', desc: 'Tarifa' },
  { id: 'movistar', label: '📱 Movistar', tipo: 'suma', desc: 'Tarifa' },
  { id: 'hora', label: '⏱️ Hora', tipo: 'suma', desc: 'Tarifa' },
  { id: 'kilometro', label: '📍 Kilómetro', tipo: 'suma', desc: 'Tarifa' },
  { id: 'viaje', label: '🚚 Viaje', tipo: 'suma', desc: 'Tarifa' },
  { id: 'pedido', label: '🛵 Pedido', tipo: 'suma', desc: 'Tarifa' },
  { id: 'retiro', label: '💰 Retiro', tipo: 'suma', desc: 'Tarifa' },
  { id: 'combustible', label: '⛽ Combustible', tipo: 'resta', desc: 'Valor negativo' },
  { id: 'descuento_porcentaje', label: '📉 Descuento (%)', tipo: 'porcentaje', desc: 'Descuento porcentual sobre el total' },
];

export default function PerfilScreen() {
  const router = useRouter();

  const [cargando, setCargando] = useState(true);
  const [nombrePerfil, setNombrePerfil] = useState('');
  const [diaInicio, setDiaInicio] = useState('1');
  const [diaFin, setDiaFin] = useState('31');
  
  const [zonas, setZonas] = useState<Zona[]>([
    { 
      nombre: 'Zona Principal', 
      valores: {}, 
      conceptosActivos: { 
        paquete: true, 
        tarjeta: true, 
        movistar: true, 
        combustible: false, 
        descuento_porcentaje: false 
      } 
    }
  ]);
  
  const [zonaActivaIndex, setZonaActivaIndex] = useState(0);
  const [mostrarInputZona, setMostrarInputZona] = useState(false);
  const [nombreNuevaZona, setNombreNuevaZona] = useState('');
  
  const [listaConceptos, setListaConceptos] = useState<Concepto[]>(CONCEPTOS_INICIALES);
  const [mostrarInputPersonalizado, setMostrarInputPersonalizado] = useState(false);
  const [nuevoConceptoTexto, setNuevoConceptoTexto] = useState('');

  const [modalAvisoVisible, setModalAvisoVisible] = useState(false);
  const [tituloAviso, setTituloAviso] = useState('');
  const [mensajeAviso, setMensajeAviso] = useState('');
  const [callbackAviso, setCallbackAviso] = useState<(() => void) | null>(null);

  const [modalConfirmacionVisible, setModalConfirmacionVisible] = useState(false);
  const [tituloConfirmacion, setTituloConfirmacion] = useState('');
  const [mensajeConfirmacion, setMensajeConfirmacion] = useState('');
  const [accionConfirmacion, setAccionConfirmacion] = useState<(() => void) | null>(null);

  useEffect(() => {
    cargarPerfilGuardado();
  }, []);

  const cargarPerfilGuardado = async () => {
    try {
      const data = await AsyncStorage.getItem('@cobriflex_perfil_unico');
      if (data) {
        const parsed = JSON.parse(data);
        if (parsed.nombre) setNombrePerfil(parsed.nombre);
        if (parsed.ciclo) {
          setDiaInicio(parsed.ciclo.inicio || '1');
          setDiaFin(parsed.ciclo.fin || '31');
        }
        if (parsed.zonas && parsed.zonas.length > 0) {
          setZonas(parsed.zonas);
        }
        if (parsed.conceptosPersonalizados) {
          setListaConceptos(parsed.conceptosPersonalizados);
        }
      }
    } catch (error) {
      console.error('Error al cargar perfil:', error);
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

  const mostrarConfirmacion = (titulo: string, mensaje: string, onConfirm: () => void) => {
    setTituloConfirmacion(titulo);
    setMensajeConfirmacion(mensaje);
    setAccionConfirmacion(() => onConfirm);
    setModalConfirmacionVisible(true);
  };

  const toggleConcepto = (id: string) => {
    setZonas(prevZonas => {
      const nuevasZonas = [...prevZonas];
      const zonaActual = nuevasZonas[zonaActivaIndex];
      
      if (!zonaActual.conceptosActivos) {
        zonaActual.conceptosActivos = {};
      }

      zonaActual.conceptosActivos[id] = !zonaActual.conceptosActivos[id];
      return nuevasZonas;
    });
  };

  const handleValorChange = (id: string, valor: string | boolean) => {
    setZonas(prevZonas => {
      const nuevasZonas = [...prevZonas];
      if (!nuevasZonas[zonaActivaIndex].valores) {
        nuevasZonas[zonaActivaIndex].valores = {};
      }
      nuevasZonas[zonaActivaIndex].valores[id] = valor;
      return nuevasZonas;
    });
  };

  const agregarZonaPropia = () => {
    if (!nombreNuevaZona.trim()) {
      mostrarAlerta('Atención', 'Ingresá un nombre para la nueva zona.');
      return;
    }
    
    const conceptosVacios: { [key: string]: boolean } = {};
    listaConceptos.forEach(c => {
      conceptosVacios[c.id] = false;
    });

    const nuevaZona: Zona = { 
      nombre: nombreNuevaZona.trim(), 
      valores: {}, 
      conceptosActivos: conceptosVacios 
    };

    const nuevasZonas = [...zonas, nuevaZona];
    setZonas(nuevasZonas);
    setNombreNuevaZona('');
    setMostrarInputZona(false);
    setZonaActivaIndex(nuevasZonas.length - 1);
  };

  const eliminarZonaIndex = (indexAEliminar: number) => {
    if (zonas.length === 1) {
      mostrarAlerta('Atención', 'Debe existir al menos una zona.');
      return;
    }

    mostrarConfirmacion(
      'Eliminar Zona',
      `¿Estás seguro de eliminar la zona "${zonas[indexAEliminar].nombre}"?`,
      () => {
        const nuevasZonas = zonas.filter((_, index) => index !== indexAEliminar);
        setZonas(nuevasZonas);
        if (zonaActivaIndex >= nuevasZonas.length) {
          setZonaActivaIndex(nuevasZonas.length - 1);
        } else if (zonaActivaIndex > indexAEliminar) {
          setZonaActivaIndex(zonaActivaIndex - 1);
        }
      }
    );
  };

  const agregarConceptoPersonalizado = () => {
    if (!nuevoConceptoTexto.trim()) return;
    const idPersonalizado = 'custom_' + Date.now();
    const nuevoItem: Concepto = { 
      id: idPersonalizado, 
      label: `✨ ${nuevoConceptoTexto.trim()}`, 
      tipo: 'suma', 
      desc: 'Tarifa' 
    };

    const nuevaListaConceptos = [...listaConceptos, nuevoItem];
    setListaConceptos(nuevaListaConceptos);
    
    setZonas(prevZonas => {
      const nuevasZonas = [...prevZonas];
      if (!nuevasZonas[zonaActivaIndex].conceptosActivos) {
        nuevasZonas[zonaActivaIndex].conceptosActivos = {};
      }
      nuevasZonas[zonaActivaIndex].conceptosActivos[idPersonalizado] = true;
      return nuevasZonas;
    });

    setNuevoConceptoTexto('');
    setMostrarInputPersonalizado(false);
  };

  const guardarPerfil = async () => {
    if (!nombrePerfil.trim()) {
      mostrarAlerta('Falta el nombre', 'Por favor, ingresá un nombre para tu negocio o perfil.');
      return;
    }

    try {
      const perfilUnicoAGuardar = {
        nombre: nombrePerfil.trim(),
        ciclo: { inicio: diaInicio, fin: diaFin },
        zonas: zonas.map(z => ({
          nombre: z.nombre,
          valores: z.valores,
          conceptosActivos: z.conceptosActivos
        })),
        conceptosPersonalizados: listaConceptos
      };

      await AsyncStorage.setItem('@cobriflex_perfil_unico', JSON.stringify(perfilUnicoAGuardar));
      mostrarAlerta('¡Éxito!', 'Perfil guardado correctamente.', () => router.replace('/'));
    } catch (error) {
      mostrarAlerta('Error', 'No se pudo guardar el perfil.');
    }
  };

  if (cargando) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#bb86fc" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.headerContainer}>
        <Text style={styles.screenTitle}>Configurar Perfil</Text>
        <Text style={styles.screenSubtitle}>Configura las tarifas, ciclos y zonas de cobro de tu negocio.</Text>
      </View>

      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView 
          style={styles.scrollContainer} 
          contentContainerStyle={styles.scrollContent} 
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          
          {/* SECCIÓN 1: DATOS GENERALES Y CICLO */}
          <View style={styles.cardSection}>
            <Text style={styles.cardSectionTitle}>📋 Información General</Text>
            
            <Text style={styles.inputLabel}>Nombre del Perfil / Negocio</Text>
            <TextInput
              style={styles.textInputPerfil}
              placeholder="Ej. Delivery Express"
              placeholderTextColor="#7f8c8d"
              value={nombrePerfil}
              onChangeText={setNombrePerfil}
            />

            <Text style={styles.inputLabel}>Ciclo de Cobro (Días)</Text>
            <View style={styles.cicloContainer}>
              <View style={styles.cicloInputBox}>
                <Text style={styles.cicloSubLabel}>Desde el día</Text>
                <TextInput
                  style={styles.cicloTextInput}
                  placeholder="1"
                  placeholderTextColor="#7f8c8d"
                  keyboardType="numeric"
                  maxLength={2}
                  value={diaInicio}
                  onChangeText={setDiaInicio}
                />
              </View>
              <View style={styles.cicloDivider} />
              <View style={styles.cicloInputBox}>
                <Text style={styles.cicloSubLabel}>Hasta el día</Text>
                <TextInput
                  style={styles.cicloTextInput}
                  placeholder="31"
                  placeholderTextColor="#7f8c8d"
                  keyboardType="numeric"
                  maxLength={2}
                  value={diaFin}
                  onChangeText={setDiaFin}
                />
              </View>
            </View>
          </View>

          {/* SECCIÓN 2: ZONAS */}
          <View style={styles.cardSection}>
            <Text style={styles.cardSectionTitle}>📍 Zonas de Trabajo</Text>
            <Text style={styles.cardSectionDesc}>Gestiona las zonas independientes para tu operación.</Text>

            <ZonaTabs 
              zonas={zonas}
              zonaActivaIndex={zonaActivaIndex}
              onSelectZona={setZonaActivaIndex}
              onDeleteZona={eliminarZonaIndex}
              onOpenAddZona={() => setMostrarInputZona(true)}
              mostrarInputZona={mostrarInputZona}
            />

            {mostrarInputZona && (
              <ZonaInputBox 
                nombreNuevaZona={nombreNuevaZona}
                onChangeNombre={setNombreNuevaZona}
                onCancel={() => { setMostrarInputZona(false); setNombreNuevaZona(''); }}
                onSave={agregarZonaPropia}
              />
            )}
          </View>

          {/* SECCIÓN 3: CONCEPTOS Y TARIFAS */}
          {!mostrarInputZona && (
            <View style={styles.cardSection}>
              <View style={styles.zoneHeaderRow}>
                <Text style={styles.cardSectionTitle}>💰 Conceptos para: {zonas[zonaActivaIndex]?.nombre}</Text>
              </View>
              <Text style={styles.cardSectionDesc}>Selecciona los conceptos activos y define sus valores específicos.</Text>
              
              <View style={styles.conceptsListContainer}>
                {listaConceptos.map((concepto) => {
                  const estaSeleccionado = !!zonas[zonaActivaIndex]?.conceptosActivos?.[concepto.id];
                  const esPorcentaje = concepto.tipo === 'porcentaje';
                  const esResta = concepto.tipo === 'resta';
                  const esConceptoSinValorFijo = concepto.id === 'combustible';
                  const incluirCombustible = !!zonas[zonaActivaIndex]?.valores?.[`${concepto.id}_incluirCombustible`];

                  return (
                    <View key={concepto.id} style={[styles.conceptCard, estaSeleccionado && styles.conceptCardActive]}>
                      <TouchableOpacity 
                        style={styles.conceptMainInfo} 
                        onPress={() => toggleConcepto(concepto.id)}
                        activeOpacity={0.8}
                      >
                        <View style={styles.conceptTextContainer}>
                          <Text style={styles.conceptLabel}>{concepto.label}</Text>
                          <Text style={styles.conceptSublabel}>{concepto.desc}</Text>
                        </View>
                        {!estaSeleccionado && <View style={styles.unselectedCheckbox} />}
                      </TouchableOpacity>

                      {estaSeleccionado && !esConceptoSinValorFijo && (
                        <View style={styles.rightValuesContainer}>
                          <View style={styles.valueInputContainer}>
                            <Text style={styles.currencySymbol}>
                              {esPorcentaje ? '%' : (esResta ? '-$' : '$')}
                            </Text>
                            <TextInput
                              style={styles.valueInput}
                              placeholder="0"
                              placeholderTextColor="#7f8c8d"
                              keyboardType="numeric"
                              value={String(zonas[zonaActivaIndex]?.valores?.[concepto.id] || '')}
                              onChangeText={(val) => handleValorChange(concepto.id, val)}
                            />
                          </View>

                          {esPorcentaje && (
                            <TouchableOpacity 
                              style={styles.checkboxContainer}
                              onPress={() => handleValorChange(`${concepto.id}_incluirCombustible`, !incluirCombustible)}
                            >
                              <View style={[styles.miniCheckbox, incluirCombustible && styles.miniCheckboxChecked]}>
                                {incluirCombustible && <Text style={styles.checkmark}>✓</Text>}
                              </View>
                              <Text style={styles.checkboxLabel}>Incluir combustible</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      )}

                      {estaSeleccionado && esConceptoSinValorFijo && (
                        <View style={styles.activeIndicatorContainer}>
                          <Text style={styles.activeIndicatorText}>✓ Activo</Text>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>

              {!mostrarInputPersonalizado ? (
                <TouchableOpacity style={styles.addCustomConceptBtn} onPress={() => setMostrarInputPersonalizado(true)}>
                  <Text style={styles.addCustomConceptText}>+ Agregar concepto personalizado</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.customInputBox}>
                  <Text style={styles.inputZonaTitle}>Nuevo Concepto</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="Nombre del concepto"
                    placeholderTextColor="#7f8c8d"
                    value={nuevoConceptoTexto}
                    onChangeText={setNuevoConceptoTexto}
                    autoFocus
                  />
                  <View style={styles.customActions}>
                    <TouchableOpacity style={styles.cancelCustomButton} onPress={() => setMostrarInputPersonalizado(false)}>
                      <Text style={styles.cancelCustomText}>Cancelar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.saveCustomButton} onPress={agregarConceptoPersonalizado}>
                      <Text style={styles.saveCustomText}>Guardar</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          )}

          {/* BOTÓN FINAL DE GUARDAR */}
          <View style={styles.footerContainer}>
            <TouchableOpacity style={styles.primaryButtonFull} onPress={guardarPerfil} activeOpacity={0.85}>
              <Text style={styles.primaryButtonText}>Guardar Perfil</Text>
            </TouchableOpacity>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>

      {/* MODAL PERSONALIZADO DE AVISO */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalAvisoVisible}
        onRequestClose={() => setModalAvisoVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalIconContainer}>
              <Text style={styles.modalIconText}>✨</Text>
            </View>
            <Text style={styles.modalTitle}>{tituloAviso}</Text>
            <Text style={styles.modalMessage}>{mensajeAviso}</Text>

            <TouchableOpacity 
              style={styles.modalButtonPrimary} 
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
      </Modal>

      {/* MODAL PERSONALIZADO DE CONFIRMACIÓN */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalConfirmacionVisible}
        onRequestClose={() => setModalConfirmacionVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={[styles.modalIconContainer, { borderColor: '#ff5252', backgroundColor: '#3b2b2b' }]}>
              <Text style={styles.modalIconText}>⚠️</Text>
            </View>
            <Text style={styles.modalTitle}>{tituloConfirmacion}</Text>
            <Text style={styles.modalMessage}>{mensajeConfirmacion}</Text>

            <View style={styles.modalButtonsRow}>
              <TouchableOpacity 
                style={[styles.modalButtonOption, styles.cancelButtonOption]} 
                onPress={() => setModalConfirmacionVisible(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.modalButtonOption, styles.deleteButtonOption]} 
                onPress={() => {
                  setModalConfirmacionVisible(false);
                  if (accionConfirmacion) accionConfirmacion();
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.deleteButtonText}>Eliminar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function ZonaTabs({ zonas, zonaActivaIndex, onSelectZona, onDeleteZona, onOpenAddZona, mostrarInputZona }: any) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.zonasTabs}>
      {zonas.map((zona: Zona, index: number) => {
        const isActive = zonaActivaIndex === index;
        return (
          <View key={index} style={[styles.zonaTabContainer, isActive && styles.zonaTabContainerActive]}>
            <TouchableOpacity style={styles.zonaTabButton} onPress={() => onSelectZona(index)}>
              <Text style={isActive ? styles.zonaTabTextActive : styles.zonaTabText}>📍 {zona.nombre}</Text>
            </TouchableOpacity>
            {zonas.length > 1 && (
              <TouchableOpacity onPress={() => onDeleteZona(index)} style={styles.deleteTabIcon}>
                <Text style={styles.deleteTabIconText}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
        );
      })}
      {!mostrarInputZona && (
        <TouchableOpacity style={styles.addZonaTab} onPress={onOpenAddZona}>
          <Text style={styles.addZonaTabText}>+ Crear Zona</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

function ZonaInputBox({ nombreNuevaZona, onChangeNombre, onCancel, onSave }: any) {
  return (
    <View style={styles.customInputBoxInside}>
      <Text style={styles.inputZonaTitle}>Nueva Zona</Text>
      <TextInput
        style={styles.textInput}
        placeholder="Ej. Zona Norte"
        placeholderTextColor="#7f8c8d"
        value={nombreNuevaZona}
        onChangeText={onChangeNombre}
        autoFocus
      />
      <View style={styles.customActions}>
        <TouchableOpacity style={styles.cancelCustomButton} onPress={onCancel}>
          <Text style={styles.cancelCustomText}>Cancelar</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.saveCustomButton} onPress={onSave}>
          <Text style={styles.saveCustomText}>Añadir Zona</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#151020' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#151020' },
  scrollContainer: { flex: 1 },
  scrollContent: { padding: 18, paddingTop: 4, paddingBottom: 150 }, // <--- Padding extendido para visibilidad con teclado
  
  headerContainer: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 10,
    backgroundColor: '#151020',
  },
  screenTitle: { fontSize: 26, fontWeight: 'bold', color: '#f8f9fa', marginBottom: 6 },
  screenSubtitle: { fontSize: 13, color: '#9fa8da', lineHeight: 18 },

  cardSection: {
    backgroundColor: '#1e162c',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#32254a',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  cardSectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#bb86fc',
    marginBottom: 4,
  },
  cardSectionDesc: {
    fontSize: 12,
    color: '#9fa8da',
    marginBottom: 14,
  },
  zoneHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#c5cae9',
    marginBottom: 6,
    marginTop: 10,
  },
  textInputPerfil: { 
    backgroundColor: '#151020', 
    borderWidth: 1, 
    borderColor: '#3b2b59', 
    borderRadius: 10, 
    paddingHorizontal: 14, 
    paddingVertical: 12, 
    color: '#f8f9fa', 
    fontSize: 15, 
  },
  
  cicloContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    backgroundColor: '#151020', 
    paddingHorizontal: 12, 
    paddingVertical: 10, 
    borderRadius: 10, 
    borderWidth: 1, 
    borderColor: '#3b2b59' 
  },
  cicloInputBox: { 
    flex: 1,
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  cicloDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#3b2b59',
    marginHorizontal: 8,
  },
  cicloSubLabel: { 
    color: '#9fa8da', 
    fontSize: 12, 
    fontWeight: '500' 
  },
  cicloTextInput: { 
    backgroundColor: '#241b35', 
    borderWidth: 1, 
    borderColor: '#bb86fc', 
    borderRadius: 8, 
    width: 44, 
    height: 36, 
    color: '#f8f9fa', 
    textAlign: 'center', 
    fontSize: 14, 
    fontWeight: 'bold',
    padding: 0 
  },

  zonasTabs: { flexDirection: 'row', marginVertical: 6 },
  zonaTabContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#151020', borderRadius: 20, marginRight: 8, borderWidth: 1, borderColor: '#3b2b59', overflow: 'hidden' },
  zonaTabContainerActive: { backgroundColor: '#bb86fc', borderColor: '#bb86fc' },
  zonaTabButton: { paddingVertical: 10, paddingLeft: 14, paddingRight: 8 },
  zonaTabText: { color: '#9fa8da', fontWeight: '600', fontSize: 13 },
  zonaTabTextActive: { color: '#151020', fontWeight: 'bold', fontSize: 13 },
  deleteTabIcon: { paddingHorizontal: 8, paddingVertical: 10, justifyContent: 'center', alignItems: 'center' },
  deleteTabIconText: { color: '#ff5252', fontWeight: 'bold', fontSize: 14 },
  addZonaTab: { justifyContent: 'center', alignItems: 'center', paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: '#bb86fc', borderStyle: 'dashed', backgroundColor: '#151020' },
  addZonaTabText: { color: '#bb86fc', fontWeight: '600', fontSize: 13 },

  conceptsListContainer: {
    marginTop: 4,
  },
  conceptCard: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    backgroundColor: '#151020', 
    borderRadius: 12, 
    padding: 12, 
    marginBottom: 10, 
    borderWidth: 1, 
    borderColor: '#3b2b59' 
  },
  conceptCardActive: { borderColor: '#bb86fc', backgroundColor: '#241b35' },
  conceptMainInfo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flex: 1 },
  conceptTextContainer: { flex: 1, marginRight: 10 },
  conceptLabel: { color: '#f8f9fa', fontSize: 15, fontWeight: '500' },
  conceptSublabel: { color: '#9fa8da', fontSize: 11, marginTop: 2 },
  unselectedCheckbox: { width: 20, height: 20, borderWidth: 2, borderColor: '#bb86fc', borderRadius: 6, marginRight: 4 },
  rightValuesContainer: { alignItems: 'flex-end' },
  valueInputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1e162c', borderRadius: 8, borderWidth: 1, borderColor: '#bb86fc', paddingHorizontal: 8, width: 90 },
  currencySymbol: { color: '#bb86fc', fontWeight: 'bold', marginRight: 4, fontSize: 13 },
  valueInput: { color: '#f8f9fa', paddingVertical: 6, flex: 1, textAlign: 'center', fontSize: 14, fontWeight: 'bold' },
  checkboxContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  miniCheckbox: { width: 14, height: 14, borderWidth: 1, borderColor: '#bb86fc', borderRadius: 4, justifyContent: 'center', alignItems: 'center', marginRight: 4, backgroundColor: '#151020' },
  miniCheckboxChecked: { backgroundColor: '#bb86fc' },
  checkmark: { color: '#151020', fontSize: 9, fontWeight: 'bold' },
  checkboxLabel: { color: '#9fa8da', fontSize: 10 },
  activeIndicatorContainer: { paddingHorizontal: 8, paddingVertical: 4 },
  activeIndicatorText: { color: '#bb86fc', fontWeight: 'bold', fontSize: 13 },

  customInputBoxInside: { backgroundColor: '#151020', borderRadius: 12, padding: 14, marginTop: 10, borderWidth: 1, borderColor: '#bb86fc' },
  customInputBox: { backgroundColor: '#1e162c', borderRadius: 12, padding: 16, marginVertical: 10, borderWidth: 1, borderColor: '#bb86fc' },
  inputZonaTitle: { color: '#bb86fc', fontSize: 15, fontWeight: 'bold', marginBottom: 8 },
  textInput: { backgroundColor: '#151020', borderWidth: 1, borderColor: '#3b2b59', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, color: '#f8f9fa', fontSize: 14 },
  customActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10, gap: 10 },
  cancelCustomButton: { padding: 8, alignSelf: 'center' },
  cancelCustomText: { color: '#9fa8da', fontSize: 13 },
  saveCustomButton: { backgroundColor: '#bb86fc', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 6 },
  saveCustomText: { color: '#151020', fontWeight: 'bold', fontSize: 13 },

  addCustomConceptBtn: { borderWidth: 1, borderColor: '#bb86fc', borderStyle: 'dashed', borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 8, backgroundColor: '#1e162c' },
  addCustomConceptText: { color: '#bb86fc', fontWeight: '600', fontSize: 14 },

  footerContainer: { marginTop: 10, marginBottom: 20 },
  primaryButtonFull: { backgroundColor: '#bb86fc', borderRadius: 14, paddingVertical: 16, alignItems: 'center', width: '100%', shadowColor: '#bb86fc', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 5, elevation: 5 },
  primaryButtonText: { color: '#151020', fontWeight: 'bold', fontSize: 16 },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  modalContent: {
    backgroundColor: '#241b35',
    borderRadius: 20,
    padding: 20,
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#3b2b59',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 6
  },
  modalIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#3b2b59',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#bb86fc'
  },
  modalIconText: { fontSize: 18 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#f8f9fa', marginBottom: 8, textAlign: 'center' },
  modalMessage: { fontSize: 14, color: '#9fa8da', textAlign: 'center', marginBottom: 20, lineHeight: 20 },
  modalButtonPrimary: { backgroundColor: '#bb86fc', borderRadius: 12, paddingVertical: 14, width: '100%', alignItems: 'center' },
  modalButtonPrimaryText: { color: '#151020', fontWeight: 'bold', fontSize: 15 },
  modalButtonsRow: { flexDirection: 'row', gap: 10, width: '100%' },
  modalButtonOption: { flex: 1, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  cancelButtonOption: { backgroundColor: '#151020', borderWidth: 1, borderColor: '#3b2b59' },
  cancelButtonText: { color: '#9fa8da', fontWeight: 'bold', fontSize: 15 },
  deleteButtonOption: { backgroundColor: '#ff5252' },
  deleteButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 15 }
});