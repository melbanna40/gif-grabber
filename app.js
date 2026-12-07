'use strict';

/* GIF Grabber — save X/Twitter GIFs as MP4.
   Fully client-side: fxtwitter API -> vxtwitter API fallback -> twimg direct download.
   Localized EN/AR with full RTL support. */

const FX_API = 'https://api.fxtwitter.com';
const VX_API = 'https://api.vxtwitter.com';
const TIKWM_API = 'https://www.tikwm.com';

const $ = (id) => document.getElementById(id);
const els = {
  form: $('urlForm'),
  input: $('urlInput'),
  btn: $('fetchBtn'),
  status: $('status'),
  tweetCard: $('tweetCard'),
  avatar: $('tAvatar'),
  name: $('tName'),
  handle: $('tHandle'),
  text: $('tText'),
  mediaList: $('mediaList'),
  install: $('installBtn'),
  offline: $('offlineNote'),
  lang: $('langBtn'),
  share: $('shareBtn'),
  qr: $('qrBtn'),
  qrOverlay: $('qrOverlay'),
  qrBox: $('qrBox'),
  qrClose: $('qrClose'),
  guide: $('guide'),
  shortcutCard: $('shortcutCard'),
  scAndroid: $('scAndroid'),
  scIos: $('scIos'),
  copyBaseBtn: $('copyBaseBtn'),
  copyPromptBtn: $('copyPromptBtn'),
  aiPromptText: $('aiPromptText'),
};

let deferredInstall = null;
let currentId = null;
let currentTweet = null;
let activeDownloads = 0;

/* ---------- i18n ---------- */

