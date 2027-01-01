/** Mail goes out through the site's Gmail account; see gmail-relay/Code.gs. */
export const emailReady = () => Boolean(process.env.GMAIL_RELAY_URL && process.env.GMAIL_RELAY_SECRET);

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

const NEWS = {
  en: {
    subject: 'New for you: {titles}', shows: 'New episodes of your shows', movies: 'New films in genres you like',
    one: 'Season {s}, episode {a}', many: 'Season {s}, episodes {a} to {b}',
    note: 'Out this week in cinemas or to watch at home. Dates can differ in your country.',
    why: 'You get this because you turned on email alerts in SerieLat.', stop: 'Stop these emails'
  },
  ar: {
    subject: 'جديد لك: {titles}', shows: 'حلقات جديدة من مسلسلاتك', movies: 'أفلام جديدة من الأنواع التي تحبها',
    one: 'الموسم {s}، الحلقة {a}', many: 'الموسم {s}، الحلقات {a} إلى {b}',
    note: 'نزلت هذا الأسبوع في السينما أو للمشاهدة في المنزل، وقد يختلف الموعد في بلدك.',
    why: 'تصلك هذه الرسالة لأنك فعّلت تنبيهات البريد في SerieLat.', stop: 'إيقاف هذه الرسائل'
  }
};

const CONFIRM = {
  en: {
    subject: 'Confirm your SerieLat email alerts',
    body: 'Someone turned on email alerts for the SerieLat account with this address. Confirm that it is yours and we will start sending them.',
    button: 'Confirm my email', ignore: "If this wasn't you, ignore this email and you will get no alerts."
  },
  ar: {
    subject: 'أكّد تنبيهات البريد في SerieLat',
    body: 'فُعّلت تنبيهات البريد لحساب SerieLat المسجّل بهذا العنوان. أكّد أن البريد لك لنبدأ الإرسال.',
    button: 'تأكيد بريدي', ignore: 'إن لم تكن أنت فتجاهل هذه الرسالة، ولن تصلك أي تنبيهات.'
  }
};

const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const layout = (lang, parts) => `
  <div dir="${lang === 'ar' ? 'rtl' : 'ltr'}" style="max-width:520px;margin:0 auto;padding:32px;background:#1c1917;color:#f5f0eb;font-family:Arial,sans-serif;line-height:1.7;border-radius:12px">
    <p style="font-size:22px;font-weight:bold;margin:0 0 20px">SerieLat</p>
    ${parts.join('\n    ')}
  </div>`;

async function send(to, subject, text, html) {
  const res = await fetch(process.env.GMAIL_RELAY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret: process.env.GMAIL_RELAY_SECRET, to, subject, text, html }),
    signal: AbortSignal.timeout(20000)
  });
  // Apps Script answers 200 even when it fails, and with a web page when it is not deployed right
  const answer = await res.json().catch(() => null);
  if (!answer?.ok) throw new Error(`Gmail relay ${res.status} ${answer?.error || 'did not answer as expected'}`);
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

/** For accounts made before sign-up asked for a code. */
export const sendConfirmAlertsEmail = (to, url, lang) => {
  const text = CONFIRM[lang === 'ar' ? 'ar' : 'en'];
  return send(to, text.subject, `${text.body}\n\n${url}\n\n${text.ignore}`, layout(lang, [
    `<p>${text.body}</p>`,
    `<p style="margin:28px 0"><a href="${escapeHtml(url)}" style="display:inline-block;background:#c93a2b;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold">${text.button}</a></p>`,
    `<p style="color:#a8a29e;font-size:13px">${text.ignore}</p>`
  ]));
};

/** New episodes and films, each with its poster and a link to its page. */
export const sendNewsEmail = (to, { shows, movies }, { lang, site, stopUrl }) => {
  const text = NEWS[lang === 'ar' ? 'ar' : 'en'];
  const fillIn = (line, values) => line.replace(/\{(\w+)\}/g, (_, k) => values[k]);
  const sections = [
    { title: text.shows, items: shows.map((s) => ({ ...s, url: `${site}/series/${s.id}`, line: fillIn(s.first === s.last ? text.one : text.many, { s: s.season, a: s.first, b: s.last }) })) },
    { title: text.movies, note: text.note, items: movies.map((m) => ({ ...m, url: `${site}/movie/${m.id}`, line: m.rating ? `★ ${m.rating}` : '' })) }
  ].filter((section) => section.items.length);

  const row = (item) => `
      <tr>
        <td width="72" style="padding:8px 0;vertical-align:top"><a href="${escapeHtml(item.url)}">${item.poster ? `<img src="https://image.tmdb.org/t/p/w154${escapeHtml(item.poster)}" width="72" alt="" style="display:block;border-radius:6px">` : ''}</a></td>
        <td style="padding:8px 16px;vertical-align:middle">
          <a href="${escapeHtml(item.url)}" style="color:#f5f0eb;text-decoration:none;font-size:17px;font-weight:bold">${escapeHtml(item.title)}</a>
          ${item.line ? `<div style="color:#c5bbb3;font-size:14px">${escapeHtml(item.line)}</div>` : ''}
        </td>
      </tr>`;
  const titles = sections.flatMap((section) => section.items).slice(0, 3).map((item) => item.title).join(lang === 'ar' ? '، ' : ', ');
  const plain = sections.map((section) => [section.title, ...section.items.map((i) => `- ${i.title}${i.line ? ` (${i.line})` : ''}: ${i.url}`), section.note || ''].filter(Boolean).join('\n')).join('\n\n');

  return send(to, fillIn(text.subject, { titles }), `${plain}\n\n${text.why}\n${text.stop}: ${stopUrl}`, layout(lang, [
    ...sections.map((section) => `<p style="font-size:19px;font-weight:bold;margin:24px 0 4px">${section.title}</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${section.items.map(row).join('')}
    </table>${section.note ? `<p style="color:#a8a29e;font-size:13px">${section.note}</p>` : ''}`),
    `<p style="color:#a8a29e;font-size:13px;margin-top:28px">${text.why} <a href="${escapeHtml(stopUrl)}" style="color:#ff6f5b">${text.stop}</a></p>`
  ]));
};
