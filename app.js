const PERMANENT_SHEETS_URL = "https://script.google.com/macros/s/AKfycbz1xYqVB_M7kufxGUmafP2xLyrpOvoa6U1Gc9wDH0S2oVmZQhOyzyOCD71oQNLmRb6t/exec";

const AUTHORIZED_USERS = {
  "LUIS": "LUIS@",
  "DAMIAN": "DAMIAN@",
  "ANGELES": "ANGELES@",
  "FERNANDO": "FERNANDO@"
};

const EMPTY_CODE_TOKENS = new Set([
  "", "S/N", "SIN SERIE", "SIN CODIGO", "SIN CÓDIGO", "NO SE VISUALIZA", "EN MANTENIMIENTO"
]);

const BASE_UNPRG_DIRECTORY = {
  "FIZ": ["SALA DE LECTURA", "SALA DE LECTURA PREFERENCIAL", "GESTION ACADEMICA", "ADMINISTRACION Y CONTABILIDAD", "DECANATO", "SECRETARIA DECANATO", "MESA DE PARTES", "UNIDAD DE INVESTIGACION", "UNIDAD DE POSTGRADO", "DEPARTAMENTO ACADEMICO DE PRODUCCION ANIMAL", "SALA DE SUSTENTACION", "SALA DE SESIONES", "LAB DE PRODUCTOS CARNICOS", "LAB DE ANATOMIA, FISIOLOGIA Y REPRODUCCION ANIMAL", "LABORATORIO DE NUTRICION", "LABORATORIO DE LECHERIA Y PRODUCTOS LACTEOS", "AULA 04", "AULA 05", "OFICINA DE ASUNTOS PEDAGOGICOS", "DIRECCION DE ESCUELA PROFESIONAL", "INVESTIGACION PECUARIA"],
  "FCCBB": ["LAB DE PESQUERIA A", "LAB DE PESQUERIA B", "LAB DE MICROBIOLOGIA A", "LAB DE MICROBIOLOGIA B", "LAB DE MICROBIOLOGIA C", "LAB DE MICROBIOLOGIA D", "LAB DE MICROBIOLOGIA E", "LABORATORIO ECOLOGIA", "LABORATORIO BIOQUIMICA", "LAB DE BROMATOLOGIA", "LAB BIOLOGIA MOLECULAR", "LAB DE BIOLOGIA MOLECULAR, DE ENFERMEDADES INFECCIOSAS Y GENETICAS", "LABORATORIO DE PARASITOLOGIA", "LABORATORIO DE ANALISIS CLINICO", "LAB DE ZOOLOGIA", "SALA DE MICROSCOPIA ESPECIALIZADA 1", "CENTRO DE COMPUTO", "SALA COMPUTO", "SOPORTE TECNICO", "MUSEO", "OFICINA ADMINISTRATIVA", "AMBIENTE DOCENTE 08", "AMBIENTE DOCENTE 09", "AMBIENTE DOCENTE 10", "AMBIENTE DOCENTE 11", "AMBIENTE DOCENTE 12", "AMBIENTE DOCENTE 14", "AMBIENTE DOCENTE 15", "OFICINA DOCENTE 16", "SECRETARIA DE DECANATO", "SECRETARIA DE ADMINISTRACION", "OFICINA DE ASUNTOS PEDAGOGICOS", "DIRECCION DE ESCUELA PROFESIONAL", "DEPARTAMENTOS ACADEMICOS / PROYECCION SOCIAL", "CONTABILIDAD"],
  "FACEAC": ["SECRETARIA DE DECANATO", "SECRETARIA DE ADMINISTRACION", "RECAUDACION", "CONTABILIDAD", "OFICINA DE ASUNTOS PEDAGOGICOS", "OFICINA DE ACREDITACION", "ALMACEN", "GRADOS Y TITULOS", "DEPARTAMENTOS ACADEMICOS", "BIBLIOTECA ESPECIALIZADA", "CENTRO DE COMPUTO"],
  "FACFYM": ["SECRETARIA DE DECANATO", "DIRECCION DE ESCUELA", "INVESTIGACION", "ASUNTOS PEDAGOGICOS", "DEPARTAMENTOS ACADEMICOS", "LABORATORIO DE COMPUTACION - SOPORTE TECNICO", "UNIDAD DE CONTROL DE PERSONAL", "LABORATORIO DE FISICA", "SECRETARIA DE ADMINISTRACION"],
  "FACHSE": ["SECRETARIA DE DECANATO", "OFICINA DE INVESTIGACION", "DIRECCION DE ESCUELA - CIENCIAS DE LA COMUNICACION", "DIRECCION DE ESCUELA - EDUCACION", "SECRETARIA DE ADMINISTRACION", "BIBLIOTECA", "CENTRO DE COMPUTO"],
  "FAG": ["SECRETARIA DE ADMINISTRACION", "JEFATURA DE ADMINISTRACION", "CONTABILIDAD", "OFICINA DE ASUNTOS PEDAGOGICOS", "DIRECCION DE ESCUELA PROFESIONAL", "BIBLIOTECA ESPECIALIZADA", "LABORATORIO DE SUELOS", "DECANATO", "CENTRO DE COMPUTO"],
  "FDCP": ["SECRETARIA DE DECANATO", "OFICINA DE ASUNTOS PEDAGOGICOS", "SECRETARIA DE ADMINISTRACION", "DEPARTAMENTO ACADEMICO DE DERECHO PUBLICO", "DEPARTAMENTO ACADEMICO DE DERECHO PRIVADO", "PROGRAMA DE TITULACION", "DIRECCION DE ESCUELA", "BIBLIOTECA", "MESA DE PARTES", "SALA DE LITIGACION"],
  "FE": ["SECRETARIA DE DECANATO", "SECRETARIA DE ADMINISTRACION", "CONTABILIDAD", "OFICINA DE ASUNTOS PEDAGOGICOS", "SECCION DE POSTGRADO", "DEPARTAMENTO ACADEMICO", "CENTRO DE INVESTIGACION", "JEFATURA DE ADMINISTRACION", "SOPORTE DE COMPUTO", "CENTRO DE EXTENSION Y PROYECCION SOCIAL", "GABINETE ENFERMERIA"],
  "FIA": ["SECRETARIA DE DECANATO", "SECRETARIA DE ADMINISTRACION", "OFICINA DE ASUNTOS PEDAGOGICOS", "DIRECCION DE ESCUELA", "DEPARTAMENTO ACADEMICO", "LABORATORIO DE RECURSOS HIDRICOS", "CENTRO DE INVESTIGACION", "CENTRO DE COMPUTO"],
  "FICSA": ["SECRETARIA DE DECANATO", "OFICINA DE RELACIONES PUBLICAS", "OFICINA DE ASUNTOS PEDAGOGICOS", "DIRECCION DE ESC. PROFESIONAL - ING. DE SISTEMAS", "SOPORTE INFORMATICO", "DIRECCION DE ESCUELA PROFESIONAL - ARQUITECTURA", "SECRETARIA DE ADMINISTRACION", "CONTABILIDAD", "ALMACEN", "MESA DE PARTES", "GABINETE TOPOGRAFIA", "LABORATORIO SUELOS"],
  "FIME": ["SECRETARIA DE DECANATO", "SECRETARIA DE ADMINISTRACION", "DEPARTAMENTO ACADEMICO", "OFICINA DE ASUNTOS PEDAGOGICOS", "SECRETARIA DE DOCENTE", "SOPORTE INFORMATICO", "PROGRAMA DE TITULACION", "RECAUDACION", "BIBLIOTECA ESPECIALIZADA", "TALLERES"],
  "FIQIA": ["CONTABILIDAD", "SECRETARIA DE DECANATO", "ASUNTOS PEDAGOGICOS", "CENTRO DE INVESTIGACION", "SOPORTE INFORMATICO", "DIRECCION DE ESCUELA DE INDUSTRIAS ALIMENTARIAS", "DEPARTAMENTO ACADEMICO DE QUIMICA", "SECRETARIA DE ADMINISTRACION", "DIRECCION DE ESCUELA DE INGENIERIA QUIMICA", "PLANTA PILOTO"],
  "FMH": ["SECRETARIA DE DECANATO", "SECRETARIA DE ADMINISTRACION", "DEPARTAMENTO ACADEMICO", "OFICINA DE ASUNTOS PEDAGOGICOS", "DIRECCION DE ESCUELA PROFESIONAL", "ANFITEATRO", "LABORATORIOS"],
  "FMV": ["SECRETARIA DE DECANATO", "SECRETARIA DE ADMINISTRACION", "INVESTIGACION", "OFICINA DE ASUNTOS PEDAGOGICOS", "CLINICA VETERINARIA", "LABORATORIOS"],
  "RECTORADO": ["SECRETARIA RECTORADO", "OFICINA CENTRAL DE INFORMAC. Y RELAC. PUBLICAS", "PROYECTOS Y CONVENIOS", "COMITE ELECTORAL", "RADIO UNIVERSITARIA - CABINA"],
  "SECRETARIA GENERAL": ["JEFATURA", "SECRETARIA", "OFICINA DE ADMINISTRACION DOCUMENTARIA Y ARCHIVO", "OFICINA DE GRADOS Y TITULOS", "TRAMITE DOCUMENTARIO"],
  "ASESORIA JURIDICA": ["JEFATURA", "SECRETARIA", "ASESORIA LEGAL"],
  "OFICINA CENTRAL DE PLANIFICACION Y PRESUPUESTO": ["JEFATURA", "SECRETARIA", "OFICINA DE PLANEAMIENTO", "OFICINA DE PRESUPUESTO", "OFICINA DE RACIONALIZACION", "OFICINA DE ESTADISTICA"],
  "OFICINA CENTRAL DE INFORMATICA (OTI)": ["JEFATURA", "SECRETARIA", "AREA ADMINISTRATIVA", "DESARROLLO WEB", "RED TELEMATICA - CONECTIVIDAD, REDES Y SOPORTE", "RED TELEMATICA - SEGURIDAD, SERVIDORES Y BASE DE DATOS", "AMBIENTES DE LA OFICINA DE TECNOLOGIAS DE LA INFORMACION"],
  "VICERRECTORADO ADMINISTRATIVO": ["SECRETARIA", "ASISTENTE ADMINISTRATIVO"],
  "OFICINA CENTRAL DE ADMINISTRACION": ["JEFATURA", "SECRETARIA"],
  "OFICINA DE ABASTECIMIENTO": ["JEFATURA", "SECRETARIA", "UNIDAD DE PROGRAMACION", "UNIDAD DE ALMACEN", "UNIDAD DE COMPRAS", "MARGESI"],
  "OFICINA DE CONTABILIDAD GENERAL": ["JEFATURA", "SECRETARIA", "INTEGRACION CONTABLE", "AFECTACION PRESUPUESTARIA", "AFECTACION PRESUPUESTARIA - SIAF"],
  "OFICINA DE TESORERIA GENERAL": ["JEFATURA", "SECRETARIA", "UNIDAD DE INGRESOS Y EGRESOS", "UNIDAD DE CONTROL PREVIO JEFATURA", "CONTROL PREVIO"],
  "OFICINA CENTRAL DE PERSONAL": ["JEFATURA", "SECRETARIA", "ASESORIA JURIDICA", "REMUNERACIONES", "PLANILLAS", "CONSTANCIAS Y LIQUIDACIONES", "CAPACITACION", "CONTROL DE PERSONAL", "UNIDAD DE SEGURIDAD Y VIGILANCIA"],
  "OFICINA CENTRAL DE BIENESTAR UNIVERSITARIO": ["JEFATURA", "SECRETARIA", "SERVICIO SOCIAL", "OFICINA DE DEPORTES"],
  "OFICINA CENTRAL DE OBRAS": ["JEFATURA", "SECRETARIA", "ALMACEN"],
  "OFICINA CENTRAL DE TRANSPORTES": ["SECRETARIA"],
  "COOPERACION TECNICA": ["SECRETARIA"],
  "VICERRECTORADO ACADEMICO": ["SECRETARIA", "COMISION PERMANENTE"],
  "OFICINA CENTRAL DE ASUNTOS ACADEMICOS": ["JEFATURA", "SECRETARIA", "OFICINA DE COMPUTO", "OFICINA DE REGISTROS ACADEMICOS"],
  "OFICINA CENTRAL DE ADMISION": ["JEFATURA", "SECRETARIA", "INSCRIPCIONES"],
  "UNIDAD DE PRODUCCION Y SERVICIOS ACADEMICOS": ["IMPRESIONES Y PUBLICACIONES", "SECRETARIA DE IMPRESIONES Y PUBLICACIONES"],
  "OFICINA CENTRAL DE INVESTIGACION": ["JEFATURA", "SECRETARIA"],
  "OFICINA DE PROYECCION SOC. Y EXT. UNIVERSITARIA": ["JEFATURA", "SECRETARIA"],
  "OFICINA CENTRAL DE BIBLIOTECA": ["JEFATURA", "PROCESOS TECNICOS", "SECRETARIA"],
  "CENTRO PRE UNIVERSITARIO (CPU-UNPRG)": ["DIRECCION GENERAL", "DIRECTOR ADMINISTRATIVO", "DIRECTOR ACADEMICO", "BIBLIOTECA", "COMPUTO", "CONTABILIDAD CPU"],
  "ESCUELA DE POSTGRADO": ["SECRETARIA", "SECRETARIA DIRECCION DE ESCUELA", "SOPORTE Y LABORATORIO DE COMPUTO"],
  "ORGANO DE CONTROL INSTITUCIONAL (OCI)": ["JEFATURA", "SECRETARIA"]
};

