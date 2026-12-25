# Exam Cell Mobile Barcode Scanner

## Files
- Code.gs: private Apps Script backend.
- Index.html: Apps Script authenticated launcher.
- scanner.html: separate mobile camera website. Publish only this file, renamed index.html.
- appsscript.json: manifest with Google Sheets API.
- Test_Barcodes.pdf: dummy barcode and QR codes.
- test-server.cjs: local mock tests.

Internet and Google sign-in required. No paid scanner subscription. The scanner uses the open-source html5-qrcode v2.3.8 library from jsDelivr. Camera frames are decoded locally; scanned text is sent through the authorized launcher. Apps Script restricts camera permissions in its own iframe, so both tabs must remain open. No offline queue.

## 1. Create the private sheet on your laptop
1. Open https://sheets.google.com and create a blank spreadsheet named Exam Cell Barcode Register.
2. Rename its first tab exactly Scans.
3. Paste the following tab-separated header into A1:
Barcode Number	Scan Date and Time (IST)	Format	Scanned By	Request ID
4. Select columns A and E and choose Format > Number > Plain text. Freeze row 1. You may hide column E, but do NOT delete it.
5. File > Settings > Time zone: Kolkata. Script timestamps independently use IST.
6. Copy spreadsheet ID from https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit.
7. General access: Restricted. Use one fresh register per exam/batch. Duplicate detection is exact, case-sensitive and global in this register.

## 2. Host the camera page on HTTPS
Use trusted institutional HTTPS hosting if available. Alternatively, on laptop:
1. Sign in at https://github.com; create public repository exam-cell-scanner with a README.
2. Extract the ZIP. Rename a COPY of scanner.html to index.html. Windows: enable File Explorer > View > Show > File name extensions.
3. GitHub repo > Add file > Upload files. Upload ONLY the renamed index.html to the repository root; commit.
4. Settings > Pages > Build and deployment > Source: Deploy from a branch > main > /(root) > Save.
5. Wait for build; copy displayed HTTPS site URL, e.g. https://YOUR-USERNAME.github.io/exam-cell-scanner/.
6. Direct opening shows Not connected, as expected. Do not publish Code.gs, private launcher Index.html, manifest, spreadsheet credentials, staff lists or scan data. Only the public camera frontend belongs here. Restrict repository write access; use a dedicated trusted origin. For production, review and self-host the pinned scanner library from its official distribution with its license, replacing the CDN script source.

## 3. Install Apps Script (laptop browser)
1. Open https://script.google.com/home > New project. This is a standalone project (sheet editors won't gain script editor permissions).
2. Name Exam Cell Barcode Scanner. Replace Code.gs with supplied Code.gs.
3. Click + beside Files > HTML > name Index. Paste supplied Index.html (not scanner.html).
4. Project Settings gear > Show appsscript.json manifest file in editor. In Editor, replace appsscript.json with the provided manifest and save. It enables Sheets v4 and Sheets/email scopes. If you use a standard Cloud project, also enable Google Sheets API in that Cloud project.
5. Project Settings > Script properties > Add script property:
   SHEET_ID = actual spreadsheet ID (not URL)
   SCANNER_URL = actual HTTPS site URL (no fragment)
   ALLOWED_EMAILS = your actual Google account email(s), comma-separated, e.g. examcell@example.edu,staff@example.edu (replace examples).
6. Save properties.
7. Optional: select getConfig in editor toolbar > Run > Review permissions; use your authorized Google account and grant Sheets and email access. Do not authorize unrelated scripts.

## 4. Deploy private web app (laptop browser)
Deploy > New deployment > type Web app.
Recommended for a managed college Google Workspace:
- Execute as Me.
- Who has access: Anyone within your organization.
- The server checks active signed-in email on every save and denies blank/unavailable identity. Test with staff account. Do not grant direct sheet edit access to scanner staff; administrators retain access. If domain policy blocks active identity use the next method, never bypass the check.

For personal Gmail, mixed domains or unavailable active identity:
- Execute as User accessing the web app.
- Who has access: Anyone with a Google account (not anonymous/Anyone without login).
- Share the spreadsheet as Editor ONLY with trusted allowed staff; keep Apps Script project private. Their own write privileges are necessary. This mode lets them edit the sheet directly, bypassing duplicate checks. If scan-only staff are required use managed Workspace mode. For owner-only use choose Only myself where available.
- Staff may need to consent to Sheets and identity permissions. OAuth/admin restrictions may apply; never disable security to bypass them.

Click Deploy and authorize. Copy Web app URL ending in /exec, NOT /dev. Share only with allowed staff. In both modes the allowlist rejects everyone else.

