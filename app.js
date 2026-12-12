const SHEET_NAME = "Inventario";

const INITIAL_PATRIMONIALS_GS = new Set([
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

const SKIP_TOKENS_GS = new Set([
  "", "S/N", "SIN SERIE", "SIN CODIGO", "SIN CÓDIGO", "NO SE VISUALIZA", "EN MANTENIMIENTO"
]);

function doGet(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
      sheet.appendRow(["ID", "EQUIPO", "COD PATRIMONIAL", "MARCA", "MODELO", "SERIE", "FACULTAD", "AREA", "REGISTRADOR", "ESTADO DUPLICADO"]);
    }

    const data = sheet.getDataRange().getValues();
    const registros = [];

    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const equipo = String(row[1] || "").trim();
      const serie = String(row[5] || "").trim();
      if (!equipo && !serie) continue;

      registros.push({
        id: Number(row[0]) || (407 + registros.length + 1),
        equipo: equipo,
        codPatrimonial: String(row[2] || "SIN CODIGO").trim(),
        marca: String(row[3] || "").trim(),
        modelo: String(row[4] || "").trim(),
        serie: serie || "SIN SERIE",
        facultad: String(row[6] || "").trim(),
        area: String(row[7] || "").trim(),
        registrador: String(row[8] || "EQUIPO").trim()
      });
    }

    return ContentService
      .createTextOutput(JSON.stringify({ status: "ok", registros: registros }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: "error", message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
      sheet.appendRow(["ID", "EQUIPO", "COD PATRIMONIAL", "MARCA", "MODELO", "SERIE", "FACULTAD", "AREA", "REGISTRADOR", "ESTADO DUPLICADO"]);
    }

    const payload = JSON.parse(e.postData.contents);
    const data = sheet.getDataRange().getValues();

    // MODO EDICIÓN DESDE LA TABLA EN VIVO
    if (payload.action === "edit") {
      const targetId = Number(payload.id);
      let targetRow = -1;
      for (let i = 1; i < data.length; i++) {
        if (Number(data[i][0]) === targetId) {
          targetRow = i + 1;
          break;
        }
      }
      if (targetRow === -1) {
        return ContentService
          .createTextOutput(JSON.stringify({ status: "ok", result: "not_found" }))
          .setMimeType(ContentService.MimeType.JSON);
      }

      sheet.getRange(targetRow, 2, 1, 8).setValues([[
        String(payload.equipo || "").trim().toUpperCase(),
        String(payload.codPatrimonial || "SIN CODIGO").trim().toUpperCase(),
        String(payload.marca || "").trim().toUpperCase(),
        String(payload.modelo || "").trim().toUpperCase(),
        String(payload.serie || "SIN SERIE").trim().toUpperCase(),
        String(payload.facultad || "").trim().toUpperCase(),
        String(payload.area || "").trim().toUpperCase(),
        String(payload.registrador || "EQUIPO").trim().toUpperCase()
      ]]);

      colorearDuplicadosEnHoja(sheet);

      return ContentService
        .createTextOutput(JSON.stringify({ status: "ok", result: "edited", id: targetId }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // MODO NUEVO REGISTRO
    const serieNueva = String(payload.serie || "SIN SERIE").trim().toUpperCase();
    let maxId = 407;
    let duplicateSerieRow = -1;

    for (let i = 1; i < data.length; i++) {
      const equipo = String(data[i][1] || "").trim();
      const rowSerie = String(data[i][5] || "").trim().toUpperCase();
      if (!equipo && !rowSerie) continue;

      const rowId = Number(data[i][0]);
      if (!isNaN(rowId) && rowId > maxId) {
        maxId = rowId;
      }

      if (!SKIP_TOKENS_GS.has(serieNueva) && rowSerie === serieNueva) {
        duplicateSerieRow = i + 1;
      }
    }

    if (duplicateSerieRow > 0) {
      sheet.getRange(duplicateSerieRow, 1, 1, 10).setBackground("#fde68a");
      sheet.getRange(duplicateSerieRow, 10).setValue("⚠️ INTENTO SERIE DUPLICADA");
      return ContentService
        .createTextOutput(JSON.stringify({ status: "ok", result: "duplicate_serie" }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const idFinal = Math.max(Number(payload.id) || 408, maxId + 1);

    sheet.appendRow([
      idFinal,
      String(payload.equipo || "").trim().toUpperCase(),
      String(payload.codPatrimonial || "SIN CODIGO").trim().toUpperCase(),
      String(payload.marca || "").trim().toUpperCase(),
      String(payload.modelo || "").trim().toUpperCase(),
      serieNueva,
      String(payload.facultad || "").trim().toUpperCase(),
      String(payload.area || "").trim().toUpperCase(),
      String(payload.registrador || "EQUIPO").trim().toUpperCase(),
      "OK"
    ]);

    colorearDuplicadosEnHoja(sheet);

    return ContentService
      .createTextOutput(JSON.stringify({ status: "ok", result: "saved", id: idFinal }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: "error", message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function colorearDuplicadosEnHoja(sheet) {
  if (!sheet) {
    sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  }
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  const numCols = Math.max(sheet.getLastColumn(), 10);
  const range = sheet.getRange(2, 1, lastRow - 1, numCols);
  const values = range.getValues();

  const patCounts = {};
  const serCounts = {};

  values.forEach(row => {
    const equipo = String(row[1] || "").trim();
    const pat = String(row[2] || "").trim().toUpperCase();
    const ser = String(row[5] || "").trim().toUpperCase();
    if (!equipo && !ser) return;

    if (!SKIP_TOKENS_GS.has(pat)) patCounts[pat] = (patCounts[pat] || 0) + 1;
    if (!SKIP_TOKENS_GS.has(ser)) serCounts[ser] = (serCounts[ser] || 0) + 1;
  });

  const bgColors = [];
  const statusNotes = [];

  values.forEach(row => {
    const equipo = String(row[1] || "").trim();
    const pat = String(row[2] || "").trim().toUpperCase();
    const ser = String(row[5] || "").trim().toUpperCase();

    if (!equipo && !ser) {
      bgColors.push(new Array(numCols).fill("#ffffff"));
      statusNotes.push([""]);
      return;
    }

    const patDup = !SKIP_TOKENS_GS.has(pat) && (patCounts[pat] > 1 || INITIAL_PATRIMONIALS_GS.has(pat));
    const serDup = !SKIP_TOKENS_GS.has(ser) && serCounts[ser] > 1;

    let rowColor = "#ffffff";
    let label = "OK";

    if (patDup && serDup) {
      rowColor = "#e9d5ff";
      label = "🟣 PAT. Y SERIE REPETIDOS";
    } else if (patDup) {
      rowColor = "#fecaca";
      label = "🔴 PATRIMONIAL REPETIDO";
    } else if (serDup) {
      rowColor = "#fde68a";
      label = "🟠 SERIE REPETIDA";
    }

    bgColors.push(new Array(numCols).fill(rowColor));
    statusNotes.push([label]);
  });

  range.setBackgrounds(bgColors);
  sheet.getRange(2, 10, lastRow - 1, 1).setValues(statusNotes);
}
