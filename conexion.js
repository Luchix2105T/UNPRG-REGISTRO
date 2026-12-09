/**
 * conexion.js
 * Enlace directo preconfigurado a Google Apps Script (Sheets + Drive)
 * para que tanto Alumnos como Administrativos sincronicen automáticamente.
 */

const DEFAULT_WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycbw2cFnqg5K2dKwqGuDYdhgNDhZlzuUbfO85K63NAi5o7nk04i8iBSR_fAR2w6_LdGo/exec';
const WEBHOOK_KEY = 'unprg_epis_webhook_url_v4';

function getWebhookUrl() {
  const saved = (localStorage.getItem(WEBHOOK_KEY) || '').trim();
  return saved || DEFAULT_WEBHOOK_URL;
}

function updateCloudBadge(state, text) {
  const dot = document.getElementById('cloudStatusDot');
  const label = document.getElementById('cloudStatusText');
  if (!dot || !label) return;

  label.textContent = text;
  if (state === 'online') {
    dot.className = 'w-2 h-2 rounded-full bg-emerald-500 animate-pulse';
    label.className = 'text-emerald-700 font-semibold';
  } else if (state === 'error') {
    dot.className = 'w-2 h-2 rounded-full bg-red-500';
    label.className = 'text-red-700 font-semibold';
  } else {
    dot.className = 'w-2 h-2 rounded-full bg-slate-400';
    label.className = 'text-slate-600';
  }
}

function loadWebhookStatus() {
  const url = getWebhookUrl();
  if (url) {
    updateCloudBadge('online', 'Conectado directamente a Google Sheets / Drive EPIS');
  } else {
    updateCloudBadge('offline', 'Sin vincular a Google Sheets / Drive');
  }
}

async function verificarConexionServidor(urlPersonalizada = null) {
  const url = (urlPersonalizada !== null ? urlPersonalizada : getWebhookUrl()).trim();
  if (!url) {
    return {
      ok: false,
      mensaje: 'Ingrese o guarde primero la URL de implementación (/exec) de Google Apps Script.'
    };
  }

  try {
    const response = await fetch(`${url}?action=ping`, {
      method: 'GET',
      redirect: 'follow'
    });
    const data = await response.json();

    if (data.status === 'ok') {
      updateCloudBadge('online', `Conectado a "${data.nombreArchivo}" (${data.registrosActuales} registros)`);
      return {
        ok: true,
        mensaje: `✅ Comunicación exitosa con "${data.nombreArchivo}" | Pestaña: INVESTIGACION | Carpeta Drive: ${data.carpetaDrive} | Registros en hoja: ${data.registrosActuales}.`
      };
    } else {
      updateCloudBadge('error', data.mensaje || 'Advertencia en Apps Script');
      return {
        ok: false,
        mensaje: `⚠️ ${data.mensaje || 'El script respondió con una advertencia.'}`
      };
    }
  } catch (err) {
    updateCloudBadge('error', 'Sin comunicación con Google Apps Script');
    return {
      ok: false,
      mensaje: '❌ Error de comunicación. Verifique que la URL termine en /exec y tenga acceso para "Cualquier persona".'
    };
  }
}

async function obtenerRegistrosDesdeSheets() {
  const url = getWebhookUrl();
  if (!url) return null;

  try {
    const response = await fetch(`${url}?action=listar`, {
      method: 'GET',
      redirect: 'follow'
    });
    const data = await response.json();
    if (data.status === 'ok' && Array.isArray(data.registros)) {
      updateCloudBadge('online', `Conectado a "${data.nombreArchivo}" (${data.registros.length} registros)`);
      return data.registros;
    }
    return null;
  } catch (err) {
    console.warn('Error al leer registros desde Google Sheets:', err);
    return null;
  }
}

async function enviarRegistroASheetsYDrive(record, numeroFila) {
  const url = getWebhookUrl();
  if (!url) return { ok: true, localOnly: true };

  try {
    const response = await fetch(url, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify({
        accion: record.accion || 'guardar',
        numero: numeroFila,
        ...record
      })
    });
    const result = await response.json();
    return {
      ok: result.status === 'ok',
      voucherUrl: result.voucherUrl || '',
      mensaje: result.message || ''
    };
  } catch (err) {
    return {
      ok: false,
      mensaje: 'Error de red al enviar datos a Google Sheets / Drive: ' + err.message
    };
  }
}

async function eliminarRegistroEnSheets(codigo, auditoria) {
  const url = getWebhookUrl();
  if (!url) return { ok: true, localOnly: true };

  try {
    const response = await fetch(url, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify({
        accion: 'eliminar',
        codigo,
        auditoria
      })
    });
    const result = await response.json();
    return { ok: result.status === 'ok', mensaje: result.message || '' };
  } catch (err) {
    return { ok: false, mensaje: err.message };
  }
}
