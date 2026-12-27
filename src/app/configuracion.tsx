import AppHeader from '../components/AppHeader';
import * as NavigationBar from 'expo-navigation-bar';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Image, Modal, Share, TextInput, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function ConfiguracionScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [perfilNombre, setPerfilNombre] = useState('');
  const [ciclo, setCiclo] = useState('');
  const [modalCicloVisible, setModalCicloVisible] = useState(false);
  const [diaInicio, setDiaInicio] = useState('1');
  const [diaFin, setDiaFin] = useState('31');
  const [cantZonas, setCantZonas] = useState(0);
  const [cantJornadas, setCantJornadas] = useState(0);
  const [totalFacturado, setTotalFacturado] = useState(0);
  const [modalAvisoVisible, setModalAvisoVisible] = useState(false);
  const [tituloAviso, setTituloAviso] = useState('');
  const [mensajeAviso, setMensajeAviso] = useState('');
  const [avisoAutomatico, setAvisoAutomatico] = useState(false);
  const [modalExportarVisible, setModalExportarVisible] = useState(false);
  const [callbackAviso, setCallbackAviso] = useState<(() => void) | null>(null);
  const [modalConfirmacionVisible, setModalConfirmacionVisible] = useState(false);
  const [tituloConfirmacion, setTituloConfirmacion] = useState('');
  const [mensajeConfirmacion, setMensajeConfirmacion] = useState('');
  const [accionConfirmacion, setAccionConfirmacion] = useState<(() => void) | null>(null);

  const mostrarAlerta = (titulo: string, mensaje: string, onOk?: () => void, automatico?: boolean) => {
    setTituloAviso(titulo); setMensajeAviso(mensaje);
    setCallbackAviso(() => onOk || null); setAvisoAutomatico(!!automatico); setModalAvisoVisible(true); setModalConfirmacionVisible(false); if (automatico) setTimeout(() => { setModalAvisoVisible(false); if (onOk) onOk(); }, 2000);
  };
  const mostrarConfirmacion = (titulo: string, mensaje: string, onConfirm: () => void) => {
    setTituloConfirmacion(titulo); setMensajeConfirmacion(mensaje);
    setAccionConfirmacion(() => onConfirm); setModalConfirmacionVisible(true);
  };

  useEffect(() => { cargarDatos(); }, []);

  const cargarDatos = async () => {
    try {
      const data = await AsyncStorage.getItem('@cobriflex_perfil_unico');
      if (data) {
        const perfil = JSON.parse(data);
        if (perfil.nombre) setPerfilNombre(perfil.nombre);
        if (perfil.ciclo) { setCiclo('Del dia ' + perfil.ciclo.inicio + ' al ' + perfil.ciclo.fin); setDiaInicio(String(perfil.ciclo.inicio)); setDiaFin(String(perfil.ciclo.fin)); }
        if (Array.isArray(perfil.zonas)) setCantZonas(perfil.zonas.length);
      }
      const hist = await AsyncStorage.getItem('@cobriflex_historial_jornadas');
      if (hist) {
        const jornadas = JSON.parse(hist);
        if (Array.isArray(jornadas)) {
          setCantJornadas(jornadas.length);
          setTotalFacturado(jornadas.reduce((c: number, j: any) => c + (j.totalFinal ?? j.total ?? 0), 0));
        }
      }
    } catch (e) { console.log('Error cargando configuracion'); }
  };

  const eliminarPerfil = () => {
    mostrarConfirmacion('Eliminar Perfil', 'Seguro que queres borrar el perfil, las zonas y todo el historial de jornadas? Esta accion no se puede deshacer.', async () => {
      try {
        await AsyncStorage.multiRemove(['@cobriflex_perfil_unico', '@cobriflex_historial_jornadas']);
        mostrarAlerta('Perfil eliminado', 'Crea un nuevo perfil', () => router.replace('/nuevo-perfil'), true);
      } catch (e) { mostrarAlerta('Error', 'No se pudo eliminar el perfil.'); }
    });
  };

  const borrarHistorial = () => {
    mostrarConfirmacion('Borrar Historial', 'Seguro que queres borrar todas las jornadas guardadas? El perfil y las tarifas quedan como estan.', async () => {
      try {
        await AsyncStorage.removeItem('@cobriflex_historial_jornadas');
        mostrarAlerta('Historial borrado', 'Se borraron todas las jornadas.', undefined, true);
      } catch (e) { mostrarAlerta('Error', 'No se pudo borrar el historial.'); }
    });
  };

  const guardarCiclo = async () => {
    const ini = parseInt(diaInicio, 10);
    const fin = parseInt(diaFin, 10);
    if (!ini || !fin || ini < 1 || ini > 31 || fin < 1 || fin > 31) {
      mostrarAlerta('Dias invalidos', 'Ingresa dias entre 1 y 31.');
      return;
    }
    try {
      const data = await AsyncStorage.getItem('@cobriflex_perfil_unico');
      if (!data) return;
      const perfil = JSON.parse(data);
      perfil.ciclo = { inicio: String(ini), fin: String(fin) };
      await AsyncStorage.setItem('@cobriflex_perfil_unico', JSON.stringify(perfil));
      setCiclo('Del dia ' + ini + ' al ' + fin);
      setModalCicloVisible(false);
      mostrarAlerta('Ciclo guardado', 'Del dia ' + ini + ' al ' + fin + '.', undefined, true);
    } catch (e) { mostrarAlerta('Error', 'No se pudo guardar el ciclo.'); }
  };

  const money = (n: number) => '$' + Math.round(n).toLocaleString('es-AR');

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom + 18 }]}>
      
      <View style={{ position: 'absolute', bottom: -40, left: 0, right: 0, height: 80, backgroundColor: '#000000' }} pointerEvents='none' />
      <AppHeader />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, alignSelf: 'center', width: '100%', maxWidth: 520, paddingHorizontal: 20 }}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()} activeOpacity={0.8}>
          <Ionicons name='arrow-back' size={20} color='#12c07a' />
        </TouchableOpacity>
        <Text style={styles.screenTitle}>Configuracion</Text>
      </View>

      <View style={styles.contentContainer}>
        <View style={styles.inner}>
          {perfilNombre ? (
            <View style={styles.activeProfileCard}><Image source={require('../../assets/humo-transparente.png')} style={{ position: 'absolute', bottom: -235, left: -115, width: 190, height: 340, opacity: 0.75, transform: [{ rotate: '20deg' }] }} resizeMode='contain' {...({ pointerEvents: 'none' } as any)} /><Image source={require('../../assets/humo-transparente.png')} style={{ position: 'absolute', top: -225, right: -105, width: 190, height: 340, opacity: 0.8, transform: [{ rotate: '-12deg' }] }} resizeMode='contain' {...({ pointerEvents: 'none' } as any)} />
              <View style={styles.avatar}><Text style={styles.avatarText}>{perfilNombre.charAt(0).toUpperCase()}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.activeProfileLabel} numberOfLines={1}>Perfil Activo</Text>
                <Text style={styles.activeProfileName} numberOfLines={1} adjustsFontSizeToFit>{perfilNombre}</Text>
              </View>
              <TouchableOpacity onPress={eliminarPerfil} activeOpacity={0.8} style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: 'rgba(255,138,128,0.1)', borderWidth: 1, borderColor: 'rgba(255,138,128,0.4)', justifyContent: 'center', alignItems: 'center' }}>
                <Ionicons name='trash-outline' size={20} color='#ff8a80' />
              </TouchableOpacity>
            </View>
          ) : null}

          <View style={styles.menuContainer}>
            <TouchableOpacity style={styles.menuButton} onPress={() => router.push('/editar-perfil')} activeOpacity={0.8}>
              <Ionicons name='person-outline' size={24} color='#12c07a' style={{ marginRight: 14 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.menuButtonText}>Editar Perfil</Text>
                <Text style={styles.menuButtonSub}>Modificar tarifas, conceptos y nombres</Text>
              </View>
              <Ionicons name='chevron-forward' size={22} color='#12c07a' />
            </TouchableOpacity>

            

            <TouchableOpacity style={styles.menuButton} onPress={borrarHistorial} activeOpacity={0.8}>
              <Ionicons name='time-outline' size={24} color='#12c07a' style={{ marginRight: 14 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.menuButtonText}>Borrar Historial</Text>
                <Text style={styles.menuButtonSub}>Elimina las jornadas, conserva el perfil</Text>
              </View>
              <Ionicons name='chevron-forward' size={22} color='#12c07a' />
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuButton} onPress={() => setModalCicloVisible(true)} activeOpacity={0.8}>
              <Ionicons name='calendar-outline' size={24} color='#12c07a' style={{ marginRight: 14 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.menuButtonText}>Ciclo de Facturacion</Text>
                <Text style={styles.menuButtonSub}>{ciclo || 'Sin configurar'}</Text>
              </View>
              <Ionicons name='chevron-forward' size={22} color='#12c07a' />
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuButton} onPress={() => Share.share({ message: 'Estoy usando Cobrix para gestionar mis cobranzas y jornadas. Probala!' })} activeOpacity={0.8}>
              <Ionicons name='share-social-outline' size={24} color='#12c07a' style={{ marginRight: 14 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.menuButtonText}>Compartir la App</Text>
                <Text style={styles.menuButtonSub}>Recomendala a un colega</Text>
              </View>
              <Ionicons name='chevron-forward' size={22} color='#12c07a' />
            </TouchableOpacity>
          </View>

          <Text style={{ color: '#5f7268', fontSize: 12, textAlign: 'center', marginTop: 16, letterSpacing: 1 }}>COBRIX - Version 2.0.0</Text>
        </View>
      </View>

      

      {modalCicloVisible && (<View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999, elevation: 999, backgroundColor: '#000000' }}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Ciclo de Facturacion</Text>
            <Text style={styles.modalMessage}>Dias del mes que abarca cada ciclo.</Text>
            <View style={{ flexDirection: 'row', gap: 12, width: '100%', marginBottom: 20 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#12c07a', fontSize: 11, fontWeight: '700', marginBottom: 6 }}>DESDE EL DIA</Text>
                <TextInput style={{ backgroundColor: 'rgba(18,192,122,0.08)', borderWidth: 1, borderColor: 'rgba(18,192,122,0.35)', borderRadius: 12, color: '#ffffff', fontSize: 18, fontWeight: '700', textAlign: 'center', paddingVertical: 12 }} value={diaInicio} onChangeText={setDiaInicio} keyboardType='number-pad' maxLength={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#12c07a', fontSize: 11, fontWeight: '700', marginBottom: 6 }}>HASTA EL DIA</Text>
                <TextInput style={{ backgroundColor: 'rgba(18,192,122,0.08)', borderWidth: 1, borderColor: 'rgba(18,192,122,0.35)', borderRadius: 12, color: '#ffffff', fontSize: 18, fontWeight: '700', textAlign: 'center', paddingVertical: 12 }} value={diaFin} onChangeText={setDiaFin} keyboardType='number-pad' maxLength={2} />
              </View>
            </View>
            <View style={styles.modalButtonsRow}>
              <TouchableOpacity style={[styles.modalButtonOption, styles.cancelButtonOption]} onPress={() => setModalCicloVisible(false)} activeOpacity={0.8}>
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButtonOption, styles.modalButtonPrimary, { width: undefined }]} onPress={guardarCiclo} activeOpacity={0.85}>
                <Text style={styles.modalButtonPrimaryText}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>)}

      {modalAvisoVisible && (<View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999, elevation: 999, backgroundColor: '#000000' }}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Image source={require('../../assets/humo-transparente.png')} style={{ position: 'absolute', bottom: -330, left: -170, width: 260, height: 460, opacity: 0.75, transform: [{ rotate: '20deg' }] }} resizeMode='contain' {...({ pointerEvents: 'none' } as any)} />
            <Image source={require('../../assets/logo-transparente.png')} style={{ width: 120, height: 68, marginBottom: 8 }} resizeMode='contain' />
            <Text style={styles.modalTitle}>{tituloAviso}</Text>
            <Text style={styles.modalMessage}>{mensajeAviso}</Text>
            {!avisoAutomatico && (<TouchableOpacity style={styles.modalButtonPrimary} onPress={() => { setModalAvisoVisible(false); if (callbackAviso) callbackAviso(); }} activeOpacity={0.85}>
              <Text style={styles.modalButtonPrimaryText}>Aceptar</Text>
            </TouchableOpacity>)}
          </View>
        </View>
      </View>)}

      {modalConfirmacionVisible && (<View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999, elevation: 999, backgroundColor: '#000000' }}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Image source={require('../../assets/humo-transparente.png')} style={{ position: 'absolute', bottom: -330, left: -170, width: 260, height: 460, opacity: 0.75, transform: [{ rotate: '20deg' }] }} resizeMode='contain' {...({ pointerEvents: 'none' } as any)} />
            <Image source={require('../../assets/logo-transparente.png')} style={{ width: 120, height: 68, marginBottom: 8 }} resizeMode='contain' />
            <Text style={styles.modalTitle}>{tituloConfirmacion}</Text>
            <Text style={styles.modalMessage}>{mensajeConfirmacion}</Text>
            <View style={styles.modalButtonsRow}>
              <TouchableOpacity style={[styles.modalButtonOption, styles.cancelButtonOption]} onPress={() => setModalConfirmacionVisible(false)} activeOpacity={0.8}>
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButtonOption, styles.deleteButtonOption]} onPress={() => { if (accionConfirmacion) accionConfirmacion(); }} activeOpacity={0.8}>
                <Text style={styles.deleteButtonOptionText}>Si, eliminar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>)}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  headerContainer: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: 'rgba(18,192,122,0.2)' },
  backButton: { width: 38, height: 38, borderRadius: 10, backgroundColor: 'rgba(18,192,122,0.1)', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(18,192,122,0.35)' },
  screenTitle: { fontSize: 24, fontWeight: '800', color: '#f8f9fa' },
  contentContainer: { flex: 1, padding: 20, paddingTop: 14, paddingBottom: 20, alignItems: 'center' },
  inner: { width: '100%', maxWidth: 520 },
  activeProfileCard: { overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: 'rgba(3,8,5,0.92)', borderRadius: 18, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: 'rgba(18,192,122,0.35)' },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(18,192,122,0.15)', borderWidth: 1, borderColor: '#12c07a', justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: '#12c07a', fontSize: 24, fontWeight: '900' },
  activeProfileLabel: { fontSize: 11, color: '#12c07a', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4, fontWeight: '700' },
  activeProfileName: { fontSize: 20, fontWeight: 'bold', color: '#ffffff' },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  statBox: { flex: 1, backgroundColor: 'rgba(18,192,122,0.07)', borderWidth: 1, borderColor: 'rgba(18,192,122,0.3)', borderRadius: 16, paddingVertical: 16, alignItems: 'center' },
  statValue: { color: '#ffffff', fontSize: 24, fontWeight: '900' },
  statLabel: { color: '#12c07a', fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginTop: 4 },
  menuContainer: { gap: 10 },
  menuButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(3,8,5,0.92)', padding: 15, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(18,192,122,0.3)' },
  menuButtonText: { color: '#ffffff', fontSize: 16, fontWeight: '600', marginBottom: 2 },
  menuButtonSub: { color: '#93a3b8', fontSize: 13 },
  deleteButton: { backgroundColor: 'rgba(255,82,82,0.08)', borderColor: 'rgba(255,82,82,0.3)', marginTop: 10 },
  deleteButtonText: { color: '#ff8a80', fontSize: 18, fontWeight: '600', marginBottom: 2 },
  deleteButtonSub: { color: 'rgba(255,138,128,0.7)', fontSize: 12 },
  footer: { alignItems: 'center', marginTop: 16, opacity: 0.9 },
  footerText: { color: '#93a3b8', fontSize: 12, marginTop: 6, letterSpacing: 1 },
  modalOverlay: { flex: 1, marginBottom: -40, backgroundColor: '#000000', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { overflow: 'hidden', backgroundColor: '#030805', borderRadius: 26, padding: 34, width: '92%', maxWidth: 420, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(18,192,122,0.3)' },
  modalTitle: { alignSelf: 'stretch', fontSize: 23, fontWeight: 'bold', color: '#f8f9fa', marginBottom: 8, textAlign: 'center' },
  modalMessage: { alignSelf: 'stretch', fontSize: 16, color: '#93a3b8', textAlign: 'center', marginBottom: 20, lineHeight: 23 },
  modalButtonsRow: { flexDirection: 'row', gap: 10, width: '100%' },
  modalButtonOption: { flex: 1, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  cancelButtonOption: { backgroundColor: 'rgba(18,192,122,0.08)', borderWidth: 1, borderColor: 'rgba(18,192,122,0.35)' },
  cancelButtonText: { color: '#12c07a', fontWeight: 'bold', fontSize: 15 },
  deleteButtonOption: { backgroundColor: '#ff5252' },
  deleteButtonOptionText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  modalButtonPrimary: { backgroundColor: '#12c07a', borderRadius: 12, paddingVertical: 14, width: '100%', alignItems: 'center' },
  modalButtonPrimaryText: { color: '#030805', fontWeight: 'bold', fontSize: 15 },
});