let learnedDirectory = JSON.parse(localStorage.getItem("unprg_learned_dir_v10") || "{}");

function getMergedDirectory() {
  const merged = {};
  Object.keys(BASE_UNPRG_DIRECTORY).forEach(k => {
    merged[k] = new Set(BASE_UNPRG_DIRECTORY[k]);
  });
  Object.keys(learnedDirectory).forEach(k => {
    if (!merged[k]) merged[k] = new Set();
    (learnedDirectory[k] || []).forEach(area => merged[k].add(area));
  });
  return merged;
}

function learnLocation(facultad, area) {
  if (!facultad || !area) return;
  if (!learnedDirectory[facultad]) learnedDirectory[facultad] = [];
  if (!learnedDirectory[facultad].includes(area)) {
    learnedDirectory[facultad].push(area);
    localStorage.setItem("unprg_learned_dir_v10", JSON.stringify(learnedDirectory));
    refreshDirectoryDatalists();
  }
}

const COMMON_MODELS = {
  "MONITOR": ["S24D400GAL", "C24-40", "D22238FD0", "HSD-0131-K", "HP P22H G4", "HP P24 G5", "V214A", "E233"],
  "CPU": ["HP PRO SFF 400 G9", "HP ELITE SFF 800 G9", "HP PRODESK 600 G4 SFF", "HP PRODESK 400 G7", "THINKCENTRE M73"],
  "UPS": ["AUR-650-LCD-USB", "AUR-1000-LCD-USB", "NT-1012U"],
  "IMPRESORA": ["WF-C5891", "WF-5891", "WF-5890", "L14150", "WORKFORCE PRO EM-C8100", "IMC2010", "IMC200"],
  "PROYECTOR": ["BL 695WI+", "BRIGHTLINK 485WI+", "BL 475 WI+", "VPL-EX276"],
  "TECLADO": ["TPA-P001K", "TPA-L001K", "TPA-D005K", "KU-1469", "HSA-C001K"],
  "LAPTOP": ["THINKPAD L14 GEN1", "LATITUDE 3510", "PROBOOK 650 G3"],
  "PANTALLA INTERACTIVA": ["SMART BOARD", "SAMSUNG FLIP", "VIEWSONIC VIEWBOARD"]
};

// BASE INICIAL DE LOS 407 CÓDIGOS PATRIMONIALES ANTERIORES
const INITIAL_PATRIMONIALS = new Set([
  "01862-25","07649-25","02450-25","01688-25","07546-25","02095-25","05903-25","01161-24","01601-24","00155-25","07593-25",
  "05928-25","01214-24","01544-24","07585-25","05858-25","00538-25","78095-18","78661-18","07580-25","78662-18","63246-12",
  "05592-25","01167-24","01594-24","07678-25","78890-18","01694-24","05870-25","00537-25","61932-12","65655-13","50784-08",
  "01832-25","02186-25","07675-25","01072-23","78787-18","05577-25","78352-18","01176-21","78136-18","78351-18","69911-15",
  "01182-21","01123-21","07180-25","78260-18","79443-18","76024-28","78259-18","07274-25","79055-18","01178-21","76367-18",
  "07204-25","01206-21","65598-13","80274-19","78283-18","07308-25","01210-21","01195-21","01188-21","05323-25","00454-25",
  "07181-25","01196-21","74779-17","07162-25","74778-17","74780-17","78378-18","07172-25","78204-18","78377-18","82422-19",
  "06128-25","82425-19","82423-19","82424-19","06149-25","82426-19","82421-19","01166-21","69912-15","64644-13","82701-19",
  "82420-19","00271-20","00439-20","01198-21","78319-18","05966-25","78186-18","00451-25","01216-23","01042-23","08164-25",
  "04975-25","71237-16","69914-15","71706-16","01108-23","01028-23","07524-25","78042-18","79092-18","07145-25","01113-23",
  "01026-23","01252-23","06908-25","78039-18","79026-18","01731-24","03109-25","01112-23","01331-23","07095-25","01111-23",
  "01021-23","06055-25","00410-22","67218-14","01110-23","01030-23","7142-25","01677-24","06795-25","68215-14","01106-23",
  "01024-23","07548-25","01105-23","01023-23","06956-25","01107-23","01027-23","07094-25","00528-25","74798-17","01109-23",
  "01025-23","07340-25","01115-23","01029-23","07389-25","01202-21","01184-21","01201-21","07399-25","65581-13","66055-13",
  "65491-13","69605-14","69397-14","69588-14","59316-11","69587-14","69403-14","69604-14","69593-14","80242-19","69608-14",
  "49817-08","69392-14","69586-14","60169-11","49148-08","78372-18","78185-18","54117-09","78302-18","78148-18","78301-18",
  "82427-19","01204-21","01190-21","01203-21","07192-25","06561-25","79614-18","74993-17","78274-18","78167-18","78273-18",
  "49074-08","02089-25","01878-25","07568-25","01837-25","02209-25","07567-25","00527-25","05896-25","01215-24","01596-24",
  "00196-24","01162-24","01600-24","005396-25","05897-25","07619-25","78116-18","78813-18","78814-18","07645-25","01218-24",
  "01431-24","06959-25","01220-28","01595-24","07658-25","00741-25","05868-25","69404-14","65461-13","69589-14","07329-25",
  "01181-21","01205-21","06796-25","01194-21","82225-19","77972-18","01209-21","05907-25","78284-18","64643-13","07669-25",
  "01867-25","02092-25","07583-25","01693-25","02449-25","06926-25","63243-12","07618-25","01946-25","02231-25","07660-25",
  "01796-25","02091-25","05606-25","61883-12","63245-12","07624-25","01834-25","02203-25","07670-25","01835-25","02204-25",
  "07671-25","78133-18","78887-18","78888-18","80108-19","79593-18","07674-25","01830-25","02170-25","00535-25","05878-25",
  "63244-12","05874-25","01221-24","01597-24","07694-25","01831-25","02171-25","05599-25","80126-19","80107-19","05590-25",
  "01183-21","07118-25","01215-21","79624-18","01216-21","81408-18","80289-19","78788-18","07103-25","71703-16","80106-19",
  "05595-25","01179-21","01211-21","06883-25","80105-19","05594-25","01934-25","02129-25","0768-25","03572-25","07700-25",
  "03695-25","04478-25","07710-25","03793-25","04246-25","07409-25","03795-25","04486-25","07696-25","03575-25","04511-25",
  "07424-25","03621-25","04528-25","07714-25","03694-25","04086-25","07699-25","03574-25","04342-25","07683-25","03696-25",
  "04481-25","07716-25","79449-18","01187-21","01197-21","49266-08","78376-18","72310-17","03626-25","04507-25","7695-25",
  "03758-25","04503-25","07412-25","03625-25","04489-25","07729-25","03693-25","04494-25","07715-25","03552-25","04501-25",
  "07719-25","03554-25","04512-25","07703-25","03816-25","04496-25","05600-25","74998-17"
]);

