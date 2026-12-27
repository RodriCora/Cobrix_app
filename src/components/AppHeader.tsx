import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function AppHeader() {
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.topBar}>
      <View style={styles.brandRow}>
        <Image source={require('../../assets/logo-transparente.png')} style={styles.logoMini} resizeMode='contain' />
        <Text style={styles.brandName}>Cobri<Text style={{ color: '#12c07a' }}>x</Text></Text>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity style={styles.iconBtn} activeOpacity={0.8} onPress={() => setVisible(true)}>
          <Ionicons name='notifications-outline' size={22} color='#f8f9fa' />
        </TouchableOpacity>
        <TouchableOpacity style={styles.iconBtn} activeOpacity={0.8} onPress={() => router.push('/configuracion')}>
          <Ionicons name='ellipsis-vertical' size={22} color='#f8f9fa' />
        </TouchableOpacity>
      </View>
      {visible && (<View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999, elevation: 999, backgroundColor: '#000000' }}>
        <View style={styles.overlay}>
          <View style={styles.card}>
            <Text style={styles.title}>Notificaciones</Text>
            <Text style={styles.message}>No ten{'\u00E9'}s notificaciones nuevas.</Text>
            <TouchableOpacity style={styles.button} activeOpacity={0.85} onPress={() => setVisible(false)}>
              <Text style={styles.buttonText}>Aceptar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>)}
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { width: '100%', maxWidth: 560, alignSelf: 'center', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 14, marginBottom: 18 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoMini: { width: 42, height: 42 },
  brandName: { fontSize: 22, fontWeight: '800', color: '#f8f9fa' },
  actions: { flexDirection: 'row', gap: 10 },
  iconBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(10,31,22,0.72)', borderWidth: 1, borderColor: 'rgba(18,192,122,0.25)', justifyContent: 'center', alignItems: 'center' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 360, backgroundColor: '#030805', borderWidth: 1, borderColor: 'rgba(18,192,122,0.25)', borderRadius: 24, padding: 22, alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '800', color: '#f8f9fa', marginBottom: 8 },
  message: { fontSize: 14, color: '#93a3b8', textAlign: 'center', marginBottom: 20 },
  button: { width: '100%', backgroundColor: '#12c07a', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  buttonText: { color: '#030805', fontWeight: '800', fontSize: 15 },
});