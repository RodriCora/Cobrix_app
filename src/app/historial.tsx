import { Ionicons } from '@expo/vector-icons';
import AppHeader from '../components/AppHeader';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Directory as ExpoDirectory, File } from 'expo-file-system';
import React, { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Image,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Share,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ConceptoPerfil {
    id: string;
    label: string;
    tipo: 'suma' | 'resta' | 'porcentaje';
    desc?: string;
}

interface ZonaPerfil {
    nombre: string;
    valores: { [key: string]: any };
    conceptosActivos: { [key: string]: boolean };
}

interface ItemDesglose {
    id: string;
    label: string;
    cantidad: number;
    valorTarifa: number;
    subtotal: number;
    tipo: 'suma' | 'resta' | 'porcentaje';
}

interface JornadaItem {
    id?: string;
    zonaSnapshot?: any;
    conceptosSnapshot?: any[];
    fecha: string;
    perfil: string;
    zona: string;
    cantidades: { [key: string]: any };
    totalFinal: number;
    itemsDesglose?: ItemDesglose[];
    subtotalSuma?: number;
    totalRestas?: number;
    porcentajeDescuento?: number;
    descuentoMonto?: number;
}

let cacheJornadas: JornadaItem[] | null = null;

export default function HistorialScreen() {
  const insets = useSafeAreaInsets();
    const router = useRouter();

    const [jornadas, setJornadas] = useState<JornadaItem[]>(cacheJornadas ?? []);
    const [busquedaHistorial, setBusquedaHistorial] = useState('');
    const [modalExportarVisible, setModalExportarVisible] = useState(false);
  const obtenerJornadas = async () => {
    const historial = await AsyncStorage.getItem('@cobriflex_historial_jornadas');
    const jornadas = historial ? JSON.parse(historial) : [];
    return Array.isArray(jornadas) ? jornadas : [];
  };
  const fechaTxt = (j: any) => j.fecha ? new Date(j.fecha).toLocaleDateString('es-AR') : '-';
  const totalTxt = (j: any) => '$' + Math.round(j.totalFinal ?? j.total ?? 0).toLocaleString('es-AR');
  const exportarPDF = async () => {
    setModalExportarVisible(false);
    const jornadas = await obtenerJornadas();
    const plata = (n: number) => '$' + Math.round(n || 0).toLocaleString('es-AR');
    const limpio = (t: any) => String(t || '').replace(/[\u{1F000}-\u{1FAFF}\u{2000}-\u{2BFF}\uFE0F]/gu, '').replace(/\s*\(%\)/g, '').replace(/\s+/g, ' ').trim();
    const total = jornadas.reduce((s: number, j: any) => s + (j.totalFinal ?? j.total ?? 0), 0);
    const promedio = jornadas.length ? total / jornadas.length : 0;
    const filas = jornadas.map((j: any) => {
      const fecha = j.fecha ? new Date(j.fecha).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' }) : '-';
      const detalle = (j.itemsDesglose || []).filter((i: any) => !/combustible|descuento/i.test(limpio(i.label))).map((i: any) => '<span class="item">' + limpio(i.label) + ' <b>' + (i.tipo === 'porcentaje' ? i.cantidad + '%' : 'x' + i.cantidad) + '</b></span>').join('');
      const combustible = Number(j.cantidades?.combustible || 0);
      const otrasRestas = Math.max(0, (j.totalRestas || 0) - combustible);
      const totalDia = j.subtotalSuma ?? ((j.totalFinal ?? j.total ?? 0) + (j.totalRestas || 0) + (j.descuentoMonto || 0));
      const bloque =
        '<div>Total día <b>' + plata(totalDia) + '</b></div>' +
        (combustible ? '<div class="neg">Combustible -' + plata(combustible) + '</div>' : '') +
        (otrasRestas ? '<div class="neg">Restas -' + plata(otrasRestas) + '</div>' : '') +
        (j.descuentoMonto ? '<div class="neg">Descuento ' + (j.porcentajeDescuento || 0) + '% -' + plata(j.descuentoMonto) + '</div>' : '') +
        '<div class="fin">' + plata(j.totalFinal ?? j.total ?? 0) + '</div>';
      return '<tr><td>' + fecha + '</td><td><b>' + (limpio(j.zona) || '-') + '</b></td><td class="det">' + detalle + '</td><td class="r tot">' + bloque + '</td></tr>';
    }).join('');
    const html = '<html><head><meta charset="utf-8"><title>COBRIX - Jornadas</title><style>' +
      'body{font-family:Helvetica,Arial,sans-serif;margin:0;padding:14px 16px;color:#16211a;font-size:9.5px}' +
      '.head{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #12c07a;padding-bottom:5px}' +
      '.marca{font-size:17px;font-weight:800;letter-spacing:2px}.marca span{color:#12c07a}' +
      '.resumen{color:#44554a;font-size:10px}.resumen b{color:#0a5c38}' +
      'table{width:100%;border-collapse:collapse;margin-top:6px}' +
      'th{text-align:left;font-size:8px;letter-spacing:1px;text-transform:uppercase;color:#6b7d72;padding:3px 4px;border-bottom:1px solid #12c07a}' +
      'td{padding:3px 4px;border-bottom:1px solid #edf2ee;white-space:nowrap}' +
      'tr:nth-child(even) td{background:#fafcfa}' +
      '.det{white-space:normal;color:#44554a}.r{text-align:right}.item{display:inline-block;background:#eef6f1;border:1px solid #d7e8dd;border-radius:4px;padding:1px 6px;margin:1px 2px 1px 0}.item b{color:#0a5c38}.tot{font-size:9px;color:#44554a;line-height:1.5}.tot .neg{color:#c0392b}.tot .fin{border-top:1px solid #12c07a;margin-top:2px;padding-top:2px;font-size:12px;font-weight:800;color:#0a5c38}' +
      '.cierre{display:flex;justify-content:space-between;background:#03130b;color:#fff;border-radius:6px;padding:7px 12px;margin-top:8px;font-size:11px}' +
      '.cierre b{color:#12c07a;font-size:14px}' +
      '@page{margin:8mm}@media print{body{padding:0}}' +
      '</style></head><body>' +
      '<div class="head"><div class="marca">COBRI<span>X</span></div><div class="resumen">' + '' + (jornadas.length + (jornadas.length === 1 ? ' jornada' : ' jornadas')) + ' · Promedio <b>' + plata(promedio) + '</b> · Total <b>' + plata(total) + '</b></div></div>' +
      '<table><tr><th>Fecha</th><th>Zona</th><th>Detalle</th><th class="r">Total</th></tr>' + filas + '</table>' +
      '<div class="cierre"><span>Total acumulado</span><b>' + plata(total) + '</b></div>' +
      '</body></html>';
    if (Platform.OS === 'web') {
      const w = window.open('', '_blank');
      if (w) { w.document.write(html); w.document.close(); w.focus(); setTimeout(() => w.print(), 500); }
    } else {
      const { uri } = await Print.printToFileAsync({ html });
      if (Platform.OS === 'android') {
        const guardada = await AsyncStorage.getItem('@cobriflex_carpeta_pdf_v2');
        let carpeta: ExpoDirectory;
        if (guardada) {
          carpeta = new ExpoDirectory(guardada);
        } else {
          carpeta = (await ExpoDirectory.pickDirectoryAsync()) as unknown as ExpoDirectory;
          await AsyncStorage.setItem('@cobriflex_carpeta_pdf_v2', carpeta.uri);
        }
        for (const item of carpeta.list()) {
          if (item.name === 'Reporte-COBRIX.pdf') item.delete();
        }
        const destino = carpeta.createFile('Reporte-COBRIX.pdf', 'application/pdf');
        destino.write(await new File(uri).bytes());
        Alert.alert('PDF guardado', 'El reporte se descargo en la carpeta elegida.');
      } else if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Reporte COBRIX', UTI: 'com.adobe.pdf' });
      }
    }
  };
  const enviarWhatsApp = async () => {
    setModalExportarVisible(false);
    const jornadas = await obtenerJornadas();
    const total = jornadas.reduce((s: number, j: any) => s + (j.totalFinal ?? j.total ?? 0), 0);
    const plata = (n: number) => '$' + Math.round(n || 0).toLocaleString('es-AR');
    const limpio = (t: any) => String(t || '').replace(/[\u{1F000}-\u{1FAFF}\u{2000}-\u{2BFF}\uFE0F]/gu, '').replace(/\s*\(%\)/g, '').replace(/\s+/g, ' ').trim();
    const lineas = jornadas.map((j: any) => {
      const detalle = (j.itemsDesglose || []).filter((i: any) => !/combustible|descuento/i.test(limpio(i.label))).map((i: any) => limpio(i.label) + ' ' + (i.tipo === 'porcentaje' ? i.cantidad + '%' : 'x' + i.cantidad)).join(' \u00B7 ');
      const combustible = Number(j.cantidades?.combustible || 0);
      const otrasRestas = Math.max(0, (j.totalRestas || 0) - combustible);
      const totalDia = j.subtotalSuma ?? ((j.totalFinal ?? j.total ?? 0) + (j.totalRestas || 0) + (j.descuentoMonto || 0));
      return '*' + fechaTxt(j) + ' - ' + (limpio(j.zona) || '-') + '*\n' +
        (detalle ? detalle + '\n' : '') +
        'Total d\u00EDa: ' + plata(totalDia) + '\n' +
        (combustible ? 'Combustible: -' + plata(combustible) + '\n' : '') +
        (otrasRestas ? 'Restas: -' + plata(otrasRestas) + '\n' : '') +
        (j.descuentoMonto ? 'Descuento ' + (j.porcentajeDescuento || 0) + '%: -' + plata(j.descuentoMonto) + '\n' : '') +
        '*Total: ' + plata(j.totalFinal ?? j.total ?? 0) + '*';
    }).join('\n\n');
    const promedio = jornadas.length ? total / jornadas.length : 0;
    const texto = '*COBRIX - Historial*\n' + (jornadas.length + (jornadas.length === 1 ? ' jornada' : ' jornadas')) + '\n\n' + lineas + '\n\n*Total acumulado: ' + plata(total) + '*\nPromedio: ' + plata(promedio);
    if (Platform.OS === 'web') window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank');
    else await Share.share({ message: texto, title: 'Historial COBRIX' });
  };

    const [cargando, setCargando] = useState(cacheJornadas === null);

    const [modalDetalleVisible, setModalDetalleVisible] =
        useState(false);

    const [jornadaSeleccionada, setJornadaSeleccionada] =
        useState<JornadaItem | null>(null);

    const [esEdicion, setEsEdicion] = useState(false);

    const [zonaEditada, setZonaEditada] = useState('');
    const [cantidadesEditadas, setCantidadesEditadas] = useState<{
        [key: string]: string;
    }>({});

    const [conceptosPerfil, setConceptosPerfil] =
        useState<ConceptoPerfil[]>([]);

    const [zonasDisponibles, setZonasDisponibles] =
        useState<ZonaPerfil[]>([]);

    const [diaEditado, setDiaEditado] = useState('');
    const [mesEditado, setMesEditado] = useState('');
    const [anioEditado, setAnioEditado] = useState('');

    const [mostrarSelectorZona, setMostrarSelectorZona] =
        useState(false);

    const [modalAvisoVisible, setModalAvisoVisible] =
        useState(false);

    const [tituloAviso, setTituloAviso] = useState('');
    const [avisoAutomatico, setAvisoAutomatico] = useState(false);
    const [mensajeAviso, setMensajeAviso] = useState('');

    const [callbackAviso, setCallbackAviso] = useState<
        (() => void) | null
    >(null);

    /*
     * ============================================================
     * ALERTAS
     * ============================================================
     */

    const mostrarAlerta = (titulo: string, mensaje: string, onOk?: () => void, redirigirInicio?: boolean | string) => {
        setTituloAviso(titulo);
        setMensajeAviso(mensaje);
        setCallbackAviso(() => onOk || null);
        setAvisoAutomatico(!!redirigirInicio);
        setModalAvisoVisible(true);
        if (redirigirInicio) {
            setTimeout(() => { setModalAvisoVisible(false); setTimeout(() => router.replace((typeof redirigirInicio === 'string' ? redirigirInicio : '/') as any), 350); }, 2000);
        }
    };

    /*
     * ============================================================
     * CARGA DEL HISTORIAL
     * ============================================================
     */

    const cargarHistorial = useCallback(async () => {
        try {
            const data = await AsyncStorage.getItem(
                '@cobriflex_historial_jornadas'
            );

            if (!data) {
                cacheJornadas = []; setJornadas([]);
                return;
            }

            const lista = JSON.parse(data);

            if (!Array.isArray(lista)) {
                cacheJornadas = []; setJornadas([]);
                return;
            }

            lista.sort(
                (a: JornadaItem, b: JornadaItem) =>
                    new Date(b.fecha || 0).getTime() -
                    new Date(a.fecha || 0).getTime()
            );

            cacheJornadas = lista; setJornadas(lista);
        } catch (error) {
            mostrarAlerta(
                'Error',
                'No se pudo cargar el historial de jornadas.'
            );
        } finally {
            setCargando(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            cargarHistorial();
        }, [cargarHistorial])
    );

    /*
     * ============================================================
     * CARGAR PERFIL
     * ============================================================
     */

    const cargarPerfilParaJornada = async (
        jornada: JornadaItem
    ): Promise<{
        perfil: any | null;
        zonas: ZonaPerfil[];
        conceptos: ConceptoPerfil[];
    }> => {
        let perfil: any = null;

        try {
            /*
             * ----------------------------------------------------
             * FORMATO ACTUAL:
             * Un único perfil.
             * ----------------------------------------------------
             */

            const perfilUnicoData =
                await AsyncStorage.getItem(
                    '@cobriflex_perfil_unico'
                );

            if (perfilUnicoData) {
                const perfilUnico = JSON.parse(
                    perfilUnicoData
                );

                if (
                    !perfilUnico?.nombre ||
                    perfilUnico.nombre === jornada.perfil
                ) {
                    perfil = perfilUnico;
                }
            }

            /*
             * ----------------------------------------------------
             * COMPATIBILIDAD CON PERFILES ANTERIORES
             * ----------------------------------------------------
             */

            if (!perfil) {
                const perfilesData =
                    await AsyncStorage.getItem(
                        '@cobriflex_perfiles'
                    );

                if (perfilesData) {
                    const perfiles = JSON.parse(
                        perfilesData
                    );

                    if (Array.isArray(perfiles)) {
                        perfil =
                            perfiles.find(
                                (p: any) =>
                                    p?.nombre ===
                                    jornada.perfil
                            ) || null;
                    }
                }
            }
        } catch (error) {
            perfil = null;
        }

        /*
         * --------------------------------------------------------
         * SI NO ENCONTRAMOS EL PERFIL
         * --------------------------------------------------------
         */

        if (!perfil) {
            setConceptosPerfil([]);
            setZonasDisponibles([]);

            return {
                perfil: null,
                zonas: [],
                conceptos: [],
            };
        }

        /*
         * ========================================================
         * ZONAS
         * ========================================================
         */

        const zonas: ZonaPerfil[] = Array.isArray(
            perfil.zonas
        )
            ? perfil.zonas
            : [];

        /*
         * ========================================================
         * CONCEPTOS
         * ========================================================
         */

        let conceptos: ConceptoPerfil[] = [];

        /*
         * --------------------------------------------------------
         * CONCEPTOS PERSONALIZADOS
         * --------------------------------------------------------
         */

        if (
            Array.isArray(
                perfil.conceptosPersonalizados
            )
        ) {
            conceptos = perfil.conceptosPersonalizados
                .map((c: any) => {
                    if (!c) {
                        return null;
                    }

                    const id =
                        typeof c === 'string'
                            ? c
                            : c.id;

                    const label =
                        typeof c === 'string'
                            ? c
                            : c.label ??
                            c.nombre ??
                            c.id;

                    if (!id) {
                        return null;
                    }

                    let tipo:
                        | 'suma'
                        | 'resta'
                        | 'porcentaje' = 'suma';

                    if (
                        c.tipo === 'resta' ||
                        c.tipo === 'porcentaje'
                    ) {
                        tipo = c.tipo;
                    }

                    return {
                        id: String(id),
                        label: String(label),
                        tipo,
                        desc:
                            typeof c === 'object'
                                ? c.desc
                                : undefined,
                    };
                })
                .filter(
                    Boolean
                ) as ConceptoPerfil[];
        }

        /*
         * --------------------------------------------------------
         * COMPATIBILIDAD CON CONCEPTOS ANTIGUOS
         *
         * IMPORTANTE:
         * Este bloque está UNA SOLA VEZ.
         * --------------------------------------------------------
         */

        if (
            conceptos.length === 0 &&
            Array.isArray(perfil.conceptos)
        ) {
            conceptos = perfil.conceptos
                .map((c: any) => {
                    const id =
                        typeof c === 'string'
                            ? c
                            : c?.id;

                    const label =
                        typeof c === 'string'
                            ? c
                            : c?.label ??
                            c?.nombre ??
                            c?.id;

                    if (!id) {
                        return null;
                    }

                    return {
                        id: String(id),
                        label: String(label),
                        tipo: 'suma' as const,
                    };
                })
                .filter(
                    Boolean
                ) as ConceptoPerfil[];
        }

        /*
         * --------------------------------------------------------
         * GUARDAR EN ESTADO
         * --------------------------------------------------------
         */

        setZonasDisponibles(zonas);
        setConceptosPerfil(conceptos);

        return {
            perfil,
            zonas,
            conceptos,
        };
    };

    /*
     * ============================================================
     * OBTENER ZONA
     * ============================================================
     */

    const obtenerZonaPerfil = (
        nombreZona: string,
        zonas: ZonaPerfil[]
    ): ZonaPerfil | undefined => {
        if (jornadaSeleccionada?.zonaSnapshot && nombreZona === jornadaSeleccionada.zona) { return jornadaSeleccionada.zonaSnapshot; }
        return (
            zonas.find(
                (z) => z.nombre === nombreZona
            ) || zonas[0]
        );
    };

    /*
     * ============================================================
     * CALCULAR TOTALES
     * ============================================================
     */

    const calcularTotales = (
        zona: ZonaPerfil | undefined,
        conceptos: ConceptoPerfil[],
        cantidades: { [key: string]: any },
        jornadaGuardada?: any
    ) => {
        if (!zona?.valores) {
            return {
                subtotalSuma: 0,
                totalRestas: 0,
                porcentajeDescuento: 0,
                descuentoMonto: 0,
                totalFinal: 0,
                itemsDesglose: [] as ItemDesglose[],
            };
        }

        let subtotalSuma = 0;
        let totalRestas = 0;
        let porcentajeDescuento = 0;
        let incluirCombustible = false;
        let montoCombustible = 0;

        const itemsGuardados =
            jornadaGuardada?.itemsDesglose ?? [];

        const itemsDesglose: ItemDesglose[] = [];

        conceptos.forEach((concepto) => {
            /*
             * Si está desactivado para esta zona,
             * no participa del cálculo.
             */

            if (
                zona.conceptosActivos &&
                zona.conceptosActivos[
                concepto.id
                ] === false
            ) {
                return;
            }

            const itemGuardado =
                itemsGuardados.find(
                    (item: any) =>
                        item.id === concepto.id
                );

            const valorTarifa =
                itemGuardado &&
                    concepto.tipo !== 'porcentaje'
                    ? Number(
                        itemGuardado.valorTarifa
                    ) || 0
                    : parseFloat(
                        String(
                            zona.valores?.[
                            concepto.id
                            ] ?? 0
                        )
                    ) || 0;

            const cantidad =
                parseFloat(
                    String(
                        cantidades?.[
                        concepto.id
                        ] ?? 0
                    )
                ) || 0;

            /*
             * SUMA
             */

            if (concepto.tipo === 'suma') {
                if (cantidad > 0) {
                    const subtotal =
                        valorTarifa *
                        cantidad;

                    subtotalSuma += subtotal;

                    itemsDesglose.push({
                        id: concepto.id,
                        label: concepto.label,
                        cantidad,
                        valorTarifa,
                        subtotal,
                        tipo: 'suma',
                    });
                }
            }

            /*
             * RESTA
             */

            else if (
                concepto.tipo === 'resta'
            ) {
                if (cantidad > 0) {
                    const esCombustible = ['combustible','peaje','gastos_extra'].includes(concepto.id);

                    const subtotal =
                        esCombustible
                            ? cantidad
                            : valorTarifa *
                            cantidad;

                    if (concepto.id === 'combustible') {
                        montoCombustible =
                            subtotal;
                    }

                    totalRestas += subtotal;

                    itemsDesglose.push({
                        id: concepto.id,
                        label: concepto.label,
                        cantidad,
                        valorTarifa,
                        subtotal,
                        tipo: 'resta',
                    });
                }
            }

            /*
             * PORCENTAJE
             */

            else if (
                concepto.tipo ===
                'porcentaje'
            ) {
                porcentajeDescuento =
                    itemGuardado
                        ? Number(
                            itemGuardado.cantidad
                        ) || 0
                        : valorTarifa;

                incluirCombustible =
                    !!zona.valores?.[
                    `${concepto.id}_incluirCombustible`
                    ];

                if (
                    porcentajeDescuento > 0
                ) {
                    itemsDesglose.push({
                        id: concepto.id,
                        label: concepto.label,
                        cantidad:
                            porcentajeDescuento,
                        valorTarifa: 0,
                        subtotal: 0,
                        tipo: 'porcentaje',
                    });
                }
            }
        });

        const subtotalConRestas =
            Math.max(
                0,
                subtotalSuma -
                totalRestas
            );

        if (
            jornadaGuardada &&
            montoCombustible > 0 &&
            porcentajeDescuento > 0 &&
            jornadaGuardada.descuentoMonto !=
            null
        ) {
            const esperadoIncluyendo =
                ((jornadaGuardada.subtotalSuma -
                    jornadaGuardada.totalRestas) *
                    porcentajeDescuento) /
                100;

            const esperadoSinIncluir =
                ((jornadaGuardada.subtotalSuma -
                    (jornadaGuardada.totalRestas -
                        montoCombustible)) *
                    porcentajeDescuento) /
                100;

            incluirCombustible =
                Math.abs(
                    jornadaGuardada.descuentoMonto -
                    esperadoIncluyendo
                ) <=
                Math.abs(
                    jornadaGuardada.descuentoMonto -
                    esperadoSinIncluir
                );
        }

        const baseDescuento = Math.max(
            0,
            incluirCombustible
                ? subtotalConRestas
                : subtotalSuma -
                (totalRestas - montoCombustible)
        );

        const descuentoMonto =
            porcentajeDescuento > 0
                ? (baseDescuento *
                    porcentajeDescuento) /
                100
                : 0;

        const totalFinal =
            Math.max(
                0,
                subtotalConRestas -
                descuentoMonto
            );

        return {
            subtotalSuma,
            totalRestas,
            porcentajeDescuento,
            descuentoMonto,
            totalFinal,
            itemsDesglose,
        };
    };

    /*
     * ============================================================
     * ABRIR DETALLE
     * ============================================================
     */

    const abrirDetalleJornada = async (
        jornada: JornadaItem
    ) => {
        setJornadaSeleccionada(jornada);
        setZonaEditada(
            jornada.zona || ''
        );
        setEsEdicion(false);
        setMostrarSelectorZona(false);

        /*
         * FECHA
         */

        if (jornada.fecha) {
            const d = new Date(
                jornada.fecha
            );

            if (!isNaN(d.getTime())) {
                setDiaEditado(
                    String(
                        d.getDate()
                    ).padStart(2, '0')
                );

                setMesEditado(
                    String(
                        d.getMonth() + 1
                    ).padStart(2, '0')
                );

                setAnioEditado(
                    String(
                        d.getFullYear()
                    )
                );
            } else {
                const hoy = new Date();

                setDiaEditado(
                    String(
                        hoy.getDate()
                    ).padStart(2, '0')
                );

                setMesEditado(
                    String(
                        hoy.getMonth() + 1
                    ).padStart(2, '0')
                );

                setAnioEditado(
                    String(
                        hoy.getFullYear()
                    )
                );
            }
        }

        /*
         * CARGAMOS EL PERFIL
         */

        const datosPerfil =
            await cargarPerfilParaJornada(
                jornada
            );

        /*
         * IMPORTANTE:
         * Ahora datosPerfil tiene un tipo explícito.
         */

        const conceptos: ConceptoPerfil[] =
            datosPerfil.conceptos;

        /*
         * MAPEAR CANTIDADES
         */

        const cantidadesMapeadas: {
            [key: string]: string;
        } = {};

        conceptos.forEach(
            (
                concepto: ConceptoPerfil
            ) => {
                const valorGuardado =
                    jornada.cantidades?.[
                    concepto.id
                    ];

                cantidadesMapeadas[
                    concepto.id
                ] =
                    valorGuardado !==
                        undefined &&
                        valorGuardado !==
                        null
                        ? String(
                            valorGuardado
                        )
                        : '';
            }
        );

        setCantidadesEditadas(
            cantidadesMapeadas
        );

        setModalDetalleVisible(true);
    };

    /*
     * ============================================================
     * GUARDAR CAMBIOS
     * ============================================================
     */

    const guardarCambiosJornada =
        async () => {
            if (
                !jornadaSeleccionada
            ) {
                return;
            }

            const d = parseInt(
                diaEditado,
                10
            );

            const m = parseInt(
                mesEditado,
                10
            );

            const a = parseInt(
                anioEditado,
                10
            );

            if (
                isNaN(d) ||
                isNaN(m) ||
                isNaN(a) ||
                d < 1 ||
                d > 31 ||
                m < 1 ||
                m > 12 ||
                a < 2000
            ) {
                mostrarAlerta(
                    'Fecha inválida',
                    'Por favor ingresá un día, mes y año válidos.'
                );

                return;
            }

            const nuevaFechaObj =
                new Date(
                    a,
                    m - 1,
                    d
                );

            /*
             * Validación real de la fecha.
             */

            if (
                nuevaFechaObj.getFullYear() !==
                a ||
                nuevaFechaObj.getMonth() !==
                m - 1 ||
                nuevaFechaObj.getDate() !==
                d
            ) {
                mostrarAlerta(
                    'Fecha inválida',
                    'La combinación de fecha ingresada no es correcta.'
                );

                return;
            }

            const zona =
                obtenerZonaPerfil(
                    zonaEditada,
                    zonasDisponibles
                );

            const cantidadesLimpias: {
                [key: string]: string;
            } = {};

            conceptosPerfil.forEach(
                (concepto) => {
                    cantidadesLimpias[
                        concepto.id
                    ] =
                        cantidadesEditadas[
                        concepto.id
                        ] ?? '';
                }
            );

            const calculo =
                calcularTotales(
                    zona,
                    conceptosPerfil,
                    cantidadesLimpias,
                    jornadaSeleccionada
                );

            try {
                const data =
                    await AsyncStorage.getItem(
                        '@cobriflex_historial_jornadas'
                    );

                if (!data) {
                    return;
                }

                let lista: JornadaItem[] =
                    JSON.parse(data);

                const nuevaJornada: JornadaItem =
                {
                    ...jornadaSeleccionada,

                    zona:
                        zona?.nombre ||
                        zonaEditada,

                    fecha:
                        nuevaFechaObj.toISOString(),

                    cantidades:
                        cantidadesLimpias,

                    totalFinal:
                        calculo.totalFinal,

                    subtotalSuma:
                        calculo.subtotalSuma,

                    totalRestas:
                        calculo.totalRestas,

                    porcentajeDescuento:
                        calculo.porcentajeDescuento,

                    descuentoMonto:
                        calculo.descuentoMonto,

                    itemsDesglose:
                        calculo.itemsDesglose,
                };

                lista = lista.map(
                    (j) => {
                        if (
                            (jornadaSeleccionada.id ? j.id === jornadaSeleccionada.id : j.fecha === jornadaSeleccionada.fecha)
                        ) {
                            return nuevaJornada;
                        }

                        return j;
                    }
                );

                await AsyncStorage.setItem(
                    '@cobriflex_historial_jornadas',
                    JSON.stringify(lista)
                );

                setJornadaSeleccionada(
                    nuevaJornada
                );

                setEsEdicion(false);
                setMostrarSelectorZona(
                    false
                );

                setModalDetalleVisible(false);
                mostrarAlerta('Éxito', 'La jornada se actualizó correctamente.', undefined, '/historial');

                await cargarHistorial();
            } catch (error) {
                mostrarAlerta(
                    'Error',
                    'No se pudieron guardar los cambios.'
                );
            }
        };

    /*
     * ============================================================
     * BORRAR JORNADA INDIVIDUAL
     * ============================================================
     */

    const confirmarBorrarJornadaIndividual =
        () => {
            if (
                !jornadaSeleccionada
            ) {
                return;
            }

            mostrarAlerta(
                'Eliminar Jornada',
                '¿Estás seguro de que querés eliminar esta jornada del historial?',
                () =>
                    borrarJornadaIndividual()
            );
        };

    const borrarJornadaIndividual =
        async () => {
            if (
                !jornadaSeleccionada
            ) {
                return;
            }

            try {
                const data =
                    await AsyncStorage.getItem(
                        '@cobriflex_historial_jornadas'
                    );

                if (!data) {
                    return;
                }

                let lista: JornadaItem[] =
                    JSON.parse(data);

                lista = lista.filter(
                    (j) =>
                        (jornadaSeleccionada.id ? j.id !== jornadaSeleccionada.id : j.fecha !== jornadaSeleccionada.fecha)
                );

                await AsyncStorage.setItem(
                    '@cobriflex_historial_jornadas',
                    JSON.stringify(lista)
                );

                setModalDetalleVisible(
                    false
                );

                setEsEdicion(false);

                setJornadaSeleccionada(
                    null
                );

                await cargarHistorial();

                mostrarAlerta(
                    'Éxito',
                    'La jornada fue eliminada correctamente.'
                , undefined, '/historial');
            } catch (error) {
                mostrarAlerta(
                    'Error',
                    'No se pudo eliminar la jornada.'
                );
            }
        };

    /*
     * ============================================================
     * BORRAR TODO EL HISTORIAL
     * ============================================================
     */

    const confirmarBorrarHistorial =
        () => {
            mostrarAlerta(
                'Vaciar Historial',
                '¿Estás seguro de que querés borrar todo el historial guardado? Esta acción no se puede deshacer.',
                () =>
                    borrarHistorialCompleto()
            );
        };

    const borrarHistorialCompleto =
        async () => {
            try {
                await AsyncStorage.removeItem(
                    '@cobriflex_historial_jornadas'
                );

                cacheJornadas = []; setJornadas([]);

                mostrarAlerta(
                    'Historial vaciado',
                    'Se eliminaron todos los registros correctamente.'
                , undefined, true);
            } catch (error) {
                mostrarAlerta(
                    'Error',
                    'No se pudo vaciar el historial.'
                );
            }
        };

    /*
     * ============================================================
     * LOADING
     * ============================================================
     */

    if (cargando) {
        return (
            <View
                style={
                    styles.loadingContainer
                }
            >
                <ActivityIndicator
                    size="large"
                    color="#12c07a"
                />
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
            
            {/* ================================================== */}
            {/* HEADER */}
            {/* ================================================== */}

            <AppHeader />
            <View
                style={
                    styles.headerContainer
                }
            >
                <View
                    style={
                        styles.headerTopRow
                    }
                >
                    

                    <Text
                        style={
                            styles.screenTitle
                        }
                    >
                        Historial
                    </Text>

                    {jornadas.length > 0 && (
                        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                            <TouchableOpacity onPress={() => setModalExportarVisible(true)} activeOpacity={0.7} style={styles.trashButton}>
                                <Ionicons name='download-outline' size={18} color='#12c07a' />
                            </TouchableOpacity>
                    {jornadas.length >
                        0 && (
                            <TouchableOpacity
                                onPress={
                                    confirmarBorrarHistorial
                                }
                                style={
                                    styles.trashButton
                                }
                                activeOpacity={
                                    0.7
                                }
                            >
                                <Text
                                    style={
                                        styles.trashIconText
                                    }
                                >
                                    🗑️
                                </Text>
                            </TouchableOpacity>
                        )}
                        </View>
                    )}
                </View>

                <Text
                    style={
                        styles.headerSubtitle
                    }
                >
                    Registro de Jornadas
                </Text>
            </View>

            {jornadas.length > 0 && (
                <View style={[styles.resumenWrap, { marginBottom: 12 }]}>
                    <View style={styles.buscadorBox}>
                        <Ionicons name="search" size={18} color="#8fa89c" />
                        <TextInput style={styles.buscadorInput} placeholder="Buscar por zona, fecha o monto..." placeholderTextColor="#5f7268" value={busquedaHistorial} onChangeText={setBusquedaHistorial} />
                        {busquedaHistorial.length > 0 && (<TouchableOpacity onPress={() => setBusquedaHistorial('')} hitSlop={12} activeOpacity={0.7} style={{ width: 36, height: 36, justifyContent: 'center', alignItems: 'center' }}><Ionicons name="close-circle" size={22} color="#8fa89c" /></TouchableOpacity>)}
                    </View>
                </View>
            )}
            {/* ================================================== */}
            {/* LISTADO */}
            {/* ================================================== */}

            {jornadas.length > 0 && (
                <View style={styles.resumenWrap}>
                    <View style={styles.resumenCard}>
                        <View style={styles.resumenItem}><Text style={styles.resumenLabel}>TOTAL ACUMULADO</Text><Text style={styles.resumenTotal}>${jornadas.reduce((s,j)=>s+Number(j.totalFinal||0),0).toLocaleString('es-AR',{maximumFractionDigits:0})}</Text></View>
                        <View style={styles.resumenDivider} />
                        <View style={styles.resumenItem}><Text style={styles.resumenLabel}>JORNADAS</Text><Text style={styles.resumenValor}>{jornadas.length}</Text></View>
                        <View style={styles.resumenDivider} />
                        <View style={styles.resumenItem}><Text style={styles.resumenLabel}>PROMEDIO</Text><Text style={styles.resumenValor}>${Math.round(jornadas.reduce((s,j)=>s+Number(j.totalFinal||0),0)/jornadas.length).toLocaleString('es-AR',{maximumFractionDigits:0})}</Text></View>
                    </View>
                </View>
            )}
            {jornadas.length === 0 ? (
                <View
                    style={
                        styles.emptyContainer
                    }
                >
                    <View
                        style={
                            styles.emptyIconContainer
                        }
                    >
                        <Text
                            style={
                                styles.emptyIconText
                            }
                        >
                            📋
                        </Text>
                    </View>

                    <Text
                        style={
                            styles.emptyTitle
                        }
                    >
                        Sin registros
                    </Text>

                    <Text
                        style={
                            styles.emptySubtitle
                        }
                    >
                        No hay jornadas
                        guardadas todavía.
                        Completá una nueva
                        jornada para verla
                        reflejada aquí.
                    </Text>
<TouchableOpacity style={styles.emptyButton} activeOpacity={0.85} onPress={() => router.push('/nueva-ruta')}><Ionicons name='add-circle' size={22} color='#030805' /><Text style={styles.emptyButtonText}>Nueva Jornada</Text></TouchableOpacity>
                </View>
            ) : (
                <FlatList
                    data={jornadas.filter(j => { const q = busquedaHistorial.toLowerCase().trim(); if (!q) return true; const fecha = j.fecha ? new Date(j.fecha).toLocaleDateString('es-AR') : ''; return (j.zona||'').toLowerCase().includes(q) || fecha.includes(q) || String(Math.round(Number(j.totalFinal||0))).includes(q.replace(/[^0-9]/g,'')) && q.replace(/[^0-9]/g,'').length > 0; })}
                    keyExtractor={(
                        item,
                        index
                    ) =>
                        `${item.fecha}-${index}`
                    }
                    contentContainerStyle={
                        styles.scrollContent
                    }
                    showsVerticalScrollIndicator={
                        false
                    }
                    renderItem={({
                        item,
                    }) => {
                        const fechaFormateada =
                            item.fecha
                                ? new Date(
                                    item.fecha
                                ).toLocaleDateString(
                                    'es-AR',
                                    {
 hour: '2-digit',
                                        minute: '2-digit',
                                    }
                                )
                                : 'Fecha desconocida';

                        return (
                            <TouchableOpacity
                                style={
                                    styles.conceptCard
                                }
                                activeOpacity={
                                    0.85
                                }
                                onPress={() =>
                                    abrirDetalleJornada(
                                        item
                                    )
                                }
                            >
                                <View
                                    style={
                                        styles.cardIndicator
                                    }
                                />
                                <View style={styles.fechaBadge}>
                                    <Text style={styles.fechaDia}>{item.fecha ? new Date(item.fecha).getDate() : '-'}</Text>
                                    <Text style={styles.fechaMes}>{item.fecha ? new Date(item.fecha).toLocaleDateString('es-AR',{month:'short'}).replace('.','').toUpperCase() : ''}</Text>
                                </View>


                                <View
                                    style={
                                        styles.conceptInfoContainer
                                    }
                                >
                                    <Text numberOfLines={2} ellipsizeMode='tail' style={styles.conceptLabel}
                                    >
                                        📍{' '}
                                        {item.zona ||
                                            'Zona Principal'}
                                    </Text>
                                </View>

                                <View
                                    style={
                                        styles.historialMontoWrapper
                                    }
                                >
                                    <Text numberOfLines={1} adjustsFontSizeToFit style={styles.historialMontoText}
                                    >
                                        $
                                        {Number(
                                            item.totalFinal ||
                                            0
                                        ).toLocaleString('es-AR',{maximumFractionDigits:0})}
                                    </Text>

                                    <Text
                                        style={
                                            styles.historialVerDetalle
                                        }
                                    >
                                        ›
                                    </Text>
                                </View>
                            </TouchableOpacity>
                        );
                    }}
                />
            )}

            {/* ================================================== */}
            {/* MODAL DETALLE */}
            {/* ================================================== */}

      {
                    modalDetalleVisible
                 && (<View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999, elevation: 999, backgroundColor: '#000000' }}>
                <KeyboardAvoidingView
                    behavior="height"
                    style={
                        styles.modalOverlay
                    }
                >
                    <View
                        style={
                            styles.modalBackground
                        }
                    >
                        <View
                            style={
                                styles.ticketContent
                            }
                        >
                            {/* HEADER DEL TICKET */}

                            <View
                                style={
                                    styles.ticketHeader
                                }
                            >
                                <View
                                    style={
                                        styles.ticketTopRow
                                    }
                                >
                                    <View
                                        style={{
                                            width: 24,
                                        }}
                                    />

                                    <Text
                                        style={
                                            styles.ticketBrandBadge
                                        }
                                    >
                                        COBRIX
                                        {' '}
                                        DETALLE
                                    </Text>

                                    <TouchableOpacity
                                        onPress={
                                            confirmarBorrarJornadaIndividual
                                        }
                                        activeOpacity={
                                            0.7
                                        }
                                        style={
                                            styles.ticketTrashButton
                                        }
                                    >
                                        <Text
                                            style={{
                                                fontSize: 16,
                                            }}
                                        >
                                            🗑️
                                        </Text>
                                    </TouchableOpacity>
                                </View>

                                <Text
                                    style={
                                        styles.ticketTitle
                                    }
                                >
                                    {esEdicion
                                        ? 'Modificar Jornada'
                                        : 'Resumen Guardado'}
                                </Text>

                                {/* CABECERA EDICION */}

                                {esEdicion ? (
                                    <View
                                        style={
                                            styles.edicionHeaderContainer
                                        }
                                    >
                                        {/* ZONA */}

                                        <View
                                            style={{
                                                flex: 1.2,
                                            }}
                                        >
                                            <Text
                                                style={
                                                    styles.labelInputEdicion
                                                }
                                            >
                                                Zona:
                                            </Text>

                                            <TouchableOpacity
                                                style={
                                                    styles.dropdownSelector
                                                }
                                                onPress={() =>
                                                    setMostrarSelectorZona(
                                                        !mostrarSelectorZona
                                                    )
                                                }
                                            >
                                                <Text
                                                    style={{
                                                        color: '#fff',
                                                        fontSize: 12,
                                                        flex: 1,
                                                    }}
                                                    numberOfLines={
                                                        1
                                                    }
                                                >
                                                    {zonaEditada ||
                                                        'Seleccionar...'}
                                                </Text>

                                                <Text
                                                    style={{
                                                        color: '#12c07a',
                                                        fontSize: 10,
                                                    }}
                                                >
                                                    ▼
                                                </Text>
                                            </TouchableOpacity>

                                            {mostrarSelectorZona && (
                                                <View
                                                    style={
                                                        styles.dropdownList
                                                    }
                                                >
                                                    {zonasDisponibles.length >
                                                        0 ? (
                                                        zonasDisponibles.map(
                                                            (
                                                                z,
                                                                idx
                                                            ) => (
                                                                <TouchableOpacity
                                                                    key={`${z.nombre}-${idx}`}
                                                                    style={
                                                                        styles.dropdownItem
                                                                    }
                                                                    onPress={() => {
                                                                        setZonaEditada(
                                                                            z.nombre
                                                                        );

                                                                        setMostrarSelectorZona(
                                                                            false
                                                                        );
                                                                    }}
                                                                >
                                                                    <Text
                                                                        style={{
                                                                            color: '#fff',
                                                                            fontSize: 12,
                                                                        }}
                                                                    >
                                                                        {
                                                                            z.nombre
                                                                        }
                                                                    </Text>
                                                                </TouchableOpacity>
                                                            )
                                                        )
                                                    ) : (
                                                        <View
                                                            style={
                                                                styles.dropdownItem
                                                            }
                                                        >
                                                            <Text
                                                                style={{
                                                                    color: '#93a3b8',
                                                                    fontSize: 11,
                                                                }}
                                                            >
                                                                Sin zonas
                                                                cargadas
                                                            </Text>
                                                        </View>
                                                    )}
                                                </View>
                                            )}
                                        </View>

                                        {/* FECHA */}

                                        <View
                                            style={{
                                                flex: 1.3,
                                            }}
                                        >
                                            <Text
                                                style={
                                                    styles.labelInputEdicion
                                                }
                                            >
                                                Fecha
                                                {' '}
                                                (DD/MM/AAAA):
                                            </Text>

                                            <View
                                                style={
                                                    styles.fechaInputsRow
                                                }
                                            >
                                                <TextInput
                                                    style={
                                                        styles.inputFechaMini
                                                    }
                                                    value={
                                                        diaEditado
                                                    }
                                                    onChangeText={
                                                        setDiaEditado
                                                    }
                                                    placeholder="DD"
                                                    placeholderTextColor="#555"
                                                    keyboardType="numeric"
                                                    maxLength={
                                                        2
                                                    }
                                                />

                                                <Text
                                                    style={{
                                                        color: '#12c07a',
                                                        fontWeight:
                                                            'bold',
                                                    }}
                                                >
                                                    /
                                                </Text>

                                                <TextInput
                                                    style={
                                                        styles.inputFechaMini
                                                    }
                                                    value={
                                                        mesEditado
                                                    }
                                                    onChangeText={
                                                        setMesEditado
                                                    }
                                                    placeholder="MM"
                                                    placeholderTextColor="#555"
                                                    keyboardType="numeric"
                                                    maxLength={
                                                        2
                                                    }
                                                />

                                                <Text
                                                    style={{
                                                        color: '#12c07a',
                                                        fontWeight:
                                                            'bold',
                                                    }}
                                                >
                                                    /
                                                </Text>

                                                <TextInput
                                                    style={[
                                                        styles.inputFechaMini,
                                                        {
                                                            width: 42,
                                                        },
                                                    ]}
                                                    value={
                                                        anioEditado
                                                    }
                                                    onChangeText={
                                                        setAnioEditado
                                                    }
                                                    placeholder="AAAA"
                                                    placeholderTextColor="#555"
                                                    keyboardType="numeric"
                                                    maxLength={
                                                        4
                                                    }
                                                />
                                            </View>
                                        </View>
                                    </View>
                                ) : (
                                    <Text
                                        style={
                                            styles.ticketSubtitle
                                        }
                                    >
                                        📍{' '}
                                        {
                                            jornadaSeleccionada?.zona
                                        }{' '}
                                        •{' '}
                                        {
                                            jornadaSeleccionada?.perfil
                                        }{' '}
                                        •{' '}
                                        {jornadaSeleccionada?.fecha
                                            ? new Date(
                                                jornadaSeleccionada.fecha
                                            ).toLocaleDateString(
                                                'es-AR'
                                            )
                                            : ''}
                                    </Text>
                                )}
                            </View>

                            {/* CUERPO */}

                            <ScrollView
                                style={
                                    styles.ticketScrollBody
                                }
                                showsVerticalScrollIndicator={
                                    false
                                }
                                keyboardShouldPersistTaps="handled"
                            >
                                <Text
                                    style={{
                                        color: '#93a3b8',
                                        fontSize: 11,
                                        marginBottom: 8,
                                        textTransform:
                                            'uppercase',
                                        letterSpacing: 0.5,
                                    }}
                                >
                                    {esEdicion
                                        ? 'Conceptos del perfil:'
                                        : 'Ticket de la jornada:'}
                                </Text>

                                {/* EDICION */}

                                {esEdicion ? (
                                    conceptosPerfil.length ===
                                        0 ? (
                                        <Text
                                            style={{
                                                color: '#93a3b8',
                                                fontSize: 12,
                                                textAlign:
                                                    'center',
                                                marginVertical: 10,
                                            }}
                                        >
                                            No hay
                                            conceptos
                                            definidos
                                            en este
                                            perfil.
                                        </Text>
                                    ) : (
                                        conceptosPerfil.map(
                                            (
                                                concepto
                                            ) => {
                                                const zona =
                                                    obtenerZonaPerfil(
                                                        zonaEditada,
                                                        zonasDisponibles
                                                    );

                                                const itemGuardado =
                                                    jornadaSeleccionada?.itemsDesglose?.find(
                                                        (item: any) =>
                                                            item.id ===
                                                            concepto.id
                                                    );

                                                const usarGuardado =
                                                    !!itemGuardado &&
                                                    zonaEditada ===
                                                    jornadaSeleccionada?.zona;

                                                const tarifaPrevia =
                                                    parseFloat(
                                                        String(
                                                            zona?.valores?.[concepto.id] ?? 0
                                                        )
                                                    ) || 0;

                                                const activo =
                                                    usarGuardado ||
                                                    zona?.conceptosActivos?.[concepto.id] === true ||
                                                    (zona?.conceptosActivos?.[concepto.id] === undefined &&
                                                        tarifaPrevia > 0);

                                                if (
                                                    !activo
                                                ) {
                                                    return null;
                                                }

                                                const tarifa =
                                                    parseFloat(
                                                        String(
                                                            zona
                                                                ?.valores?.[
                                                            concepto
                                                                .id
                                                            ] ??
                                                            0
                                                        )
                                                    ) ||
                                                    0;

                                                const tarifaMostrada =
                                                    usarGuardado
                                                        ? concepto.tipo ===
                                                            'porcentaje'
                                                            ? Number(
                                                                itemGuardado.cantidad
                                                            ) || 0
                                                            : Number(
                                                                itemGuardado.valorTarifa
                                                            ) || 0
                                                        : tarifa;

                                                const esPorcentaje =
                                                    concepto.tipo ===
                                                    'porcentaje';

                                                const esResta =
                                                    concepto.tipo ===
                                                    'resta';

                                                return (
                                                    <View
                                                        key={
                                                            concepto.id
                                                        }
                                                        style={
                                                            styles.ticketItemRow
                                                        }
                                                    >
                                                        <View
                                                            style={{
                                                                flex: 1,
                                                                marginRight: 8,
                                                            }}
                                                        >
                                                            <Text
                                                                style={
                                                                    styles.ticketItemLabel
                                                                }
                                                            >
                                                                {
                                                                    concepto.label
                                                                }
                                                            </Text>

                                                            <Text
                                                                style={
                                                                    styles.ticketItemSubtext
                                                                }
                                                            >
                                                                {esPorcentaje
                                                                    ? `Descuento: ${tarifa}%`
                                                                    : `${esResta
                                                                        ? 'Gasto'
                                                                        : 'Tarifa'
                                                                    }: $${tarifa.toLocaleString('es-AR',{maximumFractionDigits:0})}`}
                                                            </Text>
                                                        </View>

                                                        {esPorcentaje ? (
                                                            <View
                                                                style={
                                                                    styles.inputCantidadEdicion
                                                                }
                                                            >
                                                                <Text
                                                                    style={{
                                                                        color: '#12c07a',
                                                                        fontWeight:
                                                                            'bold',
                                                                        textAlign:
                                                                            'center',
                                                                    }}
                                                                >
                                                                    {
                                                                        tarifaMostrada
                                                                    }
                                                                    %
                                                                </Text>
                                                            </View>
                                                        ) : (
                                                            <TextInput
                                                                style={
                                                                    styles.inputCantidadEdicion
                                                                }
                                                                value={
                                                                    cantidadesEditadas[
                                                                    concepto
                                                                        .id
                                                                    ] ??
                                                                    ''
                                                                }
                                                                keyboardType="numeric"
                                                                onChangeText={(
                                                                    text
                                                                ) => {
                                                                    setCantidadesEditadas(
                                                                        (
                                                                            prev
                                                                        ) => ({
                                                                            ...prev,
                                                                            [concepto.id]:
                                                                                text,
                                                                        })
                                                                    );
                                                                }}
                                                                placeholder="0"
                                                                placeholderTextColor="#555"
                                                            />
                                                        )}
                                                    </View>
                                                );
                                            }
                                        )
                                    )
                                ) : (
                                    <>
                                        {(() => {
                                            const items =
                                                jornadaSeleccionada
                                                    ?.itemsDesglose
                                                    ?.length
                                                    ? jornadaSeleccionada.itemsDesglose
                                                    : calcularTotales(
                                                        obtenerZonaPerfil(
                                                            jornadaSeleccionada?.zona ||
                                                            '',
                                                            zonasDisponibles
                                                        ),
                                                        conceptosPerfil,
                                                        jornadaSeleccionada?.cantidades ||
                                                        {}
                                                    )
                                                        .itemsDesglose;

                                            if (
                                                items.length ===
                                                0
                                            ) {
                                                return (
                                                    <Text
                                                        style={
                                                            styles.ticketEmptyText
                                                        }
                                                    >
                                                        No hay
                                                        conceptos
                                                        con
                                                        cantidades
                                                        cargadas
                                                        para
                                                        esta
                                                        jornada.
                                                    </Text>
                                                );
                                            }

                                            return items.map(
                                                (
                                                    item,
                                                    index
                                                ) => (
                                                    <View
                                                        key={`historial-item-${item.id ?? item.label ?? 'item'}-${item.tipo}-${index}`}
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
                                                                {
                                                                    item.label
                                                                }
                                                            </Text>

                                                            {item.tipo ===
                                                                'porcentaje' ? (
                                                                <Text
                                                                    style={
                                                                        styles.ticketItemSubtext
                                                                    }
                                                                >
                                                                    {
                                                                        item.cantidad
                                                                    }
                                                                    %
                                                                    {' '}
                                                                    de
                                                                    descuento
                                                                </Text>
                                                            ) : (
                                                                <Text
                                                                    style={
                                                                        styles.ticketItemSubtext
                                                                    }
                                                                >
                                                                    {
                                                                        item.cantidad
                                                                    }{' '}
                                                                    × $
                                                                    {Number(
                                                                        item.valorTarifa ||
                                                                        0
                                                                    ).toLocaleString('es-AR',{maximumFractionDigits:0})}
                                                                </Text>
                                                            )}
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
                                                                    color: '#34d399',
                                                                },
                                                            ]}
                                                        >
                                                            {item.tipo ===
                                                                'porcentaje'
                                                                ? `${item.cantidad}%`
                                                                : `${item.tipo ===
                                                                    'resta'
                                                                    ? '-$'
                                                                    : '$'
                                                                }${Number(
                                                                    item.subtotal ||
                                                                    0
                                                                ).toLocaleString('es-AR',{maximumFractionDigits:0})}`}
                                                        </Text>
                                                    </View>
                                                )
                                            );
                                        })()}
                                    </>
                                )}

                                {/* TOTAL */}

                                {(() => {
                                    const zona =
                                        obtenerZonaPerfil(
                                            zonaEditada,
                                            zonasDisponibles
                                        );

                                    const calculoEdicion =
                                        esEdicion
                                            ? calcularTotales(
                                                zona,
                                                conceptosPerfil,
                                                cantidadesEditadas,
                                                jornadaSeleccionada
                                            )
                                            : null;

                                    const total =
                                        esEdicion
                                            ? calculoEdicion?.totalFinal ||
                                            0
                                            : Number(
                                                jornadaSeleccionada?.totalFinal ||
                                                0
                                            );

                                    const descuento =
                                        esEdicion
                                            ? calculoEdicion?.descuentoMonto ||
                                            0
                                            : Number(
                                                jornadaSeleccionada?.descuentoMonto ||
                                                0
                                            );

                                    return (
                                        <>
                                            <View
                                                style={
                                                    styles.ticketDivider
                                                }
                                            />

                                            {descuento >
                                                0 && (
                                                    <View
                                                        style={
                                                            styles.ticketSummaryRow
                                                        }
                                                    >
                                                        <Text
                                                            style={
                                                                styles.ticketSummaryLabel
                                                            }
                                                        >
                                                            Descuento
                                                        </Text>

                                                        <Text
                                                            style={
                                                                styles.ticketSummaryValue
                                                            }
                                                        >
                                                            -$
                                                            {descuento.toLocaleString('es-AR',{maximumFractionDigits:0})}
                                                        </Text>
                                                    </View>
                                                )}

                                            <View
                                                style={
                                                    styles.ticketTotalContainerCompact
                                                }
                                            >
                                                <Text
                                                    style={
                                                        styles.ticketTotalLabelCompact
                                                    }
                                                >
                                                    TOTAL
                                                    {' '}
                                                    FINAL
                                                </Text>

                                                <Text
                                                    style={
                                                        styles.ticketTotalValueCompact
                                                    }
                                                >
                                                    $
                                                    {total.toLocaleString('es-AR',{maximumFractionDigits:0})}
                                                </Text>
                                            </View>
                                        </>
                                    );
                                })()}
                            </ScrollView>

                            {/* BOTONES */}

                            <View
                                style={
                                    styles.fixedButtonContainer
                                }
                            >
                                {esEdicion ? (
                                    <>
                                        <TouchableOpacity
                                            style={[
                                                styles.modalButtonPrimary,
                                                {
                                                    marginBottom: 6,
                                                },
                                            ]}
                                            onPress={
                                                guardarCambiosJornada
                                            }
                                            activeOpacity={
                                                0.85
                                            }
                                        >
                                            <Text
                                                style={
                                                    styles.modalButtonPrimaryText
                                                }
                                            >
                                                Guardar
                                                {' '}
                                                Cambios
                                            </Text>
                                        </TouchableOpacity>

                                        <TouchableOpacity
                                            style={
                                                styles.ticketCancelButton
                                            }
                                            onPress={() => {
                                                setEsEdicion(
                                                    false
                                                );

                                                setMostrarSelectorZona(
                                                    false
                                                );
                                            }}
                                            activeOpacity={
                                                0.8
                                            }
                                        >
                                            <Text
                                                style={
                                                    styles.ticketCancelButtonText
                                                }
                                            >
                                                Cancelar
                                                {' '}
                                                Edición
                                            </Text>
                                        </TouchableOpacity>
                                    </>
                                ) : (
                                    <>
                                        <TouchableOpacity
                                            style={[
                                                styles.modalButtonPrimary,
                                                {
                                                    backgroundColor:
                                                        '#14532d',
                                                    marginBottom: 8,
                                                    borderColor:
                                                        '#12c07a',
                                                    borderWidth: 1,
                                                },
                                            ]}
                                            onPress={() =>
                                                setEsEdicion(
                                                    true
                                                )
                                            }
                                            activeOpacity={
                                                0.85
                                            }
                                        >
                                            <Text
                                                style={[
                                                    styles.modalButtonPrimaryText,
                                                    {
                                                        color: '#12c07a',
                                                    },
                                                ]}
                                            >
                                                Modificar
                                                {' '}
                                                Jornada
                                            </Text>
                                        </TouchableOpacity>

                                        <TouchableOpacity
                                            style={
                                                styles.modalButtonPrimary
                                            }
                                            onPress={() =>
                                                setModalDetalleVisible(
                                                    false
                                                )
                                            }
                                            activeOpacity={
                                                0.85
                                            }
                                        >
                                            <Text
                                                style={
                                                    styles.modalButtonPrimaryText
                                                }
                                            >
                                                Cerrar
                                            </Text>
                                        </TouchableOpacity>
                                    </>
                                )}
                            </View>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </View>)}

            {/* ================================================== */}
            {/* MODAL AVISO */}
            {/* ================================================== */}

      {
                    modalAvisoVisible
                 && (<View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999, elevation: 999, backgroundColor: '#000000' }}>
                <View
                    style={
                        styles.modalOverlay
                    }
                >
                    <View
                        style={
                            styles.modalContent
                        }
                    >
                        <Image source={require('../../assets/humo-transparente.png')} style={{ position: 'absolute', bottom: -330, left: -170, width: 260, height: 460, opacity: 0.75, transform: [{ rotate: '20deg' }]  }} resizeMode='contain' {...({ pointerEvents: 'none' } as any)} />
                        <Image source={require('../../assets/humo-transparente.png')} style={{ position: 'absolute', top: -310, right: -150, width: 260, height: 460, opacity: 0.8, transform: [{ rotate: '-12deg' }]  }} resizeMode='contain' {...({ pointerEvents: 'none' } as any)} /><Image source={require('../../assets/logo-transparente.png')} style={{ width: 120, height: 68, marginBottom: 8 }} resizeMode='contain' {...({ pointerEvents: 'none' } as any)} />

                        <Text
                            style={
                                styles.modalTitle
                            }
                        >
                            {tituloAviso}
                        </Text>

                        <Text
                            style={
                                styles.modalMessage
                            }
                        >
                            {mensajeAviso}
                        </Text>

                        {!avisoAutomatico && (<View
                            style={{
                                flexDirection:
                                    'row',
                                gap: 10,
                                width: '100%',
                            }}
                        >
                            {callbackAviso && (
                                <TouchableOpacity
                                    style={[
                                        styles.ticketCancelButton,
                                        {
                                            flex: 1,
                                        },
                                    ]}
                                    onPress={() =>
                                        setModalAvisoVisible(
                                            false
                                        )
                                    }
                                    activeOpacity={
                                        0.8
                                    }
                                >
                                    <Text
                                        style={
                                            styles.ticketCancelButtonText
                                        }
                                    >
                                        Cancelar
                                    </Text>
                                </TouchableOpacity>
                            )}

                            <TouchableOpacity
                                style={[
                                    styles.modalButtonPrimary,
                                    callbackAviso ? { flex: 1, backgroundColor: '#ff5252' } : callbackAviso
                                        ? {
                                            flex: 1,
                                        }
                                        : {
                                            width: '100%',
                                        },
                                ]}
                                onPress={() => {
                                    const callback =
                                        callbackAviso;

                                    setModalAvisoVisible(
                                        false
                                    );

                                    setCallbackAviso(
                                        null
                                    );

                                    if (
                                        callback
                                    ) {
                                        callback();
                                    }
                                }}
                                activeOpacity={
                                    0.85
                                }
                            >
                                <Text
                                    style={[styles.modalButtonPrimaryText, callbackAviso && { color: '#ffffff' }]}
                                >


                                    {callbackAviso ? 'Sí, eliminar' : 'Aceptar'}
                                </Text>
                            </TouchableOpacity></View>)}</View></View></View>)}
        
      {modalExportarVisible && (<View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999, elevation: 999, backgroundColor: '#000000' }}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Image source={require('../../assets/logo-transparente.png')} style={{ width: 120, height: 68, marginBottom: 8 }} resizeMode="contain" />
                        <Text style={styles.modalTitle}>Exportar historial</Text>
                        <Text style={styles.modalMessage}>Elegi como queres compartirlo.</Text>
                        <TouchableOpacity style={[styles.modalButtonPrimary, { marginBottom: 10, width: '100%' }]} onPress={exportarPDF} activeOpacity={0.85}>
                            <Text style={{ color: '#030805', fontWeight: 'bold', fontSize: 15 }}>Descargar PDF</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.modalButtonPrimary, { marginBottom: 10, width: '100%' }]} onPress={enviarWhatsApp} activeOpacity={0.85}>
                            <Text style={{ color: '#030805', fontWeight: 'bold', fontSize: 15 }}>Enviar por WhatsApp</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={{ width: '100%', borderRadius: 12, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(18,192,122,0.35)' }} onPress={() => setModalExportarVisible(false)} activeOpacity={0.8}>
                            <Text style={{ color: '#12c07a', fontWeight: 'bold', fontSize: 15 }}>Cancelar</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>)}