const SERIES_PATTERNS = [
  { prefixes: ["0WUX", "OWUX"], suggestPrefixes: ["0WUXHNAY601"], expectedLen: "14-15 caracteres", equipo: "MONITOR", marca: "SAMSUNG", models: ["S24D400GAL"] },
  { prefixes: ["3CM"], suggestPrefixes: ["3CM333", "3CM324", "3CM042"], expectedLen: "10 caracteres", equipo: "MONITOR", marca: "HP", models: ["HSD-0131-K", "HP P22H G4", "HP P24 G5", "HSD-0043-K"] },
  { prefixes: ["CNC"], suggestPrefixes: ["CNC834", "CNC837", "CNC004"], expectedLen: "10 caracteres", equipo: "MONITOR", marca: "HP", models: ["V214A", "E233", "HS7ND-9101-A"] },
  { prefixes: ["63DCKAR", "V9-", "Y9-", "V90", "Y90"], suggestPrefixes: ["V9-0DW", "63DCKAR6WW"], expectedLen: "8-10 caracteres", equipo: "MONITOR", marca: "LENOVO", models: ["C24-40", "D22238FD0"] },
  { prefixes: ["V528"], suggestPrefixes: ["V5280"], expectedLen: "9 caracteres", equipo: "MONITOR", marca: "LENOVO", models: ["LT2013EWA", "LT213SWA"] },
  { prefixes: ["4CE"], suggestPrefixes: ["4CE526D", "4CE526C"], expectedLen: "10 caracteres", equipo: "CPU", marca: "HP", models: ["HP PRO SFF 400 G9"] },
  { prefixes: ["MXL4"], suggestPrefixes: ["MXL413", "MXL414"], expectedLen: "10 caracteres", equipo: "CPU", marca: "HP", models: ["HP ELITE SFF 800 G9"] },
  { prefixes: ["MXL835", "MXL83", "MXL9", "MXL"], suggestPrefixes: ["MXL8351", "MXL835", "MXL836", "MXL910", "MXL413"], expectedLen: "10 caracteres", equipo: "CPU", marca: "HP", models: ["HP PRODESK 600 G4 SFF", "HP ELITE SFF 800 G9"] },
  { prefixes: ["1CZ"], suggestPrefixes: ["1CZ111", "1CZ112"], expectedLen: "10 caracteres", equipo: "CPU", marca: "HP", models: ["HP PRODESK 400 G7"] },
  { prefixes: ["MJ01", "WJ01"], suggestPrefixes: ["MJ01A", "WJ01A"], expectedLen: "8 caracteres", equipo: "CPU", marca: "LENOVO", models: ["THINKCENTRE M73", "A12A00"] },
  { prefixes: ["EL43"], suggestPrefixes: ["EL432"], expectedLen: "12 caracteres", equipo: "UPS", marca: "@FASE", models: ["AUR-650-LCD-USB"] },
  { prefixes: ["EL63"], suggestPrefixes: ["EL634", "EL635"], expectedLen: "12 caracteres", equipo: "UPS", marca: "@FASE", models: ["AUR-1000-LCD-USB"] },
  { prefixes: ["9CP"], suggestPrefixes: ["9CP410"], expectedLen: "10 caracteres", equipo: "TECLADO", marca: "HP", models: ["TPA-P001K"] },
  { prefixes: ["BKTAR"], suggestPrefixes: ["BKTAR0"], expectedLen: "14 caracteres", equipo: "TECLADO", marca: "HP", models: ["TPA-P001K", "TPA-L001K", "TPA-D005K"] },
  { prefixes: ["BEXJ", "BECJ"], suggestPrefixes: ["BEXJ40"], expectedLen: "14 caracteres", equipo: "TECLADO", marca: "HP", models: ["KU-1469"] },
  { prefixes: ["7CL"], suggestPrefixes: ["7CL521", "7CL522"], expectedLen: "10 caracteres", equipo: "TECLADO", marca: "HP", models: ["HSA-C001K"] },
  { prefixes: ["X6QL"], suggestPrefixes: ["X6QL036"], expectedLen: "10 caracteres", equipo: "IMPRESORA", marca: "EPSON", models: ["L14150"] },
  { prefixes: ["XCRC"], suggestPrefixes: ["XCRC01"], expectedLen: "10 caracteres", equipo: "IMPRESORA", marca: "EPSON", models: ["WF-C5891", "WF-5891"] },
  { prefixes: ["XBJZ"], suggestPrefixes: ["XBJZ01"], expectedLen: "10 caracteres", equipo: "IMPRESORA", marca: "EPSON", models: ["WF-5890"] },
  { prefixes: ["XCVD"], suggestPrefixes: ["XCVD00"], expectedLen: "10 caracteres", equipo: "IMPRESORA", marca: "EPSON", models: ["WORKFORCE PRO EM-C8100"] },
  { prefixes: ["X28E"], suggestPrefixes: ["X28E00"], expectedLen: "10 caracteres", equipo: "PROYECTOR", marca: "EPSON", models: ["BL 695WI+", "BL 595 WI+"] },
  { prefixes: ["QTUF"], suggestPrefixes: ["QTUF45"], expectedLen: "10 caracteres", equipo: "PROYECTOR", marca: "EPSON", models: ["BRIGHTLINK 485WI+"] }
];

const MODEL_SERIAL_LENGTHS = {
  "HP PRODESK 600 G4 SFF": "10 caracteres (ej. MXL8351R4S)",
  "HP PRO SFF 400 G9": "10 caracteres (ej. 4CE526D...)",
  "HP ELITE SFF 800 G9": "10 caracteres (ej. MXL413...)",
  "HP PRODESK 400 G7": "10 caracteres (ej. 1CZ111...)",
  "THINKCENTRE M73": "8 caracteres (ej. MJ01A...)",
  "S24D400GAL": "14-15 caracteres (ej. 0WUXHNAY601...)",
  "C24-40": "8-10 caracteres (ej. V9-0DW...)",
  "D22238FD0": "8-10 caracteres",
  "HSD-0131-K": "10 caracteres (ej. 3CM333...)",
  "HP P22H G4": "10 caracteres (ej. 3CM...)",
  "HP P24 G5": "10 caracteres (ej. 3CM...)",
  "V214A": "10 caracteres (ej. CNC...)",
  "E233": "10 caracteres (ej. CNC...)",
  "AUR-650-LCD-USB": "12 caracteres (ej. EL432...)",
  "AUR-1000-LCD-USB": "12 caracteres (ej. EL634...)",
  "WF-C5891": "10 caracteres (ej. XCRC01...)",
  "WF-5891": "10 caracteres (ej. XCRC01...)",
  "WF-5890": "10 caracteres (ej. XBJZ01...)",
  "L14150": "10 caracteres (ej. X6QL036...)",
  "WORKFORCE PRO EM-C8100": "10 caracteres (ej. XCVD00...)",
  "BL 695WI+": "10 caracteres (ej. X28E00...)",
  "BRIGHTLINK 485WI+": "10 caracteres (ej. QTUF45...)",
  "TPA-P001K": "10-14 caracteres (ej. 9CP410...)",
  "KU-1469": "14 caracteres (ej. BEXJ40...)"
};

const LABEL_MODEL_RULES = [
  { keywords: ["C24-40", "C2440", "63DC-KAR"], equipo: "MONITOR", marca: "LENOVO", modelo: "C24-40" },
  { keywords: ["D22238FD0"], equipo: "MONITOR", marca: "LENOVO", modelo: "D22238FD0" },
  { keywords: ["S24D400", "LS24D400"], equipo: "MONITOR", marca: "SAMSUNG", modelo: "S24D400GAL" },
  { keywords: ["HSD-0131", "0131-K"], equipo: "MONITOR", marca: "HP", modelo: "HSD-0131-K" },
  { keywords: ["P22H G4"], equipo: "MONITOR", marca: "HP", modelo: "HP P22H G4" },
  { keywords: ["P24 G5"], equipo: "MONITOR", marca: "HP", modelo: "HP P24 G5" },
  { keywords: ["V214A"], equipo: "MONITOR", marca: "HP", modelo: "V214A" },
  { keywords: ["E233"], equipo: "MONITOR", marca: "HP", modelo: "E233" },
  { keywords: ["400 G9"], equipo: "CPU", marca: "HP", modelo: "HP PRO SFF 400 G9" },
  { keywords: ["800 G9"], equipo: "CPU", marca: "HP", modelo: "HP ELITE SFF 800 G9" },
  { keywords: ["600 G4"], equipo: "CPU", marca: "HP", modelo: "HP PRODESK 600 G4 SFF" },
  { keywords: ["400 G7"], equipo: "CPU", marca: "HP", modelo: "HP PRODESK 400 G7" },
  { keywords: ["THINKCENTRE", "M73"], equipo: "CPU", marca: "LENOVO", modelo: "THINKCENTRE M73" },
  { keywords: ["AUR-1000", "1000-LCD"], equipo: "UPS", marca: "@FASE", modelo: "AUR-1000-LCD-USB" },
  { keywords: ["AUR-650", "650-LCD"], equipo: "UPS", marca: "@FASE", modelo: "AUR-650-LCD-USB" },
  { keywords: ["L14150"], equipo: "IMPRESORA", marca: "EPSON", modelo: "L14150" },
  { keywords: ["C5891", "5891"], equipo: "IMPRESORA", marca: "EPSON", modelo: "WF-C5891" },
  { keywords: ["5890"], equipo: "IMPRESORA", marca: "EPSON", modelo: "WF-5890" },
  { keywords: ["C8100"], equipo: "IMPRESORA", marca: "EPSON", modelo: "WORKFORCE PRO EM-C8100" },
  { keywords: ["695WI"], equipo: "PROYECTOR", marca: "EPSON", modelo: "BL 695WI+" },
  { keywords: ["485WI"], equipo: "PROYECTOR", marca: "EPSON", modelo: "BRIGHTLINK 485WI+" },
  { keywords: ["TPA-P001K", "HP 125 WIRED"], equipo: "TECLADO", marca: "HP", modelo: "TPA-P001K" },
  { keywords: ["TPA-L001K"], equipo: "TECLADO", marca: "HP", modelo: "TPA-L001K" },
  { keywords: ["KU-1469"], equipo: "TECLADO", marca: "HP", modelo: "KU-1469" }
];

