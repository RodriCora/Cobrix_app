/*
 * ============================================================
 * 1. IMPORTS
 * ============================================================
 */
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePathname, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Dimensions,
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

/*
 * ============================================================
 * 2. TIPOS Y CONSTANTES
 * ============================================================
 */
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
  { id: 'paquete', label: '\u{1F4E6} Paquete', tipo: 'suma', desc: 'Tarifa' },
  { id: 'hora', label: '\u{23F1} Hora', tipo: 'suma', desc: 'Tarifa' },
  { id: 'kilometro', label: '\u{1F4CD} Kil\u00F3metro', tipo: 'suma', desc: 'Tarifa' },
  { id: 'combustible', label: '\u{26FD} Combustible', tipo: 'resta', desc: 'Valor negativo' },
  { id: 'peaje', label: '\u{1F6E3} Peaje', tipo: 'resta', desc: 'Valor negativo' },
  { id: 'gastos_extra', label: '\u{1F4B8} Gastos extra', tipo: 'resta', desc: 'Valor negativo' },
  { id: 'descuento_porcentaje', label: '\u{1F4C9} Descuento (%)', tipo: 'porcentaje', desc: 'Sobre el total' },
];

const COLORES_CONCEPTO: { [key: string]: { bg: string; borde: string } } = {
  paquete: { bg: 'rgba(132,230,63,0.07)', borde: 'rgba(132,230,63,0.30)' },
  hora: { bg: 'rgba(160,110,255,0.07)', borde: 'rgba(160,110,255,0.30)' },
  kilometro: { bg: 'rgba(255,150,50,0.07)', borde: 'rgba(255,150,50,0.30)' },
  combustible: { bg: 'rgba(255,80,80,0.07)', borde: 'rgba(255,80,80,0.30)' },
  peaje: { bg: 'rgba(255,140,0,0.07)', borde: 'rgba(255,140,0,0.30)' },
  gastos_extra: { bg: 'rgba(255,80,160,0.07)', borde: 'rgba(255,80,160,0.30)' },
  descuento_porcentaje: { bg: 'rgba(200,110,255,0.07)', borde: 'rgba(200,110,255,0.30)' },
};

const ICONOS_CONCEPTO: { [key: string]: string } = { paquete: 'package-variant-closed', hora: 'clock', kilometro: 'map-marker-distance', combustible: 'gas-station', peaje: 'road-variant', gastos_extra: 'cash-minus', descuento_porcentaje: 'percent' };

/*
 * ============================================================
 * 3. COMPONENTE
 * ============================================================
 */
