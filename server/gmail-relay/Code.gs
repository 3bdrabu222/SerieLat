/**
 * Sends SerieLat's emails from the site's own Gmail account.
 * Runs on script.google.com, because Render's free plan blocks the SMTP ports.
 *
 * Setup: run setup() once and copy the secret it prints, then
 * Deploy > New deployment > Web app, execute as "Me", access "Anyone".
 * In Render set GMAIL_RELAY_URL (the /exec address) and GMAIL_RELAY_SECRET.
 */
function setup() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SECRET')) props.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
  console.log('GMAIL_RELAY_SECRET: ' + props.getProperty('SECRET'));
  console.log('Emails left today: ' + MailApp.getRemainingDailyQuota());
}

function doPost(e) {
  try {
    const mail = JSON.parse(e.postData.contents);
    const secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secret || mail.secret !== secret) return reply({ ok: false, error: 'wrong secret' });
    // One recipient per call
    if (!/^[^\s@,;<>]+@[^\s@,;<>]+$/.test(mail.to)) return reply({ ok: false, error: 'bad recipient' });
    MailApp.sendEmail({ to: mail.to, subject: mail.subject, body: mail.text, htmlBody: mail.html, name: 'SerieLat' });
    return reply({ ok: true });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  }
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