const FORBIDDEN_SERIAL_WORDS = new Set([
  "NUMBER", "NUMBRE", "NUMER", "SERIAL", "SERIE", "MODEL", "MODELO",
  "PRODUCT", "DESKTOP", "MONITOR", "LENOVO", "SAMSUNG", "EPSON", "HEWLETT",
  "PACKARD", "CHINA", "VIETNAM", "INPUT", "OUTPUT", "VOLTAGE", "CURRENT",
  "WARRANTY", "LIMITED", "VERSION", "COPYRIGHT", "RESERVED", "RIGHTS"
]);

const NON_SERIAL_PREFIXES = ["8Y974", "9E66", "5D11K", "LS24D", "63DC-", "CA03", "RUC", "20300", "210164", "266C9A", "M27527", "M27881"];

let currentUser = localStorage.getItem("unprg_active_user_v10") || "";
let sessionRecords = JSON.parse(localStorage.getItem("unprg_session_v10") || "[]");
let offlineQueue = JSON.parse(localStorage.getItem("unprg_offline_v10") || "[]");
let cloudRecords = [];
let hasInitialCloudSync = false;
let isSyncing = false;
let mediaStream = null;
let videoTrack = null;
let torchEnabled = false;
let scanLoopActive = false;
let activeField = "serie";
let activeMode = "barcode";
let zxingReader = null;
let savedModalTimer = null;

function selectLoginUser(name, el) {
  pickUser(name, el);
}

function doLogin() {
  const rawUser = document.getElementById("login-user").value || "";
  const rawPass = document.getElementById("login-pass").value || "";
  const user = rawUser.trim().toUpperCase();
  const pass = rawPass.trim().toUpperCase();
  const errBox = document.getElementById("login-error");

  if (!user) {
    errBox.textContent = "⛔ Selecciona tu usuario antes de continuar.";
    errBox.style.display = "block";
    return;
  }

  if (!AUTHORIZED_USERS[user]) {
    errBox.textContent = "⛔ Usuario no autorizado.";
    errBox.style.display = "block";
    return;
  }

  if (!pass) {
    errBox.textContent = "⛔ Ingresa tu contraseña.";
    errBox.style.display = "block";
    return;
  }

  if (pass !== AUTHORIZED_USERS[user]) {
    errBox.textContent = "⛔ Usuario o contraseña incorrectos.";
    errBox.style.display = "block";
    return;
  }

  currentUser = user;
  localStorage.setItem("unprg_active_user_v10", currentUser);
  errBox.style.display = "none";
  document.getElementById("login-screen").style.display = "none";
  document.getElementById("active-user-badge").textContent = `👤 ${currentUser}`;
  playBeep(1050, 120);
}

function logoutUser() {
  currentUser = "";
  localStorage.removeItem("unprg_active_user_v10");
  document.getElementById("login-pass").value = "";
  document.getElementById("login-screen").style.display = "flex";
}

window.onload = () => {
  const statusEl = document.getElementById("script-status");
  if (statusEl) {
    statusEl.textContent = "✅ Sistema listo (v14)";
  }

  if (currentUser && AUTHORIZED_USERS[currentUser]) {
    document.getElementById("login-screen").style.display = "none";
    document.getElementById("active-user-badge").textContent = `👤 ${currentUser}`;
  }

  refreshDirectoryDatalists();
  document.getElementById("facultad").value = "FIZ";
  onFacultadChange();
  updateHelperChips();
  renderLiveFeed();
  updateOfflineUI();
  syncCloud(false);

  setInterval(() => {
    syncCloud(false);
  }, 6000);
};

function refreshDirectoryDatalists() {
  const merged = getMergedDirectory();
  const facDl = document.getElementById("facultades-list");
  facDl.innerHTML = "";
  Object.keys(merged).sort().forEach(f => {
    const o = document.createElement("option");
    o.value = f;
    facDl.appendChild(o);
  });
  onFacultadChange();
}

function onFacultadChange() {
  const f = (document.getElementById("facultad").value || "").trim().toUpperCase();
  const merged = getMergedDirectory();
  const dl = document.getElementById("areas-list");
  dl.innerHTML = "";
  const areas = merged[f] ? Array.from(merged[f]).sort() : [];
  areas.forEach(a => {
    const o = document.createElement("option");
    o.value = a;
    dl.appendChild(o);
  });
}

function sanitizeCode(raw) {
  return String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/^\*+|\*+$/g, "")
    .replace(/^(?:SERIAL\s*(?:NUMBER|NUMBRE|NO\.?)?|S\/N|SN|N[°º]\s*SERIE)[:\s.-]*/i, "")
    .trim();
}

function setSinCodigoPat() {
  const inp = document.getElementById("cod-patrimonial");
  inp.value = "SIN CODIGO";
  validateCodes();
  playBeep(880, 80);
}

function setSinSerie() {
  const inp = document.getElementById("serie");
  inp.value = "SIN SERIE";
  document.getElementById("serie-prefix-chips").innerHTML = "";
  validateCodes();
  playBeep(880, 80);
}

function onPatrimonialInput() {
  const inp = document.getElementById("cod-patrimonial");
  let raw = String(inp.value || "").toUpperCase();

  if (raw === "SIN CODIGO" || raw === "SIN CÓDIGO") {
    inp.value = "SIN CODIGO";
    validateCodes();
    return;
  }

  if (/^S(I(N(\s*(C(O(D(I(G(O)?)?)?)?)?)?)?)?)?$/.test(raw)) {
    inp.value = raw;
    validateCodes();
    return;
  }

  const digits = raw.replace(/\D/g, "").slice(0, 7);
  if (digits.length <= 5) {
    inp.value = digits;
  } else {
    inp.value = `${digits.slice(0, 5)}-${digits.slice(5, 7)}`;
  }

  validateCodes();
}

function isValidPatrimonialFormat(val) {
  if (val === "SIN CODIGO") return true;
  return /^\d{5}-\d{2}$/.test(val);
}

function updateSerieLengthHint() {
  const mod = (document.getElementById("modelo").value || "").trim().toUpperCase();
  const hintEl = document.getElementById("serie-length-hint");
  if (!hintEl) return;

  if (mod && MODEL_SERIAL_LENGTHS[mod]) {
    hintEl.textContent = `📏 ${MODEL_SERIAL_LENGTHS[mod]}`;
    return;
  }

  if (mod) {
    const sameModelSeries = getMergedLiveRecords()
      .filter(r => String(r.modelo || "").toUpperCase() === mod && !EMPTY_CODE_TOKENS.has(String(r.serie || "").toUpperCase()))
      .map(r => String(r.serie || "").trim().length);
    if (sameModelSeries.length > 0) {
      const avg = Math.round(sameModelSeries.reduce((a, b) => a + b, 0) / sameModelSeries.length);
      hintEl.textContent = `📏 ~${avg} caracteres en este modelo (libre)`;
      return;
    }
  }

  hintEl.textContent = "Longitud libre según modelo";
}

function onSerieInput() {
  let rawVal = document.getElementById("serie").value;
  let clean = sanitizeCode(rawVal);

  if (clean.startsWith("OWUX")) {
    clean = "0WUX" + clean.slice(4);
    document.getElementById("serie").value = clean;
  } else if (clean.startsWith("Y9-")) {
    clean = "V9-" + clean.slice(3);
    document.getElementById("serie").value = clean;
  }

  const prefixContainer = document.getElementById("serie-prefix-chips");
  prefixContainer.innerHTML = "";
  const hintEl = document.getElementById("serie-length-hint");

  if (!EMPTY_CODE_TOKENS.has(clean) && clean.length >= 2 && clean.length <= 8) {
    const suggestions = new Map();

    SERIES_PATTERNS.forEach(rule => {
      (rule.suggestPrefixes || []).forEach(sp => {
        if (sp.startsWith(clean) && sp !== clean) {
          suggestions.set(sp, `${rule.equipo} ${rule.models[0]} (${rule.expectedLen})`);
        }
      });
    });

    const allLive = getMergedLiveRecords();
    allLive.forEach(r => {
      const s = String(r.serie || "").toUpperCase();
      if (!EMPTY_CODE_TOKENS.has(s) && s.startsWith(clean) && s.length >= 8) {
        [s.slice(0, 7), s.slice(0, 6)].forEach(pref => {
          if (pref.startsWith(clean) && pref !== clean && !suggestions.has(pref)) {
            const desc = `${r.equipo || ""} ${r.modelo || ""}`.trim();
            suggestions.set(pref, desc ? `${desc} (${s.length} car.)` : `${s.length} caracteres`);
          }
        });
      }
    });

    Array.from(suggestions.entries()).slice(0, 6).forEach(([pref, label]) => {
      const chip = document.createElement("span");
      chip.className = "chip chip-serie";
      chip.textContent = label ? `⚡ ${pref}... → ${label}` : `⚡ ${pref}...`;
      chip.onclick = () => {
        const inp = document.getElementById("serie");
        inp.value = pref;
        inp.focus();
        onSerieInput();
      };
      prefixContainer.appendChild(chip);
    });
  }

  const autoBox = document.getElementById("alert-auto");
  autoBox.style.display = "none";

  if (!EMPTY_CODE_TOKENS.has(clean)) {
    let matchedRule = null;
    for (const rule of SERIES_PATTERNS) {
      if (rule.prefixes.some(pref => clean.startsWith(pref))) {
        matchedRule = rule;
        break;
      }
    }

    if (matchedRule) {
      if (hintEl) hintEl.textContent = `📏 ${matchedRule.expectedLen} (actual: ${clean.length})`;
      if (!document.getElementById("lock-equipment").checked) {
        setEquipo(matchedRule.equipo);
        setMarca(matchedRule.marca);
        document.getElementById("modelo").value = matchedRule.models[0];
        autoBox.textContent = `✨ Patrón reconocido: ${matchedRule.equipo} ${matchedRule.marca} → ${matchedRule.models[0]} (${matchedRule.expectedLen})`;
        autoBox.style.display = "block";
      }
    } else if (clean.length >= 4) {
      const allLive = getMergedLiveRecords();
      let similar = null;
      for (let len = Math.min(7, clean.length); len >= 4; len--) {
        const pref = clean.slice(0, len);
        similar = allLive.find(r => {
          const rs = String(r.serie || "").toUpperCase();
          return !EMPTY_CODE_TOKENS.has(rs) && rs.startsWith(pref) && r.equipo;
        });
        if (similar) break;
      }

      if (similar) {
        const refLen = String(similar.serie || "").trim().length;
        if (hintEl) hintEl.textContent = `📏 ~${refLen} caracteres (actual: ${clean.length})`;
        if (!document.getElementById("lock-equipment").checked) {
          setEquipo(similar.equipo);
          if (similar.marca) setMarca(similar.marca);
          if (similar.modelo) document.getElementById("modelo").value = similar.modelo;
          autoBox.textContent = `✨ Patrón aprendido de data: ${similar.equipo} ${similar.marca || ""} → ${similar.modelo || ""} (~${refLen} car.)`;
          autoBox.style.display = "block";
        }
      } else {
        updateSerieLengthHint();
      }
    }
  }

  validateCodes();
}

