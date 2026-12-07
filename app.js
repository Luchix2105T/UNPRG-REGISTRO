/**
 * app.js - Sistema UNPRG EPIS
 */

const STORAGE_KEY = 'unprg_epis_investigacion_records_v8';
const GROUPS_STORAGE_KEY = 'unprg_epis_groups_v8';
const RESOLUCION_OFICIAL_EPIS = 'RESOLUCIÓN DECANAL N° 550-2024-UNPRG-FICSA';
const HORAS_DEFAULT_EPIS = '64 HORAS';

let currentRole = 'alumno';
let currentAdminUser = '';
let currentVoucherBase64 = '';
let currentVoucherMime = '';
let currentVoucherHash = '';
let adminVoucherBase64 = '';
let adminVoucherMime = '';
let adminVoucherHash = '';
let isVoucherOcrVerified = false;
let pendingStudentPayload = null;
let selectedStudentForVoucher = null;
let currentConstanciaRecord = null;
let records = [];
let groups = [];

window.addEventListener('DOMContentLoaded', async () => {
  loadGroups();
  loadRecords();
  loadWebhookStatus();
  setupStrictInputValidations();
  renderGroupBanner();
  applyRoleUI();
  renderTable();

  await sincronizarDesdeNube(false);
});

// =========================================================================
// 1. GESTIÓN DE GRUPOS
// =========================================================================
function loadGroups() {
  try {
    const saved = localStorage.getItem(GROUPS_STORAGE_KEY);
    if (saved) groups = JSON.parse(saved);
  } catch (e) {
    groups = [];
  }

  if (!groups || groups.length === 0) {
    const twoWeeksLater = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
    groups = [
      {
        code: 'CTIS001',
        capacity: 30,
        deadline: twoWeeksLater,
        hours: '64 HORAS',
        createdAt: new Date().toISOString()
      }
    ];
    saveGroups();
  }
}

function saveGroups() {
  localStorage.setItem(GROUPS_STORAGE_KEY, JSON.stringify(groups));
}

function getActiveGroup() {
  return groups[groups.length - 1];
}

function getGroupMembersCount(groupCode) {
  return records.filter(r => (r.grupoId || 'CTIS001') === groupCode).length;
}

function isGroupClosed(group) {
  const count = getGroupMembersCount(group.code);
  const now = new Date();
  const limitDate = new Date(group.deadline);
  return count >= group.capacity || now > limitDate;
}

function renderGroupBanner() {
  const active = getActiveGroup();
  const count = getGroupMembersCount(active.code);
  const closed = isGroupClosed(active);
  const deadlineFormatted = new Date(active.deadline).toLocaleString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  document.getElementById('pillGroupCode').textContent = active.code;
  document.getElementById('pillGroupSlots').textContent = `${count}/${active.capacity}`;
  document.getElementById('groupCardCode').textContent = `GRUPO: ${active.code}`;
  document.getElementById('formGroupLabel').textContent = active.code;
  document.getElementById('groupCuposCounter').textContent = `${count} / ${active.capacity}`;
  document.getElementById('groupDeadlineText').textContent = deadlineFormatted;
  document.getElementById('groupLimitDescription').innerHTML =
    `Capacidad máxima: <strong>${active.capacity} estudiantes</strong> • Carga horaria: <strong>${active.hours}</strong> • Cierre automático al llenar cupos o vencer fecha límite.`;

  const badge = document.getElementById('groupStatusBadge');
  const closedAlert = document.getElementById('groupClosedAlert');
  const btnSubmit = document.getElementById('btnSubmitInscription');

  if (closed) {
    badge.className = 'px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-800';
    badge.textContent = 'GRUPO CERRADO';
    closedAlert.classList.remove('hidden');
    btnSubmit.disabled = true;
  } else {
    badge.className = 'px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800';
    badge.textContent = 'INSCRIPCIONES ABIERTAS';
    closedAlert.classList.add('hidden');
    btnSubmit.disabled = false;
  }

  const adminGroupFilter = document.getElementById('adminGroupFilter');
  if (adminGroupFilter) {
    const prevVal = adminGroupFilter.value;
    adminGroupFilter.innerHTML = '<option value="ALL">Todos los Grupos</option>' +
      groups.map(g => `<option value="${g.code}">${g.code} (${getGroupMembersCount(g.code)}/${g.capacity})</option>`).join('');
    if (prevVal) adminGroupFilter.value = prevVal;
  }
}

function openNewGroupModal() {
  const nextNum = String(groups.length + 1).padStart(3, '0');
  document.getElementById('newGroupCodeInput').value = `CTIS${nextNum}`;
  document.getElementById('newGroupCapacityInput').value = 30;
  const twoWeeks = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  document.getElementById('newGroupDeadlineInput').value = twoWeeks.toISOString().slice(0, 16);
  document.getElementById('newGroupHoursInput').value = '64 HORAS';
  document.getElementById('newGroupModal').classList.remove('hidden');
}

function closeNewGroupModal() {
  document.getElementById('newGroupModal').classList.add('hidden');
}

function crearNuevoGrupoAdmin(e) {
  e.preventDefault();
  const code = document.getElementById('newGroupCodeInput').value.trim().toUpperCase();
  const capacity = parseInt(document.getElementById('newGroupCapacityInput').value, 10) || 30;
  const deadlineRaw = document.getElementById('newGroupDeadlineInput').value;
  const hours = document.getElementById('newGroupHoursInput').value.trim().toUpperCase() || '64 HORAS';

  if (groups.some(g => g.code === code)) {
    showToast('Ese código de grupo ya existe.', 'error');
    return;
  }

  groups.push({
    code,
    capacity,
    deadline: new Date(deadlineRaw).toISOString(),
    hours,
    createdAt: new Date().toISOString()
  });
  saveGroups();
  renderGroupBanner();
  closeNewGroupModal();
  showToast(`Nuevo grupo ${code} creado por ${currentAdminUser} (${capacity} cupos).`, 'success');
}

// =========================================================================
// 2. VALIDACIONES ESTRICTAS
// =========================================================================
function setupStrictInputValidations() {
  const inputCodigo = document.getElementById('codigo');
  const codigoHint = document.getElementById('codigoCounterHint');
  const inputNombres = document.getElementById('apellidosNombres');
  const inputCorreo = document.getElementById('correoEstudiante');
  const inputVoucher = document.getElementById('numeroVoucher');
  const voucherHint = document.getElementById('voucherCounterHint');

  inputCodigo.addEventListener('input', () => {
    inputCodigo.value = inputCodigo.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 7);
    const len = inputCodigo.value.length;
    codigoHint.textContent = `Letras y números — 7 caracteres (${len} / 7)`;
    checkDuplicatesLive();
  });

  inputNombres.addEventListener('input', () => {
    inputNombres.value = inputNombres.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, '').toUpperCase();
  });

  inputCorreo.addEventListener('input', () => {
    inputCorreo.value = inputCorreo.value.replace(/\s/g, '').toLowerCase();
  });

  inputVoucher.addEventListener('input', () => {
    inputVoucher.value = inputVoucher.value.replace(/\D/g, '').slice(0, 7);
    const val = inputVoucher.value;
    const len = val.length;
    const btnSave = document.getElementById('btnSaveStudentVoucher');

    if (len === 7) {
      const secuenciaDuplicada = records.find(r =>
        String(r.numeroVoucher || '').trim() === val
      );
      if (secuenciaDuplicada) {
        voucherHint.textContent = `❌ YA REGISTRADO: El N° de secuencia ${val} ya fue utilizado anteriormente.`;
        voucherHint.className = 'text-[11px] text-red-700 font-extrabold mt-1';
        if (btnSave) btnSave.disabled = true;
      } else {
        voucherHint.textContent = `✅ Secuencia disponible (7 / 7)`;
        voucherHint.className = 'text-[11px] text-emerald-700 font-semibold mt-1';
        if (btnSave && currentVoucherBase64) btnSave.disabled = false;
      }
    } else {
      voucherHint.textContent = `Debe ingresar exactamente 7 dígitos numéricos (${len} / 7)`;
      voucherHint.className = 'text-[11px] text-slate-500 mt-1';
    }
    updateVoucherCustomNameDisplay();
  });

  const editCod = document.getElementById('editCodigoAlumno');
  const editNom = document.getElementById('editNombresAlumno');
  const adminVoucherInput = document.getElementById('adminNumeroVoucher');

  if (editCod) {
    editCod.addEventListener('input', () => {
      editCod.value = editCod.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 7);
    });
  }
  if (editNom) {
    editNom.addEventListener('input', () => {
      editNom.value = editNom.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, '').toUpperCase();
    });
  }
  if (adminVoucherInput) {
    adminVoucherInput.addEventListener('input', () => {
      adminVoucherInput.value = adminVoucherInput.value.replace(/\D/g, '').slice(0, 7);
      const id = document.getElementById('editRecordId').value;
      const rec = records.find(r => r.id === id);
      if (rec) refreshContabilidadButtonUI(rec);
    });
  }
}

