import { LinearGradient } from 'expo-linear-gradient';
import { Slot } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, StyleSheet, Text, View } from 'react-native';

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

export default function RootLayout() {
  const [isLoading, setIsLoading] = useState(true);
  const fadeAnim = useState(new Animated.Value(1))[0]; 
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 3000,
      useNativeDriver: false,
    }).start();

    const timer = setTimeout(() => {
      // Hacemos un fade-out suave de la pantalla de carga antes de quitarla
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }).start(() => {
        setIsLoading(false);
      });
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  const progressBarWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.container}>
      {/* El Slot SIEMPRE debe estar presente para que Expo Router encuentre las pantallas */}
      <Slot />

      {/* La pantalla de carga flota por encima y desaparece con animación cuando termina */}
      {isLoading && (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: fadeAnim }]}>
          <LinearGradient
            colors={['#3b2b59', '#151020']}
            style={styles.loaderContainer}
            start={{ x: 0, y: 0 }} 
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.contentWrapper}>
              <View style={styles.logoContainer}>
                <View style={styles.brandRow}>
                  <Text style={styles.titlePrimary}>Cobri</Text>
                  <Text style={styles.titleSecondary}>Flex</Text>
                </View>
                <Text style={styles.subtitleBrand}>Gestión inteligente</Text>
              </View>
              
              <View style={styles.spinnerContainer}>
                <ActivityIndicator size="large" color="#bb86fc" />
              </View>

              <View style={styles.bottomContainer}>
                <View style={styles.progressBarBackground}>
                  <Animated.View style={[styles.progressBarFill, { width: progressBarWidth }]} />
                </View>
                <DotsAnimation />
              </View>
            </View>
          </LinearGradient>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#151020',
  },
  loaderContainer: {
    flex: 1,
  },
  contentWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 60,
  },
  logoContainer: {
    alignItems: 'center',
    marginTop: 60,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  titlePrimary: {
    fontSize: 48,
    fontWeight: 'bold', 
    color: '#f8f9fa',
    letterSpacing: 0.5,
  },
  titleSecondary: {
    fontSize: 48, 
    fontWeight: 'bold',
    color: '#bb86fc',
  },
  subtitleBrand: {
    fontSize: 14,
    color: '#9fa8da',
    letterSpacing: 2,
    marginTop: 5,
    textTransform: 'uppercase',
  },
  spinnerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomContainer: {
    alignItems: 'center',
    width: '100%',
  },
  progressBarBackground: {
    width: '60%',
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 20,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#bb86fc',
    borderRadius: 2,
  },
  loadingTextWrapper: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    width: 200,
  },
  loadingText: {
    fontSize: 16,
    color: '#7f8c8d',
    fontWeight: '600',
  },
  loadingDots: {
    fontSize: 16,
    color: '#7f8c8d',
    fontWeight: '600',
    width: 20,
  },
});