function setEquipo(eq) {
  document.getElementById("equipo").value = eq;
  document.querySelectorAll("#equipo-chips .chip").forEach(c => {
    c.classList.toggle("active", c.textContent === eq);
  });
  updateHelperChips();
}

function setMarca(m) {
  document.getElementById("marca").value = m;
  document.querySelectorAll("#marca-chips .chip").forEach(c => {
    c.classList.toggle("active", c.textContent === m);
  });
  updateHelperChips();
}

function updateHelperChips() {
  const eq = document.getElementById("equipo").value.trim().toUpperCase();
  const modContainer = document.getElementById("modelo-chips");
  modContainer.innerHTML = "";
  const list = COMMON_MODELS[eq] || [];
  list.forEach(mod => {
    const span = document.createElement("span");
    span.className = "chip chip-sub";
    span.textContent = mod;
    span.onclick = () => {
      document.getElementById("modelo").value = mod;
      updateSerieLengthHint();
    };
    modContainer.appendChild(span);
  });
  updateSerieLengthHint();
}

// VALIDACIÓN CON AVISO DETALLADO DE LA DATA ANTERIOR Y ACTUAL
function validateCodes() {
  const pat = sanitizeCode(document.getElementById("cod-patrimonial").value);
  const ser = sanitizeCode(document.getElementById("serie").value);
  const dupBox = document.getElementById("alert-dup");
  const patWarnBox = document.getElementById("alert-pat-warn");
  const btnSave = document.getElementById("btn-save");

  let blockMsg = "";
  let warnPatMsg = "";
  const allRecords = getMergedLiveRecords();

  if (pat && !isValidPatrimonialFormat(pat)) {
    warnPatMsg = "⚠️ Formato Patrimonial: debe tener 5 dígitos, guion y 2 dígitos (ej. 77797-18) o presionar SIN CODIGO.";
  }

  // Coincidencia de SERIE con detalle completo de la data previa
  if (!EMPTY_CODE_TOKENS.has(ser)) {
    const serHit = allRecords.find(r => String(r.serie || "").trim().toUpperCase() === ser);
    if (serHit) {
      blockMsg = `⛔ CÓDIGO DE SERIE SE REPITE CON DATA ANTERIOR: La Serie "${ser}" ya pertenece a ID #${serHit.id} → ${serHit.equipo} ${serHit.marca || ""} ${serHit.modelo || ""} | Pat: ${serHit.codPatrimonial} | Ubicación: ${serHit.facultad} - ${serHit.area} (Registró: ${serHit.registrador || "EQUIPO"}).`;
    }
  }

  // Coincidencia de CÓDIGO PATRIMONIAL con detalle completo de la data anterior
  if (!blockMsg && !EMPTY_CODE_TOKENS.has(pat) && isValidPatrimonialFormat(pat)) {
    const inInitial = INITIAL_PATRIMONIALS.has(pat);
    const patHits = allRecords.filter(r => String(r.codPatrimonial || "").trim().toUpperCase() === pat);

    if (patHits.length > 0) {
      const lastHit = patHits[0];
      if (!EMPTY_CODE_TOKENS.has(ser) && String(lastHit.serie || "").trim().toUpperCase() === ser) {
        blockMsg = `⛔ CÓDIGO SE REPITE IDÉNTICO CON DATA ANTERIOR: Patrimonial "${pat}" y Serie "${ser}" ya registrados en ID #${lastHit.id} (${lastHit.equipo} ${lastHit.modelo} en ${lastHit.facultad} - ${lastHit.area}).`;
      } else {
        warnPatMsg = `⚠️ AVISO — CÓDIGO PATRIMONIAL SE REPITE CON DATA ANTERIOR (${pat}): Ya existe en ID #${lastHit.id} → ${lastHit.equipo} ${lastHit.marca || ""} ${lastHit.modelo || ""} | Serie anterior: "${lastHit.serie}" | Ubicación: ${lastHit.facultad} - ${lastHit.area} (Registró: ${lastHit.registrador || "EQUIPO"}). Si es otro equipo físico, puedes guardarlo y quedará marcado en ROJO.`;
      }
    } else if (inInitial) {
      warnPatMsg = `⚠️ AVISO — CÓDIGO PATRIMONIAL SE REPITE CON DATA BASE ANTERIOR (${pat}): Este código ya figura en el inventario inicial de 407 equipos previos de la UNPRG. Verifica la serie; puedes guardarlo y quedará marcado en ROJO.`;
    }
  }

  if (blockMsg) {
    dupBox.textContent = blockMsg;
    dupBox.style.display = "block";
    patWarnBox.style.display = "none";
    btnSave.disabled = true;
    playBeep(220, 280);
  } else {
    dupBox.style.display = "none";
    btnSave.disabled = false;
    if (warnPatMsg) {
      patWarnBox.textContent = warnPatMsg;
      patWarnBox.style.display = "block";
    } else {
      patWarnBox.style.display = "none";
    }
  }
}

function showSavedModal(rec) {
  const modal = document.getElementById("saved-modal");
  const detail = document.getElementById("saved-modal-detail");
  if (!modal || !detail) return;
  detail.innerHTML = `
    <b>ID #${rec.id}</b> — <b>${rec.equipo}</b> (${rec.marca} ${rec.modelo})<br>
    Patrimonial: <b>${rec.codPatrimonial}</b> | Serie: <b>${rec.serie}</b><br>
    Ubicación: <b>${rec.facultad} - ${rec.area}</b>
  `;
  modal.style.display = "flex";
  if (savedModalTimer) clearTimeout(savedModalTimer);
  savedModalTimer = setTimeout(() => {
    closeSavedModal();
  }, 2400);
}

function closeSavedModal() {
  const modal = document.getElementById("saved-modal");
  if (modal) modal.style.display = "none";
}

// ABRIR MODAL DE EDICIÓN PARA UN REGISTRO EXISTENTE
function openEditModal(id) {
  const rec = getMergedLiveRecords().find(r => Number(r.id) === Number(id));
  if (!rec) {
    alert("No se encontró el registro seleccionado.");
    return;
  }
  document.getElementById("edit-id").value = rec.id;
  document.getElementById("edit-id-label").textContent = rec.id;
  document.getElementById("edit-facultad").value = rec.facultad || "";
  document.getElementById("edit-area").value = rec.area || "";
  document.getElementById("edit-patrimonial").value = rec.codPatrimonial || "";
  document.getElementById("edit-serie").value = rec.serie || "";
  document.getElementById("edit-equipo").value = rec.equipo || "";
  document.getElementById("edit-marca").value = rec.marca || "";
  document.getElementById("edit-modelo").value = rec.modelo || "";
  document.getElementById("edit-modal").style.display = "flex";
}

function closeEditModal() {
  document.getElementById("edit-modal").style.display = "none";
}

async function submitEditRecord() {
  const id = Number(document.getElementById("edit-id").value);
  const rawPat = sanitizeCode(document.getElementById("edit-patrimonial").value);
  const updated = {
    action: "edit",
    id: id,
    facultad: document.getElementById("edit-facultad").value.trim().toUpperCase(),
    area: document.getElementById("edit-area").value.trim().toUpperCase(),
    codPatrimonial: rawPat === "SIN CÓDIGO" ? "SIN CODIGO" : rawPat,
    serie: sanitizeCode(document.getElementById("edit-serie").value),
    equipo: document.getElementById("edit-equipo").value.trim().toUpperCase(),
    marca: document.getElementById("edit-marca").value.trim().toUpperCase(),
    modelo: document.getElementById("edit-modelo").value.trim().toUpperCase(),
    registrador: currentUser || "EQUIPO"
  };

  if (!updated.facultad || !updated.area || !updated.codPatrimonial || !updated.serie || !updated.equipo || !updated.marca || !updated.modelo) {
    alert("⛔ Todos los campos son obligatorios al editar.");
    return;
  }

  if (!isValidPatrimonialFormat(updated.codPatrimonial)) {
    alert("⛔ El Código Patrimonial debe tener 5 dígitos - 2 dígitos (ej. 77797-18) o ser SIN CODIGO.");
    return;
  }

  const btn = document.getElementById("btn-save-edit");
  btn.disabled = true;
  btn.textContent = "⏳ Guardando cambios...";

  try {
    const res = await fetch(PERMANENT_SHEETS_URL, {
      method: "POST",
      body: JSON.stringify(updated)
    });
    const out = await res.json();
    if (out.result === "not_found") {
      alert("⚠️ No se encontró ese ID en Excel para editar.");
    } else {
      // Actualiza memoria local de inmediato
      cloudRecords = cloudRecords.map(r => Number(r.id) === id ? { ...r, ...updated } : r);
      sessionRecords = sessionRecords.map(r => Number(r.id) === id ? { ...r, ...updated } : r);
      localStorage.setItem("unprg_session_v10", JSON.stringify(sessionRecords));
      closeEditModal();
      renderLiveFeed();
      playBeep(1100, 120);
      await syncCloud(false);
    }
  } catch (e) {
    alert("❌ Error de conexión al guardar la edición. Intenta nuevamente con señal.");
  } finally {
    btn.disabled = false;
    btn.textContent = "💾 Guardar Cambios";
  }
}

