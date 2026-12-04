/**
 * app.js
 * Lógica principal del formulario UNPRG - EPIS:
 * - Conexión automática directa con Google Sheets / Drive desde el arranque
 * - Código Universitario: alfanumérico (letras y números), estricto 7 caracteres
 * - Apellidos y Nombres: solo letras
 * - Plan de Estudios: 2020-I hasta 2026-II
 * - N° de Voucher (Opcional): si no completa 7 dígitos se elimina lo escrito y queda vacío;
 *   solo se guarda cuando tiene exactamente 7 dígitos numéricos (Código de pago: 465)
 * - Archivo Voucher: PrimerNombre_PrimerApellido_NVoucher.jpg
 * - Modo Estudiante: solo ve Sección 1, vista previa de conformidad antes de guardar, código único
 * - Modo Administrativo: Usuario ADMIN (o admin) y Contraseña EPISSISTEMAS2026@$,
 *   botón Cerrar Sesión para regresar a Alumno, Resolución Decanal N° 550-2024-UNPRG-FICSA fija,
 *   64 HORAS fijas (3 créditos), vista previa de constancia y descarga directa en Word (.doc).
 */

const STORAGE_KEY = 'unprg_epis_investigacion_records_v4';
const RESOLUCION_OFICIAL_EPIS = 'RESOLUCIÓN DECANAL N° 550-2024-UNPRG-FICSA';
const HORAS_FIJAS_EPIS = '64 HORAS';

let currentRole = 'alumno'; // 'alumno' | 'admin'
let currentAdminName = '';
let currentVoucherBase64 = '';
let currentVoucherMime = '';
let pendingStudentPayload = null;
let records = [];

window.addEventListener('DOMContentLoaded', async () => {
  loadRecords();
  loadWebhookStatus();
  setupStrictInputValidations();
  applyRoleUI();
  renderTable();

  // Sincronizar automáticamente desde la nube al cargar
  await sincronizarDesdeNube(false);
});

// =========================================================================
// 1. VALIDACIONES ESTRICTAS Y NOMBRE PERSONALIZADO DE VOUCHER
// =========================================================================
function setupStrictInputValidations() {
  const inputCodigo = document.getElementById('codigo');
  const codigoHint = document.getElementById('codigoCounterHint');
  const inputNombres = document.getElementById('apellidosNombres');
  const inputVoucher = document.getElementById('numeroVoucher');
  const voucherHint = document.getElementById('voucherCounterHint');

  // Código Universitario: Letras y números, estricto 7 caracteres
  inputCodigo.addEventListener('input', () => {
    inputCodigo.value = inputCodigo.value
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 7);
    const len = inputCodigo.value.length;
    codigoHint.textContent = `Letras y números — 7 caracteres (${len} / 7)`;
    codigoHint.className = len === 7
      ? 'text-xs text-emerald-700 font-semibold mt-1'
      : 'text-xs text-slate-500 mt-1';
    checkDuplicatesLive();
  });

  // Apellidos y Nombres: Solo letras y espacios
  inputNombres.addEventListener('input', () => {
    inputNombres.value = inputNombres.value
      .replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, '')
      .toUpperCase();
    updateVoucherCustomNameDisplay();
  });

  // N° de Voucher (Opcional): hasta 7 dígitos numéricos
  inputVoucher.addEventListener('input', () => {
    inputVoucher.value = inputVoucher.value.replace(/\D/g, '').slice(0, 7);
    const len = inputVoucher.value.length;
    voucherHint.textContent = `Solo se guarda si completa 7 dígitos; si está incompleto se limpia (${len} / 7)`;
    voucherHint.className = len === 7
      ? 'text-[11px] text-emerald-700 font-semibold mt-1'
      : 'text-[11px] text-slate-500 mt-1';
    updateVoucherCustomNameDisplay();
  });

  // Al salir del campo voucher: si no completó los 7 dígitos, eliminar lo escrito y dejarlo vacío
  inputVoucher.addEventListener('blur', () => {
    const val = inputVoucher.value.trim();
    if (val.length > 0 && val.length < 7) {
      inputVoucher.value = '';
      voucherHint.textContent = 'Solo se guarda si completa 7 dígitos; si está incompleto se limpia (0 / 7)';
      voucherHint.className = 'text-[11px] text-slate-500 mt-1';
      updateVoucherCustomNameDisplay();
      showToast('El N° de Voucher estaba incompleto (menos de 7 dígitos) y se dejó vacío.', 'info');
    }
  });
}

function buildVoucherCustomName() {
  const rawName = (document.getElementById('apellidosNombres').value || '')
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z\s]/g, '');

  const parts = rawName.split(/\s+/).filter(Boolean);
  let primerApellido = 'APELLIDO';
  let primerNombre = 'NOMBRE';

  if (parts.length >= 3) {
    primerApellido = parts[0];
    primerNombre = parts[2];
  } else if (parts.length === 2) {
    primerApellido = parts[0];
    primerNombre = parts[1];
  } else if (parts.length === 1) {
    primerNombre = parts[0];
  }

  const rawVoucher = (document.getElementById('numeroVoucher').value || '').trim();
  const numVoucher = rawVoucher.length === 7 ? rawVoucher : 'SINVOUCHER';
  return `${primerNombre}_${primerApellido}_${numVoucher}.jpg`;
}

function updateVoucherCustomNameDisplay() {
  const customName = buildVoucherCustomName();
  const fileLabel = document.getElementById('voucherFileName');
  const tag = document.getElementById('voucherGeneratedTag');
  if (fileLabel) {
    fileLabel.textContent = `Se guardará como: ${customName}`;
  }
  if (tag) {
    tag.textContent = customName;
  }
}

function findDuplicateByCodigo(codigo, ignoreRecordId = '') {
  const cleanCode = (codigo || '').trim().toUpperCase();
  if (cleanCode.length !== 7) return null;

  for (const rec of records) {
    if (ignoreRecordId && rec.id === ignoreRecordId) continue;
    if (String(rec.codigo).trim().toUpperCase() === cleanCode) {
      return rec;
    }
  }
  return null;
}

function checkDuplicatesLive() {
  const recordId = document.getElementById('recordId').value;
  const codigo = document.getElementById('codigo').value;

  const dup = findDuplicateByCodigo(codigo, recordId);
  const banner = document.getElementById('duplicateAlertBanner');
  const textEl = document.getElementById('duplicateAlertText');
  const btnSubmit = document.getElementById('btnSubmitForm');

  if (dup) {
    banner.classList.remove('hidden');
    textEl.innerHTML = `
      <strong>CÓDIGO UNIVERSITARIO YA REGISTRADO:</strong> El código <strong>${dup.codigo}</strong>
      ya pertenece a <strong>${dup.apellidosNombres}</strong>. El registro es único por estudiante y no se permite duplicar el código universitario.
    `;
    btnSubmit.disabled = true;
    return true;
  } else {
    banner.classList.add('hidden');
    textEl.innerHTML = '';
    btnSubmit.disabled = false;
    return false;
  }
}