function checkDuplicatesLive() {
  const codigo = document.getElementById('codigo').value.trim().toUpperCase();
  const banner = document.getElementById('duplicateAlertBanner');
  const textEl = document.getElementById('duplicateAlertText');
  const btnSubmit = document.getElementById('btnSubmitInscription');

  if (codigo.length !== 7) {
    banner.classList.add('hidden');
    return false;
  }

  const dup = records.find(r => String(r.codigo).trim().toUpperCase() === codigo);
  if (dup) {
    banner.classList.remove('hidden');
    textEl.innerHTML = `<strong>CÓDIGO YA INSCRITO:</strong> El código <strong>${dup.codigo}</strong> ya pertenece a <strong>${dup.apellidosNombres}</strong> (Grupo ${dup.grupoId || 'CTIS001'}).`;
    btnSubmit.disabled = true;
    return true;
  }

  banner.classList.add('hidden');
  if (!isGroupClosed(getActiveGroup())) btnSubmit.disabled = false;
  return false;
}

// =========================================================================
// 3. RESCATE DE REGISTROS LOCALES Y SINCRONIZACIÓN CON GOOGLE SHEETS
// =========================================================================
function tieneComprobanteValido(rec, numOverride = null, hasNewFile = false) {
  if (!rec) return false;
  const num = (numOverride !== null ? numOverride : (rec.numeroVoucher || '')).trim();
  const tieneSecuencia = num.length === 7 && /^\d{7}$/.test(num);
  const tieneEvidencia = Boolean(hasNewFile || rec.voucherUrl || rec.voucherData);
  return tieneSecuencia && tieneEvidencia;
}

function loadRecords() {
  const keysToTry = [
    STORAGE_KEY,
    'unprg_epis_investigacion_records_v7',
    'unprg_epis_investigacion_records_v6',
    'unprg_epis_investigacion_records_v5'
  ];

  for (const k of keysToTry) {
    try {
      const saved = localStorage.getItem(k);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          records = parsed.map(r => {
            if (!tieneComprobanteValido(r)) {
              return {
                ...r,
                estadoPago: r.estadoAcademico === 'DESAPROBADO' ? 'NO_APLICA' : 'SIN_PAGO'
              };
            }
            return r;
          });
          localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
          return;
        }
      }
    } catch (e) {}
  }
  records = [];
}

function saveRecords() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  renderGroupBanner();
}

async function sincronizarDesdeNube(notificar = true) {
  const nube = await obtenerRegistrosDesdeSheets();
  if (nube) {
    const localMap = new Map(records.map(r => [String(r.codigo).trim().toUpperCase(), r]));

    records = nube.map((item, idx) => {
      const orden = idx + 1;
      const cod = String(item.codigo || '').trim().toUpperCase();
      const prevLocal = localMap.get(cod) || {};
      const notaNum = parseInt(String(item.calificativo || '').replace(/\D/g, ''), 10);
      const condicionCalculada = !isNaN(notaNum)
        ? (notaNum >= 11 ? 'APROBADO' : 'DESAPROBADO')
        : (item.estadoAcademico || '');

      const reg = {
        id: item.id || prevLocal.id || `rec-cloud-${cod}-${orden}`,
        correlativoGlobal: orden,
        grupoId: item.grupoId || 'CTIS001',
        expediente: item.expediente || '',
        codigo: cod,
        apellidosNombres: item.apellidosNombres || '',
        planEstudios: item.planEstudios || '',
        correo: item.correo || '',
        numeroVoucher: String(item.numeroVoucher || '').trim(),
        voucherUrl: item.voucherUrl || '',
        voucherData: item.voucherData || prevLocal.voucherData || '',
        voucherNombre: item.voucherNombre || prevLocal.voucherNombre || '',
        voucherHash: item.voucherHash || prevLocal.voucherHash || '',
        estadoPago: item.estadoPago || 'SIN_PAGO',
        docEnviaProyecto: item.docEnviaProyecto || '',
        docAsignaProfesor: item.docAsignaProfesor || '',
        docenteInvestigacion: item.docenteInvestigacion || 'ING. NAUCA',
        resolucionAprobacion: item.resolucionAprobacion || RESOLUCION_OFICIAL_EPIS,
        horasDuracion: item.horasDuracion || HORAS_DEFAULT_EPIS,
        modalidadEnsenanza: item.modalidadEnsenanza || '',
        fechaInformeFinal: item.fechaInformeFinal || '',
        documentoEntregado: generarNumeroConstanciaCorrelativo(orden),
        calificativo: item.calificativo || '',
        estadoAcademico: condicionCalculada,
        observacion: item.observacion || '',
        auditoria: item.auditoria || 'Sincronizado de Sheets'
      };

      // Nunca puede figurar como pagado si no existe registro real de voucher
      if (reg.estadoAcademico === 'DESAPROBADO') {
        reg.estadoPago = 'NO_APLICA';
      } else if (!tieneComprobanteValido(reg)) {
        reg.estadoPago = 'SIN_PAGO';
      } else if (reg.estadoPago !== 'PAGADO_CONFIRMADO') {
        reg.estadoPago = 'PENDIENTE_VB';
      }

      return reg;
    });

    records.forEach(r => {
      if (r.grupoId && !groups.some(g => g.code === r.grupoId)) {
        groups.push({
          code: r.grupoId,
          capacity: 30,
          deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
          hours: r.horasDuracion || '64 HORAS',
          createdAt: new Date().toISOString()
        });
      }
    });
    saveGroups();
    saveRecords();
    renderTable();
    if (notificar) showToast(`Sincronizado (${records.length} registros).`, 'success');
  } else if (notificar) {
    showToast('No se pudo conectar con Google Sheets. Verifique la URL en Estado Excel / Drive.', 'warning');
  }
}

// =========================================================================
// 4. PESTAÑAS DEL ALUMNO: (1) INSCRIPCIÓN Y (2) PAGO DE CONSTANCIA
// =========================================================================
function switchStudentTab(tab) {
  const secInsc = document.getElementById('studentTabInscripcion');
  const secPago = document.getElementById('studentTabPagoVoucher');
  const btnInsc = document.getElementById('tabBtnInscripcion');
  const btnPago = document.getElementById('tabBtnPagoVoucher');

  if (tab === 'inscripcion') {
    secInsc.classList.remove('hidden');
    secPago.classList.add('hidden');
    btnInsc.className = 'flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl text-sm font-bold bg-unprg-navy text-white shadow transition';
    btnPago.className = 'flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-100 transition';
  } else {
    secInsc.classList.add('hidden');
    secPago.classList.remove('hidden');
    btnPago.className = 'flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl text-sm font-bold bg-emerald-700 text-white shadow transition';
    btnInsc.className = 'flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-100 transition';
  }
}

function handleStudentInscriptionSubmit(e) {
  e.preventDefault();
  const activeGroup = getActiveGroup();
  if (isGroupClosed(activeGroup)) {
    showToast('El grupo actual ya está cerrado.', 'error');
    return;
  }

  const codigo = document.getElementById('codigo').value.trim().toUpperCase();
  const apellidosNombres = document.getElementById('apellidosNombres').value.trim().toUpperCase();
  const planEstudios = document.getElementById('planEstudios').value;
  const correo = document.getElementById('correoEstudiante').value.trim().toLowerCase();

  if (codigo.length !== 7) {
    showToast('El Código Universitario debe tener exactamente 7 caracteres.', 'error');
    return;
  }
  if (apellidosNombres.length < 5) {
    showToast('Ingrese sus Apellidos y Nombres completos.', 'error');
    return;
  }
  if (!planEstudios) {
    showToast('Seleccione su Semestre Académico de Ingreso.', 'error');
    return;
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(correo)) {
    showToast('Ingrese un correo electrónico válido (ej. usuario@unprg.edu.pe).', 'error');
    return;
  }
  if (checkDuplicatesLive()) return;

  const nextCorrelativo = records.length + 1;
  const fechaHoraLima = new Date().toLocaleString('es-PE', { timeZone: 'America/Lima' });

  pendingStudentPayload = {
    id: 'rec-' + Date.now(),
    accion: 'crear',
    correlativoGlobal: nextCorrelativo,
    grupoId: activeGroup.code,
    expediente: '',
    codigo,
    apellidosNombres,
    planEstudios,
    correo,
    numeroVoucher: '',
    voucherUrl: '',
    voucherNombre: '',
    voucherHash: '',
    estadoPago: 'SIN_PAGO',
    docEnviaProyecto: '',
    docAsignaProfesor: '',
    docenteInvestigacion: 'ING. NAUCA',
    resolucionAprobacion: RESOLUCION_OFICIAL_EPIS,
    horasDuracion: activeGroup.hours || HORAS_DEFAULT_EPIS,
    modalidadEnsenanza: '',
    fechaInformeFinal: '',
    documentoEntregado: generarNumeroConstanciaCorrelativo(nextCorrelativo),
    calificativo: '',
    estadoAcademico: '',
    observacion: '',
    auditoria: `Alumno ${codigo} (${fechaHoraLima})`
  };

  document.getElementById('prevGrupo').textContent = activeGroup.code;
  document.getElementById('prevCodigo').textContent = codigo;
  document.getElementById('prevNombres').textContent = apellidosNombres;
  document.getElementById('prevPlan').textContent = planEstudios;
  document.getElementById('prevCorreo').textContent = correo;
  document.getElementById('studentPreviewModal').classList.remove('hidden');
}

function closeStudentPreviewModal() {
  document.getElementById('studentPreviewModal').classList.add('hidden');
}