</View>
    );
}

/*
 * ================================================================
 * ESTILOS
 * ================================================================
 */

const styles = StyleSheet.create({
    container: {
        flex: 1,
        },

    loadingContainer: {
        flex: 1,
        backgroundColor: 'transparent',
        justifyContent: 'center',
        alignItems: 'center',
    },

    topBar: { width: '100%', maxWidth: 560, alignSelf: 'center', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 14 }, brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 }, logoMini: { width: 42, height: 42 }, brandName: { fontSize: 22, fontWeight: '800', color: '#f8f9fa' },
    headerContainer: { width: '100%', maxWidth: 560, alignSelf: 'center',
        paddingHorizontal: 20,
        paddingTop: 0,
        paddingBottom: 14,
        backgroundColor: 'transparent',
        borderBottomWidth: 0,
        borderBottomColor: 'rgba(18,192,122,0.18)',
    },

    headerTopRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 0,
    },

    backButton: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: '#0a1f16',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#14532d',
    },

    backButtonText: {
        color: '#12c07a',
        fontSize: 20,
        fontWeight: 'bold',
    },

    screenTitle: {
        fontSize: 27,
        fontWeight: '800',
        color: '#f8f9fa',
    },

    trashButton: {
        width: 32,
        height: 32,
        borderRadius: 10,
        backgroundColor: '#0a1f16',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#14532d',
    },

    trashIconText: {
        fontSize: 16,
    },

    headerSubtitle: { color: '#8fa89c', fontSize: 14, marginTop: 3 },

    scrollContent: { width: '100%', maxWidth: 560, alignSelf: 'center',
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 100,
    },

    conceptCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#030805',
        borderRadius: 16,
        height: 88,
        paddingHorizontal: 14,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: 'rgba(18,192,122,0.28)',
        overflow: 'hidden',

        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 3,
    },

    cardIndicator: {
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        width: 4,
        backgroundColor: '#12c07a',
    },

    conceptInfoContainer: {
        flex: 1,
        marginLeft: 6,
        marginRight: 12,
    },

    conceptLabel: {
        color: '#ffffff',
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 3,
    },

    conceptTarifaText: {
        color: '#93a3b8',
        fontSize: 12,
    },

    historialMontoWrapper: {
        alignItems: 'flex-end',
        width: 112,
        flexShrink: 0,
    },

    historialMontoText: {
        color: '#12c07a',
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 2,
    },

    historialVerDetalle: {
        color: '#12c07a',
        fontSize: 20,
        fontWeight: '600',
    },

    resumenWrap: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20 },
    resumenCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(18,192,122,0.10)', borderWidth: 1, borderColor: 'rgba(18,192,122,0.35)', borderRadius: 20, paddingVertical: 18, paddingHorizontal: 16, marginBottom: 14 },
    resumenItem: { flex: 1, alignItems: 'center' },
    resumenDivider: { width: 1, alignSelf: 'stretch', backgroundColor: 'rgba(18,192,122,0.25)' },
    resumenLabel: { color: '#8fa89c', fontSize: 10, fontWeight: '700', letterSpacing: 1, marginBottom: 5 },
    resumenTotal: { color: '#12c07a', fontSize: 19, fontWeight: '800' },
    resumenValor: { color: '#ffffff', fontSize: 19, fontWeight: '800' },
    buscadorBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(3,8,5,0.92)', borderWidth: 1, borderColor: 'rgba(18,192,122,0.25)', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12 },
    buscadorInput: { flex: 1, color: '#ffffff', fontSize: 15, outlineStyle: 'none' } as any,
    fechaBadge: { width: 52, height: 52, borderRadius: 14, backgroundColor: 'rgba(18,192,122,0.12)', borderWidth: 1, borderColor: 'rgba(18,192,122,0.35)', justifyContent: 'center', alignItems: 'center', marginLeft: 8, marginRight: 14 },
    fechaDia: { color: '#ffffff', fontSize: 20, fontWeight: '800', lineHeight: 22 },
    fechaMes: { color: '#12c07a', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
    emptyContainer: { width: '100%', maxWidth: 520, alignSelf: 'center', marginTop: 36, marginHorizontal: 20, alignItems: 'center', paddingVertical: 44, paddingHorizontal: 30, backgroundColor: 'rgba(10,31,22,0.55)', borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(18,192,122,0.35)', borderRadius: 24 },

    emptyIconContainer: { width: 84, height: 84, borderRadius: 42, backgroundColor: 'rgba(18,192,122,0.12)', borderWidth: 1, borderColor: 'rgba(18,192,122,0.35)', justifyContent: 'center', alignItems: 'center', marginBottom: 18 },

    emptyIconText: {
        fontSize: 28,
    },

    emptyTitle: { fontSize: 20, fontWeight: '800', color: '#f8f9fa', marginBottom: 8, textAlign: 'center' },

    emptySubtitle: { fontSize: 14, color: '#8fa89c', textAlign: 'center', lineHeight: 21, maxWidth: 320 }, emptyButton: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#12c07a', borderRadius: 14, paddingVertical: 18, paddingHorizontal: 22, marginTop: 24 }, emptyButtonText: { color: '#030805', fontSize: 15, fontWeight: '800' },

    /*
     * ============================================================
     * MODALES
     * ============================================================
     */

    modalOverlay: {
        flex: 1, marginBottom: -40,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },

    modalBackground: {
        flex: 1,
        width: '100%',
        height: '100%',
        backgroundColor:
            'rgba(0, 0, 0, 0.85)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 15,
    },

    ticketContent: {
        backgroundColor: '#030805',
        borderRadius: 22,
        padding: 16,
        width: '100%',
        maxWidth: 390,
        maxHeight: '92%',
        borderWidth: 1,
        borderColor: '#14532d',
    },

    ticketHeader: {
        alignItems: 'center',
        marginBottom: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#0a1f16',
        paddingBottom: 10,
    },

    ticketTopRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
        alignItems: 'center',
        marginBottom: 2,
    },

    ticketBrandBadge: {
        color: '#12c07a',
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 2,
        textAlign: 'center',
    },

    ticketTrashButton: {
        width: 24,
        alignItems: 'flex-end',
    },

    ticketTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#ffffff',
        marginBottom: 2,
        textAlign: 'center',
    },

    ticketSubtitle: {
        fontSize: 12,
        color: '#93a3b8',
        textAlign: 'center',
    },

    ticketScrollBody: {
        maxHeight: 210,
        marginBottom: 8,
    },

    ticketItemRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },

    ticketItemLabel: {
        color: '#ffffff',
        fontSize: 13,
        fontWeight: '600',
    },

    ticketItemVal: {
        color: '#12c07a',
        fontSize: 13,
        fontWeight: 'bold',
    },

    ticketItemSubtext: {
        color: '#93a3b8',
        fontSize: 10,
        marginTop: 2,
    },

    ticketEmptyText: {
        color: '#93a3b8',
        fontSize: 12,
        textAlign: 'center',
        marginVertical: 12,
    },

    ticketDivider: {
        height: 1,
        backgroundColor: '#0a1f16',
        marginVertical: 8,
    },

    ticketSummaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
        paddingHorizontal: 4,
    },

    ticketSummaryLabel: {
        color: '#93a3b8',
        fontSize: 11,
    },

    ticketSummaryValue: {
        color: '#34d399',
        fontSize: 12,
        fontWeight: 'bold',
    },

    ticketTotalContainerCompact: {
        backgroundColor: '#030805',
        borderRadius: 12,
        paddingVertical: 8,
        paddingHorizontal: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#12c07a',
    },

    ticketTotalLabelCompact: {
        color: '#12c07a',
        fontSize: 11,
        fontWeight: 'bold',
        letterSpacing: 1,
    },

    ticketTotalValueCompact: {
        color: '#ffffff',
        fontSize: 16,
        fontWeight: '900',
    },

    fixedButtonContainer: {
        borderTopWidth: 1,
        borderTopColor: '#0a1f16',
        paddingTop: 8,
    },

    ticketCancelButton: { flex: 1, borderRadius: 12, paddingVertical: 14, alignItems: 'center', backgroundColor: 'rgba(18,192,122,0.08)', borderWidth: 1, borderColor: 'rgba(18,192,122,0.35)' },

    ticketCancelButtonText: { color: '#12c07a', fontWeight: 'bold', fontSize: 15 },

    /*
     * ============================================================
     * MODAL AVISO
     * ============================================================
     */

    modalContent: { overflow: 'hidden', backgroundColor: '#030805', borderRadius: 26, padding: 34, width: '92%', maxWidth: 420, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(18,192,122,0.3)' },

    modalIconContainer: {
        width: 48,
        height: 48,
        borderRadius: 26,
        overflow: 'hidden', backgroundColor: '#030805',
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

    modalButtonPrimary: { backgroundColor: '#12c07a', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },

    modalButtonPrimaryText: { color: '#030805', fontWeight: 'bold', fontSize: 15 },

    /*
     * ============================================================
     * EDICION
     * ============================================================
     */

    ediciontopBar: { width: '92%', maxWidth: 420, alignSelf: 'center', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 14 },
    edicionHeaderContainer: {
        flexDirection: 'row',
        gap: 6,
        width: '92%',
        marginTop: 6,
        zIndex: 10,
    },

    labelInputEdicion: {
        color: '#93a3b8',
        fontSize: 10,
        marginBottom: 2,
        fontWeight: '600',
    },

    dropdownSelector: {
        overflow: 'hidden', backgroundColor: '#030805',
        borderWidth: 1,
        borderColor: '#12c07a',
        borderRadius: 26,
        paddingHorizontal: 8,
        paddingVertical: 6,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },

    dropdownList: {
        position: 'absolute',
        top: 45,
        left: 0,
        right: 0,
        overflow: 'hidden', backgroundColor: '#030805',
        borderWidth: 1,
        borderColor: '#12c07a',
        borderRadius: 26,
        zIndex: 99,
        elevation: 5,
    },

    dropdownItem: {
        paddingVertical: 8,
        paddingHorizontal: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#0a1f16',
    },

    fechaInputsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        overflow: 'hidden', backgroundColor: '#030805',
        borderWidth: 1,
        borderColor: '#12c07a',
        borderRadius: 26,
        paddingHorizontal: 4,
        paddingVertical: 4,
        justifyContent: 'space-between',
    },

    inputFechaMini: {
        backgroundColor: 'transparent',
        color: '#12c07a',
        fontSize: 12,
        fontWeight: 'bold',
        width: 26,
        textAlign: 'center',
        paddingVertical: 4, paddingHorizontal: 0,
    },

    inputCantidadEdicion: {
        overflow: 'hidden', backgroundColor: '#030805',
        borderWidth: 1,
        borderColor: '#12c07a',
        borderRadius: 26,
        color: '#12c07a',
        paddingHorizontal: 10,
        paddingVertical: 3,
        fontSize: 13,
        fontWeight: 'bold',
        width: 75,
        textAlign: 'center',
    },
});

