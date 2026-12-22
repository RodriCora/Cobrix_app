import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    KeyboardAvoidingView,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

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

export default function HistorialScreen() {
    const router = useRouter();

    const [jornadas, setJornadas] = useState<JornadaItem[]>([]);
    const [cargando, setCargando] = useState(true);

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
    const [mensajeAviso, setMensajeAviso] = useState('');

    const [callbackAviso, setCallbackAviso] = useState<
        (() => void) | null
    >(null);

    /*
     * ============================================================
     * ALERTAS
     * ============================================================
     */

    const mostrarAlerta = (
        titulo: string,
        mensaje: string,
        onOk?: () => void
    ) => {
        setTituloAviso(titulo);
        setMensajeAviso(mensaje);
        setCallbackAviso(() => onOk || null);
        setModalAvisoVisible(true);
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
                setJornadas([]);
                return;
            }

            const lista = JSON.parse(data);

            if (!Array.isArray(lista)) {
                setJornadas([]);
                return;
            }

            lista.sort(
                (a: JornadaItem, b: JornadaItem) =>
                    new Date(b.fecha || 0).getTime() -
                    new Date(a.fecha || 0).getTime()
            );

            setJornadas(lista);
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
                    const esCombustible =
                        concepto.id ===
                        'combustible';

                    const subtotal =
                        esCombustible
                            ? cantidad
                            : valorTarifa *
                            cantidad;

                    if (esCombustible) {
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

                mostrarAlerta(
                    'Éxito',
                    'La jornada se actualizó correctamente.',
                    () => {
                        setModalDetalleVisible(false);
                        setEsEdicion(false);
                        setMostrarSelectorZona(false);
                    }
                );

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
                );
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

                setJornadas([]);

                mostrarAlerta(
                    'Historial vaciado',
                    'Se eliminaron todos los registros correctamente.'
                );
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
                    color="#bb86fc"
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
        <SafeAreaView
            style={styles.container}
            edges={[
                'top',
                'left',
                'right',
            ]}
        >
            {/* ================================================== */}
            {/* HEADER */}
            {/* ================================================== */}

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
                    <TouchableOpacity
                        onPress={() =>
                            router.back()
                        }
                        style={
                            styles.backButton
                        }
                        activeOpacity={0.7}
                    >
                        <Text
                            style={
                                styles.backButtonText
                            }
                        >
                            ←
                        </Text>
                    </TouchableOpacity>

                    <Text
                        style={
                            styles.screenTitle
                        }
                    >
                        Historial
                    </Text>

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

                <Text
                    style={
                        styles.headerSubtitle
                    }
                >
                    Registro de Jornadas
                </Text>
            </View>

            {/* ================================================== */}
            {/* LISTADO */}
            {/* ================================================== */}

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
                </View>
            ) : (
                <FlatList
                    data={jornadas}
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
                                        day: '2-digit',
                                        month: '2-digit',
                                        year: 'numeric',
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

                                <View
                                    style={
                                        styles.conceptInfoContainer
                                    }
                                >
                                    <Text
                                        style={
                                            styles.conceptLabel
                                        }
                                    >
                                        📍{' '}
                                        {item.zona ||
                                            'Zona Principal'}
                                    </Text>

                                    <Text
                                        style={
                                            styles.conceptTarifaText
                                        }
                                    >
                                        {
                                            fechaFormateada
                                        }{' '}
                                        •{' '}
                                        {item.perfil ||
                                            'Perfil'}
                                    </Text>
                                </View>

                                <View
                                    style={
                                        styles.historialMontoWrapper
                                    }
                                >
                                    <Text
                                        style={
                                            styles.historialMontoText
                                        }
                                    >
                                        $
                                        {Number(
                                            item.totalFinal ||
                                            0
                                        ).toLocaleString(
                                            'es-AR'
                                        )}
                                    </Text>

                                    <Text
                                        style={
                                            styles.historialVerDetalle
                                        }
                                    >
                                        Ver detalle
                                        {' ›'}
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

            <Modal
                animationType="slide"
                transparent
                visible={
                    modalDetalleVisible
                }
                statusBarTranslucent
                onRequestClose={() =>
                    setModalDetalleVisible(
                        false
                    )
                }
            >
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
                                        COBRIFLEX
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
                                                        color: '#bb86fc',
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
                                                                    color: '#8c95c8',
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
                                                        color: '#bb86fc',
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
                                                        color: '#bb86fc',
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
                                        color: '#8c95c8',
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
                                                color: '#8c95c8',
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
                                                                    }: $${tarifa.toLocaleString(
                                                                        'es-AR'
                                                                    )}`}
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
                                                                        color: '#bb86fc',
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
                                                                    ).toLocaleString(
                                                                        'es-AR'
                                                                    )}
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
                                                                    color: '#03dac6',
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
                                                                ).toLocaleString(
                                                                    'es-AR'
                                                                )}`}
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
                                                            {descuento.toLocaleString(
                                                                'es-AR'
                                                            )}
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
                                                    {total.toLocaleString(
                                                        'es-AR'
                                                    )}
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
                                                        '#2d204a',
                                                    marginBottom: 8,
                                                    borderColor:
                                                        '#bb86fc',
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
                                                        color: '#bb86fc',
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
            </Modal>

            {/* ================================================== */}
            {/* MODAL AVISO */}
            {/* ================================================== */}

            <Modal
                animationType="fade"
                transparent
                visible={
                    modalAvisoVisible
                }
                onRequestClose={() =>
                    setModalAvisoVisible(
                        false
                    )
                }
            >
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
                        <View
                            style={
                                styles.modalIconContainer
                            }
                        >
                            <Text
                                style={
                                    styles.modalIconText
                                }
                            >
                                ✨
                            </Text>
                        </View>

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

                        <View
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
                                    callbackAviso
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
                                    style={
                                        styles.modalButtonPrimaryText
                                    }
                                >
                                    Aceptar
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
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
        backgroundColor: '#0f0c1b',
    },

    loadingContainer: {
        flex: 1,
        backgroundColor: '#0f0c1b',
        justifyContent: 'center',
        alignItems: 'center',
    },

    headerContainer: {
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 14,
        backgroundColor: '#0f0c1b',
        borderBottomWidth: 1,
        borderBottomColor: '#1d1530',
    },

    headerTopRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 4,
    },

    backButton: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: '#1b132d',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#2d204a',
    },

    backButtonText: {
        color: '#bb86fc',
        fontSize: 20,
        fontWeight: 'bold',
    },

    screenTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#f8f9fa',
    },

    trashButton: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: '#1b132d',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#2d204a',
    },

    trashIconText: {
        fontSize: 16,
    },

    headerSubtitle: {
        fontSize: 13,
        color: '#9fa8da',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },

    scrollContent: {
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 24,
    },

    conceptCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#161026',
        borderRadius: 16,
        paddingVertical: 14,
        paddingHorizontal: 14,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#251b3d',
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
        backgroundColor: '#bb86fc',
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
        color: '#8c95c8',
        fontSize: 12,
    },

    historialMontoWrapper: {
        alignItems: 'flex-end',
    },

    historialMontoText: {
        color: '#ffffff',
        fontSize: 17,
        fontWeight: 'bold',
        marginBottom: 2,
    },

    historialVerDetalle: {
        color: '#bb86fc',
        fontSize: 11,
        fontWeight: '600',
    },

    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 30,
    },

    emptyIconContainer: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: '#1b132d',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#2d204a',
    },

    emptyIconText: {
        fontSize: 28,
    },

    emptyTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#f8f9fa',
        marginBottom: 6,
        textAlign: 'center',
    },

    emptySubtitle: {
        fontSize: 14,
        color: '#9fa8da',
        textAlign: 'center',
        lineHeight: 20,
    },

    /*
     * ============================================================
     * MODALES
     * ============================================================
     */

    modalOverlay: {
        flex: 1,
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
        backgroundColor: '#161026',
        borderRadius: 22,
        padding: 16,
        width: '100%',
        maxWidth: 390,
        maxHeight: '92%',
        borderWidth: 1,
        borderColor: '#3b2b5a',
    },

    ticketHeader: {
        alignItems: 'center',
        marginBottom: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#241a3a',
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
        color: '#bb86fc',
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
        color: '#8c95c8',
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
        color: '#bb86fc',
        fontSize: 13,
        fontWeight: 'bold',
    },

    ticketItemSubtext: {
        color: '#8c95c8',
        fontSize: 10,
        marginTop: 2,
    },

    ticketEmptyText: {
        color: '#8c95c8',
        fontSize: 12,
        textAlign: 'center',
        marginVertical: 12,
    },

    ticketDivider: {
        height: 1,
        backgroundColor: '#241a3a',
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
        color: '#8c95c8',
        fontSize: 11,
    },

    ticketSummaryValue: {
        color: '#03dac6',
        fontSize: 12,
        fontWeight: 'bold',
    },

    ticketTotalContainerCompact: {
        backgroundColor: '#0f0c1b',
        borderRadius: 12,
        paddingVertical: 8,
        paddingHorizontal: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#bb86fc',
    },

    ticketTotalLabelCompact: {
        color: '#bb86fc',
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
        borderTopColor: '#241a3a',
        paddingTop: 8,
    },

    ticketCancelButton: {
        backgroundColor: '#1b132d',
        borderRadius: 12,
        paddingVertical: 10,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#3b2b5a',
        width: '100%',
    },

    ticketCancelButtonText: {
        color: '#8c95c8',
        fontWeight: 'bold',
        fontSize: 13,
    },

    /*
     * ============================================================
     * MODAL AVISO
     * ============================================================
     */

    modalContent: {
        backgroundColor: '#1b132d',
        borderRadius: 22,
        padding: 24,
        width: '100%',
        maxWidth: 340,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#3b2b5a',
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
        borderColor: '#bb86fc',
    },

    modalIconText: {
        fontSize: 20,
    },

    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#f8f9fa',
        marginBottom: 8,
        textAlign: 'center',
    },

    modalMessage: {
        fontSize: 14,
        color: '#9fa8da',
        textAlign: 'center',
        marginBottom: 20,
        lineHeight: 20,
    },

    modalButtonPrimary: {
        backgroundColor: '#bb86fc',
        borderRadius: 12,
        paddingVertical: 10,
        width: '100%',
        alignItems: 'center',
    },

    modalButtonPrimaryText: {
        color: '#0f0c1b',
        fontWeight: 'bold',
        fontSize: 14,
    },

    /*
     * ============================================================
     * EDICION
     * ============================================================
     */

    edicionHeaderContainer: {
        flexDirection: 'row',
        gap: 6,
        width: '100%',
        marginTop: 6,
        zIndex: 10,
    },

    labelInputEdicion: {
        color: '#8c95c8',
        fontSize: 10,
        marginBottom: 2,
        fontWeight: '600',
    },

    dropdownSelector: {
        backgroundColor: '#0f0c1b',
        borderWidth: 1,
        borderColor: '#bb86fc',
        borderRadius: 8,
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
        backgroundColor: '#161026',
        borderWidth: 1,
        borderColor: '#bb86fc',
        borderRadius: 8,
        zIndex: 99,
        elevation: 5,
    },

    dropdownItem: {
        paddingVertical: 8,
        paddingHorizontal: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#241a3a',
    },

    fechaInputsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#0f0c1b',
        borderWidth: 1,
        borderColor: '#bb86fc',
        borderRadius: 8,
        paddingHorizontal: 4,
        paddingVertical: 4,
        justifyContent: 'space-between',
    },

    inputFechaMini: {
        backgroundColor: 'transparent',
        color: '#bb86fc',
        fontSize: 12,
        fontWeight: 'bold',
        width: 26,
        textAlign: 'center',
        padding: 0,
    },

    inputCantidadEdicion: {
        backgroundColor: '#0f0c1b',
        borderWidth: 1,
        borderColor: '#bb86fc',
        borderRadius: 8,
        color: '#bb86fc',
        paddingHorizontal: 10,
        paddingVertical: 3,
        fontSize: 13,
        fontWeight: 'bold',
        width: 75,
        textAlign: 'center',
    },
});