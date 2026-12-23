import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

export default function Login() {
  const [showPass, setShowPass] = useState(false);
  return (
    <LinearGradient colors={['#0a241a', '#04120c', '#020a06']} locations={[0, 0.55, 1]} style={styles.container}>
      <Image source={require('../../assets/humo.png')} style={styles.smoke} resizeMode="cover" />
      <View style={styles.content}>
        <View style={styles.logoMark}>
          <View style={styles.logoOuter} />
          <View style={styles.logoInner} />
          <View style={styles.logoDot} />
        </View>
        <View style={styles.brandRow}>
          <Text style={styles.titlePrimary}>Cobri</Text>
          <Text style={styles.titleSecondary}>x</Text>
        </View>
        <Text style={styles.welcome}>Bienvenido de nuevo</Text>
        <Text style={styles.subtitle}>Ingresá para seguir gestionando tus cobranzas</Text>

        <Pressable style={styles.googleBtn}>
          <Text style={styles.googleG}>G</Text>
          <Text style={styles.googleText}>Continuar con Google</Text>
        </Pressable>

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>o con tu mail</Text>
          <View style={styles.dividerLine} />
        </View>

        <View style={styles.inputBox}>
          <Text style={styles.inputIcon}>✉</Text>
          <TextInput style={styles.input} placeholder="Correo electrónico" placeholderTextColor="#6b8578" keyboardType="email-address" autoCapitalize="none" />
        </View>
        <View style={styles.inputBox}>
          <Text style={styles.inputIcon}>🔒</Text>
          <TextInput style={styles.input} placeholder="Contraseña" placeholderTextColor="#6b8578" secureTextEntry={!showPass} />
          <Pressable onPress={() => setShowPass(!showPass)}>
            <Text style={styles.eye}>{showPass ? 'Ocultar' : 'Ver'}</Text>
          </Pressable>
        </View>

        <Pressable style={styles.forgotWrap}>
          <Text style={styles.forgot}>¿Olvidaste tu contraseña?</Text>
        </Pressable>

        <Pressable style={styles.loginBtn}>
          <Text style={styles.loginText}>Ingresar</Text>
        </Pressable>

        <View style={styles.registerRow}>
          <Text style={styles.registerText}>¿No tenés cuenta? </Text>
          <Pressable><Text style={styles.registerLink}>Crear cuenta</Text></Pressable>
        </View>
      </View>
      <Text style={styles.version}>VERSIÓN 2.0.0</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  smoke: { position: 'absolute', width: '100%', height: '100%', opacity: 0.9 },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, width: '100%', maxWidth: 440, alignSelf: 'center' },
  logoMark: { width: 84, height: 84, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  logoOuter: { position: 'absolute', width: 80, height: 80, borderRadius: 40, borderWidth: 11, borderColor: '#10b981', borderRightColor: 'transparent', transform: [{ rotate: '38deg' }], shadowColor: '#10b981', shadowOpacity: 0.55, shadowRadius: 16, shadowOffset: { width: 0, height: 0 } },
  logoInner: { position: 'absolute', width: 44, height: 44, borderRadius: 22, borderWidth: 7, borderColor: '#22c55e', borderRightColor: 'transparent', transform: [{ rotate: '38deg' }], opacity: 0.9 },
  logoDot: { position: 'absolute', right: 4, top: 16, width: 11, height: 11, borderRadius: 6, backgroundColor: '#6ee7b7', shadowColor: '#22c55e', shadowOpacity: 0.9, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } },
  brandRow: { flexDirection: 'row', alignItems: 'baseline' },
  titlePrimary: { fontSize: 40, fontWeight: '800', color: '#f8f9fa', letterSpacing: -1 },
  titleSecondary: { fontSize: 40, fontWeight: '800', color: '#10b981', letterSpacing: -1 },
  welcome: { fontSize: 20, fontWeight: '700', color: '#e7f2ec', marginTop: 22 },
  subtitle: { fontSize: 14, color: '#8fa89c', marginTop: 6, marginBottom: 30, textAlign: 'center' },
  googleBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff', borderRadius: 14, paddingVertical: 15, width: '100%', gap: 12 },
  googleG: { fontSize: 20, fontWeight: '800', color: '#4285f4' },
  googleText: { fontSize: 16, fontWeight: '700', color: '#1f2937' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', width: '100%', marginVertical: 24 },
  dividerLine: { flex: 1, height: 1, backgroundColor: 'rgba(167, 243, 208, 0.18)' },
  dividerText: { color: '#7d968a', fontSize: 13, marginHorizontal: 14 },
  inputBox: { flexDirection: 'row', alignItems: 'center', width: '100%', backgroundColor: 'rgba(255, 255, 255, 0.05)', borderWidth: 1, borderColor: 'rgba(167, 243, 208, 0.16)', borderRadius: 14, paddingHorizontal: 16, marginBottom: 14 },
  inputIcon: { fontSize: 16, marginRight: 12, color: '#34d399' },
  input: { flex: 1, color: '#f8f9fa', fontSize: 16, paddingVertical: 16, outlineStyle: 'none' } as any,
  eye: { fontSize: 14, color: '#34d399', fontWeight: '700' },
  forgotWrap: { alignSelf: 'flex-end', marginBottom: 22 },
  forgot: { color: '#34d399', fontSize: 14, fontWeight: '600' },
  loginBtn: { width: '100%', backgroundColor: '#10b981', borderRadius: 14, paddingVertical: 16, alignItems: 'center', shadowColor: '#10b981', shadowOpacity: 0.5, shadowRadius: 16, shadowOffset: { width: 0, height: 0 } },
  loginText: { color: '#04120c', fontSize: 17, fontWeight: '800' },
  registerRow: { flexDirection: 'row', marginTop: 26 },
  registerText: { color: '#8fa89c', fontSize: 14 },
  registerLink: { color: '#34d399', fontSize: 14, fontWeight: '700' },
  version: { position: 'absolute', bottom: 34, alignSelf: 'center', fontSize: 12, color: '#7d968a', letterSpacing: 4, fontWeight: '600' },
});