const I18N = {
  en: {
    title: 'GIF Grabber — save GIFs from X & TikTok as MP4',
    tagline: 'Save GIFs & videos from X and TikTok — as MP4s',
    install: 'Install app',
    langLabel: 'ع',
    langAria: 'التبديل إلى العربية',
    inputAria: 'Post link',
    share: 'Share',
    shareText: 'Save GIFs from X & TikTok videos as MP4 — free:',
    linkCopied: 'App link copied',
    qrLabel: 'QR',
    qrAria: 'QR code to open the app on your phone',
    qrTitle: 'Open on your phone',
    qrHint: 'Scan with your phone camera',
    qrClose: 'Close',
    guideAria: 'How to use',
    guidePaste: 'Paste the link',
    guideFetch: 'Tap Fetch',
    guideSave: 'Save the MP4',
    shortcutTitle: 'Share links straight into the app',
    androidNote: 'On Android: install the app, then tap Share on any post — “GIF Grabber” appears in the share sheet and fetches it instantly.',
    iosTitle: 'iPhone: set up the share shortcut (once, ~1 min)',
    iosOption1Title: 'Option 1 — “Describe a shortcut” (easiest)',
    iosAiStep1: 'Shortcuts app → + → tap “Describe a shortcut”.',
    iosAiStep2: 'Paste this prompt and confirm:',
    copyPrompt: 'Copy the prompt',
    promptCopied: 'Prompt copied — paste it in “Describe a shortcut”',
    iosOption2Title: 'Option 2 — build it manually',
    iosStep1: 'Shortcuts app → + (new shortcut) → in its details, enable “Show in Share Sheet” and set “Receive” to “Anything”.',
    iosStep2: 'Add two actions: “URL Encode” (receives shortcut input), then “Open URLs”.',
    iosStep3: 'In “Open URLs”, paste the base link below, then append the [Encoded URL] variable after it.',
    iosStep4: 'Share any post → pick your shortcut — the app opens and fetches it instantly.',
    iosTrouble: 'Not seeing it in the share sheet? Open the shortcut’s details ⓘ, set “Receive” to “Anything”, and confirm “Show in Share Sheet” is on. Still missing? In the share sheet tap “Edit Actions…” and enable it.',
    copyBase: 'Copy base link',
    baseCopied: 'Copied — paste it in “Open URLs”',
    iosShotSummary: 'See where to find it in the share sheet',
    iosShotAlt: 'iOS share sheet with the GIF Grabber shortcut in the actions list',
    placeholder: 'Paste an x.com, twitter.com or tiktok.com link…',
    fetch: 'Fetch',
    hint: 'Works with x.com, twitter.com, tiktok.com and vxtwitter / fxtwitter links. GIFs download as MP4 — the original file X serves: smaller, sharper, and it loops like a GIF everywhere. TikTok videos download watermark-free in HD.',
    offline: "You're offline — showing the cached app.",
    licenseLink: 'MIT Licensed',
    footer: 'MP4 is the exact file behind every “GIF” on X — best quality, smallest size. It loops like a GIF in WhatsApp, Telegram, iMessage, Discord and browsers.',
    labelGif: 'GIF',
    labelVideo: 'VIDEO',
    download: 'Download',
    starting: 'Starting…',
    saved: 'Saved',
    openFile: 'Open file',
    errNotPostLink: 'That doesn’t look like a supported post link. Try an x.com status or a tiktok.com video URL.',
    fetching: 'Fetching post…',
    errPrivate: 'This post is from a private/protected account.',
    errNotFound: 'Post not found — it may have been deleted.',
    errLookup: 'Lookup failed ({code}).',
    errGeneric: 'Could not fetch this post. Check the link and try again in a moment.',
    errSomething: 'Something went wrong.',
    noMedia: 'No GIF or video found in this post — it may be photos only.',
    errDlFailedOpen: 'Direct download failed ({err}). Use “Open file”, then long-press / right-click the video to save it.',
    errDlFailed: 'Download failed ({err}). Try again in a moment.',
  },
  ar: {
    title: 'GIF Grabber — احفظ GIF من إكس وفيديوهات تيك توك بصيغة MP4',
    tagline: 'احفظ GIF من إكس وفيديوهات من تيك توك — بصيغة MP4',
    install: 'تثبيت',
    langLabel: 'EN',
    langAria: 'Switch to English',
    inputAria: 'رابط المنشور',
    share: 'شارك',
    shareText: 'احفظ GIF من إكس وفيديوهات تيك توك بصيغة MP4 — مجانًا:',
    linkCopied: 'تم نسخ رابط التطبيق',
    qrLabel: 'QR',
    qrAria: ' رمز QR لفتح التطبيق على الهاتف',
    qrTitle: 'افتحه على هاتفك',
    qrHint: 'امسح الرمز بكاميرا هاتفك',
    qrClose: 'إغلاق',
    guideAria: 'كيفية الاستخدام',
    guidePaste: 'الصق الرابط',
    guideFetch: 'اضغط جلب',
    guideSave: 'احفظ ملف MP4',
    shortcutTitle: 'أرسل الروابط مباشرة إلى التطبيق',
    androidNote: 'على أندرويد: ثبّت التطبيق، ثم اضغط “مشاركة” على أي منشور — سيظهر “GIF Grabber” في قائمة المشاركة ويجلب الرابط فورًا.',
    iosTitle: 'آيفون: أعد اختصار المشاركة (مرة واحدة، نحو دقيقة)',
    iosOption1Title: 'الطريقة 1 — “Describe a shortcut” (الأسهل)',
    iosAiStep1: 'تطبيق الاختصارات → + → اضغط “Describe a shortcut”.',
    iosAiStep2: 'الصق هذا الوصف ثم أكّد:',
    copyPrompt: 'نسخ الوصف',
    promptCopied: 'تم نسخ الوصف — الصقه في “Describe a shortcut”',
    iosOption2Title: 'الطريقة 2 — الإنشاء اليدوي',
    iosStep1: 'تطبيق الاختصارات → + (اختصار جديد) → من التفاصيل فعّل “Show in Share Sheet” واضبط “Receive” على “Anything”.',
    iosStep2: 'أضف إجرائين: “URL Encode” (يستقبل مدخلات الاختصار)، ثم “Open URLs”.',
    iosStep3: 'في “Open URLs” الصق الرابط الأساسي التالي، ثم أضف متغير [Encoded URL] بعده.',
    iosStep4: 'شارك أي منشور → اختر اختصارك — سيفتح التطبيق ويجلب الرابط فورًا.',
    iosTrouble: 'لا يظهر في قائمة المشاركة؟ افتح تفاصيل الاختصار ⓘ واضبط “Receive” على “Anything” وتأكد أن “Show in Share Sheet” مفعّل. ما زال مفقودًا؟ من قائمة المشاركة اضغط “Edit Actions…” وفعّله.',
    copyBase: 'نسخ الرابط الأساسي',
    baseCopied: 'تم النسخ — الصقه في “Open URLs”',
    iosShotSummary: 'أين تجده في قائمة المشاركة',
    iosShotAlt: 'قائمة المشاركة في iOS مع اختصار GIF Grabber في قائمة الإجراءات',
    placeholder: 'الصق رابط منشور من x.com أو twitter.com أو tiktok.com…',
    fetch: 'جلب',
    hint: 'يعمل مع روابط x.com و twitter.com و tiktok.com و vxtwitter / fxtwitter. تُحفظ ملفات GIF بصيغة MP4 — الملف الأصلي الذي يقدّمه إكس: أصغر وأوضح، وتتكرر مثل GIF في كل التطبيقات. وتُنزَّل فيديوهات تيك توك بدون علامة مائية وبجودة HD.',
    offline: 'أنت غير متصل بالإنترنت — يتم عرض النسخة المخزنة.',
    licenseLink: 'مرخّص بموجب رخصة MIT',
    footer: 'ملف MP4 هو الملف الأصلي خلف كل “GIF” على إكس — أفضل جودة وأصغر حجم. ويتكرر مثل GIF في واتساب وتليجرام وآي ماسنجر وديسكورد والمتصفحات.',
    labelGif: 'GIF',
    labelVideo: 'فيديو',
    download: 'تنزيل',
    starting: 'جارٍ البدء…',
    saved: 'تم الحفظ',
    openFile: 'فتح الملف',
    errNotPostLink: 'هذا لا يبدو رابط منشور مدعومًا. جرّب رابط منشور من x.com أو رابط فيديو من tiktok.com.',
    fetching: 'جارٍ جلب المنشور…',
    errPrivate: 'هذا المنشور من حساب محمي/خاص.',
    errNotFound: 'المنشور غير موجود — قد يكون محذوفًا.',
    errLookup: 'فشل الجلب ({code}).',
    errGeneric: 'لم نتمكن من جلب هذا المنشور. تحقق من الرابط وحاول بعد قليل.',
    errSomething: 'حدث خطأ ما.',
    noMedia: 'لا يوجد GIF أو فيديو في هذا المنشور — قد يكون صورًا فقط.',
    errDlFailedOpen: 'فشل التنزيل المباشر ({err}). استخدم “فتح الملف”، ثم اضغط مطولًا / زر الفأرة الأيمن على الفيديو لحفظه.',
    errDlFailed: 'فشل التنزيل ({err}). حاول بعد قليل.',
  },
};