// =========================================================================
// 2. CARGA Y SINCRONIZACIÓN DE DATOS
// =========================================================================
function loadRecords() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    records = saved ? JSON.parse(saved) : [];
  } catch (err) {
    records = [];
  }
}

function saveRecords() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch (err) {
    showToast('Almacenamiento local lleno. Exporte su Excel o revise Google Drive.', 'warning');
  }
}

async function sincronizarDesdeNube(notificar = true) {
  const nube = await obtenerRegistrosDesdeSheets();
  if (nube) {
    records = nube.map((item, idx) => ({
      id: item.id || `rec-cloud-${item.codigo}-${idx}`,
      expediente: item.expediente || '',
      codigo: String(item.codigo || '').trim().toUpperCase(),
      apellidosNombres: item.apellidosNombres || '',
      planEstudios: item.planEstudios || '',
      numeroVoucher: String(item.numeroVoucher || '').trim(),
      voucherUrl: item.voucherUrl || '',
      voucherData: item.voucherData || '',
      voucherNombre: item.voucherNombre || '',
      docEnviaProyecto: item.docEnviaProyecto || '',
      docAsignaProfesor: item.docAsignaProfesor || '',
      docenteInvestigacion: item.docenteInvestigacion || 'ING. NAUCA',
      resolucionAprobacion: item.resolucionAprobacion || RESOLUCION_OFICIAL_EPIS,
      horasDuracion: item.horasDuracion || HORAS_FIJAS_EPIS,
      modalidadEnsenanza: item.modalidadEnsenanza || '',
      fechaInformeFinal: item.fechaInformeFinal || '',
      documentoEntregado: item.documentoEntregado || '',
      calificativo: item.calificativo || '',
      observacion: item.observacion || '',
      auditoria: item.auditoria || 'Sincronizado de Sheets'
    }));
    saveRecords();
    renderTable();
    if (notificar) {
      showToast(`Base de datos sincronizada (${records.length} registros).`, 'success');
    }
  } else if (notificar) {
    showToast('No se pudo conectar con Google Sheets en este momento.', 'warning');
  }
}

// =========================================================================
// 3. AUTENTICACIÓN ADMINISTRATIVA (ADMIN / EPISSISTEMAS2026@$) Y CERRAR SESIÓN
// =========================================================================
function verificarCredencialesOfuscadas(user, pass) {
  const uCodes = [65, 68, 77, 73, 78]; // ADMIN (acepta ADMIN o admin)
  const pCodes = [69, 80, 73, 83, 83, 73, 83, 84, 69, 77, 65, 83, 50, 48, 50, 54, 64, 36]; // EPISSISTEMAS2026@$

  const uNormalizado = user.toUpperCase();
  if (uNormalizado.length !== uCodes.length || pass.length !== pCodes.length) {
    return false;
  }

  const uValido = uCodes.every((code, idx) => uNormalizado.charCodeAt(idx) === code);
  const pValido = pCodes.every((code, idx) => pass.charCodeAt(idx) === code);

  return uValido && pValido;
}

function requestAdminRole() {
  if (currentRole === 'admin') return;
  document.getElementById('adminUserInput').value = '';
  document.getElementById('adminPasswordInput').value = '';
  document.getElementById('adminAuthError').classList.add('hidden');
  document.getElementById('adminAuthModal').classList.remove('hidden');
  setTimeout(() => document.getElementById('adminUserInput').focus(), 100);
}

function closeAdminAuthModal() {
  document.getElementById('adminAuthModal').classList.add('hidden');
}

function verifyAdminCredentials(e) {
  e.preventDefault();
  const userRaw = document.getElementById('adminUserInput').value.trim();
  const passRaw = document.getElementById('adminPasswordInput').value.trim();

  if (verificarCredencialesOfuscadas(userRaw, passRaw)) {
    currentAdminName = 'ADMIN';
    document.getElementById('adminUserInput').value = '';
    document.getElementById('adminPasswordInput').value = '';
    closeAdminAuthModal();
    switchRole('admin');
    showToast('Acceso Administrativo concedido.', 'success');
  } else {
    document.getElementById('adminAuthError').classList.remove('hidden');
  }
}

function cerrarSesionAdmin() {
  switchRole('alumno');
  showToast('Sesión administrativa cerrada. Ha vuelto al Modo Alumno.', 'info');
}

function switchRole(role) {
  currentRole = role;
  if (role === 'alumno') {
    currentAdminName = '';
    resetForm();
  }
  applyRoleUI();
  renderTable();
}

function setStudentFieldsLocked(locked) {
  const studentFields = document.querySelectorAll('.student-field');
  const labelUpload = document.getElementById('labelUploadVoucher');
  const btnClear = document.getElementById('btnClearVoucher');

  studentFields.forEach(el => {
    el.disabled = locked;
    if (locked) {
      el.classList.add('bg-slate-100', 'text-slate-500', 'cursor-not-allowed');
      el.classList.remove('bg-white');
    } else {
      el.classList.remove('bg-slate-100', 'text-slate-500', 'cursor-not-allowed');
      el.classList.add('bg-white');
    }
  });

  if (labelUpload) {
    if (locked) {
      labelUpload.classList.add('opacity-50', 'pointer-events-none');
    } else {
      labelUpload.classList.remove('opacity-50', 'pointer-events-none');
    }
  }
  if (btnClear) {
    if (locked) {
      btnClear.classList.add('hidden');
    } else {
      btnClear.classList.remove('hidden');
    }
  }
}

