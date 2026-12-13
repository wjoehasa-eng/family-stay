/**
 * 가족 숙소 아카이브 — 구글 시트 연동 (Google Apps Script)
 *
 * 사용법
 * 1) 비공개 스프레드시트 '[비공개] 가족 저가 숙소 아카이브'를 엽니다.
 * 2) 확장 프로그램 → Apps Script → 이 코드를 붙여넣고 저장합니다.
 * 3) 배포 → 새 배포 → 유형 '웹 앱', 실행 '나', 액세스 '모든 사용자'로 배포합니다.
 * 4) 나온 웹 앱 URL(.../exec)을 앱의 '시트 연결'에 붙여넣습니다.
 *    앱 주소 끝에 #s=<웹앱주소>를 붙여 열어도 연결됩니다.
 *
 * 탭은 처음 호출될 때 자동으로 만들어집니다.
 *  - stays : 숙소 아카이브(요금·객실·조건·장단점·메모·찜·방문)
 *
 * 이 파일에는 시트 ID, 이메일, 전화번호 같은 개인정보가 들어가지 않습니다.
 */

var SHEET = 'stays';
var HEADERS = [
  'id', 'name', 'region', 'type', 'price', 'price_text', 'room',
  'conditions', 'closed', 'booking_url', 'booking_label', 'address',
  'lat', 'lng', 'pros', 'cons', 'memo', 'liked', 'visited', 'updated_at'
];
var FIELDS = HEADERS;

function doGet(e) {
  try {
    var p = (e && e.parameter) ? e.parameter : {};
    var payload = {};
    if (p.payload) { try { payload = JSON.parse(p.payload); } catch (err) { payload = {}; } }
    var req = {};
    for (var k in payload) req[k] = payload[k];
    req.action = p.action || payload.action || 'ping';
    return jsonOut_(handle_(req));
  } catch (err) {
    return jsonOut_({ ok: false, error: String((err && err.message) || err) });
  }
}

function doPost(e) {
  try {
    var req = {};
    if (e && e.postData && e.postData.contents) {
      try { req = JSON.parse(e.postData.contents); } catch (err) { req = {}; }
    }
    if (!req.action && e && e.parameter && e.parameter.payload) {
      try { req = JSON.parse(e.parameter.payload); } catch (err) {}
    }
    return jsonOut_(handle_(req));
  } catch (err) {
    return jsonOut_({ ok: false, error: String((err && err.message) || err) });
  }
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function handle_(req) {
  var action = String((req && req.action) || 'ping');
  if (action === 'ping') return ping_();
  if (action === 'list') return list_();
  if (action === 'upsert') return upsert_(req.stay || req);
  if (action === 'bulk') return bulk_(req.stays || []);
  if (action === 'delete') return remove_(req.id);
  return { ok: false, error: 'unknown action: ' + action };
}

/* ------------------------------------------------------------------ entry */

function ping_() {
  var sh = sheet_();
  return {
    ok: true, app: 'family-stay', version: 1, time: new Date().toISOString(),
    count: Math.max(0, sh.getLastRow() - 1)
  };
}

function list_() {
  var sh = sheet_();
  var last = sh.getLastRow();
  if (last < 2) return { ok: true, stays: [] };
  var values = sh.getRange(2, 1, last - 1, HEADERS.length).getValues();
  var out = [];
  for (var i = 0; i < values.length; i++) {
    var row = values[i];
    if (!String(row[0]).trim()) continue;
    var o = {};
    for (var c = 0; c < HEADERS.length; c++) o[FIELDS[c]] = normalizeCell_(row[c]);
    out.push(o);
  }
  return { ok: true, stays: out };
}

function upsert_(stay) {
  if (!stay || !String(stay.id || '').trim()) return { ok: false, error: 'missing id' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = sheet_();
    var id = String(stay.id).trim();
    var rowIndex = findRow_(sh, id);
    if (!stay.updated_at) stay.updated_at = new Date().toISOString();
    var row = HEADERS.map(function (h) { return toCell_(stay[h]); });
    if (rowIndex > 0) {
      sh.getRange(rowIndex, 1, 1, HEADERS.length).setValues([row]);
    } else {
      sh.appendRow(row);
    }
    return { ok: true, id: id, created: rowIndex === 0 };
  } finally {
    lock.releaseLock();
  }
}

function bulk_(stays) {
  if (!stays || !stays.length) return { ok: false, error: 'empty' };
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sh = sheet_();
    var rows = [];
    for (var i = 0; i < stays.length; i++) {
      var s = stays[i];
      if (!s || !String(s.id || '').trim()) continue;
      if (!s.updated_at) s.updated_at = new Date().toISOString();
      rows.push(HEADERS.map(function (h) { return toCell_(s[h]); }));
    }
    if (!rows.length) return { ok: false, error: 'empty' };
    var start = sh.getLastRow() + 1;
    sh.getRange(start, 1, rows.length, HEADERS.length).setValues(rows);
    return { ok: true, added: rows.length };
  } finally {
    lock.releaseLock();
  }
}

function remove_(id) {
  if (!id) return { ok: false, error: 'missing id' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = sheet_();
    var rowIndex = findRow_(sh, String(id).trim());
    if (rowIndex > 0) sh.deleteRow(rowIndex);
    return { ok: true, id: id, deleted: rowIndex > 0 };
  } finally {
    lock.releaseLock();
  }
}

/* ------------------------------------------------------------------ sheet */

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET);
  if (!sh) sh = ss.insertSheet(SHEET);
  var head = sh.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  var empty = true;
  for (var i = 0; i < head.length; i++) {
    if (String(head[i]).trim() !== '') { empty = false; break; }
  }
  if (empty) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function findRow_(sh, id) {
  var last = sh.getLastRow();
  if (last < 2) return 0;
  var ids = sh.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]).trim() === id) return i + 2;
  }
  return 0;
}

function toCell_(v) {
  if (v === true || v === false) return v;
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return v;
  return String(v);
}

function normalizeCell_(v) {
  if (v instanceof Date) return v.toISOString();
  if (v === null || v === undefined) return '';
  return v;
}