let lang = 'en';

function t(key, vars) {
  let s = (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      s = s.replace(new RegExp('\\{' + k + '\\}', 'g'), String(v));
    }
  }
  return s;
}

function applyLang(next) {
  lang = I18N[next] ? next : 'en';
  try { localStorage.setItem('gifgrabber-lang', lang); } catch (_) { /* private mode */ }
  const rtl = lang === 'ar';
  document.documentElement.lang = lang;
  document.documentElement.dir = rtl ? 'rtl' : 'ltr';
  document.title = t('title');
  els.lang.textContent = t('langLabel');
  els.lang.setAttribute('aria-label', t('langAria'));
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.getAttribute('data-i18n'));
  });
  document.querySelectorAll('[data-i18n-ph]').forEach((el) => {
    el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph')));
  });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
  });
  document.querySelectorAll('[data-i18n-alt]').forEach((el) => {
    el.setAttribute('alt', t(el.getAttribute('data-i18n-alt')));
  });
  // re-localize dynamically rendered content
  if (currentTweet && activeDownloads === 0) {
    render(currentTweet);
  } else {
    document.querySelectorAll('#mediaList .dl').forEach((b) => {
      if (!b.disabled) b.textContent = t('download');
    });
  }
}

els.lang.addEventListener('click', () => applyLang(lang === 'ar' ? 'en' : 'ar'));

(function initLang() {
  let stored = null;
  try { stored = localStorage.getItem('gifgrabber-lang'); } catch (_) { /* private mode */ }
  const preferred =
    stored ||
    (navigator.language && navigator.language.toLowerCase().startsWith('ar') ? 'ar' : 'en');
  applyLang(preferred);
})();

/* ---------- URL parsing ---------- */

function extractStatusId(raw) {
  const s = (raw || '').trim();
  const m = s.match(/(?:status|statuses)\/(\d{2,25})/);
  if (m) return m[1];
  return /^\d{2,25}$/.test(s) ? s : null;
}

function extractTikTokUrl(raw) {
  const m = (raw || '').match(/https?:\/\/(?:www\.|vm\.|vt\.)?tiktok\.com\/\S+/i);
  return m ? m[0] : null;
}

/* ---------- API ---------- */

async function fetchJson(url) {
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  let body = null;
  try { body = await res.json(); } catch (_) { /* non-JSON */ }
  return { ok: res.ok, status: res.status, body };
}