function applyRoleUI() {
  const btnAlumno = document.getElementById('btnRoleAlumno');
  const btnAdmin = document.getElementById('btnRoleAdmin');
  const btnLogoutAdmin = document.getElementById('btnLogoutAdmin');
  const roleBadge = document.getElementById('roleBadge');
  const auditorBadge = document.getElementById('auditorActiveBadge');
  const auditorName = document.getElementById('auditorActiveName');
  const adminTopActions = document.getElementById('adminTopActions');
  const adminFieldsSection = document.getElementById('adminFieldsSection');
  const adminDatabaseSection = document.getElementById('adminDatabaseSection');
  const bannerTitle = document.getElementById('bannerTitle');
  const bannerDesc = document.getElementById('bannerDesc');
  const btnSubmitText = document.getElementById('btnSubmitText');
  const isEditing = Boolean(document.getElementById('recordId').value);

  if (currentRole === 'admin') {
    btnAdmin.className = 'flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 bg-unprg-gold text-unprg-navy shadow';
    btnAlumno.className = 'flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 text-white hover:bg-white/15';
    btnLogoutAdmin.classList.remove('hidden');

    roleBadge.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300';
    roleBadge.innerHTML = '<span class="w-2 h-2 rounded-full bg-amber-600 animate-pulse"></span> SESIÓN ACTIVA: ADMINISTRATIVO EPIS';

    auditorBadge.classList.remove('hidden');
    auditorName.textContent = currentAdminName || 'ADMIN';

    adminTopActions.classList.remove('hidden');
    adminFieldsSection.classList.remove('hidden');
    adminDatabaseSection.classList.remove('hidden');

    bannerTitle.textContent = 'Panel de Gestión Administrativa y Académica — EPIS';
    bannerDesc.textContent = 'Puede revisar todos los registros, editar los campos administrativos (los datos obligatorios del alumno permanecen protegidos) y previsualizar/descargar la Constancia oficial EPIS en Word cuando todos los datos estén completos.';

    setStudentFieldsLocked(isEditing);
    btnSubmitText.textContent = isEditing ? 'Guardar Cambios Administrativos' : 'Registrar Expediente Completo';
  } else {
    btnAlumno.className = 'flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 bg-white text-unprg-navy shadow';
    btnAdmin.className = 'flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 text-white hover:bg-white/15';
    btnLogoutAdmin.classList.add('hidden');

    roleBadge.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-unprg-navy border border-blue-200';
    roleBadge.innerHTML = '<span class="w-2 h-2 rounded-full bg-unprg-blue animate-pulse"></span> SESIÓN ACTIVA: ESTUDIANTE EPIS';

    auditorBadge.classList.add('hidden');
    adminTopActions.classList.add('hidden');
    adminFieldsSection.classList.add('hidden');
    adminDatabaseSection.classList.add('hidden');

    bannerTitle.textContent = 'Formulario de Solicitud - Estudiante EPIS';
    bannerDesc.textContent = 'Complete obligatoriamente los 3 datos del estudiante (Código Universitario de 7 caracteres, Apellidos y Nombres, Plan de Estudios). El N° de Voucher (Código de pago 465) y la imagen son opcionales (solo se guarda si completa los 7 dígitos).';

    setStudentFieldsLocked(false);
    btnSubmitText.textContent = 'Registrar Solicitud de Estudiante';
  }
}

// =========================================================================
// 4. MANEJO DE VOUCHER (OPCIONAL: SUBIDA, VISTA PREVIA Y DESCARGA)
// =========================================================================
function handleVoucherUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    showToast('Seleccione una imagen válida (JPG, PNG o WEBP).', 'error');
    event.target.value = '';
    return;
  }

  if (file.size > 4 * 1024 * 1024) {
    showToast('La imagen supera los 4 MB. Suba una captura más ligera.', 'error');
    event.target.value = '';
    return;
  }

  const reader = new FileReader();
  reader.onload = function (e) {
    const dataUrl = e.target.result;
    currentVoucherBase64 = dataUrl.split(',')[1];
    currentVoucherMime = file.type || 'image/jpeg';

    updateVoucherCustomNameDisplay();
    document.getElementById('voucherPreviewImg').src = dataUrl;
    document.getElementById('voucherPreviewContainer').classList.remove('hidden');
    document.getElementById('voucherEmptyBox').classList.add('hidden');
  };
  reader.readAsDataURL(file);
}

function clearVoucher() {
  currentVoucherBase64 = '';
  currentVoucherMime = '';
  document.getElementById('voucherInput').value = '';
  document.getElementById('voucherFileName').textContent = 'Se guardará como: PrimerNombre_PrimerApellido_NVoucher.jpg';
  document.getElementById('voucherPreviewImg').src = '';
  document.getElementById('voucherPreviewContainer').classList.add('hidden');
  document.getElementById('voucherEmptyBox').classList.remove('hidden');
}

function openVoucherModal(imgSrc, codigo, customFilename = '') {
  if (!imgSrc) {
    showToast('Este registro no tiene imagen local adjunta.', 'warning');
    return;
  }
  const cleanCode = (codigo || 'ESTUDIANTE').toUpperCase();
  const filename = customFilename || `Voucher_${cleanCode}.jpg`;
  document.getElementById('voucherModalTitle').textContent = `Comprobante de Pago — Código: ${cleanCode}`;
  document.getElementById('voucherModalImg').src = imgSrc;
  document.getElementById('voucherModalFilename').textContent = filename;
  const downloadLink = document.getElementById('voucherDownloadLink');
  downloadLink.href = imgSrc;
  downloadLink.download = filename;
  document.getElementById('voucherModal').classList.remove('hidden');
}

function closeVoucherModal() {
  document.getElementById('voucherModal').classList.add('hidden');
}