## 5. Start scanning
1. Keep Scans open on laptop.
2. Mobile: open /exec in regular Chrome (Android) or Safari (iOS). Sign in to one authorized Google account, not WhatsApp in-app browser.
3. Check displayed email and Ready to connect. Tap Open mobile camera scanner. Allow popup if needed. Keep launcher tab OPEN and use new top-level HTTPS camera tab.
4. When Connected, tap Start camera, allow camera, turn up media volume. The tap also unlocks audio where supported.
5. Point at one barcode. Green confirmation and beep (browser/device permitting) mean server saved the row. Move to next only after green/yellow confirmation. Yellow duplicate adds no row. The camera remains running.
6. If needed Stop, Scan photo instead, then take/select an image, or use manual input.
7. If save is unconfirmed, keep both tabs open and tap Retry unconfirmed scan; same request ID is reused and a committed write will not be repeated. Don't move on until resolved.
8. If browser closes or suspends launcher, reconnect and check last barcode in sheet before rescanning. Closing scanner loses in-memory pending request.
9. Export: File > Download > Microsoft Excel (.xlsx). Prefer XLSX to CSV; CSV may lose leading zeros or interpret QR strings as formulas.

## 6. Test with dummy data before use
- Open Test_Barcodes.pdf on laptop at readable zoom. Scan all five codes, including leading-zero codes 00012345 and 00000987. Expect five rows, exact text.
- Move camera away for 2 seconds and rescan 00012345. Expect yellow duplicate and no extra row.
- Two authorized phones scan same new code concurrently: exactly one new row; other duplicate.
- Manual entry =1+1 must be saved as literal text, not formula. Manual 00000000000000000001 must preserve every zero/digit.
- Blank/whitespace, control characters, or >512 characters rejected. Multiline QR deliberately rejected; scanner is for Exam Cell identifiers.
- Test non-allowlisted account and public camera URL alone: cannot save. Remove staff email in properties and verify existing launcher cannot save.
- Disconnect internet, scan, reconnect and retry; no green until confirmed; only one row.
- Check IST, staff email, request IDs, format, XLSX leading zeros and audio/visual confirmation.
- Test actual staff browsers, light conditions, camera permissions and simultaneous load. For production, make a NEW blank register with same headers, update SHEET_ID, keep test records separate.

## Troubleshooting
- Access denied: correct Google account, allowlist, deployment identity and admin policies; never enable anonymous access.
- Camera blocked: use separate HTTPS page, regular browser, OS/site camera permissions, close other camera apps. Photo/manual fallback.
- Disconnected: enable popup, keep launcher tab open, check exact final site URL and opener. Some mobile browsers suspend tabs or block opener; test actual devices.
- Sheets not defined: enable advanced Sheets service in manifest or Editor > Services > Add a service > Google Sheets API. Enable API in standard Cloud project if appropriate.
- Permission error: check owner's access in domain mode; in user mode share as Editor with authorized staff.
- Register not initialized: exact tab Scans and five headers; no title rows.
- Duplicate: code already exists, check original row; separate exams need separate registers.
- Quota/busy: wait and retry same request; do not refresh continually.
- Source edits: Deploy > Manage deployments > Edit > New version > Deploy. Properties read at runtime.

## Reliability and limitations
- One in-flight scan per device, not a background queue; wait for server confirmation.
- Server uses lock and checks exact barcode across all rows. Request ID makes retries idempotent. RAW API avoids value parsing, preserving zero prefixes and formula-like text.
- Use an append-only register. Lock only serializes this script project, not manual edits/other scripts. Create separate tabs for reports. Do not sort/edit live register while scanning.
- Default Sheets API quota: 60 reads and 60 writes/min per user/project, 300 each/min per project; execute-as-owner may share quota. Each scan reads register and appends at most one row. Test throughput; use a transactional database with unique index for large/high-volume CMS deployment.
- Staff association is actual active Google email; use a restricted sheet, trusted hosting and retention policies. Browser origin/source/channel checks are separate from server authorization. No student-database validation.
- App not deployed or physically camera-tested in your Google account. Audio, background-tab behavior and permissions need real-device testing.

## References
https://developers.google.com/apps-script/guides/web
https://developers.google.com/apps-script/guides/support/troubleshooting#permissions_policy_violation
https://developers.google.com/apps-script/reference/base/session
https://developers.google.com/apps-script/guides/services/advanced
https://developers.google.com/workspace/sheets/api/reference/rest/v4/ValueInputOption
https://developers.google.com/workspace/sheets/api/limits
https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
https://scanapp.org/html5-qrcode-docs/docs/apis/classes/Html5Qrcode
