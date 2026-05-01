// Google Apps Script web app — receives POSTs from the rating site and
// appends one row per vote into the active Google Sheet.
//
// Setup:
//   1. Create a new Google Sheet
//   2. Tools → Apps Script → paste this entire file as Code.gs
//   3. Click "Deploy" → "New deployment" → Type: Web app
//        - Execute as: Me
//        - Who has access: Anyone
//      Copy the Web app URL (ends with /exec)
//   4. Paste that URL into apps/design_stream/rating-site/src/config.ts
//      (or set VITE_WEBHOOK_URL in .env.local)
//
// The sheet auto-grows columns. First row is a header, written on first POST.

const HEADERS = [
  "ts",
  "submitted_at",
  "email",
  "name",
  "image_id",
  "image_label",
  "model",
  "scenario",
  "verdict",
  "notes",
  "dataset_version",
];

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || "{}");
    const votes = Array.isArray(body.votes) ? body.votes : [];
    if (votes.length === 0) {
      return ContentService.createTextOutput(JSON.stringify({ ok: true, written: 0 }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS);
    }

    const submittedAt = new Date().toISOString();
    const rows = votes.map((v) => [
      v.ts || Date.now(),
      submittedAt,
      v.email || "",
      v.name || "",
      v.imageId || "",
      v.imageLabel || "",
      v.model || "",
      v.scenario || "",
      v.verdict || "",
      v.notes || "",
      v.datasetVersion || "",
    ]);

    sheet
      .getRange(sheet.getLastRow() + 1, 1, rows.length, HEADERS.length)
      .setValues(rows);

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true, written: rows.length }),
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) }),
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService.createTextOutput("rating-site webhook OK");
}