// =========================================================================
// 5. FLUJO DE REGISTRO CON VISTA PREVIA PARA EL ESTUDIANTE Y EDICIÓN ADMIN
// =========================================================================
async function handleFormSubmit(event) {
  event.preventDefault();

  const recordId = document.getElementById('recordId').value;
  const codigo = document.getElementById('codigo').value.trim().toUpperCase();
  const apellidosNombres = document.getElementById('apellidosNombres').value.trim().toUpperCase();
  const planEstudios = document.getElementById('planEstudios').value;

  const inputVoucher = document.getElementById('numeroVoucher');
  let numeroVoucher = inputVoucher.value.trim();

  // Si el voucher no tiene exactamente 7 dígitos, se elimina lo escrito y queda vacío
  if (numeroVoucher.length !== 7) {
    numeroVoucher = '';
    inputVoucher.value = '';
    document.getElementById('voucherCounterHint').textContent =
      'Solo se guarda si completa 7 dígitos; si está incompleto se limpia (0 / 7)';
    updateVoucherCustomNameDisplay();
  }

  // Validación estricta de los 3 campos obligatorios del alumno
  if (codigo.length !== 7) {
    showToast('El Código Universitario debe tener exactamente 7 caracteres (letras y/o números).', 'error');
    document.getElementById('codigo').focus();
    return;
  }

  if (apellidosNombres.length < 5) {
    showToast('Ingrese sus Apellidos y Nombres completos.', 'error');
    document.getElementById('apellidosNombres').focus();
    return;
  }

  if (!planEstudios) {
    showToast('Seleccione su Plan de Estudios.', 'error');
    document.getElementById('planEstudios').focus();
    return;
  }

  if (!recordId && checkDuplicatesLive()) {
    showToast('El Código Universitario ya está registrado. No se permiten duplicados.', 'error');
    return;
  }

  const fechaHoraLima = new Date().toLocaleString('es-PE', { timeZone: 'America/Lima' });
  const customVoucherFilename = buildVoucherCustomName();

  // Si es MODO ALUMNO (nuevo registro), abrir ventana de Vista Previa antes de confirmar
  if (currentRole === 'alumno' && !recordId) {
    pendingStudentPayload = {
      id: 'rec-' + Date.now(),
      accion: 'crear',
      expediente: '',
      codigo,
      apellidosNombres,
      planEstudios,
      numeroVoucher,
      voucherUrl: '',
      voucherBase64: currentVoucherBase64,
      voucherMime: currentVoucherMime,
      voucherNombre: currentVoucherBase64 ? customVoucherFilename : '',
      docEnviaProyecto: '',
      docAsignaProfesor: '',
      docenteInvestigacion: 'ING. NAUCA',
      resolucionAprobacion: RESOLUCION_OFICIAL_EPIS,
      horasDuracion: HORAS_FIJAS_EPIS,
      modalidadEnsenanza: '',
      fechaInformeFinal: '',
      documentoEntregado: '',
      calificativo: '',
      observacion: '',
      auditoria: `Alumno: ${codigo} (${fechaHoraLima})`
    };

    document.getElementById('prevCodigo').textContent = codigo;
    document.getElementById('prevNombres').textContent = apellidosNombres;
    document.getElementById('prevPlan').textContent = planEstudios;
    document.getElementById('prevVoucherNum').textContent = numeroVoucher || 'No registrado (Vacío)';

    const fileRow = document.getElementById('prevVoucherFileRow');
    const imgWrapper = document.getElementById('prevVoucherImgWrapper');
    if (currentVoucherBase64) {
      fileRow.classList.remove('hidden');
      imgWrapper.classList.remove('hidden');
      document.getElementById('prevVoucherFile').textContent = customVoucherFilename;
      document.getElementById('prevVoucherImage').src = `data:${currentVoucherMime};base64,${currentVoucherBase64}`;
    } else {
      fileRow.classList.add('hidden');
      imgWrapper.classList.add('hidden');
    }

    document.getElementById('studentPreviewModal').classList.remove('hidden');
    return;
  }

  // Si es MODO ADMINISTRATIVO
  if (currentRole === 'admin') {
    await guardarRegistroAdministrativo(recordId, fechaHoraLima, customVoucherFilename, numeroVoucher);
  }
}

function closeStudentPreviewModal() {
  document.getElementById('studentPreviewModal').classList.add('hidden');
}

async function confirmarRegistroEstudiante() {
  if (!pendingStudentPayload) return;

  if (findDuplicateByCodigo(pendingStudentPayload.codigo)) {
    closeStudentPreviewModal();
    checkDuplicatesLive();
    showToast('Error: El Código Universitario ya fue registrado previamente.', 'error');
    return;
  }

  const btnConfirm = document.getElementById('btnConfirmStudentSubmit');
  btnConfirm.disabled = true;
  btnConfirm.textContent = 'Registrando...';

  const cloudRes = await enviarRegistroASheetsYDrive(pendingStudentPayload, records.length + 1);

  if (!cloudRes.ok) {
    btnConfirm.disabled = false;
    btnConfirm.textContent = 'Sí, Registrar Solicitud';
    showToast('Error al registrar en Google Sheets / Drive: ' + cloudRes.mensaje, 'error');
    return;
  }

  if (cloudRes.voucherUrl) {
    pendingStudentPayload.voucherUrl = cloudRes.voucherUrl;
  }
  if (pendingStudentPayload.voucherBase64) {
    pendingStudentPayload.voucherData = `data:${pendingStudentPayload.voucherMime};base64,${pendingStudentPayload.voucherBase64}`;
  }
  delete pendingStudentPayload.voucherBase64;
  delete pendingStudentPayload.voucherMime;

  records.push(pendingStudentPayload);
  saveRecords();
  pendingStudentPayload = null;

  btnConfirm.disabled = false;
  btnConfirm.textContent = 'Sí, Registrar Solicitud';
  closeStudentPreviewModal();
  resetForm();
  showToast('¡REGISTRO EXITOSO! Su solicitud de investigación ha sido registrada correctamente.', 'success');
}

async function guardarRegistroAdministrativo(recordId, fechaHoraLima, customVoucherFilename, numeroVoucherLimpio) {
  const btnSubmit = document.getElementById('btnSubmitForm');
  const btnText = document.getElementById('btnSubmitText');
  const originalText = btnText.textContent;
  btnSubmit.disabled = true;
  btnText.textContent = 'Guardando...';

  const selloAuditoria = `ADMIN (${fechaHoraLima})`;

  if (recordId) {
    const idx = records.findIndex(r => r.id === recordId);
    if (idx !== -1) {
      const original = records[idx];
      const updatedRecord = {
        ...original,
        accion: 'editar',
        expediente: document.getElementById('expediente').value.trim().toUpperCase(),
        docEnviaProyecto: document.getElementById('docEnviaProyecto').value.trim().toUpperCase(),
        docAsignaProfesor: document.getElementById('docAsignaProfesor').value.trim().toUpperCase(),
        docenteInvestigacion: document.getElementById('docenteInvestigacion').value.trim().toUpperCase() || 'ING. NAUCA',
        resolucionAprobacion: document.getElementById('resolucionAprobacion').value.trim().toUpperCase() || RESOLUCION_OFICIAL_EPIS,
        horasDuracion: HORAS_FIJAS_EPIS,
        modalidadEnsenanza: document.getElementById('modalidadEnsenanza').value,
        fechaInformeFinal: document.getElementById('fechaInformeFinal').value,
        documentoEntregado: document.getElementById('documentoEntregado').value.trim().toUpperCase(),
        calificativo: document.getElementById('calificativo').value.trim().toUpperCase(),
        observacion: document.getElementById('observacion').value.trim().toUpperCase(),
        auditoria: selloAuditoria
      };

      const cloudRes = await enviarRegistroASheetsYDrive(updatedRecord, idx + 1);
      records[idx] = updatedRecord;
      saveRecords();

      showToast(
        cloudRes.ok
          ? 'Datos administrativos actualizados correctamente.'
          : 'Guardado localmente (Advertencia nube: ' + cloudRes.mensaje + ')',
        cloudRes.ok ? 'success' : 'warning'
      );
    }
  } else {
    const codigo = document.getElementById('codigo').value.trim().toUpperCase();
    const apellidosNombres = document.getElementById('apellidosNombres').value.trim().toUpperCase();
    const planEstudios = document.getElementById('planEstudios').value;

    const newRecord = {
      id: 'rec-' + Date.now(),
      accion: 'crear',
      expediente: document.getElementById('expediente').value.trim().toUpperCase(),
      codigo,
      apellidosNombres,
      planEstudios,
      numeroVoucher: numeroVoucherLimpio,
      voucherUrl: '',
      voucherBase64: currentVoucherBase64,
      voucherMime: currentVoucherMime,
      voucherNombre: currentVoucherBase64 ? customVoucherFilename : '',
      docEnviaProyecto: document.getElementById('docEnviaProyecto').value.trim().toUpperCase(),
      docAsignaProfesor: document.getElementById('docAsignaProfesor').value.trim().toUpperCase(),
      docenteInvestigacion: document.getElementById('docenteInvestigacion').value.trim().toUpperCase() || 'ING. NAUCA',
      resolucionAprobacion: document.getElementById('resolucionAprobacion').value.trim().toUpperCase() || RESOLUCION_OFICIAL_EPIS,
      horasDuracion: HORAS_FIJAS_EPIS,
      modalidadEnsenanza: document.getElementById('modalidadEnsenanza').value,
      fechaInformeFinal: document.getElementById('fechaInformeFinal').value,
      documentoEntregado: document.getElementById('documentoEntregado').value.trim().toUpperCase(),
      calificativo: document.getElementById('calificativo').value.trim().toUpperCase(),
      observacion: document.getElementById('observacion').value.trim().toUpperCase(),
      auditoria: selloAuditoria
    };

    const cloudRes = await enviarRegistroASheetsYDrive(newRecord, records.length + 1);
    if (cloudRes.voucherUrl) {
      newRecord.voucherUrl = cloudRes.voucherUrl;
    }
    if (currentVoucherBase64) {
      newRecord.voucherData = `data:${currentVoucherMime};base64,${currentVoucherBase64}`;
    }
    delete newRecord.voucherBase64;
    delete newRecord.voucherMime;

    records.push(newRecord);
    saveRecords();
    showToast('Registro exitoso creado por Administración.', 'success');
  }

  btnSubmit.disabled = false;
  btnText.textContent = originalText;
  resetForm();
  renderTable();
}