export default function PerfilScreen() {
  /*
   * ============================================================
   * 4. ESTADO
   * ============================================================
   */
  const router = useRouter();
  const pathname = usePathname();
  const destino = pathname === '/nuevo-perfil' ? '/' : '/configuracion';
  /* --- Datos generales --- */

  const [cargando, setCargando] = useState(true);
  const [nombrePerfil, setNombrePerfil] = useState('');
  const [diaInicio, setDiaInicio] = useState('1');
  const [diaFin, setDiaFin] = useState('31');
  /* --- Zonas --- */
  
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
  const [alturaTeclado, setAlturaTeclado] = useState(0);
  const [focoConcepto, setFocoConcepto] = useState<string | null>(null);
  const [nombreNuevaZona, setNombreNuevaZona] = useState('');
  /* --- Conceptos --- */
  
  const [listaConceptos, setListaConceptos] = useState<Concepto[]>(CONCEPTOS_INICIALES);
  const [mostrarInputPersonalizado, setMostrarInputPersonalizado] = useState(false);
  const [nuevoConceptoTexto, setNuevoConceptoTexto] = useState('');
  /* --- Modal aviso --- */

  const [modalAvisoVisible, setModalAvisoVisible] = useState(false);
  const [tituloAviso, setTituloAviso] = useState('');
  const [mensajeAviso, setMensajeAviso] = useState('');
  const [callbackAviso, setCallbackAviso] = useState<(() => void) | null>(null);
  /* --- Modal confirmacion --- */

  const [modalConfirmacionVisible, setModalConfirmacionVisible] = useState(false);
  const [tituloConfirmacion, setTituloConfirmacion] = useState('');
  const [mensajeConfirmacion, setMensajeConfirmacion] = useState('');
  const [accionConfirmacion, setAccionConfirmacion] = useState<(() => void) | null>(null);
  /*
   * ============================================================
   * 5. CARGA DEL PERFIL
   * ============================================================
   */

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
          setListaConceptos(CONCEPTOS_INICIALES);
        }
      }
    } catch (error) {
      console.error('Error al cargar perfil:', error);
    } finally {
      setCargando(false);
    }
  };
  /*
   * ============================================================
   * 6. MODALES
   * ============================================================
   */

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
  /*
   * ============================================================
   * 7. CONCEPTOS
   * ============================================================
   */

  const toggleConcepto = (id: string) => {
    const activando = !zonas[zonaActivaIndex]?.conceptosActivos?.[id];
    const sinValor = id === 'combustible' || id === 'peaje' || id === 'gastos_extra';
    setFocoConcepto(activando && !sinValor ? id : null);
    if (!activando || sinValor) Keyboard.dismiss();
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
  /*
   * ============================================================
   * 8. ZONAS
   * ============================================================
   */

  const agregarZonaPropia = () => {
    if (!nombreNuevaZona.trim()) {
      mostrarAlerta('Atenci\u00F3n', 'ingres\u00E1 un nombre para la nueva zona.');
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
      mostrarAlerta('Atenci\u00F3n', 'Debe existir al menos una zona.');
      return;
    }

    mostrarConfirmacion(
      'Eliminar Zona',
      `¿Estác seguro de eliminar la zona "${zonas[indexAEliminar].nombre}"?`,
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
  /*
   * ============================================================
   * 9. CONCEPTO PERSONALIZADO
   * ============================================================
   */

  const agregarConceptoPersonalizado = () => {
    if (!nuevoConceptoTexto.trim()) return;
    const idPersonalizado = 'custom_' + Date.now();
    const nuevoItem: Concepto = { 
      id: idPersonalizado, 
      label: `\u{2728} ${nuevoConceptoTexto.trim()}`, 
      tipo: 'suma', 
      desc: 'Tarifa' 
    };

    const idxComb = listaConceptos.findIndex(c => c.id === 'combustible'); const nuevaListaConceptos = idxComb >= 0 ? [...listaConceptos.slice(0, idxComb), nuevoItem, ...listaConceptos.slice(idxComb)] : [...listaConceptos, nuevoItem];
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
  /*
   * ============================================================
   * 10. GUARDAR PERFIL
   * ============================================================
   */

  const guardarPerfil = async () => {
    if (!nombrePerfil.trim()) {
      mostrarAlerta('Falta el nombre', 'Por favor, ingres\u00E1 un nombre para tu negocio o perfil.');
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
      mostrarAlerta('\u{00C9}xito', 'Perfil guardado correctamente.');
      setTimeout(() => { setModalAvisoVisible(false); router.replace(destino as any); }, 2000);
    } catch (error) {
      mostrarAlerta('Error', 'No se pudo guardar el perfil.');
    }
  };
  /*
   * ============================================================
   * 11. SCROLL Y TECLADO
   * ============================================================
   */

  const scrollRef = useRef<ScrollView>(null);
  const offsetRef = useRef(0);
  const refsConceptos = useRef<any>({});
  const refsTarjetas = useRef<any>({});
  const zonaBoxRef = useRef<any>(null);
  const conceptoBoxRef = useRef<any>(null);
  const [scrollLibre, setScrollLibre] = useState(false);
  const asegurarNodoVisible = (nodo: any, esperarTeclado = true) => { const corregir = (animado: boolean) => { (scrollRef.current as any)?.measureInWindow?.((_sx: number, sy: number, _sw: number, sh: number) => { nodo?.measureInWindow?.((_x: number, y: number, _w: number, h: number) => { const km = (Keyboard as any).metrics?.(); const limite = Math.min(km ? km.screenY : sy + sh, sy + sh) - 32; if (y + h > limite) { const destino = offsetRef.current + (y + h - limite); setScrollLibre(true); setTimeout(() => { scrollRef.current?.scrollTo({ y: destino, animated: animado }); setTimeout(() => setScrollLibre(false), 900); }, 60); } }); }); }; const km0 = (Keyboard as any).metrics?.(); if (!esperarTeclado || km0) { setTimeout(() => corregir(true), 80); } else { const sub = Keyboard.addListener('keyboardDidShow', () => { sub.remove(); corregir(true); }); } };
  const asegurarVisible = (id: string) => { const nodo = refsTarjetas.current[id]; const corregir = (animado: boolean) => { (scrollRef.current as any)?.measureInWindow?.((_sx: number, sy: number, _sw: number, sh: number) => { nodo?.measureInWindow?.((_x: number, y: number, _w: number, h: number) => { const km = (Keyboard as any).metrics?.(); const limite = Math.min(km ? km.screenY : sy + sh, sy + sh) - 32; if (y + h > limite) { const destino = offsetRef.current + (y + h - limite); setScrollLibre(true); setTimeout(() => { scrollRef.current?.scrollTo({ y: destino, animated: animado }); setTimeout(() => setScrollLibre(false), 900); }, 60); } }); }); }; const km0 = (Keyboard as any).metrics?.(); if (km0) { setTimeout(() => corregir(true), 80); } else { const sub = Keyboard.addListener('keyboardDidShow', () => { sub.remove(); corregir(true); }); } };

  useEffect(() => { const s = Keyboard.addListener('keyboardDidShow', e => setAlturaTeclado(e.endCoordinates.height)); const h = Keyboard.addListener('keyboardDidHide', () => setAlturaTeclado(0)); return () => { s.remove(); h.remove(); }; }, []);
  /*
   * ============================================================
   * 12. PANTALLA DE CARGA
   * ============================================================
   */

  if (cargando) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#12c07a" />
      </View>
    );
  }

  /*
   * ============================================================
   * 13. PANTALLA
   * ============================================================
   */
  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right', 'bottom']}>
      {/* ============================================================ */}
      {/* 14. ENCABEZADO */}
      {/* ============================================================ */}
      
      <View style={styles.headerContainer}><TouchableOpacity onPress={() => router.replace(destino as any)} activeOpacity={0.8} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: 6, marginBottom: 4 }}><MaterialCommunityIcons name='arrow-left' size={22} color='#12c07a' /><Text style={{ color: '#12c07a', fontSize: 15, fontWeight: '700' }}>Volver</Text></TouchableOpacity>
        <Text style={styles.screenTitle}>Configurar Perfil</Text>
        <Text style={styles.screenSubtitle}>Configura las tarifas, ciclos y zonas de cobro de tu negocio.</Text>
      </View>

      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={undefined}
      >
        <ScrollView ref={scrollRef} scrollEnabled={!alturaTeclado || scrollLibre} overScrollMode="never"
          style={styles.scrollContainer} 
        contentContainerStyle={[styles.scrollContent, { paddingBottom: alturaTeclado ? alturaTeclado + 140 : 30 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled" onScroll={e => { offsetRef.current = e.nativeEvent.contentOffset.y; }} scrollEventThrottle={16}
        >
          
          {/* ============================================================ */}
          {/* 15. DATOS GENERALES Y CICLO */}
          {/* ============================================================ */}
          <View style={styles.cardSection}>
            <Text style={styles.cardSectionTitle}>Información General</Text>
            
            <Text style={styles.inputLabel}>Nombre del Perfil / Negocio</Text>
            <TextInput
              style={styles.textInputPerfil}
              placeholder="Ej. Delivery Express"
              placeholderTextColor="#64748c"
              value={nombrePerfil}
              onChangeText={setNombrePerfil}
            />

            <Text style={styles.inputLabel}>Ciclo de Cobro (Días)</Text>
            <View style={styles.cicloContainer}>
              <View style={styles.cicloInputBox}>
                <Text style={styles.cicloSubLabel}>Desde</Text>
                <TextInput
                  style={styles.cicloTextInput}
                  placeholder="1"
                  placeholderTextColor="#64748c"
                  keyboardType="numeric"
                  maxLength={2}
                  value={diaInicio}
                  onChangeText={setDiaInicio}
                />
              </View>
              <View style={styles.cicloDivider} />
              <View style={styles.cicloInputBox}>
                <Text style={styles.cicloSubLabel}>Hasta</Text>
                <TextInput
                  style={styles.cicloTextInput}
                  placeholder="31"
                  placeholderTextColor="#64748c"
                  keyboardType="numeric"
                  maxLength={2}
                  value={diaFin}
                  onChangeText={setDiaFin}
                />
              </View>
            </View>
          </View>

          {/* ============================================================ */}
          {/* 16. ZONAS */}
          {/* ============================================================ */}
          <View style={styles.cardSection}>
            <Text style={styles.cardSectionTitle}>Zonas de Trabajo</Text>
            <Text style={styles.cardSectionDesc}>Gestiona las zonas independientes para tu operación.</Text>

            <ZonaTabs 
              zonas={zonas}
              zonaActivaIndex={zonaActivaIndex}
              onSelectZona={setZonaActivaIndex}
              onDeleteZona={eliminarZonaIndex}
              onOpenAddZona={() => { setMostrarInputZona(true); setTimeout(() => asegurarNodoVisible(zonaBoxRef.current, false), 120); }}
              mostrarInputZona={mostrarInputZona}
            />

            {mostrarInputZona && (
              <View ref={zonaBoxRef}><ZonaInputBox 
                nombreNuevaZona={nombreNuevaZona}
                onChangeNombre={setNombreNuevaZona}
                onFocus={() => asegurarNodoVisible(zonaBoxRef.current)} onCancel={() => { setMostrarInputZona(false); setNombreNuevaZona(''); }}
                onSave={agregarZonaPropia}
              /></View>
            )}
          </View>

          {/* ============================================================ */}
          {/* 17. CONCEPTOS Y TARIFAS */}
          {/* ============================================================ */}
          {!mostrarInputZona && (
            <View style={styles.cardSection}>
              <View style={styles.zoneHeaderRow}>
                <Text style={styles.cardSectionTitle}>{'Conceptos para: '} {zonas[zonaActivaIndex]?.nombre}</Text>
              </View>
              <Text style={styles.cardSectionDesc}>Selecciona los conceptos activos y define sus valores específicos.</Text>
              
              <View style={styles.conceptsListContainer}>
                {listaConceptos.map((concepto) => {
                  const estaSeleccionado = !!zonas[zonaActivaIndex]?.conceptosActivos?.[concepto.id];
                  const esPorcentaje = concepto.tipo === 'porcentaje';
                  const esResta = concepto.tipo === 'resta';
                  const esConceptoSinValorFijo = concepto.id === 'combustible' || concepto.id === 'peaje' || concepto.id === 'gastos_extra';
                  const colorIcono = COLORES_CONCEPTO[concepto.id] || { bg: 'rgba(132,230,63,0.07)', borde: 'rgba(132,230,63,0.30)' };
                  const incluirCombustible = !!zonas[zonaActivaIndex]?.valores?.[`${concepto.id}_incluirCombustible`];

                  return (
                    <View key={concepto.id} ref={(r: any) => { refsTarjetas.current[concepto.id] = r; }} style={[styles.conceptCard, { borderColor: colorIcono.borde }]}>
                      <TouchableOpacity 
                        style={styles.conceptMainInfo} 
                        onPress={() => toggleConcepto(concepto.id)}
                        activeOpacity={0.8}
                      >
                        <View style={styles.conceptTextContainer}>
                          <View style={[styles.conceptGlow, { backgroundColor: colorIcono.borde }]} /><View style={styles.conceptRow}><View style={[styles.iconBox, { backgroundColor: colorIcono.bg.replace('0.07', '0.20'), borderColor: colorIcono.borde.replace('0.30', '0.50') }]}><MaterialCommunityIcons name={(ICONOS_CONCEPTO[concepto.id] || 'star') as any} size={20} color={colorIcono.borde.replace('0.30', '0.95')} style={{ textShadowColor: colorIcono.borde.replace('0.30', '0.8'), textShadowRadius: 14 } as any} /></View><Text style={styles.conceptLabel} numberOfLines={1}>{concepto.label.split(' ').slice(1).join(' ').replace('Descuento porcentual', 'Porcentual')}</Text></View>
                          <Text style={styles.conceptSublabel} numberOfLines={1}>{concepto.desc}</Text>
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
                              placeholderTextColor="#64748c"
                              keyboardType="numeric"
                              value={String(zonas[zonaActivaIndex]?.valores?.[concepto.id] || '')}
                              onChangeText={(val) => handleValorChange(concepto.id, val)} autoFocus={focoConcepto === concepto.id} onFocus={() => asegurarVisible(concepto.id)} ref={(r: any) => { refsConceptos.current[concepto.id] = r; }}
                            />
                          </View>

                          {esPorcentaje && (
                            <TouchableOpacity 
                              style={styles.checkboxContainer}
                              onPress={() => handleValorChange(`${concepto.id}_incluirCombustible`, !incluirCombustible)}
                            >
                              <View style={[styles.miniCheckbox, incluirCombustible && styles.miniCheckboxChecked]}>
                                {incluirCombustible && <Text style={styles.checkmark}>{'\u2713'}</Text>}
                              </View>
                              <Text style={styles.checkboxLabel}>Incluir gastos</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      )}

                      {estaSeleccionado && esConceptoSinValorFijo && (
                        <View style={styles.activeIndicatorContainer}>
                          <Text style={styles.activeIndicatorText}>{'\u2713 Activo'}</Text>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>

              {!mostrarInputPersonalizado ? (
                <TouchableOpacity style={styles.addCustomConceptBtn} onPress={() => { setMostrarInputPersonalizado(true); setTimeout(() => asegurarNodoVisible(conceptoBoxRef.current, false), 120); }}>
                  <Text style={styles.addCustomConceptText}>+ Agregar concepto personalizado</Text>
                </TouchableOpacity>
              ) : (
                <View ref={conceptoBoxRef} style={styles.customInputBox}>
                  <Text style={styles.inputZonaTitle}>Nuevo Concepto</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="Nombre del concepto"
                    placeholderTextColor="#64748c"
                    value={nuevoConceptoTexto}
                    onChangeText={setNuevoConceptoTexto}
                    onFocus={() => asegurarNodoVisible(conceptoBoxRef.current)}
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

          {/* ============================================================ */}
          {/* 18. BOTON GUARDAR */}
          {/* ============================================================ */}
          {!mostrarInputZona && !mostrarInputPersonalizado && (<View style={styles.footerContainer}>
            <TouchableOpacity onPress={guardarPerfil} activeOpacity={0.85}><LinearGradient colors={['#12c07a', '#12c07a']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.primaryButtonFull}>
              <MaterialCommunityIcons name='check' size={22} color='#06210f' /><Text style={styles.primaryButtonText}>Guardar Perfil</Text></LinearGradient>
            </TouchableOpacity>
          </View>)}

        </ScrollView>
      </KeyboardAvoidingView>

      {/* ============================================================ */}
      {/* 19. MODAL AVISO */}
      {/* ============================================================ */}
      {modalAvisoVisible && (<View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999, elevation: 999, backgroundColor: '#000000' }}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}><Image source={require('../../assets/humo-transparente.png')} style={{ position: 'absolute', bottom: -330, left: -170, width: 260, height: 460, opacity: 0.75, transform: [{ rotate: '20deg' }] }} resizeMode='contain' {...({ pointerEvents: 'none' } as any)} /><Image source={require('../../assets/humo-transparente.png')} style={{ position: 'absolute', top: -310, right: -150, width: 260, height: 460, opacity: 0.8, transform: [{ rotate: '-12deg' }] }} resizeMode='contain' {...({ pointerEvents: 'none' } as any)} />
            <View style={styles.modalIconContainer}>
              <Image source={require('../../assets/logo-transparente.png')} style={{ width: 120, height: 68 }} resizeMode='contain' />
            </View>
            <Text style={styles.modalTitle}>{tituloAviso}</Text>
            <Text style={styles.modalMessage}>{mensajeAviso}</Text>

            <TouchableOpacity 
              style={[styles.modalButtonPrimary, tituloAviso.includes('xito') && { display: 'none' }]} 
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
      </View>)}

      {/* ============================================================ */}
      {/* 20. MODAL CONFIRMACION */}
      {/* ============================================================ */}
      {modalConfirmacionVisible && (<View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999, elevation: 999, backgroundColor: '#000000' }}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}><Image source={require('../../assets/humo-transparente.png')} style={{ position: 'absolute', bottom: -330, left: -170, width: 260, height: 460, opacity: 0.75, transform: [{ rotate: '20deg' }] }} resizeMode='contain' {...({ pointerEvents: 'none' } as any)} /><Image source={require('../../assets/humo-transparente.png')} style={{ position: 'absolute', top: -310, right: -150, width: 260, height: 460, opacity: 0.8, transform: [{ rotate: '-12deg' }] }} resizeMode='contain' {...({ pointerEvents: 'none' } as any)} />
            <View style={styles.modalIconContainer}>
              <Image source={require('../../assets/logo-transparente.png')} style={{ width: 120, height: 68 }} resizeMode='contain' />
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
      </View>)}
    </SafeAreaView>
  );
}

/*
 * ============================================================
 * 21. COMPONENTES
 * ============================================================
 */
/* --- ZonaTabs --- */
function ZonaTabs({ zonas, zonaActivaIndex, onSelectZona, onDeleteZona, onOpenAddZona, mostrarInputZona }: any) {
  return (
    <View style={[styles.zonasTabs, { flexWrap: 'wrap', gap: 8 }]}>
      {zonas.map((zona: Zona, index: number) => {
        const isActive = zonaActivaIndex === index;
        return (
          <LinearGradient key={index} colors={isActive ? ['#12c07a', '#12c07a'] : ['rgba(13,27,46,0.9)', 'rgba(13,27,46,0.9)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.zonaTabContainer, isActive && styles.zonaTabContainerActive]}>
            <TouchableOpacity style={styles.zonaTabButton} onPress={() => onSelectZona(index)}>
              <MaterialCommunityIcons name='map-marker' size={16} color={isActive ? '#06210f' : '#12c07a'} /><Text style={isActive ? styles.zonaTabTextActive : styles.zonaTabText}>{zona.nombre}</Text>
            </TouchableOpacity>
            {zonas.length > 1 && (
              <TouchableOpacity onPress={() => onDeleteZona(index)} style={styles.deleteTabIcon}>
                <Text style={styles.deleteTabIconText}>{'\u2715'}</Text>
              </TouchableOpacity>
            )}
          </LinearGradient>
        );
      })}
      {!mostrarInputZona && (
        <TouchableOpacity style={styles.addZonaTab} onPress={onOpenAddZona}>
          <Text style={styles.addZonaTabText}>+ Crear Zona</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

/* --- ZonaInputBox --- */
function ZonaInputBox({ nombreNuevaZona, onChangeNombre, onCancel, onSave, onFocus }: any) {
  return (
    <View style={styles.customInputBoxInside}>
      <Text style={styles.inputZonaTitle}>Nueva Zona</Text>
      <TextInput
        style={styles.textInput}
        placeholder="Ej. Zona Norte"
        placeholderTextColor="#64748c"
        value={nombreNuevaZona}
        onChangeText={onChangeNombre} onFocus={onFocus}
      />
      <View style={styles.customActions}>
        <TouchableOpacity style={styles.cancelCustomButton} onPress={onCancel}>
          <Text style={styles.cancelCustomText}>Cancelar</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onSave}><LinearGradient colors={['#12c07a', '#12c07a']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.saveCustomButton}>
          <Text style={styles.saveCustomText}>{'A\u00F1adir Zona'}</Text></LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

/*
 * ============================================================
 * 22. ESTILOS
 * ============================================================
 */
const styles = StyleSheet.create({
  /* --- General --- */
  container: { flex: 1 },
  smokeImage: { position: 'absolute', width: '100%', height: '100%', opacity: 0.9 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContainer: { flex: 1 },
  scrollContent: { padding: 18, paddingTop: 4, paddingBottom: 30, width: '100%', maxWidth: 760, alignSelf: 'center' }, // <--- Padding extendido para visibilidad con teclado
  /* --- Encabezado --- */
  
  headerContainer: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 10,
    width: '100%', maxWidth: 760, alignSelf: 'center',
  },
  screenTitle: { fontSize: 27, fontWeight: '800', color: '#f8f9fa', marginBottom: 6 },
  screenSubtitle: { fontSize: 13, color: '#93a3b8', lineHeight: 18 },
  /* --- Tarjetas --- */

  cardSection: {
    backgroundColor: 'rgba(11, 22, 36, 0.35)',
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(90, 170, 130, 0.35)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  cardSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#f8f9fa',
    marginBottom: 4,
  },
  cardSectionDesc: {
    fontSize: 12,
    color: '#93a3b8',
    marginBottom: 14,
  },
  zoneHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  /* --- Datos generales --- */

  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#d7e1ee',
    marginBottom: 5,
    marginTop: 9,
  },
  textInputPerfil: { 
    backgroundColor: 'rgba(5, 11, 20, 0.35)', 
    borderWidth: 1, 
    borderColor: 'rgba(90, 140, 170, 0.35)', 
    borderRadius: 10, 
    paddingHorizontal: 12, 
    paddingVertical: 10, 
    color: '#f8f9fa', 
    fontSize: 15, 
  },
  
  cicloContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    backgroundColor: 'rgba(5, 11, 20, 0.35)', 
    paddingHorizontal: 12, 
    paddingVertical: 5, 
    borderRadius: 10, 
    borderWidth: 1, 
    borderColor: 'rgba(90, 140, 170, 0.35)' 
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
    backgroundColor: '#243a55',
    marginHorizontal: 8,
  },
  cicloSubLabel: { 
    color: '#93a3b8', 
    fontSize: 12, 
    fontWeight: '500' 
  },
  cicloTextInput: { 
    backgroundColor: 'rgba(14, 32, 56, 0.35)', 
    borderWidth: 1, 
    borderColor: '#12c07a', 
    borderRadius: 8, 
    width: 38, 
    height: 30, 
    color: '#f8f9fa', 
    textAlign: 'center', 
    fontSize: 14, 
    fontWeight: 'bold',
    padding: 0 
  },
  /* --- Zonas --- */

  zonasTabs: { flexDirection: 'row', marginVertical: 6 },
  zonaTabContainer: { flexDirection: 'row', alignItems: 'center', borderRadius: 20, borderWidth: 1, borderColor: 'rgba(90, 140, 170, 0.35)', overflow: 'hidden' },
  zonaTabContainerActive: { borderColor: '#34d399', shadowColor: '#10b981', shadowOpacity: 0.5, shadowRadius: 12, shadowOffset: { width: 0, height: 0 } },
  zonaTabButton: { paddingVertical: 7, paddingLeft: 11, paddingRight: 6, flexDirection: 'row', alignItems: 'center', gap: 6 },
  zonaTabText: { color: '#93a3b8', fontWeight: '600', fontSize: 13 },
  zonaTabTextActive: { color: '#050b14', fontWeight: 'bold', fontSize: 13 },
  deleteTabIcon: { paddingHorizontal: 8, paddingVertical: 10, justifyContent: 'center', alignItems: 'center' },
  deleteTabIconText: { color: '#34d399', fontWeight: 'bold', fontSize: 14 },
  addZonaTab: { justifyContent: 'center', alignItems: 'center', paddingHorizontal: 11, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: '#12c07a', borderStyle: 'dashed', backgroundColor: 'rgba(5, 11, 20, 0.35)' },
  addZonaTabText: { color: '#12c07a', fontWeight: '600', fontSize: 13 },
  /* --- Conceptos --- */

  conceptsListContainer: {
    marginTop: 4,
  },
  conceptCard: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    backgroundColor: 'rgba(6, 26, 18, 0.28)', 
    borderRadius: 16, 
    padding: 8, 
    marginBottom: 8, overflow: 'hidden', 
    borderWidth: 1, 
    borderColor: 'rgba(90, 140, 170, 0.35)' 
  },
  conceptCardActive: { borderColor: '#12c07a', backgroundColor: 'rgba(20, 48, 28, 0.38)' },
  conceptMainInfo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flex: 1, minWidth: 0, paddingRight: 6 },
  conceptTextContainer: { flex: 1, minWidth: 0, marginRight: 4 },
  conceptLabel: { color: '#f8f9fa', fontSize: 14, fontWeight: '600', flexShrink: 1 },
  conceptRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  conceptGlow: { position: 'absolute', left: -24, top: -18, width: 84, height: 84, borderRadius: 42, opacity: 0.35 },
  iconBox: { width: 36, height: 36, flexShrink: 0, borderRadius: 12, backgroundColor: 'rgba(132, 230, 63, 0.12)', borderWidth: 1, borderColor: 'rgba(18, 192, 122, 0.18)', justifyContent: 'center', alignItems: 'center' },
  iconEmoji: { fontSize: 20 },
  conceptSublabel: { color: '#93a3b8', fontSize: 11, marginTop: 2, marginLeft: 48 },
  unselectedCheckbox: { width: 20, height: 20, borderWidth: 2, borderColor: '#12c07a', borderRadius: 6, marginRight: 4 },
  rightValuesContainer: { alignItems: 'flex-end', width: 88, flexShrink: 0 },
  valueInputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(11, 22, 36, 0.35)', borderRadius: 8, borderWidth: 1, borderColor: 'rgba(140, 230, 63, 0.45)', paddingHorizontal: 5, width: '100%', minHeight: 32 },
  currencySymbol: { color: '#12c07a', fontWeight: 'bold', marginRight: 2, fontSize: 12 },
  valueInput: { color: '#f8f9fa', paddingVertical: 6, paddingHorizontal: 0, flex: 1, minWidth: 0, textAlign: 'center', fontSize: 13, fontWeight: 'bold' },
  checkboxContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  miniCheckbox: { width: 14, height: 14, borderWidth: 1, borderColor: '#12c07a', borderRadius: 4, justifyContent: 'center', alignItems: 'center', marginRight: 4, backgroundColor: 'rgba(5, 11, 20, 0.35)' },
  miniCheckboxChecked: { backgroundColor: '#12c07a' },
  checkmark: { color: '#050b14', fontSize: 9, fontWeight: 'bold' },
  checkboxLabel: { color: '#93a3b8', fontSize: 10 },
  activeIndicatorContainer: { paddingHorizontal: 8, paddingVertical: 4 },
  activeIndicatorText: { color: '#12c07a', fontWeight: 'bold', fontSize: 13 },
  /* --- Nueva zona / concepto --- */

  customInputBoxInside: { backgroundColor: 'rgba(5, 11, 20, 0.35)', borderRadius: 12, padding: 14, marginTop: 10, borderWidth: 1, borderColor: '#12c07a' },
  customInputBox: { backgroundColor: 'rgba(11, 22, 36, 0.35)', borderRadius: 12, padding: 16, marginVertical: 10, borderWidth: 1, borderColor: '#12c07a' },
  inputZonaTitle: { color: '#12c07a', fontSize: 15, fontWeight: 'bold', marginBottom: 8 },
  textInput: { backgroundColor: 'rgba(5, 11, 20, 0.35)', borderWidth: 1, borderColor: 'rgba(90, 140, 170, 0.35)', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, color: '#f8f9fa', fontSize: 14 },
  customActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10, gap: 10 },
  cancelCustomButton: { padding: 8, alignSelf: 'center' },
  cancelCustomText: { color: '#93a3b8', fontSize: 13 },
  saveCustomButton: { backgroundColor: '#12c07a', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 6 },
  saveCustomText: { color: '#050b14', fontWeight: 'bold', fontSize: 13 },
  /* --- Agregar concepto --- */

  addCustomConceptBtn: { borderWidth: 1, borderColor: '#12c07a', borderStyle: 'dashed', borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 8, backgroundColor: 'rgba(11, 22, 36, 0.35)' },
  addCustomConceptText: { color: '#12c07a', fontWeight: '600', fontSize: 14 },
  /* --- Boton guardar --- */

  footerContainer: { marginTop: 10, marginBottom: 8 },
  primaryButtonFull: { borderRadius: 14, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', shadowColor: '#10b981', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.55, shadowRadius: 18, elevation: 5 },
  primaryButtonText: { color: '#050b14', fontWeight: 'bold', fontSize: 16 },
  /* --- Modales --- */

  modalOverlay: {
    flex: 1, marginBottom: -40,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  modalContent: { overflow: 'hidden', backgroundColor: '#030805', borderRadius: 26, padding: 34, width: '92%', maxWidth: 420, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(18,192,122,0.3)' },
  modalIconContainer: { width: 120, height: 68, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  modalIconText: { fontSize: 18 },
  modalTitle: { fontSize: 23, fontWeight: 'bold', color: '#f8f9fa', marginBottom: 8, textAlign: 'center' },
  modalMessage: { fontSize: 16, color: '#93a3b8', textAlign: 'center', marginBottom: 20, lineHeight: 23 },
  modalButtonPrimary: { backgroundColor: '#12c07a', borderRadius: 12, paddingVertical: 14, width: '100%', alignItems: 'center' },
  modalButtonPrimaryText: { color: '#050b14', fontWeight: 'bold', fontSize: 15 },
  modalButtonsRow: { flexDirection: 'row', gap: 10, width: '100%' },
  modalButtonOption: { flex: 1, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  cancelButtonOption: { backgroundColor: 'rgba(13,27,46,0.7)', borderWidth: 1, borderColor: 'rgba(132,230,63,0.25)' },
  cancelButtonText: { color: '#93a3b8', fontWeight: 'bold', fontSize: 15 },
  deleteButtonOption: { backgroundColor: '#12c07a', shadowColor: '#10b981', shadowOpacity: 0.5, shadowRadius: 14, shadowOffset: { width: 0, height: 0 } },
  deleteButtonText: { color: '#06210f', fontWeight: 'bold', fontSize: 15 }
});

