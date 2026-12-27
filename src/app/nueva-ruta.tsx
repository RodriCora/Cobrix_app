import AppHeader from '../components/AppHeader';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type ConceptoTipo = 'suma' | 'resta' | 'porcentaje';

interface ConceptoConfig {
  id: string;
  label: string;
  tipo: ConceptoTipo;
  desc: string;
}

interface ZonaConfig {
  nombre: string;
  valores: Record<string, string | boolean>;
  conceptosActivos: Record<string, boolean>;
}

interface CantidadesPorZona {
  [zonaIndex: number]: Record<string, string>;
}

interface ItemDesglose {
  id: string;
  label: string;
  cantidad: number;
  valorTarifa: number;
  subtotal: number;
  tipo: ConceptoTipo;
}

interface DatosJornada {
  subtotalSuma: number;
  totalRestas: number;
  porcentajeDescuento: number;
  descuentoMonto: number;
  totalFinal: number;
  itemsDesglose: ItemDesglose[];
}

const STORAGE_KEYS = {
  PERFIL: '@cobriflex_perfil_unico',
  HISTORIAL: '@cobriflex_historial_jornadas',
} as const;

const CONCEPTOS_BASE: ConceptoConfig[] = [
  {
    id: 'paquete',
    label: '📦 Paquete',
    tipo: 'suma',
    desc: 'Tarifa',
  },
  {
    id: 'hora',
    label: '⏱️ Hora',
    tipo: 'suma',
    desc: 'Tarifa',
  },
  {
    id: 'kilometro',
    label: '📍 Kilómetro',
    tipo: 'suma',
    desc: 'Tarifa',
  },
  {
    id: 'combustible',
    label: '⛽ Combustible',
    tipo: 'resta',
    desc: 'Gasto',
  },
  {
    id: 'peaje',
    label: 'Peaje',
    tipo: 'resta',
    desc: 'Gasto',
  },
  {
    id: 'gastos_extra',
    label: 'Gastos extra',
    tipo: 'resta',
    desc: 'Gasto',
  },
  {
    id: 'descuento_porcentaje',
    label: '📉 Descuento (%)',
    tipo: 'porcentaje',
    desc: 'Descuento sobre el total',
  },
];

const ZONAS_DEFAULT: ZonaConfig[] = [
  {
    nombre: 'Zona Principal',
    valores: {
      paquete: '2',
      tarjeta: '0',
      movistar: '0',
      combustible: '0',
      descuento_porcentaje: '10',
    },
    conceptosActivos: {
      paquete: true,
      tarjeta: true,
      movistar: true,
      combustible: true,
      descuento_porcentaje: true,
    },
  },
  {
    nombre: 'Zona 2',
    valores: {
      paquete: '3',
      tarjeta: '0',
      movistar: '0',
      combustible: '0',
      descuento_porcentaje: '5',
    },
    conceptosActivos: {
      paquete: true,
      tarjeta: true,
      movistar: true,
      combustible: true,
      descuento_porcentaje: true,
    },
  },
];

const toNumber = (value: unknown): number => {
  const parsed = Number.parseFloat(
    String(value ?? '0').replace(',', '.')
  );

  return Number.isFinite(parsed) ? parsed : 0;
};

const formatMoney = (value: number): string => {
  return `$${Math.round(value).toLocaleString('es-AR')}`;
};

const normalizarConceptos = (
  personalizados: unknown
): ConceptoConfig[] => {
  const conceptosPorId = new Map<string, ConceptoConfig>();

  CONCEPTOS_BASE.forEach((concepto) => {
    conceptosPorId.set(concepto.id, concepto);
  });

  if (Array.isArray(personalizados)) {
    personalizados.forEach((item) => {
      if (!item || typeof item !== 'object') return;

      const concepto = item as Partial<ConceptoConfig>;

      if (
        typeof concepto.id !== 'string' ||
        typeof concepto.label !== 'string' ||
        !['suma', 'resta', 'porcentaje'].includes(
          concepto.tipo as string
        )
      ) {
        return;
      }

      conceptosPorId.set(concepto.id, {
        id: concepto.id,
        label: concepto.label,
        tipo: concepto.tipo as ConceptoTipo,
        desc: concepto.desc ?? 'Tarifa',
      });
    });
  }

  return Array.from(conceptosPorId.values()).filter((c) => ['paquete','hora','kilometro','combustible','peaje','gastos_extra','descuento_porcentaje'].includes(c.id));
};

const crearCantidadesIniciales = (
  cantidadZonas: number
): CantidadesPorZona => {
  const resultado: CantidadesPorZona = {};

  for (let index = 0; index < cantidadZonas; index++) {
    resultado[index] = {};
  }

  return resultado;
};

let cacheNueva: any = null;