async function openCamera(field, mode) {
  activeField = field;
  activeMode = mode;
  torchEnabled = false;
  const torchBtn = document.getElementById("btn-torch");
  torchBtn.textContent = "🔦 Linterna OFF";
  torchBtn.classList.remove("on");

  const snapBtn = document.getElementById("btn-snap-ocr");
  const actionsDiv = document.getElementById("cam-actions");
  const guideBar = document.getElementById("cam-guide-bar");
  const guideQr = document.getElementById("cam-guide-qr");
  const videoWrap = document.getElementById("video-wrap");
  const zoomBar = document.getElementById("zoom-bar");

  guideBar.style.display = "none";
  guideQr.style.display = "none";
  zoomBar.style.display = "none";

  if (mode === "photo") {
    videoWrap.classList.remove("scan-border");
    snapBtn.style.display = "flex";
    actionsDiv.style.gridTemplateColumns = "1fr 1fr";
    document.getElementById("cam-title").textContent =
      `📸 FOTO 360° → ${field === 'patrimonial' ? 'PATRIMONIAL (5-2 DÍGITOS)' : 'SERIE + DATOS'}`;
    document.getElementById("cam-hint").textContent =
      "Toma la foto desde cualquier ángulo (vertical, horizontal o invertido).";
  } else if (mode === "barcode") {
    guideBar.style.display = "block";
    videoWrap.classList.add("scan-border");
    snapBtn.style.display = "none";
    actionsDiv.style.gridTemplateColumns = "1fr";
    document.getElementById("cam-title").textContent =
      `📊 ENFOQUE BARRAS → ${field === 'patrimonial' ? 'PATRIMONIAL' : 'SERIE'}`;
    document.getElementById("cam-hint").textContent =
      "Centra las barras dentro del marco naranja y usa el Zoom si son pequeñas.";
  } else {
    guideQr.style.display = "block";
    videoWrap.classList.add("scan-border");
    snapBtn.style.display = "none";
    actionsDiv.style.gridTemplateColumns = "1fr";
    document.getElementById("cam-title").textContent =
      `📱 ENFOQUE CUADRADO QR → ${field === 'patrimonial' ? 'PATRIMONIAL' : 'SERIE'}`;
    document.getElementById("cam-hint").textContent =
      "Encuadra el QR en el cuadrado celeste. Usa Zoom si es un QR pequeño.";
  }

  document.getElementById("camera-modal").style.display = "flex";
  const video = document.getElementById("cam-video");

  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: "environment",
        width: { ideal: 1920 },
        height: { ideal: 1080 },
        focusMode: { ideal: "continuous" }
      }
    });
    video.srcObject = mediaStream;
    videoTrack = mediaStream.getVideoTracks()[0];
    await video.play();

    if (videoTrack && typeof videoTrack.getCapabilities === "function") {
      const caps = videoTrack.getCapabilities();
      if (caps.zoom) {
        const slider = document.getElementById("zoom-slider");
        slider.min = caps.zoom.min || 1;
        slider.max = Math.min(caps.zoom.max || 4, 5);
        slider.step = caps.zoom.step || 0.1;
        const initialZoom = (mode === "qr" && caps.zoom.max >= 1.5) ? 1.5 : (caps.zoom.min || 1);
        slider.value = initialZoom;
        document.getElementById("zoom-val").textContent = `${Number(initialZoom).toFixed(1)}x`;
        zoomBar.style.display = "flex";
        if (initialZoom > 1) {
          try { await videoTrack.applyConstraints({ advanced: [{ zoom: initialZoom }] }); } catch (e) {}
        }
      }
      if (caps.focusMode && caps.focusMode.includes("continuous")) {
        try { await videoTrack.applyConstraints({ advanced: [{ focusMode: "continuous" }] }); } catch (e) {}
      }
    }

    if (mode === "barcode" || mode === "qr") {
      scanLoopActive = true;
      const allowedFormats = mode === "barcode"
        ? ["code_128", "code_39", "code_93", "codabar", "ean_13", "ean_8", "itf"]
        : ["qr_code", "data_matrix", "aztec"];

      let nativeDetector = null;
      if ("BarcodeDetector" in window) {
        try {
          nativeDetector = new BarcodeDetector({ formats: allowedFormats });
        } catch (e) {}
      }

      const hints = new Map();
      if (window.ZXing) {
        const zFormats = mode === "barcode"
          ? [ZXing.BarcodeFormat.CODE_128, ZXing.BarcodeFormat.CODE_39, ZXing.BarcodeFormat.CODE_93, ZXing.BarcodeFormat.CODABAR, ZXing.BarcodeFormat.EAN_13]
          : [ZXing.BarcodeFormat.QR_CODE, ZXing.BarcodeFormat.DATA_MATRIX];
        hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, zFormats);
        hints.set(ZXing.DecodeHintType.TRY_HARDER, true);
        zxingReader = new ZXing.BrowserMultiFormatReader(hints);
      }

      let frameCount = 0;
      const loop = async () => {
        if (!scanLoopActive) return;
        frameCount++;
        try {
          if (nativeDetector && video.readyState === video.HAVE_ENOUGH_DATA) {
            const barcodes = await nativeDetector.detect(video);
            if (barcodes && barcodes.length > 0) {
              handleDetectedValue(barcodes[0].rawValue);
              return;
            }
          }
          if (zxingReader && video.readyState === video.HAVE_ENOUGH_DATA) {
            const canvas = document.getElementById("ocr-canvas");
            const vw = video.videoWidth;
            const vh = video.videoHeight;

            if (mode === "qr" && frameCount % 2 === 1) {
              const side = Math.floor(Math.min(vw, vh) * 0.65);
              const sx = Math.floor((vw - side) / 2);
              const sy = Math.floor((vh - side) / 2);
              canvas.width = side;
              canvas.height = side;
              canvas.getContext("2d").drawImage(video, sx, sy, side, side, 0, 0, side, side);
            } else {
              canvas.width = vw;
              canvas.height = vh;
              canvas.getContext("2d").drawImage(video, 0, 0);
            }

            const lum = new ZXing.HTMLCanvasElementLuminanceSource(canvas);
            const bmp = new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(lum));
            const res = zxingReader.decodeBitmap(bmp);
            if (res && res.getText()) {
              handleDetectedValue(res.getText());
              return;
            }
          }
        } catch (e) {}
        if (scanLoopActive) requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  } catch (err) {
    alert("No se pudo acceder a la cámara. Revisa los permisos del navegador.");
    closeCamera();
  }
}

async function applyCameraZoom(val) {
  document.getElementById("zoom-val").textContent = `${Number(val).toFixed(1)}x`;
  if (!videoTrack) return;
  try {
    await videoTrack.applyConstraints({ advanced: [{ zoom: Number(val) }] });
  } catch (e) {}
}

async function toggleTorch() {
  if (!videoTrack) return;
  const btn = document.getElementById("btn-torch");
  try {
    torchEnabled = !torchEnabled;
    await videoTrack.applyConstraints({ advanced: [{ torch: torchEnabled }] });
    btn.textContent = torchEnabled ? "🔦 Linterna ON" : "🔦 Linterna OFF";
    btn.classList.toggle("on", torchEnabled);
  } catch (e) {
    alert("Tu navegador no permite activar el flash desde la web.");
    torchEnabled = false;
  }
}

