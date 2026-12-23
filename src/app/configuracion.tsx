import AppHeader from '../components/AppHeader';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Image, Modal, Platform, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ConfiguracionScreen() {
  const router = useRouter();
  const [perfilNombre, setPerfilNombre] = useState('');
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
    setCallbackAviso(() => onOk || null); setAvisoAutomatico(!!automatico); setModalAvisoVisible(true); if (automatico) setTimeout(() => setModalAvisoVisible(false), 2000);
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
        if (Array.isArray(perfil.zonas)) setCantZonas(perfil.zonas.length);
      }
      const hist = await AsyncStorage.getItem('@cobriflex_historial_jornadas');
      if (hist) {
        const jornadas = JSON.parse(hist);
        if (Array.isArray(jornadas)) {
          setCantJornadas(jornadas.length);
          setTotalFacturado(jornadas.reduce((s: number, j: any) => s + (j.totalFinal ?? j.total ?? 0), 0));
        }
      }
    } catch (e) { console.log('Error cargando configuracion'); }
  };

  const obtenerJornadas = async () => {
    const historial = await AsyncStorage.getItem('@cobriflex_historial_jornadas');
    const jornadas = historial ? JSON.parse(historial) : [];
    return Array.isArray(jornadas) ? jornadas : [];
  };
  const fechaTxt = (j: any) => j.fecha ? new Date(j.fecha).toLocaleDateString('es-AR') : '-';
  const totalTxt = (j: any) => '$' + Math.round(j.totalFinal ?? j.total ?? 0).toLocaleString('es-AR');
  const exportarPDF = async () => {
    setModalExportarVisible(false);
    const jornadas = await obtenerJornadas();
    const plata = (n: number) => '$' + Math.round(n || 0).toLocaleString('es-AR');
    const limpio = (t: any) => String(t || '').replace(/[\u{1F000}-\u{1FAFF}\u{2000}-\u{2BFF}\uFE0F]/gu, '').replace(/\s*\(%\)/g, '').replace(/\s+/g, ' ').trim();
    const total = jornadas.reduce((s: number, j: any) => s + (j.totalFinal ?? j.total ?? 0), 0);
    const promedio = jornadas.length ? total / jornadas.length : 0;
    const filas = jornadas.map((j: any) => {
      const fecha = j.fecha ? new Date(j.fecha).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' }) : '-';
      const detalle = (j.itemsDesglose || []).filter((i: any) => !/combustible|descuento/i.test(limpio(i.label))).map((i: any) => '<span class="item">' + limpio(i.label) + ' <b>' + (i.tipo === 'porcentaje' ? i.cantidad + '%' : 'x' + i.cantidad) + '</b></span>').join('');
      const combustible = Number(j.cantidades?.combustible || 0);
      const otrasRestas = Math.max(0, (j.totalRestas || 0) - combustible);
      const totalDia = j.subtotalSuma ?? ((j.totalFinal ?? j.total ?? 0) + (j.totalRestas || 0) + (j.descuentoMonto || 0));
      const bloque =
        '<div>Total día <b>' + plata(totalDia) + '</b></div>' +
        (combustible ? '<div class="neg">Combustible -' + plata(combustible) + '</div>' : '') +
        (otrasRestas ? '<div class="neg">Restas -' + plata(otrasRestas) + '</div>' : '') +
        (j.descuentoMonto ? '<div class="neg">Descuento ' + (j.porcentajeDescuento || 0) + '% -' + plata(j.descuentoMonto) + '</div>' : '') +
        '<div class="fin">' + plata(j.totalFinal ?? j.total ?? 0) + '</div>';
      return '<tr><td>' + fecha + '</td><td><b>' + (limpio(j.zona) || '-') + '</b></td><td class="det">' + detalle + '</td><td class="r tot">' + bloque + '</td></tr>';
    }).join('');
    const html = '<html><head><meta charset="utf-8"><title>COBRIX - Jornadas</title><style>' +
      'body{font-family:Helvetica,Arial,sans-serif;margin:0;padding:14px 16px;color:#16211a;font-size:9.5px}' +
      '.head{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #12c07a;padding-bottom:5px}' +
      '.marca{font-size:17px;font-weight:800;letter-spacing:2px}.marca span{color:#12c07a}' +
      '.resumen{color:#44554a;font-size:10px}.resumen b{color:#0a5c38}' +
      'table{width:100%;border-collapse:collapse;margin-top:6px}' +
      'th{text-align:left;font-size:8px;letter-spacing:1px;text-transform:uppercase;color:#6b7d72;padding:3px 4px;border-bottom:1px solid #12c07a}' +
      'td{padding:3px 4px;border-bottom:1px solid #edf2ee;white-space:nowrap}' +
      'tr:nth-child(even) td{background:#fafcfa}' +
      '.det{white-space:normal;color:#44554a}.r{text-align:right}.item{display:inline-block;background:#eef6f1;border:1px solid #d7e8dd;border-radius:4px;padding:1px 6px;margin:1px 2px 1px 0}.item b{color:#0a5c38}.tot{font-size:9px;color:#44554a;line-height:1.5}.tot .neg{color:#c0392b}.tot .fin{border-top:1px solid #12c07a;margin-top:2px;padding-top:2px;font-size:12px;font-weight:800;color:#0a5c38}' +
      '.cierre{display:flex;justify-content:space-between;background:#03130b;color:#fff;border-radius:6px;padding:7px 12px;margin-top:8px;font-size:11px}' +
      '.cierre b{color:#12c07a;font-size:14px}' +
      '@page{margin:8mm}@media print{body{padding:0}}' +
      '</style></head><body>' +
      '<div class="head"><div class="marca">COBRI<span>X</span></div><div class="resumen">' + (perfilNombre ? perfilNombre + ' · ' : '') + (jornadas.length + (jornadas.length === 1 ? ' jornada' : ' jornadas')) + ' · Promedio <b>' + plata(promedio) + '</b> · Total <b>' + plata(total) + '</b></div></div>' +
      '<table><tr><th>Fecha</th><th>Zona</th><th>Detalle</th><th class="r">Total</th></tr>' + filas + '</table>' +
      '<div class="cierre"><span>Total acumulado</span><b>' + plata(total) + '</b></div>' +
      '</body></html>';
    if (Platform.OS === 'web') {
      const w = window.open('', '_blank');
      if (w) { w.document.write(html); w.document.close(); w.focus(); setTimeout(() => w.print(), 500); }
    } else {
      const Print = await import('expo-print');
      const Sharing = await import('expo-sharing');
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Reporte COBRIX', UTI: 'com.adobe.pdf' });
      }
    }
  };
  const enviarWhatsApp = async () => {
    setModalExportarVisible(false);
    const jornadas = await obtenerJornadas();
    const total = jornadas.reduce((s: number, j: any) => s + (j.totalFinal ?? j.total ?? 0), 0);
    const plata = (n: number) => '$' + Math.round(n || 0).toLocaleString('es-AR');
    const limpio = (t: any) => String(t || '').replace(/[\u{1F000}-\u{1FAFF}\u{2000}-\u{2BFF}\uFE0F]/gu, '').replace(/\s*\(%\)/g, '').replace(/\s+/g, ' ').trim();
    const lineas = jornadas.map((j: any) => {
      const detalle = (j.itemsDesglose || []).filter((i: any) => !/combustible|descuento/i.test(limpio(i.label))).map((i: any) => limpio(i.label) + ' ' + (i.tipo === 'porcentaje' ? i.cantidad + '%' : 'x' + i.cantidad)).join(' \u00B7 ');
      const combustible = Number(j.cantidades?.combustible || 0);
      const otrasRestas = Math.max(0, (j.totalRestas || 0) - combustible);
      const totalDia = j.subtotalSuma ?? ((j.totalFinal ?? j.total ?? 0) + (j.totalRestas || 0) + (j.descuentoMonto || 0));
      return '*' + fechaTxt(j) + ' - ' + (limpio(j.zona) || '-') + '*\n' +
        (detalle ? detalle + '\n' : '') +
        'Total d\u00EDa: ' + plata(totalDia) + '\n' +
        (combustible ? 'Combustible: -' + plata(combustible) + '\n' : '') +
        (otrasRestas ? 'Restas: -' + plata(otrasRestas) + '\n' : '') +
        (j.descuentoMonto ? 'Descuento ' + (j.porcentajeDescuento || 0) + '%: -' + plata(j.descuentoMonto) + '\n' : '') +
        '*Total: ' + plata(j.totalFinal ?? j.total ?? 0) + '*';
    }).join('\n\n');
    const promedio = jornadas.length ? total / jornadas.length : 0;
    const texto = '*COBRIX - Historial*\n' + (jornadas.length + (jornadas.length === 1 ? ' jornada' : ' jornadas')) + '\n\n' + lineas + '\n\n*Total acumulado: ' + plata(total) + '*\nPromedio: ' + plata(promedio);
    if (Platform.OS === 'web') window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank');
    else await Share.share({ message: texto, title: 'Historial COBRIX' });
  };
  const eliminarPerfil = () => {
    mostrarConfirmacion('Eliminar Perfil', 'Seguro que queres borrar el perfil, las zonas y todo el historial de jornadas? Esta accion no se puede deshacer.', async () => {
      try {
        await AsyncStorage.multiRemove(['@cobriflex_perfil_unico', '@cobriflex_historial_jornadas']);
        mostrarAlerta('Perfil eliminado', 'Volviendo al inicio...', () => router.replace('/'));
      } catch (e) { mostrarAlerta('Error', 'No se pudo eliminar el perfil.'); }
    });
  };

  const money = (n: number) => '$' + Math.round(n).toLocaleString('es-AR');

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom', 'left', 'right']}>
      <Image source={require('../../assets/humo.png')} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode='cover' {...({ pointerEvents: 'none' } as any)} />
      <AppHeader />
      <Text style={[styles.screenTitle, { alignSelf: 'center', width: '100%', maxWidth: 520, paddingHorizontal: 20, paddingTop: 16 }]}>Configuracion</Text>

      <View style={styles.contentContainer}>
        <View style={styles.inner}>
          {perfilNombre ? (
            <View style={styles.activeProfileCard}><Image source={require('../../assets/humo-transparente.png')} style={{ position: 'absolute', bottom: -235, left: -115, width: 190, height: 340, opacity: 0.75, transform: [{ rotate: '20deg' }] }} resizeMode='contain' {...({ pointerEvents: 'none' } as any)} /><Image source={require('../../assets/humo-transparente.png')} style={{ position: 'absolute', top: -225, right: -105, width: 190, height: 340, opacity: 0.8, transform: [{ rotate: '-12deg' }] }} resizeMode='contain' {...({ pointerEvents: 'none' } as any)} />
              <View style={styles.avatar}><Text style={styles.avatarText}>{perfilNombre.charAt(0).toUpperCase()}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.activeProfileLabel}>Perfil Activo</Text>
                <Text style={styles.activeProfileName}>{perfilNombre}</Text>
              </View>
              <Image source={require('../../assets/logo.png')} style={{ width: 150, height: 80 }} resizeMode='contain' />
            </View>
          ) : null}

          <View style={styles.statsRow}>
            <View style={styles.statBox}><Text style={styles.statValue}>{cantJornadas}</Text><Text style={styles.statLabel}>Jornadas</Text></View>
            <View style={styles.statBox}><Text style={styles.statValue}>{cantZonas}</Text><Text style={styles.statLabel}>Zonas</Text></View>
            <View style={styles.statBox}><Text style={styles.statValue}>{money(totalFacturado)}</Text><Text style={styles.statLabel}>Facturado</Text></View>
          </View>

          <View style={styles.menuContainer}>
            <TouchableOpacity style={styles.menuButton} onPress={() => router.push('/editar-perfil')} activeOpacity={0.8}>
              <Ionicons name='person-outline' size={28} color='#12c07a' style={{ marginRight: 14 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.menuButtonText}>Editar Perfil</Text>
                <Text style={styles.menuButtonSub}>Modificar tarifas, conceptos y nombres</Text>
              </View>
              <Ionicons name='chevron-forward' size={22} color='#12c07a' />
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuButton} onPress={() => setModalExportarVisible(true)} activeOpacity={0.8}>
              <Ionicons name='download-outline' size={28} color='#12c07a' style={{ marginRight: 14 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.menuButtonText}>Exportar respaldo</Text>
                <Text style={styles.menuButtonSub}>Descargar perfil e historial en un archivo</Text>
              </View>
              <Ionicons name='chevron-forward' size={22} color='#12c07a' />
            </TouchableOpacity>

            <TouchableOpacity style={[styles.menuButton, styles.deleteButton]} onPress={eliminarPerfil} activeOpacity={0.8}>
              <Ionicons name='trash-outline' size={28} color='#ff8a80' style={{ marginRight: 14 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.deleteButtonText}>Eliminar Perfil</Text>
                <Text style={styles.deleteButtonSub}>Borra datos, zonas e historiales</Text>
              </View>
            </TouchableOpacity>
          </View>

          <View style={styles.footer}>
            <Image source={require('../../assets/logo.png')} style={{ width: 120, height: 68 }} resizeMode='contain' />
            <Text style={styles.footerText}>COBRIX · Version 1.0</Text>
          </View>
        </View>
      </View>

      <Modal animationType='fade' transparent visible={modalExportarVisible} onRequestClose={() => setModalExportarVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Image source={require('../../assets/humo-transparente.png')} style={{ position: 'absolute', bottom: -330, left: -170, width: 260, height: 460, opacity: 0.75, transform: [{ rotate: '20deg' }] }} resizeMode='contain' {...({ pointerEvents: 'none' } as any)} />
            <Image source={require('../../assets/humo-transparente.png')} style={{ position: 'absolute', top: -310, right: -150, width: 260, height: 460, opacity: 0.8, transform: [{ rotate: '-12deg' }] }} resizeMode='contain' {...({ pointerEvents: 'none' } as any)} />
            <Image source={require('../../assets/logo.png')} style={{ width: 120, height: 68, marginBottom: 8 }} resizeMode='contain' />
            <Text style={styles.modalTitle}>Exportar historial</Text>
            <Text style={styles.modalMessage}>Elegí cómo querés compartirlo.</Text>
            <TouchableOpacity style={[styles.modalButtonPrimary, { marginBottom: 10 }]} onPress={exportarPDF} activeOpacity={0.85}>
              <Text style={styles.modalButtonPrimaryText}>Descargar PDF</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.modalButtonPrimary, { marginBottom: 10, backgroundColor: '#25d366' }]} onPress={enviarWhatsApp} activeOpacity={0.85}>
              <Text style={styles.modalButtonPrimaryText}>Enviar por WhatsApp</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.modalButtonOption, styles.cancelButtonOption, { width: '100%' }]} onPress={() => setModalExportarVisible(false)} activeOpacity={0.8}>
              <Text style={styles.cancelButtonText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal animationType='fade' transparent visible={modalAvisoVisible} onRequestClose={() => setModalAvisoVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Image source={require('../../assets/humo-transparente.png')} style={{ position: 'absolute', bottom: -330, left: -170, width: 260, height: 460, opacity: 0.75, transform: [{ rotate: '20deg' }] }} resizeMode='contain' {...({ pointerEvents: 'none' } as any)} />
            <Image source={require('../../assets/logo.png')} style={{ width: 120, height: 68, marginBottom: 8 }} resizeMode='contain' />
            <Text style={styles.modalTitle}>{tituloAviso}</Text>
            <Text style={styles.modalMessage}>{mensajeAviso}</Text>
            {!avisoAutomatico && (<TouchableOpacity style={styles.modalButtonPrimary} onPress={() => { setModalAvisoVisible(false); if (callbackAviso) callbackAviso(); }} activeOpacity={0.85}>
              <Text style={styles.modalButtonPrimaryText}>Aceptar</Text>
            </TouchableOpacity>)}
          </View>
        </View>
      </Modal>

      <Modal animationType='fade' transparent visible={modalConfirmacionVisible} onRequestClose={() => setModalConfirmacionVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Image source={require('../../assets/humo-transparente.png')} style={{ position: 'absolute', bottom: -330, left: -170, width: 260, height: 460, opacity: 0.75, transform: [{ rotate: '20deg' }] }} resizeMode='contain' {...({ pointerEvents: 'none' } as any)} />
            <Image source={require('../../assets/logo.png')} style={{ width: 120, height: 68, marginBottom: 8 }} resizeMode='contain' />
            <Text style={styles.modalTitle}>{tituloConfirmacion}</Text>
            <Text style={styles.modalMessage}>{mensajeConfirmacion}</Text>
            <View style={styles.modalButtonsRow}>
              <TouchableOpacity style={[styles.modalButtonOption, styles.cancelButtonOption]} onPress={() => setModalConfirmacionVisible(false)} activeOpacity={0.8}>
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButtonOption, styles.deleteButtonOption]} onPress={() => { setModalConfirmacionVisible(false); if (accionConfirmacion) accionConfirmacion(); }} activeOpacity={0.8}>
                <Text style={styles.deleteButtonOptionText}>Si, eliminar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#030805' },
  headerContainer: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: 'rgba(18,192,122,0.2)' },
  backButton: { marginRight: 14, width: 38, height: 38, borderRadius: 10, backgroundColor: 'rgba(18,192,122,0.1)', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(18,192,122,0.35)' },
  screenTitle: { fontSize: 26, fontWeight: 'bold', color: '#f8f9fa' },
  contentContainer: { flex: 1, padding: 20, paddingTop: 14, paddingBottom: 90, alignItems: 'center' },
  inner: { width: '100%', maxWidth: 520 },
  activeProfileCard: { overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: 'rgba(3,8,5,0.92)', borderRadius: 18, padding: 22, marginBottom: 18, borderWidth: 1, borderColor: 'rgba(18,192,122,0.35)' },
  avatar: { width: 66, height: 66, borderRadius: 33, backgroundColor: 'rgba(18,192,122,0.15)', borderWidth: 1, borderColor: '#12c07a', justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: '#12c07a', fontSize: 30, fontWeight: '900' },
  activeProfileLabel: { fontSize: 11, color: '#12c07a', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4, fontWeight: '700' },
  activeProfileName: { fontSize: 24, fontWeight: 'bold', color: '#ffffff' },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  statBox: { flex: 1, backgroundColor: 'rgba(18,192,122,0.07)', borderWidth: 1, borderColor: 'rgba(18,192,122,0.3)', borderRadius: 16, paddingVertical: 16, alignItems: 'center' },
  statValue: { color: '#ffffff', fontSize: 24, fontWeight: '900' },
  statLabel: { color: '#12c07a', fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginTop: 4 },
  menuContainer: { gap: 14 },
  menuButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(3,8,5,0.92)', padding: 22, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(18,192,122,0.3)' },
  menuButtonText: { color: '#ffffff', fontSize: 18, fontWeight: '600', marginBottom: 2 },
  menuButtonSub: { color: '#93a3b8', fontSize: 13 },
  deleteButton: { backgroundColor: 'rgba(255,82,82,0.08)', borderColor: 'rgba(255,82,82,0.3)', marginTop: 10 },
  deleteButtonText: { color: '#ff8a80', fontSize: 18, fontWeight: '600', marginBottom: 2 },
  deleteButtonSub: { color: 'rgba(255,138,128,0.7)', fontSize: 12 },
  footer: { alignItems: 'center', marginTop: 16, opacity: 0.9 },
  footerText: { color: '#93a3b8', fontSize: 12, marginTop: 6, letterSpacing: 1 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { overflow: 'hidden', backgroundColor: '#030805', borderRadius: 26, padding: 34, width: '92%', maxWidth: 420, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(18,192,122,0.3)' },
  modalTitle: { fontSize: 23, fontWeight: 'bold', color: '#f8f9fa', marginBottom: 8, textAlign: 'center' },
  modalMessage: { fontSize: 16, color: '#93a3b8', textAlign: 'center', marginBottom: 20, lineHeight: 23 },
  modalButtonsRow: { flexDirection: 'row', gap: 10, width: '100%' },
  modalButtonOption: { flex: 1, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  cancelButtonOption: { backgroundColor: 'rgba(18,192,122,0.08)', borderWidth: 1, borderColor: 'rgba(18,192,122,0.35)' },
  cancelButtonText: { color: '#12c07a', fontWeight: 'bold', fontSize: 15 },
  deleteButtonOption: { backgroundColor: '#ff5252' },
  deleteButtonOptionText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  modalButtonPrimary: { backgroundColor: '#12c07a', borderRadius: 12, paddingVertical: 14, width: '100%', alignItems: 'center' },
  modalButtonPrimaryText: { color: '#030805', fontWeight: 'bold', fontSize: 15 },
});