export default function NuevaJornadaScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [nombrePerfil, setNombrePerfil] = useState(cacheNueva?.nombrePerfil ?? 'Mi Negocio');
  const [zonas, setZonas] = useState<ZonaConfig[]>(cacheNueva?.zonas ?? []);
  const [conceptos, setConceptos] =
    useState<ConceptoConfig[]>(cacheNueva?.conceptos ?? CONCEPTOS_BASE);

  const [zonaActivaIndex, setZonaActivaIndex] = useState(0);

  const [cantidadesPorZona, setCantidadesPorZona] =
    useState<CantidadesPorZona>({});

  const [cargando, setCargando] = useState(!cacheNueva);
  useEffect(() => { if (!cargando) cacheNueva = { nombrePerfil, zonas, conceptos }; }, [cargando, nombrePerfil, zonas, conceptos]);

  const [modalTicketVisible, setModalTicketVisible] =
    useState(false);

  const [modalAvisoVisible, setModalAvisoVisible] =
    useState(false);

  const [tituloAviso, setTituloAviso] = useState('');
  const [mensajeAviso, setMensajeAviso] = useState('');

  /*
   * IMPORTANTE:
   * Ya no guardamos funciones/callbacks dentro de useState.
   *
   * Este estado simplemente indica si después de cerrar
   * el aviso debemos volver a la pantalla anterior.
   */
  const [volverDespuesDelAviso, setVolverDespuesDelAviso] =
    useState(false);

  /*
   * ============================================================
   * CARGA DE CONFIGURACIÓN
   * ============================================================
   */

  const cargarPerfilYZonas = useCallback(async () => {
    try {
      const perfilGuardado = await AsyncStorage.getItem(
        STORAGE_KEYS.PERFIL
      );

      if (!perfilGuardado) {
        setZonas(ZONAS_DEFAULT);
        setConceptos(CONCEPTOS_BASE);
        setCantidadesPorZona(
          crearCantidadesIniciales(ZONAS_DEFAULT.length)
        );
        return;
      }

      let data: any;

      try {
        data = JSON.parse(perfilGuardado);
      } catch {
        throw new Error('Configuración del perfil inválida');
      }

      if (
        typeof data?.nombre === 'string' &&
        data.nombre.trim()
      ) {
        setNombrePerfil(data.nombre.trim());
      }

      setConceptos(
        normalizarConceptos(data?.conceptosPersonalizados)
      );

      const zonasGuardadas = Array.isArray(data?.zonas)
        ? data.zonas
        : [];

      if (zonasGuardadas.length > 0) {
        const zonasValidas: ZonaConfig[] =
          zonasGuardadas
            .filter(
              (zona: any) =>
                zona &&
                typeof zona.nombre === 'string'
            )
            .map((zona: any) => ({
              nombre: zona.nombre,
              valores:
                zona.valores &&
                  typeof zona.valores === 'object'
                  ? zona.valores
                  : {},
              conceptosActivos:
                zona.conceptosActivos &&
                  typeof zona.conceptosActivos === 'object'
                  ? zona.conceptosActivos
                  : {},
            }));

        if (zonasValidas.length > 0) {
          setZonas(zonasValidas);
          setZonaActivaIndex(0);
          setCantidadesPorZona((prev) =>
            Object.keys(prev).length > 0
              ? prev
              : crearCantidadesIniciales(zonasValidas.length)
          );
        } else {
          setZonas(ZONAS_DEFAULT);
          setCantidadesPorZona(
            crearCantidadesIniciales(
              ZONAS_DEFAULT.length
            )
          );
        }
      } else {
        setZonas(ZONAS_DEFAULT);
        setCantidadesPorZona(
          crearCantidadesIniciales(ZONAS_DEFAULT.length)
        );
      }
    } catch (error) {
      console.error(
        'Error cargando perfil y zonas:',
        error
      );

      setZonas(ZONAS_DEFAULT);
      setConceptos(CONCEPTOS_BASE);
      setCantidadesPorZona(
        crearCantidadesIniciales(ZONAS_DEFAULT.length)
      );

      setTituloAviso('Error');
      setMensajeAviso(
        'No se pudo cargar la configuración. Se utilizará una configuración predeterminada.'
      );
      setVolverDespuesDelAviso(false);
      setModalAvisoVisible(true);
    } finally {
      setCargando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      cargarPerfilYZonas();
    }, [cargarPerfilYZonas])
  );

  /*
   * ============================================================
   * ALERTAS
   * ============================================================
   */

  const mostrarAlerta = useCallback(
    (
      titulo: string,
      mensaje: string,
      volver = false
    ) => {
      setTituloAviso(titulo);
      setMensajeAviso(mensaje);
      setVolverDespuesDelAviso(volver);
      setModalAvisoVisible(true);
      if (volver) {
        setTimeout(() => {
          setModalAvisoVisible(false);
          setVolverDespuesDelAviso(false);
          router.replace('/');
        }, 2000);
      }
    },
    []
  );

  const cerrarAlerta = useCallback(() => {
    const debeVolver = volverDespuesDelAviso;

    setModalAvisoVisible(false);
    setVolverDespuesDelAviso(false);

    /*
     * La navegación ocurre después de cerrar el modal
     * y no mediante una función almacenada en estado.
     */
    if (debeVolver) {
      setTimeout(() => {
        router.replace('/');
      }, 0);
    }
  }, [volverDespuesDelAviso, router]);

  useEffect(() => { if (modalAvisoVisible && volverDespuesDelAviso) { const t = setTimeout(cerrarAlerta, 2000); return () => clearTimeout(t); } }, [modalAvisoVisible, volverDespuesDelAviso, cerrarAlerta]);

  /*
   * ============================================================
   * ZONA ACTUAL
   * ============================================================
   */

  const zonaActual = zonas[zonaActivaIndex];

  const cantidadesActuales =
    cantidadesPorZona[zonaActivaIndex] ?? {};

  /*
   * ============================================================
   * INPUTS
   * ============================================================
   */

  const handleCantidadChange = useCallback(
    (conceptoId: string, texto: string) => {
      const limpio = texto
        .replace(/[^0-9.,]/g, '')
        .replace(',', '.');

      setCantidadesPorZona((prev) => ({
        ...prev,
        [zonaActivaIndex]: {
          ...(prev[zonaActivaIndex] ?? {}),
          [conceptoId]: limpio,
        },
      }));
    },
    [zonaActivaIndex]
  );

  const cambiarZona = useCallback((index: number) => {
    setZonaActivaIndex(index);
  }, []);

  /*
   * ============================================================
   * CÁLCULO DEL TICKET
   * ============================================================
   */

  const datosCalculados = useMemo<DatosJornada>(() => {
    if (!zonaActual) {
      return {
        subtotalSuma: 0,
        totalRestas: 0,
        porcentajeDescuento: 0,
        descuentoMonto: 0,
        totalFinal: 0,
        itemsDesglose: [],
      };
    }

    let subtotalSuma = 0;
    let totalRestas = 0;
    let porcentajeDescuento = 0;
    let montoCombustible = 0;
    let incluirCombustible = false;

    const itemsDesglose: ItemDesglose[] = [];

    conceptos.forEach((concepto) => {
      const activo =
        zonaActual.conceptosActivos?.[concepto.id];

      if (!activo) return;

      const tarifa = toNumber(
        zonaActual.valores?.[concepto.id]
      );

      if (concepto.tipo === 'porcentaje') {
        porcentajeDescuento = Math.max(
          0,
          Math.min(100, tarifa)
        );
        incluirCombustible =
          !!zonaActual.valores?.[
          `${concepto.id}_incluirCombustible`
          ];

        if (porcentajeDescuento > 0) {
          itemsDesglose.push({
            id: concepto.id,
            label: concepto.label,
            cantidad: porcentajeDescuento,
            valorTarifa: 0,
            subtotal: 0,
            tipo: 'porcentaje',
          });
        }

        return;
      }

      const cantidad = toNumber(
        cantidadesActuales[concepto.id]
      );

      if (cantidad <= 0) return;

      const esCombustible =
        (concepto.id === 'combustible' || concepto.id === 'peaje' || concepto.id === 'gastos_extra');

      const subtotal = esCombustible
        ? cantidad
        : tarifa * cantidad;

      if (concepto.id === 'combustible') {
        montoCombustible = subtotal;
      }

      if (concepto.tipo === 'suma') {
        subtotalSuma += subtotal;

        itemsDesglose.push({
          id: concepto.id,
          label: concepto.label,
          cantidad,
          valorTarifa: tarifa,
          subtotal,
          tipo: 'suma',
        });

        return;
      }

      if (concepto.tipo === 'resta') {
        totalRestas += subtotal;

        itemsDesglose.push({
          id: concepto.id,
          label: concepto.label,
          cantidad,
          valorTarifa: tarifa,
          subtotal,
          tipo: 'resta',
        });
      }
    });

    const subtotalConRestas = Math.max(
      0,
      subtotalSuma - totalRestas
    );

    const baseDescuento = incluirCombustible ? subtotalConRestas : subtotalSuma;

    const descuentoMonto =
      (baseDescuento * porcentajeDescuento) / 100;

    const totalFinal = Math.max(
      0,
      subtotalConRestas - descuentoMonto
    );

    return {
      subtotalSuma,
      totalRestas,
      porcentajeDescuento,
      descuentoMonto,
      totalFinal,
      itemsDesglose,
    };
  }, [
    zonaActual,
    conceptos,
    cantidadesActuales,
  ]);

  /*
   * ============================================================
   * CONFIRMAR
   * ============================================================
   */

  const confirmarGuardado = useCallback(() => {
    if (datosCalculados.totalFinal <= 0) {
      mostrarAlerta(
        'Jornada vacía',
        'Cargá al menos una cantidad antes de confirmar la jornada.'
      );
      return;
    }

    setModalTicketVisible(true);
  }, [
    datosCalculados.totalFinal,
    mostrarAlerta,
  ]);

  /*
   * ============================================================
   * GUARDAR
   * ============================================================
   */

  const ejecutarGuardadoFinal = useCallback(async () => {
    if (!zonaActual) return;

    try {

      const cantidades = {
        ...(cantidadesPorZona[zonaActivaIndex] ?? {}),
      };

      const nuevaJornadaData = {
        id: `jornada_${Date.now()}_${Math.random()
          .toString(36)
          .slice(2, 8)}`,

        fecha: new Date().toISOString(),

        perfil: nombrePerfil,

        zona: zonaActual.nombre,

        cantidades,

        zonaSnapshot: {
          nombre: zonaActual.nombre,
          valores: {
            ...(zonaActual.valores ?? {}),
          },
          conceptosActivos: {
            ...(zonaActual.conceptosActivos ?? {}),
          },
        },

        conceptosSnapshot: conceptos.map(
          (concepto) => ({
            id: concepto.id,
            label: concepto.label,
            tipo: concepto.tipo,
            desc: concepto.desc,
          })
        ),

        itemsDesglose:
          datosCalculados.itemsDesglose.map(
            (item) => ({
              ...item,
            })
          ),

        subtotalSuma:
          datosCalculados.subtotalSuma,

        totalRestas:
          datosCalculados.totalRestas,

        porcentajeDescuento:
          datosCalculados.porcentajeDescuento,

        descuentoMonto:
          datosCalculados.descuentoMonto,

        totalFinal:
          datosCalculados.totalFinal,
      };

      const historialAnterior =
        await AsyncStorage.getItem(
          STORAGE_KEYS.HISTORIAL
        );

      let historial: any[] = [];

      if (historialAnterior) {
        try {
          const parsed = JSON.parse(
            historialAnterior
          );

          if (Array.isArray(parsed)) {
            historial = parsed;
          }
        } catch {
          historial = [];
        }
      }

      historial.unshift(nuevaJornadaData);

      await AsyncStorage.setItem(
        STORAGE_KEYS.HISTORIAL,
        JSON.stringify(historial)
      );

      /*
       * NO navegamos acá.
       *
       * Primero mostramos el aviso.
       * cerrarAlerta() será quien navegue después.
       */
      setModalTicketVisible(false);
      mostrarAlerta(
        '¡Jornada guardada!',
        `Se guardó correctamente por ${formatMoney(
          datosCalculados.totalFinal
        )}.`,
        true
      );
    } catch (error) {
      console.error(
        'Error guardando jornada:',
        error
      );

      mostrarAlerta(
        'Error',
        'No se pudo guardar la jornada. Intentá nuevamente.'
      );
    }
  }, [
    zonaActual,
    cantidadesPorZona,
    zonaActivaIndex,
    nombrePerfil,
    conceptos,
    datosCalculados,
    mostrarAlerta,
  ]);

  /*
   * ============================================================
   * LOADING
   * ============================================================
   */

  if (cargando) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator
          size="large"
          color="#12c07a"
        />

        <Text style={styles.loadingText}>
          Cargando configuración...
        </Text>
      </View>
    );
  }

  /*
   * ============================================================
   * RENDER
   * ============================================================
   */

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      
      <AppHeader />
      <View style={styles.headerContainer}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
            activeOpacity={0.7}
          >
            <Ionicons name='chevron-back' size={22} color='#f8f9fa' />
          </TouchableOpacity>

          <View style={styles.headerTitleContainer}>
            <Text style={styles.screenTitle}>
              Nueva Jornada
            </Text>

            <Text style={styles.headerSubtitle}>
              {nombrePerfil}
            </Text>
          </View>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={
          Platform.OS === 'ios'
            ? 'padding'
            : undefined
        }
      >
        <ScrollView
          style={styles.scrollContainer}
          contentContainerStyle={
            styles.scrollContent
          }
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* ZONAS */}

          {zonas.length > 1 && (
            <View style={styles.zonasContainer}>
              {zonas.map((zona, index) => (
                <TouchableOpacity
                  key={`zona-${index}-${zona.nombre}`}
                  style={[
                    styles.zonaButton,
                    zonaActivaIndex === index &&
                    styles.zonaButtonActive,
                  ]}
                  onPress={() =>
                    cambiarZona(index)
                  }
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.zonaButtonText,
                      zonaActivaIndex ===
                      index &&
                      styles.zonaButtonTextActive,
                    ]}
                  >
                    {zona.nombre}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* CONCEPTOS */}

          {zonaActual && (
            <View>
              {conceptos.map((concepto) => {
                const activo =
                  zonaActual.conceptosActivos?.[
                  concepto.id
                  ];

                if (!activo) return null;

                const tarifa = toNumber(
                  zonaActual.valores?.[
                  concepto.id
                  ]
                );

                const esPorcentaje =
                  concepto.tipo ===
                  'porcentaje';

                const esCombustible =
                  (concepto.id === 'combustible' || concepto.id === 'peaje' || concepto.id === 'gastos_extra');

                return (
                  <View
                    key={`concepto-${concepto.id}`}
                    style={styles.conceptCard}
                  >
                    <View
                      style={styles.conceptInfo}
                    >
                      <Text
                        style={
                          styles.conceptLabel
                        }
                      >
                        {concepto.label}
                      </Text>

                      <Text
                        style={
                          styles.conceptTarifa
                        }
                      >
                        {esPorcentaje
                          ? `${tarifa}%`
                          : esCombustible
                            ? 'Monto en $'
                            : `${formatMoney(
                              tarifa
                            )} por unidad`}
                      </Text>
                    </View>

                    {esPorcentaje ? (
                      <View
                        style={
                          styles.valorFijoContainer
                        }
                      >
                        <Text
                          style={
                            styles.valorFijoText
                          }
                        >
                          {tarifa}%
                        </Text>
                      </View>
                    ) : (
                      <>
                      {!esCombustible && (
                        <TouchableOpacity style={styles.stepperBtn} activeOpacity={0.7} onPress={() => { const v = parseFloat(String(cantidadesActuales[concepto.id] ?? '0').replace(',', '.')) || 0; handleCantidadChange(concepto.id, String(Math.max(0, v - 1))); }}>
                          <Text style={styles.stepperText}>-</Text>
                        </TouchableOpacity>
                      )}
                      <TextInput
                        style={
                          styles.cantidadInput
                        }
                        value={
                          cantidadesActuales[
                          concepto.id
                          ] || '0'
                        }
                        onChangeText={(text) =>
                          handleCantidadChange(
                            concepto.id,
                            text
                          )
                        }
                        keyboardType="decimal-pad"
                        selectTextOnFocus
                        placeholder="0"
                        placeholderTextColor="#555"
                      />
                      {!esCombustible && (
                        <TouchableOpacity style={styles.stepperBtn} activeOpacity={0.7} onPress={() => { const v = parseFloat(String(cantidadesActuales[concepto.id] ?? '0').replace(',', '.')) || 0; handleCantidadChange(concepto.id, String(v + 1)); }}>
                          <Text style={styles.stepperText}>+</Text>
                        </TouchableOpacity>
                      )}
                      </>
                    )}
                  </View>
                );
              })}
            </View>
          )}

          {/* RESUMEN */}

          <View style={styles.resumenCard}>
            <Text style={styles.resumenTitle}>
              Resumen
            </Text>

            <View style={styles.resumenRow}>
              <Text style={styles.resumenLabel}>
                Subtotal
              </Text>

              <Text style={styles.resumenValue}>
                {formatMoney(
                  datosCalculados.subtotalSuma
                )}
              </Text>
            </View>

            {datosCalculados.totalRestas >
              0 && (
                <View style={styles.resumenRow}>
                  <Text style={styles.resumenLabel}>
                    Gastos
                  </Text>

                  <Text
                    style={[
                      styles.resumenValue,
                      styles.restasText,
                    ]}
                  >
                    -{formatMoney(
                      datosCalculados.totalRestas
                    )}
                  </Text>
                </View>
              )}

            {datosCalculados.descuentoMonto >
              0 && (
                <View style={styles.resumenRow}>
                  <Text style={styles.resumenLabel}>
                    Descuento (
                    {
                      datosCalculados.porcentajeDescuento
                    }
                    %)
                  </Text>

                  <Text
                    style={[
                      styles.resumenValue,
                      styles.descuentoText,
                    ]}
                  >
                    -{formatMoney(
                      datosCalculados.descuentoMonto
                    )}
                  </Text>
                </View>
              )}

            <View
              style={styles.totalDivider}
            />

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>
                TOTAL
              </Text>

              <Text style={styles.totalValue}>
                {formatMoney(
                  datosCalculados.totalFinal
                )}
              </Text>
            </View>
          </View>

          </ScrollView>

        <View style={[styles.footerBar, { paddingBottom: insets.bottom + 12 }]}>
          <View>
            <Text style={styles.totalLabel}>TOTAL</Text>
            <Text style={styles.footerTotal}>
              {formatMoney(datosCalculados.totalFinal)}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.confirmButton}
            onPress={confirmarGuardado}
            activeOpacity={0.85}
          >
            <Text style={styles.confirmButtonText}>
              Confirmar Jornada
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* ======================================================
          MODAL TICKET
      ====================================================== */}

      {modalTicketVisible && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999, elevation: 999, backgroundColor: '#000000' }}>
        <View style={styles.modalOverlay}>