function handleDetectedValue(raw) {
  let extracted = String(raw || "");
  const snInQr = extracted.match(/(?:SN|S\/N|SERIAL)\s*[:.#-]?\s*([A-Z0-9-]{6,22})/i);
  if (snInQr && snInQr[1]) {
    extracted = snInQr[1];
  }

  const clean = sanitizeCode(extracted);
  if (!clean) return;
  playBeep(980, 130);
  if (navigator.vibrate) navigator.vibrate(120);

  if (activeField === "patrimonial") {
    document.getElementById("cod-patrimonial").value = clean;
    onPatrimonialInput();
  } else {
    document.getElementById("serie").value = clean;
    onSerieInput();
  }
  closeCamera();
}

function closeCamera() {
  scanLoopActive = false;
  torchEnabled = false;
  document.getElementById("camera-modal").style.display = "none";
  if (mediaStream) {
    mediaStream.getTracks().forEach(t => t.stop());
    mediaStream = null;
    videoTrack = null;
  }
}

function captureFrameForOCR() {
  const video = document.getElementById("cam-video");
  const canvas = document.getElementById("ocr-canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d").drawImage(video, 0, 0);

  playBeep(750, 90);
  const target = activeField;
  closeCamera();
  runMultiAngleOCR(canvas, target);
}

function rotateCanvas(src, deg) {
  const c = document.createElement("canvas");
  const rad = (deg * Math.PI) / 180;
  if (deg === 90 || deg === 270) {
    c.width = src.height;
    c.height = src.width;
  } else {
    c.width = src.width;
    c.height = src.height;
  }
  const ctx = c.getContext("2d");
  ctx.filter = "contrast(135%) grayscale(100%)";
  ctx.translate(c.width / 2, c.height / 2);
  ctx.rotate(rad);
  ctx.drawImage(src, -src.width / 2, -src.height / 2);
  return c;
}

async function runMultiAngleOCR(sourceCanvas, targetField) {
  const ocrBox = document.getElementById("alert-ocr");
  const angles = [0, 270, 90, 180];
  let result = { found: false };

  try {
    for (const deg of angles) {
      ocrBox.textContent = `⏳ Analizando foto en ángulo ${deg}° (${targetField === 'serie' ? 'Serie + Equipo/Modelo' : 'Patrimonial 5-2 dígitos'})...`;
      ocrBox.style.display = "block";
      const rotated = rotateCanvas(sourceCanvas, deg);
      const attempt = await extractAllFromPhoto(rotated, targetField);
      if (attempt.found && (attempt.serie || attempt.patrimonial)) {
        result = attempt;
        break;
      }
      if (!result.found && attempt.found) {
        result = attempt;
      }
    }

    if (targetField === "patrimonial") {
      if (result.patrimonial) {
        document.getElementById("cod-patrimonial").value = result.patrimonial;
        onPatrimonialInput();
      }
      if (result.equipo && !document.getElementById("equipo").value && !document.getElementById("lock-equipment").checked) {
        setEquipo(result.equipo);
      }
      if (result.facultad && !document.getElementById("area").value) {
        document.getElementById("facultad").value = result.facultad;
        onFacultadChange();
      }
      validateCodes();
    } else if (targetField === "serie") {
      if (result.serie) {
        document.getElementById("serie").value = result.serie;
        onSerieInput();
      }
      if (!document.getElementById("lock-equipment").checked) {
        if (result.equipo) setEquipo(result.equipo);
        if (result.marca) setMarca(result.marca);
        if (result.modelo) document.getElementById("modelo").value = result.modelo;
      }
      validateCodes();
    }

    if (result.found) {
      playBeep(950, 140);
      ocrBox.textContent = `✅ Capturado: ${result.summary}`;
    } else {
      ocrBox.textContent = targetField === "serie"
        ? `⚠️ No se halló serie clara en ningún ángulo. Acerca la cámara o usa 🔦 Linterna.`
        : `⚠️ No se halló código patrimonial de 5-2 dígitos. Si no tiene, toca "SIN CODIGO".`;
    }
  } catch (e) {
    ocrBox.textContent = "❌ Error al analizar la imagen.";
  }
}

function isValidSerialCandidate(code) {
  if (!code || code.length < 6 || code.length > 22) return false;
  if (FORBIDDEN_SERIAL_WORDS.has(code)) return false;
  if (!/\d/.test(code)) return false;
  if (/^\d{4,6}-\d{2}$/.test(code)) return false;
  if (NON_SERIAL_PREFIXES.some(bad => code.startsWith(bad))) return false;
  return true;
}

async function extractAllFromPhoto(canvas, targetField) {
  const res = await Tesseract.recognize(canvas, "eng+spa");
  const rawText = res.data.text.toUpperCase();
  const lines = rawText.split(/\n+/).map(l => l.trim()).filter(Boolean);

  if (targetField === "patrimonial") {
    const normalizedForDigits = rawText
      .replace(/[OQ]/g, "0")
      .replace(/[IL|]/g, "1")
      .replace(/\bS(?=\d{4}[-–—.·•\s])/g, "5");

    const patMatch = normalizedForDigits.match(/\b\d{5}\s*[-–—.·•]\s*\d{2}\b/);
    let equipo = "";
    let facultad = "";

    if (rawText.includes("ACUMULADOR") || rawText.includes("UPS")) equipo = "UPS";
    else if (rawText.includes("MONITOR") || rawText.includes("PANTALLA")) equipo = "MONITOR";
    else if (rawText.includes("CPU") || rawText.includes("DESKTOP") || rawText.includes("COMPUTADORA")) equipo = "CPU";
    else if (rawText.includes("IMPRESORA")) equipo = "IMPRESORA";
    else if (rawText.includes("PROYECTOR")) equipo = "PROYECTOR";
    else if (rawText.includes("TECLADO") || rawText.includes("KEYBOARD")) equipo = "TECLADO";

    if (/\bOTI\b/.test(rawText) || rawText.includes("TECNOLOGIAS DE LA INFORMACION")) {
      facultad = "OFICINA CENTRAL DE INFORMATICA (OTI)";
    }

    if (patMatch) {
      const cleanPat = patMatch[0].replace(/\s+/g, "").replace(/[-–—.·•]/g, "-");
      return {
        found: true,
        patrimonial: cleanPat,
        equipo,
        facultad,
        summary: `Patrimonial: ${cleanPat}${equipo ? ` | Equipo: ${equipo}` : ""}`
      };
    }
    return { found: false };
  }

  let serie = "";
  let equipo = "";
  let marca = "";
  let modelo = "";

  for (const line of lines) {
    if (/(?:PRODUCT|MODEL|MTM|FRU|P\/N|SPS|VERSION|TYPE|RUC|DATE|FECHA)/i.test(line)) continue;
    const labelMatch = line.match(/(?:SERIAL\s*(?:NUMBER|NUMBRE|NO\.?)?|S\/N|SN|N[°º]?\s*SERIE|SERIE)\s*[:.#-]?\s*\*?([A-Z0-9-]{6,22})\*?/);
    if (labelMatch && labelMatch[1]) {
      const candidate = sanitizeCode(labelMatch[1]);
      if (isValidSerialCandidate(candidate)) {
        serie = candidate;
        break;
      }
    }
  }

  if (!serie) {
    const blockMatch = rawText.match(/(?:SERIAL\s*(?:NUMBER|NUMBRE|NO\.?)?|S\/N|SN|SERIE)\s*[:.#-]?\s*[\r\n\s]*\*?([A-Z0-9-]{6,22})\*?/);
    if (blockMatch && blockMatch[1]) {
      const candidate = sanitizeCode(blockMatch[1]);
      if (isValidSerialCandidate(candidate)) serie = candidate;
    }
  }

  if (!serie) {
    const tokens = rawText.split(/[\s\n:*]+/);
    for (const tk of tokens) {
      const cleanTk = tk.replace(/[^A-Z0-9-]/g, "");
      if (
        isValidSerialCandidate(cleanTk) &&
        SERIES_PATTERNS.some(p => p.prefixes.some(pr => cleanTk.startsWith(pr)))
      ) {
        serie = cleanTk;
        break;
      }
    }
  }

  if (serie.startsWith("OWUX")) serie = "0WUX" + serie.slice(4);
  if (serie.startsWith("Y9-")) serie = "V9-" + serie.slice(3);

  if (serie) {
    for (const rule of SERIES_PATTERNS) {
      if (rule.prefixes.some(pref => serie.startsWith(pref))) {
        equipo = rule.equipo;
        marca = rule.marca;
        modelo = rule.models[0];
        break;
      }
    }
  }

  if (rawText.includes("LENOVO")) marca = "LENOVO";
  else if (rawText.includes("SAMSUNG")) marca = "SAMSUNG";
  else if (rawText.includes("EPSON")) marca = "EPSON";
  else if (rawText.includes("FASE")) marca = "@FASE";
  else if (rawText.includes("RICOH")) marca = "RICOH";
  else if (rawText.includes("DELL")) marca = "DELL";
  else if (rawText.includes("HP ") || rawText.includes("HP INC") || rawText.includes("PRO SFF") || rawText.includes("ELITE SFF") || rawText.includes("PRODESK")) marca = "HP";

  for (const mRule of LABEL_MODEL_RULES) {
    if (mRule.keywords.some(kw => rawText.includes(kw))) {
      equipo = mRule.equipo;
      marca = mRule.marca;
      modelo = mRule.modelo;
      break;
    }
  }

  if (!equipo) {
    if (rawText.includes("MONITOR") || rawText.includes("DISPLAY") || rawText.includes("PANTALLA")) equipo = "MONITOR";
    else if (rawText.includes("DESKTOP") || rawText.includes("COMPUTER")) equipo = "CPU";
    else if (rawText.includes("UPS") || rawText.includes("ACUMULADOR")) equipo = "UPS";
    else if (rawText.includes("PRINTER") || rawText.includes("IMPRESORA")) equipo = "IMPRESORA";
    else if (rawText.includes("PROJECTOR") || rawText.includes("PROYECTOR")) equipo = "PROYECTOR";
    else if (rawText.includes("KEYBOARD") || rawText.includes("TECLADO")) equipo = "TECLADO";
  }

  const found = Boolean(serie || equipo || marca || modelo);
  const parts = [];
  if (serie) parts.push(`Serie: ${serie}`);
  if (equipo) parts.push(`Equipo: ${equipo}`);
  if (marca) parts.push(`Marca: ${marca}`);
  if (modelo) parts.push(`Modelo: ${modelo}`);

  return { found, serie, equipo, marca, modelo, summary: parts.join(" | ") };
}

async function syncCloud(manual) {
  if (isSyncing) return;
  isSyncing = true;
  const status = document.getElementById("cloud-status");
  if (manual) {
    status.innerHTML = `<span class="live-dot"></span>Actualizando progreso en vivo...`;
  }

  try {
    const r = await fetch(`${PERMANENT_SHEETS_URL}?t=${Date.now()}`);
    const data = await r.json();
    if (data.status === "ok" && Array.isArray(data.registros)) {
      cloudRecords = data.registros.filter(rec =>
        (rec.equipo && String(rec.equipo).trim() !== "") ||
        (rec.serie && String(rec.serie).trim() !== "")
      );
      hasInitialCloudSync = true;

      if (offlineQueue.length === 0 && sessionRecords.length > 0) {
        const cloudIds = new Set(cloudRecords.map(x => Number(x.id)));
        const cloudSeries = new Set(
          cloudRecords
            .map(x => String(x.serie || "").trim().toUpperCase())
            .filter(s => !EMPTY_CODE_TOKENS.has(s))
        );
        const pruned = sessionRecords.filter(loc =>
          cloudIds.has(Number(loc.id)) ||
          (!EMPTY_CODE_TOKENS.has(String(loc.serie || "").toUpperCase()) && cloudSeries.has(String(loc.serie || "").toUpperCase()))
        );
        if (pruned.length !== sessionRecords.length) {
          sessionRecords = pruned;
          localStorage.setItem("unprg_session_v10", JSON.stringify(sessionRecords));
        }
      }

      const hora = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      status.innerHTML = `<span class="live-dot"></span>En Vivo: ${cloudRecords.length} nuevos compartidos`;
      document.getElementById("last-sync-time").textContent = `Sincronizado: ${hora}`;
      updateCorrelativeID();
      renderLiveFeed();
      validateCodes();
    }
  } catch (e) {
    status.textContent = "⚠️ Sin conexión temporal (guardando local)";
  } finally {
    isSyncing = false;
  }
}

async function saveEquipment() {
  if (!currentUser) {
    document.getElementById("login-screen").style.display = "flex";
    return;
  }

  const rawPat = sanitizeCode(document.getElementById("cod-patrimonial").value);
  const rawSer = sanitizeCode(document.getElementById("serie").value);

  const rec = {
    id: parseInt(document.getElementById("id-equipo").value, 10) || 408,
    equipo: document.getElementById("equipo").value.trim().toUpperCase(),
    codPatrimonial: rawPat === "SIN CÓDIGO" ? "SIN CODIGO" : rawPat,
    marca: document.getElementById("marca").value.trim().toUpperCase(),
    modelo: document.getElementById("modelo").value.trim().toUpperCase(),
    serie: rawSer,
    facultad: document.getElementById("facultad").value.trim().toUpperCase(),
    area: document.getElementById("area").value.trim().toUpperCase(),
    registrador: currentUser
  };

  const missing = [];
  if (!rec.facultad) missing.push("FACULTAD / OFICINA");
  if (!rec.area) missing.push("ÁREA / AMBIENTE");
  if (!rec.codPatrimonial) missing.push("CÓDIGO PATRIMONIAL (o toca SIN CODIGO)");
  if (!rec.serie) missing.push("NÚMERO DE SERIE (o toca SIN SERIE)");
  if (!rec.equipo) missing.push("TIPO DE EQUIPO");
  if (!rec.marca) missing.push("MARCA");
  if (!rec.modelo) missing.push("MODELO");

  if (missing.length > 0) {
    alert(`⛔ Todos los campos son obligatorios.\nFalta completar:\n• ${missing.join("\n• ")}`);
    return;
  }

  if (!isValidPatrimonialFormat(rec.codPatrimonial)) {
    alert("⛔ El Código Patrimonial debe tener exactamente 5 dígitos, guion y 2 dígitos (ej. 77797-18) o usar el botón SIN CODIGO.");
    document.getElementById("cod-patrimonial").focus();
    return;
  }

  const btnSave = document.getElementById("btn-save");
  btnSave.disabled = true;
  btnSave.textContent = "⏳ GUARDANDO...";

  learnLocation(rec.facultad, rec.area);

  // Optimistic UI: guarda al instante en memoria, muestra ventana emergente y limpia campos sin hacer esperar al usuario
  sessionRecords.unshift(rec);
  localStorage.setItem("unprg_session_v10", JSON.stringify(sessionRecords));
  renderLiveFeed();
  showSavedModal(rec);
  playBeep(1150, 110);

  document.getElementById("cod-patrimonial").value = "";
  document.getElementById("serie").value = "";
  document.getElementById("serie-prefix-chips").innerHTML = "";
  document.getElementById("alert-auto").style.display = "none";
  document.getElementById("alert-ocr").style.display = "none";
  document.getElementById("alert-pat-warn").style.display = "none";

  if (!document.getElementById("lock-equipment").checked) {
    document.getElementById("equipo").value = "";
    document.getElementById("marca").value = "";
    document.getElementById("modelo").value = "";
    document.querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
    updateHelperChips();
  }

  if (!document.getElementById("lock-loc").checked) {
    document.getElementById("area").value = "";
  }

  updateCorrelativeID();
  btnSave.disabled = false;
  btnSave.textContent = "💾 GUARDAR EN EXCEL COMPARTIDO";

  const status = document.getElementById("cloud-status");
  status.innerHTML = `<span class="live-dot"></span>Sincronizando ID #${rec.id} en segundo plano...`;

  try {
    const res = await fetch(PERMANENT_SHEETS_URL, {
      method: "POST",
      body: JSON.stringify(rec)
    });
    const out = await res.json();
    if (out.result === "duplicate_serie") {
      closeSavedModal();
      alert(`⛔ Otro compañero acaba de registrar esa misma Serie (${rec.serie}).`);
      sessionRecords = sessionRecords.filter(x => x.id !== rec.id);
      localStorage.setItem("unprg_session_v10", JSON.stringify(sessionRecords));
    } else {
      if (out.id) {
        rec.id = Number(out.id);
        const idx = sessionRecords.findIndex(x => x.serie === rec.serie && x.codPatrimonial === rec.codPatrimonial);
        if (idx >= 0) sessionRecords[idx].id = rec.id;
        localStorage.setItem("unprg_session_v10", JSON.stringify(sessionRecords));
      }
      cloudRecords.push(rec);
    }
    await syncCloud(false);
  } catch (e) {
    offlineQueue.push(rec);
    localStorage.setItem("unprg_offline_v10", JSON.stringify(offlineQueue));
    updateOfflineUI();
    status.textContent = "📥 Guardado en celular (pendiente de subir por señal)";
  }

  updateCorrelativeID();
  renderLiveFeed();
}

async function flushOffline() {
  if (offlineQueue.length === 0) return;
  const pending = [];
  for (const item of offlineQueue) {
    try {
      await fetch(PERMANENT_SHEETS_URL, { method: "POST", body: JSON.stringify(item) });
    } catch (e) {
      pending.push(item);
    }
  }
  offlineQueue = pending;
  localStorage.setItem("unprg_offline_v10", JSON.stringify(offlineQueue));
  updateOfflineUI();
  await syncCloud(true);
}

function updateOfflineUI() {
  document.getElementById("offline-num").textContent = offlineQueue.length;
  document.getElementById("btn-offline").style.display = offlineQueue.length > 0 ? "flex" : "none";
}

function updateCorrelativeID() {
  let maxId = 407;
  cloudRecords.forEach(r => { if (Number(r.id) > maxId) maxId = Number(r.id); });
  if (!hasInitialCloudSync || offlineQueue.length > 0) {
    sessionRecords.forEach(r => { if (Number(r.id) > maxId) maxId = Number(r.id); });
  }
  const next = maxId + 1;
  document.getElementById("id-equipo").value = next;
  document.getElementById("id-display").textContent = next;
  document.getElementById("badge-total").textContent = `${maxId} total`;
  document.getElementById("stat-total-global").textContent = maxId;
}

function getMergedLiveRecords() {
  const buildUniqueKey = (r) => {
    const ser = String(r.serie || "").trim().toUpperCase();
    const pat = String(r.codPatrimonial || "").trim().toUpperCase();
    if (!EMPTY_CODE_TOKENS.has(ser)) return `SER:${ser}`;
    return `ID:${r.id}|PAT:${pat}`;
  };

  const myMap = new Map();
  sessionRecords.forEach(r => {
    if (!r || (!r.equipo && !r.serie)) return;
    myMap.set(buildUniqueKey(r), r);
  });

  const map = new Map();
  cloudRecords.forEach(r => {
    if (!r || (!r.equipo && !r.serie)) return;
    const key = buildUniqueKey(r);
    const localMatch = myMap.get(key);
    map.set(key, {
      ...r,
      registrador: r.registrador || (localMatch ? localMatch.registrador : "EQUIPO"),
      isMine: Boolean(localMatch)
    });
  });

  if (!hasInitialCloudSync || offlineQueue.length > 0) {
    sessionRecords.forEach(r => {
      if (!r || (!r.equipo && !r.serie)) return;
      const key = buildUniqueKey(r);
      if (!map.has(key)) {
        map.set(key, { ...r, registrador: r.registrador || currentUser || "TÚ", isMine: true });
      }
    });
  }

  const list = Array.from(map.values()).sort((a, b) => Number(b.id) - Number(a.id));

  const patCounts = {};
  list.forEach(r => {
    const p = String(r.codPatrimonial || "").trim().toUpperCase();
    if (!EMPTY_CODE_TOKENS.has(p)) {
      patCounts[p] = (patCounts[p] || 0) + 1;
    }
  });

  list.forEach(r => {
    const p = String(r.codPatrimonial || "").trim().toUpperCase();
    r.isRepeatedPat = !EMPTY_CODE_TOKENS.has(p) && (patCounts[p] > 1 || INITIAL_PATRIMONIALS.has(p));
  });

  return list;
}

function renderLiveFeed() {
  const merged = getMergedLiveRecords();
  const query = (document.getElementById("search-live").value || "").trim().toUpperCase();

  const myCount = merged.filter(r => String(r.registrador).toUpperCase() === currentUser || r.isMine).length;
  const dupPatCount = merged.filter(r => r.isRepeatedPat).length;

  document.getElementById("stat-cloud-new").textContent = merged.length;
  document.getElementById("stat-my-count").textContent = myCount;
  document.getElementById("stat-dup-pat").textContent = dupPatCount;

  const filtered = query
    ? merged.filter(r =>
        String(r.id).includes(query) ||
        String(r.registrador).toUpperCase().includes(query) ||
        String(r.equipo).toUpperCase().includes(query) ||
        String(r.marca).toUpperCase().includes(query) ||
        String(r.modelo).toUpperCase().includes(query) ||
        String(r.codPatrimonial).toUpperCase().includes(query) ||
        String(r.serie).toUpperCase().includes(query) ||
        String(r.facultad).toUpperCase().includes(query) ||
        String(r.area).toUpperCase().includes(query)
      )
    : merged;

  const infoEl = document.getElementById("visible-rows-info");
  if (infoEl) {
    infoEl.textContent = `Mostrando ${filtered.length} de ${merged.length} registros completos`;
  }

  if (filtered.length === 0) {
    document.getElementById("tbody-recent").innerHTML =
      `<tr><td colspan="7" style="text-align:center; color:var(--muted); padding:14px;">No hay registros que coincidan con la búsqueda.</td></tr>`;
    return;
  }

  document.getElementById("tbody-recent").innerHTML = filtered.map(r => `
    <tr class="${r.isRepeatedPat ? 'row-dup-pat' : ''}">
      <td><b>${r.id}</b></td>
      <td><span class="tag-user">👤 ${r.registrador || "EQUIPO"}</span></td>
      <td><b>${r.equipo || ""}</b><br><span style="color:var(--muted); font-size:0.74rem;">${r.marca || ""} ${r.modelo || ""}</span></td>
      <td><b>${r.codPatrimonial || "SIN CODIGO"}</b>${r.isRepeatedPat ? '<br><span style="font-size:0.68rem; color:#fca5a5;">⚠️ PAT. REPETIDO</span>' : ''}</td>
      <td>${r.serie || "SIN SERIE"}</td>
      <td><b>${r.facultad || ""}</b><br><span style="color:#bae6fd; font-size:0.74rem;">${r.area || ""}</span></td>
      <td><button type="button" class="btn-edit-row" onclick="openEditModal(${r.id})">✏️ Editar</button></td>
    </tr>
  `).join("");
}

function downloadCSV() {
  const merged = getMergedLiveRecords();
  if (merged.length === 0) return alert("No hay registros nuevos aún.");
  const head = ["ID", "EQUIPO", "COD PATRIMONIAL", "MARCA", "MODELO", "SERIE", "FACULTAD", "AREA", "REGISTRADOR", "PATRIMONIAL REPETIDO"];
  const lines = merged.map(r => [
    r.id, r.equipo, r.codPatrimonial, r.marca, r.modelo, r.serie, r.facultad, r.area,
    r.registrador || "EQUIPO", r.isRepeatedPat ? "SI" : "NO"
  ].map(v => `"${String(v || "").replace(/"/g, '""')}"`).join(","));
  const blob = new Blob(["\uFEFF" + [head.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `inventario_unprg_${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
}

function playBeep(freq, ms) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    osc.frequency.value = freq;
    osc.connect(ctx.destination);
    osc.start();
    setTimeout(() => { osc.stop(); ctx.close(); }, ms);
  } catch (e) {}
}
