import { Image, StyleSheet, View } from 'react-native';

export default function AppBackground() {
  return (
    <View style={styles.base} pointerEvents="none">
      <Image
        source={require('../../assets/humo.png')}
        style={styles.smoke}
        resizeMode="cover"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#04120c',
  },
  smoke: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    opacity: 1,
  },
});
