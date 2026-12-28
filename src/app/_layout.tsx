import { LinearGradient } from 'expo-linear-gradient';
import * as NavigationBar from 'expo-navigation-bar';
import { Slot, usePathname } from 'expo-router';
import BottomNav from '../components/BottomNav';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import AppBackground from '../components/AppBackground';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
import { Animated, Image, Platform, StyleSheet, Text, View } from 'react-native';

const DotsAnimation = () => {
  const [dots, setDots] = useState('');
  useEffect(() => {
    const interval = setInterval(() => {
      setDots((prev) => (prev.length >= 3 ? '' : prev + '.'));
    }, 400);
    return () => clearInterval(interval);
  }, []);
  return (
    <View style={styles.loadingTextWrapper}>
      <Text style={styles.loadingText}>Cargando</Text>
      <Text style={styles.loadingDots}>{dots}</Text>
    </View>
  );
};

const LogoC = () => (
  <Image
    source={require('../../assets/logo-transparente.png')}
    style={styles.logoImage}
    resizeMode="contain"
  />
);

export default function RootLayout() {
  const pathname = usePathname();
  const [tienePerfil, setTienePerfil] = useState(false);
  useEffect(() => { AsyncStorage.getItem('@cobriflex_perfil_unico').then(v => setTienePerfil(!!v)); }, [pathname]);
  const mostrarNav = tienePerfil && ['/', '/historial', '/facturacion', '/estadisticas'].includes(pathname);
  const [isLoading, setIsLoading] = useState(true);
  const fadeAnim = useState(new Animated.Value(1))[0];
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (Platform.OS === 'android') { NavigationBar.setButtonStyleAsync('light'); NavigationBar.setBackgroundColorAsync('#000000'); }
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 3000,
      useNativeDriver: false,
    }).start();
    const timer = setTimeout(() => {
      Animated.timing(fadeAnim, { toValue: 0, duration: 500, useNativeDriver: true }).start();
      setTimeout(() => setIsLoading(false), 600);
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  const progressBarWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
    <View style={styles.container}>
      <AppBackground />
      <Slot />
      {Platform.OS === 'android' && <LinearGradient pointerEvents='none' colors={['transparent', '#04120c', '#04120c']} locations={[0, 0.55, 1]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: (initialWindowMetrics?.insets.bottom ?? 0) + 56 }} />}
      {mostrarNav && !isLoading && <BottomNav />}
      {isLoading && (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: fadeAnim }]}>
          <LinearGradient
            colors={['#03130c', '#020a07', '#010604']}
            locations={[0, 0.55, 1]}
            style={styles.loaderContainer}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
          >
            <Image source={require('../../assets/humo.png')} style={styles.smokeImage} resizeMode="cover" />
            <View style={styles.contentWrapper}>
              <LogoC />
              <View style={styles.brandRow}>
                <Text style={styles.titlePrimary}>Cobri</Text>
                <Text style={styles.titleSecondary}>x</Text>
              </View>
              <View style={styles.subtitleRow}>
                <View style={styles.subtitleLine} />
                <Text style={styles.subtitleBrand}>GESTIÓN DE COBRANZAS</Text>
                <View style={styles.subtitleLine} />
              </View>
              <View style={styles.progressBarBackground}>
                <Animated.View style={[styles.progressBarFill, { width: progressBarWidth }]} />
              </View>
              <DotsAnimation />
            <Text style={styles.versionText}>VERSIÓN 2.0.0</Text>
            </View>
          </LinearGradient>
        </Animated.View>
      )}
    </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#04120c' },
  loaderContainer: { flex: 1 },
  contentWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 40,
  },
  smokeImage: { position: 'absolute', width: '100%', height: '100%', opacity: 0.9 },
  versionText: { position: 'absolute', bottom: 34, alignSelf: 'center', fontSize: 12, color: '#7d968a', letterSpacing: 4, fontWeight: '600' },
  logoImage: { width: 200, height: 200, marginBottom: 6 },
  brandRow: { flexDirection: 'row', alignItems: 'baseline' },
  titlePrimary: {
    fontSize: 64,
    fontWeight: '800',
    color: '#f8f9fa',
    letterSpacing: -1,
  },
  titleSecondary: {
    fontSize: 64,
    fontWeight: '800',
    color: '#10b981',
    letterSpacing: -1,
  },
  subtitleRow: {
    width: '100%',
    justifyContent: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
  },
  subtitleLine: {
    width: 18,
    height: 1,
    backgroundColor: 'rgba(167, 243, 208, 0.35)',
  },
  subtitleBrand: {
    width: 240,
    textAlign: 'center',
    fontSize: 10,
    color: '#9db3a8',
    letterSpacing: 2,
    marginHorizontal: 8,
    flexShrink: 0,
    paddingRight: 4,
  },
  progressBarBackground: {
    width: 300,
    maxWidth: '72%',
    height: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
    borderRadius: 3,
    overflow: 'hidden',
    marginTop: 56,
    marginBottom: 20,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#22c55e',
    borderRadius: 3,
    shadowColor: '#22c55e',
    shadowOpacity: 0.9,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  loadingTextWrapper: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    width: 200,
  },
  loadingText: { fontSize: 16, color: '#8fa89c', fontWeight: '600' },
  loadingDots: { fontSize: 16, color: '#8fa89c', fontWeight: '600', width: 20 },
});

