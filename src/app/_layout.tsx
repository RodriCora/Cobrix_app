import { LinearGradient } from 'expo-linear-gradient';
import * as NavigationBar from 'expo-navigation-bar';
import { Slot, usePathname } from 'expo-router';
import BottomNav from '../components/BottomNav';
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
    source={require('../../assets/logo.png')}
    style={styles.logoImage}
    resizeMode="contain"
  />
);

export default function RootLayout() {
  const pathname = usePathname();
  const mostrarNav = ['/', '/historial', '/facturacion', '/estadisticas', '/configuracion'].includes(pathname);
  const [isLoading, setIsLoading] = useState(true);
  const fadeAnim = useState(new Animated.Value(1))[0];
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (Platform.OS === 'android') { NavigationBar.setPositionAsync('absolute'); NavigationBar.setBackgroundColorAsync('#00000000'); NavigationBar.setButtonStyleAsync('light'); }
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 3000,
      useNativeDriver: false,
    }).start();
    const timer = setTimeout(() => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }).start(() => setIsLoading(false));
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  const progressBarWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.container}>
      <Slot />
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
                <Text style={styles.subtitleBrand}>Gestión de cobranzas</Text>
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
  logoImage: {
    width: 200,
    height: 200,
    marginBottom: 6,
    borderRadius: 100,
  },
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
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
  },
  subtitleLine: {
    width: 34,
    height: 1,
    backgroundColor: 'rgba(167, 243, 208, 0.35)',
  },
  subtitleBrand: {
    fontSize: 12,
    color: '#9db3a8',
    letterSpacing: 5,
    textTransform: 'uppercase',
    marginHorizontal: 12,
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