function editRecord(id) {
  if (currentRole !== 'admin') {
    requestAdminRole();
    return;
  }

  const idx = records.findIndex(r => r.id === id);
  if (idx === -1) return;
  const rec = records[idx];

  document.getElementById('recordId').value = rec.id;
  document.getElementById('codigo').value = rec.codigo;
  document.getElementById('codigoCounterHint').textContent = `Letras y números — 7 caracteres (${rec.codigo.length} / 7)`;
  document.getElementById('apellidosNombres').value = rec.apellidosNombres;
  document.getElementById('planEstudios').value = rec.planEstudios;
  document.getElementById('numeroVoucher').value = rec.numeroVoucher || '';
  document.getElementById('voucherCounterHint').textContent =
    `Solo se guarda si completa 7 dígitos; si está incompleto se limpia (${(rec.numeroVoucher || '').length} / 7)`;

  document.getElementById('expediente').value = rec.expediente || '';
  document.getElementById('docEnviaProyecto').value = rec.docEnviaProyecto || '';
  document.getElementById('docAsignaProfesor').value = rec.docAsignaProfesor || '';
  document.getElementById('docenteInvestigacion').value = rec.docenteInvestigacion || 'ING. NAUCA';
  document.getElementById('resolucionAprobacion').value = rec.resolucionAprobacion || RESOLUCION_OFICIAL_EPIS;
  document.getElementById('horasDuracion').value = HORAS_FIJAS_EPIS;
  document.getElementById('modalidadEnsenanza').value = rec.modalidadEnsenanza || '';
  document.getElementById('fechaInformeFinal').value = rec.fechaInformeFinal || '';
  document.getElementById('documentoEntregado').value = rec.documentoEntregado || '';
  document.getElementById('calificativo').value = rec.calificativo || '';
  document.getElementById('observacion').value = rec.observacion || '';

  if (rec.voucherData) {
    document.getElementById('voucherFileName').textContent = rec.voucherNombre || buildVoucherCustomName();
    document.getElementById('voucherPreviewImg').src = rec.voucherData;
    document.getElementById('voucherPreviewContainer').classList.remove('hidden');
    document.getElementById('voucherEmptyBox').classList.add('hidden');
  } else {
    clearVoucher();
  }

  setStudentFieldsLocked(true);

  document.getElementById('editingNumber').textContent = idx + 1;
  document.getElementById('editingIndicator').classList.remove('hidden');
  document.getElementById('btnSubmitText').textContent = 'Guardar Cambios Administrativos';

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function deleteRecord(id) {
  if (currentRole !== 'admin') return;

  const rec = records.find(r => r.id === id);
  if (!rec) return;

  const confirmado = confirm(
    `¿Confirma ELIMINAR permanentemente el registro de:\n${rec.codigo} - ${rec.apellidosNombres}?`
  );
  if (!confirmado) return;

  const fechaHoraLima = new Date().toLocaleString('es-PE', { timeZone: 'America/Lima' });
  await eliminarRegistroEnSheets(rec.codigo, `Eliminado por ADMIN (${fechaHoraLima})`);

  records = records.filter(r => r.id !== id);
  saveRecords();
  renderTable();
  showToast('Registro eliminado correctamente.', 'info');
}

function resetForm() {
  document.getElementById('registroForm').reset();
  document.getElementById('recordId').value = '';
  document.getElementById('docenteInvestigacion').value = 'ING. NAUCA';
  document.getElementById('resolucionAprobacion').value = RESOLUCION_OFICIAL_EPIS;
  document.getElementById('horasDuracion').value = HORAS_FIJAS_EPIS;
  document.getElementById('codigoCounterHint').textContent = 'Letras y números — 7 caracteres (0 / 7)';
  document.getElementById('codigoCounterHint').className = 'text-xs text-slate-500 mt-1';
  document.getElementById('voucherCounterHint').textContent =
    'Solo se guarda si completa 7 dígitos; si está incompleto se limpia (0 / 7)';
  document.getElementById('voucherCounterHint').className = 'text-[11px] text-slate-500 mt-1';
  document.getElementById('editingIndicator').classList.add('hidden');
  document.getElementById('duplicateAlertBanner').classList.add('hidden');
  document.getElementById('btnSubmitForm').disabled = false;
  clearVoucher();
  applyRoleUI();
}

// =========================================================================
// 6. CONSTANCIA OFICIAL EPIS - UNPRG (VISTA PREVIA + DESCARGA DIRECTA EN WORD)
// =========================================================================
function isRecordFullyCompleted(rec) {
  return Boolean(
    rec.expediente &&
    rec.codigo &&
    rec.apellidosNombres &&
    rec.planEstudios &&
    rec.docEnviaProyecto &&
    rec.docAsignaProfesor &&
    rec.docenteInvestigacion &&
    rec.resolucionAprobacion &&
    rec.modalidadEnsenanza &&
    rec.fechaInformeFinal &&
    rec.documentoEntregado &&
    rec.calificativo
  );
}

function formatearCalificativoConLetras(rawNota) {
  const limpio = String(rawNota || '').trim().toUpperCase();
  const match = limpio.match(/\d+/);
  if (!match) return limpio;

  const num = parseInt(match[0], 10);
  const notasEnLetras = {
    0: 'cero', 1: 'uno', 2: 'dos', 3: 'tres', 4: 'cuatro',
    5: 'cinco', 6: 'seis', 7: 'siete', 8: 'ocho', 9: 'nueve',
    10: 'diez', 11: 'once', 12: 'doce', 13: 'trece', 14: 'catorce',
    15: 'quince', 16: 'dieciséis', 17: 'diecisiete', 18: 'dieciocho',
    19: 'diecinueve', 20: 'veinte'
  };

  if (notasEnLetras[num]) {
    const dosDigitos = num < 10 ? `0${num}` : `${num}`;
    return `${notasEnLetras[num]} (${dosDigitos})`;
  }
  return limpio;
}

function obtenerFechaActualRedactada() {
  const hoy = new Date();
  const dia = hoy.getDate();
  const mesIdx = hoy.getMonth();
  const anio = hoy.getFullYear();

  const diasLetras = {
    1: 'un', 2: 'dos', 3: 'tres', 4: 'cuatro', 5: 'cinco',
    6: 'seis', 7: 'siete', 8: 'ocho', 9: 'nueve', 10: 'diez',
    11: 'once', 12: 'doce', 13: 'trece', 14: 'catorce', 15: 'quince',
    16: 'dieciséis', 17: 'diecisiete', 18: 'dieciocho', 19: 'diecinueve', 20: 'veinte',
    21: 'veintiún', 22: 'veintidós', 23: 'veintitrés', 24: 'veinticuatro', 25: 'veinticinco',
    26: 'veintiséis', 27: 'veintisiete', 28: 'veintiocho', 29: 'veintinueve', 30: 'treinta',
    31: 'treinta y un'
  };

  const meses = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
  ];

  const aniosLetras = {
    2024: 'dos mil veinticuatro',
    2025: 'dos mil veinticinco',
    2026: 'dos mil veintiséis',
    2027: 'dos mil veintisiete',
    2028: 'dos mil veintiocho'
  };

  const diaTxt = diasLetras[dia] || String(dia);
  const mesTxt = meses[mesIdx];
  const anioTxt = aniosLetras[anio] || String(anio);
  const articulo = dia === 1 ? 'al primer día' : `a los ${diaTxt} días`;

  return `${articulo} del mes de ${mesTxt} del año ${anioTxt}`;
}