function apiError(key, vars) {
  const e = new Error(t(key, vars));
  e.msgKey = key;
  e.msgVars = vars;
  e.friendly = true;
  return e;
}

function normalizeFx(tweet) {
  const all = (tweet.media && tweet.media.all) || [];
  const media = all
    .filter((m) => m.type === 'gif' || m.type === 'video')
    .map((m) => ({
      url: m.url,
      thumb: m.thumbnail_url || '',
      type: m.type,
      width: m.width,
      height: m.height,
      duration: m.duration,
    }));
  return {
    authorName: (tweet.author && (tweet.author.name || tweet.author.screen_name)) || '',
    authorHandle: (tweet.author && tweet.author.screen_name) || '',
    avatar: (tweet.author && tweet.author.avatar_url) || '',
    text: tweet.text || '',
    media,
  };
}

function normalizeVx(j) {
  const vids = (j && j.media && j.media.videos) || [];
  const media = vids.map((v) => ({
    url: v.url,
    thumb: v.thumbnail_url || v.thumb || '',
    type: v.type === 'gif' ? 'gif' : 'video',
    width: v.width,
    height: v.height,
    duration: v.duration,
  }));
  return {
    authorName: (j && j.user && j.user.name) || '',
    authorHandle: (j && j.user && j.user.screen_name) || '',
    avatar: (j && j.user && j.user.avatar_url) || '',
    text: (j && j.text) || '',
    media,
  };
}

async function fetchTweet(id) {
  const isHttpsMedia = (m) => /^https:\/\//i.test(m.url || '');
  // 1) fxtwitter (primary — rich data, explicit gif/video type)
  let primaryError = null;
  try {
    const { ok, body } = await fetchJson(`${FX_API}/status/${id}`);
    if (ok && body && body.tweet) {
      const tw = normalizeFx(body.tweet);
      tw.media = tw.media.filter(isHttpsMedia);
      return tw;
    }
    if (!ok) {
      const code = body && body.message;
      if (code === 'PRIVATE_TWEET') throw apiError('errPrivate');
      if (code === 'NOT_FOUND') throw apiError('errNotFound');
      primaryError = apiError('errLookup', { code: code || 'HTTP error' });
    }
  } catch (e) {
    if (e.friendly) throw e;
    primaryError = primaryError || e;
  }
  // 2) vxtwitter fallback
  try {
    const { ok, body } = await fetchJson(`${VX_API}/Twitter/status/${id}`);
    if (ok && body && body.media && (body.media.videos || []).length) {
      const tw = normalizeVx(body);
      tw.media = tw.media.filter(isHttpsMedia);
      return tw;
    }
  } catch (_) { /* ignore, report primary error */ }
  throw (
    (primaryError && primaryError.friendly && primaryError) ||
    apiError('errGeneric')
  );
}

async function fetchTikTok(url) {
  try {
    const { ok, body } = await fetchJson(`${TIKWM_API}/api/?url=${encodeURIComponent(url)}&hd=1`);
    const d = ok && body && body.code === 0 && body.data ? body.data : null;
    if (!d || !(d.hdplay || d.play)) throw apiError('errGeneric');
    const tweet = {
      authorName: (d.author && d.author.nickname) || '',
      authorHandle: (d.author && d.author.unique_id) || '',
      avatar: (d.author && d.author.avatar) || '',
      text: d.content_desc || d.title || '',
      media: [{
        url: d.hdplay || d.play,
        thumb: d.cover || '',
        type: 'video',
        width: d.width,
        height: d.height,
        duration: d.duration,
      }],
    };
    tweet.tiktokId = d.id || null;
    return tweet;
  } catch (e) {
    if (e.friendly) throw e;
    throw apiError('errGeneric');
  }
}

/* ---------- rendering ---------- */

