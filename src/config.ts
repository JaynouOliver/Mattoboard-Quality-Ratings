// Webhook URL — Google Apps Script web app deployment URL.
// Get one by:
//   1. Create a new Google Sheet
//   2. Extensions → Apps Script → paste apps_script.gs (in this repo's README)
//   3. Deploy → Web app → "Execute as: me", "Access: anyone"
//   4. Copy the deployment URL and paste below.
//
// Optional: override at build time with VITE_WEBHOOK_URL in .env.local
export const WEBHOOK_URL: string =
  import.meta.env.VITE_WEBHOOK_URL ||
  // Replace this string with your Apps Script web app URL:
  "https://script.google.com/macros/s/AKfycbzVmIcTgtLOagODiqP6xY1YxKwwK6uCzQPRajkCHYf9ug6xfnBaWg2kiSRHlIrktfOB/exec";

export const DATASET_VERSION = "muge-pairs-2026-05-01";
