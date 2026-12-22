import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen() {
  const router = useRouter();
  const [perfil, setPerfil] = useState<any>(null);
  const [rutasCache, setRutasCache] = useState<any[]>([]);
  const [jornadasFiltradas, setJornadasFiltradas] = useState<any[]>([]);
  const [totalRecaudado, setTotalRecaudado] = useState(0);
  const [totalDescuentos, setTotalDescuentos] = useState(0);
  const [cargando, setCargando] = useState(true);

  // Estados para controlar el modal de aviso
  const [modalAvisoVisible, setModalAvisoVisible] = useState(false);
  const [tituloAviso, setTituloAviso] = useState('');
  const [mensajeAviso, setMensajeAviso] = useState('');

  // Inicializado en 'mes' para que aparezca seleccionado por defecto
  const [filtroTipo, setFiltroTipo] = useState<'hoy' | 'mes'>('mes');

  const calcularTotales = (listaRutas: any[], perfilActivo: any, tipoFiltro: 'hoy' | 'mes') => {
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
        const dRuta = new Date(ruta.fecha);
        const dHoy = new Date();
        return dRuta.getMonth() === dHoy.getMonth() && dRuta.getFullYear() === dHoy.getFullYear();
      }
      return true;
    });

    setJornadasFiltradas(
      [...rutasDelPerfil].sort(
        (a: any, b: any) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
      )
    );
    const sumaTotal = rutasDelPerfil.reduce((acc: number, ruta: any) => acc + (parseFloat(ruta.totalFinal ?? ruta.total) || 0), 0);
    const sumaDescuentos = rutasDelPerfil.reduce((acc: number, ruta: any) => acc + (parseFloat(ruta.descuento || ruta.montoDescuento) || 0), 0);

    setTotalRecaudado(sumaTotal);
    setTotalDescuentos(sumaDescuentos);
  };

  useFocusEffect(
    useCallback(() => {
      const cargarDatosIniciales = async () => {
        try {
          setCargando(true);

          const dataPerfil = await AsyncStorage.getItem('@cobriflex_perfil_unico');
          let perfilActivo = null;

          if (dataPerfil) {
            perfilActivo = JSON.parse(dataPerfil);
            setPerfil(perfilActivo);
          } else {
            setPerfil(null);
            setTotalRecaudado(0);
            setTotalDescuentos(0);
            setCargando(false);
            return;
          }

          const dataRutas = await AsyncStorage.getItem('@cobriflex_historial_jornadas');
          const listaRutas = dataRutas ? JSON.parse(dataRutas) : [];
          setRutasCache(listaRutas);

          calcularTotales(listaRutas, perfilActivo, filtroTipo);

        } catch (error) {
          console.log('Error al cargar datos del home', error);
        } finally {
          setCargando(false);
        }
      };

      cargarDatosIniciales();
    }, [filtroTipo])
  );

  const cambiarFiltro = (nuevoFiltro: 'hoy' | 'mes') => {
    setFiltroTipo(nuevoFiltro);
    calcularTotales(rutasCache, perfil, nuevoFiltro);
  };

  if (cargando) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.emptyContainer} />
      </SafeAreaView>
    );
  }

  if (!perfil) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconContainer}>
            <Text style={styles.emptyIconText}>CF</Text>
          </View>
          <Text style={styles.emptyTitle}>¡Bienvenido a Cobriflex!</Text>
          <Text style={styles.emptySubtitle}>
            Para comenzar a registrar tus rutas, ganancias y métricas, primero necesitás configurar tu perfil de trabajo.
          </Text>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.push('/nuevo-perfil')}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryButtonText}>+ Crear mi primer perfil</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* HEADER */}
        <View style={styles.header}>
          <Text style={styles.brandTitle}>Hola, {perfil.nombre}</Text>
          <TouchableOpacity style={styles.logoCF} onPress={() => router.push('/configuracion')} activeOpacity={0.8}>
            <Text style={styles.logoText}>CF</Text>
          </TouchableOpacity>
        </View>

        {/* SELECTOR DE PERÍODO */}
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
            <Text style={[styles.selectorText, filtroTipo === 'mes' && styles.selectorTextActive]}>Mes</Text>
          </TouchableOpacity>
        </View>

        {/* TOTAL RECAUDADO */}
        <View style={styles.cardTotal}>
          <Text style={styles.labelTotal}>Total recaudado ({filtroTipo})</Text>
          <View style={styles.montoRow}>
            <Text style={styles.montoTotal}>
              $ {totalRecaudado.toLocaleString('es-AR')}
            </Text>
            {totalDescuentos > 0 && (
              <Text style={styles.montoDescuento}>
                {' '}(-${totalDescuentos.toLocaleString('es-AR')})
              </Text>
            )}
          </View>
        </View>

        {/* ACCIONES */}
        <View style={styles.buttonColumn}>
          <TouchableOpacity style={styles.btnAction} onPress={() => router.push('/nueva-ruta')} activeOpacity={0.85}>
            <Text style={styles.btnText}>+ Nueva Jornada</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.btnHistorial} onPress={() => router.push('/historial')} activeOpacity={0.85}>
            <Text style={styles.btnHistorialText}>📋 Ver Historial</Text>
          </TouchableOpacity>
        </View>

        {/* RESUMEN */}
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

      {/* MODAL PERSONALIZADO DE AVISO (ÉXITO / ERROR) */}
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
              onPress={() => setModalAvisoVisible(false)}
              activeOpacity={0.85}
            >
              <Text style={styles.modalButtonPrimaryText}>Aceptar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#151020' },
  scrollContent: { padding: 20, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 14, alignItems: 'center', marginBottom: 20 },
  brandTitle: { fontSize: 24, fontWeight: 'bold', color: '#f8f9fa' },
  logoCF: { width: 45, height: 45, borderRadius: 22.5, backgroundColor: '#3b2b59', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#bb86fc' },
  logoText: { color: '#bb86fc', fontWeight: 'bold' },
  selectorContainer: { flexDirection: 'row', backgroundColor: '#241b35', borderRadius: 10, padding: 4, marginBottom: 20, borderWidth: 1, borderColor: '#3b2b59' },
  selectorBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  selectorBtnActive: { backgroundColor: '#bb86fc' },
  selectorText: { color: '#9fa8da', fontSize: 13, fontWeight: '600' },
  selectorTextActive: { color: '#151020', fontWeight: 'bold' },
  cardTotal: { backgroundColor: '#241b35', padding: 20, borderRadius: 15, marginBottom: 20, alignItems: 'center', borderWidth: 1, borderColor: '#3b2b59' },
  labelTotal: { color: '#9fa8da', fontSize: 14, marginBottom: 5 },
  montoRow: { flexDirection: 'row', alignItems: 'baseline' },
  montoTotal: { color: '#fff', fontSize: 30, fontWeight: 'bold' },
  montoDescuento: { color: '#ffb74d', fontSize: 18, fontWeight: '600' },
  buttonColumn: { gap: 12, marginBottom: 30 },
  btnAction: { backgroundColor: '#bb86fc', padding: 15, borderRadius: 10, alignItems: 'center' },
  btnText: { color: '#151020', fontWeight: 'bold', fontSize: 16 },
  btnHistorial: { backgroundColor: '#241b35', borderWidth: 1, borderColor: '#bb86fc', borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
  btnHistorialText: { color: '#bb86fc', fontWeight: '600', fontSize: 15 },
  resumenSection: { borderTopWidth: 1, borderColor: '#3b2b59', paddingTop: 20 },
  sectionTitle: { color: '#f8f9fa', fontSize: 18, marginBottom: 10, fontWeight: '600' },
  resumenText: { color: '#7f8c8d' },
  jornadaItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#241b35', borderRadius: 10, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#3b2b59' },
  jornadaZona: { color: '#f8f9fa', fontWeight: '600', fontSize: 15 },
  jornadaFecha: { color: '#9fa8da', fontSize: 13, marginTop: 2 },
  jornadaTotal: { color: '#bb86fc', fontWeight: 'bold', fontSize: 16 },
  emptyContainer: { flex: 1, backgroundColor: '#151020', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 30 },
  emptyIconContainer: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#241b35', justifyContent: 'center', alignItems: 'center', marginBottom: 24, borderWidth: 1.5, borderColor: '#bb86fc' },
  emptyIconText: { color: '#bb86fc', fontSize: 28, fontWeight: 'bold' },
  emptyTitle: { color: '#f8f9fa', fontSize: 22, fontWeight: 'bold', textAlign: 'center', marginBottom: 10 },
  emptySubtitle: { color: '#9fa8da', fontSize: 15, textAlign: 'center', lineHeight: 22, marginBottom: 36 },
  primaryButton: { backgroundColor: '#bb86fc', borderRadius: 14, paddingVertical: 16, paddingHorizontal: 28, alignItems: 'center', width: '100%' },
  primaryButtonText: { color: '#151020', fontWeight: 'bold', fontSize: 16 },

  // Estilos de los Modales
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
  modalIconText: {
    fontSize: 18
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#f8f9fa',
    marginBottom: 8,
    textAlign: 'center'
  },
  modalMessage: {
    fontSize: 14,
    color: '#9fa8da',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20
  },
  modalButtonPrimary: {
    backgroundColor: '#bb86fc',
    borderRadius: 12,
    paddingVertical: 14,
    width: '100%',
    alignItems: 'center'
  },
  modalButtonPrimaryText: {
    color: '#151020',
    fontWeight: 'bold',
    fontSize: 15
  }
});