async function confirmarInscripcionEstudiante() {
  if (!pendingStudentPayload) return;
  const btn = document.getElementById('btnConfirmStudentSubmit');
  btn.disabled = true;
  btn.textContent = 'Registrando...';

  const res = await enviarRegistroASheetsYDrive(pendingStudentPayload, pendingStudentPayload.correlativoGlobal);
  if (!res.ok) {
    btn.disabled = false;
    btn.textContent = 'Sí, Confirmar Inscripción';
    showToast('Error al registrar: ' + res.mensaje, 'error');
    return;
  }

  records.push(pendingStudentPayload);
  saveRecords();
  pendingStudentPayload = null;

  btn.disabled = false;
  btn.textContent = 'Sí, Confirmar Inscripción';
  closeStudentPreviewModal();
  resetStudentInscriptionForm();
  showToast('¡REGISTRO EXITOSO! Te has inscrito correctamente al grupo.', 'success');
}

function resetStudentInscriptionForm() {
  document.getElementById('registroForm').reset();
  document.getElementById('codigoCounterHint').textContent = 'Letras y números — 7 caracteres (0 / 7)';
  document.getElementById('duplicateAlertBanner').classList.add('hidden');
}

// =========================================================================
// 5. PAGO DE CONSTANCIA POR EL ALUMNO (CANDADO DE PAGO ÚNICO + SECUENCIA + ARCHIVO)
// =========================================================================
function buscarAlumnoParaVoucher() {
  const q = (document.getElementById('studentSearchVoucherInput').value || '').trim().toUpperCase();
  const container = document.getElementById('studentVoucherSearchResults');

  if (q.length < 2) {
    container.innerHTML = '';
    return;
  }

  const matches = records.filter(r =>
    String(r.codigo).toUpperCase().includes(q) ||
    String(r.apellidosNombres).toUpperCase().includes(q)
  ).slice(0, 8);

  if (matches.length === 0) {
    container.innerHTML = `<p class="text-xs text-slate-500 py-2">No se encontraron estudiantes inscritos con "${q}".</p>`;
    return;
  }

  container.innerHTML = matches.map(rec => `
    <div class="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-200 hover:border-unprg-blue transition">
      <div>
        <span class="text-[11px] font-bold text-unprg-blue">${rec.grupoId || 'CTIS001'}</span>
        <p class="text-xs sm:text-sm font-bold text-slate-800">${rec.codigo} — ${rec.apellidosNombres}</p>
        <p class="text-[11px] text-slate-500">Ingreso: ${rec.planEstudios} • Condición: ${rec.estadoAcademico || 'En curso'} • Pago: ${formatEstadoPagoLabel(rec)}</p>
      </div>
      <button
        type="button"
        onclick="seleccionarAlumnoParaVoucher('${rec.id}')"
        class="px-3.5 py-2 rounded-lg bg-unprg-navy hover:bg-unprg-blue text-white text-xs font-bold"
      >
        Seleccionar
      </button>
    </div>
  `).join('');
}

function seleccionarAlumnoParaVoucher(id) {
  const rec = records.find(r => r.id === id);
  if (!rec) return;
  selectedStudentForVoucher = rec;

  document.getElementById('selStudentGroup').textContent = `GRUPO ${rec.grupoId || 'CTIS001'}`;
  document.getElementById('selStudentName').textContent = rec.apellidosNombres;
  document.getElementById('selStudentCode').textContent = rec.codigo;
  document.getElementById('selStudentPlan').textContent = rec.planEstudios;
  document.getElementById('selStudentEmail').textContent = rec.correo || 'Sin correo';

  const badgeEl = document.getElementById('selStudentPaymentBadge');
  const disapprovedBlock = document.getElementById('studentDisapprovedPaymentBlock');
  const activeFormBox = document.getElementById('studentVoucherActiveFormBox');

  if (rec.estadoAcademico === 'DESAPROBADO') {
    badgeEl.innerHTML = `<span class="px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800">❌ Desaprobado (No aplica pago)</span>`;
    disapprovedBlock.className = 'p-4 rounded-xl bg-red-50 border border-red-200 text-center';
    disapprovedBlock.innerHTML = `
      <p class="text-sm font-bold text-red-800">⚠️ Registro bloqueado para pago de constancia</p>
      <p class="text-xs text-red-700 mt-1">
        Según el acta de evaluación, el estudiante figura en condición de <strong>DESAPROBADO</strong>, por lo que no corresponde realizar el pago de constancia en este grupo.
      </p>
    `;
    disapprovedBlock.classList.remove('hidden');
    activeFormBox.classList.add('hidden');
    document.getElementById('studentVoucherUploadPanel').classList.remove('hidden');
    return;
  }

  // CANDADO: SI EL ESTUDIANTE YA TIENE UN COMPROBANTE VÁLIDO REGISTRADO
  const yaTienePagoRegistrado = tieneComprobanteValido(rec) &&
    (rec.estadoPago === 'PENDIENTE_VB' || rec.estadoPago === 'PAGADO_CONFIRMADO');

  if (yaTienePagoRegistrado) {
    badgeEl.innerHTML = rec.estadoPago === 'PAGADO_CONFIRMADO'
      ? `<span class="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">✅ Pago Verificado (YA REGISTRADO)</span>`
      : `<span class="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">⏳ Voucher YA REGISTRADO</span>`;

    disapprovedBlock.className = 'p-4 rounded-xl bg-amber-50 border border-amber-300 text-center';
    disapprovedBlock.innerHTML = `
      <p class="text-sm font-extrabold text-amber-900">🔒 COMPROBANTE DE PAGO YA REGISTRADO</p>
      <p class="text-xs text-amber-800 mt-1">
        Este estudiante ya tiene un comprobante único registrado con el N° de Secuencia
        <strong class="font-mono bg-white px-2 py-0.5 rounded border border-amber-200">${rec.numeroVoucher}</strong>.
        Si requiere corregir algún dato del comprobante, solicítelo al área administrativa.
      </p>
    `;
    disapprovedBlock.classList.remove('hidden');
    activeFormBox.classList.add('hidden');
    document.getElementById('studentVoucherUploadPanel').classList.remove('hidden');
    showToast('YA REGISTRADO: Este estudiante ya cuenta con un voucher registrado.', 'warning');
    return;
  }

  disapprovedBlock.className = 'hidden p-4 rounded-xl bg-red-50 border border-red-200 text-center';
  disapprovedBlock.classList.add('hidden');
  activeFormBox.classList.remove('hidden');

  badgeEl.innerHTML = `<span class="px-3 py-1 rounded-full text-xs font-bold bg-slate-200 text-slate-700">Sin pago registrado</span>`;
  document.getElementById('numeroVoucher').value = '';
  document.getElementById('voucherCounterHint').textContent = 'Debe ingresar exactamente 7 dígitos numéricos (0 / 7)';
  document.getElementById('voucherCounterHint').className = 'text-[11px] text-slate-500 mt-1';
  clearVoucher();
  updateVoucherCustomNameDisplay();
  document.getElementById('studentVoucherUploadPanel').classList.remove('hidden');
}

function cerrarPanelVoucherAlumno() {
  selectedStudentForVoucher = null;
  clearVoucher();
  document.getElementById('numeroVoucher').value = '';
  document.getElementById('studentVoucherUploadPanel').classList.add('hidden');
  document.getElementById('studentVoucherSearchResults').innerHTML = '';
  document.getElementById('studentSearchVoucherInput').value = '';
  document.getElementById('studentSearchVoucherInput').focus();
}

function buildVoucherCustomNameForRecord(rec, numVoucherRaw) {
  const rawName = (rec?.apellidosNombres || 'ESTUDIANTE')
    .trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z\s]/g, '');
  const parts = rawName.split(/\s+/).filter(Boolean);
  const primerApellido = parts[0] || 'APELLIDO';
  const primerNombre = parts.length >= 3 ? parts[2] : (parts[1] || 'NOMBRE');
  const rawVoucher = String(numVoucherRaw || '').trim();
  const numVoucher = rawVoucher.length === 7 ? rawVoucher : '0000000';
  return `${primerNombre}_${primerApellido}_${numVoucher}.jpg`;
}

function buildVoucherCustomName() {
  return buildVoucherCustomNameForRecord(
    selectedStudentForVoucher,
    document.getElementById('numeroVoucher').value
  );
}

function updateVoucherCustomNameDisplay() {
  const customName = buildVoucherCustomName();
  const fileLabel = document.getElementById('voucherFileName');
  const tag = document.getElementById('voucherGeneratedTag');
  if (fileLabel) fileLabel.textContent = `Se guardará como: ${customName}`;
  if (tag) tag.textContent = customName;
}

async function calcularHashArchivoSHA256(file) {
  try {
    const buffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  } catch (e) {
    return `${file.name}_${file.size}_${file.lastModified}`;
  }
}