function openConstanciaModal(id) {
  const idx = records.findIndex(r => r.id === id);
  if (idx === -1) return;
  const rec = records[idx];

  const correlativoPorDefecto = `${String(idx + 1).padStart(3, '0')}-${new Date().getFullYear()}-UNPRG/FICSA-EPIS`;
  const numConstancia = (rec.documentoEntregado && /\d/.test(rec.documentoEntregado))
    ? rec.documentoEntregado.replace(/^CONSTANCIA\s*N°?\s*/i, '')
    : correlativoPorDefecto;

  document.getElementById('constNumero').textContent = numConstancia;
  document.getElementById('constNombres').textContent = rec.apellidosNombres;
  document.getElementById('constCodigo').textContent = rec.codigo;
  document.getElementById('constResolucion').textContent = rec.resolucionAprobacion || RESOLUCION_OFICIAL_EPIS;
  document.getElementById('constCalificativoTexto').textContent = formatearCalificativoConLetras(rec.calificativo);
  document.getElementById('constFechaRedactada').textContent = obtenerFechaActualRedactada();

  document.getElementById('constanciaModal').classList.remove('hidden');
}

function closeConstanciaModal() {
  document.getElementById('constanciaModal').classList.add('hidden');
}

function descargarConstanciaWord() {
  const numero = document.getElementById('constNumero').textContent.trim();
  const nombres = document.getElementById('constNombres').textContent.trim();
  const codigo = document.getElementById('constCodigo').textContent.trim();
  const resolucion = document.getElementById('constResolucion').textContent.trim();
  const calificativo = document.getElementById('constCalificativoTexto').textContent.trim();
  const fechaRedactada = document.getElementById('constFechaRedactada').textContent.trim();

  const contenidoWordHtml = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office'
          xmlns:w='urn:schemas-microsoft-com:office:word'
          xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <meta charset="utf-8" />
      <title>CONSTANCIA ${numero}</title>
      <style>
        @page WordSection1 {
          size: 595.3pt 841.9pt;
          margin: 56.7pt 65pt 56.7pt 65pt;
        }
        div.WordSection1 {
          page: WordSection1;
          font-family: "Times New Roman", Georgia, serif;
          color: #111827;
        }
        table.header-table {
          width: 100%;
          border-collapse: collapse;
          border-bottom: 1.5pt solid #334155;
          padding-bottom: 8pt;
        }
        .anio-oficial {
          text-align: center;
          font-style: italic;
          font-size: 10pt;
          font-weight: bold;
          color: #334155;
          margin-top: 10pt;
          margin-bottom: 24pt;
        }
        .titulo-constancia {
          text-align: center;
          font-size: 16pt;
          font-weight: bold;
          text-decoration: underline;
          margin-bottom: 26pt;
        }
        .parrafo {
          font-size: 12pt;
          line-height: 1.65;
          text-align: justify;
          text-indent: 36pt;
          margin-bottom: 16pt;
        }
        .nombre-estudiante {
          text-align: center;
          font-size: 14pt;
          font-weight: bold;
          text-transform: uppercase;
          margin: 20pt 0;
        }
        .bloque-firma {
          margin-top: 95pt;
          text-align: center;
        }
        .linea-firma {
          width: 260pt;
          margin: 0 auto;
          border-top: 1pt solid #111827;
          padding-top: 4pt;
          font-size: 10.5pt;
          font-weight: bold;
          line-height: 1.3;
        }
        table.footer-table {
          width: 100%;
          border-collapse: collapse;
          border-top: 0.75pt solid #64748b;
          margin-top: 60pt;
          padding-top: 6pt;
          font-size: 8.5pt;
          color: #475569;
        }
      </style>
    </head>
    <body>
      <div class="WordSection1">
        <table class="header-table">
          <tr>
            <td style="width: 55%; vertical-align: middle;">
              <div style="font-size: 10pt; font-weight: bold; color: #334155;">UNIVERSIDAD NACIONAL</div>
              <div style="font-size: 13pt; font-weight: bold; color: #0f172a;">PEDRO RUIZ GALLO</div>
            </td>
            <td style="width: 45%; text-align: right; vertical-align: middle; font-size: 8.5pt; line-height: 1.3; color: #334155;">
              <div>FACULTAD DE INGENIERÍA CIVIL,</div>
              <div>DE SISTEMAS Y DE ARQUITECTURA</div>
              <div style="font-weight: bold; color: #0f172a;">ESCUELA PROFESIONAL DE</div>
              <div style="font-weight: bold; color: #0f172a;">INGENIERÍA DE SISTEMAS</div>
            </td>
          </tr>
        </table>

        <p class="anio-oficial">"Año de la Esperanza y el Fortalecimiento de la Democracia"</p>

        <p class="titulo-constancia">CONSTANCIA N° ${numero}</p>

        <p class="parrafo">
          Quien suscribe, director de la Escuela Profesional de Ingeniería de Sistemas, de la Facultad de Ingeniería Civil, de Sistemas y de Arquitectura, de la Universidad Nacional Pedro Ruiz Gallo. <strong>HACE CONSTAR QUE:</strong>
        </p>

        <p class="nombre-estudiante">${nombres}</p>

        <p class="parrafo">
          Estudiante de la Escuela Profesional de Ingeniería de Sistemas, con código universitario N° <strong>${codigo}</strong>, según <strong>${resolucion}</strong>, ha aprobado el curso co-curricular <strong>Trabajo de Investigación en Ingeniería de Sistemas</strong> con el calificativo de <strong>${calificativo}</strong>, con una duración de <strong>64 horas académicas</strong> equivalente a <strong>3 créditos</strong>.
        </p>

        <p class="parrafo">
          Se expide la presente a solicitud del interesado(a), para los fines pertinentes, ${fechaRedactada}.
        </p>

        <div class="bloque-firma">
          <div class="linea-firma">
            MG. ING. ROBERTO CARLOS ARTEAGA LORA<br/>
            DIRECTOR ESCUELA PROFESIONAL DE INGENIERÍA DE SISTEMAS
          </div>
        </div>

        <table class="footer-table">
          <tr>
            <td style="width: 40%; text-align: left;">
              Ciudad Universitaria - Calle Juan XXIII N° 391<br/>
              Lambayeque - Perú
            </td>
            <td style="width: 25%; text-align: center; vertical-align: bottom;">
              www.unprg.edu.pe
            </td>
            <td style="width: 35%; text-align: right;">
              mesadepartes_ficsa@unprg.edu.pe<br/>
              escuela_sistemas@unprg.edu.pe
            </td>
          </tr>
        </table>
      </div>
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff', contenidoWordHtml], {
    type: 'application/msword;charset=utf-8'
  });

  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = `CONSTANCIA_EPIS_${codigo}.doc`;
  document.body.appendChild(enlace);
  enlace.click();
  document.body.removeChild(enlace);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  showToast(`Constancia descargada en Word: CONSTANCIA_EPIS_${codigo}.doc`, 'success');
}