function escapeHtml(s) {
  return (s || '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function filenameBase(tweet, index) {
  const handle = (tweet.authorHandle || 'x').replace(/[^\w.-]+/g, '_');
  return `${handle}-${currentId}-${index + 1}`;
}

function setStatus(kind, msg) {
  els.status.hidden = false;
  els.status.className = 'status ' + kind;
  els.status.innerHTML =
    kind === 'loading' ? '<span class="spin"></span><span>' + escapeHtml(msg) + '</span>' : escapeHtml(msg);
}

function clearStatus() {
  els.status.hidden = true;
  els.status.className = 'status';
  els.status.textContent = '';
}

function render(tweet, id) {
  currentTweet = tweet;
  if (id) currentId = id;
  els.guide.classList.add('hidden');
  if (tweet.authorHandle) {
    els.avatar.src = tweet.avatar || '';
    els.avatar.hidden = !tweet.avatar;
    els.name.textContent = tweet.authorName || tweet.authorHandle;
    els.handle.textContent = '@' + tweet.authorHandle;
    els.text.textContent = tweet.text || '';
    els.tweetCard.classList.remove('hidden');
  } else {
    els.tweetCard.classList.add('hidden');
  }

  els.mediaList.innerHTML = '';
  if (!tweet.media.length) {
    els.mediaList.innerHTML = '<div class="card empty">' + escapeHtml(t('noMedia')) + '</div>';
    return;
  }

  tweet.media.forEach((m, i) => {
    const label = m.type === 'gif' ? t('labelGif') : t('labelVideo');
    const bits = [label, m.width && m.height ? m.width + '×' + m.height : '', m.duration ? Math.round(m.duration) + 's' : '']
      .filter(Boolean)
      .join(' · ');
    const base = filenameBase(tweet, i);

    const card = document.createElement('div');
    card.className = 'card media-card';
    card.innerHTML = `
      <div class="thumb">
        <img src="${escapeHtml(m.thumb || m.url)}" alt="">
        <span class="badge">${escapeHtml(label)}</span>
      </div>
      <div class="mrow">
        <div class="minfo">
          <div class="mtitle">${escapeHtml(base)}.mp4</div>
          <div class="msub">${escapeHtml(bits)}</div>
        </div>
        <button class="btn primary dl" type="button"></button>
      </div>
      <div class="progress"><div class="bar"></div></div>`;

    const btn = card.querySelector('.dl');
    btn.textContent = t('download');
    // reserve the thumbnail box before it loads (prevents layout shift + scroll jumps)
    card.querySelector('.thumb img').style.aspectRatio =
      (m.width && m.height) ? m.width + ' / ' + m.height : '1 / 1';
    btn.addEventListener('click', () => downloadMedia(m, base + '.mp4', card, btn));
    els.mediaList.appendChild(card);
  });
}

/* ---------- download (streaming + progress) ---------- */

async function downloadMedia(item, filename, card, btn) {
  const prog = card.querySelector('.progress');
  const bar = card.querySelector('.bar');
  activeDownloads++;
  btn.disabled = true;
  btn.textContent = t('starting');
  prog.classList.add('active');
  try {
    const res = await fetch(item.url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const total = parseInt(res.headers.get('Content-Length') || '0', 10);
    const reader = res.body.getReader();
    const chunks = [];
    let received = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.length;
      if (total) {
        const pct = Math.round((received / total) * 100);
        bar.style.transform = 'scaleX(' + (pct / 100) + ')';
        btn.textContent = pct + '%';
      } else {
        bar.style.transform = 'scaleX(0.4)';
        btn.textContent = Math.round(received / 1024) + ' KB';
      }
    }
    const blob = new Blob(chunks, { type: 'video/mp4' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    btn.textContent = t('saved');
    setTimeout(() => {
      btn.textContent = t('download');
      btn.disabled = false;
      prog.classList.remove('active');
      bar.style.transform = 'scaleX(0)';
    }, 2500);
  } catch (e) {
    prog.classList.remove('active');
    const reason = e.message || 'network error';
    // Only offer direct opening for real media CDN URLs — the media URL comes
    // from a third-party API and must never navigate users to arbitrary sites.
    if (/^https:\/\/([a-z0-9.-]*\.)?(twimg\.com|tiktokcdn(-us|-eu)?\.com|tikwm\.com)\//i.test(item.url)) {
      btn.textContent = t('openFile');
      btn.disabled = false;
      btn.onclick = () => window.open(item.url, '_blank', 'noopener');
      setStatus('error', t('errDlFailedOpen', { err: reason }));
    } else {
      btn.textContent = t('download');
      btn.disabled = false;
      setStatus('error', t('errDlFailed', { err: reason }));
    }
  } finally {
    activeDownloads = Math.max(0, activeDownloads - 1);
  }
}

/* ---------- form ---------- */

els.form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const raw = els.input.value.trim();
  const tiktokUrl = extractTikTokUrl(raw);
  const id = tiktokUrl ? null : extractStatusId(raw);
  if (!tiktokUrl && !id) {
    setStatus('error', t('errNotPostLink'));
    return;
  }
  currentId = id || 'tiktok';
  els.btn.disabled = true;
  els.guide.classList.add('hidden');
  els.tweetCard.classList.add('hidden');
  els.mediaList.innerHTML = '';
  setStatus('loading', t('fetching'));
  try {
    const tweet = tiktokUrl ? await fetchTikTok(tiktokUrl) : await fetchTweet(id);
    if (tweet.tiktokId) currentId = tweet.tiktokId;
    clearStatus();
    render(tweet, currentId);
    // jump to the results so the download button is in view (no manual scrolling)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scrollToResults = (behavior) => {
      const target = els.tweetCard.classList.contains('hidden') ? els.mediaList : els.tweetCard;
      target.scrollIntoView({ behavior, block: 'start' });
    };
    scrollToResults(reduce ? 'auto' : 'smooth');
    setTimeout(() => scrollToResults('auto'), 700); // guaranteed landing (some engines skip smooth animations)
  } catch (e) {
    setStatus('error', e.msgKey ? t(e.msgKey, e.msgVars) : (e.message || t('errSomething')));
  } finally {
    els.btn.disabled = false;
  }
});