async function handleVoucherUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    showToast('Seleccione una imagen válida (JPG, PNG o WEBP).', 'error');
    return;
  }

  const ocrBox = document.getElementById('voucherOcrStatusBox');
  const btnSave = document.getElementById('btnSaveStudentVoucher');

  ocrBox.classList.remove('hidden');
  ocrBox.className = 'p-3 rounded-xl border border-blue-200 bg-blue-50 text-unprg-navy text-xs font-semibold flex items-center gap-2';
  ocrBox.innerHTML = `<span class="w-2.5 h-2.5 rounded-full bg-unprg-blue animate-ping"></span> Verificando autenticidad y unicidad del comprobante...`;
  btnSave.disabled = true;

  const fileHash = await calcularHashArchivoSHA256(file);
  const archivoDuplicado = records.find(r =>
    r.voucherHash && r.voucherHash === fileHash
  );

  if (archivoDuplicado) {
    clearVoucher();
    ocrBox.classList.remove('hidden');
    ocrBox.className = 'p-3 rounded-xl border border-red-300 bg-red-50 text-red-800 text-xs font-extrabold';
    ocrBox.textContent = `❌ ARCHIVO YA REGISTRADO: Esta imagen de voucher ya fue utilizada anteriormente (Secuencia ${archivoDuplicado.numeroVoucher || 'registrada'}). No se permiten archivos duplicados.`;
    showToast('ARCHIVO YA REGISTRADO: Esta imagen ya fue subida anteriormente.', 'error');
    btnSave.disabled = true;
    return;
  }

  const reader = new FileReader();
  reader.onload = async function (e) {
    const dataUrl = e.target.result;

    try {
      const esVoucherValido = await verificarImagenEsVoucherOCR(dataUrl);
      if (!esVoucherValido) {
        clearVoucher();
        ocrBox.classList.remove('hidden');
        ocrBox.className = 'p-3 rounded-xl border border-red-300 bg-red-50 text-red-800 text-xs font-bold';
        ocrBox.textContent = '❌ IMAGEN RECHAZADA: La fotografía subida no corresponde a un voucher de pago (Banco de la Nación / UNPRG / Tasas Educativas). Suba una foto nítida de su comprobante.';
        showToast('La imagen subida no parece ser un voucher bancario válido.', 'error');
        btnSave.disabled = true;
        return;
      }

      currentVoucherBase64 = dataUrl.split(',')[1];
      currentVoucherMime = file.type || 'image/jpeg';
      currentVoucherHash = fileHash;
      isVoucherOcrVerified = true;

      ocrBox.className = 'p-3 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-bold';
      ocrBox.textContent = '✅ Comprobante de pago único detectado correctamente.';

      updateVoucherCustomNameDisplay();
      document.getElementById('voucherPreviewImg').src = dataUrl;
      document.getElementById('voucherPreviewContainer').classList.remove('hidden');
      btnSave.disabled = false;
    } catch (err) {
      currentVoucherBase64 = dataUrl.split(',')[1];
      currentVoucherMime = file.type || 'image/jpeg';
      currentVoucherHash = fileHash;
      isVoucherOcrVerified = true;
      ocrBox.className = 'p-3 rounded-xl border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold';
      ocrBox.textContent = '⚠️ Comprobante adjuntado. Será validado manualmente por Contabilidad.';
      updateVoucherCustomNameDisplay();
      document.getElementById('voucherPreviewImg').src = dataUrl;
      document.getElementById('voucherPreviewContainer').classList.remove('hidden');
      btnSave.disabled = false;
    }
  };
  reader.readAsDataURL(file);
}

async function verificarImagenEsVoucherOCR(dataUrl) {
  if (typeof Tesseract === 'undefined') return true;
  const result = await Tesseract.recognize(dataUrl, 'spa', { logger: () => {} });
  const text = (result?.data?.text || '')
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const keywordsVoucher = [
    'BANCO', 'NACION', 'RECAUDACION', 'TASAS', 'EDUCATIVAS', 'UNPRG',
    'PEDRO RUIZ GALLO', 'SECUENCIA', 'OPERACION', 'IMPORTE', 'AGENCIA',
    'CONSTANCIA', '465', 'COMPROBANTE', 'PAGO', 'SOLES', 'S/.'
  ];

  const coincidencias = keywordsVoucher.filter(kw => text.includes(kw));
  const tieneNumeros = /\d{4,}/.test(text);
  return coincidencias.length >= 2 && tieneNumeros;
}

function clearVoucher() {
  currentVoucherBase64 = '';
  currentVoucherMime = '';
  currentVoucherHash = '';
  isVoucherOcrVerified = false;
  const input = document.getElementById('voucherInput');
  if (input) input.value = '';
  const ocrBox = document.getElementById('voucherOcrStatusBox');
  if (ocrBox) ocrBox.classList.add('hidden');
  document.getElementById('voucherPreviewContainer').classList.add('hidden');
}

async function submitStudentPaymentVoucher() {
  if (!selectedStudentForVoucher) {
    showToast('Primero busque y seleccione su registro.', 'error');
    return;
  }

  await sincronizarDesdeNube(false);
  const idx = records.findIndex(r => r.id === selectedStudentForVoucher.id || r.codigo === selectedStudentForVoucher.codigo);
  if (idx === -1) {
    showToast('No se encontró el registro del estudiante.', 'error');
    return;
  }

  const currentStudent = records[idx];

  if (tieneComprobanteValido(currentStudent) && (currentStudent.estadoPago === 'PENDIENTE_VB' || currentStudent.estadoPago === 'PAGADO_CONFIRMADO')) {
    showToast(`YA REGISTRADO: Este estudiante ya tiene registrado el voucher N° ${currentStudent.numeroVoucher}.`, 'error');
    seleccionarAlumnoParaVoucher(currentStudent.id);
    return;
  }

  if (currentStudent.estadoAcademico === 'DESAPROBADO') {
    showToast('No corresponde realizar pago: el estudiante figura como DESAPROBADO.', 'error');
    return;
  }

  const numVoucher = document.getElementById('numeroVoucher').value.trim();
  if (numVoucher.length !== 7) {
    showToast('Ingrese los 7 dígitos numéricos del N° de Secuencia de su voucher.', 'error');
    document.getElementById('numeroVoucher').focus();
    return;
  }

  const dupSecuencia = records.find(r => String(r.numeroVoucher || '').trim() === numVoucher);
  if (dupSecuencia) {
    showToast(`YA REGISTRADO: El número de secuencia ${numVoucher} ya fue registrado anteriormente.`, 'error');
    return;
  }

  if (!currentVoucherBase64) {
    showToast('Adjunte una fotografía válida de su voucher de pago.', 'error');
    return;
  }

  if (currentVoucherHash) {
    const dupArchivo = records.find(r => r.voucherHash && r.voucherHash === currentVoucherHash);
    if (dupArchivo) {
      showToast('YA REGISTRADO: Este mismo archivo de comprobante ya fue registrado anteriormente.', 'error');
      return;
    }
  }

  const btn = document.getElementById('btnSaveStudentVoucher');
  btn.disabled = true;
  btn.textContent = 'Registrando Comprobante...';

  const customName = buildVoucherCustomName();
  const fechaHoraLima = new Date().toLocaleString('es-PE', { timeZone: 'America/Lima' });

  const updated = {
    ...records[idx],
    accion: 'registrar_pago',
    numeroVoucher: numVoucher,
    voucherBase64: currentVoucherBase64,
    voucherMime: currentVoucherMime,
    voucherNombre: customName,
    voucherHash: currentVoucherHash,
    estadoPago: 'PENDIENTE_VB',
    auditoria: `Voucher subido por alumno ${String(records[idx].codigo).trim().toUpperCase()} (${fechaHoraLima})`
  };

  const res = await enviarRegistroASheetsYDrive(updated, updated.correlativoGlobal);
  if (!res.ok) {
    btn.disabled = false;
    btn.textContent = 'Registrar Comprobante de Pago';
    showToast(res.mensaje, 'error');
    return;
  }

  if (res.voucherUrl) updated.voucherUrl = res.voucherUrl;
  if (currentVoucherBase64) {
    updated.voucherData = `data:${currentVoucherMime};base64,${currentVoucherBase64}`;
  }
  delete updated.voucherBase64;
  delete updated.voucherMime;

  records[idx] = updated;
  saveRecords();

  btn.disabled = false;
  btn.textContent = 'Registrar Comprobante de Pago';

  cerrarPanelVoucherAlumno();
  showToast('¡COMPROBANTE REGISTRADO CON ÉXITO! Queda en espera de verificación por Contabilidad.', 'success');
}

// =========================================================================
// 6. MODO ADMINISTRATIVO (SOLO PERMITE PAGADO SI HAY REGISTRO REAL DEL VOUCHER)
// =========================================================================
function verificarCredencialesAdmin(user, pass) {
  const uCodes = [65, 68, 77, 73, 78]; // ADMIN
  const pCodes = [69, 80, 73, 83, 83, 73, 83, 84, 69, 77, 65, 83, 50, 48, 50, 54, 64, 36]; // EPISSISTEMAS2026@$

  const uNorm = user.toUpperCase();
  if (uNorm.length !== uCodes.length || pass.length !== pCodes.length) return false;

  const uOk = uCodes.every((code, idx) => uNorm.charCodeAt(idx) === code);
  const pOk = pCodes.every((code, idx) => pass.charCodeAt(idx) === code);
  return uOk && pOk;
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

  if (verificarCredencialesAdmin(userRaw, passRaw)) {
    currentAdminUser = userRaw.toUpperCase();
    document.getElementById('adminUserInput').value = '';
    document.getElementById('adminPasswordInput').value = '';
    closeAdminAuthModal();
    switchRole('admin');
    showToast(`Acceso Administrativo concedido (${currentAdminUser}).`, 'success');
  } else {
    document.getElementById('adminAuthError').classList.remove('hidden');
  }
}

function cerrarSesionAdmin() {
  currentAdminUser = '';
  switchRole('alumno');
  showToast('Sesión administrativa cerrada.', 'info');
}

