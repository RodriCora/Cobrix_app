import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const TABS = [
  { ruta: '/', label: 'Inicio', icon: 'home' },
  { ruta: '/historial', label: 'Historial', icon: 'time' },
  { ruta: '/facturacion', label: 'Facturaci\u00F3n', icon: 'receipt' },
  { ruta: '/estadisticas', label: 'Estad\u00EDsticas', icon: 'bar-chart' },
] as const;

export default function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 72) }]}>
      {TABS.map((tab) => {
        const activo = pathname === tab.ruta;
        return (
          <TouchableOpacity key={tab.ruta} style={styles.item} activeOpacity={0.8} onPress={() => { if (!activo) router.replace(tab.ruta as any); }}>
            <View style={[styles.pill, activo && styles.pillActiva]}>
              <Ionicons name={tab.icon as any} size={24} color={activo ? '#12c07a' : '#93a3b8'} />
            </View>
            <Text style={[styles.label, activo && styles.labelActiva]}>{tab.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, bottom: -30, width: '100%', maxWidth: 560, marginLeft: 'auto', marginRight: 'auto', flexDirection: 'row', backgroundColor: '#030805', borderTopWidth: 1, borderTopColor: 'rgba(18,192,122,0.18)', borderTopLeftRadius: 34, borderTopRightRadius: 34, paddingTop: 10 },
  item: { flex: 1, alignItems: 'center', gap: 4 },
  pill: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  pillActiva: { backgroundColor: 'rgba(18,192,122,0.16)', width: 36, height: 36, borderRadius: 18, overflow: 'hidden' },
  label: { fontSize: 12, color: '#93a3b8', fontWeight: '600' },
  labelActiva: { color: '#12c07a' },
});