<View style={{ position: 'absolute', width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.25)' }} pointerEvents='none' />
          <View style={styles.ticketCard}><Image source={require('../../assets/humo-transparente.png')} style={{ position: 'absolute', bottom: -330, left: -170, width: 260, height: 460, opacity: 0.75, transform: [{ rotate: '20deg' }] }} resizeMode='contain' {...({ pointerEvents: 'none' } as any)} /><Image source={require('../../assets/humo-transparente.png')} style={{ position: 'absolute', top: -310, right: -150, width: 260, height: 460, opacity: 0.8, transform: [{ rotate: '-12deg' }] }} resizeMode='contain' {...({ pointerEvents: 'none' } as any)} />
            <Text
              style={styles.ticketBadge}
            >
              COBRIX
            </Text>

            <Text
              style={styles.ticketTitle}
            >
              Resumen de Jornada
            </Text>

            <View
              style={styles.ticketInfoBox}
            >
              <Text
                style={styles.ticketInfoText}
              >
                {nombrePerfil}
              </Text>

              <Text
                style={styles.ticketInfoText}
              >
                {zonaActual?.nombre ??
                  'Sin zona'}
              </Text>
            <Text style={styles.ticketInfoText}>{new Date().toLocaleDateString('es-AR')}</Text>
            </View>

            <View style={styles.ticketBox}><ScrollView style={styles.ticketScrollBody}
              showsVerticalScrollIndicator={
                false
              }
            >
              {datosCalculados.itemsDesglose.filter(i => i.tipo === 'suma').map(
                (item, index) => (
                  <View
                    key={`ticket-${item.id}-${item.tipo}-${index}`}
                    style={
                      styles.ticketItemRow
                    }
                  >
                    <View
                      style={{
                        flex: 1,
                      }}
                    >
                      <Text
                        style={
                          styles.ticketItemLabel
                        }
                      >
                        {item.label}
                      </Text>

                      <Text
                        style={
                          styles.ticketItemSubtext
                        }
                      >
                        {item.id ===
                          'combustible'
                          ? 'Monto cargado'
                          : item.tipo ===
                            'porcentaje'
                            ? `${item.cantidad}% de descuento`
                            : `${item.cantidad} × ${formatMoney(
                              item.valorTarifa
                            )}`}
                      </Text>
                    </View>

                    <Text
                      style={[
                        styles.ticketItemVal,
                        item.tipo ===
                        'resta' && {
                          color: '#cf6679',
                        },
                        item.tipo ===
                        'porcentaje' && {
                          color: '#cf6679',
                        },
                      ]}
                    >
                      {item.tipo ===
                        'porcentaje'
                        ? `-${formatMoney(datosCalculados.descuentoMonto)}`
                        : `${item.tipo ===
                          'resta'
                          ? '-'
                          : ''
                        }${formatMoney(
                          item.subtotal
                        )}`}
                    </Text>
                  </View>
                )
              )}
            
            </ScrollView>

            <View style={[styles.ticketTotalContainer, { flexDirection: 'column', alignItems: 'stretch', gap: 8 }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: '#12c07a', fontSize: 14, fontWeight: '700' }}>Subtotal</Text>
                <Text style={{ color: '#ffffff', fontSize: 14, fontWeight: '700' }}>{formatMoney(datosCalculados.subtotalSuma)}</Text>
              </View>
              {datosCalculados.itemsDesglose.filter(i => i.tipo === 'resta').map((item) => (
                <View key={`resta-${item.id}`} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ color: '#12c07a', fontSize: 14, fontWeight: '700' }}>{item.label.replace(/^[^A-Za-z]+/, '')}</Text>
                  <Text style={{ color: '#ffffff', fontSize: 14, fontWeight: '700' }}>-{formatMoney(item.subtotal)}</Text>
                </View>
              ))}
              {datosCalculados.descuentoMonto > 0 && (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: '#12c07a', fontSize: 14, fontWeight: '700' }}>Descuento {datosCalculados.porcentajeDescuento}%</Text>
                <Text style={{ color: '#ffffff', fontSize: 14, fontWeight: '700' }}>-{formatMoney(datosCalculados.descuentoMonto)}</Text>
              </View>
              )}
              <View style={{ height: 1, backgroundColor: 'rgba(18,192,122,0.4)', marginVertical: 2 }} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={styles.ticketTotalLabel}>TOTAL</Text>
                <Text style={styles.ticketTotalValue}>{formatMoney(datosCalculados.totalFinal)}</Text>
              </View>
            </View>

            </View><View style={styles.ticketActionsRow}>
              <TouchableOpacity
                style={
                  styles.ticketCancelButton
                }
                onPress={() =>
                  setModalTicketVisible(
                    false
                  )
                }
                activeOpacity={0.8}
              >
                <Text
                  style={
                    styles.ticketCancelButtonText
                  }
                >
                  Volver
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={
                  styles.ticketConfirmButton
                }
                onPress={
                  ejecutarGuardadoFinal
                }
                activeOpacity={0.85}
              >
                <Text
                  style={
                    styles.ticketConfirmButtonText
                  }
                >
                  Confirmar
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
        </View>
      )}

      {/* ======================================================
          MODAL AVISO
      ====================================================== */}

      {modalAvisoVisible && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999, elevation: 999, backgroundColor: '#000000' }}>
        <View style={styles.modalOverlay}>