function switchRole(role) {
  currentRole = role;
  applyRoleUI();
  renderTable();
}

function applyRoleUI() {
  const btnAlumno = document.getElementById('btnRoleAlumno');
  const btnAdmin = document.getElementById('btnRoleAdmin');
  const btnLogout = document.getElementById('btnLogoutAdmin');
  const roleBadge = document.getElementById('roleBadge');
  const auditorBadge = document.getElementById('auditorActiveBadge');
  const auditorName = document.getElementById('auditorActiveName');
  const adminTopActions = document.getElementById('adminTopActions');
  const studentWrapper = document.getElementById('studentPortalWrapper');
  const adminWrapper = document.getElementById('adminPortalWrapper');

  if (currentRole === 'admin') {
    btnAdmin.className = 'flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-unprg-gold text-unprg-navy shadow';
    btnAlumno.className = 'flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-white hover:bg-white/15';
    btnLogout.classList.remove('hidden');
    roleBadge.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300';
    roleBadge.innerHTML = '<span class="w-2 h-2 rounded-full bg-amber-600 animate-pulse"></span> SESIÓN ACTIVA: ADMINISTRATIVO EPIS';
    auditorBadge.classList.remove('hidden');
    auditorName.textContent = currentAdminUser || 'ADMIN';
    adminTopActions.classList.remove('hidden');
    studentWrapper.classList.add('hidden');
    adminWrapper.classList.remove('hidden');
  } else {
    btnAlumno.className = 'flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-white text-unprg-navy shadow';
    btnAdmin.className = 'flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-white hover:bg-white/15';
    btnLogout.classList.add('hidden');
    roleBadge.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-unprg-navy border border-blue-200';
    roleBadge.innerHTML = '<span class="w-2 h-2 rounded-full bg-unprg-blue animate-pulse"></span> SESIÓN ACTIVA: ESTUDIANTE EPIS';
    auditorBadge.classList.add('hidden');
    adminTopActions.classList.add('hidden');
    studentWrapper.classList.remove('hidden');
    adminWrapper.classList.add('hidden');
  }
}

function generarNumeroConstanciaCorrelativo(correlativo) {
  const numStr = String(correlativo).padStart(3, '0');
  return `${numStr}-2027-EPIS-FICSA`;
}

async function handleAdminVoucherUpload(event) {
  const file = event.target.files[0];
  const statusEl = document.getElementById('adminVoucherFileStatus');
  const editId = document.getElementById('editRecordId').value;
  const rec = records.find(r => r.id === editId);

  if (!file) {
    adminVoucherBase64 = '';
    adminVoucherMime = '';
    adminVoucherHash = '';
    if (statusEl) statusEl.textContent = '';
    if (rec) refreshContabilidadButtonUI(rec);
    return;
  }

  if (!file.type.startsWith('image/')) {
    showToast('Seleccione una imagen válida (JPG, PNG o WEBP).', 'error');
    event.target.value = '';
    return;
  }

  const fileHash = await calcularHashArchivoSHA256(file);

  const dupEnOtro = records.find(r => r.id !== editId && r.voucherHash && r.voucherHash === fileHash);
  if (dupEnOtro) {
    event.target.value = '';
    adminVoucherBase64 = '';
    adminVoucherMime = '';
    adminVoucherHash = '';
    if (statusEl) {
      statusEl.textContent = `❌ Este archivo ya pertenece al alumno ${dupEnOtro.codigo}.`;
      statusEl.className = 'text-[11px] text-red-700 font-bold mt-1';
    }
    showToast(`Este archivo ya está registrado en otro alumno (${dupEnOtro.codigo}).`, 'error');
    if (rec) refreshContabilidadButtonUI(rec);
    return;
  }

  const reader = new FileReader();
  reader.onload = function (e) {
    const dataUrl = e.target.result;
    adminVoucherBase64 = dataUrl.split(',')[1];
    adminVoucherMime = file.type || 'image/jpeg';
    adminVoucherHash = fileHash;
    if (statusEl) {
      statusEl.textContent = `✅ Nueva foto lista para guardar (${file.name})`;
      statusEl.className = 'text-[11px] text-emerald-700 font-bold mt-1';
    }
    if (rec) refreshContabilidadButtonUI(rec);
  };
  reader.readAsDataURL(file);
}

function editRecord(id) {
  const rec = records.find(r => r.id === id);
  if (!rec) return;

  adminVoucherBase64 = '';
  adminVoucherMime = '';
  adminVoucherHash = '';
  const adminFileInput = document.getElementById('adminVoucherFileInput');
  if (adminFileInput) adminFileInput.value = '';
  const adminFileStatus = document.getElementById('adminVoucherFileStatus');
  if (adminFileStatus) adminFileStatus.textContent = '';

  const correlativo = rec.correlativoGlobal || (records.findIndex(r => r.id === id) + 1);
  document.getElementById('editRecordId').value = rec.id;
  document.getElementById('editOriginalCodigo').value = rec.codigo;
  document.getElementById('editStudentGroupTag').textContent = `GRUPO ${rec.grupoId || 'CTIS001'} • CORRELATIVO #${String(correlativo).padStart(3, '0')}`;
  document.getElementById('editStudentHeader').textContent = `${rec.apellidosNombres} (${rec.codigo})`;

  document.getElementById('editCodigoAlumno').value = rec.codigo;
  document.getElementById('editNombresAlumno').value = rec.apellidosNombres;
  document.getElementById('editPlanAlumno').value = rec.planEstudios || '2024-I';
  document.getElementById('editCorreoAlumno').value = rec.correo || '';
  document.getElementById('roAuditoria').textContent = rec.auditoria || 'Sin registros previos';

  const adminVoucherNumInput = document.getElementById('adminNumeroVoucher');
  if (adminVoucherNumInput) adminVoucherNumInput.value = rec.numeroVoucher || '';

  const linksEl = document.getElementById('roVoucherLinks');
  if (rec.voucherUrl) {
    linksEl.innerHTML = `<a href="${rec.voucherUrl}" target="_blank" class="text-unprg-blue font-bold underline">Ver comprobante en Google Drive ↗</a>`;
  } else if (rec.voucherData) {
    linksEl.innerHTML = `<button type="button" onclick="openVoucherModal('${rec.voucherData}', '${rec.codigo}')" class="text-unprg-blue font-bold underline">Ver foto adjunta</button>`;
  } else {
    linksEl.innerHTML = `<span class="text-slate-400">Sin fotografía adjunta</span>`;
  }

  document.getElementById('expediente').value = rec.expediente || '';
  document.getElementById('docEnviaProyecto').value = rec.docEnviaProyecto || '';
  document.getElementById('docAsignaProfesor').value = rec.docAsignaProfesor || '';
  document.getElementById('fechaInformeFinal').value = rec.fechaInformeFinal || '';
  document.getElementById('docenteInvestigacion').value = rec.docenteInvestigacion || 'ING. NAUCA';
  document.getElementById('resolucionAprobacion').value = rec.resolucionAprobacion || RESOLUCION_OFICIAL_EPIS;
  document.getElementById('horasDuracion').value = rec.horasDuracion || HORAS_DEFAULT_EPIS;
  document.getElementById('modalidadEnsenanza').value = rec.modalidadEnsenanza || '';
  document.getElementById('calificativo').value = rec.calificativo || '';
  autoActualizarCondicionNota();
  document.getElementById('documentoEntregado').value = generarNumeroConstanciaCorrelativo(correlativo);
  document.getElementById('observacion').value = rec.observacion || '';

  refreshContabilidadButtonUI(rec);

  document.getElementById('adminEditorCard').classList.remove('hidden');
  document.getElementById('adminEditorCard').scrollIntoView({ behavior: 'smooth' });
}

function closeAdminEditor() {
  document.getElementById('adminEditorCard').classList.add('hidden');
}

function refreshContabilidadButtonUI(rec) {
  const statusEl = document.getElementById('roEstadoPagoText');
  const btn = document.getElementById('btnAprobarContabilidad');
  const condActual = document.getElementById('estadoAcademico')?.value || rec.estadoAcademico;
  const numVoucherActual = (document.getElementById('adminNumeroVoucher')?.value || '').trim();
  const hayComprobante = tieneComprobanteValido(rec, numVoucherActual, Boolean(adminVoucherBase64));

  if (condActual === 'DESAPROBADO') {
    statusEl.textContent = '❌ No aplica pago (Desaprobado)';
    statusEl.className = 'text-xs font-extrabold text-red-600';
    btn.disabled = true;
    btn.className = 'px-3 py-1.5 rounded-lg bg-slate-200 text-slate-400 text-xs font-bold cursor-not-allowed';
    btn.textContent = 'Pago Bloqueado';
    return;
  }

  // CANDADO ESTRICTO: SIN N° DE SECUENCIA (7 DÍGITOS) + FOTO DE VOUCHER NO PUEDE DECIR PAGADO
  if (!hayComprobante) {
    statusEl.textContent = '🚫 Sin pago (Falta N° Secuencia y Foto del Voucher)';
    statusEl.className = 'text-xs font-extrabold text-red-700';
    btn.disabled = true;
    btn.className = 'px-3 py-1.5 rounded-lg bg-slate-200 text-slate-500 text-xs font-bold cursor-not-allowed';
    btn.textContent = 'Requiere Voucher para V°B°';
    return;
  }

  btn.disabled = false;
  if (rec.estadoPago === 'PAGADO_CONFIRMADO') {
    statusEl.textContent = '✅ PAGO CONFIRMADO (V°B°)';
    statusEl.className = 'text-xs font-extrabold text-emerald-700';
    btn.textContent = 'Revertir V°B°';
    btn.className = 'px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold transition';
  } else {
    statusEl.textContent = '⏳ EN ESPERA V°B° CONTABILIDAD';
    statusEl.className = 'text-xs font-extrabold text-amber-700';
    btn.textContent = 'Dar V°B° Pago Confirmado';
    btn.className = 'px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm transition';
  }
}

