import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ConfiguracionScreen() {
  const router = useRouter();
  const [perfilNombre, setPerfilNombre] = useState('');

  // Estados para controlar los modales personalizados
  const [modalAvisoVisible, setModalAvisoVisible] = useState(false);
  const [tituloAviso, setTituloAviso] = useState('');
  const [mensajeAviso, setMensajeAviso] = useState('');
  const [callbackAviso, setCallbackAviso] = useState<(() => void) | null>(null);

  const [modalConfirmacionVisible, setModalConfirmacionVisible] = useState(false);
  const [tituloConfirmacion, setTituloConfirmacion] = useState('');
  const [mensajeConfirmacion, setMensajeConfirmacion] = useState('');
  const [accionConfirmacion, setAccionConfirmacion] = useState<(() => void) | null>(null);

  const mostrarAlerta = (titulo: string, mensaje: string, onOk?: () => void) => {
    setTituloAviso(titulo);
    setMensajeAviso(mensaje);
    setCallbackAviso(() => onOk || null);
    setModalAvisoVisible(true);
  };

  const mostrarConfirmacion = (titulo: string, mensaje: string, onConfirm: () => void) => {
    setTituloConfirmacion(titulo);
    setMensajeConfirmacion(mensaje);
    setAccionConfirmacion(() => onConfirm);
    setModalConfirmacionVisible(true);
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      // Sincronizado con la clave correcta del perfil único
      const data = await AsyncStorage.getItem('@cobriflex_perfil_unico');
      if (data) {
        const perfil = JSON.parse(data);
        if (perfil.nombre) {
          setPerfilNombre(perfil.nombre);
        }
      }
    } catch (error) {
      console.log('Error al cargar perfil en configuración');
    }
  };

  const eliminarPerfil = async () => {
    mostrarConfirmacion(
      'Eliminar Perfil',
      '¿Estás seguro de que querés borrar el perfil, las zonas y todo el historial de jornadas? Esta acción no se puede deshacer.',
      async () => {
        try {
          // Limpiamos tanto el perfil único como el historial de jornadas para reiniciar por completo la app
          await AsyncStorage.multiRemove([
            '@cobriflex_perfil_unico',
            '@cobriflex_historial_jornadas'
          ]);
          
          mostrarAlerta('Perfil eliminado', 'Volviendo al inicio...', () => {
            router.replace('/');
          });
        } catch (error) {
          mostrarAlerta('Error', 'No se pudo eliminar el perfil.');
        }
      }
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom', 'left', 'right']}>
      {/* HEADER */}
      <View style={styles.headerContainer}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton} activeOpacity={0.7}>
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.screenTitle}>Configuración</Text>
      </View>

      <View style={styles.contentContainer}>
        {perfilNombre ? (
          <View style={styles.activeProfileCard}>
            <Text style={styles.activeProfileLabel}>Perfil Activo</Text>
            <Text style={styles.activeProfileName}>{perfilNombre}</Text>
          </View>
        ) : null}

        <View style={styles.menuContainer}>
          {/* BOTÓN EDITAR PERFIL */}
          <TouchableOpacity 
            style={styles.menuButton} 
            onPress={() => router.push('/editar-perfil')}
            activeOpacity={0.8}
          >
            <Text style={styles.menuButtonEmoji}>✏️</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuButtonText}>Editar Perfil</Text>
              <Text style={styles.menuButtonSub}>Modificar tarifas, conceptos y nombres</Text>
            </View>
            <Text style={styles.menuArrow}>›</Text>
          </TouchableOpacity>

          {/* BOTÓN ELIMINAR PERFIL */}
          <TouchableOpacity 
            style={[styles.menuButton, styles.deleteButton]} 
            onPress={eliminarPerfil}
            activeOpacity={0.8}
          >
            <Text style={styles.menuButtonEmoji}>🗑️</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.deleteButtonText}>Eliminar Perfil</Text>
              <Text style={styles.deleteButtonSub}>Borra datos, zonas e historiales</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* MODAL PERSONALIZADO DE AVISO (ÉXITO / INFO) */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalAvisoVisible}
        onRequestClose={() => setModalAvisoVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalIconContainer}>
              <Text style={styles.modalIconText}>✨</Text>
            </View>
            <Text style={styles.modalTitle}>{tituloAviso}</Text>
            <Text style={styles.modalMessage}>{mensajeAviso}</Text>

            <TouchableOpacity 
              style={styles.modalButtonPrimary} 
              onPress={() => {
                setModalAvisoVisible(false);
                if (callbackAviso) callbackAviso();
              }} 
              activeOpacity={0.85}
            >
              <Text style={styles.modalButtonPrimaryText}>Aceptar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL PERSONALIZADO DE CONFIRMACIÓN (ELIMINAR PERFIL) */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalConfirmacionVisible}
        onRequestClose={() => setModalConfirmacionVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={[styles.modalIconContainer, { borderColor: '#ff5252', backgroundColor: '#3b2b2b' }]}>
              <Text style={styles.modalIconText}>⚠️</Text>
            </View>
            <Text style={styles.modalTitle}>{tituloConfirmacion}</Text>
            <Text style={styles.modalMessage}>{mensajeConfirmacion}</Text>

            <View style={styles.modalButtonsRow}>
              <TouchableOpacity 
                style={[styles.modalButtonOption, styles.cancelButtonOption]} 
                onPress={() => setModalConfirmacionVisible(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.modalButtonOption, styles.deleteButtonOption]} 
                onPress={() => {
                  setModalConfirmacionVisible(false);
                  if (accionConfirmacion) accionConfirmacion();
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.deleteButtonOptionText}>Sí, eliminar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#0f0c1b' 
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#1d1530',
  },
  backButton: {
    marginRight: 14,
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#1b132d',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2d204a',
  },
  backButtonText: { color: '#bb86fc', fontSize: 20, fontWeight: 'bold' },
  screenTitle: { fontSize: 22, fontWeight: 'bold', color: '#f8f9fa' },

  contentContainer: {
    flex: 1,
    padding: 20,
  },
  activeProfileCard: {
    backgroundColor: '#161026',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#251b3d',
  },
  activeProfileLabel: {
    fontSize: 11,
    color: '#8c95c8',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  activeProfileName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  menuContainer: { 
    gap: 14 
  },
  menuButton: { 
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161026', 
    padding: 16, 
    borderRadius: 16, 
    borderWidth: 1, 
    borderColor: '#251b3d',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
  menuButtonEmoji: {
    fontSize: 22,
    marginRight: 14,
  },
  menuButtonText: { 
    color: '#ffffff', 
    fontSize: 16, 
    fontWeight: '600',
    marginBottom: 2,
  },
  menuButtonSub: {
    color: '#8c95c8',
    fontSize: 12,
  },
  menuArrow: {
    color: '#8c95c8',
    fontSize: 22,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  deleteButton: { 
    backgroundColor: 'rgba(255, 82, 82, 0.08)', 
    borderColor: 'rgba(255, 82, 82, 0.25)',
    marginTop: 10 
  },
  deleteButtonText: { 
    color: '#ff8a80', 
    fontSize: 16, 
    fontWeight: '600',
    marginBottom: 2,
  },
  deleteButtonSub: {
    color: 'rgba(255, 138, 128, 0.7)',
    fontSize: 12,
  },

  // Estilos de los Modales Personalizados
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  modalContent: {
    backgroundColor: '#161026',
    borderRadius: 22,
    padding: 24,
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#3b2b5a',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 6
  },
  modalIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#2d204a',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#bb86fc'
  },
  modalIconText: {
    fontSize: 20
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#f8f9fa',
    marginBottom: 8,
    textAlign: 'center'
  },
  modalMessage: {
    fontSize: 14,
    color: '#8c95c8',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20
  },
  modalButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%'
  },
  modalButtonOption: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center'
  },
  cancelButtonOption: {
    backgroundColor: '#0f0c1b',
    borderWidth: 1,
    borderColor: '#3b2b5a'
  },
  cancelButtonText: {
    color: '#8c95c8',
    fontWeight: 'bold',
    fontSize: 14
  },
  deleteButtonOption: {
    backgroundColor: '#ff5252'
  },
  deleteButtonOptionText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14
  },
  modalButtonPrimary: {
    backgroundColor: '#bb86fc',
    borderRadius: 12,
    paddingVertical: 13,
    width: '100%',
    alignItems: 'center'
  },
  modalButtonPrimaryText: {
    color: '#0f0c1b',
    fontWeight: 'bold',
    fontSize: 15
  }
});