/**
 * X-SUIT STORE — إشعار إيميل مع كل طلب جديد
 * ------------------------------------------------------------
 * إزاي تستخدمه (مرة واحدة بس):
 * 1) افتح script.google.com بإيميل المتجر xsuitstore.official@gmail.com
 * 2) New project → الصق الكود ده كله
 * 3) غيّر ADMIN_URL لرابط لوحة الطلبات بعد النشر
 * 4) Deploy → New deployment → Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5) انسخ الـ Web app URL
 * 6) في Supabase: Database → Webhooks → Create a new hook
 *    - Table: orders · Events: INSERT
 *    - Type: HTTP Request · Method: POST · URL: (الرابط اللي نسخته)
 * 7) جرّب طلب من الموقع — الإيميل لازم يوصل خلال ثواني
 * ------------------------------------------------------------
 * ملاحظة: لو حبيت كمان نسخة في Google Sheet، حط SHEET_ID وفعّل LOG_TO_SHEET.
 */

var NOTIFY_EMAIL = "xsuitstore.official@gmail.com";
var STORE_NAME = "X-SUIT STORE";
var ADMIN_URL = "https://xsuitstore.netlify.app/admin.html";
var LOG_TO_SHEET = false;
var SHEET_ID = "";

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var body = JSON.parse(e.postData.contents);
    var r = body.record || body;
    var items = Array.isArray(r.items) ? r.items : [];
    var itemsText = items.map(function (it) {
      return "• " + it.name + " — " + it.color + " — مقاس " + it.size + " × " + it.qty + " = " + it.price + " ج.م";
    }).join("\n");

    var subject = "طلب جديد " + (r.order_code || "") + " — " + (r.name || "") + " — " + (r.total || 0) + " ج.م";
    var html =
      '<div style="font-family:Tahoma,Arial,sans-serif;direction:rtl;text-align:right;color:#111">' +
      '<h2 style="margin:0 0 6px">طلب جديد — ' + STORE_NAME + '</h2>' +
      '<p style="margin:0 0 14px;color:#666">رقم الطلب: <b style="direction:ltr;display:inline-block">' + (r.order_code || "") + "</b></p>" +
      "<p><b>الاسم:</b> " + (r.name || "") + "<br>" +
      "<b>الموبايل:</b> " + (r.phone || "") + "<br>" +
      "<b>المحافظة:</b> " + (r.gov || "") + "<br>" +
      "<b>العنوان:</b> " + (r.address || "") + "<br>" +
      "<b>ملاحظات:</b> " + (r.notes || "—") + "</p>" +
      '<pre style="background:#f5f3ee;padding:12px;border-radius:8px;white-space:pre-wrap;font-family:Tahoma">' + itemsText + "</pre>" +
      "<p><b>الإجمالي عند الاستلام:</b> " + (r.total || 0) + " ج.م (شحن " + (r.shipping || 0) + ")</p>" +
      '<p><a href="' + ADMIN_URL + '" style="color:#8a6d2f">افتح لوحة الطلبات</a></p>' +
      "</div>";

    MailApp.sendEmail({ to: NOTIFY_EMAIL, subject: subject, htmlBody: html });

    if (LOG_TO_SHEET && SHEET_ID) {
      var sh = SpreadsheetApp.openById(SHEET_ID).getSheets()[0];
      sh.appendRow([new Date(), r.order_code, r.name, r.phone, r.gov, r.address, itemsText, r.total, r.status || "new"]);
    }

    return ContentService.createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService.createTextOutput("X-SUIT STORE notify endpoint is alive");
}