async function toggleVistoBuenoContabilidad() {
  const id = document.getElementById('editRecordId').value;
  const idx = records.findIndex(r => r.id === id);
  if (idx === -1) return;

  const rec = records[idx];
  if (rec.estadoAcademico === 'DESAPROBADO') {
    showToast('No corresponde pago para un estudiante desaprobado.', 'error');
    return;
  }

  const numVoucherActual = (document.getElementById('adminNumeroVoucher')?.value || '').trim();
  if (!tieneComprobanteValido(rec, numVoucherActual, Boolean(adminVoucherBase64))) {
    showToast('BLOQUEADO: No se puede confirmar el pago sin el registro del N° de Secuencia (7 dígitos) y la fotografía del voucher.', 'error');
    refreshContabilidadButtonUI(rec);
    return;
  }

  const nuevoEstado = rec.estadoPago === 'PAGADO_CONFIRMADO' ? 'PENDIENTE_VB' : 'PAGADO_CONFIRMADO';
  const fechaHoraLima = new Date().toLocaleString('es-PE', { timeZone: 'America/Lima' });
  const huella = `${currentAdminUser || 'ADMIN'}: V°B° Pago (${fechaHoraLima})`;

  const customVoucherName = buildVoucherCustomNameForRecord(rec, numVoucherActual);

  const updated = {
    ...rec,
    accion: 'editar',
    numeroVoucher: numVoucherActual,
    voucherNombre: customVoucherName,
    voucherHash: adminVoucherHash || rec.voucherHash || '',
    estadoPago: nuevoEstado,
    auditoria: huella
  };

  if (adminVoucherBase64) {
    updated.voucherBase64 = adminVoucherBase64;
    updated.voucherMime = adminVoucherMime;
  }

  const res = await enviarRegistroASheetsYDrive(updated, updated.correlativoGlobal);
  if (!res.ok) {
    showToast(res.mensaje, 'error');
    return;
  }

  if (res.voucherUrl) updated.voucherUrl = res.voucherUrl;
  if (adminVoucherBase64) {
    updated.voucherData = `data:${adminVoucherMime};base64,${adminVoucherBase64}`;
  }
  delete updated.voucherBase64;
  delete updated.voucherMime;

  adminVoucherBase64 = '';
  adminVoucherMime = '';
  adminVoucherHash = '';
  const adminFileInput = document.getElementById('adminVoucherFileInput');
  if (adminFileInput) adminFileInput.value = '';
  const adminFileStatus = document.getElementById('adminVoucherFileStatus');
  if (adminFileStatus) adminFileStatus.textContent = '';

  records[idx] = updated;
  document.getElementById('roAuditoria').textContent = huella;

  const linksEl = document.getElementById('roVoucherLinks');
  if (updated.voucherUrl) {
    linksEl.innerHTML = `<a href="${updated.voucherUrl}" target="_blank" class="text-unprg-blue font-bold underline">Ver comprobante en Google Drive ↗</a>`;
  } else if (updated.voucherData) {
    linksEl.innerHTML = `<button type="button" onclick="openVoucherModal('${updated.voucherData}', '${updated.codigo}')" class="text-unprg-blue font-bold underline">Ver foto adjunta</button>`;
  }

  refreshContabilidadButtonUI(records[idx]);
  saveRecords();
  renderTable();

  showToast(
    nuevoEstado === 'PAGADO_CONFIRMADO'
      ? `V°B° de Pago confirmado por ${currentAdminUser}. Constancia habilitada si está aprobado.`
      : 'Se revirtió el V°B° de Pago.',
    'success'
  );
}

function autoActualizarCondicionNota() {
  const input = document.getElementById('calificativo');
  const selectCond = document.getElementById('estadoAcademico');
  const raw = input.value.trim();

  if (raw === '') {
    selectCond.value = '';
    return;
  }

  let val = parseInt(raw, 10);
  if (isNaN(val)) {
    input.value = '';
    selectCond.value = '';
    return;
  }

  if (val < 0) val = 0;
  if (val > 20) val = 20;
  input.value = val;

  selectCond.value = val >= 11 ? 'APROBADO' : 'DESAPROBADO';

  const id = document.getElementById('editRecordId').value;
  const rec = records.find(r => r.id === id);
  if (rec) refreshContabilidadButtonUI(rec);
}

async function aplicarDatosGrupalesATodos() {
  const id = document.getElementById('editRecordId').value;
  const current = records.find(r => r.id === id);
  if (!current) return;

  const grupo = current.grupoId || 'CTIS001';
  const exp = document.getElementById('expediente').value.trim().toUpperCase();
  const docEnv = document.getElementById('docEnviaProyecto').value.trim().toUpperCase();
  const docAsig = document.getElementById('docAsignaProfesor').value.trim().toUpperCase();
  const fechaInf = document.getElementById('fechaInformeFinal').value;

  if (!confirm(`¿Aplicar Expediente, Documentos y Fecha de Presentación a TODOS los integrantes del grupo ${grupo}?`)) return;

  const fechaHoraLima = new Date().toLocaleString('es-PE', { timeZone: 'America/Lima' });
  const huella = `${currentAdminUser || 'ADMIN'}: Actualizó grupo ${grupo} (${fechaHoraLima})`;

  for (let i = 0; i < records.length; i++) {
    if ((records[i].grupoId || 'CTIS001') === grupo) {
      records[i] = {
        ...records[i],
        accion: 'editar',
        expediente: exp,
        docEnviaProyecto: docEnv,
        docAsignaProfesor: docAsig,
        fechaInformeFinal: fechaInf,
        auditoria: huella
      };
      await enviarRegistroASheetsYDrive(records[i], records[i].correlativoGlobal);
    }
  }
  saveRecords();
  renderTable();
  showToast(`Datos grupales aplicados a todo el grupo ${grupo}.`, 'success');
}