<View style={{ position: 'absolute', width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.25)' }} pointerEvents='none' />
          <View style={styles.modalContent}><Image source={require('../../assets/logo-transparente.png')} style={{ width: 120, height: 68, marginBottom: 8 }} resizeMode='contain' />

            <Text style={styles.modalTitle}>
              {tituloAviso}
            </Text>

            <Text
              style={styles.modalMessage}
            >
              {mensajeAviso}
            </Text>

            {!volverDespuesDelAviso && (
            <TouchableOpacity
              style={styles.modalButtonPrimary}

              onPress={cerrarAlerta}
              activeOpacity={0.85}
            >
              <Text
                style={
                  styles.modalButtonPrimaryText
                }
              >
                Aceptar
              </Text>
            </TouchableOpacity> )}
          </View>
        </View>
      </View>)}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    },

  loadingContainer: {
    flex: 1,
    backgroundColor: '#030805',
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadingText: {
    color: '#93a3b8',
    marginTop: 12,
  },

  headerContainer: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: 14 },

  headerTopRow: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },

  backButton: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(10,31,22,0.72)', borderWidth: 1, borderColor: 'rgba(18,192,122,0.25)', justifyContent: 'center', alignItems: 'center' },

  backButtonText: {
    color: '#12c07a',
    fontSize: 20,
    fontWeight: 'bold',
  },

  headerTitleContainer: {
    flex: 1,
    marginLeft: 12,
  },

  screenTitle: { fontSize: 27, fontWeight: '800', color: '#f8f9fa' },

  headerSubtitle: { color: '#8fa89c', fontSize: 14, marginTop: 3 },

  keyboardView: {
    flex: 1,
  },

  scrollContainer: {
    flex: 1,
  },

  scrollContent: { width: '100%', maxWidth: 560, alignSelf: 'center',
    padding: 20,
    paddingBottom: 40,
  },

  zonasContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 8,
  },

  zonaButton: {
    flex: 1,
    backgroundColor: '#030805',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(18,192,122,0.3)',
  },

  zonaButtonActive: {
    backgroundColor: '#12c07a',
    borderColor: '#12c07a',
  },

  zonaButtonText: {
    color: '#93a3b8',
    fontSize: 13,
    fontWeight: '600',
  },

  zonaButtonTextActive: {
    color: '#030805',
    fontWeight: 'bold',
  },

  conceptCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(10,31,22,0.55)',
    borderRadius: 14,
    paddingVertical: 9,
    paddingHorizontal: 12,
    marginBottom: 7,
    borderWidth: 1,
    borderColor: '#0a1f16',
  },

  conceptInfo: {
    flex: 1,
    marginRight: 12,
  },

  conceptLabel: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },

  conceptTarifa: {
    color: '#93a3b8',
    fontSize: 12,
    marginTop: 3,
  },

  cantidadInput: {
    width: 54,
    height: 38,
    marginHorizontal: 6,
    backgroundColor: '#030805',
    borderWidth: 1,
    borderColor: 'rgba(18,192,122,0.3)',
    borderRadius: 10,
    color: '#ffffff',
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
    paddingHorizontal: 0,
    paddingVertical: 0,
  },

  stepperBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#0a1f16',
    borderWidth: 1,
    borderColor: 'rgba(18,192,122,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  stepperText: {
    color: '#12c07a',
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 22,
  },

  valorFijoContainer: {
    minWidth: 54,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#030805',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(18,192,122,0.3)',
  },

  valorFijoText: {
    color: '#12c07a',
    fontWeight: 'bold',
  },

  resumenCard: {
    backgroundColor: 'rgba(13,46,32,0.75)',
    borderRadius: 16,
    padding: 18,
    marginTop: 10,
    borderWidth: 1,
    borderColor: 'rgba(18,192,122,0.3)',
  },

  resumenTitle: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: 'bold',
    marginBottom: 14,
  },

  resumenRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },

  resumenLabel: {
    color: '#93a3b8',
    fontSize: 13,
  },

  resumenValue: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },

  restasText: {
    color: '#cf6679',
  },

  descuentoText: {
    color: '#cf6679',
  },

  totalDivider: {
    height: 1,
    backgroundColor: '#14532d',
    marginVertical: 12,
  },

  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  totalLabel: {
    color: '#12c07a',
    fontWeight: 'bold',
    fontSize: 13,
  },

  totalValue: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '900',
  },

  confirmButton: {
    backgroundColor: '#12c07a',
    borderRadius: 13,
    paddingVertical: 15,
    alignItems: 'center',
    flex: 1,
    marginLeft: 16,
  },

  confirmButtonText: {
    color: '#030805',
    fontSize: 16,
    fontWeight: 'bold',
  },

  footerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 18,
    backgroundColor: 'rgba(3,8,5,0.92)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(18,192,122,0.25)',
  },

  footerTotal: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '900',
  },

  modalOverlay: {
    flex: 1, marginBottom: -40,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 15,
  },

  ticketCard: { backgroundColor: '#030805', borderRadius: 28, padding: 32, width: '100%', maxWidth: 640, maxHeight: '92%', borderWidth: 1, borderColor: 'rgba(18,192,122,0.25)', overflow: 'hidden' },

  ticketBadge: {
    color: '#12c07a',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 2,
    textAlign: 'center',
    marginBottom: 4,
  },

  ticketTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 10,
    textAlign: 'center',
  },

  ticketInfoBox: {
    backgroundColor: 'rgba(18,192,122,0.08)',
    borderRadius: 10,
    paddingVertical: 8,
    width: '100%',
    alignItems: 'center',
    marginBottom: 12,
  },

  ticketInfoText: {
    fontSize: 15,
    color: '#93a3b8',
    width: '100%',
    textAlign: 'center',
    paddingHorizontal: 12,
  },

  ticketBox: { backgroundColor: 'rgba(18,192,122,0.07)', borderWidth: 1, borderColor: 'rgba(18,192,122,0.3)', borderRadius: 18, paddingHorizontal: 16, paddingVertical: 6, marginTop: 14 }, ticketScrollBody: {
    maxHeight: 150,
    marginBottom: 12,
  },

  ticketItemRow: { borderBottomWidth: 1, borderBottomColor: 'rgba(18,192,122,0.15)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },

  ticketItemLabel: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },

  ticketItemSubtext: {
    color: '#93a3b8',
    fontSize: 13,
    marginTop: 2,
  },

  ticketItemVal: {
    color: '#12c07a',
    fontSize: 16,
    fontWeight: 'bold',
  },

  ticketTotalContainer: {
    backgroundColor: 'rgba(18,192,122,0.12)',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#12c07a',
  },

  ticketTotalLabel: {
    color: '#12c07a',
    fontSize: 15,
    fontWeight: 'bold',
  },

  ticketTotalValue: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '900',
  },

  ticketActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },

  ticketCancelButton: {
    flex: 1,
    backgroundColor: 'transparent',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(18,192,122,0.3)',
  },

  ticketCancelButtonText: {
    color: '#93a3b8',
    fontSize: 16,
    fontWeight: '600',
  },

  ticketConfirmButton: {
    flex: 1,
    backgroundColor: '#12c07a',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },

  ticketConfirmButtonText: {
    color: '#030805',
    fontSize: 16,
    fontWeight: 'bold',
  },

  modalContent: { overflow: 'hidden', backgroundColor: '#030805', borderRadius: 26, padding: 28, width: '92%', maxWidth: 420, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(18,192,122,0.3)' },

  modalIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#0a1f16',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#12c07a',
  },

  modalIconText: {
    fontSize: 20,
  },

  modalTitle: { fontSize: 23, fontWeight: 'bold', color: '#f8f9fa', marginBottom: 8, textAlign: 'center' },

  modalMessage: { fontSize: 16, color: '#93a3b8', textAlign: 'center', marginBottom: 20, lineHeight: 23 },

  modalButtonPrimary: {
    backgroundColor: '#12c07a',
    borderRadius: 12,
    paddingVertical: 16,
    width: '100%',
    alignItems: 'center',
  },

  modalButtonPrimaryText: {
    color: '#030805',
    fontSize: 15,
    fontWeight: 'bold',
  },
});

