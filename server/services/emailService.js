/** Render's free plan blocks the usual SMTP ports, so mail goes through Brevo's HTTPS API. */
const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';

export const emailReady = () => Boolean(process.env.BREVO_API_KEY && process.env.BREVO_EMAIL);

const TEXT = {
  reset: {
    en: {
      subject: 'Reset your SerieLat password',
      body: 'Someone asked to reset the password of your SerieLat account. Use this button to choose a new one. The link works once, for one hour.',
      button: 'Choose a new password',
      ignore: "If this wasn't you, ignore this email. Your password stays the same."
    },
    ar: {
      subject: 'إعادة تعيين كلمة المرور في SerieLat',
      body: 'وصلنا طلب لإعادة تعيين كلمة مرور حسابك في SerieLat. اضغط الزر لاختيار كلمة جديدة. يعمل الرابط مرة واحدة ولمدة ساعة.',
      button: 'اختيار كلمة مرور جديدة',
      ignore: 'إن لم تطلب ذلك فتجاهل هذه الرسالة، ولن تتغير كلمة مرورك.'
    }
  },
  code: {
    en: {
      subject: 'Your SerieLat code: {code}',
      body: 'Enter this code on the sign-up page to create your account. It works for 10 minutes.',
      ignore: "If you didn't sign up for SerieLat, ignore this email and share the code with nobody."
    },
    ar: {
      subject: 'كود التحقق في SerieLat: {code}',
      body: 'اكتب هذا الكود في صفحة التسجيل لإنشاء حسابك. يعمل لمدة 10 دقائق.',
      ignore: 'إن لم تسجّل في SerieLat فتجاهل هذه الرسالة، ولا تعطِ الكود لأحد.'
    }
  }
};

const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const layout = (lang, parts) => `
  <div dir="${lang === 'ar' ? 'rtl' : 'ltr'}" style="max-width:520px;margin:0 auto;padding:32px;background:#1c1917;color:#f5f0eb;font-family:Arial,sans-serif;line-height:1.7;border-radius:12px">
    <p style="font-size:22px;font-weight:bold;margin:0 0 20px">SerieLat</p>
    ${parts.join('\n    ')}
  </div>`;

async function send(to, subject, textContent, htmlContent) {
  const res = await fetch(BREVO_URL, {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: 'SerieLat', email: process.env.BREVO_EMAIL },
      to: [{ email: to }],
      subject,
      textContent,
      htmlContent
    }),
    signal: AbortSignal.timeout(10000)
  });
  if (!res.ok) {
    const { code, message } = await res.json().catch(() => ({}));
    throw new Error(`Brevo ${res.status} ${code || ''} ${message || ''}`.trim());
  }
}

export const sendPasswordResetEmail = (to, resetUrl, name, lang) => {
  const text = TEXT.reset[lang === 'ar' ? 'ar' : 'en'];
  const hello = lang === 'ar' ? `مرحباً ${name}،` : `Hi ${name},`;
  return send(to, text.subject, `${hello}\n\n${text.body}\n\n${resetUrl}\n\n${text.ignore}`, layout(lang, [
    `<p>${escapeHtml(hello)}</p>`,
    `<p>${text.body}</p>`,
    `<p style="margin:28px 0"><a href="${escapeHtml(resetUrl)}" style="display:inline-block;background:#c93a2b;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold">${text.button}</a></p>`,
    `<p style="color:#a8a29e;font-size:13px">${text.ignore}</p>`
  ]));
};

/** Leaves the typed name out: anyone can enter any address, so it could carry a stranger's message. */
export const sendVerificationEmail = (to, code, lang) => {
  const text = TEXT.code[lang === 'ar' ? 'ar' : 'en'];
  return send(to, text.subject.replace('{code}', code), `${text.body}\n\n${code}\n\n${text.ignore}`, layout(lang, [
    `<p>${text.body}</p>`,
    `<p dir="ltr" style="margin:24px 0;font-size:34px;font-weight:bold;letter-spacing:8px;text-align:center">${code}</p>`,
    `<p style="color:#a8a29e;font-size:13px">${text.ignore}</p>`
  ]));
};
