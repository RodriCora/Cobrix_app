import { Image, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Pantalla() {
  return (
    <SafeAreaView style={styles.container}>
      <Image source={require('../../assets/humo.png')} style={styles.smoke} resizeMode='cover' {...({ pointerEvents: 'none' } as any)} />
      <Text style={styles.titulo}>Estad\u00EDsticas</Text>
      <View style={styles.card}><Text style={styles.texto}>Pr\u00F3ximamente</Text></View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#030805', padding: 20 },
  smoke: { position: 'absolute', width: '100%', height: '100%', opacity: 0.9 },
  titulo: { fontSize: 26, fontWeight: '800', color: '#f8f9fa', marginBottom: 16 },
  card: { backgroundColor: 'rgba(10,31,22,0.72)', borderWidth: 1, borderColor: 'rgba(18,192,122,0.25)', borderRadius: 18, padding: 20 },
  texto: { color: '#93a3b8', fontSize: 15 },
});
