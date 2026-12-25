const TAB = 'Scans';
const HEADERS = ['Barcode Number','Scan Date and Time (IST)','Format','Scanned By','Request ID'];

function doGet() {
  try {
    authorized_();
    return HtmlService.createHtmlOutputFromFile('Index').setTitle('Exam Cell | Scanner');
  } catch (e) {
    return HtmlService.createHtmlOutput('<h2>Access denied</h2><p>Sign in with an authorized Google account. Contact the Exam Cell administrator.</p>');
  }
}

function authorized_() {
  const p = PropertiesService.getScriptProperties();
  const email = String(Session.getActiveUser().getEmail() || '').toLowerCase();
  const allowed = (p.getProperty('ALLOWED_EMAILS') || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
  if (!email || !allowed.includes(email)) throw new Error('Access denied: authorized Google account required.');
  return email;
}
function settings_() {
  const p = PropertiesService.getScriptProperties();
  const id = p.getProperty('SHEET_ID');
  const url = p.getProperty('SCANNER_URL');
  if (!id || !url || !/^https:\/\/[^\s#]+$/.test(url)) throw new Error('Administrator must configure SHEET_ID and HTTPS SCANNER_URL.');
  return {id,url};
}
function getConfig() {
  const email = authorized_();
  return {email, scannerUrl: settings_().url};
}
function validate_(payload) {
  if (!payload || typeof payload.code !== 'string' || !payload.code.trim() ||
      payload.code.length > 512 || /[\x00-\x1F\x7F]/.test(payload.code)) throw new Error('Invalid barcode (1–512 characters, no control characters).');
  if (typeof payload.id !== 'string' || !/^[a-zA-Z0-9-]{16,80}$/.test(payload.id)) throw new Error('Invalid request ID.');
  const allowed = ['QR_CODE','CODE_128','CODE_39','CODE_93','EAN_13','EAN_8','UPC_A','UPC_E','ITF','CODABAR','MANUAL','UNKNOWN'];
  return {code:payload.code,id:payload.id,format:allowed.includes(payload.format) ? payload.format : 'UNKNOWN'};
}
function saveScan(payload) {
  const email = authorized_();
  const v = validate_(payload);
  const cfg = settings_();
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) throw new Error('Server busy. Retry this scan.');
  try {
    const read = Sheets.Spreadsheets.Values.get(cfg.id, TAB + '!A:E', {valueRenderOption:'UNFORMATTED_VALUE'});
    const rows = read.values || [];
    if (!rows.length || !HEADERS.every((h,i) => rows[0][i] === h)) throw new Error('Register has not been initialized correctly.');
    for (let i=1;i<rows.length;i++) {
      if (rows[i][4] === v.id) {
        if (rows[i][0] !== v.code || rows[i][3] !== email) throw new Error('Request ID conflict.');
        return {status:'saved',code:v.code,time:rows[i][1],row:i+1,replayed:true};
      }
    }
    for (let i=1;i<rows.length;i++) {
      if (rows[i][0] === v.code) return {status:'duplicate',code:v.code,time:rows[i][1],row:i+1};
    }
    const time = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd HH:mm:ss');
    const response = Sheets.Spreadsheets.Values.append({values:[[v.code,time,v.format,email,v.id]]},cfg.id,TAB+'!A:E',{valueInputOption:'RAW',insertDataOption:'INSERT_ROWS'});
    if (!response.updates || response.updates.updatedRows !== 1) throw new Error('Write not confirmed. Retry the same scan.');
    return {status:'saved',code:v.code,time,row:Number((response.updates.updatedRange.match(/!A(\d+)/)||[])[1])||null};
  } finally { lock.releaseLock(); }
}