/* ---------- share the app + QR ---------- */

let toastTimer = null;

function toast(msg) {
  setStatus('info', msg);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { if (els.status.classList.contains('info')) clearStatus(); }, 2500);
}

els.share.addEventListener('click', async () => {
  const url = location.origin + location.pathname;
  let shared = false;
  if (navigator.share) {
    try {
      await navigator.share({ title: t('title'), text: t('shareText'), url });
      shared = true;
    } catch (e) {
      if (e && e.name === 'AbortError') return; // user dismissed the sheet
    }
  }
  if (!shared) {
    try {
      await navigator.clipboard.writeText(url);
      toast(t('linkCopied'));
    } catch (_) {
      window.prompt(t('linkCopied'), url);
    }
  }
});

let qrBuilt = false;

function openQr() {
  if (!qrBuilt && typeof qrcode === 'function') {
    const url = location.origin + location.pathname;
    const qr = qrcode(0, 'M');
    qr.addData(url);
    qr.make();
    els.qrBox.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2 });
    qrBuilt = true;
  }
  els.qrOverlay.classList.remove('hidden');
}

function closeQr() { els.qrOverlay.classList.add('hidden'); }

els.qr.addEventListener('click', openQr);
els.qrClose.addEventListener('click', closeQr);
els.qrOverlay.addEventListener('click', (e) => { if (e.target === els.qrOverlay) closeQr(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeQr(); });

/* ---------- platform-specific "share into the app" setup ---------- */

(function setupShareGuide() {
  const ua = navigator.userAgent || '';
  const isIOS = /iphone|ipad|ipod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /android/i.test(ua);
  if (!isIOS && !isAndroid) return;
  els.shortcutCard.classList.remove('hidden');
  (isIOS ? els.scIos : els.scAndroid).classList.remove('hidden');
  els.copyBaseBtn.addEventListener('click', async () => {
    const base = location.origin + location.pathname + '?url=';
    try {
      await navigator.clipboard.writeText(base);
      toast(t('baseCopied'));
    } catch (_) {
      window.prompt(t('baseCopied'), base);
    }
  });
  const aiPrompt = () =>
    'Create a shortcut that receives a URL from the share sheet, URL-encodes it, ' +
    'and opens "' + location.origin + location.pathname + '?url=" followed by the encoded URL.';
  els.aiPromptText.textContent = aiPrompt();
  els.copyPromptBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(aiPrompt());
      toast(t('promptCopied'));
    } catch (_) {
      window.prompt(t('promptCopied'), aiPrompt());
    }
  });
})();

/* ---------- share target (share an x.com link into the installed app) ---------- */

(function handleSharedLink() {
  const p = new URLSearchParams(location.search);
  const shared = p.get('url') || p.get('text') || '';
  const id = extractStatusId(shared);
  if (id) {
    els.input.value = shared.includes('/') ? shared.trim() : 'https://x.com/i/web/status/' + id;
    requestAnimationFrame(() => els.form.requestSubmit());
  }
})();

/* ---------- install prompt ---------- */

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstall = e;
  els.install.classList.remove('hidden');
});

els.install.addEventListener('click', async () => {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  await deferredInstall.userChoice;
  deferredInstall = null;
  els.install.classList.add('hidden');
});

window.addEventListener('appinstalled', () => els.install.classList.add('hidden'));

/* ---------- offline note + service worker ---------- */

if (!navigator.onLine) els.offline.classList.remove('hidden');
window.addEventListener('online', () => els.offline.classList.add('hidden'));
window.addEventListener('offline', () => els.offline.classList.remove('hidden'));

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
