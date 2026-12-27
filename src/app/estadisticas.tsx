import AppHeader from '../components/AppHeader';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function Pantalla() {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <AppHeader />
      <View style={styles.content}>
        <Text style={styles.titulo}>{'Estad\u00EDsticas'}</Text>
        <View style={styles.card}><Text style={styles.texto}>{'Pr\u00F3ximamente'}</Text></View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20 },
  titulo: { fontSize: 27, fontWeight: '800', color: '#f8f9fa', marginBottom: 16 },
  card: { backgroundColor: 'rgba(10,31,22,0.72)', borderWidth: 1, borderColor: 'rgba(18,192,122,0.25)', borderRadius: 18, padding: 20 },
  texto: { color: '#93a3b8', fontSize: 15 },
});
