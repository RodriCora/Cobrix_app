/*
 * ============================================================
 * 1. IMPORTS
 * ============================================================
 */
import AppHeader from '../components/AppHeader';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/*
 * ============================================================
 * 2. COMPONENTE
 * ============================================================
 */
let cacheInicio: any = null;

export default function HomeScreen() {
  /*
   * ============================================================
   * 3. ESTADO
   * ============================================================
   */
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [perfil, setPerfil] = useState<any>(cacheInicio?.perfil ?? null);
  const [rutasCache, setRutasCache] = useState<any[]>([]);
  const [jornadasFiltradas, setJornadasFiltradas] = useState<any[]>(cacheInicio?.jornadasFiltradas ?? []);
  const [totalRecaudado, setTotalRecaudado] = useState(cacheInicio?.totalRecaudado ?? 0);
  const [totalDescuentos, setTotalDescuentos] = useState(cacheInicio?.totalDescuentos ?? 0);
  const [totalCombustible, setTotalCombustible] = useState(cacheInicio?.totalCombustible ?? 0);
  const [totalPeaje, setTotalPeaje] = useState(cacheInicio?.totalPeaje ?? 0);
  const [totalGastosExtra, setTotalGastosExtra] = useState(cacheInicio?.totalGastosExtra ?? 0);
  const [cargando, setCargando] = useState(!cacheInicio);
  /* --- Modal de aviso --- */
  const [modalAvisoVisible, setModalAvisoVisible] = useState(false);
  const [tituloAviso, setTituloAviso] = useState('');
  const [mensajeAviso, setMensajeAviso] = useState('');
  /* --- Filtro de periodo: 'mes' por defecto --- */
  const [filtroTipo, setFiltroTipo] = useState<'hoy' | 'mes'>(cacheInicio?.filtroTipo ?? 'mes');
  const [mesOffset, setMesOffset] = useState(cacheInicio?.mesOffset ?? 0);

  /* --- Guardar en cache --- */
  useEffect(() => { if (perfil) cacheInicio = { perfil, totalRecaudado, totalDescuentos, totalCombustible, totalPeaje, totalGastosExtra, jornadasFiltradas, filtroTipo, mesOffset }; }, [perfil, totalRecaudado, totalDescuentos, totalCombustible, totalPeaje, totalGastosExtra, jornadasFiltradas, filtroTipo, mesOffset]);
  /*
   * ============================================================
   * 4. RANGO DEL PERIODO
   * ============================================================
   */

  const rangoPeriodo = (perfilActivo: any, offset: number) => {
    const inicio = parseInt(perfilActivo?.ciclo?.inicio) || 1;
    const fin = parseInt(perfilActivo?.ciclo?.fin) || 31;
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    let desde: Date, hasta: Date;
    const dur = fin >= inicio ? fin - inicio + 1 : 0;
    if (dur === 0 || dur >= 28) {
      let cand = new Date(hoy.getFullYear(), hoy.getMonth(), Math.min(inicio, 28));
      if (hoy < cand) cand = new Date(hoy.getFullYear(), hoy.getMonth() - 1, Math.min(inicio, 28));
      desde = new Date(cand.getFullYear(), cand.getMonth() + offset, Math.min(inicio, 28));
      const mesFin = desde.getMonth() + (fin < inicio ? 1 : 0);
      const ultimoDia = new Date(desde.getFullYear(), mesFin + 1, 0).getDate();
      hasta = new Date(desde.getFullYear(), mesFin, Math.min(fin, ultimoDia));
    } else if (dur === 7) {
      const lunes = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - ((hoy.getDay() + 6) % 7) + offset * 7);
      desde = lunes;
      hasta = new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + 6);
    } else if (dur >= 13 && dur <= 16) {
      const mitad = (hoy.getFullYear() * 12 + hoy.getMonth()) * 2 + (hoy.getDate() > 15 ? 1 : 0) + offset;
      const mesIdx = Math.floor(mitad / 2);
      const esSegunda = mitad % 2 === 1;
      desde = new Date(Math.floor(mesIdx / 12), mesIdx % 12, esSegunda ? 16 : 1);
      hasta = esSegunda ? new Date(desde.getFullYear(), desde.getMonth() + 1, 0) : new Date(desde.getFullYear(), desde.getMonth(), 15);
    } else {
      const ancla = new Date(hoy.getFullYear(), 0, inicio);
      const idx = Math.floor(Math.floor((hoy.getTime() - ancla.getTime()) / 86400000) / dur) + offset;
      desde = new Date(ancla.getFullYear(), ancla.getMonth(), ancla.getDate() + idx * dur);
      hasta = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate() + dur - 1);
    }
    const fmt = (d: Date) => d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }).replace('.', '');
    return { desde, hasta, label: fmt(desde) + ' - ' + fmt(hasta) + ' ' + hasta.getFullYear() };
  };
  /*
   * ============================================================
   * 5. CALCULAR TOTALES
   * ============================================================
   */
  const calcularTotales = (listaRutas: any[], perfilActivo: any, tipoFiltro: 'hoy' | 'mes', offset: number = mesOffset) => {
    if (!perfilActivo) return;

    const rutasDelPerfil = listaRutas.filter((ruta: any) => {
      const nombreRuta = ruta.perfilId || ruta.perfil;
      if (nombreRuta && nombreRuta !== perfilActivo.nombre) return false;
      if (!ruta.fecha) return true;

      const fechaRuta = new Date(ruta.fecha).toDateString();
      const hoy = new Date().toDateString();

      if (tipoFiltro === 'hoy') {
        return fechaRuta === hoy;
      }
      if (tipoFiltro === 'mes') {
        const dRuta = new Date(ruta.fecha); dRuta.setHours(0, 0, 0, 0);
        const { desde, hasta } = rangoPeriodo(perfilActivo, offset);
        return dRuta >= desde && dRuta <= hasta;
      }
      return true;
    });

    setJornadasFiltradas(
      [...rutasDelPerfil].sort(
        (a: any, b: any) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
      )
    );
    const sumaTotal = rutasDelPerfil.reduce((acc: number, ruta: any) => acc + (parseFloat(ruta.totalFinal ?? ruta.total) || 0), 0);
    const sumaDescuentos = rutasDelPerfil.reduce((acc: number, ruta: any) => acc + (parseFloat(ruta.descuentoMonto || ruta.descuento || ruta.montoDescuento) || 0), 0);

    setTotalRecaudado(sumaTotal);
    setTotalDescuentos(sumaDescuentos);
    setTotalCombustible(rutasDelPerfil.reduce((acc: number, ruta: any) => acc + (parseFloat(ruta.cantidades?.combustible ?? ruta.combustibleMonto ?? ruta.combustible) || 0), 0));
    setTotalPeaje(rutasDelPerfil.reduce((acc: number, ruta: any) => acc + (parseFloat(ruta.cantidades?.peaje) || 0), 0));
    setTotalGastosExtra(rutasDelPerfil.reduce((acc: number, ruta: any) => acc + (parseFloat(ruta.cantidades?.gastos_extra) || 0), 0));
  };
  /*
   * ============================================================
   * 6. CARGA DE DATOS
   * ============================================================
   */

  useFocusEffect(
    useCallback(() => {
      const cargarDatosIniciales = async () => {
        try {

          const dataPerfil = await AsyncStorage.getItem('@cobriflex_perfil_unico');
          let perfilActivo = null;

          if (dataPerfil) {
            perfilActivo = JSON.parse(dataPerfil);
            setPerfil(perfilActivo);
          } else {
            setPerfil(null);
            setTotalRecaudado(0);
            setTotalDescuentos(0); setTotalCombustible(0); setTotalPeaje(0); setTotalGastosExtra(0);
            setCargando(false);
            return;
          }

          const dataRutas = await AsyncStorage.getItem('@cobriflex_historial_jornadas');
          const listaRutas = dataRutas ? JSON.parse(dataRutas) : [];
          setRutasCache(listaRutas);

          calcularTotales(listaRutas, perfilActivo, filtroTipo, mesOffset);

        } catch (error) {
          console.log('Error al cargar datos del home', error);
        } finally {
          setCargando(false);
        }
      };

      cargarDatosIniciales();
    }, [filtroTipo, mesOffset])
  );
  /*
   * ============================================================
   * 7. CAMBIAR FILTRO Y PERIODO
   * ============================================================
   */

  const cambiarFiltro = (nuevoFiltro: 'hoy' | 'mes') => {
    setFiltroTipo(nuevoFiltro);
    calcularTotales(rutasCache, perfil, nuevoFiltro, mesOffset);
  };

  const cambiarMes = (delta: number) => {
    const nuevo = Math.min(0, mesOffset + delta);
    setMesOffset(nuevo);
    setFiltroTipo('mes');
    calcularTotales(rutasCache, perfil, 'mes', nuevo);
  };
  /* --- Etiquetas del periodo --- */
  const nombreMes = mesOffset === 0 ? 'Período actual' : mesOffset === -1 ? 'Período anterior' : 'Hace ' + (-mesOffset) + ' períodos';
  const rangoLabel = rangoPeriodo(perfil, mesOffset).label;
  /*
   * ============================================================
   * 8. PANTALLA DE CARGA
   * ============================================================
   */
  if (cargando) {
    return (
      <View style={[styles.safeArea, { paddingTop: insets.top }]}>
        <View style={styles.emptyContainer} />
      </View>
    );
  }
  /*
   * ============================================================
   * 9. PANTALLA SIN PERFIL
   * ============================================================
   */

  if (!perfil) {
    return (
      <View style={{ flex: 1 }}><View style={styles.emptyContainer}>
          <View style={styles.emptyIconContainer}>
            <Image source={require('../../assets/logo-transparente.png')} style={styles.emptyLogo} resizeMode="contain" />
          </View>
          <Text style={styles.emptyTitle}>{'\u00A1Bienvenido a Cobrix!'}</Text>
          <Text style={styles.emptySubtitle}>{'Para comenzar a registrar tus rutas, ganancias y m\u00E9tricas, primero necesit\u00E1s configurar tu perfil de trabajo.'}</Text>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.push('/nuevo-perfil')}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryButtonText}>+ Crear mi primer perfil</Text>
          </TouchableOpacity>
        </View></View>
    );
  }

  /*
   * ============================================================
   * 10. PANTALLA
   * ============================================================
   */
  return (
    <View style={[styles.safeArea, { paddingTop: insets.top }]}>
      {/* ============================================================ */}
      {/* 11. ENCABEZADO */}
      {/* ============================================================ */}
      
      <AppHeader />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View><Text style={styles.brandTitle}>Hola, {perfil.nombre}</Text><Text style={styles.subtitle}>Así va tu cobranza</Text></View>
        </View>

        {/* ============================================================ */}
        {/* 12. ACCIONES */}
        {/* ============================================================ */}
        <View style={styles.buttonColumn}>
          <TouchableOpacity style={styles.btnAction} onPress={() => router.push('/nueva-ruta')} activeOpacity={0.85}>
            <Ionicons name='add-circle' size={22} color='#030805' /><Text style={styles.btnText}>Nueva Jornada</Text>
          </TouchableOpacity>
        </View>

        {/* ============================================================ */}
        {/* 13. SELECTOR DE PERIODO */}
        {/* ============================================================ */}
        <View style={styles.selectorContainer}>
          <TouchableOpacity
            style={[styles.selectorBtn, filtroTipo === 'hoy' && styles.selectorBtnActive]}
            onPress={() => cambiarFiltro('hoy')}
          >
            <Text style={[styles.selectorText, filtroTipo === 'hoy' && styles.selectorTextActive]}>Hoy</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.selectorBtn, filtroTipo === 'mes' && styles.selectorBtnActive]}
            onPress={() => cambiarFiltro('mes')}
          >
            <Text style={[styles.selectorText, filtroTipo === 'mes' && styles.selectorTextActive]}>Período</Text>
          </TouchableOpacity>
        </View>
        {filtroTipo === 'mes' && (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 8 }}>
            <TouchableOpacity onPress={() => cambiarMes(-1)} style={{ width: 28, height: 28, borderRadius: 9, backgroundColor: 'rgba(18,192,122,0.12)', borderWidth: 1, borderColor: 'rgba(18,192,122,0.35)', justifyContent: 'center', alignItems: 'center' }}>
              <Ionicons name='chevron-back' size={16} color='#12c07a' />
            </TouchableOpacity>
            <Text style={{ color: '#f8f9fa', fontSize: 13, fontWeight: '700', textTransform: 'capitalize', minWidth: 120, textAlign: 'center' }}>{nombreMes}</Text>
            <TouchableOpacity onPress={() => cambiarMes(1)} disabled={mesOffset === 0} style={{ width: 28, height: 28, borderRadius: 9, backgroundColor: 'rgba(18,192,122,0.12)', borderWidth: 1, borderColor: 'rgba(18,192,122,0.35)', justifyContent: 'center', alignItems: 'center', opacity: mesOffset === 0 ? 0.3 : 1 }}>
              <Ionicons name='chevron-forward' size={16} color='#12c07a' />
            </TouchableOpacity>
          </View>
        )}
        {/* ============================================================ */}
        {/* 14. TOTAL RECAUDADO */}
        {/* ============================================================ */}

        <View style={styles.cardTotal}>
          <View style={styles.cardTotalTop}>
            <View style={styles.cardIcon}><Ionicons name='wallet-outline' size={20} color='#12c07a' /></View>
            <Text style={styles.labelTotal}>Total recaudado{filtroTipo === 'hoy' ? ' (hoy)' : ''}</Text>
            <View style={{ flexShrink: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minWidth: 128, backgroundColor: 'rgba(18,192,122,0.12)', borderWidth: 1, borderColor: 'rgba(18,192,122,0.35)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
              <Ionicons name='briefcase-outline' size={15} color='#12c07a' />
              <Text style={{ color: '#93a3b8', fontSize: 12 }}>Jornadas</Text>
              <Text style={{ color: '#f8f9fa', fontSize: 15, fontWeight: '800', minWidth: 22, textAlign: 'center' }}>{jornadasFiltradas.length}</Text>
            </View>
          </View>
          <Text style={styles.montoTotal}>$ {totalRecaudado.toLocaleString('es-AR')}</Text>
        </View>

        <View style={[styles.statCard, styles.statCardOrange, { marginBottom: 14 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={[styles.cardIcon, { backgroundColor: 'rgba(255,183,77,0.14)' }]}><Ionicons name='pricetag-outline' size={20} color='#ffb74d' /></View>
            <Text style={[styles.statLabel, { fontSize: 15, fontWeight: '700', color: '#f8f9fa' }]}>Restas</Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={{ color: '#9db8aa', fontSize: 13 }}>Descuentos</Text><Text style={{ color: '#ffb74d', fontSize: 16, fontWeight: '700' }}>$ {totalDescuentos.toLocaleString('es-AR')}</Text></View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={{ color: '#9db8aa', fontSize: 13 }}>Combustible</Text><Text style={{ color: '#ff6b6b', fontSize: 16, fontWeight: '700' }}>$ {totalCombustible.toLocaleString('es-AR')}</Text></View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={{ color: '#9db8aa', fontSize: 13 }}>Peaje</Text><Text style={{ color: '#ff8c00', fontSize: 16, fontWeight: '700' }}>$ {totalPeaje.toLocaleString('es-AR')}</Text></View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={{ color: '#9db8aa', fontSize: 13 }}>Gastos extra</Text><Text style={{ color: '#ff50a0', fontSize: 16, fontWeight: '700' }}>$ {totalGastosExtra.toLocaleString('es-AR')}</Text></View>
        </View>


        {/* ============================================================ */}
        {/* 15. RESUMEN */}
        {/* ============================================================ */}
        <View style={styles.resumenSection}>
          <Text style={styles.sectionTitle}>Resumen rápido</Text>
          {jornadasFiltradas.length === 0 ? (
            <Text style={styles.resumenText}>No hay jornadas en este período.</Text>
          ) : (
            jornadasFiltradas.map((j: any, i: number) => (
              <View key={i} style={styles.jornadaItem}>
                <View>
                  <Text style={styles.jornadaZona}>{j.zona || 'Sin zona'}</Text>
                  <Text style={styles.jornadaFecha}>
                    {new Date(j.fecha).toLocaleDateString('es-AR')}
                  </Text>
                </View>
                <Text style={styles.jornadaTotal}>
                  $ {(j.totalFinal ?? j.total ?? 0).toLocaleString('es-AR')}
                </Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* ============================================================ */}
      {/* 16. MODAL AVISO */}
      {/* ============================================================ */}
      {modalAvisoVisible && (<View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999, elevation: 999, backgroundColor: '#000000' }}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalIconContainer}>
              <Text style={styles.modalIconText}>âœ¨</Text>
            </View>
            <Text style={styles.modalTitle}>{tituloAviso}</Text>
            <Text style={styles.modalMessage}>{mensajeAviso}</Text>

            <TouchableOpacity
              style={styles.modalButtonPrimary}
              onPress={() => setModalAvisoVisible(false)}
              activeOpacity={0.85}
            >
              <Text style={styles.modalButtonPrimaryText}>Aceptar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>)}
    </View>
  );
}

/*
 * ============================================================
 * 17. ESTILOS
 * ============================================================
 */
const styles = StyleSheet.create({
  /* --- General --- */
  safeArea: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 0, paddingBottom: 120, width: '100%', maxWidth: 560, alignSelf: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  brandTitle: { fontSize: 23, fontWeight: '800', color: '#f8f9fa' },
  subtitle: { color: '#8fa89c', fontSize: 14, marginTop: 3 },
  logoCF: { width: 45, height: 45, borderRadius: 22.5, backgroundColor: '#14532d', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#12c07a' },
  logoText: { color: '#12c07a', fontWeight: 'bold' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 14, marginBottom: 18 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoMini: { width: 42, height: 42 },
  brandName: { fontSize: 22, fontWeight: '800', color: '#f8f9fa' },
  iconBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(10,31,22,0.72)', borderWidth: 1, borderColor: 'rgba(18,192,122,0.25)', justifyContent: 'center', alignItems: 'center' },
  /* --- Selector de periodo --- */
  selectorContainer: { flexDirection: 'row', backgroundColor: 'rgba(10,31,22,0.72)', borderRadius: 999, padding: 3, marginBottom: 8, borderWidth: 1, borderColor: '#14532d' },
  selectorBtn: { flex: 1, paddingVertical: 6, alignItems: 'center', borderRadius: 999 },
  selectorBtnActive: { backgroundColor: '#12c07a' },
  selectorText: { color: '#93a3b8', fontSize: 12, fontWeight: '600' },
  selectorTextActive: { color: '#030805', fontWeight: 'bold' },
  /* --- Tarjeta de total --- */
  cardTotal: { backgroundColor: 'rgba(13,46,32,0.88)', padding: 14, borderRadius: 20, marginBottom: 10, borderWidth: 1, borderColor: 'rgba(18,192,122,0.45)', shadowColor: '#12c07a', shadowOpacity: 0.25, shadowRadius: 18, shadowOffset: { width: 0, height: 6 } },
  cardTotalTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  cardIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: 'rgba(18,192,122,0.14)', justifyContent: 'center', alignItems: 'center' },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  statCard: { flex: 1, backgroundColor: 'rgba(10,31,22,0.72)', borderWidth: 1, borderColor: 'rgba(18,192,122,0.3)', borderRadius: 20, padding: 14, gap: 5 },
  statCardOrange: { borderColor: 'rgba(255,183,77,0.35)' },
  statLabel: { color: '#93a3b8', fontSize: 13 },
  statValue: { color: '#f8f9fa', fontSize: 24, fontWeight: '800' },
  labelTotal: { flex: 1, color: '#93a3b8', fontSize: 14 },
  montoRow: { flexDirection: 'row', alignItems: 'baseline' },
  montoTotal: { color: '#fff', fontSize: 32, fontWeight: '800' },
  montoDescuento: { color: '#ffb74d', fontSize: 18, fontWeight: '600' },
  /* --- Botones --- */
  buttonColumn: { gap: 12, marginBottom: 14 },
  btnAction: { backgroundColor: '#12c07a', padding: 13, borderRadius: 16, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8, shadowColor: '#12c07a', shadowOpacity: 0.45, shadowRadius: 16, shadowOffset: { width: 0, height: 4 } },
  btnText: { color: '#030805', fontWeight: 'bold', fontSize: 16 },
  btnHistorial: { backgroundColor: '#0a1f16', borderWidth: 1, borderColor: '#12c07a', borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
  btnHistorialText: { color: '#12c07a', fontWeight: '600', fontSize: 15 },
  /* --- Resumen --- */
  resumenSection: { borderTopWidth: 1, borderColor: '#14532d', paddingTop: 20 },
  sectionTitle: { color: '#f8f9fa', fontSize: 18, marginBottom: 10, fontWeight: '600' },
  resumenText: { color: '#93a3b8', backgroundColor: 'rgba(10,31,22,0.5)', borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(18,192,122,0.3)', borderRadius: 16, padding: 18, textAlign: 'center', overflow: 'hidden' },
  jornadaItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#0a1f16', borderRadius: 10, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#14532d' },
  jornadaZona: { color: '#f8f9fa', fontWeight: '600', fontSize: 15 },
  jornadaFecha: { color: '#93a3b8', fontSize: 13, marginTop: 2 },
  jornadaTotal: { color: '#12c07a', fontWeight: 'bold', fontSize: 16 },
  smokeImage: { position: 'absolute', width: '100%', height: '100%', opacity: 1 },
  /* --- Pantalla sin perfil --- */
  emptyContainer: { flex: 1, backgroundColor: 'transparent', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 30 },
  emptyIconContainer: { width: 160, height: 160, borderRadius: 80, overflow: 'hidden', justifyContent: 'center', alignItems: 'center', marginBottom: 28 },
  emptyLogo: { width: 160, height: 160 },
  emptyIconText: { color: '#12c07a', fontSize: 28, fontWeight: 'bold' },
  emptyTitle: { color: '#f8f9fa', fontSize: 30, fontWeight: '800', textAlign: 'center', marginBottom: 12, letterSpacing: -0.5 },
  emptySubtitle: { color: '#8fa89c', fontSize: 15, textAlign: 'center', lineHeight: 23, marginBottom: 38, maxWidth: 420 },
  primaryButton: { backgroundColor: '#12c07a', borderRadius: 14, paddingVertical: 16, paddingHorizontal: 28, alignItems: 'center', width: '100%', maxWidth: 440, shadowColor: '#12c07a', shadowOpacity: 0.5, shadowRadius: 16, shadowOffset: { width: 0, height: 0 } },
  primaryButtonText: { color: '#04120c', fontWeight: '800', fontSize: 16 },

  // Estilos de los Modales
  /* --- Modal aviso --- */
  modalOverlay: {
    flex: 1, marginBottom: -40,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  modalContent: { overflow: 'hidden', backgroundColor: '#030805', borderRadius: 26, padding: 34, width: '92%', maxWidth: 420, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(18,192,122,0.3)' },
  modalIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#14532d',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#12c07a'
  },
  modalIconText: {
    fontSize: 18
  },
  modalTitle: { fontSize: 23, fontWeight: 'bold', color: '#f8f9fa', marginBottom: 8, textAlign: 'center' },
  modalMessage: { fontSize: 16, color: '#93a3b8', textAlign: 'center', marginBottom: 20, lineHeight: 23 },
  modalButtonPrimary: {
    backgroundColor: '#12c07a',
    borderRadius: 12,
    paddingVertical: 14,
    width: '100%',
    alignItems: 'center'
  },
  modalButtonPrimaryText: {
    color: '#030805',
    fontWeight: 'bold',
    fontSize: 15
  }
});
