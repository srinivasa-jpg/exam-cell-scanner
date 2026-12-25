const vm=require('node:vm'),fs=require('node:fs'),a=require('node:assert/strict');
let user='staff@example.edu',locked=false,busy=false,writes=0;
let props={ALLOWED_EMAILS:'staff@example.edu',SHEET_ID:'test',SCANNER_URL:'https://example.edu/scanner/'};
let rows=[['Barcode Number','Scan Date and Time (IST)','Format','Scanned By','Request ID']];
const ctx=vm.createContext({
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]})},
 Session:{getActiveUser:()=>({getEmail:()=>user})},
 LockService:{getScriptLock:()=>({tryLock:()=>{if(busy||locked)return false;locked=true;return true;},releaseLock:()=>locked=false})},
 Utilities:{formatDate:(d,t)=>{a.equal(t,'Asia/Kolkata');return '2026-12-25 17:00:00';}},
 Sheets:{Spreadsheets:{Values:{get:(id,r,o)=>{a(locked);a.equal(o.valueRenderOption,'UNFORMATTED_VALUE');return {values:rows};},append:(b,id,r,o)=>{a(locked);a.equal(o.valueInputOption,'RAW');rows.push(b.values[0]);writes++;return {updates:{updatedRows:1,updatedRange:'Scans!A'+rows.length+':E'+rows.length}};}}}}
});
vm.runInContext(fs.readFileSync(__dirname+'/Code.gs','utf8'),ctx);
const save=(code,id='test-00000000000001',format='CODE_128')=>ctx.saveScan({code,id,format});
a.equal(ctx.getConfig().email,user);
a.equal(save('00012345').status,'saved');a.equal(rows[1][0],'00012345');a.equal(rows[1][3],user);
a.equal(save('00012345').replayed,true);a.equal(writes,1);
a.equal(save('00012345','test-00000000000002').status,'duplicate');a.equal(writes,1);
a.throws(()=>save('different'),/conflict/);a.equal(locked,false);
a.equal(save('=1+1','test-00000000000003','MANUAL').status,'saved');a.equal(rows[2][0],'=1+1');
a.equal(save('00000000000000000001','test-00000000000004').status,'saved');a.equal(rows[3][0],'00000000000000000001');
a.equal(save('BOOKLET-001','test-00000000000005').status,'saved');a.equal(save('booklet-001','test-00000000000006').status,'saved');
a.throws(()=>save('  '),/Invalid barcode/);a.throws(()=>save('a'+String.fromCharCode(10)+'b'),/Invalid barcode/);
a.throws(()=>save('a'.repeat(513)),/Invalid barcode/);a.throws(()=>save('test','short'),/Invalid request/);
user='unknown@example.edu';a.throws(()=>save('no'),/Access denied/);a.throws(()=>ctx.getConfig(),/Access denied/);
user='';a.throws(()=>save('no'),/Access denied/);user='staff@example.edu';
busy=true;a.throws(()=>save('busy','test-00000000000007'),/busy/);busy=false;
const prev=rows[0];rows[0]=['WRONG'];a.throws(()=>save('bad','test-00000000000007'),/initialized/);rows[0]=prev;a.equal(locked,false);
props.ALLOWED_EMAILS='';a.throws(()=>save('not approved'),/Access denied/);
console.log('PASS: authorization, validation, RAW text, leading zeros, duplicates, idempotent retries, lock and busy handling, header validation.');