async function saveAdminStudentChanges(e) {
  e.preventDefault();
  const id = document.getElementById('editRecordId').value;
  const originalCodigo = document.getElementById('editOriginalCodigo').value;
  const idx = records.findIndex(r => r.id === id);
  if (idx === -1) return;

  const nuevoCodigo = document.getElementById('editCodigoAlumno').value.trim().toUpperCase();
  const nuevosNombres = document.getElementById('editNombresAlumno').value.trim().toUpperCase();
  const nuevoPlan = document.getElementById('editPlanAlumno').value;
  const nuevoCorreo = document.getElementById('editCorreoAlumno').value.trim().toLowerCase();
  const nuevoVoucherNum = (document.getElementById('adminNumeroVoucher')?.value || '').trim();

  if (nuevoCodigo.length !== 7) {
    showToast('El Código Universitario debe tener 7 caracteres.', 'error');
    return;
  }

  if (nuevoVoucherNum !== '' && nuevoVoucherNum.length !== 7) {
    showToast('Si ingresa un N° de Secuencia de voucher, debe tener exactamente 7 dígitos.', 'error');
    return;
  }

  if (nuevoVoucherNum !== '') {
    const dupVoucherOtro = records.find(r => r.id !== id && String(r.numeroVoucher || '').trim() === nuevoVoucherNum);
    if (dupVoucherOtro) {
      showToast(`El N° de secuencia ${nuevoVoucherNum} ya está registrado en el alumno ${dupVoucherOtro.codigo}.`, 'error');
      return;
    }
  }

  const duplicado = records.find(r => r.id !== id && String(r.codigo).toUpperCase() === nuevoCodigo);
  if (duplicado) {
    showToast(`El código ${nuevoCodigo} ya pertenece a ${duplicado.apellidosNombres}.`, 'error');
    return;
  }

  const btn = document.getElementById('btnSaveAdminEdit');
  btn.disabled = true;
  btn.textContent = 'Guardando...';

  autoActualizarCondicionNota();
  const fechaHoraLima = new Date().toLocaleString('es-PE', { timeZone: 'America/Lima' });
  const correlativo = records[idx].correlativoGlobal || (idx + 1);
  const condicion = document.getElementById('estadoAcademico').value;
  const huella = `${currentAdminUser || 'ADMIN'}: Modificó expediente/pago (${fechaHoraLima})`;

  if (originalCodigo && originalCodigo !== nuevoCodigo) {
    await eliminarRegistroEnSheets(originalCodigo, `Código corregido a ${nuevoCodigo} por ${currentAdminUser}`);
  }

  const hayComprobanteCompleto = tieneComprobanteValido(records[idx], nuevoVoucherNum, Boolean(adminVoucherBase64));

  // REGLA ESTRICTA: Si no existe voucher completo (secuencia 7 dígitos + foto), NUNCA puede decir PAGADO
  let estadoPagoFinal = 'SIN_PAGO';
  if (condicion === 'DESAPROBADO') {
    estadoPagoFinal = 'NO_APLICA';
  } else if (!hayComprobanteCompleto) {
    estadoPagoFinal = 'SIN_PAGO';
  } else if (records[idx].estadoPago === 'PAGADO_CONFIRMADO') {
    estadoPagoFinal = 'PAGADO_CONFIRMADO';
  } else {
    estadoPagoFinal = 'PENDIENTE_VB';
  }

  const customVoucherName = buildVoucherCustomNameForRecord(
    { apellidosNombres: nuevosNombres },
    nuevoVoucherNum
  );

  const updated = {
    ...records[idx],
    accion: 'editar',
    codigo: nuevoCodigo,
    apellidosNombres: nuevosNombres,
    planEstudios: nuevoPlan,
    correo: nuevoCorreo,
    numeroVoucher: nuevoVoucherNum,
    voucherUrl: nuevoVoucherNum === '' ? '' : records[idx].voucherUrl,
    voucherData: nuevoVoucherNum === '' ? '' : records[idx].voucherData,
    voucherNombre: hayComprobanteCompleto ? customVoucherName : '',
    voucherHash: nuevoVoucherNum === '' ? '' : (adminVoucherHash || records[idx].voucherHash || ''),
    expediente: document.getElementById('expediente').value.trim().toUpperCase(),
    docEnviaProyecto: document.getElementById('docEnviaProyecto').value.trim().toUpperCase(),
    docAsignaProfesor: document.getElementById('docAsignaProfesor').value.trim().toUpperCase(),
    fechaInformeFinal: document.getElementById('fechaInformeFinal').value,
    docenteInvestigacion: document.getElementById('docenteInvestigacion').value.trim().toUpperCase() || 'ING. NAUCA',
    resolucionAprobacion: document.getElementById('resolucionAprobacion').value.trim().toUpperCase() || RESOLUCION_OFICIAL_EPIS,
    horasDuracion: document.getElementById('horasDuracion').value.trim().toUpperCase() || HORAS_DEFAULT_EPIS,
    modalidadEnsenanza: document.getElementById('modalidadEnsenanza').value,
    calificativo: document.getElementById('calificativo').value.trim(),
    estadoAcademico: condicion,
    estadoPago: estadoPagoFinal,
    documentoEntregado: generarNumeroConstanciaCorrelativo(correlativo),
    observacion: document.getElementById('observacion').value.trim().toUpperCase(),
    auditoria: huella
  };

  if (adminVoucherBase64 && nuevoVoucherNum.length === 7) {
    updated.voucherBase64 = adminVoucherBase64;
    updated.voucherMime = adminVoucherMime;
  }

  const res = await enviarRegistroASheetsYDrive(updated, correlativo);

  if (res.voucherUrl) updated.voucherUrl = res.voucherUrl;
  if (adminVoucherBase64 && nuevoVoucherNum.length === 7) {
    updated.voucherData = `data:${adminVoucherMime};base64,${adminVoucherBase64}`;
  }
  delete updated.voucherBase64;
  delete updated.voucherMime;

  records[idx] = updated;
  adminVoucherBase64 = '';
  adminVoucherMime = '';
  adminVoucherHash = '';
  const adminFileInput = document.getElementById('adminVoucherFileInput');
  if (adminFileInput) adminFileInput.value = '';
  const adminFileStatus = document.getElementById('adminVoucherFileStatus');
  if (adminFileStatus) adminFileStatus.textContent = '';

  document.getElementById('editOriginalCodigo').value = nuevoCodigo;
  document.getElementById('editStudentHeader').textContent = `${nuevosNombres} (${nuevoCodigo})`;
  document.getElementById('roAuditoria').textContent = huella;

  const linksEl = document.getElementById('roVoucherLinks');
  if (updated.voucherUrl) {
    linksEl.innerHTML = `<a href="${updated.voucherUrl}" target="_blank" class="text-unprg-blue font-bold underline">Ver comprobante en Google Drive ↗</a>`;
  } else if (updated.voucherData) {
    linksEl.innerHTML = `<button type="button" onclick="openVoucherModal('${updated.voucherData}', '${updated.codigo}')" class="text-unprg-blue font-bold underline">Ver foto adjunta</button>`;
  } else {
    linksEl.innerHTML = `<span class="text-slate-400">Sin fotografía adjunta</span>`;
  }

  refreshContabilidadButtonUI(updated);
  saveRecords();
  renderTable();

  btn.disabled = false;
  btn.textContent = 'Guardar Cambios del Estudiante';
  showToast(`Datos guardados por ${currentAdminUser}.`, 'success');
}

function reordenarCorrelativosLocales() {
  records = records.map((rec, idx) => {
    const nuevoNumero = idx + 1;
    const nuevaConstancia = generarNumeroConstanciaCorrelativo(nuevoNumero);
    return {
      ...rec,
      correlativoGlobal: nuevoNumero,
      documentoEntregado: nuevaConstancia
    };
  });
}

async function deleteRecord(id) {
  if (currentRole !== 'admin') return;
  const rec = records.find(r => r.id === id);
  if (!rec) return;

  const puestoActual = rec.correlativoGlobal || (records.findIndex(r => r.id === id) + 1);
  const confirmado = confirm(
    `¿Confirma ELIMINAR permanentemente el registro #${puestoActual}:\n${rec.codigo} - ${rec.apellidosNombres}?\n\nSe borrarán todos sus datos y su comprobante de pago, y los siguientes registros ocuparán su correlativo.`
  );
  if (!confirmado) return;

  const fechaHoraLima = new Date().toLocaleString('es-PE', { timeZone: 'America/Lima' });
  const huella = `Eliminado por ${currentAdminUser || 'ADMIN'} (${fechaHoraLima})`;

  // Limpiar cualquier referencia local de voucher/pago antes de eliminar
  records = records.filter(r => r.id !== id);
  reordenarCorrelativosLocales();
  saveRecords();
  closeAdminEditor();
  renderTable();

  await eliminarRegistroEnSheets(rec.codigo, huella);
  showToast(`Registro #${puestoActual} y sus datos de pago eliminados por completo.`, 'info');
}

// =========================================================================
// 7. CONSTANCIA: DOBLE CANDADO (APROBADO 11-20 + COMPROBANTE + V°B° PAGO) + PDF
// =========================================================================
function puedeGenerarConstancia(rec) {
  const notaNum = parseInt(String(rec.calificativo || '').replace(/\D/g, ''), 10);
  const aprobadoPorNota = !isNaN(notaNum) && notaNum >= 11 && notaNum <= 20;
  return (
    aprobadoPorNota &&
    rec.estadoAcademico === 'APROBADO' &&
    rec.estadoPago === 'PAGADO_CONFIRMADO' &&
    tieneComprobanteValido(rec)
  );
}

function openConstanciaModal(id) {
  const rec = records.find(r => r.id === id);
  if (!rec) return;

  if (!puedeGenerarConstancia(rec)) {
    showToast('BLOQUEADO: No se puede generar la constancia sin nota aprobatoria (11-20), comprobante válido y V°B° de Pago Confirmado.', 'error');
    return;
  }

  currentConstanciaRecord = rec;
  const correlativo = rec.correlativoGlobal || (records.findIndex(r => r.id === id) + 1);
  document.getElementById('constNumero').textContent = generarNumeroConstanciaCorrelativo(correlativo);
  document.getElementById('constNombres').textContent = rec.apellidosNombres;
  document.getElementById('constCodigo').textContent = rec.codigo;
  document.getElementById('constResolucion').textContent = rec.resolucionAprobacion || RESOLUCION_OFICIAL_EPIS;
  document.getElementById('constCalificativoTexto').textContent = formatearCalificativoConLetras(rec.calificativo);
  document.getElementById('constHorasTexto').textContent = (rec.horasDuracion || '64 HORAS').toLowerCase();
  document.getElementById('constFechaRedactada').textContent = obtenerFechaActualRedactada();

  document.getElementById('constanciaModal').classList.remove('hidden');
}

function closeConstanciaModal() {
  currentConstanciaRecord = null;
  document.getElementById('constanciaModal').classList.add('hidden');
}

function descargarConstanciaPDF() {
  if (!currentConstanciaRecord || !puedeGenerarConstancia(currentConstanciaRecord)) {
    showToast('No autorizado para descargar constancia sin comprobante y V°B° de Pago Confirmado.', 'error');
    return;
  }

  const element = document.getElementById('constanciaPrintableArea');
  const filename = `CONSTANCIA_${currentConstanciaRecord.codigo}_${currentConstanciaRecord.apellidosNombres.replace(/\s+/g, '_')}.pdf`;

  const opt = {
    margin: [10, 10, 10, 10],
    filename: filename,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
  };

  showToast('Generando archivo PDF de la Constancia...', 'info');
  html2pdf().set(opt).from(element).save().then(() => {
    showToast('Constancia descargada en PDF correctamente.', 'success');
  });
}

function formatearCalificativoConLetras(rawNota) {
  const num = parseInt(String(rawNota || '').replace(/\D/g, ''), 10);
  const letras = {
    0: 'cero', 1: 'uno', 2: 'dos', 3: 'tres', 4: 'cuatro', 5: 'cinco', 6: 'seis', 7: 'siete',
    8: 'ocho', 9: 'nueve', 10: 'diez', 11: 'once', 12: 'doce', 13: 'trece', 14: 'catorce',
    15: 'quince', 16: 'dieciséis', 17: 'diecisiete', 18: 'dieciocho', 19: 'diecinueve', 20: 'veinte'
  };
  if (!isNaN(num) && letras[num]) {
    return `${letras[num]} (${String(num).padStart(2, '0')})`;
  }
  return String(rawNota || '');
}