// =========================================================================
// 7. RENDERIZADO DE TABLA (SOLO MODO ADMINISTRATIVO)
// =========================================================================
function renderTable() {
  if (currentRole !== 'admin') return;

  const tbody = document.getElementById('recordsTableBody');
  const search = (document.getElementById('searchInput').value || '').trim().toUpperCase();
  const filter = document.getElementById('statusFilter').value;

  const filtered = records.map((rec, index) => ({ ...rec, num: index + 1 })).filter(rec => {
    const matchesSearch =
      String(rec.codigo).toUpperCase().includes(search) ||
      String(rec.apellidosNombres).toUpperCase().includes(search) ||
      (rec.expediente && String(rec.expediente).toUpperCase().includes(search));

    const isComplete = isRecordFullyCompleted(rec);
    if (filter === 'PENDING' && isComplete) return false;
    if (filter === 'COMPLETED' && !isComplete) return false;
    return matchesSearch;
  });

  document.getElementById('totalCounter').textContent = `${filtered.length} de ${records.length} registros`;

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="19" class="px-6 py-10 text-center text-slate-400">
          No se encontraron registros que coincidan con los criterios de búsqueda.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered.map(rec => {
    const isComplete = isRecordFullyCompleted(rec);
    const statusHtml = isComplete
      ? `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">Completo</span>`
      : `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">En Trámite</span>`;

    let voucherCellHtml = `<span class="font-mono text-xs font-semibold text-slate-700">${rec.numeroVoucher ? 'V° ' + rec.numeroVoucher : '<span class="text-slate-400">Sin voucher</span>'}</span>`;
    if (rec.voucherUrl) {
      voucherCellHtml += ` <a href="${rec.voucherUrl}" target="_blank" class="ml-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold">Drive ↗</a>`;
    } else if (rec.voucherData) {
      voucherCellHtml += ` <button type="button" onclick="openVoucherModal('${rec.voucherData}', '${rec.codigo}', '${rec.voucherNombre || ''}')" class="ml-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-unprg-light hover:bg-blue-200 text-unprg-navy text-[11px] font-semibold">Ver Foto</button>`;
    }

    const constanciaBtnHtml = isComplete
      ? `<button type="button" onclick="openConstanciaModal('${rec.id}')" class="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition">Constancia</button>`
      : '';

    return `
      <tr class="hover:bg-blue-50/40 transition">
        <td class="px-3 py-3 font-bold text-slate-700 whitespace-nowrap">${rec.num}</td>
        <td class="px-3 py-3 whitespace-nowrap">${statusHtml}</td>
        <td class="px-3 py-3 font-semibold text-unprg-navy whitespace-nowrap">${rec.expediente || '<span class="text-slate-400 italic font-normal">Pendiente</span>'}</td>
        <td class="px-3 py-3 font-mono font-bold text-slate-800 whitespace-nowrap">${rec.codigo}</td>
        <td class="px-3 py-3 font-medium text-slate-800 whitespace-nowrap">${rec.apellidosNombres}</td>
        <td class="px-3 py-3 text-slate-600 font-semibold whitespace-nowrap">${rec.planEstudios}</td>
        <td class="px-3 py-3 whitespace-nowrap">${voucherCellHtml}</td>
        <td class="px-3 py-3 text-slate-600 whitespace-nowrap">${rec.docEnviaProyecto || '-'}</td>
        <td class="px-3 py-3 text-slate-600 whitespace-nowrap">${rec.docAsignaProfesor || '-'}</td>
        <td class="px-3 py-3 font-medium text-slate-700 whitespace-nowrap">${rec.docenteInvestigacion || 'ING. NAUCA'}</td>
        <td class="px-3 py-3 text-slate-600 whitespace-nowrap">${rec.resolucionAprobacion || RESOLUCION_OFICIAL_EPIS}</td>
        <td class="px-3 py-3 font-semibold text-slate-700 whitespace-nowrap">${HORAS_FIJAS_EPIS}</td>
        <td class="px-3 py-3 text-slate-600 whitespace-nowrap">${rec.modalidadEnsenanza || '-'}</td>
        <td class="px-3 py-3 text-slate-600 whitespace-nowrap">${rec.fechaInformeFinal || '-'}</td>
        <td class="px-3 py-3 text-slate-600 whitespace-nowrap">${rec.documentoEntregado || '-'}</td>
        <td class="px-3 py-3 font-bold text-unprg-blue whitespace-nowrap">${rec.calificativo || '-'}</td>
        <td class="px-3 py-3 text-slate-500 max-w-xs truncate" title="${rec.observacion || ''}">${rec.observacion || '-'}</td>
        <td class="px-3 py-3 whitespace-nowrap">
          <span class="inline-block px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px] text-slate-600">
            ${rec.auditoria || 'Registrado'}
          </span>
        </td>
        <td class="px-3 py-3 text-right whitespace-nowrap space-x-1.5">
          ${constanciaBtnHtml}
          <button
            type="button"
            onclick="editRecord('${rec.id}')"
            class="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold transition"
          >
            Completar / Editar
          </button>
          <button
            type="button"
            onclick="deleteRecord('${rec.id}')"
            class="px-2 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold transition"
            title="Eliminar registro"
          >
            &times;
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

// =========================================================================
// 8. MODAL CONEXIÓN Y EXPORTACIÓN EXCEL
// =========================================================================
function toggleCloudModal(show) {
  const modal = document.getElementById('cloudModal');
  if (show) {
    document.getElementById('webhookUrlInput').value = getWebhookUrl();
    document.getElementById('pingResultBox').classList.add('hidden');
    modal.classList.remove('hidden');
  } else {
    modal.classList.add('hidden');
  }
}

async function probarConexionDesdeModal() {
  const urlInput = document.getElementById('webhookUrlInput').value.trim();
  const box = document.getElementById('pingResultBox');
  box.classList.remove('hidden');
  box.className = 'p-3.5 rounded-xl border border-blue-200 bg-blue-50 text-unprg-navy text-xs sm:text-sm font-medium';
  box.textContent = '⏳ Verificando comunicación con Google Sheets y Google Drive...';

  const res = await verificarConexionServidor(urlInput);
  box.className = res.ok
    ? 'p-3.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs sm:text-sm font-semibold'
    : 'p-3.5 rounded-xl border border-red-300 bg-red-50 text-red-800 text-xs sm:text-sm font-semibold';
  box.textContent = res.mensaje;
}

async function saveWebhookUrl() {
  const url = document.getElementById('webhookUrlInput').value.trim();
  if (url) {
    localStorage.setItem(WEBHOOK_KEY, url);
    showToast('URL de Google Apps Script guardada.', 'success');
    await sincronizarDesdeNube(false);
  } else {
    localStorage.removeItem(WEBHOOK_KEY);
    showToast('Se restableció la URL oficial por defecto.', 'info');
  }
  loadWebhookStatus();
}

function exportToExcel() {
  if (typeof XLSX === 'undefined') {
    showToast('La librería de Excel aún está cargando. Intente en unos segundos.', 'warning');
    return;
  }

  const headers = [
    'N°',
    'EXPEDIENTE',
    'CODIGO UNIVERSITARIO',
    'APELLIDOS Y NOMBRES DEL ALUMNO',
    'PLAN DE ESTUDIOS',
    'NÚMERO DE DOCUMENTO QUE ENVIA PROYECTO',
    'NÚMERO DE DOCUMENTO QUE ASIGNA PROFESOR',
    'DOCENTE DEL CURSO DE INVESTIGACION',
    'RESOLUCIÓN DE APROBACIÓN DEL PROYECTO',
    'HORAS DE DURACIÓN DEL CURSO',
    'MODALIDAD DE ENSEÑANZA',
    'FECHA DE PRESENTACION DEL INFORME FINAL',
    'DOCUMENTO QUE SE ENTREGA AL ALUMNO',
    'CALIFICATIVO',
    'OBSERVACIÓN',
    'N° VOUCHER (CÓD. PAGO 465)',
    'ENLACE VOUCHER DRIVE',
    'AUDITORÍA'
  ];

  const rows = records.map((rec, index) => [
    index + 1,
    rec.expediente || '',
    rec.codigo || '',
    rec.apellidosNombres || '',
    rec.planEstudios || '',
    rec.docEnviaProyecto || '',
    rec.docAsignaProfesor || '',
    rec.docenteInvestigacion || 'ING. NAUCA',
    rec.resolucionAprobacion || RESOLUCION_OFICIAL_EPIS,
    HORAS_FIJAS_EPIS,
    rec.modalidadEnsenanza || '',
    rec.fechaInformeFinal || '',
    rec.documentoEntregado || '',
    rec.calificativo || '',
    rec.observacion || '',
    rec.numeroVoucher || '',
    rec.voucherUrl || '',
    rec.auditoria || ''
  ]);

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'INVESTIGACION');

  const today = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `REGISTRO_INVESTIGACION_EPIS_UNPRG_${today}.xlsx`);
  showToast('Archivo Excel (.xlsx) descargado con la hoja INVESTIGACION.', 'success');
}

// =========================================================================
// 9. NOTIFICACIONES TOAST
// =========================================================================
let toastTimeout;
function showToast(message, type = 'success') {
  const toast = document.getElementById('toastNotification');
  const msgEl = document.getElementById('toastMessage');
  const iconEl = document.getElementById('toastIcon');

  msgEl.textContent = message;
  iconEl.className = 'w-2.5 h-2.5 rounded-full shrink-0 ' + (
    type === 'error' ? 'bg-red-500' :
    type === 'warning' ? 'bg-amber-400' :
    type === 'info' ? 'bg-blue-400' : 'bg-emerald-400'
  );

  toast.classList.remove('hidden');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.add('hidden');
  }, 4500);
}