function obtenerFechaActualRedactada() {
  const hoy = new Date();
  const dia = hoy.getDate();
  const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const anios = { 2026: 'dos mil veintiséis', 2027: 'dos mil veintisiete', 2028: 'dos mil veintiocho' };
  return `a los ${dia} días del mes de ${meses[hoy.getMonth()]} del año ${anios[hoy.getFullYear()] || hoy.getFullYear()}`;
}

// =========================================================================
// 8. RENDERIZADO DE TABLA ADMIN
// =========================================================================
function formatEstadoPagoLabel(recOrEstado) {
  if (typeof recOrEstado === 'object' && recOrEstado !== null) {
    if (recOrEstado.estadoAcademico === 'DESAPROBADO') return 'No aplica (Desaprobado)';
    if (!tieneComprobanteValido(recOrEstado)) return 'Sin pago';
    if (recOrEstado.estadoPago === 'PAGADO_CONFIRMADO') return '✅ Pagado (V°B°)';
    return '⏳ En espera V°B°';
  }
  if (recOrEstado === 'PAGADO_CONFIRMADO') return '✅ Pagado (V°B°)';
  if (recOrEstado === 'PENDIENTE_VB') return '⏳ En espera V°B°';
  if (recOrEstado === 'NO_APLICA') return 'No aplica (Desaprobado)';
  return 'Sin pago';
}

function renderTable() {
  if (currentRole !== 'admin') return;

  const tbody = document.getElementById('recordsTableBody');
  const search = (document.getElementById('searchInput').value || '').trim().toUpperCase();
  const statusFilter = document.getElementById('statusFilter').value;
  const groupFilter = document.getElementById('adminGroupFilter').value;

  const filtered = records.filter(rec => {
    const matchText =
      String(rec.codigo).toUpperCase().includes(search) ||
      String(rec.apellidosNombres).toUpperCase().includes(search) ||
      (rec.expediente && String(rec.expediente).toUpperCase().includes(search));

    const matchGroup = groupFilter === 'ALL' || (rec.grupoId || 'CTIS001') === groupFilter;

    if (statusFilter === 'PENDING_VB' && !(tieneComprobanteValido(rec) && rec.estadoPago === 'PENDIENTE_VB')) return false;
    if (statusFilter === 'APROBADO_PAGADO' && !puedeGenerarConstancia(rec)) return false;
    if (statusFilter === 'DESAPROBADO' && rec.estadoAcademico !== 'DESAPROBADO') return false;

    return matchText && matchGroup;
  });

  document.getElementById('totalCounter').textContent = `${filtered.length} de ${records.length} registros`;

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="12" class="px-6 py-8 text-center text-slate-400">No se encontraron estudiantes con ese criterio.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map((rec, idx) => {
    const corr = rec.correlativoGlobal || (idx + 1);
    const conComprobante = tieneComprobanteValido(rec);

    const pagoBadge = rec.estadoAcademico === 'DESAPROBADO'
      ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 text-red-600">No aplica</span>`
      : !conComprobante
        ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500">Sin pago</span>`
        : rec.estadoPago === 'PAGADO_CONFIRMADO'
          ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">Pagado (V°B°)</span>`
          : `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">Espera V°B°</span>`;

    const condBadge = rec.estadoAcademico === 'APROBADO'
      ? `<span class="font-bold text-emerald-700">${rec.calificativo || '-'} • APROBADO</span>`
      : rec.estadoAcademico === 'DESAPROBADO'
        ? `<span class="font-bold text-red-600">${rec.calificativo || '-'} • DESAPROBADO</span>`
        : `<span class="text-slate-400">Pendiente</span>`;

    const constBtn = puedeGenerarConstancia(rec)
      ? `<button type="button" onclick="openConstanciaModal('${rec.id}')" class="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold">Vista Previa / PDF</button>`
      : '';

    const voucherLink = rec.voucherUrl
      ? `<a href="${rec.voucherUrl}" target="_blank" class="text-unprg-blue font-bold underline text-xs">${rec.numeroVoucher || 'Ver'} ↗</a>`
      : (rec.numeroVoucher || '-');

    return `
      <tr class="hover:bg-blue-50/40 transition">
        <td class="px-3 py-3 font-bold">${corr}</td>
        <td class="px-3 py-3 font-extrabold text-unprg-navy">${rec.grupoId || 'CTIS001'}</td>
        <td class="px-3 py-3 font-mono font-bold">${rec.codigo}</td>
        <td class="px-3 py-3 font-semibold">${rec.apellidosNombres}</td>
        <td class="px-3 py-3 text-xs font-semibold">${rec.planEstudios}</td>
        <td class="px-3 py-3 text-xs text-slate-600">${rec.correo || '-'}</td>
        <td class="px-3 py-3">${pagoBadge}</td>
        <td class="px-3 py-3 font-mono text-xs">${voucherLink}</td>
        <td class="px-3 py-3 text-xs">${condBadge}</td>
        <td class="px-3 py-3 font-mono text-xs font-bold">${generarNumeroConstanciaCorrelativo(corr)}</td>
        <td class="px-3 py-3 whitespace-nowrap">
          <span class="inline-block px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px] text-slate-600">
            ${rec.auditoria || 'Registrado'}
          </span>
        </td>
        <td class="px-3 py-3 text-right whitespace-nowrap space-x-1">
          ${constBtn}
          <button type="button" onclick="editRecord('${rec.id}')" class="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold">
            Gestionar
          </button>
          <button type="button" onclick="deleteRecord('${rec.id}')" class="px-2 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold" title="Eliminar registro">
            &times;
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

// =========================================================================
// 9. UTILIDADES (MODAL VOUCHER, EXCEL, TOAST)
// =========================================================================
function openVoucherModal(imgSrc, codigo) {
  document.getElementById('voucherModalTitle').textContent = `Comprobante — ${codigo}`;
  document.getElementById('voucherModalImg').src = imgSrc;
  document.getElementById('voucherModal').classList.remove('hidden');
}

function closeVoucherModal() {
  document.getElementById('voucherModal').classList.add('hidden');
}

function toggleCloudModal(show) {
  const modal = document.getElementById('cloudModal');
  if (show) {
    document.getElementById('webhookUrlInput').value = getWebhookUrl();
    modal.classList.remove('hidden');
  } else {
    modal.classList.add('hidden');
  }
}

async function probarConexionDesdeModal() {
  const urlInput = document.getElementById('webhookUrlInput').value.trim();
  const box = document.getElementById('pingResultBox');
  box.classList.remove('hidden');
  const res = await verificarConexionServidor(urlInput);
  box.textContent = res.mensaje;
}

async function saveWebhookUrl() {
  const url = document.getElementById('webhookUrlInput').value.trim();
  if (url) localStorage.setItem(WEBHOOK_KEY, url);
  else localStorage.removeItem(WEBHOOK_KEY);
  loadWebhookStatus();
  showToast('URL actualizada.', 'success');
}

function exportToExcel() {
  if (typeof XLSX === 'undefined') return;
  const headers = [
    'N°', 'GRUPO', 'EXPEDIENTE', 'CODIGO', 'APELLIDOS Y NOMBRES', 'SEMESTRE INGRESO', 'CORREO',
    'N° VOUCHER', 'ESTADO PAGO', 'DOC. ENVIA PROYECTO', 'DOC. ASIGNA PROFESOR', 'DOCENTE',
    'RESOLUCIÓN', 'HORAS', 'MODALIDAD', 'FECHA INFORME FINAL', 'N° CONSTANCIA', 'NOTA', 'CONDICIÓN', 'OBSERVACIÓN', 'AUDITORÍA'
  ];
  const rows = records.map((r, i) => [
    r.correlativoGlobal || (i + 1), r.grupoId || 'CTIS001', r.expediente || '', r.codigo, r.apellidosNombres,
    r.planEstudios, r.correo || '', r.numeroVoucher || '', formatEstadoPagoLabel(r),
    r.docEnviaProyecto || '', r.docAsignaProfesor || '', r.docenteInvestigacion || 'ING. NAUCA',
    r.resolucionAprobacion || RESOLUCION_OFICIAL_EPIS, r.horasDuracion || '64 HORAS',
    r.modalidadEnsenanza || '', r.fechaInformeFinal || '',
    generarNumeroConstanciaCorrelativo(r.correlativoGlobal || (i + 1)),
    r.calificativo || '', r.estadoAcademico || '', r.observacion || '', r.auditoria || ''
  ]);
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'INVESTIGACION');
  XLSX.writeFile(wb, `REGISTRO_ACREDITACION_EPIS_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

let toastTimeout;
function showToast(message, type = 'success') {
  const toast = document.getElementById('toastNotification');
  const msgEl = document.getElementById('toastMessage');
  const iconEl = document.getElementById('toastIcon');
  msgEl.textContent = message;
  iconEl.className = 'w-2.5 h-2.5 rounded-full shrink-0 ' + (
    type === 'error' ? 'bg-red-500' : type === 'warning' ? 'bg-amber-400' : type === 'info' ? 'bg-blue-400' : 'bg-emerald-400'
  );
  toast.classList.remove('hidden');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.add('hidden'), 4500);
}
