(() => {
'use strict';
const cfg = window.APP_CONFIG;
const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_KEY);
const $app = document.getElementById('app');
const $toast = document.getElementById('toast');

/* ---------- helpers ---------- */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS = {
  get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } },
  set(k,v){ try { localStorage.setItem(k,v); } catch(e){} },
  del(k){ try { localStorage.removeItem(k); } catch(e){} }
};
const ERR = {
  dare_not_found: 'الرابط انتهى أو غلط', dare_own: 'هذا تحديك أنت، أرسله لربعك 😄', dare_done: 'لعبت هالتحدي قبل',
  no_questions: 'ما في أسئلة كافية بهالمادة الحين، جرّب مادة ثانية',
  bad_nick: 'اختر اسم من القائمة', bad_grade: 'اختر صفك', not_kw: 'اللعب بدون رمز متاح داخل الكويت', device_limit: 'سوّيت حسابات كثيرة من هالجهاز اليوم. ادخل برمزك.', bad_district: 'اختر منطقتك', bad_gender: 'اختر ولد أو بنت', bad_avatar: 'اختر شكل من الموجود',
  round_not_found: 'الجولة انتهت، ابدأ جولة جديدة',
  name_taken: 'هذا الاسم مسجّل من جهاز ثاني. إذا هو اسمك قول لمعلمك.',
  bad_name: 'اكتب اسمك الأول واسم العائلة بالعربي',
  comp_paused: 'التحدي متوقف من المعلم، يرجع قريب.',
  bad_code: 'رمز المشاركة غير صحيح',
  duplicate_question: 'هذا السؤال موجود في البنك، لا يمكن تكراره',
  invalid_code: 'الرمز غير صحيح، تأكد منه وحاول مرة أخرى',
  too_many: 'محاولات كثيرة، انتظر عشر دقائق وحاول مرة ثانية',
  invalid_session: 'انتهت الجلسة، أدخل الرمز من جديد',
  del_pending: 'حسابك بينحذف',
  already_played_today: 'أنهيت جولتك الرسمية اليوم، عد غداً',
  official_not_open: 'الجولة الرسمية غير متاحة الآن',
  no_competition: 'ما فيه تحدي لصفك الحين',
  not_enough_questions: 'لا توجد أسئلة متاحة كافية بعد، أخبر المعلم/ـة',
  forbidden: 'غير مسموح بهذا الإجراء',
  wrong_position: 'تعذّر تسجيل الإجابة، أعد المحاولة',
  invalid_join: 'رابط التسجيل غير صالح أو مغلق، اطلب رابطاً جديداً من المعلم/ـة',
  bad_name: 'اكتب الاسم الثلاثي بشكل صحيح',
  bad_no: 'اكتب رقم الطالب',
  already_registered: 'هذا الرقم مسجل مسبقاً في الصف، اطلب رمزك من المعلم/ـة',
  class_full: 'الصف ممتلئ',
  no_mistakes: 'لا توجد أخطاء لتتدرّب عليها، أحسنت! 👏',
  no_match_today: 'لا توجد لك مواجهة اليوم في التصفيات',
  adm_view: 'وضع المشاهدة 👁 اضغط «🛠 تفعيل الدعم» فوق عشان تعدّل',
  not_admin: 'هذي الصفحة للمشرف بس'
};
function errMsg(e){
  const m = (e && e.message) || String(e);
  if (/[\u0600-\u06FF]/.test(m)) return m;
  for (const k in ERR) if (m.includes(k)) return ERR[k];
  if (/Invalid login/i.test(m)) return 'البريد أو كلمة المرور غير صحيحة';
  if (/already registered/i.test(m)) return 'هذا البريد مسجّل مسبقاً، سجّل الدخول';
  if (/Password should/i.test(m)) return 'كلمة المرور قصيرة (6 أحرف على الأقل)';
  if (/Email not confirmed/i.test(m)) return 'فعّل بريدك الإلكتروني من الرسالة المرسلة إليك أولاً';
  if (/Failed to fetch|NetworkError/i.test(m)) return 'تعذّر الاتصال، تحقق من الإنترنت';
  return 'حدث خطأ، حاول مرة أخرى';
}
async function rpc(name, args){ const { data, error } = await sb.rpc(name, args); if (error) throw error; if (data && typeof data === 'object' && data._err) throw { message: data._err }; return data; }
let toastTimer;
function toast(m){ $toast.textContent = m; $toast.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $toast.classList.remove('show'), 2800); }
const ICON = {
  home:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  layers:'<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7"/><path d="M12 17h.01"/>',
  chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  gear:'<path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  trophy:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  play:'<path d="M7 4l13 8-13 8V4z"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  upload:'<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  download:'<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
  check:'<path d="M5 12l5 5 9-10"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>',
  logout:'<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 15c2.5.6 4 2.2 4 5"/>',
  clock:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>',
  print:'<path d="M7 9V3h10v6M6 18H4v-7h16v7h-2M7 14h10v7H7z"/>',
  back:'<path d="M9 5l7 7-7 7"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  refresh:'<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/>',
  edit:'<path d="M4 20h4L19 9l-4-4L4 16v4z"/>',
  flag:'<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
  eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  send:'<path d="M21 3L3 10.5l7 2.5 2.5 7L21 3z"/><path d="M10 13l5-5"/>',
  more:'<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',
  circle:'<circle cx="12" cy="12" r="9"/>',
  checkc:'<circle cx="12" cy="12" r="9" fill="currentColor" stroke="none"/><path d="M8 12.5l2.8 2.8L16.5 9.5" stroke="#fff"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  fx:'<path d="M4 20L14 10"/><path d="M14 10l2-2"/><path d="M17 3v3M15.5 4.5h3M20 9v2M19 10h2M10 3v2M9 4h2"/>',
  sound:'<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  mute:'<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/>',
  image:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
  archive:'<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10h14V9M10 13h4"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  grip:'<path d="M5 8h14M5 12h14M5 16h14"/>',
  share:'<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>',
  star:'<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9L12 3z"/>'
};
const ic = n => '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + ICON[n] + '</svg>';
const LOGO = '<div class="logo" aria-hidden="true"><img src="icon-512.png?i=11" alt=""></div>';
const LETTERS = ['أ','ب','ج','د'];
const SHAPES = ['▲','◆','●','■'];
function setTheme(t){ document.body.dataset.theme = t || 'mid'; }
function fmtDate(s){
  try { return new Date(s + 'T00:00:00').toLocaleDateString('ar-KW-u-nu-latn', { day: 'numeric', month: 'long' }); } catch(e){ return s; }
}
function todayKW(){ return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kuwait' }); }
function addDays(s, n){ const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function phaseOf(c){
  if (!c) return 'none';
  const t = todayKW();
  if (t < c.start_date) return 'upcoming';
  if (t <= c.points_end_date) return 'points';
  if (t <= c.end_date) return 'knockout';
  return 'finished';
}
const PHASE_AR = { none: 'ما فيه تحدي', upcoming: 'لم تبدأ بعد', points: 'جمع النقاط', knockout: 'التصفيات', finished: 'انتهت' };

/* ---------- modal + actions ---------- */
const MODAL_OPENER = [];
function modal(html){
  const el = document.createElement('div');
  el.className = 'modal-back';
  el.innerHTML = '<div class="modal" role="dialog" aria-modal="true" tabindex="-1">' + html + '</div>';
  el.addEventListener('click', e => { if (e.target === el) el.remove(); });
  el._opener = document.activeElement;
  document.body.appendChild(el);
  if (!el.querySelector('[data-act="close-modal"],.aw-rh') && (el.querySelector('input,textarea,select') || el.querySelector('.modal').scrollHeight > 560)) { const x = document.createElement('button'); x.type = 'button'; x.className = 'modal-x'; x.dataset.act = 'close-modal'; x.setAttribute('aria-label', 'إغلاق'); x.innerHTML = ic('x'); el.querySelector('.modal').prepend(x); }
  const mo = el.querySelector('.modal'), h = mo.querySelector('h3,.sheet-t'); if (h) { h.id = h.id || 'mh' + Date.now(); mo.setAttribute('aria-labelledby', h.id); }
  setTimeout(() => { if (document.contains(el) && !el.contains(document.activeElement)) mo.focus({ preventScroll: true }); }, 30);
  /* give focus back to whatever opened the modal once it is gone */
  new MutationObserver((_, ob) => { if (!document.contains(el)) { ob.disconnect(); const o = el._opener; if (o && document.contains(o) && !document.querySelector('.modal-back')) try { o.focus({ preventScroll: true }); } catch(e){} } }).observe(document.body, { childList: true });
  return el;
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (document.querySelector('.dlg-back')) return; const m = [...document.querySelectorAll('.modal-back')].pop(); if (m) { e.preventDefault(); m.remove(); } return; }
  /* non-button elements that act like buttons (cards, rows) work with Enter / Space */
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-act][role="button"]:not(button):not(a)')) { e.preventDefault(); e.target.click(); }
  /* keep Tab inside the open dialog */
  if (e.key === 'Tab') { const m = [...document.querySelectorAll('.dlg-back,.modal-back')].pop(); if (!m) return;
    const f = [...m.querySelectorAll('button:not([disabled]),[href],input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])')].filter(x => x.offsetParent !== null); if (!f.length) return;
    const a = f[0], z = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === a || !m.contains(document.activeElement))) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && (document.activeElement === z || !m.contains(document.activeElement))) { e.preventDefault(); a.focus(); } }
});
const closeModals = () => document.querySelectorAll('.modal-back').forEach(m => m.remove());
/* in-app dialogs (replace the browser's confirm / prompt) */
function ask(msg, o){
  o = o || {};
  return new Promise(res => {
    const danger = o.danger != null ? o.danger : /حذف|إنهاء|الخروج/.test(msg);
    const el = document.createElement('div'); el.className = 'dlg-back';
    el.innerHTML = `<div class="dlg${o.cls ? ' ' + o.cls : ''}" role="alertdialog" aria-modal="true"><div class="dlg-b">${o.title ? `<b>${esc(o.title)}</b>` : ''}<p>${esc(msg).replace(/\n/g, '<br>')}</p>${o.html || ''}` +
      (o.input != null ? `<input class="dlg-in" ${o.readonly ? 'readonly' : ''} ${o.email ? 'type="email" name="email" autocomplete="email" inputmode="email" autocapitalize="off" autocorrect="off" spellcheck="false"' : ''} dir="${o.dir || 'auto'}" value="${esc(o.input)}" placeholder="${esc(o.placeholder || '')}">` : '') +
      `</div><div class="dlg-a">${o.alert ? '' : `<button type="button" data-r="0">${esc(o.cancel || 'إلغاء')}</button>`}<button type="button" data-r="1" class="${danger ? 'dng' : 'pri'}">${esc(o.ok || (danger ? (/حذف/.test(msg) ? 'حذف' : 'متابعة') : 'متابعة'))}</button></div></div>`;
    const inp = el.querySelector('.dlg-in'), ok = el.querySelector('[data-r="1"]');
    const need = o.require;
    if (need) { ok.disabled = true; inp.addEventListener('input', () => { ok.disabled = inp.value.trim() !== need; }); }
    let done = v => { el.classList.add('out'); setTimeout(() => el.remove(), 160); res(v); };
    el.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) done(b.dataset.r === '1' ? (inp && !o.readonly ? inp.value : true) : (inp && !o.readonly ? null : false)); else if (e.target === el && !o.alert) done(inp && !o.readonly ? null : false); });
    if (inp) inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !ok.disabled) ok.click(); });
    document.body.appendChild(el);
    const opener = document.activeElement;
    el.addEventListener('keydown', e => { if (e.key === 'Escape' && !o.alert) { e.stopPropagation(); done(inp && !o.readonly ? null : false); } });
    const done0 = done; done = v => { done0(v); if (opener && opener.focus && document.contains(opener)) try { opener.focus(); } catch(_){} };
    setTimeout(() => { if (inp) { inp.focus(); if (o.readonly) inp.select(); } else (o.safe ? el.querySelector('[data-r="0"]') || ok : ok).focus(); }, 60);
  });
}
const copyBox = (v, title) => ask('اضغط مطولاً على الرابط لنسخه', { title: title || 'نسخ', input: v, readonly: true, alert: true, ok: 'تم', dir: 'ltr' });
const ACTS = {};
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]');
  if (!t) return;
  const fn = ACTS[t.dataset.act];
  if (fn) { e.preventDefault(); fn(t, e); }
});
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-form]');
  if (!f) return;
  e.preventDefault();
  const fn = ACTS[f.dataset.form];
  if (fn) fn(f, e);
});
document.addEventListener('change', e => {
  const t = e.target.closest('[data-change]');
  if (!t) return;
  const fn = ACTS[t.dataset.change];
  if (fn) fn(t, e);
});
ACTS['close-modal'] = () => closeModals();

/* ======================================================
   STUDENT
   ====================================================== */
const S = { token: LS.get('mc_token') || (() => { try { return sessionStorage.getItem('mc_token'); } catch(e){ return null; } })(), home: null, cur: null, locked: false, timer: null };

function studentLogin(){
  stopTimer(); document.body.classList.remove('ar-lock'); /* v836: leaving the islands screen (sign out) unlocks the page so the login doesn't sit shifted up */ requestAnimationFrame(() => window.scrollTo(0, 0));
  const th = ['kids', 'mid', 'uni'].includes(LS.get('mc_theme')) ? LS.get('mc_theme') : 'mid';
  setTheme(th);
  document.body.classList.remove('wide');
  $app.innerHTML = '<div class="sh sl sl-red pv-' + th + '">' +
    '<div class="hero sl-hero lg-rays"><img class="lg" src="img/intro-a.webp?v=1" decoding="sync" alt="60s" draggable="false"><img class="lg-wm" src="img/wordmark2.webp?v=1" decoding="sync" alt="تحدي الستين" draggable="false"></div>' +
    '<div class="pad col">' + profPicker() +
    /* v673 (Khalid «اي»): most App Store installs have no teacher, so «العب الحين» comes first; the code boxes open from «عندي رمز من معلمي» */
    '<div class="col sl1 sl2">' + (profs().length ? '<b class="sl1-q">لاعب جديد؟</b>' : '') +
    '<button class="btn sl-solo sl-solo2" data-act="solo-go">العب الحين<small>تحدَّ طلاب الكويت</small></button>' +
    '<button class="btn sl-hc" data-act="sl-code"' + (S.preCode ? ' hidden' : '') + '>🔑 عندي رمز من معلمي</button>' +
    '<div class="col sl-code"' + (S.preCode ? '' : ' hidden') + '><b class="sl1-q">اكتب رمزك</b>' +
    '<div class="code-wrap"><div class="code-boxes">' + '<div class="code-box"></div>'.repeat(6) + '</div>' +
    '<input class="code-input" id="code" inputmode="latin" autocomplete="off" autocapitalize="characters" maxlength="20" aria-label="رمز الدخول"></div>' +
    '<div id="lerr"></div>' +
    '<button class="btn sl1-go" data-act="s-login">دخول</button><p class="sl1-h">الرمز عند معلمك، أو في رسالة الواتساب</p></div></div>' +
    '<div class="center sl-t"><button class="sl1-t" data-act="go-teacher">🍎 أنا معلم؟ <b>ادخل من هنا</b></button></div></div></div>';
  const inp = document.getElementById('code');
  const paint = v => $app.querySelectorAll('.code-box').forEach((el, i) => { el.textContent = v[i] || ''; el.classList.toggle('on', i === Math.min(v.length, 5)); });
  inp.addEventListener('input', () => {
    inp.value = normCode(inp.value).slice(0, 6);
    paint(inp.value);
    if (inp.value.length === 6) ACTS['s-login']();
  });
  paint('');
  inp.addEventListener('paste', e => { const t = (e.clipboardData || window.clipboardData || { getData: () => '' }).getData('text'); if (!t) return; e.preventDefault(); S.fill(t); });
  S.fill = v => { const m = String(v || '').match(/#\/[jc]\/([A-Za-z0-9]+)/); inp.value = normCode(m ? m[1] : v).slice(0, 6); paint(inp.value); if (inp.value.length === 6) ACTS['s-login'](); };
  if (S.preCode) { const c = S.preCode; S.preCode = null; setTimeout(() => S.fill(c), 50); }
}
ACTS['sl-code'] = t => { const c = $app.querySelector('.sl-code'), i = document.getElementById('code'); if (!c) return; c.hidden = false; t.hidden = true; if (i) i.focus(); };
ACTS['s-paste'] = async () => {
  try { const t = await navigator.clipboard.readText(); if (!t) return toast('لا يوجد رمز منسوخ'); S.fill(t); }
  catch(e){ const v = await ask('الصق الرمز هنا', { input: '', placeholder: 'الرمز', dir: 'ltr', ok: 'دخول', danger: false }); if (v) S.fill(v); }
};
ACTS['go-teacher'] = () => { location.hash = '#/t'; };
ACTS['go-student'] = () => { location.hash = '#/s'; };
ACTS['s-login'] = async () => {
  const inp = document.getElementById('code');
  const box = document.getElementById('lerr');
  if (!inp || inp.value.length < 6) { box.innerHTML = '<div class="err">اكتب الرمز كاملاً (6 خانات)</div>'; return; }
  if (S.logging === inp.value) return;
  box.innerHTML = '';
  const code = normCode(inp.value), btn = $app.querySelector('[data-act="s-login"]'), lbl = btn && btn.textContent;
  S.logging = code; if (btn) { btn.setAttribute('aria-busy', 'true'); btn.textContent = 'جارٍ التحقق…'; }
  try {
    let info = null; try { info = await rpc('class_join_info', { p_join: code }); } catch(_){}
    if (!document.getElementById('code')) return;
    if (info) { location.hash = '#/j/' + code; return; }
    const r = await rpc('student_login', { p_code: code });
    if (!document.getElementById('code')) return; // left the login screen meanwhile
    profAdd({ token: r.token, name: r.student && r.student.name, cls: r.class && r.class.name, code, solo: !r.class });
    loadHome();
  } catch(e){ const b2 = document.getElementById('lerr'); if (b2) b2.innerHTML = '<div class="err" role="alert">' + esc(errMsg(e)) + '</div>'; }
  finally { S.logging = null; if (btn && document.contains(btn)) { btn.removeAttribute('aria-busy'); btn.textContent = lbl; } }
};
/* ===== v666 «العب بدون رمز» (Khalid «نفذ» 2026-11-29): a student with no class plays the arena only.
   Steps: boy/girl → character → district → v679: automatic name «beat ###» from the server, no name step → arena. Server: sql/solo_play.sql (solo_signup, solo_me). */
const SO_W = { b: ['صقر','شاهين','فهد','مشاري','نواف','مشعل','غانم','ماجد','خالد','علي','سالم','مصعب','محمد','عبدالله','فيصل','يوسف','حمد','بدر','طلال','ناصر'], g: ['دانة','لولوة','ريم','موزة','حصة','سبيكة','منيرة','فرح','نورة','فاطمة','مريم','شيخة','العنود','دلال','سارة','لطيفة','هيا','جود','روان','شهد'], x: ['البحر','الديرة','الفريج','السيف','البر','الدقيقة','الدانة','الخليج'] };
const SO_D = ['العاصمة', 'حولي', 'الفروانية', 'الجهراء', 'الأحمدي', 'مبارك الكبير'];
const SO = { st: 1, g: 'b', av: 'sb1', d: '', nk: '', gr: 0 };
const SO_GR = [[6, 'سادس'], [7, 'سابع'], [8, 'ثامن'], [9, 'تاسع']];
const soRoll = () => { const l = SO_W[SO.g]; SO.nk = l[Math.floor(Math.random() * l.length)]; };
function soStep(n){ SO.st = n; stopTimer(); document.body.classList.remove('wide');
  const dots = '', back = '<button class="so-back" data-act="so-back" aria-label="رجوع">' + ic('back') + '</button>';
  let b = '';
  if (n === 2) b = '<h2>أنت في أي صف؟</h2><p class="so-sub">الأسئلة تجيك من منهج صفك</p><div class="so-g2 so-grs">' + SO_GR.map(x => '<button class="so-t so-gr' + (SO.gr === x[0] ? ' on' : '') + '" data-act="so-gr" data-v="' + x[0] + '"><span class="so-grn">' + x[0] + '</span><b>' + x[1] + '</b></button>').join('') + '</div>';
  if (n === 1) b = '<h2>اختر شخصيتك</h2><div class="so-g3 so-g12">' + ['sb1'].concat(AV_WB, ['sg1'], AV_WG).map(k => '<button class="so-t so-av' + (SO.av === k ? ' on' : '') + '" data-act="so-av" data-v="' + k + '">' + avI(k) + '</button>').join('') + '</div><p class="so-sub">اسمك يطلع تلقائي، مثل <b dir="ltr">beat 412</b></p><div id="so-err"></div><button class="btn so-go" data-act="so-go"' + (SO.av ? '' : ' disabled') + '>يلا نلعب</button>'; /* v826 (Khalid): signup = character only; grade is asked when entering المناهج, no district */
  if (n === 3) b = '<h2>منطقتك التعليمية</h2><p class="so-sub">عشان تنافس أبطال منطقتك</p><div class="so-g2">' + SO_D.map(d => '<button class="so-t so-d' + (SO.d === d ? ' on' : '') + '" data-act="so-d" data-v="' + esc(d) + '"><b>' + esc(d) + '</b></button>').join('') + '</div><p class="so-sub">اسمك يطلع تلقائي، مثل <b dir="ltr">beat 412</b></p><div id="so-err"></div><button class="btn so-go" data-act="so-go"' + (SO.d ? '' : ' disabled') + '>يلا نلعب</button>';
  $app.innerHTML = '<div class="sh pvx so">' + back + dots + b + '</div>'; scrollTo(0, 0); }
function soNotKw(){ $app.innerHTML = '<div class="sh pvx so so-kw"><button class="so-back" data-act="so-back0" aria-label="رجوع">' + ic('back') + '</button><div class="so-kwb"><span>🇰🇼</span><b>اللعب بدون رمز متاح داخل الكويت</b><p class="so-sub">عندك رمز من معلمك؟ اكتبه وادخل من أي مكان.</p></div><button class="btn" data-act="so-back0">عندي رمز</button></div>'; }
/* v813 (Khalid «ضيف» 2026-11-30): «العب الحين» offers the last solo player of this device instead of making a new one every time */
function soLast(){ const p = profs().find(x => x.solo); if (p) return p; try { const l = JSON.parse(LS.get('mc_solo_last') || 'null'); return l && l.token ? l : null; } catch(e){ return null; } }
ACTS['solo-new'] = () => { closeModals(); Object.assign(SO, { g: 'b', av: '', d: '', nk: '', gr: 0 }); soStep(1); };
ACTS['solo-cont'] = () => { const l = soLast(); closeModals(); if (!l) return ACTS['solo-new'](); profAdd({ token: l.token, name: l.name, cls: '', code: l.code, solo: true }); loadHome(); };
/* v813 (Khalid «اي» 2026-11-30): on iPhone/iPad, playing without a code is for the App Store app only (a Safari page loses the account when its data is cleared). Entering with a teacher code still works in any browser. */
const soWebIOS = () => !isApp() && /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) && ('ontouchend' in document);
const SO_STORE = '<a class="btn so-store" href="https://apps.apple.com/app/id6837764184" target="_blank" rel="noopener">نزّل التطبيق</a>';
ACTS['solo-go'] = () => { const l = soLast();
  if (soWebIOS()) return modal(l ? '<h3 class="sheet-t">تكمل بحسابك؟</h3><p class="so-sub">آخر لاعب على هذا الجهاز: <b dir="ltr">' + esc(l.name || '') + '</b>. نزّل التطبيق واكتب رمزك فيه عشان ما يضيع حسابك.</p><button class="btn" data-act="solo-cont">أكمل بحسابي</button><a class="btn ghost so-store" href="https://apps.apple.com/app/id6837764184" target="_blank" rel="noopener">نزّل التطبيق</a>'
    : '<h3 class="sheet-t">العب من التطبيق</h3><p class="so-sub">اللعب بدون رمز من التطبيق، عشان درجتك ونقاطك ما تضيع. عندك رمز من معلمك؟ اكتبه هني وادخل.</p>' + SO_STORE + '<button class="btn ghost" data-act="close-modal">عندي رمز</button>');
  if (!l) return ACTS['solo-new']();
  modal('<h3 class="sheet-t">تكمل بحسابك؟</h3><p class="so-sub">آخر لاعب على هذا الجهاز: <b dir="ltr">' + esc(l.name || '') + '</b>، بنفس مستواه ونقاطه.</p><button class="btn" data-act="solo-cont">أكمل بحسابي</button><button class="btn ghost" data-act="solo-new">لاعب جديد</button>'); };
ACTS['so-back'] = () => SO.st > 1 ? soStep(SO.st - 1) : studentLogin();
ACTS['so-back0'] = () => studentLogin();
ACTS['so-g'] = t => { if (SO.g !== t.dataset.v || !SO.nk) { SO.g = t.dataset.v; SO.av = SO.g === 'g' ? 'sg1' : 'sb1'; SO.nk = ''; soRoll(); } soStep(2); };
ACTS['so-av'] = t => { SO.av = t.dataset.v; SO.g = SO.av[1] === 'g' ? 'g' : 'b'; $app.querySelectorAll('.so-av').forEach(b => b.classList.toggle('on', b === t)); const g = $app.querySelector('.so-go'); if (g) g.disabled = false; };
ACTS['so-gr'] = t => { SO.gr = +t.dataset.v; $app.querySelectorAll('.so-gr').forEach(b => b.classList.toggle('on', b === t)); setTimeout(() => soStep(3), 220); };
ACTS['so-d'] = t => { SO.d = t.dataset.v; $app.querySelectorAll('.so-d').forEach(b => b.classList.toggle('on', b === t)); const g = $app.querySelector('.so-go'); if (g) g.disabled = false; };
ACTS['so-nm'] = t => { SO.nk = t.dataset.v; $app.querySelectorAll('.so-nm').forEach(b => b.classList.toggle('on', b === t)); const b = document.getElementById('so-nk'); if (b) b.innerHTML = esc(SO.nk) + ' <i>###</i>'; };
ACTS['so-go'] = async t => { if (t.disabled || !SO.av) return; t.disabled = true; const lbl = t.textContent; t.textContent = 'لحظة…';
  try { const r = await rpc('solo_signup', { p_gender: SO.g === 'g' ? 'f' : 'm', p_avatar: SO.av, p_district: SO.d || null, p_nick: 'beat', p_device: devId(), p_grade: SO.gr || null });
    if (r && r._err === 'not_kw') return soNotKw();
    if (r && r._err) throw new Error(r._err);
    profAdd({ token: r.token, name: r.nick, cls: '', code: r.code, solo: true }); LS.set('mc_solo_new_' + r.student.id, '1');
    loadHome();
  } catch(e){ t.disabled = false; t.textContent = lbl; const b = document.getElementById('so-err'); if (b) b.innerHTML = '<div class="err" role="alert">' + esc(errMsg(e)) + '</div>'; } };
async function soloLoad(){ stopTimer(); document.body.classList.remove('wide'); setTheme('mid');
  if (!S.home || !S.home.solo || S.home.tok !== S.token) $app.innerHTML = '<div class="spin"></div>';
  let r; try { r = await rpc('solo_me', { p_token: S.token }); }
  catch(e){ if (String(e.message || '').includes('invalid_session')) { try { const l = JSON.parse(LS.get('mc_solo_last') || 'null'); if (l && l.token === S.token) LS.del('mc_solo_last'); } catch(e2){} profSave(profs().filter(p => p.token !== S.token)); LS.del('mc_token'); S.token = null; return studentLogin(); }
    if (String(e.message || '').includes('del_pending')) return delPending();
    $app.innerHTML = '<div class="pad col"><div class="err">' + esc(errMsg(e)) + '</div><button class="btn" data-act="s-reload">إعادة المحاولة</button></div>'; return; }
  if (r && !r.solo) { const a = profs(), p = a.find(x => x.token === S.token); if (p) { delete p.solo; profSave(a); } S.solo = false; return loadHome(); } /* joined a class meanwhile */
  S.home = { solo: true, tok: S.token, me: r, student: { id: r.id, name: r.nick || r.name, avatar: r.avatar, gender: r.gender }, class: null, phase: 'none' };
  { const a = profs(), i = a.findIndex(p => p.token === S.token); if (i >= 0) { a[i].name = r.nick || r.name; a[i].code = r.code; profSave(a); } LS.set('mc_code', r.code); }
  LB.t = 'ar'; arHome(); }
function soloMe(){ const m = (S.home && S.home.me) || {}, h = AR.h || {}, l = h.lvl || {};
  sPage('me', '<div class="s-pgc so-me"><div class="so-meh"><button class="s-me-av em" data-act="s-av" aria-label="اختر شخصيتك">' + (S.home.student.avatar ? avI(S.home.student.avatar) : '🙂') + '<span class="s-av-ed">✏️</span></button><b>' + esc(m.nick || m.name || '') + '</b><small>' + esc(m.district || '') + '</small></div>' +
    '<div class="so-rows"><div><span>رمزك</span><b dir="ltr">' + esc(m.code || '') + '</b><button class="so-cp" data-act="copy" data-v="' + esc(m.code || '') + '">نسخ</button></div><div><span>درجتك</span><b>' + (l.n || 1) + '</b></div><button class="so-grrow" data-act="so-dch"><span>منطقتك</span><b>' + esc(m.district || 'اختر') + '</b><span class="set-chev">' + ic('back') + '</span></button><button class="so-grrow" data-act="so-grch"><span>صفّك</span><b>' + (m.grade ? (SO_GR.find(x => x[0] === m.grade) || [0, m.grade])[1] : 'اختر') + '</b><span class="set-chev">' + ic('back') + '</span></button></div>' +
    '<p class="so-sub">صوّر رمزك. لو غيّرت جوالك تدخل فيه بنفس درجتك.</p>' +
    '<div class="s-me-l">' + [['s-sound-tab', ic('fx'), 'المؤثرات', FX.on()], ['s-music-tab', ic('sound'), 'الموسيقى', MU.on()], ['s-switch', ic('refresh'), 'غيّر اللاعب']].map(o => '<button data-act="' + o[0] + '"><i>' + o[1] + '</i><span class="grow">' + o[2] + '</span>' + (o.length > 3 ? '<em class="sw' + (o[3] ? ' on' : '') + '"></em>' : '<span class="set-chev">' + ic('back') + '</span>') + '</button>').join('') + '</div>' +
    '<div class="s-me-x"><button class="btn ghost s-me-out" data-act="s-logout-ask">' + ic('logout') + ' تسجيل الخروج</button><button class="btn s-del" data-act="s-del-me">' + ic('trash') + ' حذف حسابي</button></div></div>'); }
ACTS['so-grch'] = () => { const m = (S.home && S.home.me) || {};
  modal('<h3 class="sheet-t">أنت في أي صف؟</h3><p class="so-sub">الأسئلة تجيك من منهج صفك</p><div class="so-g2 so-grs">' + SO_GR.map(x => '<button class="so-t so-gr' + (m.grade === x[0] ? ' on' : '') + '" data-act="so-grset" data-v="' + x[0] + '"><span class="so-grn">' + x[0] + '</span><b>' + x[1] + '</b></button>').join('') + '</div>'); };
ACTS['so-dch'] = () => { const m = (S.home && S.home.me) || {};
  modal('<h3 class="sheet-t">منطقتك التعليمية</h3><p class="so-sub">تنافس أبطال منطقتك في المراكز</p><div class="so-g2">' + SO_D.map(d => '<button class="so-t so-d' + (m.district === d ? ' on' : '') + '" data-act="so-dset" data-v="' + esc(d) + '"><b>' + esc(d) + '</b></button>').join('') + '</div>'); };
ACTS['so-dset'] = async t => { const d = t.dataset.v; try { await rpc('solo_set_district', { p_token: S.token, p_district: d }); if (S.home && S.home.me) S.home.me.district = d; closeModals(); AR.h = null; soloMe(); toast('تم ✓'); } catch(e){ toast(errMsg(e)); } };
ACTS['so-grset'] = async t => { const g = +t.dataset.v; try { await rpc('solo_set_grade', { p_token: S.token, p_grade: g }); if (S.home && S.home.me) S.home.me.grade = g; closeModals(); AR.h = null; soloMe(); toast('تم ✓'); } catch(e){ toast(errMsg(e)); } };
/* after the first round: show the personal code once (it is the only way back to this account) */
function soloCodeAfter(){ const m = S.home && S.home.me; if (!m || !LS.get('mc_solo_new_' + m.id)) return; LS.del('mc_solo_new_' + m.id);
  setTimeout(() => modal('<h3 class="sheet-t">🔑 هذا مفتاح حسابك</h3><p class="so-sub">درجتك ونقاطك محفوظة فيه. لو غيّرت جوالك أو مسحت التطبيق، تكتبه وترجع بنفس درجتك.</p><div class="so-code" dir="ltr">' + esc(m.code) + '</div><p class="so-sub">صوّر الشاشة أو انسخه واحفظه بالملاحظات.</p><button class="btn" data-act="copy" data-v="' + esc(m.code) + '">📋 انسخه واحفظه</button><button class="btn ghost" data-act="close-modal">تم</button>'), 1800); }
/* several students on one device: «مين يلعب؟» */
function profs(){ try { return JSON.parse(LS.get('mc_profiles') || '[]').filter(p => p && p.token); } catch(e){ return []; } }
function profSave(a){ LS.set('mc_profiles', JSON.stringify(a.slice(0, 8))); }
function profAdd(p){ const a = profs().filter(x => x.token !== p.token && !(p.code && x.code === p.code)); a.unshift(p); profSave(a); S.token = p.token; LS.set('mc_token', p.token); if (p.code) LS.set('mc_code', p.code); }
function devId(){ let d = LS.get('mc_dev'); if (!d) { d = Math.random().toString(36).slice(2) + Date.now().toString(36); LS.set('mc_dev', d); } return d; }
const nmKey = s => String(s || '').replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
/* v340: the same student in several classes (several teachers) = one person */
function profSame(name){ const k = nmKey(name); return profs().filter(p => k && nmKey(p.name) === k); }
function profPicker(){
  const seen = {}, a = [];
  profs().forEach(p => { const k = nmKey(p.name) || p.token; if (seen[k]) { if (p.cls) seen[k].cls = (seen[k].cls ? seen[k].cls + ' · ' : '') + p.cls; return; } seen[k] = Object.assign({}, p); a.push(seen[k]); });
  if (!a.length) return '';
  return '<div class="card col who-pick"><b style="font-size:20px">مين يلعب؟</b>' + a.map(p =>
    '<button class="who-b" data-act="s-pick" data-t="' + esc(p.token) + '"><span class="av">' + esc(String(p.name || '؟').trim().charAt(0)) + '</span><span class="grow"><b>' + esc(p.name || 'طالب') + '</b><small>' + esc(p.cls || '') + '</small></span><span aria-hidden="true">‹</span></button>').join('') + '</div>';
}
ACTS['s-pick'] = t => { const p = profs().find(x => x.token === t.dataset.t); if (!p) return; S.token = p.token; LS.set('mc_token', p.token); if (p.code) LS.set('mc_code', p.code); loadHome(); };
ACTS['s-switch'] = () => { closeModals(); LS.del('mc_token'); S.token = null; S.home = null; studentLogin(); };
ACTS['s-logout'] = () => { try { const me = profs().find(p => p.token === S.token); if (me && me.solo) LS.set('mc_solo_last', JSON.stringify({ token: me.token, name: me.name, code: me.code })); } catch(e){} profSave(profs().filter(p => p.token !== S.token)); LS.del('mc_token'); try { sessionStorage.removeItem('mc_token'); } catch(e){} S.token = null; S.home = null; studentLogin(); };

/* v184 stage «tone» from the class name (Kuwait: 1–5 primary, 6–9 intermediate, 10–12 secondary): font size + celebration length */
function qPer(cls){ const c = ((typeof CL !== 'undefined' && CL.classes) || []).find(x => x.name === cls); return (c ? c.stage === 'primary' : stageOf(cls) === 'p') ? 3 : 4; }
/* stages the teacher teaches (account → المرحلة), as class.stage keys */
function myStages(){ const K = ['primary', 'middle', 'secondary', 'university'], A = ['ابتدائي', 'متوسط', 'ثانوي', 'جامعة']; return String(SG('prof_stage') || '').split('|').map(v => K[A.indexOf(v)]).filter(Boolean); }
function stOpts(all){ const m = myStages(); return m.length && !NC.allSt ? all.filter(x => m.includes(x[0])) : all; }
/* a class in a stage the teacher hasn't listed → add it to his profile, so next time only his stages show */
function learnStage(st){ const A = { primary: 'ابتدائي', middle: 'متوسط', secondary: 'ثانوي', university: 'جامعة' }; if (!A[st] || myStages().includes(st)) return; const cur = String(SG('prof_stage') || '').split('|').filter(Boolean); cur.push(A[st]); saveSettings({ prof_stage: cur.join('|') }); }
function defStage(name){ const m = myStages(), g = { p: 'primary', m: 'middle', s: 'secondary' }[stageOf(name)]; if (m.length === 1) return m[0]; return !m.length || m.includes(g) ? g : m[0]; }
function stageOf(name){
  const t = String(name || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  let g = Number((t.match(/\d+/) || [])[0]) || 0;
  if (!g) { const W = ['الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع','الثامن','التاسع','العاشر','الحادي عشر','الثاني عشر']; for (let i = W.length - 1; i >= 0; i--) if (t.indexOf(W[i]) >= 0) { g = i + 1; break; } }
  return !g ? 'm' : g <= 5 ? 'p' : g <= 9 ? 'm' : 's';
}
/* v457: account deletion requested → locked screen with 14-day undo */
async function delPending(){ let d = null; try { d = await rpc('student_delete_status', { p_token: S.token }); } catch(e){}
  const u = d && d.until ? new Date(d.until).toLocaleDateString('ar-KW-u-nu-latn', { day: 'numeric', month: 'long' }) : '';
  $app.innerHTML = '<div class="sh pvx s-delp"><div class="s-delp-i">🗑️</div><h2>حسابك بينحذف</h2><p>' + (u ? 'ينحذف نهائياً يوم ' + esc(u) + '.' : 'ينحذف نهائياً بعد 14 يوم.') + '<br>تقدر تتراجع قبلها.</p>' +
    '<button class="btn" data-act="s-del-undo">تراجع عن الحذف</button><button class="btn ghost" data-act="s-logout">خروج</button></div>'; }
ACTS['s-del-undo'] = async t => { t.disabled = true; try { await rpc('student_delete_cancel', { p_token: S.token }); toast('رجع حسابك 👍'); loadHome(); } catch(e){ t.disabled = false; toast(errMsg(e)); } };
function arPre(){ if (AR.pre) return; AR.pre = 1; AR.imgs = AR.imgs || {};
  /* v704 (Khalid: islands appear late): preload the SAME files the orbit renders (k2.webp?v=4 + their moving parts), so they come from memory at once */
  const add = (k, src) => { if (AR.imgs[k]) return; const im = new Image(); im.alt = ''; im.draggable = false; im.dataset.k = k; im.src = src; if (im.decode) im.decode().catch(() => {}); AR.imgs[k] = im; };
  Object.values(AR_IMG).forEach(k => { if (typeof ISL_FX !== 'undefined' && ISL_FX[k]) { add(k + '2', 'img/ar/' + k + '2.webp?v=4'); (ISL_FX[k][1].match(/src="[^"]+"/g) || []).forEach(m => { const u = m.slice(5, -1); if (!AR.imgs['u:' + u]) { const im = new Image(); im.src = u; if (im.decode) im.decode().catch(() => {}); AR.imgs['u:' + u] = im; } }); } else add(k, 'img/ar/' + k + '.webp?v=2'); }); }
try { if (typeof requestIdleCallback === 'function') requestIdleCallback(() => { try { arPre(); } catch (e) {} }, { timeout: 1500 }); else setTimeout(() => { try { arPre(); } catch (e) {} }, 600); } catch (e) {}
async function loadHome(){ try { arPre(); } catch(e){}
  { const pr = profs().find(p => p.token === S.token); S.solo = !!(pr && pr.solo); if (S.solo) return soloLoad(); }
  stopTimer(); S.gen = (S.gen || 0) + 1; clearTimeout(S.nextT); S.cur = null;
  document.body.classList.remove('wide');
  $app.innerHTML = '<div class="spin"></div>';
  try { S.home = await rpc('student_home', { p_token: S.token }); }
  catch(e){
    if (String(e.message || '').includes('invalid_session')) { try { const l = JSON.parse(LS.get('mc_solo_last') || 'null'); if (l && l.token === S.token) LS.del('mc_solo_last'); } catch(e2){} profSave(profs().filter(p => p.token !== S.token)); LS.del('mc_token'); S.token = null; return studentLogin(); }
    if (String(e.message || '').includes('del_pending')) return delPending();
    $app.innerHTML = '<div class="pad col"><div class="err">' + esc(errMsg(e)) + '</div><button class="btn" data-act="s-reload">إعادة المحاولة</button></div>';
    return;
  }
  setTheme(S.home.class.style); LS.set('mc_theme', S.home.class.style || 'mid');
  document.body.dataset.stage = stageOf(S.home.class.name);
  { const a = profs(), i = a.findIndex(p => p.token === S.token), me = { token: S.token, name: S.home.student.name, cls: S.home.class.name, code: (i >= 0 && a[i].code) || LS.get('mc_code') };
    if (i >= 0) a[i] = me; else a.unshift(me); profSave(a); }
  renderHome(); bgCheck();
  /* v665: a silent update reload (new version) keeps the tab the student was on, e.g. the arena */
  { let st = null; try { st = sessionStorage.getItem('mc_stab'); sessionStorage.removeItem('mc_stab'); } catch(e){} if (st && st !== 'home' && !S.home.in_progress_attempt && !S.demo) { S.noAuto = true; setTimeout(() => ACTS['s-tab']({ dataset: { t: st } }), 0); } }
  { const noA = S.noAuto; S.noAuto = false; const ip = S.home.in_progress_attempt, k = ip && JSON.stringify(ip); if (k && S.autoRes !== k && !noA) { S.autoRes = k; const b = $app.querySelector('[data-act="s-start"][data-kind="official"]'); if (b) { S.resuming = true; ACTS['s-start'](b); } }
    else if (!k && !S.demo && !noA) { const pt = Number(LS.get('mc_prac') || 0); if (pt && Date.now() - pt < 10 * 60 * 1000 && S.autoRes !== 'p' + pt) { S.autoRes = 'p' + pt; const b = document.createElement('button'); b.dataset.kind = 'practice'; S.resuming = true; ACTS['s-start'](b); } } }
  rpc('student_prefs', { p_token: S.token }).then(p => {
    S.prefs = p || {};
    if (p && p.remember === false && LS.get('mc_token')) { try { sessionStorage.setItem('mc_token', S.token); } catch(e){} LS.del('mc_token'); }
    bellBadge();
  }).catch(() => {});
}
const BDG = () => (isApp() && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Badge) || null;
/* v551 number on the app icon: unread messages + 1 if today's round is not played yet */
async function appBadge(){ const B = BDG(); if (!B || !S.home || S.demo) return; try {
  const h = S.home, n = ((S.prefs && S.prefs.unread) || 0) + (h.phase === 'points' && !h.played_today ? 1 : 0);
  if ((await B.checkPermissions()).display !== 'granted') return;
  n ? await B.set({ count: n }) : await B.clear(); } catch(e){} }
function bellBadge(){ appBadge(); const b = document.querySelector('.s-bell .bdg'), n = (S.prefs && S.prefs.unread) || 0; if (b) { b.textContent = n > 9 ? '9+' : n; b.style.display = n ? '' : 'none'; } }
ACTS['s-msgs'] = async () => {
  if (S.demo) return toast('رسائل المعلم تظهر في التحدي الفعلي');
  const m = modal('<h3>' + ic('bell') + ' رسائل المعلم/ـة</h3><div class="spin"></div>');
  try {
    const l = await rpc('student_messages', { p_token: S.token });
    if (S.prefs) S.prefs.unread = 0; bellBadge();
    const EM = { encourage: '💪', praise: '🌟', advice: '💡' };
    m.querySelector('.modal').innerHTML = '<h3>' + ic('bell') + ' رسائل المعلم/ـة</h3>' + (l.length ? '<div class="s-msgs">' + l.map(x => '<div class="s-msg' + (x.new ? ' new' : '') + '"><span class="em">' + (EM[x.kind] || '✉️') + '</span><div class="grow">' + esc(x.body) + '<small>' + esc(fmtDate(String(x.at).slice(0, 10))) + '</small></div></div>').join('') + '</div>' : '<p class="muted center">لا توجد رسائل بعد.</p>') +
      '<button class="btn soft" style="margin-top:14px" data-act="close-modal">إغلاق</button>';
  } catch(e){ m.remove(); toast(errMsg(e)); }
};
ACTS['s-reload'] = () => S.demo ? renderHome() : loadHome();

function renderHome(){
  S.tab = 'home';
  const h = S.home, c = h.competition, ph = h.phase;
  const statsHtml = lbl => '<div class="stats"><div class="stat"><b>' + h.total_points + '</b><span>نقاطي</span></div><div class="stat"><b>' + (h.rank || '-') + '</b><span>' + lbl + '</span></div></div>';
  /* the main action (start / continue / face-off) comes first, details after */
  let head = '', main = '', rest = '';
  if (ph === 'none') {
    head = '<div class="phase"><b>معلمك يجهّز التحدي ⏳</b></div>';
    main = '<p class="muted s-wait">أول ما يبدأ يطلع لك هنا. لين ذاك الوقت جرّب التحدي العام.</p><button class="btn" data-act="s-tab" data-t="ar">جرّب التحدي العام</button>';
  } else if (ph === 'upcoming') {
    head = '<div class="phase"><b>يبدأ التحدي ' + esc(fmtDate(c.start_date)) + '</b></div>';
    rest = '<p class="muted">جهّز نفسك: درّب نفسك الآن بلا نقاط حتى موعد البداية.</p>';
  } else if (ph === 'points' && !h.in_progress_attempt) {
    return renderHomeP();
  } else if (ph === 'points') {
    head = '<div class="phase"><b>مرحلة جمع النقاط</b><span class="chip warn">' + (c.days_left_points > 0 ? 'تنتهي بعد ' + c.days_left_points + ' يوم' : 'آخر يوم') + '</span></div>';
    if (h.in_progress_attempt) main = '<button class="btn accent" data-act="s-start" data-kind="official">' + ic('play') + ' أكمل جولتك</button>';
    else if (h.played_today) main = '<div class="next-r"><span>لعبت جولة اليوم ✓ جولتك القادمة بعد</span><b id="cd">' + cdText() + '</b></div>';
    else main = '<button class="btn accent" data-act="s-start" data-kind="official">' + ic('play') + ' ابدأ التحدي</button>';
    rest = statsHtml('ترتيبي في الصف') +
      (h.gap != null && h.rank > 1 ? '<div class="gap-l">' + (h.gap > 0 ? 'ينقصك <b>' + h.gap + '</b> نقطة لتتقدم في الترتيب' : 'أنت متعادل مع من فوقك، جولة واحدة تكفي!') + '</div>' : (h.rank === 1 && h.total_points ? '<div class="gap-l">أنت في الصدارة 🏆 حافظ عليها</div>' : ''));
  } else if (ph === 'knockout') {
    head = '<div class="phase"><b>مرحلة التصفيات</b><span class="chip">حتى ' + esc(fmtDate(c.end_date)) + '</span></div>';
    main = '<div id="ko" class="ko-wrap"></div>'; // today's face-off is shown first inside, then the bracket
    rest = statsHtml('ترتيبي في الصف');
  } else {
    head = '<div class="phase"><b>انتهى التحدي</b></div>';
    rest = statsHtml('ترتيبي النهائي') + (h.rank >= 1 && h.rank <= 3 && h.total_points > 0 && !S.demo ? '<button class="btn s-cert" data-act="s-cert">🏅 شهادتك: ' + CERT_R[h.rank - 1] + '</button>' : '') + '<div id="ko" class="ko-wrap"></div>';
  }
  const th = document.body.dataset.theme || 'mid';
  const steps = [['points', 'جمع النقاط'], ['knockout', 'التصفيات'], ['finished', 'النهاية']], si = steps.findIndex(x => x[0] === ph);
  const strip = si >= 0 ? '<div class="ph-strip">' + steps.map((x, i) => '<span class="' + (i < si ? 'done' : i === si ? 'cur' : '') + '">' + x[1] + '</span>').join('<i></i>') + '</div>' : '';
  sPut('<div class="sh pvx">' +
    '<div class="s-head"><div class="who"><span class="sub">أهلاً 👋' + (h.streak ? ' <span class="streak" title="أيام متتالية">🔥 ' + h.streak + '</span>' : '') + '</span><b>' + esc(h.student.name) + '</b><span class="sub">' + esc(h.class.name) + '</span></div>' +
    '</div>' +
    '<div class="comp">' + strip + head + main + rest +
    '<div class="s-row2"><button class="btn ghost" data-act="s-start" data-kind="practice">تدريب بلا نقاط</button>' +
    '</div></div>' +
    '</div>' + sNav('home'));
  livePoll();
  startCountdown();
  if ((ph === 'knockout' || ph === 'finished') && !S.demo) loadKo();
}
/* redesigned student home (points phase): one huge play button */
function renderHomeP(){
  const h = S.home, th = document.body.dataset.theme || 'mid', size = h.class.size || 0;
  const days = h.streak || 0, up = S.upMsg, sh = h.shield || {}; S.upMsg = null;
  const pills = '<div class="sp-pills"><span class="sp-pill">مركزك ' + (h.rank || '-') + ' من ' + size + '</span>' + (days ? '<span class="sp-pill"' + (sh.shields ? ' title="الدرع يحمي سلسلتك يوم غياب"' : '') + '><span class="flame"><i class="si s32"></i></span> ' + days + (days === 1 ? ' يوم' : days === 2 ? ' يومين' : ' أيام') + (sh.shields ? ' <i class="si s33"></i>' + (sh.shields > 1 ? '×' + sh.shields : '') : '') + '</span>' : sh.shields ? '<span class="sp-pill"><i class="si s33"></i>' + (sh.shields > 1 ? ' ×' + sh.shields : '') + '</span>' : '') + '</div>'; /* v369: 2 pills max; level lives in «أنا» */
  if (sh.saved && !S.demo) { const k = 'mc_saved_' + (h.student.id || ''); if (LS.get(k) !== sh.saved) { LS.set(k, sh.saved); setTimeout(() => toast('🛡 درعك حمى سلسلتك!'), 600); } }
  let mid;
  /* v369 (Khalid): one card after playing = headline + countdown + ONE new-thing slot + practice */
  if (h.played_today) mid = '<div class="sp-done sp-one"><div class="sp-emo" id="bx-emo">🎉</div><b id="bx-h">أحسنت! حياك باجر</b>' + (up ? '<div class="s-up">' + up + '</div>' : '') +
    '<div class="sp-cd"><small>الجولة الجاية بعد</small><b id="cd">' + cdText() + '</b></div><div id="bx-act" class="sp-slot" hidden></div>' +
    '<button class="sp-prac" data-act="s-start" data-kind="practice"><span><i class="si s35"></i></span>تدرّب بدون نقاط</button></div>';
  else {
    /* v183: one line above «العب», rotating daily between what applies (rival / leader, prize, streak) */
    const ln = [];
    if (h.rank > 1 && h.gap != null) ln.push('<div class="sp-rival" id="rival">' + (h.gap > 0 ? 'باقي لك <b>' + h.gap + '</b> نقطة وتتعدى ' + (S.rivalNm ? esc(S.rivalNm) : 'اللي فوقك') + ' 👀' : 'أنت متعادل مع اللي فوقك، جولة وحدة تكفي! 👀') + '</div>');
    else if (h.rank === 1 && h.total_points) ln.push('<div class="sp-rival">أنت الأول <i class="si s29"></i> حافظ عليها</div>');
    const pz = pzLine((h.competition || {}).prizes, 'sp-prize'); if (pz) ln.push(pz);
    const di = Math.floor(Date.now() / 864e5);
    mid = (ln.length ? ln[di % ln.length] : '') + '<button class="sp-play sp-play2" data-act="s-start" data-kind="official"><img src="img/ar/lb-play.webp?v=3" alt="" draggable="false"><span>العب<small>جولة اليوم · دقيقة</small></span></button>';
  }
  sPut('<div class="sh sp pvx">' +
    '<div class="s-head s-head2">' + (h.student.avatar ? '<button class="s-hav" data-act="s-tab" data-t="me" aria-label="أنا">' + avI(h.student.avatar) + '</button>' : '') + '<div class="who"><b>' + esc(h.student.name) + '</b><span class="sub">' + esc(h.class.name) + '</span></div>' +
    '</div>' +
    pills + '<div id="lv-slot"></div><div class="sp-mid">' + mid + '</div><div id="my-subj"></div>' +
    (h.played_today ? '' : '<div class="sp-low"><button class="sp-prac" data-act="s-start" data-kind="practice"><span><i class="si s35"></i></span>تدرّب بدون نقاط</button></div>') +
    '</div>' + sNav('home'));
  startCountdown();
  if (!S.demo) { loadDaily(); subjLoad(); avFirst(); }
  if (h.played_today && !S.demo && pushBtn() && !LS.get('mc_push_ask')) { LS.set('mc_push_ask', '1'); popQ(3, () => modal('<div class="s-avs center"><div class="lvl-up">🔔</div><h3>تبي نذكّرك؟</h3><p class="sub">نرسل لك تذكير وحد باليوم إذا ما لعبت، ورسائل معلمك توصلك على طول. وما فيه شي بالليل.</p><button class="btn" data-act="s-push">فعّل الإشعارات</button><button class="btn soft" data-act="close-modal">مو الحين</button></div>').classList.add('mid')); }
  if (!S.demo && S.token && (+LS.get('mc_rtn_' + String(S.token).slice(0, 12)) || 0) >= 3 && rtDue('s')) popQ(4, () => rateAsk('s'));
  if (!h.played_today && h.rank > 1 && h.gap > 0 && !S.demo) rpc('class_leaderboard', { p_token: S.token }).then(lb => {
    const rows = Array.isArray(lb) ? lb : (lb && lb.rows) || [], me = rows.find(r => r.is_me), above = me && rows.filter(r => r.rank < me.rank).sort((a, b) => b.rank - a.rank)[0];
    const el = document.getElementById('rival'); if (el && above && above.name) { const nm = String(above.name).split(' ')[0]; if (nm !== S.rivalNm) { S.rivalNm = nm; el.innerHTML = 'باقي لك <b>' + h.gap + '</b> نقطة وتتعدى ' + esc(nm) + ' 👀'; } }
  }).catch(() => {});
}
/* v176 permanent level ⚡ (sql/student_level.sql): level n starts at 50·n(n−1)/2 XP */
const LVL_NAMES = [[1, 'مبتدئ'], [5, 'متحمّس'], [10, 'شاطر'], [15, 'بطل'], [20, 'أسطورة']];
function lvlOf(xp){ let n = 1; while (25 * n * (n + 1) <= xp) n++; const lo = 25 * n * (n - 1), hi = 25 * n * (n + 1); return { n, lo, hi, name: LVL_NAMES.filter(x => n >= x[0]).pop()[1] }; }
/* frame colour by level: bronze 1–4, silver 5–9, gold 10+ */
/* v443 picture avatars (Khalid's ChatGPT sheet): people p1..p12, animals keep their emoji key */
/* v536 (Khalid 2026-11-27): 12 hero animals (ChatGPT art). Keys stay the old emoji codes (DB check constraint); boys 6 / girls 6, no unicorn art */
const AV_HERO = { '🦁': 'g-falcon', '🐯': 'g-horse', '🐢': 'g-camel', '🐸': 'g-wolf', '🦅': 'g-leopard', '🦊': 'g-caracal', '🐼': 'g-gazelle', '🦉': 'g-oryx', '🐬': 'g-cat', '🐨': 'g-hare', '🐉': 'g-turtle', '🦄': 'g-dolphin' }; /* v537 (Khalid): Gulf animals, same frame as the people (head out of the ring) */
const AV_ANM = ['🦁','🐯','🐢','🐸','🦅','🦊'], AV_ANF = ['🐼','🦉','🐬','🐨','🐉','🦄'];
const AV_IMG = {}; Object.keys(AV_HERO).forEach(k => { AV_IMG[k] = AV_HERO[k]; }); ['b','g'].forEach(g => { for (let i = 1; i <= 9; i++) AV_IMG['t' + g + i] = '../img/ar/tt/' + g + i; }); /* v728 (Khalid): title characters can be worn once their island is reached */
for (let i = 1; i <= 12; i++) AV_IMG['p' + i] = 'p' + i;
for (let i = 1; i <= 9; i++) { AV_IMG['tb' + i] = '../img/ar/tt/bs' + i + (i < 3 ? '.webp?v=2#' : ''); AV_IMG['tg' + i] = '../img/ar/tt/gs' + i; } /* v758 (Khalid): titles = sailors in a navy circle with a gold ring */
const AV_SB = [1,2,3,4,5,6].map(i => 'sb' + i), AV_SG = [1,2,3,4,5,6].map(i => 'sg' + i); AV_SB.concat(AV_SG).forEach(k => { AV_IMG[k] = k; }); /* v758 free sailors, open for everyone */
const AV_WB = ['cb1','eb1','ab1','pb1','hb1'], AV_WG = ['cg1','eg1','ag1','pg1','hg1']; AV_WB.concat(AV_WG).forEach(k => { AV_IMG[k] = k; }); /* v824 (Khalid): one free character per world (student, explorer, astronaut, painter, history) */
/* v759 (Khalid): old avatars (p1-12 people, animals) render as the new sailors; DB value untouched */
const AV_OLD = {}; for (let i = 1; i <= 6; i++) { AV_OLD['p' + i] = 'sb' + i; AV_OLD['p' + (i + 6)] = 'sg' + i; AV_OLD[AV_ANM[i - 1]] = 'sb' + i; AV_OLD[AV_ANF[i - 1]] = 'sg' + i; }
function avI(v){ v = AV_OLD[v] || v; const f = AV_IMG[v]; return f ? '<span class="avi' + (AV_HERO[v] || /^p\d/.test(v) ? ' avg' : /^[stceaph][bg]\d$/.test(v) ? ' avh avs' : '') + '"><img src="av/' + f + '.webp" alt="" draggable="false"></span>' : esc(v || ''); }
function lvlFrame(){ const xp = S.daily && S.daily.xp; if (xp == null) return ''; const n = lvlOf(xp).n; return n >= 10 ? 'fr-g' : n >= 5 ? 'fr-s' : 'fr-b'; }
function lvlShow(xp){
  if (xp == null) return; const L = lvlOf(xp), el = document.getElementById('lvl');
  if (el) { el.hidden = false; el.textContent = '⚡ مستوى ' + L.n; }
  const k = 'mc_lvl_' + (S.home && S.home.student.id || ''), was = Number(LS.get(k) || 0);
  if (was && L.n > was) popQ(2, () => { FX.win(false); modal('<div class="s-avs center s-lvlm"><div class="lvl-up lvl-sh"><b>' + L.n + '</b></div><h3>وصلت مستوى ' + L.n + '!</h3><p class="sub">صرت «' + L.name + '». كمّل وتوصل أبعد 🚀</p>' + shBtn('level', { n: L.n, d: 'صار «' + L.name + '»' }) + '<button class="btn soft" data-act="close-modal">يلا!</button></div>'); });
  LS.set(k, String(L.n));
}
ACTS['s-lvl'] = () => { const xp = (S.daily || {}).xp || 0, L = lvlOf(xp), pc = Math.round((xp - L.lo) / (L.hi - L.lo) * 100);
  modal('<div class="s-avs center s-lvlm"><div class="lvl-up lvl-sh"><b>' + L.n + '</b></div><h3>مستوى ' + L.n + ' · ' + L.name + '</h3><div class="goal-bar lvl-bar"><i style="width:' + pc + '%"></i></div><p class="sub">باقي ' + (L.hi - xp) + ' نقطة خبرة للمستوى ' + (L.n + 1) + '</p><p class="sub">كل إجابة صح = 10 · كل جولة = 5، والتدريب يحسب بعد</p><button class="btn" data-act="close-modal">تمام</button></div>'); };
/* v175 daily reminder at 4 PM (web push, sql/push.sql + edge function «push») */
/* v318 App Store wrapper (mobile/, UA Beat60sApp): no web push / add-to-home prompts inside the native app */
const isApp = () => /Beat60sApp/.test(navigator.userAgent);
/* v319 native push inside the iPhone app: APNs token saved as push_subs.endpoint 'apns:<token>' (edge function «push» sends it via Apple) */
/* v520: a beat60s.com link tapped on the iPhone opens the app (universal link); the app then goes to the same #/… route */
(() => { const A = isApp() && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App; if (!A) return;
  const open = u => { try { const x = new URL(u); if (!/(^|\.)beat60s\.com$/.test(x.hostname) || !x.hash || x.hash === location.hash) return; location.hash = x.hash; } catch(e){} };
  try { A.addListener('appUrlOpen', e => open(e && e.url)); A.getLaunchUrl().then(r => open(r && r.url), () => {}); } catch(e){} })();
/* v550 Face ID / Touch ID login (native plugin NativeBiometric, credentials in the iPhone Keychain; app only) */
const BIO = () => (isApp() && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.NativeBiometric) || null;
const BIO_SRV = 'beat60s.com';
const bioOn = () => !!BIO() && LS.get('mc_bio') === '1';
/* v811 (Khalid): icon-only biometric button under «دخول المعلم»; face or fingerprint glyph by device (biometryType 1/3 = finger, 2/4 = face) */
const BIO_SVG = d => '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
const BIO_FACE = BIO_SVG('<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M9 9.5v1M15 9.5v1M12 9.5v3.5h-1M9 15.5c.9.7 1.900 1 3 1s2.100-.3 3-1"/>');
const BIO_FING = BIO_SVG('<path d="M12 10a2 2 0 0 0-2 2c0 1.020-.1 2.510-.26 4"/><path d="M14 13.120c0 2.380 0 6.380-1 8.880"/><path d="M17.290 21.020c.12-.6.430-2.300.5-3.020"/><path d="M2 12a10 10 0 0 1 18-6"/><path d="M2 16h.01"/><path d="M21.800 16c.2-2 .131-5.354 0-6"/><path d="M5 19.500C5.500 18 6 15 6 12a6 6 0 0 1 .34-2"/><path d="M8.650 22c.21-.66.450-1.320.57-2"/><path d="M9 6.800a6 6 0 0 1 9 5.200v2"/>');
let BIO_KIND = LS.get('mc_biok') || '';
async function bioIcon(){ const set = () => { const b = document.getElementById('bio-ic'); if (b && BIO_KIND === 'finger') b.innerHTML = BIO_FING; }; set();
  if (!bioOn() || bioIcon.done) return; bioIcon.done = 1;
  try { const r = await BIO().isAvailable(), t = Number(r && r.biometryType); BIO_KIND = (t === 1 || t === 3) ? 'finger' : 'face'; LS.set('mc_biok', BIO_KIND); set(); } catch(e){} }
async function bioAvail(){ try { const r = await BIO().isAvailable(); return !!(r && r.isAvailable); } catch(e){ return false; } }
async function bioSave(email, password){ try { await BIO().setCredentials({ username: email, password, server: BIO_SRV }); LS.set('mc_bio', '1'); return true; } catch(e){ return false; } }
async function bioOff(){ try { await BIO().deleteCredentials({ server: BIO_SRV }); } catch(e){} LS.del('mc_bio'); }
async function bioOffer(email, password){
  if (!BIO() || LS.get('mc_bio') || LS.get('mc_bio_no') || !(await bioAvail())) return;
  if (await ask('تدخل المرة الجاية بالوجه أو البصمة بدون كتابة كلمة المرور.', { title: 'تفعيل Face ID؟', ok: 'فعّل', cancel: 'لا', danger: false })) { try { await BIO().verifyIdentity({ reason: 'تفعيل الدخول بالبصمة' }); if (await bioSave(email, password)) toast('تفعّل الدخول بالبصمة ✓'); } catch(e){} }
  else LS.set('mc_bio_no', '1');
}
const NP = () => (isApp() && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.PushNotifications) || null;
async function npSub(save){
  const P = NP(); let st = (await P.checkPermissions()).receive;
  if (/^prompt/.test(st)) st = (await P.requestPermissions()).receive;
  if (st !== 'granted') return false;
  const tok = await new Promise((res, rej) => { let h1, h2; const done = f => v => { try { h1 && h1.remove(); h2 && h2.remove(); } catch(e){} f(v); };
    Promise.resolve(P.addListener('registration', done(t => res(t.value)))).then(h => h1 = h);
    Promise.resolve(P.addListener('registrationError', done(e => rej(new Error(e && e.error || 'reg'))))).then(h => h2 = h);
    P.register().catch(rej); setTimeout(() => rej(new Error('timeout')), 15000); });
  const sub = { endpoint: 'apns:' + tok, keys: { p256dh: '-', auth: '-' } };
  await (save ? save(sub) : rpc('student_push_sub', { p_token: S.token, p_sub: sub }));
  return true;
}
const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function pushBtn(){
  if (S.demo) return '';
  if (isApp()) return NP() && LS.get('mc_push') !== '1' ? '<button class="sp-bell" data-act="s-push"><i class="si s36"></i> فعّل الإشعارات: تذكير الجولة ورسائل معلمك</button>' : '';
  if (!('serviceWorker' in navigator)) return '';
  if (LS.get('mc_push') === '1' && window.Notification && Notification.permission === 'granted') return '';
  if (!('PushManager' in window) && !isIOS()) return '';
  return '<button class="sp-bell" data-act="s-push"><i class="si s36"></i> فعّل الإشعارات: تذكير الجولة ورسائل معلمك</button>';
}
const b64u = s => { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
const pushDone = () => { LS.set('mc_push', '1'); document.querySelectorAll('[data-act="s-push-tab"]').forEach(b => { b.disabled = false; const i = b.querySelector('i'); if (i) i.textContent = '🔔'; const w = b.querySelector('.sw'); if (w) w.classList.add('on'); }); closeModals(); document.querySelectorAll('.sp-bell').forEach(b => b.remove()); toast('تمام! يوصلك التذكير ورسائل معلمك 🔔'); };
ACTS['s-push'] = async t => {
  if (NP()) { t.disabled = true;
    try { if (await npSub()) return pushDone(); t.disabled = false; toast('الإشعارات مقفلة: افتحها من إعدادات الآيفون › تحدي الستين'); }
    catch(e){ t.disabled = false; toast('ما قدرنا نفعّل التذكير، جرّب بعدين'); }
    return; }
  if (isApp()) return toast('حدّث التطبيق عشان تفعّل الإشعارات');
  if (isIOS() && !isStandalone()) return modal('<div class="s-avs"><h3>🔔 عشان يوصلك التذكير</h3><p class="sub">على الآيفون لازم تضيف التطبيق للشاشة الرئيسية أول:</p><ol class="push-steps"><li>اضغط زر المشاركة <b>⬆︎</b> تحت</li><li>اختر <b>«إضافة إلى الشاشة الرئيسية»</b></li><li>افتح التطبيق من الأيقونة، واضغط «ذكّرني» مرة ثانية</li></ol><button class="btn" data-act="close-modal">تمام</button></div>');
  if (!('PushManager' in window) || !window.Notification) return toast('جهازك ما يدعم التذكير');
  t.disabled = true;
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') { t.disabled = false; return toast('ما وافقت على الإشعارات، تقدر تغيرها من الإعدادات'); }
    const key = await rpc('push_public_key'); if (!key) throw new Error('no_key');
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(key) });
    await rpc('student_push_sub', { p_token: S.token, p_sub: sub.toJSON() });
    pushDone();
  } catch(e){ t.disabled = false; toast('ما قدرنا نفعّل التذكير، جرّب بعدين'); }
};
/* v493 teacher + admin phone notifications (sql/push_staff.sql): pending student, «someone used my name», challenge ended, evening summary; admin: new account, new report */
const tPushOn = () => LS.get('mc_tpush') === '1' && (isApp() || (!!window.Notification && Notification.permission === 'granted'));
const tPushCan = () => isApp() ? !!NP() : ('serviceWorker' in navigator && ('PushManager' in window || isIOS()));
const tPushSave = async sub => { await rpc('teacher_push_sub', { p_sub: sub }); LS.set('mc_tpush', '1'); LS.set('mc_tpush_ep', sub.endpoint || ''); };
async function tPushSub(){   // returns '' when enabled, else a short reason to show
  if (NP()) { try { return (await npSub(tPushSave)) ? '' : 'الإشعارات مقفلة: افتحها من إعدادات الآيفون › تحدي الستين'; } catch(e){ return 'ما قدرنا نفعّل الإشعارات، جرّب بعدين'; } }
  if (isApp()) return 'حدّث التطبيق عشان تفعّل الإشعارات';
  if (isIOS() && !isStandalone()) { modal('<div class="s-avs"><h3>🔔 عشان توصلك الإشعارات</h3><p class="sub">على الآيفون لازم تضيف التطبيق للشاشة الرئيسية أول:</p><ol class="push-steps"><li>اضغط زر المشاركة <b>⬆︎</b> تحت</li><li>اختر <b>«إضافة إلى الشاشة الرئيسية»</b></li><li>افتح التطبيق من الأيقونة، وفعّل الإشعارات من الإعدادات</li></ol><button class="btn" data-act="close-modal">تمام</button></div>'); return '-'; }
  if (!('PushManager' in window) || !window.Notification) return 'جهازك ما يدعم الإشعارات';
  try {
    if ((await Notification.requestPermission()) !== 'granted') return 'ما وافقت على الإشعارات، تقدر تغيرها من إعدادات الجهاز';
    const key = await rpc('push_public_key'); if (!key) throw new Error('no_key');
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(key) });
    await tPushSave(sub.toJSON()); return '';
  } catch(e){ return 'ما قدرنا نفعّل الإشعارات، جرّب بعدين'; }
}
async function tPushStop(){ try { await rpc('teacher_push_off', { p_endpoint: LS.get('mc_tpush_ep') || null }); } catch(e){} LS.set('mc_tpush', '0'); LS.del('mc_tpush_ep'); }
ACTS['t-push'] = async t => {
  const paint = () => { const on = tPushOn(); document.querySelectorAll('[data-act="t-push"][role="switch"]').forEach(b => { b.setAttribute('aria-checked', on); const i = b.querySelector('.ios-sw'); if (i) i.classList.toggle('on', on); }); };
  if (tPushOn()) { if (!await ask('ما توصلك إشعارات على هذا الجهاز. الجرس داخل التطبيق يظل شغال.', { title: 'توقف الإشعارات؟', ok: 'إيقاف' })) return; await tPushStop(); paint(); return toast('وقفت الإشعارات'); }
  t.disabled = true; const why = await tPushSub(); t.disabled = false;
  if (why === '-') return; if (why) return toast(why);
  paint(); toast('تمام! توصلك الإشعارات على هذا الجهاز 🔔');
};
// asked once, on the home page, after the teacher has a class
function tPushAsk(has){ if (!has || admMode() || tPushOn() || !tPushCan() || LS.get('mc_tpush_ask2') || document.querySelector('.dlg.ntp')) return;
  popQ(4, async () => {   // centred dialog like native apps (Khalid 2026-11-27)
    const yes = await ask('تفعيل الإشعارات', { cls: 'ntp', title: '🔔', ok: 'تفعيل', cancel: 'لاحقاً', danger: false }); LS.set('mc_tpush_ask2', '1'); if (!yes) return;   // remembered only once he answers
    const why = await tPushSub(); if (why === '-') return; toast(why || 'تمام! توصلك الإشعارات على هذا الجهاز 🔔'); }); }
/* v171 «صندوق بكرة» + «هدف الصف» (needs sql/box_goal.sql; silently absent before it) */
async function loadDaily(){ /* v349: paint the last result at once (no flash on «صفّي»), then refresh */
  const tk = S.token, dk = 'mc_daily_' + String(tk).slice(0, 12), day = new Date().toDateString();
  if (!(S.daily && S.dailyTok === tk)) { try { const c = JSON.parse(LS.get(dk) || 'null'); if (c && c.day === day) { S.daily = c.d; S.dailyTok = tk; } } catch(e){} }
  if (S.daily && S.dailyTok === tk) dailyPaint(S.daily);
  let d; try { d = await rpc('student_daily', { p_token: tk }); } catch(e){ return; }
  if (S.token !== tk) return;
  S.daily = d; S.dailyTok = tk; try { LS.set(dk, JSON.stringify({ day, d })); } catch(e){} if (d) lvlShow(d.xp); goalPaint(d);
  dailyPaint(d);
}
/* v629: paint into copies and touch the real nodes only when something changed (no flicker on repeat paints) */
function dailyPaint(d){
  if (!d || !document.getElementById('bx-h')) return;
  const E = ['bx-emo', 'bx-h', 'bx-act'].map(i => document.getElementById(i)); if (E.some(x => !x)) return;
  const C = E.map(x => x.cloneNode(true)); dailyPaint0(d, C[0], C[1], C[2]);
  E.forEach((x, i) => { if (x.innerHTML !== C[i].innerHTML) x.innerHTML = C[i].innerHTML; if (x.hidden !== C[i].hidden) x.hidden = C[i].hidden; });
}
function dailyPaint0(d, emo, hd, act){
  const bx = d.box || {};
  const cst = (S.home && S.home.class && S.home.class.stage) || '', big = document.body.dataset.stage === 's' || /second|uni|ثانو|جامع/.test(cst);
  const sr0 = d.star, me0 = sr0 && S.home && sr0.id === S.home.student.id;
  if (bx.ready && !big) {} else if (me0 && S.home && S.home.played_today) { emo.innerHTML = '<span class="bx">⭐</span>'; act.innerHTML = '<div class="lv-next"><b>أنت نجم الأسبوع! تحسّنت ' + sr0.up + ' نقطة</b><button class="sp-open soft" data-act="s-share" data-k="star">📤 شارك</button></div>'; act.hidden = false; return; }
  if (big) { /* v326: secondary/university → level progress instead of the sticker box */
    if (S.home && S.home.played_today && d.xp != null) { const L = lvlOf(d.xp), left = L.hi - d.xp, pc = Math.round((d.xp - L.lo) / (L.hi - L.lo) * 100);
      emo.innerHTML = '<span class="bx">⚡</span>';
      act.innerHTML = '<div class="lv-next"><div class="goal-t"><b>باقي ' + left + ' نقطة وتوصل المستوى ' + (L.n + 1) + '</b><span>م' + L.n + '</span></div><div class="goal-bar"><i style="width:' + pc + '%;background:#F5B72B"></i></div></div>'; }
  }
  else if (bx.ready) { emo.innerHTML = '<span class="bx bx-ready"><img class="bx-img" src="img/box.webp" alt="🎁"></span>'; hd.textContent = 'صندوقك جاهز!'; act.innerHTML = '<button class="sp-open" data-act="s-box">افتح الصندوق</button>'; }
  else if (bx.locked) { emo.innerHTML = '<span class="bx bx-lock"><img class="bx-img" src="img/box.webp" alt="🎁"></span>'; hd.textContent = 'أحسنت! صندوقك ينفتح بكرة'; act.innerHTML = ''; }
  else if (bx.left && S.home && S.home.played_today) act.innerHTML = '<p class="bx-note">🎁 صندوق هدية بعد ' + (bx.left === 1 ? 'يوم لعب واحد' : bx.left === 2 ? 'يومين لعب' : bx.left + ' أيام لعب') + '</p>';
  act.hidden = !act.innerHTML;
}
function goalPaint(d){ /* v369: class goal + week star live on «الترتيب» */
  const g = d && d.goal, el = document.getElementById('goal'); if (!el) return;
  const sr = d && d.star, me = sr && sr.id === S.home.student.id;
  if (g && g.size > 1 && el) {
    const pc = Math.min(100, Math.round(g.played / g.size * 100)), done = g.played >= g.need;
    el.innerHTML = '<div class="goal"><div class="goal-t"><b>' + (done ? '⭐ الصف أخذ نجمة اليوم' : '🎯 باقي ' + (g.need - g.played === 1 ? 'طالب واحد' : g.need - g.played === 2 ? 'طالبين' : (g.need - g.played) + ' طلاب') + ' ويأخذ الصف نجمة') + '</b><span>' + g.played + '/' + g.size + '</span></div>' +
      '<div class="goal-bar"><i style="width:' + pc + '%"></i>' + (done ? '' : '<em style="right:' + Math.round(g.need / g.size * 100) + '%"></em>') + '</div></div>' +
      (sr ? '<div class="wk-star' + (me ? ' me" role="button" data-act="s-share" data-k="star' : '') + '"><span>' + (sr.av ? avI(sr.av) : '⭐') + '</span><div><small>⭐ نجم الأسبوع</small><b>' + (me ? 'أنت! تحسّنت ' + sr.up + ' نقطة' : esc(String(sr.name).split(' ')[0])) + '</b></div></div>' : '');
    if (done && !LS.get('mc_goal_' + (S.home.student.id || '') + '_' + new Date().toDateString())) { LS.set('mc_goal_' + (S.home.student.id || '') + '_' + new Date().toDateString(), '1'); setTimeout(() => FX.win(false), 400); }
  }
}
/* v340 «موادي اليوم»: same student in several classes on this device → one list, tap a subject to play it */
function resKey(tok){ return 'mc_res_' + String(tok).slice(0, 12) + '_' + new Date().toDateString(); }
function resLbl(tok){ let r = null; try { r = JSON.parse(LS.get(resKey(tok)) || 'null'); } catch(e){} if (!r || !r.n) return '✓ أنهيت'; return r.c / r.n >= .5 ? '⚡ هزمت الدقيقة' : '✓ أنهيت، بكرة تهزمها 💪'; }
async function subjLoad(){
  const h = S.home, el = document.getElementById('my-subj'); if (!h || !el) return;
  const others = profSame(h.student.name).filter(p => p.token !== S.token); if (!others.length) return;
  if (S.subjHtml && S.subjTok === S.token) el.innerHTML = S.subjHtml;
  const g = S.gen, hs = await Promise.all(others.map(p => rpc('student_home', { p_token: p.token }).then(x => ({ p, x })).catch(() => null)));
  if (S.gen !== g || !document.getElementById('my-subj')) return;
  const rows = [{ p: { token: S.token }, x: h, me: true }].concat(hs.filter(Boolean));
  if (rows.length < 2) return;
  const row = o => { const x = o.x, t = (x.competition && x.competition.title) || x.class.name, sub = x.class.name + (x.rank ? ' · مركزك ' + x.rank + ' من ' + (x.class.size || '-') : '');
    return '<div class="ms-r' + (o.me ? ' me' : '') + '"><span class="ms-ic"><i class="si s25"></i></span><div class="ms-t"><b>' + esc(t) + '</b><small>' + esc(sub) + '</small>' + (x.played_today ? '<em>' + resLbl(o.p.token) + '</em>' : '') + '</div>' +
      (x.played_today ? '<span class="ms-ok">✓</span>' : o.me ? '<span class="ms-here">هنا</span>' : '<button class="ms-play" data-act="s-subj" data-t="' + esc(o.p.token) + '">العب</button>') + '</div>'; };
  el.innerHTML = S.subjHtml = '<div class="ms"><h3>موادي اليوم</h3>' + rows.map(row).join('') + '</div>'; S.subjTok = S.token;
}
ACTS['s-subj'] = t => { const p = profs().find(x => x.token === t.dataset.t); if (!p) return; S.token = p.token; LS.set('mc_token', p.token); if (p.code) LS.set('mc_code', p.code); loadHome(); };
ACTS['s-box'] = async t => {
  if (S.boxing) return; S.boxing = true; t.disabled = true;
  const b = document.querySelector('.bx'); if (b) b.className = 'bx bx-shake';
  let r; try { [r] = await Promise.all([rpc('student_open_box', { p_token: S.token }), new Promise(z => setTimeout(z, 1300))]); } catch(e){ S.boxing = false; t.disabled = false; return toast(errMsg(e)); }
  S.boxing = false;
  if (!r || !r.ok) return loadDaily();
  { const b2 = document.querySelector('.bx'); if (b2) { b2.className = 'bx bx-pop'; b2.innerHTML = '<img class="bx-img" src="img/box-open.webp" alt="">'; await new Promise(z => setTimeout(z, 900)); } }
  FX.win(false);
  const emo = document.getElementById('bx-emo'), hd = document.getElementById('bx-h'), act = document.getElementById('bx-act');
  if (r.prize) { emo.innerHTML = '<span class="bx bx-pop">' + r.prize + '</span>'; hd.textContent = 'ملصق جديد!'; act.innerHTML = '<p class="bx-note">مجموعتك ' + r.count + ' من ' + r.total + ' · تقدر تخليه شخصيتك من «أنا»</p>'; if (S.daily) S.daily.stickers = (S.daily.stickers || []).concat(r.prize); }
  else if (r.xp) { emo.innerHTML = '<span class="bx bx-pop">⚡</span>'; hd.textContent = '+' + r.xp + ' نقطة لمستواك!'; act.innerHTML = '<p class="bx-note">كمّلت الملصقات كلها 🌟 الصندوق صار يعطيك نقاط مستوى</p>'; if (r.xp_total != null) lvlShow(r.xp_total); }
  else { emo.innerHTML = '<span class="bx bx-pop">🌟</span>'; hd.textContent = 'كمّلت المجموعة كلها!'; act.innerHTML = ''; }
};
/* knockout bracket (one head-to-head round per day after the points phase) + honor board */
async function loadKo(){
  const el0 = document.getElementById('ko'); if (el0) el0.innerHTML = '<div class="ko-load" role="status"><div class="spin sm"></div><span>جارٍ تحميل التصفيات…</span></div>';
  let b; try { b = await rpc('student_bracket', { p_token: S.token }); }
  catch(e){ const e2 = document.getElementById('ko'); if (e2) e2.innerHTML = '<div class="ko-load" role="alert"><span>تعذّر تحميل التصفيات. تأكد من الاتصال.</span><button class="btn soft" data-act="s-ko-retry">إعادة المحاولة</button></div>'; return; }
  const el = document.getElementById('ko'); if (!el || !b) return;
  let top = '';
  if (b.my_match && S.home.phase === 'knockout') top = b.my_match.played
    ? '<div class="ko-me done">لعبت مواجهة اليوم ضد <b>' + esc(b.my_match.opponent || '—') + '</b>. تظهر النتيجة عندما ينهي منافسك جولته.</div>'
    : '<div class="ko-me">مواجهتك اليوم ضد <b>' + esc(b.my_match.opponent || '—') + '</b></div><button class="btn accent" data-act="s-start" data-kind="knockout">' + ic('play') + ' ابدأ المواجهة</button>';
  el.innerHTML = top + bracketHtml(b, b.me) + honorHtml(b);
}
ACTS['s-ko-retry'] = () => loadKo();
function bracketHtml(b, me){
  if (!b || !b.size) return '<p class="muted center ko-none">لا توجد تصفيات: تحتاج طالبين على الأقل لديهم نقاط.</p>';
  /* v660 (Khalid «احسن»): one round at a time behind tabs, matches stacked as cards, champion card on top */
  const rs = b.rounds || [], mine = m => me && ((m.a && m.a.id === me) || (m.b && m.b.id === me));
  let cur = rs.findIndex(r => r.day === b.today);
  if (cur < 0) cur = b.champion ? rs.length - 1 : Math.max(0, rs.map(r => r.matches.some(m => m.a && m.a.id)).lastIndexOf(true));
  const p = (x, m) => { if (!x || !x.id) return '<div class="ko2-p tbd"><span class="ko-s">؟</span><span class="ko-n">بانتظار الفائز</span></div>';
    const w = m.w, win = w === x.id, r = x.done ? '<b>' + x.score + '<small>/4</small>' + (win ? ' ✓' : '') + '</b>' : w ? '<small>' + (win ? 'تأهل بالترتيب' : 'غاب') + '</small>' : '';
    return '<div class="ko2-p' + (w ? (win ? ' w' : ' l') : '') + '"><span class="ko-s">' + (x.seed || '') + '</span><span class="ko-n">' + esc(x.name || '') + '</span><span class="ko-r">' + r + '</span></div>'; };
  return '<div class="ko2">' + (b.champion ? '<div class="ko2-ch"><span>👑</span><div><b>' + esc(b.champion.name) + '</b><small>بطل التصفيات</small></div></div>' : '') +
    '<div class="ko2-tabs" role="tablist">' + rs.map((r, i) => '<button type="button" role="tab" data-act="ko-tab" data-i="' + i + '" class="' + (i === cur ? 'on' : '') + '" aria-selected="' + (i === cur) + '">' + esc(r.label) + (r.day === b.today && r.matches.some(mine) ? '<i class="ko2-dot"></i>' : '') + '</button>').join('') + '</div>' +
    rs.map((r, i) => '<div class="ko2-pane"' + (i === cur ? '' : ' hidden') + '><p class="ko2-day">' + esc(fmtDate(r.day)) + (r.day === b.today ? ' · اليوم' : '') + '</p>' +
      r.matches.map(m => '<div class="ko2-m' + (mine(m) ? ' me' : '') + '">' + (mine(m) ? '<span class="ko2-tag">' + (r.day === b.today ? 'مواجهتك اليوم' : 'مواجهتك') + '</span>' : '') + p(m.a, m) + '<div class="ko2-vs"><i>ضد</i></div>' + p(m.b, m) + '</div>').join('') + '</div>').join('') +
    '<p class="ko-rule">الأكثر صح يتأهل، وعند التعادل الأسرع. اللي ما يلعب يخسر، وإذا ما لعب الاثنين يتأهل الأعلى ترتيباً.</p></div>';
}
ACTS['ko-tab'] = t => { const w = t.closest('.ko2'); if (!w) return; const i = +t.dataset.i;
  w.querySelectorAll('[data-act="ko-tab"]').forEach((x, k) => { x.classList.toggle('on', k === i); x.setAttribute('aria-selected', k === i); });
  w.querySelectorAll('.ko2-pane').forEach((x, k) => { x.hidden = k !== i; }); };
function honorHtml(b){
  if (!b) return '';
  const pod = b.podium || [];
  if (!pod.length) return '';
  return '<div class="honor"><div class="honor-h">🏅 لوحة الشرف</div>' +
    
    (pod.length ? '<div class="honor-l">' + pod.map((x, i) => '<div><span>' + ['🥇', '🥈', '🥉'][i] + '</span><b>' + esc(x.name) + '</b><small>' + x.pts + ' نقطة</small></div>').join('') + '</div><small class="honor-f">الأعلى نقاطاً في مرحلة جمع النقاط</small>' : '') + '</div>';
}
/* v154 badges with levels: student_home.badges = [{k, n}] (old format {k, on, n} still read) */
const BG2 = [
  { k: 'fast', i: '⚡', n: 'البرق', d: 'إجابة صحيحة في أقل من 3 ثوانٍ', t: [1, 10, 50], u: 'إجابة' },
  { k: 'first', i: '🎯', n: 'أول جولة', d: 'أنهيت أول جولة رسمية', t: [1], u: 'جولة' },
  { k: 'practice', i: '🏆', n: 'المتدرّب', d: 'جولات تدريب', t: [10, 25, 50], u: 'جولة' },
  { k: 'streak', i: '🔥', n: 'متتالي', d: 'أيام لعب وراء بعض', t: [3, 7, 30], u: 'يوم' },
  { k: 'perfect', i: '💯', n: 'كلها صح', d: 'جولة كل أسئلتها صح', t: [1, 5, 20], u: 'جولة' },
  { k: 'correct', i: '📚', n: 'المجتهد', d: 'إجابات صحيحة', t: [25, 100, 500], u: 'إجابة' }];
const BG_LV = [['br', 'برونزي'], ['sv', 'فضي'], ['gd', 'ذهبي']];
function bgVals(){ const h = S.home || {}, v = {}; ((h.badges) || []).forEach(x => {
    const old = { practice10: 'practice', streak3: 'streak' }[x.k] || x.k;
    v[old] = x.n != null ? Number(x.n) : x.on ? (old === 'streak' ? 3 : 1) : 0; });
  if (h.streak && (v.streak || 0) < h.streak) v.streak = h.streak;
  return BG2.map(b => Object.assign({ v: v[b.k] || 0 }, b)); }
const bgLv = b => b.t.filter(x => b.v >= x).length;
function bgCard(b){ const l = bgLv(b), max = l === b.t.length, nx = b.t[l], on = l > 0;
  return '<button class="bg2 ' + (on ? 'on' : 'off') + '" data-act="bg2-det" data-k="' + b.k + '">' + (on ? '<span class="bg2-ok">✓</span>' : '') +
    '<span class="bg2-md">' + b.i + (on && b.t.length > 1 ? '<span class="bg2-lv ' + BG_LV[l - 1][0] + '">' + BG_LV[l - 1][1] + '</span>' : '') + '</span><b>' + b.n + '</b><small>' + b.d + '</small>' +
    (b.t.length > 1 ? '<span class="bg2-tier">' + b.t.map((_, j) => '<i class="' + (j < l ? BG_LV[j][0] : '') + '"></i>').join('') + '</span>' : '') +
    (max ? '<span class="bg2-cnt done">✓ اكتملت</span>' : '<span class="bg2-bar"><i style="width:' + Math.round(Math.min(b.v, nx) * 100 / nx) + '%"></i></span><span class="bg2-cnt">' + Math.min(b.v, nx) + ' من ' + nx + '</span>') + '</button>'; }
function badgesHtml(){ const bs = bgVals(), n = bs.filter(b => bgLv(b) > 0).length;
  const frac = b => { const l = bgLv(b); return l === b.t.length ? -1 : b.v / b.t[l]; };
  const near = bs.filter(b => frac(b) >= 0).sort((a, b) => frac(b) - frac(a))[0];
  const sorted = bs.slice().sort((a, b) => (bgLv(b) > 0) - (bgLv(a) > 0) || frac(b) - frac(a));
  let nh = '';
  if (near && near.v > 0) { const nx = near.t[bgLv(near)], left = nx - near.v;
    nh = '<div class="bg2-next"><span class="bg2-md">' + near.i + '</span><div class="grow"><b>قريباً: ' + near.n + '</b><small>باقي ' + left + ' ' + near.u + '</small><div class="bg2-nb"><i style="width:' + Math.round(near.v * 100 / nx) + '%"></i></div></div></div>'; }
  return '<div class="bg2-h"><b>🏅 شاراتي</b><span>(' + n + ' من ' + bs.length + ')</span></div>' + nh + '<div class="bg2-grid">' + sorted.map(bgCard).join('') + '</div>' +
    (S.home && S.home.streak ? '<p class="bg2-st">🔥 سلسلتك الحالية: ' + S.home.streak + ' يوم متتالي</p>' : ''); }
ACTS['bg2-det'] = t => { const b = bgVals().find(x => x.k === t.dataset.k); if (!b) return; const l = bgLv(b);
  modal('<div class="bg2-ds"><div class="bg2-md big">' + b.i + '</div><h3>' + b.n + '</h3><p>' + b.d + '</p><div class="bg2-steps">' +
    b.t.map((x, j) => '<div class="' + (j < l ? 'done' : '') + '"><i class="' + (b.t.length > 1 ? BG_LV[j][0] : 'rd') + '"></i>' + (b.t.length > 1 ? BG_LV[j][1] + ' · ' : '') + x + ' ' + b.u + '<small>' + (j < l ? '✓ كسبتها' : Math.min(b.v, x) + ' من ' + x) + '</small></div>').join('') +
    '</div><button class="btn" data-act="close-modal">تم</button></div>'); };
/* new-badge popup: compares levels with the last ones this device saw; first visit only stores them */
/* post-round popups one at a time: badge (1) → level (2) → push ask (3) */
const PQ = []; let pqT;
function popQ(p, fn){ PQ.push([p, fn]); PQ.sort((a, b) => a[0] - b[0]); pqRun(); }
function pqRun(){ clearTimeout(pqT); pqT = setTimeout(() => { if (!PQ.length) return; if (document.querySelector('.modal-back,.bg2-win,.play')) return pqRun(); PQ.shift()[1](); pqRun(); }, 700); }
function bgCheck(){ const h = S.home; if (!h || S.demo || !h.student || !h.student.id || !(h.badges || []).some(x => x.k === 'correct')) return;
  const key = 'mc_bg_' + h.student.id, bs = bgVals(), cur = {}; bs.forEach(b => cur[b.k] = bgLv(b));
  let old = null; try { old = JSON.parse(LS.get(key) || 'null'); } catch(e){}
  LS.set(key, JSON.stringify(cur));
  if (!old) return;
  const won = bs.filter(b => cur[b.k] > (old[b.k] || 0)).map(b => [b, cur[b.k]]);
  if (won.length) popQ(1, () => bgWin(won)); }
function bgWin(won){
  document.querySelectorAll('.bg2-win').forEach(x => x.remove());
  const w = document.createElement('div'); w.className = 'bg2-win'; let left = won.slice();
  w.innerHTML = '<div class="bg2-wb"><div class="bg2-stk"></div><div class="bg2-hint">اسحب يمين أو يسار ↔</div><div class="bg2-dots"></div><button class="bg2-sh" data-w="share">📤 شارك الشارة</button><div class="bg2-two"><button class="g" data-w="see">شوف شاراتي</button><button class="r" data-w="ok">تم</button></div></div>';
  document.body.appendChild(w);
  const stk = w.querySelector('.bg2-stk');
  stk.innerHTML = left.map(([b, l]) => '<div class="bg2-c"><small>كسبت شارة جديدة!</small><div class="bg2-glow">' + b.i + (b.t.length > 1 ? '<span class="bg2-lv ' + BG_LV[l - 1][0] + '">' + BG_LV[l - 1][1] + '</span>' : '') + '</div><h3>' + b.n + '</h3><p>' + b.d + '</p></div>').reverse().join('');
  const conf = () => { const cs = ['#C8102E', '#F5B72B', '#1F9D55', '#1E6FD9', '#fff']; for (let i = 0; i < 36; i++) { const d = document.createElement('i'); d.className = 'bg2-cf'; d.style.left = Math.random() * 100 + '%'; d.style.background = cs[i % 5]; d.style.animationDuration = (1.6 + Math.random() * 1.4) + 's'; d.style.animationDelay = Math.random() * .4 + 's'; w.appendChild(d); setTimeout(() => d.remove(), 3500); } };
  const draw = () => { const cs = [...stk.children];
    cs.forEach((c, i) => { const d = cs.length - 1 - i; c.style.transition = 'transform .55s cubic-bezier(.2,.9,.3,1.15),opacity .4s'; c.style.transform = 'translateY(' + (-d * 34) + 'px) scale(' + (1 - d * .08) + ')'; c.style.zIndex = 10 - d; c.style.opacity = d > 2 ? 0 : 1; });
    w.querySelector('.bg2-dots').innerHTML = won.length > 1 ? won.map((_, i) => '<i class="' + (i === won.length - left.length ? 'on' : '') + '"></i>').join('') : '';
    w.querySelector('.bg2-hint').style.visibility = left.length > 1 ? 'visible' : 'hidden';
    const el = cs[cs.length - 1]; if (!el || left.length < 2) return;
    let x0 = null, dx = 0; el.style.touchAction = 'pan-y';
    el.onpointerdown = e => { x0 = e.clientX; dx = 0; el.setPointerCapture(e.pointerId); el.style.transition = 'none'; };
    el.onpointermove = e => { if (x0 == null) return; dx = e.clientX - x0; el.style.transform = 'translateX(' + dx + 'px) rotate(' + dx / 18 + 'deg)'; };
    el.onpointerup = el.onpointercancel = () => { if (x0 == null) return; x0 = null; el.style.transition = 'transform .3s,opacity .3s';
      if (Math.abs(dx) > 80) { el.style.transform = 'translateX(' + (dx > 0 ? 500 : -500) + 'px) rotate(' + dx / 6 + 'deg)'; el.style.opacity = 0; setTimeout(() => { el.remove(); left.shift(); draw(); setTimeout(conf, 250); }, 220); }
      else el.style.transform = ''; }; };
  draw(); conf();
  w.addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (!b) return; if (b.dataset.w === 'share') { const cur = left[0]; if (cur) shareCard('badge', { n: cur[0].n, d: cur[0].d, i: cur[0].i }); return; } w.remove(); if (b.dataset.w === 'see') ACTS['s-tab']({ dataset: { t: 'bd' } }); });
}
ACTS['bg2-try'] = () => { const bs = bgVals(); bgWin([[bs[0], 1], [bs[2], 1], [bs[1], 1]]); };
/* student bottom bar (v106): home · ranking · badges · me. Not shown during a round (the round replaces the page). */
const S_TABS = ['home', 'lb', 'ar', 'bd', 'me'];
function lensMove(nav, i){ const l = nav && nav.querySelector('.lens'); if (!l) return; const cur = nav.dataset.cur != null ? nav.dataset.cur : String(l.style.getPropertyValue('--i')).trim(); nav.dataset.cur = String(i);
  if (cur !== String(i)) { l.classList.add('move'); nav.classList.remove('bump'); void nav.offsetWidth; nav.classList.add('bump'); clearTimeout(l._mv); l._mv = setTimeout(() => { l.classList.remove('move'); nav.classList.remove('bump'); }, 230); } l.style.setProperty('--i', i); }
const S_LN = { home: ic('home'), lb: ic('trophy'), bd: ic('star'), me: ic('user') };
/* v306: keep the student tab bar node on screen between pages (no icon flicker), like the teacher bar */
/* v612: the old tab bar never leaves the page while switching tabs (detaching it made iOS repaint the icons = blink) */
function sPut(html){ const old = $app.querySelector(':scope > .s-nav'); const tp = document.createElement('template'); tp.innerHTML = html; const nw = [...tp.content.children].find(e => e.classList.contains('s-nav'));
  const ob = old ? old.querySelectorAll('button') : [], nb = nw ? nw.querySelectorAll('button') : [];
  if (!old || !nw || ob.length !== nb.length) { $app.innerHTML = html; return; }
  let k = 0; nb.forEach((b, j) => { const on = b.classList.contains('on'); if (on) k = j; ob[j].classList.toggle('on', on); ob[j].classList.remove('hover'); if (on) ob[j].setAttribute('aria-current', 'page'); else ob[j].removeAttribute('aria-current'); });
  nw.remove();
  /* v622: keep the top bar (character + bell) too when it is unchanged, so the picture doesn't flash */
  const ot = $app.querySelector(':scope > .s-top'), nt = [...tp.content.children].find(e => e.classList.contains('s-top'));
  const keepTop = ot && nt && ot.querySelector('.s-meav') && nt.querySelector('.s-meav') && ot.querySelector('.s-meav').innerHTML === nt.querySelector('.s-meav').innerHTML;
  if (keepTop) nt.remove();
  [...$app.childNodes].forEach(n => { if (n !== old && !(keepTop && n === ot)) n.remove(); }); $app.insertBefore(tp.content, keepTop ? ot : old); lensMove(old, k); }
const S_OUT = () => '<button class="avatar av-btn s-out" data-act="s-logout-ask" aria-label="خروج">' + ic('logout') + '</button>'; /* v542 (Khalid): logout = door icon top-left on every student screen; v556: inside fixed top bar .s-top (same place on every tab, content scrolls under it) */
function sNav(cur){ const TB = S.solo ? ['lb', 'ar', 'me'] : S_TABS, i = Math.max(0, TB.indexOf(cur)), p = S.navPrev == null ? i : S.navPrev; S.navPrev = i;
  setTimeout(() => requestAnimationFrame(() => lensMove(document.querySelector('.s-nav'), i)), 20);
  const sv = S.home && S.home.student; /* v612 (Khalid 👍): header like the teacher: my character (→ «أنا») + bell; logout moved to «أنا» */
  /* v673 (Khalid «نفذ»): the top bar (character + bell) only on a class student's «صفّي»; none on the arena, other tabs, or for solo players */
  return (S.solo || cur !== 'home' ? '' : '<div class="s-top"><button class="avatar av-btn s-meav" data-act="s-tab" data-t="me" aria-label="أنا">' + (sv && sv.avatar ? avI(sv.avatar) : esc(((sv && sv.name) || '?').trim()[0] || '?')) + '</button>' + (S.solo ? '' : '<button class="avatar av-btn s-bell" data-act="s-msgs" aria-label="رسائل المعلم">' + ic('bell') + '<span class="bdg" style="display:none"></span></button>') + '</div>') + '<nav class="s-nav' + (S.solo ? ' s-nav3' : '') + '"><span class="lens" style="--i:' + p + ';--n:' + (S.solo ? 3 : 5) + '"></span>' + (S.solo ? [['lb', S_LN.lb, 'المراكز'], ['ar', '', 'الحلبة'], ['me', S_LN.me, 'أنا']] : [['home', S_LN.home, 'صفّي'], ['lb', S_LN.lb, 'المراكز'], ['ar', '', 'الحلبة'], ['bd', S_LN.bd, 'شاراتي'], ['me', S_LN.me, 'أنا']]).map(x => '<button class="' + (cur === x[0] ? 'on' : '') + (x[0] === 'ar' ? ' s-ar' : '') + '" data-act="s-tab" data-t="' + x[0] + '"' + (x[0] === 'ar' ? ' aria-label="الحلبة"' : '') + (cur === x[0] ? ' aria-current="page"' : '') + '>' + (x[0] === 'ar' ? '<span class="i sq">' + NAV_SQ + '</span>' : x[1] + '<span>' + x[2] + '</span>') + '</button>').join('') + '</nav>'; }
function sPage(t, body){ const th = document.body.dataset.theme || 'mid'; document.body.classList.remove('ar-lock'); { const cur = $app.querySelector(':scope > .sh'); if (cur && !cur.querySelector('.s-back')) S.pgSnap = cur.outerHTML; } S.tab = t; closeModals(); stopTimer(); clearInterval(S.cdT);
  sPut('<div class="sh s-tabpg pvx">' + body + '</div>' + sNav(t)); scrollTo(0, 0); bellBadge(); }
/* ===== v275 الحلبة (public arena), phase 1: 60 levels on a stopwatch dial, duel vs a recorded round, tug of war =====
   Server: sql/arena.sql (arena_home / arena_start / arena_served / arena_answer). */
const AR = { h: null, r: null, gen: 0, busy: false, tm: null, ot: 0, lock: false };
/* v621 (Khalid 👍): 3D floating-island art per subject card (img/ar/*.webp from his ChatGPT renders) */
const AR_IMG = { 'القرآن الكريم': 'qrn', 'التربية الإسلامية': 'isl', 'عامة': 'gen', 'اللغة العربية': 'ara', 'اللغة الإنجليزية': 'eng', 'الرياضيات': 'mth', 'العلوم': 'sci', 'الاجتماعيات': 'soc' };
const AR_COL = { r: ['#FF453A', '#B3261E'], b: ['#0A84FF', '#0A5FCC'], y: ['#FFD60A', '#8F6B00'], g: ['#30D158', '#1B8A3A'] };
const AR_SUBJ = {
  'cont:asia': { n: 'آسيا', c: 'g', b: ['globe', 'pin', 'flag'] }, 'cont:africa': { n: 'أفريقيا', c: 'y', b: ['globe', 'pin', 'flag'] }, 'cont:europe': { n: 'أوروبا', c: 'b', b: ['globe', 'pin', 'flag'] },
  'cont:americas': { n: 'الأمريكتين', c: 'r', b: ['globe', 'pin', 'flag'] }, 'cont:oceania': { n: 'أستراليا', c: 'g', b: ['globe', 'pin', 'flag'] },
  'sol:mercury': { n: 'عطارد', c: 'y', b: ['star', 'star', 'star'] }, 'sol:venus': { n: 'الزهرة', c: 'y', b: ['star', 'star', 'star'] }, 'sol:earth': { n: 'الأرض', c: 'b', b: ['star', 'star', 'star'] }, 'sol:mars': { n: 'المريخ', c: 'r', b: ['star', 'star', 'star'] },
  'sol:jupiter': { n: 'المشتري', c: 'y', b: ['star', 'star', 'star'] }, 'sol:saturn': { n: 'زحل', c: 'y', b: ['star', 'star', 'star'] }, 'sol:uranus': { n: 'أورانوس', c: 'b', b: ['star', 'star', 'star'] }, 'sol:neptune': { n: 'نبتون', c: 'b', b: ['star', 'star', 'star'] },
  'art:colors': { n: 'الألوان', c: 'r', b: ['star', 'star', 'star'] }, 'art:khatt': { n: 'الخط العربي', c: 'y', b: ['star', 'star', 'star'] }, 'art:arch': { n: 'العمارة', c: 'b', b: ['star', 'star', 'star'] },
  'art:craft': { n: 'الحرف اليدوية', c: 'g', b: ['star', 'star', 'star'] }, 'art:cartoon': { n: 'الرسوم المتحركة', c: 'r', b: ['star', 'star', 'star'] },
  'hist:seerah': { n: 'السيرة النبوية', c: 'g', b: ['star', 'star', 'star'] }, 'hist:caliphs': { n: 'الخلفاء الراشدون', c: 'y', b: ['star', 'star', 'star'] }, 'hist:states': { n: 'الدول الإسلامية', c: 'b', b: ['star', 'star', 'star'] }, 'hist:scholars': { n: 'العلماء', c: 'r', b: ['star', 'star', 'star'] },
  'hist:kuwait': { n: 'تاريخ الكويت', c: 'g', b: ['star', 'star', 'star'] }, 'hist:prophets': { n: 'قصص الأنبياء', c: 'g', b: ['star', 'star', 'star'] }, 'hist:ancient': { n: 'الحضارات القديمة', c: 'y', b: ['star', 'star', 'star'] }, 'hist:voyages': { n: 'الرحلات والاكتشافات', c: 'b', b: ['star', 'star', 'star'] },
  'القرآن الكريم': { n: 'قرآن', c: 'g', b: ['star', 'moon', 'star'] },
  'التربية الإسلامية': { n: 'إسلامية', c: 'g', b: ['moon', 'kaaba', 'dome'] },
  'الاجتماعيات': { n: 'اجتماعيات', c: 'b', b: ['globe', 'pin', 'flag'] },
  'عامة': { n: 'ذكاء وسرعة', c: 'y', b: ['?', 'bulb', '!'] },
  'اللغة العربية': { n: 'عربي', c: 'r', b: ['أ', 'ب', 'ت'] },
  'اللغة الإنجليزية': { n: 'إنجليزي', c: 'b', b: ['A', 'B', 'C'] },
  'الرياضيات': { n: 'رياضيات', c: 'y', b: ['+', '×', '='] },
  'العلوم': { n: 'علوم', c: 'g', b: ['?', 'bulb', '!'] }
};
/* v508 (Khalid, soft opening): the student arena shows only Islamic + the general card (general, quick, memory); add names here to show the rest later */
const AR_SHOW = ['القرآن الكريم', 'التربية الإسلامية', 'اللغة العربية', 'الرياضيات', 'العلوم', 'اللغة الإنجليزية', 'الاجتماعيات', 'عامة'];
/* v932 (Khalid approved the worlds plan 2026-12-01): every island says its topic under its name, so nobody enters «عطارد» blind */
const AR_T = {"cont:asia": "🌏 دول آسيا والخليج", "cont:africa": "🦁 دول أفريقيا", "cont:europe": "🏰 دول أوروبا", "cont:americas": "🗽 دول الأمريكتين", "cont:oceania": "🌊 أستراليا والمحيطات", "sol:mercury": "⚡ سرعة بديهة وألغاز", "sol:venus": "⭐ مشاهير وشخصيات", "sol:earth": "🐪 حيوانات وطبيعة", "sol:mars": "⚽ رياضة العالم", "sol:jupiter": "🪐 الكواكب والقمر", "sol:saturn": "🎬 كرتون ومسلسلات", "sol:uranus": "💡 اختراعات وماركات", "sol:neptune": "🚀 النجوم والكون والرحلات", "art:colors": "🎨 ألوان ورسم ورسّامين", "art:khatt": "✒️ الخط العربي وأدواته", "art:arch": "🕌 مساجد ومباني", "art:craft": "🧶 سدو وصياغة وحِرف", "hist:seerah": "🕋 حياة النبي ﷺ", "hist:prophets": "📖 قصص الأنبياء", "hist:caliphs": "🏛️ الخلفاء الراشدون", "hist:states": "🗺️ الدول الإسلامية", "hist:scholars": "🔭 علماء المسلمين", "hist:ancient": "🏺 الحضارات القديمة", "hist:voyages": "⛵ الرحلات والاكتشافات"};
function arSubj(s, i){ if (kwIx(s) >= 0) return { n: KW[kwIx(s)][0], c: 'b', b: ['star', 'star', 'star'] }; if (s === 'isl:mix') return { n: 'خلطة الديرة', c: 'b', b: ['star', 'star', 'star'] }; return AR_SUBJ[s] || { n: s, c: 'rbyg'[(i || 0) % 4], b: ['?', 'bulb', '!'] }; }
function arGlyph(g, ink){
  if (g === 'moon') return '<path d="M33 12a20 20 0 1 0 16 31A16.5 16.5 0 1 1 33 12z" fill="' + ink + '"/>';
  if (g === 'star') return '<path d="M30 9l5.2 6.3 8.1-.9-.9 8.1 6.3 5.2-6.3 5.2.9 8.1-8.1-.9L30 46.400l-5.2-6.3-8.1.9.9-8.1-6.3-5.2 6.3-5.2-.9-8.1 8.1.9z" fill="' + ink + '"/>';
  if (g === 'book') return '<path d="M29 17c-5-3.500-11-4.500-17-4.500v29c6 0 12 1 17 4.500z" fill="' + ink + '"/><path d="M31 17c5-3.500 11-4.500 17-4.500v29c-6 0-12 1-17 4.500z" fill="' + ink + '"/>';
  if (g === 'kaaba') return '<path d="M15 10h30a2 2 0 0 1 2 2v7H13v-7a2 2 0 0 1 2-2z" fill="' + ink + '"/><path d="M13 22.500h34V48a2 2 0 0 1-2 2H15a2 2 0 0 1-2-2z" fill="' + ink + '"/><path d="M17 26.500h4M24 26.500h4M31 26.500h4M38 26.500h5" stroke="#fff" stroke-width="1.800" stroke-linecap="round"/>';
  if (g === 'dome') return '<path d="M30 9v6" stroke="' + ink + '" stroke-width="3" stroke-linecap="round"/><path d="M14 38c0-12 7-19 16-23 9 4 16 11 16 23z" fill="' + ink + '"/><rect x="11" y="38" width="38" height="9" rx="3" fill="' + ink + '"/>';
  if (g === 'globe') return '<circle cx="30" cy="30" r="18" fill="none" stroke="' + ink + '" stroke-width="4"/><path d="M12 30h36M30 12c-9 9-9 27 0 36M30 12c9 9 9 27 0 36" fill="none" stroke="' + ink + '" stroke-width="3"/>';
  if (g === 'pin') return '<path d="M30 10c-9 0-15 6.500-15 14.500C15 35 30 50 30 50s15-15 15-25.500C45 16.500 39 10 30 10z" fill="' + ink + '"/><circle cx="30" cy="24.500" r="6" fill="#fff"/>';
  if (g === 'flag') return '<path d="M17 10v40" stroke="' + ink + '" stroke-width="4" stroke-linecap="round"/><path d="M19 12h26l-7 9 7 9H19z" fill="' + ink + '"/>';
  if (g === 'bulb') return '<path d="M30 9a15 15 0 0 0-9 27c1.500 1.200 2 2.500 2 4h14c0-1.500.5-2.800 2-4A15 15 0 0 0 30 9z" fill="' + ink + '"/><rect x="24" y="43" width="12" height="7" rx="3" fill="' + ink + '"/>';
  const lat = /[A-Za-z+×=?!]/.test(g);
  return '<text x="30" y="' + (lat ? 43 : 42) + '" text-anchor="middle" font-family="' + (lat ? 'Arial Black,Arial,sans-serif' : 'Cairo,sans-serif') + '" font-weight="900" font-size="' + (lat ? 36 : 36) + '" fill="' + ink + '">' + g + '</text>';
}
function arArt(d){ const ink = AR_COL[d.c][1], pos = [[20, 34, -11], [86, 50, 7], [28, 112, -5]];
  return '<svg class="ar-art" viewBox="0 0 252 258" aria-hidden="true">' + d.b.map((g, i) => '<g transform="translate(' + pos[i][0] + ' ' + pos[i][1] + ') rotate(' + pos[i][2] + ' 30 30)"><g class="ar-blk"><rect x="0" y="6" width="60" height="60" rx="15" fill="rgba(0,0,0,.28)"/><rect width="60" height="60" rx="15" fill="#fff"/>' + arGlyph(g, ink) + '</g></g>').join('') + '</svg>'; }
const AR_SK={a:['#f6d3b3','#e3b08a'],b:['#e9bb93','#cf9a6f'],c:['#c98f63','#a9744b']};
const AR_AV={
 b1:{k:'ghutra',bg:'#C8102E',sk:'b',m:'smile',cl:'#fff'},
 b2:{k:'shmagh',bg:'#3A3A3C',sk:'c',m:'grin',cl:'#fff'},
 b3:{k:'cap',bg:'#0A84FF',sk:'a',m:'smirk',c:'#FFD60A',cl:'#fff'},
 b4:{k:'hair',bg:'#30D158',sk:'b',m:'grin',c:'#2a1d16',cl:'#0A84FF',gl:1},
 g1:{k:'hijab',bg:'#0A84FF',sk:'a',m:'smile',c:'#ff8fb3',c2:'#e56d96'},
 g2:{k:'hijab',bg:'#FFD60A',sk:'c',m:'grin',c:'#23b5a6',c2:'#178f83',gl:1},
 g3:{k:'hijab',bg:'#C8102E',sk:'b',m:'smile',c:'#f3f1fa',c2:'#cfcbe0'},
 g4:{k:'bow',bg:'#30D158',sk:'a',m:'grin',c:'#3a2418',cl:'#fff'}
};
let AR_UID=0;
function arFace(id){
  const a=AR_AV[id], u='arc'+(++AR_UID), [sk,sk2]=AR_SK[a.sk], cov=a.k==='ghutra'||a.k==='shmagh'||a.k==='hijab';
  const rays=Array.from({length:8},(_,i)=>`<path d="M50 50L${(50+90*Math.cos(i*Math.PI/4-.16)).toFixed(1)} ${(50+90*Math.sin(i*Math.PI/4-.16)).toFixed(1)}L${(50+90*Math.cos(i*Math.PI/4+.16)).toFixed(1)} ${(50+90*Math.sin(i*Math.PI/4+.16)).toFixed(1)}z" fill="#fff" opacity=".09"/>`).join('');
  const mouth={smile:'<path d="M42 62q8 7 16 0" stroke="#3a2015" stroke-width="2.6" fill="none" stroke-linecap="round"/>',
    grin:'<path d="M41 60h18a9 9 0 0 1-18 0z" fill="#3a2015"/><path d="M43 60h14v3.200H43z" fill="#fff"/>',
    smirk:'<path d="M43 63q9 4 15-3" stroke="#3a2015" stroke-width="2.6" fill="none" stroke-linecap="round"/>'}[a.m];
  const rx=cov?17.500:21;
  const face=`<ellipse cx="50" cy="51" rx="${rx}" ry="21" fill="${sk}"/>
    <ellipse cx="38.500" cy="58" rx="4.200" ry="3" fill="#ff7b7b" opacity=".35"/><ellipse cx="61.500" cy="58" rx="4.200" ry="3" fill="#ff7b7b" opacity=".35"/>
    <ellipse cx="42" cy="49" rx="4.200" ry="5" fill="#fff"/><ellipse cx="58" cy="49" rx="4.200" ry="5" fill="#fff"/>
    <circle cx="42.800" cy="49.800" r="2.900" fill="#2b1810"/><circle cx="58.800" cy="49.800" r="2.900" fill="#2b1810"/>
    <circle cx="43.800" cy="48.600" r="1" fill="#fff"/><circle cx="59.800" cy="48.600" r="1" fill="#fff"/>
    <path d="M37.500 42.500q4.500-3 9-.800M53.500 41.700q4.500-2.200 9 .800" stroke="#3a2015" stroke-width="2.200" fill="none" stroke-linecap="round"/>
    ${a.m==='smirk'?'':''}${mouth}
    ${a.gl?'<g fill="none" stroke="#1b1b1f" stroke-width="2.200"><circle cx="42" cy="49.500" r="6.800"/><circle cx="58" cy="49.500" r="6.800"/><path d="M48.800 49h2.400"/></g>':''}`;
  const neck=`<rect x="44" y="66" width="12" height="12" rx="4" fill="${sk2}"/>`;
  const body=c=>`<path d="M16 104c0-18 14-28 34-28s34 10 34 28z" fill="${c}"/><path d="M42 77q8 8 16 0" stroke="rgba(0,0,0,.18)" stroke-width="2.500" fill="none" stroke-linecap="round"/>`;
  const ears=`<circle cx="29.500" cy="52" r="4.500" fill="${sk2}"/><circle cx="70.500" cy="52" r="4.500" fill="${sk2}"/>`;
  let g='';
  if(a.k==='ghutra'||a.k==='shmagh'){
    const f=a.k==='shmagh'?`url(#p${u})`:'#fff', sh=a.k==='shmagh'?'rgba(120,10,25,.35)':'#d9dbe3';
    g=`${a.k==='shmagh'?`<defs><pattern id="p${u}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#fff"/><rect width="3.500" height="3.500" fill="#d2283f"/><rect x="3.500" y="3.500" width="3.500" height="3.500" fill="#d2283f"/></pattern></defs>`:''}
      <path d="M23 50C21 16 79 16 77 50L86 100H14z" fill="${f}"/>
      <path d="M26 60L20 98M74 60l6 38" stroke="${sh}" stroke-width="2.500" stroke-linecap="round"/>
      ${body('#fff')}${neck}${face}
      <path d="M30.500 44C31 26 69 26 69.500 44 58 37.500 42 37.500 30.500 44z" fill="${f}"/>
      <path d="M27 36.500q23-13 46 0" stroke="#15151a" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M29.500 30q20.500-11.500 41 0" stroke="#15151a" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  }
  if(a.k==='cap') g=`${body(a.cl)}${neck}${ears}<path d="M29 48C27 34 36 28 50 28s23 6 21 20z" fill="#2a1d16"/>${face}
      <path d="M28 44C28 22 72 22 72 44 58 39 42 39 28 44z" fill="${a.c}"/><path d="M28 44c14-5 30-5 44 0" stroke="rgba(0,0,0,.2)" stroke-width="2" fill="none"/>
      <path d="M20 45.500c2-5 16-6.500 34-3.500l-1 5.500c-12-1.500-24-1-33 2.500z" fill="${a.c}"/><path d="M20 45.500c9-3.500 21-4 33-2.500" stroke="rgba(0,0,0,.25)" stroke-width="2" fill="none"/>
      <circle cx="50" cy="26" r="2.600" fill="#fff"/>`;
  if(a.k==='hair') g=`${body(a.cl)}${neck}${ears}${face}
      <path d="M28 47C24 30 34 23 41 26c1-5 8-7 12-3 6-4 14 0 14 5 6 1 9 10 5 19-3-7-8-11-13-10-4 1-7-2-9-4-3 5-9 4-12 5-5 2-8 5-10 9z" fill="${a.c}"/>`;
  if(a.k==='hijab') g=`<path d="M21 52C19 16 81 16 79 52c0 18 6 32 10 48H11c4-16 10-30 10-48z" fill="${a.c}"/>
      <path d="M30 70c6 8 14 11 20 11s14-3 20-11" stroke="${a.c2}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M26 82q24 12 48 0" stroke="${a.c2}" stroke-width="2.500" fill="none" stroke-linecap="round" opacity=".7"/>
      ${face}
      <path d="M32 44C33 28 67 28 68 44 58 36.500 42 36.500 32 44z" fill="${a.c2}"/>
      <path d="M31 46C31 24 69 24 69 46" stroke="${a.c}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  if(a.k==='bow') g=`<path d="M25 52C22 22 78 22 75 52l5 36H20z" fill="${a.c}"/>${body(a.cl)}${neck}${ears}${face}
      <path d="M28 49C26 30 40 24 50 26c12-3 24 5 22 23-5-9-13-13-22-13s-17 4-22 13z" fill="${a.c}"/>
      <path d="M64 26l-10-6v12zM64 26l10-6v12z" fill="#F5B72B"/><circle cx="64" cy="26" r="3.400" fill="#ffd96b"/>`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="${u}"><circle cx="50" cy="50" r="50"/></clipPath></defs><g clip-path="url(#${u})"><rect width="100" height="100" fill="${a.bg}"/>${rays}${g}</g></svg>`;
}
const AR_EM={
 laugh:'<circle cx="20" cy="20" r="18" fill="#F5B72B"/><path d="M10 16q4-5 7 0M23 16q4-5 7 0" stroke="#3b2500" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M10 22h20a10 10 0 0 1-20 0z" fill="#3b2500"/><path d="M14 28q6-4 12 0a10 10 0 0 1-12 0z" fill="#ff6b81"/>',
 cry:'<circle cx="20" cy="20" r="18" fill="#F5B72B"/><path d="M10 15l6 2M30 15l-6 2" stroke="#3b2500" stroke-width="2.5" stroke-linecap="round"/><path d="M14 30q6-6 12 0" stroke="#3b2500" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M12 19c-3 5-3 9 0 9s3-4 0-9zM28 19c-3 5-3 9 0 9s3-4 0-9z" fill="#4db8ff"/>',
 strong:'<path d="M8 28c0-9 4-14 9-14l2-8h7l-1 9c6 1 9 5 9 11 0 6-5 9-13 9S8 33 8 28z" fill="#f1c9a5"/><path d="M17 15c2 4 5 5 9 4" stroke="#b98a62" stroke-width="2.5" fill="none" stroke-linecap="round"/>',
 fire:'<path d="M20 3c2 7 10 10 10 20a10 10 0 0 1-20 0c0-5 3-7 4-11 2 2 3 3 4 5 1-5 0-9 2-14z" fill="#ff5a1f"/><path d="M20 20c2 3 5 4 5 8a5 5 0 0 1-10 0c0-3 3-4 5-8z" fill="#F5B72B"/>',
 clap:'<path d="M9 22l8-12 4 3-4 7 9-9 4 4-7 8 6-4 3 4-12 12c-5 4-12 0-13-6z" fill="#f1c9a5"/><path d="M27 5l1 4M33 8l-3 3M35 14l-4 1" stroke="#F5B72B" stroke-width="2.5" stroke-linecap="round"/>',
 wow:'<circle cx="20" cy="20" r="18" fill="#F5B72B"/><circle cx="13" cy="16" r="3" fill="#3b2500"/><circle cx="27" cy="16" r="3" fill="#3b2500"/><ellipse cx="20" cy="28" rx="4.5" ry="6" fill="#3b2500"/>'
};
const AR_EMN = { laugh: 'ضحك', cry: 'بكاء', strong: 'قوة', fire: 'نار', clap: 'تصفيق', wow: 'واو' };
const AR_W = { b: ['صقر','فهد','نجم','بطل','ذيب','فارس','برق','نسر','أسد','سهم'], g: ['نجمة','فراشة','قمر','بطلة','لؤلؤة','وردة','شمس','غزالة','ريم','نسمة'], x: ['الحلبة','الدقيقة','الذكاء','السرعة','العلم','المعرفة'] };
/* v630 (Khalid): 3D reaction icons from his ChatGPT set */
const AR_EMI = { wow: 100, clap: 101, fire: 102, strong: 103, cry: 104, laugh: 105 };
function arEm(k){ return AR_EMI[k] ? '<img class="ar-emi" src="img/ic/' + AR_EMI[k] + '.png" alt="" draggable="false" decoding="sync">' : '<svg viewBox="0 0 40 40" aria-hidden="true">' + AR_EM[k] + '</svg>'; }
/* v877 (Khalid «في كل العوالم يطلع النوخذة»): each world's bot opponent is its own host */
const AR_HOST = { isl: ['النوخذة علي ناصر النجدي', 'av/host-isl.webp?v=1', '⛵'], cur: ['ابن سينا', 'av/host-cur.webp?v=2', '📚'], cont: ['ابن بطوطة', 'av/host-cont.webp?v=2', '🧭'], sol: ['عباس بن فرناس', 'av/host-sol.webp?v=2', '🚀'], art: ['المعمار سنان', 'av/host-art.webp?v=2', '🎨'], hist: ['ابن خلدون', 'av/host-hist.webp?v=2', '📜'] };
function arHostK(subj){ const m = /^(\w+):/.exec(subj || ''); return m && AR_HOST[m[1]] ? m[1] : (typeof AR !== 'undefined' && AR.w === 'cur' && subj && subj !== '*') ? 'cur' : 'isl'; }
function arAv(av, name, cls, dr){ if (dr && String(dr).indexOf('bot') === 0) return '<span class="ar-av ar-bot' + (cls ? ' ' + cls : '') + '"><span class="avi"><img src="' + (AR_HOST[String(dr).slice(4)] || AR_HOST.isl)[1] + '" alt="" draggable="false"></span></span>';
  if (/^[bg][1-4]$/.test(dr || '') && !AV_IMG[av]) av = 'p' + ((dr.charAt(0) === 'g' ? 6 : 0) + +dr.charAt(1));
  return '<span class="ar-av' + (cls ? ' ' + cls : '') + '">' + (av ? avI(av) : esc(String(name || '؟').trim().charAt(0))) + '</span>'; }
/* «لقبك وشكلك»: the nickname is rolled from fixed word lists (never typed), the look is one of eight drawn characters */
function arRoll(g, not){ const pk = a => a[Math.floor(Math.random() * a.length)]; let n; do { n = pk(AR_W[g]) + ' ' + pk(AR_W.x); } while (n === not); return n; }
function arPfHtml(){ const f = AR.pf;
  return '<h3>صورتك</h3>' + (f.fix ? '' : '<div class="ar-pfg">' + [['b', 'ولد'], ['g', 'بنت']].map(x => '<button class="' + (f.g === x[0] ? 'on' : '') + '" data-act="ar-pf-g" data-g="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>') +
    '<button class="ar-pfp" data-act="ar-pf-pic">' + arAv((AR.h || {}).avatar, f.nick, '', f.av) + '<span>غيّر صورتك</span></button>' +
    '<button class="btn" data-act="ar-pf-save">حفظ</button><p class="ar-pfh">اسمك باللعب: <b dir="ltr">' + esc(f.nick) + '</b></p>'; }
function arPfDraw(){ const el = document.getElementById('ar-pf'); if (el) el.innerHTML = arPfHtml(); }
function arProfile(){ const h = AR.h || {}, st = (S.home && S.home.student) || {};
  const fix = st.gender === 'f' || st.gender === 'm', g = fix ? (st.gender === 'f' ? 'g' : 'b') : h.av ? h.av.charAt(0) : 'b', w = String(h.nick || '').split(' ');
  AR.pf = { g, fix, av: h.av && h.av.charAt(0) === g ? h.av : g + '1', nick: h.nick || '' };
  closeModals(); modal('<div class="ar-pf" id="ar-pf">' + arPfHtml() + '</div>'); }
ACTS['ar-pf'] = () => { if (AR.h && !S.demo) arProfile(); };
ACTS['ar-pf-g'] = t => { const f = AR.pf, g = t.dataset.g; if (!f || f.g === g) return; f.g = g; f.av = g + f.av.charAt(1); arPfDraw(); };
ACTS['ar-pf-av'] = t => { if (!AR.pf) return; AR.pf.av = t.dataset.v; arPfDraw(); };
ACTS['ar-pf-roll'] = () => { const f = AR.pf; if (!f) return; f.nick = arRoll(f.g, f.nick); arPfDraw(); FX.tick && FX.tick(); };
ACTS['ar-pf-save'] = async t => { const f = AR.pf; if (!f || t.disabled) return; t.disabled = true;
  try { const pr = await rpc('arena_profile', { p_token: S.token, p_nick: f.nick, p_av: f.av }); if (AR.h) { AR.h.nick = (pr && pr.nick) || AR.h.nick; AR.h.av = f.av; AR.h.setup = false; } closeModals(); if (S.tab === 'ar') arDraw(); }
  catch(e){ t.disabled = false; toast(errMsg(e)); } };
/* reactions: no chat, six drawn faces, three per round; the opponent's recorded ones replay at the moment they were sent */
function arMuted(){ return LS.get('mc_ar_mute') === '1'; }
function arBubble(id, k){ const el = document.getElementById(id); if (!el || !AR_EM[k]) return; const b = document.createElement('span'); b.className = 'ar-bub'; b.innerHTML = arEm(k); el.appendChild(b); setTimeout(() => b.remove(), 1800); }
function arEmoHtml(){ const r = AR.r, m = arMuted();
  return '<div class="ar-emo' + (m ? ' off' : '') + '" id="ar-emo">' + (m ? '<button class="mute" data-act="ar-mute">التفاعلات مقفلة · شغّلها</button>'
    : Object.keys(AR_EM).map(k => '<button data-act="ar-emo" data-k="' + k + '"' + (r.emoN > 0 ? '' : ' disabled') + ' aria-label="' + AR_EMN[k] + '">' + arEm(k) + '</button>').join('') +
      '<button class="mute" data-act="ar-mute" aria-label="اقفل التفاعلات"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 10h22a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H19l-7 6v-6H9a4 4 0 0 1-4-4V14a4 4 0 0 1 4-4z" fill="none" stroke="#98989F" stroke-width="3" stroke-linejoin="round"/><path d="M7 34L33 6" stroke="#98989F" stroke-width="3.5" stroke-linecap="round"/></svg></button>') + '</div>'; }
/* Khalid 2026-11-30: reactions moved from the round to the result: one tap, one face */
/* the face flies from the button to the opponent's picture and pops there */
function arFly(from, to, k){ const a = from.getBoundingClientRect(), el = document.getElementById(to); if (!el) return arBubble(to, k); const b = el.getBoundingClientRect(), f = document.createElement('span'); f.className = 'ar-fly'; f.innerHTML = arEm(k);
  f.style.left = a.left + 'px'; f.style.top = a.top + 'px'; f.style.width = a.width + 'px'; f.style.height = a.height + 'px'; document.body.appendChild(f);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height * .25 - (a.top + a.height / 2);
  f.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${dx * .5}px,${dy * .5 - 60}px) scale(1.6)`, offset: .5 }, { transform: `translate(${dx}px,${dy}px) scale(1.8)` }], { duration: 750, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).onfinish = () => { f.remove(); arBubble(to, k); }; }
ACTS['ar-remo'] = t => { const w = document.getElementById('ar-remo'), r = AR.r; if (!w || w.classList.contains('sent')) return; w.classList.add('sent'); t.classList.add('on'); haptic && haptic(); arFly(t, 'ar-oav', t.dataset.k);
  if (r && r.round) rpc('arena_emote', { p_token: S.token, p_round: r.round, p_k: t.dataset.k, p_t: -1 }).catch(() => {}); };
ACTS['ar-mute'] = () => { LS.set('mc_ar_mute', arMuted() ? '0' : '1'); const el = document.getElementById('ar-emo'); if (el && AR.r) el.outerHTML = arEmoHtml(); };
ACTS['ar-emo'] = t => { const r = AR.r; if (!r || !(r.emoN > 0)) return; r.emoN--; arBubble('ar-mav', t.dataset.k);
  if (r.emoN <= 0) document.querySelectorAll('#ar-emo button[data-k]').forEach(b => { b.disabled = true; });
  rpc('arena_emote', { p_token: S.token, p_round: r.round, p_k: t.dataset.k, p_t: AR.lock ? 0.5 : Math.round((performance.now() - (AR.q0 || 0)) / 100) / 10 }).catch(() => {}); };
/* the dial: 60 ticks = 60 levels, the red hand is where you are; gates mark where 4 and 6 questions open */
function arDial(l){
  const C = 118, lvl = l.n; let t = '';
  for (let i = 1; i <= 60; i++) { const a = i * 6 * Math.PI / 180, big = i % 5 === 0, r1 = big ? 97 : 101, r2 = 112;
    const col = i < lvl ? (i <= 10 ? '#D08B4A' : i <= 30 ? '#C9CED6' : '#F5B72B') : i === lvl ? '#fff' : '#2A2A2E';
    t += '<line' + (i === lvl ? ' class="ar-cur"' : '') + ' x1="' + (C + r1 * Math.sin(a)).toFixed(1) + '" y1="' + (C - r1 * Math.cos(a)).toFixed(1) + '" x2="' + (C + r2 * Math.sin(a)).toFixed(1) + '" y2="' + (C - r2 * Math.cos(a)).toFixed(1) + '" stroke="' + col + '" stroke-width="' + (i === lvl ? 5 : big ? 4 : 3) + '" stroke-linecap="round"/>'; }
  const gate = (i, txt) => { const a = i * 6 * Math.PI / 180, x = (C + 84 * Math.sin(a)).toFixed(1), y = C - 84 * Math.cos(a), open = lvl >= i;
    return '<circle cx="' + x + '" cy="' + y.toFixed(1) + '" r="10" fill="' + (open ? '#F5B72B' : '#1C1608') + '" stroke="#F5B72B" stroke-width="1.5"/><text x="' + x + '" y="' + (y + 4.5).toFixed(1) + '" text-anchor="middle" font-family="Cairo,sans-serif" font-weight="900" font-size="13" fill="' + (open ? '#3B2500' : '#F5B72B') + '">' + txt + '</text>'; };
  const R = 62, L = 2 * Math.PI * R, p = Math.min(1, l.into / l.need);
  return '<svg class="ar-dial-svg" viewBox="0 0 236 236" aria-hidden="true"><circle cx="118" cy="118" r="116" fill="#0C0C0D" stroke="#1D1D20" stroke-width="2"/>' + t + gate(11, '4') + gate(31, '6') +
    '<circle cx="118" cy="118" r="62" fill="none" stroke="#232326" stroke-width="6"/><circle cx="118" cy="118" r="62" fill="none" stroke="#F5B72B" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + (L * p).toFixed(1) + ' ' + L.toFixed(1) + '" transform="rotate(-90 118 118)"/>' +
    '<g class="ar-hand" style="transform:rotate(' + (lvl * 6) + 'deg)"><line x1="118" y1="52" x2="118" y2="24" stroke="#C8102E" stroke-width="5" stroke-linecap="round"/><circle cx="118" cy="24" r="4.5" fill="#C8102E"/></g></svg>';
}
async function arHome(){
  S.tab = 'ar'; const g = ++AR.gen; clearTimeout(AR.ot); AR.tm = null;
  if (S.demo) return sPage('ar', '<div class="s-pgc"><p class="muted center">الحلبة تظهر في الحساب الفعلي.</p></div>');
  const h0 = AR.h ? JSON.stringify(AR.h) : ''; if (AR.h) arDraw(); else sPage('ar', '<div class="s-pgc"><div class="spin"></div></div>');
  try { AR.h = await rpc('arena_home', { p_token: S.token }).then(arH); }
  catch(e){ if (AR.gen === g && S.tab === 'ar') sPage('ar', '<div class="s-pgc col"><div class="err">' + esc(errMsg(e)) + '</div><button class="btn" data-act="s-tab" data-t="ar">إعادة المحاولة</button></div>'); return; }
  if (AR.gen === g && S.tab === 'ar') { if (!h0 || JSON.stringify(AR.h) !== h0 || !document.getElementById('ar-orb')) arDraw(); setTimeout(dareAfterHome, 600); setTimeout(champsPop, 1500); /* v629: same data → keep the screen as is */ /* v516 (Khalid): no «صورتك» sheet when the student already picked a character and the class is boys or girls */ const st0 = (S.home && S.home.student) || {}; if (AR.h.setup && !AR.asked && !(st0.avatar && (st0.gender === 'm' || st0.gender === 'f'))) { AR.asked = true; arProfile(); } else ktPromo(); arNow(g); }
}
/* the green dot counts who is here right now (searching or inside a round); refreshed every 8s without redrawing the page */
function arNow(g){ setTimeout(async () => { if (AR.gen !== g || S.tab !== 'ar' || !document.getElementById('ar-orb')) return;
  try { const h = await rpc('arena_home', { p_token: S.token }).then(arH); if (AR.gen !== g || S.tab !== 'ar') return; AR.h = h;
    const top = document.getElementById('ar-now'); if (top) { top.hidden = !h.now; top.querySelector('b').textContent = h.now || 0; }
    document.querySelectorAll('.ar-pill[data-s]').forEach(el => { const x = (h.subjects || []).find(y => y.s === el.dataset.s), n = x && x.now || 0; el.hidden = !n; el.querySelector('b').textContent = n; });
  } catch(e){}
  arNow(g); }, 8000); }
/* v625 (Khalid ❤ preview): arena subjects float on an orbit like planets; tap an island to play, drag to spin. Subjects not open yet are dim with «قريباً». */
/* v654 (Khalid «نسوي الكل»): islands with a moving part: [layers behind the island, layers in front]; they move while the island is in front */
const ISL_FX = { soc: ['<i class="glb"><i></i></i>', '<span class="flg" style="left:23.33%;top:10.48%;width:24.76%;height:25.71%"><b style="--i:0"></b><b style="--i:1"></b><b style="--i:2"></b><b style="--i:3"></b><b style="--i:4"></b><b style="--i:5"></b><b style="--i:6"></b><b style="--i:7"></b><b style="--i:8"></b><b style="--i:9"></b><b style="--i:10"></b><b style="--i:11"></b><b style="--i:12"></b><b style="--i:13"></b><b style="--i:14"></b><b style="--i:15"></b><b style="--i:16"></b><b style="--i:17"></b><b style="--i:18"></b><b style="--i:19"></b></span>'], isl: ['', '<img class="fx-pt fx-palm" src="img/ar/isl-palm.webp?v=2" alt="" draggable="false" style="left:9.0%;top:30.5%;width:19.0%"><img class="fx-pt fx-palm fx-palm2" src="img/ar/isl-palm2.webp?v=2" alt="" draggable="false" style="left:75.7%;top:38.1%;width:17.1%"><i class="fx-nur" style="left:35.7%;top:40.5%;width:35.7%;height:23.8%"></i><img class="fx-pt fx-dome" src="img/ar/isl-dome.webp?v=1" alt="" draggable="false" style="left:28.1%;top:13.8%;width:29.0%"><i class="fx-tw" style="left:24%;top:12%"></i><i class="fx-tw" style="left:58%;top:22%"></i><i class="fx-tw" style="left:40%;top:6%"></i><img class="fx-moon" src="img/ar/isl-moon.webp?v=1" alt="" draggable="false">'],
  ara: ['', '<img class="fx-dad" src="img/ar/ara-dad.webp?v=1" alt="" draggable="false"><img class="fx-quill" src="img/ar/ara-quill.webp?v=1" alt="" draggable="false">'],
  mth: ['', ['plus', 'times', 'eq'].map(k => '<img class="fx-m fx-' + k + '" src="img/ar/mth-' + k + '.webp?v=1" alt="" draggable="false">').join('')],
  gen: ['', '<img class="fx-pt fx-brain" src="img/ar/gen-brain.webp?v=2" alt="" draggable="false" style="left:16.7%;top:14.3%;width:57.1%"><img class="fx-bolt" src="img/ar/gen-bolt.webp?v=1" alt="" draggable="false"><img class="fx-bulb" src="img/ar/gen-bulb.webp?v=1" alt="" draggable="false">'],
  eng: ['', '<i class="fx-clk" style="left:71.67%;top:33.33%;width:7.14%"><b></b><b></b></i><img class="fx-bub" src="img/ar/eng-bub.webp?v=1" alt="" draggable="false">'],
  /* v674 Quran island (Khalid's ChatGPT render): stars twinkle, lantern + pages glow */
  qrn: ['', '<i class="fx-nur fx-qlt" style="left:12.8%;top:25.8%;width:20%;height:18%"></i><i class="fx-nur fx-qbk" style="left:36.9%;top:6.5%;width:36%;height:30%"></i><img class="fx-pt fx-qst" src="img/ar/qrn-stars.webp?v=1" alt="" draggable="false" style="left:35.66%;top:-0.4%;width:37.62%"><i class="fx-tw" style="left:30%;top:30%"></i><i class="fx-tw" style="left:76%;top:16%"></i>'],
  sci: ['', '<img class="fx-bbl" src="img/ar/sci-bbl.webp?v=1" alt="" draggable="false" style="--d:0s;--x:-30%"><img class="fx-bbl" src="img/ar/sci-bbl.webp?v=1" alt="" draggable="false" style="--d:-0.9s;--x:40%"><img class="fx-bbl" src="img/ar/sci-bbl.webp?v=1" alt="" draggable="false" style="--d:-1.8s;--x:-10%"><img class="fx-bbl" src="img/ar/sci-bbl.webp?v=1" alt="" draggable="false" style="--d:-2.7s;--x:60%"><img class="fx-atom" src="img/ar/sci-atom.webp?v=1" alt="" draggable="false">'] };
function arOrbHtml(subs, ex, cls){
  const on = subs.map(x => x.s), all = on.concat(Object.keys(AR_IMG).filter(k => on.indexOf(k) < 0 && (ex || []).indexOf(k) < 0));
  return '<div class="ar-orb' + (cls ? ' ' + cls : '') + '" id="ar-orb"><div class="ar-ring"></div>' + all.map((s, i) => { const d = arSubj(s, i), ok = on.indexOf(s) >= 0, im = AR_IMG[s];
      return '<button class="ar-isl' + (ok ? '' : ' soon') + '" style="--c:' + AR_COL[d.c][0] + '" data-act="' + (ok ? 'ar-isl' : 'ar-soon') + '" data-s="' + esc(s) + '" data-n="' + esc(d.n) + '" aria-label="' + esc(d.n) + '"><span class="ar-glow"></span>' + (ISL_FX[im] ? '<span class="isl-g isl-' + im + '">' + ISL_FX[im][0] + '<img src="img/ar/' + im + '2.webp?v=4" alt="" draggable="false" decoding="sync" data-k="' + im + '2">' + ISL_FX[im][1] + '</span>' : im ? '<img src="img/ar/' + im + '.webp?v=2" alt="" draggable="false" decoding="sync" data-k="' + im + '">' : arArt(d)) + (ok ? '' : '<em>قريباً</em>') + '</button>'; }).join('') +
    '</div><div class="ar-onm" id="ar-onm"><b></b><span class="ar-pill" hidden><i></i><b>0</b> يلعبون الحين</span></div>';
}
/* v723 (Khalid «تمام» preview https://claude.ai/artifact/1gV2MsCQKsunV3CarcR9vh): the public challenge is a trip over 9 Kuwait islands,
   smallest to biggest, on the same orbit. One island is open; finishing its stations opens the next. Stations = arena levels
   (no DB change): islands 1-3 = levels 1-10 (3 questions × 20s), 4-6 = 11-30 (4 × 15s), 7-9 = 31-60 (6 × 10s). Questions from all subjects. */
const KW = [['قاروه', 1, 3, 420, 405], ['عوهة', 4, 6, 414, 420], ['أم المرادم', 7, 10, 386, 420], ['كبر', 11, 17, 420, 358], ['أم النمل', 18, 24, 420, 349], ['مسكان', 25, 30, 369, 420], ['وربة', 31, 40, 420, 242], ['فيلكا', 41, 50, 420, 384], ['بوبيان', 51, 60, 420, 323]];
const KW_K = ['qaruh', 'awha', 'maradim', 'kubbar', 'umnaml', 'miskan', 'warba', 'failaka', 'bubiyan'];
const KW_T = ['🗣️ لهجتنا', '🍲 سفرة وسوالف', '🇰🇼 الكويت اليوم', '🐚 بحرنا وبرّنا', '⚓ الكويت قديماً', '🗼 معالم ومناطق', '⚽ رياضتنا', '📜 تاريخ الكويت', '⭐ شخصيات كويتية'];
const kwIx = s => { const m = /^isl:(\w+)$/.exec(s || ''); return m ? KW_K.indexOf(m[1]) : -1; };
const KW_FX = [
  '<span class="kp kp-tu1"><img src="img/ar/kw/turtle.webp?v=1" alt="" draggable="false"></span>',
  '<span class="kp kp-pa2"><img src="img/ar/kw/i2.webp?v=1" alt="" draggable="false"></span><span class="kp kp-gu"><img src="img/ar/kw/gull.webp?v=1" alt="" draggable="false"></span>',
  '<span class="kp kp-flag"><img src="img/ar/kw/i3.webp?v=1" alt="" draggable="false"></span>',
  '<span class="kp kp-tu4"><img src="img/ar/kw/turtle.webp?v=1" alt="" draggable="false"></span>',
  '<span class="kp kp-boat"><img src="img/ar/kw/i5.webp?v=1" alt="" draggable="false"></span>',
  '<span class="kp kp-beam"></span>',
  '<span class="kp kp-he"><img src="img/ar/kw/heron.webp?v=1" alt="" draggable="false"></span>',
  '<span class="kp kp-pa8"><img src="img/ar/kw/i8.webp?v=1" alt="" draggable="false"></span>' + [[22, 8], [34, 4], [46, 12], [60, 30], [80, 40]].map((q, i) => '<i class="kp kp-tw" style="left:' + q[0] + '%;top:' + q[1] + '%;animation-delay:' + (-i * .45) + 's"></i>').join(''),
  '<span class="kp kp-fl"><img src="img/ar/kw/flamingo.webp?v=1" alt="" draggable="false"></span>'];
/* v923 (Khalid chose «بنقاط الكويت بس» 2026-12-01): Kuwait islands, titles and promotions follow points from Kuwait rounds only (arena_home.kpts = subject '*'); the overall level stays in h.lvlAll */
function arLvl(p){ let n = 1, lo = 0, c = 100; for (;;) { c = 100 + 10 * (n - 1); if (n >= 60 || p < lo + c) break; lo += c; n++; } return { n, into: Math.min(Math.max(p - lo, 0), c), need: c, stars: n >= 60 ? Math.floor(Math.max(0, p - lo - c) / 1000) : 0 }; }
function arH(h){ if (h && h.kpts != null && h.lvl) { h.lvlAll = h.lvl; h.lvl = arLvl(+h.kpts || 0); } return h; }
function kwCur(n){ for (let i = 0; i < KW.length; i++) if (n <= KW[i][2]) return i; return KW.length - 1; }
function kwTier(i){ return i < 3 ? [3, 20] : i < 6 ? [4, 15] : [6, 10]; }
function arKwHtml(){
  const n = AR.h.lvl.n, cur = kwCur(n);
  return '<div class="ar-orb kw" id="ar-orb"><div class="ar-ring"></div>' + KW.map((x, i) => { const st = i < cur || n > 60 ? 'd' : i === cur ? 'c' : 'l', w = x[3] >= x[4] ? 100 : Math.round(x[3] / x[4] * 100);
      return '<button class="ar-isl kw-i' + (st === 'l' ? ' lk' : '') + '" data-act="ar-kw" data-i="' + i + '" data-n="' + esc(x[0]) + '" aria-label="' + esc(x[0]) + '"><span class="ar-glow"></span><span class="kw-g" style="width:' + Math.round(w * (.86 + .03 * i)) + '%;aspect-ratio:' + x[3] + '/' + x[4] + '"><img class="kw-b" src="img/ar/kw/i' + (i + 1) + '.webp?v=1" alt="" draggable="false" decoding="sync" data-k="kw' + i + '">' + KW_FX[i] + (st === 'l' ? '<em class="kw-lock">🔒</em>' : st === 'd' ? '<em class="kw-ok">✓</em>' : '') + '</span></button>'; }).join('') +
    '</div><div class="ar-onm kw-nm" id="ar-onm"><b></b><small class="isl-t"></small><small class="kw-inf"></small><span class="kw-st"></span><small class="kw-hint"></small><span class="ar-pill" hidden><i></i><b>0</b> يلعبون الحين</span></div>';
}
function arKwInfo(i){ const nm = document.getElementById('ar-onm'); if (!nm || !AR.h) return; const n = AR.h.lvl.n, cur = kwCur(n), x = KW[i], t = kwTier(i), st = i < cur || n > 60 ? 'd' : i === cur ? 'c' : 'l';
  nm.querySelector(':scope > b').textContent = x[0]; { const tt = nm.querySelector('.isl-t'); if (tt) tt.textContent = KW_T[i]; const go = document.querySelector('.ar-go.kwg'); if (go) go.dataset.s = 'isl:' + KW_K[st === 'l' ? cur : i]; }
  nm.querySelector('.kw-inf').textContent = t[0] + ' أسئلة · ' + t[1] + ' ثانية · من كل المواد';
  nm.querySelector('.kw-st').innerHTML = st === 'c' ? Array.from({ length: x[2] - x[1] + 1 }, (_, k) => '<i class="' + (x[1] + k < n ? 'f' : x[1] + k === n ? 'n' : '') + '"></i>').join('') : '';
  const left = x[2] - n + 1, nx = KW[i + 1];
  nm.querySelector('.kw-hint').innerHTML = st === 'd' ? 'خلّصتها ✓' : st === 'l' ? '🔒 تنفتح بعد جزيرة <b>' + esc(KW[i - 1][0]) + '</b>' : nx ? 'باقي <b>' + left + '</b> ' + (left === 1 ? 'محطة' : 'محطات') + ' وتفتح جزيرة <b>' + esc(nx[0]) + '</b> 🔓' : 'آخر جزيرة 🏁'; }
/* v727 (Khalid «تمام» preview https://claude.ai/artifact/7YP8tpjvazrM8jgRQN6qoo): every island gives a heritage title (boys: pearl-diving crew, girls: pearl names);
   the server name is «title number» (private.arena_title). The chevron opens «ألقابي»: current title, next one as a shadow, the rest locked. */
const KT = {"b": [["تباب", "أصغر واحد في السفينة، ولد يتعلم الشغل. يخدم البحارة ويتعلم منهم كل يوم."], ["قلاف", "يبني السفينة الخشبية بيده قبل الرحلة. بدونه ما فيه رحلة غوص أصلاً."], ["سيب", "يمسك حبل الغيص فوق السفينة. لما يهز الغيص الحبل، يسحبه بسرعة من قاع البحر."], ["غيص", "ينزل قاع البحر وهو كاتم نفسه، ويطلع المحار. يلبس «الفطام» على خشمه عشان ما يدخله الماي."], ["نهام", "صوته يرفع الهمة. يغني للبحارة وهم يسحبون الحبال ويرفعون الشراع."], ["سكوني", "يمسك «السكان» ويوجّه السفينة. عينه على البحر والريح طول الطريق."], ["مجدمي", "رئيس البحارة. يرتب الشغل بينهم وينقل أوامر النوخذة."], ["نوخذة", "قبطان السفينة وقائد الرحلة. يعرف البحر ومواقع «الهيرات» اللي فيها اللؤلؤ."], ["طواش", "تاجر اللؤلؤ. يتنقل بقاربه بين سفن الغوص، يفحص اللؤلؤ بالمكبّر والميزان ويشتريه من النواخذة. أعلى لقب في البحر."]], "g": [["محارة", "المحارة اللي يطلع منها اللؤلؤ. الغيص يفلقها على ظهر السفينة ويدور الكنز اللي فيها."], ["حصة", "من أسماء اللؤلؤ القديمة في الكويت. صار اسم بنات حلو من حب أهل الكويت للؤلؤ."], ["لولوة", "يعني لؤلؤة. البنات تسمّوا فيها لأن اللؤلؤ كان أغلى كنز في البحر."], ["موزة", "اسم لؤلؤ قديم، صار اسم بنات معروف في الكويت والخليج."], ["جمان", "اسم اللؤلؤ بالفصحى. حبات صافية تلمع، وصار اسم بنات معروف."], ["جوهرة", "لؤلؤة غالية مثل الجواهر. التجار يحفظونها في صرة حمرا."], ["جيون", "أعلى درجات اللمعة في اللؤلؤ. لمعتها صافية وكاملة، والطواش يدفع فيها أغلى سعر."], ["درة", "لؤلؤة كبيرة نادرة. ما تطلع إلا مرة في سنين، والكل يتمناها."], ["دانة", "أكبر وأغلى لؤلؤة في البحر. اسمها بالفصحى «الفريدة»، والبحارة يغنون لها «آه يا الدانة»."]]};
/* v894 (Khalid «تمام»): each world has its own title ladder (boy/girl); Kuwait keeps KT. The face-off shows the title of the world being played */
const WT = { cur: { b: ['مبتدئ', 'مجتهد', 'متفوّق', 'نابغة', 'عالِم', 'علّامة'], g: ['مبتدئة', 'مجتهدة', 'متفوّقة', 'نابغة', 'عالِمة', 'علّامة'] },
  cont: { b: ['مسافر', 'رحّالة صغير', 'مستكشف', 'دليل', 'رحّالة', 'سفير العالم'], g: ['مسافرة', 'رحّالة صغيرة', 'مستكشفة', 'دليلة', 'رحّالة', 'سفيرة العالم'] },
  sol: { b: ['راصد', 'فلكي صغير', 'ملّاح فضاء', 'رائد فضاء', 'قائد مركبة', 'حارس المجرّة'], g: ['راصدة', 'فلكية صغيرة', 'ملّاحة فضاء', 'رائدة فضاء', 'قائدة مركبة', 'حارسة المجرّة'] },
  art: { b: ['هاوي', 'رسّام صغير', 'مزخرف', 'خطّاط', 'معماري', 'فنّان كبير'], g: ['هاوية', 'رسّامة صغيرة', 'مزخرفة', 'خطّاطة', 'معمارية', 'فنّانة كبيرة'] },
  hist: { b: ['قارئ', 'راوي', 'باحث', 'مؤرّخ', 'حكيم', 'شيخ المؤرّخين'], g: ['قارئة', 'راوية', 'باحثة', 'مؤرّخة', 'حكيمة', 'أستاذة المؤرّخين'] } };
const WT_NAME = { isl: 'الجزر', cur: 'المناهج', cont: 'القارات', sol: 'مجرّة المنوعات', art: 'الفنون', hist: 'التاريخ' };
function wtTitle(k){ const g = ktG(), h = AR.h || {};
  if (!WT[k]) { const n = h.lvl && h.lvl.n; return n ? KT[g][kwCur(n)][0] : ''; }
  const w = (typeof WD !== 'undefined' && WD.find(x => x.k === k)) || null, n = w && w.isl ? w.isl.length : 6, pts = +((h.wpts || {})[k]) || 0;
  const f = Math.min(1, Math.floor(pts / WX_ST) / (n * WX_PER)); return WT[k][g][Math.min(5, Math.floor(f * 6))]; }
function ktG(){ const st = (S.home && S.home.student) || {}; return st.gender === 'f' ? 'g' : st.gender === 'm' ? 'b' : (AR.h && AR.h.av || 'b').charAt(0) === 'g' ? 'g' : 'b'; }
function ktImg(g, i){ return 'img/ar/tt/' + g + (i + 1) + '.webp?v=' + (g === 'b' ? (i < 2 ? 3 : 2) : 1); } /* v759 تباب ↔ قلاف swapped (Khalid) */
function ktPage(){ const n = AR.h.lvl.n, c = kwCur(n), g = ktG(), L = KT[g], x = L[c], nx = L[c + 1], fin = n > 60, left = KW[c][2] - n + 1;
  const p = Math.round((n - KW[c][1] + Math.min(1, AR.h.lvl.into / Math.max(1, AR.h.lvl.need))) / (KW[c][2] - KW[c][1] + 1) * 100);
  return '<div class="tt" id="tt"><h3 class="sheet-t">ألقابي</h3>' +
    '<div class="tt-hero"><img src="' + ktImg(g, c) + '" alt=""><div><small>لقبك الحين · ' + esc(KW[c][0]) + '</small><b>' + esc(x[0]) + '</b><p>' + esc(x[1]) + '</p></div></div>' +
    (nx && !fin ? '<div class="tt-nx"><img src="' + ktImg(g, c + 1) + '" alt=""><div>اللقب الجاي: <b>' + esc(nx[0]) + '</b><span class="tt-bar"><i style="width:' + Math.max(4, Math.min(100, p)) + '%"></i></span></div><small>باقي ' + left + ' ' + (left === 1 ? 'محطة' : 'محطات') + '</small></div>' : '') +
    '<div class="tt-gt">رحلة الألقاب</div><div class="tt-grid">' + L.map((y, i) => { const st = i < c || fin ? 'd' : i === c ? 'cur' : 'l';
      return '<button class="tt-c ' + st + '" data-act="tt-one" data-i="' + i + '"><img src="' + ktImg(g, i) + '" alt="" draggable="false">' + (st === 'd' ? '<em>✓</em>' : st === 'l' ? '<em>🔒</em>' : '') + '<b>' + (i <= c + 1 ? esc(y[0]) : '؟') + '</b><small>' + (st === 'cur' ? 'أنت هنا' : esc(KW[i][0])) + '</small></button>'; }).join('') + '</div>' +
    '<button class="btn" data-act="close-modal">تمام</button></div>'; }
ACTS['tt-one'] = t => { const i = +t.dataset.i, n = AR.h.lvl.n, c = kwCur(n), g = ktG(), y = KT[g][i], lk = i > c && n <= 60, show = i <= c + 1;
  const el = document.getElementById('tt'); if (!el) return;
  el.innerHTML = '<div class="tt-one' + (lk ? ' l' : '') + '"><img src="' + ktImg(g, i) + '" alt=""><b>' + (show ? esc(y[0]) : 'لقب مقفول') + '</b><small>' + (lk ? '🔒 ينفتح في جزيرة ' + esc(KW[i][0]) : 'جزيرة ' + esc(KW[i][0])) + '</small><p>' + (lk ? (show ? 'خلّص جزيرتك الحين وتعرف قصته.' : 'كمّل رحلتك وتعرف منو.') : esc(y[1])) + '</p><button class="btn" data-act="tt-back">رجوع</button></div>'; };
ACTS['tt-back'] = () => { const el = document.getElementById('tt'); if (el) el.outerHTML = ktPage(); };
/* promotion: once per new island (first visit only remembers where the player is) */
function ktPromo(){ const h = AR.h; if (!h || !h.lvl || S.demo || AR.w !== 'isl') return; if (document.querySelector('.ps-ov')) return void setTimeout(ktPromo, 1500); /* v921 (Khalid): Kuwait promotion only inside the Kuwait world; from another world it waits until the player enters Kuwait */ const sid = (S.home && S.home.student && S.home.student.id) || 'me', k = 'mc_kw_' + sid, c = kwCur(h.lvl.n), was = LS.get(k);
  LS.set(k, String(c)); if (was === null || !(c > Number(was))) return;
  const g = ktG(), y = KT[g][c]; haptic && haptic(); FX.confetti && FX.confetti(2500);
  const f = g === 'g'; modal('<div class="tt-up"><h3>' + (f ? 'ترقّيتي' : 'ترقّيت') + ' 🎉</h3><img src="' + ktImg(g, c) + '" alt=""><b>' + (f ? 'صرتي ' : 'صرت ') + esc(y[0]) + '</b><small>وانفتحت جزيرة ' + esc(KW[c][0]) + '</small><p>' + esc(y[1]) + '</p><button class="btn" data-act="close-modal">يلا نكمل</button></div>'); }
ACTS['ar-kw'] = t => ACTS['ar-isl'](t); /* v836: Kuwait islands play by tap too */
ACTS['ar-soon'] = () => toast('قريباً إن شاء الله');
/* v650 (Khalid): islands are only for looking; the red «العب» is the one button */
/* v831 (Khalid): no play button on island screens; tap a side island to turn it to the front, tap the front island to play */
ACTS['ar-isl'] = t => { const o = document.getElementById('ar-orb'); if (!o || !o.contains(t) || performance.now() - (o.__mv || 0) < 250) return;
  const i = [].indexOf.call(o.querySelectorAll('.ar-isl'), t); if (!t.classList.contains('front')) { o.__to = i; return; }
  if (o.classList.contains('kw') && AR.h && AR.h.lvl.n <= 60 && i > kwCur(AR.h.lvl.n)) return toast('🔒 تنفتح بعد جزيرة ' + KW[i - 1][0]);
  if (t.classList.contains('lk')) return toast('🔒 تنفتح بعد جزيرة ' + t.dataset.h);
  const go = document.querySelector('.ar-go:not(.wd)'); if (go) ACTS['ar-play'](go); };
function arOrb(){
  const o = document.getElementById('ar-orb'); if (!o) return;
  /* v628: reuse the same decoded <img> nodes between renders so islands show at once */
  o.querySelectorAll('img[data-k]').forEach(im => { const k = im.dataset.k, old = AR.imgs && AR.imgs[k]; if (old && old.complete && old.naturalWidth) im.replaceWith(old); else { (AR.imgs = AR.imgs || {})[k] = im; } });
  const els = [].slice.call(o.querySelectorAll('.ar-isl')), n = els.length, nm = document.getElementById('ar-onm'), red = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const kw = o.classList.contains('kw'), wd = o.classList.contains('wd'), key = kw ? 'kw' : wd ? 'wd' : 'sb'; AR.angs = AR.angs || {}; if (kw) { const c = kwCur(AR.h.lvl.n); if (AR.kwC !== c) { AR.kwC = c; AR.angs.kw = c * 2 * Math.PI / n; } }
  let ang = AR.angs[key] || 0, vel = 0, drag = null, idle = 0, last = performance.now(), fi = -1, moved = false;
  const place = () => { const k = AR.k || 1, RX = Math.min(150, o.offsetWidth * .34) * k, RY = 64 * k; let best = -2, bi = 0;
    els.forEach((e, i) => { const a = ang + (kw || wd ? -i : i) * 2 * Math.PI / n, y = Math.cos(a), d = (y + 1) / 2, sc = (.38 + .67 * d) * k; /* v723: Kuwait trip runs right to left */
      e.style.transform = 'translate(' + (Math.sin(a) * RX).toFixed(1) + 'px,' + (y * RY).toFixed(1) + 'px) scale(' + sc.toFixed(3) + ')'; e.style.zIndex = Math.round(d * 100); e.style.opacity = (.3 + .7 * d).toFixed(2); e.style.filter = 'brightness(' + (.55 + .45 * d).toFixed(2) + ')'; if (y > best) { best = y; bi = i; } });
    if (fi !== bi) { fi = bi; if (kw || wd) { (kw ? arKwInfo : arWdInfo)(bi); els.forEach((e, i) => e.classList.toggle('front', i === bi)); return; } const f = els[bi], x = (AR.h.subjects || []).find(y => y.s === f.dataset.s), pl = nm.querySelector('.ar-pill'), c = x && !f.classList.contains('soon') ? x.now || 0 : 0;
      nm.querySelector(':scope > b').textContent = f.dataset.n; { const tt = nm.querySelector('.isl-t'); if (tt) tt.textContent = AR_T[f.dataset.s] || ''; } { const pb = document.querySelector('.ar-go.sb'); if (pb) { pb.dataset.s = f.dataset.s; pb.classList.toggle('off', f.classList.contains('soon')); } } { const ht = nm.querySelector('.wx-hint'); if (ht) { const w = WD.find(x => x.k === AR.w), p = w && wxProg(w), i = els.indexOf(f); ht.innerHTML = !p ? '' : f.classList.contains('lk') ? '🔒 تنفتح بعد جزيرة <b>' + esc(f.dataset.h) + '</b>' : i < p.cur || p.done ? 'خلّصتها ✓' : i === p.cur && i < p.n - 1 ? 'باقي <b>' + (WX_PER - p.inSt) + '</b> ' + (WX_PER - p.inSt === 1 ? 'محطة' : 'محطات') + ' وتفتح جزيرة <b>' + esc(els[i + 1].dataset.n) + '</b> 🔓' : 'آخر جزيرة 🏁'; } } pl.dataset.s = f.dataset.s; pl.hidden = !c; pl.querySelector('b').textContent = c; els.forEach((e, i) => e.classList.toggle('front', i === bi)); } };
  const tick = t => { if (!o.isConnected) return; AR.angs[key] = ang; const dt = Math.min(50, t - last); last = t;
    if (!drag && n > 1 && o.__to != null) { const tg = o.__to * 2 * Math.PI / n * (kw || wd ? 1 : -1), P = 2 * Math.PI; let df = ((tg - ang) % P + P + Math.PI) % P - Math.PI; if (Math.abs(df) < .002) { ang += df; o.__to = null; } else ang += df * Math.min(1, dt / 90); vel = 0; idle = 0; }
    else if (!drag && n > 1) { if (Math.abs(vel) > .00002) { ang += vel * dt; vel *= .94; idle = 0; } else if (!kw && !red && (idle += dt) > 1500) ang += .00016 * dt; /* v860 all orbits turn counter-clockwise; v859 (Khalid): the worlds orbit turns slowly by itself like the island orbits */ }
    place(); requestAnimationFrame(tick); };
  o.addEventListener('pointerdown', e => { drag = { x: e.clientX, a: ang, px: e.clientX, pt: e.timeStamp }; moved = false; vel = 0; });
  o.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 8) { moved = true; o.__mv = performance.now(); } ang = drag.a + dx / 140; const dt = e.timeStamp - drag.pt; if (dt > 0) vel = (e.clientX - drag.px) / 140 / dt; drag.px = e.clientX; drag.pt = e.timeStamp; });
  const up = () => { drag = null; idle = 0; }; o.addEventListener('pointerup', up); o.addEventListener('pointercancel', up); o.addEventListener('pointerleave', up);
  o.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  place(); requestAnimationFrame(tick);
  /* v627 (Khalid): coming back to the arena keeps the scroll spot and the orbit angle */
  if (AR.sy) { const y = AR.sy; requestAnimationFrame(() => window.scrollTo(0, y)); }
  if (!AR.syOn) { AR.syOn = 1; window.addEventListener('scroll', () => { if (S.tab === 'ar' && document.getElementById('ar-orb')) AR.sy = window.scrollY; }, { passive: true }); }
}
/* v652 (Khalid approved plan): rounds 1-10 a day = full points, 11-20 = half, after that just for fun */
/* v846: the player's own name on the card (class students: their name; solo «beat 945» → «لاعب 945») */
function arMyName(){ const st = (S.home && S.home.student) || {}, nm = String(st.name || (AR.h && AR.h.nick) || '').trim(), m = /^beat\s*(\d+)$/i.exec(nm); return m ? 'لاعب ' + m[1] : nm; }
/* v846 (Khalid «الكلام اللي تحت وايد»): the rounds-left line shows only near the daily cap */
function arCapLine(n){ if (n < 7) return ''; return '<p class="ar-cap' + (n >= 10 ? ' lo' : '') + '">' + (n < 10 ? 'باقي لك <b>' + (10 - n) + '</b> ' + (10 - n === 1 ? 'جولة' : 'جولات') + '' : n < 20 ? 'بنص النقاط · باقي <b>' + (20 - n) + '</b>' : 'خلصت نقاط اليوم') + '</p>'; }
/* v729 (Khalid): the island screen never scrolls; on short phones the islands shrink to fit */
function arFit(){ const o = document.getElementById('ar-orb'); if (!o || !/\b(kw|wd|sb)\b/.test(o.className)) return; document.body.classList.add('ar-lock'); window.scrollTo(0, 0);
  const nm = document.getElementById('ar-onm'), ar = o.closest('.ar') || o.parentElement; o.style.transition = 'none'; if (nm) nm.style.transition = 'none'; /* reduced-motion's global .01ms transition made new heights/margins read back as the old ones */ o.style.height = ''; o.style.removeProperty('margin-top'); if (nm) nm.style.removeProperty('margin-top'); AR.k = 1; const an = (o.getAnimations ? o.getAnimations() : []).filter(x => { try { return isFinite(x.effect.getComputedTiming().endTime); } catch (e) { return false; } }).map(x => [x, x.currentTime]); an.forEach(x => { try { x[0].finish(); } catch (e) {} }); /* v858: infinite animations can't finish() (it threw and stopped the orbit) */ /* v853: measure the real layout, not the zoom-in frame */
  /* v871 (Khalid «وحد اماكن العناوين وحجم المدار»): one rule for every orbit (worlds, Kuwait, curricula, inner worlds).
     The name sits at the same height on every screen (where the worlds screen had it, ~110px above the tab bar), the front island
     ends 14px above it, and the island size k comes only from the screen size (the band between the tallest header — title, online
     pill and level card — and the name), so islands, spacing and the ellipse are the same on every orbit. */
  const nav = document.querySelector('.s-nav'), nr = nav && nav.getBoundingClientRect(), bot = (nr && nr.height ? nr.top : innerHeight - 80) - 8, nameTop = bot - 101, GAP = 14, sh = innerHeight < 600 && !!ar.querySelector('.ar-me'); ar.classList.toggle('ar-short', sh); /* v950: short laptop windows (zoom 110%+, toolbars) squeezed the islands into the level card; hide the online pill there (-48px) and give its room to the islands */ const top = ar.getBoundingClientRect().top + (sh ? 152 : 200);
  const k = Math.max(.5, Math.min(1.6, (nameTop - GAP - top) / 260)); /* islands span 256k from the back island top to the front island bottom */
  o.style.height = Math.round(320 * k) + 'px'; AR.k = k;
  const isl = o.querySelector('.ar-isl'); if (isl) { const fb = isl.offsetTop + isl.offsetHeight / 2 + 64 * k + isl.offsetHeight / 2 * 1.05 * k; /* front island: centre + RY, scale 1.05k (see place in arOrb) */
    o.style.setProperty('margin-top', (parseFloat(getComputedStyle(o).marginTop) || 0) + Math.round(nameTop - GAP - fb - o.getBoundingClientRect().top) + 'px', 'important');
    if (nm) nm.style.setProperty('margin-top', (parseFloat(getComputedStyle(nm).marginTop) || 0) + Math.round(nameTop - nm.getBoundingClientRect().top) + 'px', 'important'); }
  o.style.transition = ''; if (nm) nm.style.transition = '';
  an.forEach(x => { try { x[0].currentTime = x[1]; x[0].play(); } catch (e) {} });
  if (!AR.fitOn) { AR.fitOn = 1; let tm = 0; const re = () => { clearTimeout(tm); tm = setTimeout(() => { if (!document.hidden && S.tab === 'ar' && document.body.classList.contains('ar-lock')) arFit(); }, 250); };
    /* returning to the home-screen web app, iOS reports a short viewport for a moment: refit after it settles (Khalid: islands shrank after switching apps) */
    addEventListener('resize', re); addEventListener('pageshow', re); document.addEventListener('visibilitychange', () => { if (!document.hidden) { re(); setTimeout(re, 600); } }); } }
/* v820 (Khalid «ابدأ الحين», preview https://claude.ai/artifact/H3PkkRcWAUKyBV2cT1cNvr): the arena opens on four worlds on the orbit.
   Tap a world (or «ادخل»): it zooms in and fades, then its own orbit grows in. جزر = the Kuwait trip; المناهج = school subjects of
   the player's grade (asked once for solo players); قارات العالم + المجموعة الشمسية show «قريباً» until their questions are wired.
   Each world has a moving part that circles it while it is in front (boat, pencil, plane, rocket). */
const WD = [
  { k: 'isl', n: 'جزر الكويت', d: 'لهجتنا وتراثنا وديرتنا', mv: 'boat', c: '#39C7CF', open: 1 },
  { k: 'cur', n: 'المناهج', d: 'أسئلة كتابك المدرسي', mv: 'pen', c: '#F5B72B', open: 1 },
  { k: 'cont', n: 'قارات العالم', d: 'دول وعواصم وأعلام وخرايط', mv: 'plane', c: '#30D158', open: 0, isl: ['asia', 'africa', 'europe', 'americas', 'oceania'] },
  { k: 'sol', n: 'مجرّة المنوعات', d: 'ألغاز ومشاهير ورياضة وكرتون وفضاء', mv: 'rocket', c: '#FFB340', open: 0, isl: ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'] },
  { k: 'art', n: 'الفنون', d: 'ألوان وخط عربي وعمارة وحِرف', mv: 'brush', c: '#FF6FA8', open: 0, isl: ['colors', 'khatt', 'arch', 'craft'] },
  { k: 'hist', n: 'التاريخ', d: 'السيرة والخلفاء والعلماء والحضارات', mv: 'camel', c: '#E0A050', open: 0, isl: ['seerah', 'prophets', 'caliphs', 'states', 'scholars', 'ancient', 'voyages'] }];
const WD_BK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function wdTop(t, extra){ return '<div class="wd-top"><button class="wd-bk" data-act="ar-wback" aria-label="رجوع للعوالم">' + WD_BK + '</button><b>' + esc(t) + '</b>' + (extra || psBtn()) + '</div>'; }
/* a world with its own islands (payload.w) is open once the server lists at least one of its subjects ('cont:asia' …) */
const wdOpen = w => !!w.open || !!(w.isl && AR.h && (AR.h.subjects || []).some(x => x.s.indexOf(w.k + ':') === 0));
/* v834: islands without their own art yet show the world's planet */
const WD_ART = ['asia', 'africa', 'europe', 'americas', 'oceania', 'colors', 'khatt', 'arch', 'craft', 'cartoon', 'seerah', 'caliphs', 'states', 'scholars', 'kuwait', 'prophets', 'ancient', 'voyages', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
function wdSrc(s){ if (kwIx(s) >= 0) return 'img/ar/kw/i' + (kwIx(s) + 1) + '.webp?v=1'; const m = /^(\w+):(\w+)$/.exec(s || ''); return m ? (WD_ART.indexOf(m[2]) >= 0 ? 'img/ar/w/c-' + m[2] + '.webp?v=1' : 'img/ar/w/' + m[1] + '.webp?v=1') : AR_IMG[s] ? 'img/ar/' + AR_IMG[s] + '.webp?v=2' : ''; }
/* v847 (Khalid «العوالم الثانية نفس الكويت»): each world has its own progress from the points earned in it (server arena_home.wpts).
   3 stations per island, 100 points per station; island i opens after island i-1. Without wpts (older server) every island is open. */
const WX_ST = 100, WX_PER = 3;
function wxProg(w){ const h = AR.h || {}; if (!h.wpts) return null; const pts = +h.wpts[w.k] || 0, n = w.isl.length, st = Math.floor(pts / WX_ST), cur = Math.min(n - 1, Math.floor(st / WX_PER)), done = st >= n * WX_PER;
  return { pts, n, cur, done, inSt: st - cur * WX_PER, left: WX_ST - pts % WX_ST, frac: (pts % WX_ST) / WX_ST }; }
function arWxCard(w, p){ const h = AR.h || {};
  return '<div class="ar-me ar-me2 ar-me3 wx-me"><button class="ar-ttb" data-act="s-av" aria-label="شخصيتي">' + avI(h.avatar || (S.home && S.home.student && S.home.student.avatar) || 'sb1') + '</button>' +
    '<div class="ar-lvb"><span class="r1"><b class="ar-nm">' + esc(arMyName()) + '</b><b>الجزيرة ' + (p.cur + 1) + ' من ' + p.n + '</b></span>' +
    '<span class="kw-trip">' + w.isl.map((x, i) => '<i class="' + (i < p.cur || p.done ? 'd' : i === p.cur ? 'c' : '') + '"' + (i === p.cur && !p.done ? ' style="--p:' + Math.round((p.inSt + p.frac) / WX_PER * 100) + '%"' : '') + '></i>').join('') + '</span>' +
    '<span class="r2"><span>' + (p.done ? 'خلّصت كل الجزر ✓' : 'باقي <b>' + p.left + '</b> نقطة للمحطة الجاية') + '</span><small>🏁</small></span></div></div>'; }
/* v848 (Khalid, ChatGPT moving parts): islands inside the art and history worlds move like the curricula islands (only the front one animates) */
const WXF_SZ = { colors: [250, 300], khatt: [236, 308], arch: [236, 337], craft: [243, 292], cartoon: [245, 307], seerah: [318, 380], caliphs: [314, 405], states: [305, 368], scholars: [316, 403], kuwait: [391, 383], ancient: [372, 378], voyages: [366, 394], mercury: [500, 520], venus: [500, 520], earth: [500, 520], mars: [500, 520], jupiter: [382, 416], saturn: [500, 520], uranus: [500, 520], neptune: [381, 407], asia: [420, 389], africa: [420, 393], europe: [420, 389], americas: [420, 369], oceania: [420, 386] };
const wxT = (x, y, d) => '<i class="fx-tw" style="left:' + x + '%;top:' + y + '%;animation-delay:' + (d || 0) + 's"></i>';
const wxN = (x, y, w, h, d, c) => '<i class="fx-nur" style="left:' + x + '%;top:' + y + '%;width:' + w + '%;height:' + h + '%;animation-delay:' + (d || 0) + 's' + (c ? ';background:radial-gradient(closest-side,' + c + ',transparent)' : '') + '"></i>';
const wxP = (c, n, x, y, w, d) => '<img class="wxp wxp-' + c + '" src="img/ar/w/f-' + n + '.webp?v=2" alt="" draggable="false" style="left:' + x + '%;top:' + y + '%;width:' + w + '%;animation-delay:' + (d || 0) + 's">';
const wxS = '<i class="wx-shine"></i>';
const WXFR = { flags: [223, 115], palm: [184, 148], torch: [107, 167], fountain: [149, 170], pennant: [141, 141] }; /* ChatGPT animation strips: 4 poses, played back and forth */
const wxF = (n, x, y, w, d) => '<i class="wx-fr" style="left:' + x + '%;top:' + y + '%;width:' + w + '%;aspect-ratio:' + WXFR[n][0] + '/' + WXFR[n][1] + ';background-image:url(img/ar/w/f-fr-' + n + '.webp?v=1);animation-delay:' + (d || 0) + 's"></i>';
/* v855 (Khalid: motion should be unique per island, no repeated birds/dust): each island has its own */
/* v873 solar islands (Khalid «الحركات على الجزر مو عاجبتني»): like the Kuwait + curricula islands, the drawn objects themselves move. Pieces are cut out of each island picture (img/ar/w/m-<planet>-<piece>.webp) and the island under them is m-<planet>.webp with those pieces taken out; wxD copies a part of the full picture (--isl) to turn/zoom it in place; wxO is a light/liquid layer on a drawn object. */
const WXSP = { 'earth-moon': [74.05, 4.75, 23.16, 91, 88], 'earth-smoke': [21.12, .48, 26.21, 103, 64], 'mars-head': [25.19, 14.56, 19.85, 78, 51], 'venus-arrow': [56.89, .48, 34.34, 137, 51], 'venus-cups': [57.14, 12.44, 29.07, 116, 43], 'jupiter-st0': [12.3, 9.38, 13.09, 50, 52], 'jupiter-st1': [23.82, 17.31, 5.76, 22, 24], 'jupiter-st2': [63.35, 3.85, 8.38, 32, 35], 'jupiter-scope': [65.45, 8.41, 29.32, 112, 58], 'saturn-gear': [49.36, 14.87, 23.83, 112, 99], 'saturn-rays': [21.7, .48, 32.34, 152, 109], 'uranus-bblue': [22.46, .48, 9.09, 34, 45], 'uranus-bpurp': [41.44, 2.17, 9.36, 35, 30], 'uranus-atom': [61.76, 10.39, 32.09, 120, 113], 'neptune-comet': [62.47, 5.9, 36.48, 139, 90] };
const WXS_B = ['jupiter', 'neptune', 'earth', 'mercury', 'venus', 'mars', 'saturn', 'uranus'];
/* v940 new topic art (mercury, venus, earth, mars, saturn, uranus): pieces of the picture move in place (wxR: masked ellipse at cx,cy radius rx,ry in %), wxG = light glow */
const wxR = (a, cx, cy, rx, ry, d) => { const m = 'radial-gradient(ellipse ' + rx + '% ' + ry + '% at ' + cx + '% ' + cy + '%,#000 82%,transparent 100%)'; return '<i class="wxs-d wxr wxr-' + a + '" style="-webkit-mask:' + m + ';mask:' + m + '"><b style="transform-origin:' + cx + '% ' + cy + '%' + (d ? ';animation-delay:' + d + 's' : '') + '"></b></i>'; };
const wxG = (a, x, y, w, c, d) => '<i class="wxs-o wxg wxg-' + a + '" style="left:' + x + '%;top:' + y + '%;width:' + w + '%;--c:' + c + (d ? ';animation-delay:' + d + 's' : '') + '"></i>';
const wxQ = (k, c, d) => { const m = WXSP[k]; return '<i class="wxs wxs-' + c + '" style="left:' + m[0] + '%;top:' + m[1] + '%;width:' + m[2] + '%;aspect-ratio:' + m[3] + '/' + m[4] + (d ? ';animation-delay:' + d + 's' : '') + '"><img src="img/ar/w/m-' + k + '.webp?v=1" alt="" draggable="false"></i>'; };
const wxD = c => '<i class="wxs-d wxs-' + c + '"><b></b></i>';
const wxO = (c, st) => '<i class="wxs-o wxs-' + c + '"' + (st ? ' style="' + st + '"' : '') + '></i>';
const wxSm = (x, y, d) => wxT(x, y, d).replace('class="fx-tw"', 'class="fx-tw wxs-sm"');
/* v942 solar topic planets rebuilt as empty planet (m-<p>.webp) + separate ChatGPT objects (k-*.webp) that act out their topic (Khalid: hand turns, ball into goal, phone rings, bulb lights, clapper snaps, TV changes scenes) */
const WXK = {"earth": "<i class=\"wxs kt kt-tree\" style=\"left:5.0%;top:24.62%;width:30.0%;aspect-ratio:259/260\"><img src=\"img/ar/w/k-tree1.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-tree2\" style=\"left:75.2%;top:29.23%;width:20.6%;aspect-ratio:221/254\"><img src=\"img/ar/w/k-tree2.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-nod\" style=\"left:67.6%;top:28.27%;width:18.6%;aspect-ratio:175/311\"><img src=\"img/ar/w/k-giraffe.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-walk\" style=\"left:16.4%;top:38.46%;width:23.4%;aspect-ratio:258/260\"><img src=\"img/ar/w/k-camel.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-swim\" style=\"left:59.2%;top:43.46%;width:13.8%;aspect-ratio:260/173\"><img src=\"img/ar/w/k-turtle.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-breathe\" style=\"left:46.0%;top:52.69%;width:17.0%;aspect-ratio:260/238\"><img src=\"img/ar/w/k-lion.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-sway\" style=\"left:9.6%;top:60.77%;width:12.8%;aspect-ratio:260/203\"><img src=\"img/ar/w/k-flower1.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-sway\" style=\"left:84.8%;top:58.85%;width:11.4%;aspect-ratio:260/209\"><img src=\"img/ar/w/k-flower2.webp?v=1\" alt=\"\"></i>", "mercury": "<i class=\"wxs kt kt-float\" style=\"left:38.2%;top:14.81%;width:28.4%;aspect-ratio:158/206\"><img src=\"img/ar/w/k-qmark.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-zap\" style=\"left:66.8%;top:21.54%;width:21.8%;aspect-ratio:142/196\"><img src=\"img/ar/w/k-bolt.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-tick\" style=\"left:16.0%;top:32.31%;width:23.2%;aspect-ratio:161/208\"><img src=\"img/ar/w/k-watch.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-hand\" style=\"left:24.8%;top:40.19%;width:12.4%;aspect-ratio:111/112\"><img src=\"img/ar/w/k-hand.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-hop\" style=\"left:53.4%;top:47.69%;width:20.4%;aspect-ratio:176/152\"><img src=\"img/ar/w/k-puzzle.webp?v=1\" alt=\"\"></i>", "venus": "<i class=\"wxs kt kt-lamp\" style=\"left:9.2%;top:31.73%;width:18.2%;aspect-ratio:126/187\"><img src=\"img/ar/w/k-lamp1.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-lamp2\" style=\"left:73.2%;top:31.73%;width:17.8%;aspect-ratio:127/193\"><img src=\"img/ar/w/k-lamp2.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-shine\" style=\"left:38.2%;top:13.85%;width:25.6%;aspect-ratio:166/208\"><img src=\"img/ar/w/k-star.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-sway\" style=\"left:22.8%;top:33.08%;width:14.6%;aspect-ratio:105/201\"><img src=\"img/ar/w/k-mic.webp?v=1\" alt=\"\"></i><i class=\"wxs kt\" style=\"left:34.0%;top:41.73%;width:35.4%;aspect-ratio:221/169\"><img src=\"img/ar/w/k-carpet.webp?v=1\" alt=\"\"></i>", "mars": "<i class=\"wxs kt\" style=\"left:13.6%;top:42.31%;width:36.8%;aspect-ratio:211/126\"><img src=\"img/ar/w/k-pitch.webp?v=1\" alt=\"\"></i><i class=\"wxs kt\" style=\"left:6.8%;top:37.69%;width:28.2%;aspect-ratio:204/151\"><img src=\"img/ar/w/k-goal.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-shine\" style=\"left:41.2%;top:19.62%;width:33.8%;aspect-ratio:196/197\"><img src=\"img/ar/w/k-cup.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-swing\" style=\"left:68.4%;top:35.77%;width:22.4%;aspect-ratio:175/203\"><img src=\"img/ar/w/k-racket.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-bounce\" style=\"left:50.8%;top:49.23%;width:18.6%;aspect-ratio:174/172\"><img src=\"img/ar/w/k-basket.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-bounce2\" style=\"left:80.8%;top:56.15%;width:9.8%;aspect-ratio:127/124\"><img src=\"img/ar/w/k-tball.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-goal\" style=\"left:34.8%;top:52.31%;width:12.6%;aspect-ratio:167/164\"><img src=\"img/ar/w/k-football.webp?v=1\" alt=\"\"></i>", "saturn": "<i class=\"wxs kt kt-tvb\" style=\"left:45.4%;top:23.46%;width:31.6%;aspect-ratio:203/206\"><img src=\"img/ar/w/k-tv.webp?v=1\" alt=\"\"><img class=\"kt-scn\" src=\"img/ar/w/k-scn1.webp?v=1\" alt=\"\" style=\"animation-delay:0.0s\"><img class=\"kt-scn\" src=\"img/ar/w/k-scn2.webp?v=1\" alt=\"\" style=\"animation-delay:2.5s\"><img class=\"kt-scn\" src=\"img/ar/w/k-scn3.webp?v=1\" alt=\"\" style=\"animation-delay:5.0s\"><img class=\"kt-scn\" src=\"img/ar/w/k-scn4.webp?v=1\" alt=\"\" style=\"animation-delay:7.5s\"></i><i class=\"wxs kt\" style=\"left:16.6%;top:44.62%;width:22.8%;aspect-ratio:260/197\"><img src=\"img/ar/w/k-clapb.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-clap\" style=\"left:16.6%;top:41.54%;width:24.6%;aspect-ratio:260/63\"><img src=\"img/ar/w/k-clapa.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-pop\" style=\"left:37.6%;top:45.0%;width:17.0%;aspect-ratio:152/186\"><img src=\"img/ar/w/k-popcorn.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-spin\" style=\"left:64.8%;top:45.38%;width:19.4%;aspect-ratio:177/178\"><img src=\"img/ar/w/k-reel.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-sway\" style=\"left:50.0%;top:57.31%;width:16.8%;aspect-ratio:189/122\"><img src=\"img/ar/w/k-film.webp?v=1\" alt=\"\"></i>", "uranus": "<i class=\"wxs kt\" style=\"left:36.8%;top:25.38%;width:20.6%;aspect-ratio:137/200\"><img src=\"img/ar/w/k-bulb0.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-bulb\" style=\"left:36.8%;top:25.38%;width:20.6%;aspect-ratio:137/200\"><img src=\"img/ar/w/k-bulb1.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-sway\" style=\"left:63.2%;top:34.62%;width:21.6%;aspect-ratio:185/205\"><img src=\"img/ar/w/k-bag.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-ring\" style=\"left:12.6%;top:43.46%;width:23.6%;aspect-ratio:192/169\"><img src=\"img/ar/w/k-phone.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-hset\" style=\"left:12.4%;top:39.23%;width:24.0%;aspect-ratio:199/103\"><img src=\"img/ar/w/k-handset.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-spin\" style=\"left:50.8%;top:46.92%;width:18.4%;aspect-ratio:187/183\"><img src=\"img/ar/w/k-gear1.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-spinr\" style=\"left:64.8%;top:56.15%;width:12.2%;aspect-ratio:121/119\"><img src=\"img/ar/w/k-gear2.webp?v=1\" alt=\"\"></i><i class=\"wxs kt kt-fly\" style=\"left:31.2%;top:59.23%;width:16.2%;aspect-ratio:195/125\"><img src=\"img/ar/w/k-plane.webp?v=1\" alt=\"\"></i>"};
const WXF = {
  colors: wxP('drop', 'drops', 30, 8, 14) + wxP('drop', 'drops', 44, 14, 10, -1.2) + wxS + wxN(60, 18, 16, 12, .5, 'rgba(255,255,255,.7)'),
  khatt: wxN(66, 6, 20, 22) + wxN(10, 48, 20, 22, 1) + wxP('dust', 'dust', 62, 20, 30),
  arch: wxS + wxN(40, 14, 34, 22) + wxT(78, 2),
  craft: wxP('steam', 'cloud2', 20, 18, 16) + wxP('steam', 'cloud2', 20, 18, 16, -2) + wxN(60, 8, 30, 20, .6, 'rgba(255,120,60,.45)'),
  cartoon: '<i class="wx-beam"></i>' + wxP('spin', 'reel', 7, 30, 34) + wxT(38, 8) + wxT(60, 2, .8),
  seerah: wxP('moon', 'crescent', 44, 0, 12) + wxF('palm', 7, 20, 20) + wxF('palm', 66, 10, 22, -.4) + wxN(40, 20, 30, 20, .4, 'rgba(120,255,160,.35)'),
  caliphs: wxT(76, 2) + wxN(44, 50, 20, 18, .3, 'rgba(255,200,90,.4)'),
  states: wxF('fountain', 35, 38, 21) + wxS + wxT(58, 2, .5),
  scholars: wxN(10, 10, 20, 18) + wxT(70, 24, 1) + wxN(30, 80, 30, 12, .3, 'rgba(255,225,150,.45)'),
  kuwait: wxP('wave', 'wave', 8, 48, 22) + wxT(56, 70) + wxN(52, 66, 14, 12, .2, 'rgba(255,255,255,.6)'),
  ancient: wxF('torch', 35, -4, 9) + wxF('palm', 2, 17, 17, -.2),
  voyages: wxP('wave', 'wave', 0, 44, 20) + wxT(48, 54) + wxN(70, 6, 22, 18, .8, 'rgba(120,200,255,.45)'),
  asia: wxP('petal', 'petals', 0, 12, 30) + wxP('petal', 'petals', 4, 12, 24, -2.2) + wxN(30, 16, 28, 16, .5, 'rgba(255,255,255,.35)'),
  africa: wxP('moon', 'sun2', 2, -2, 24),
  europe: wxP('spin', 'wmill', 41, 32, 26) + wxP('cloud', 'cloud2', 0, 2, 30, -1),
  americas: wxP('flame', 'torch', 6, -4, 10) + wxP('bird', 'toucan', 0, 6, 20),
  oceania: wxP('fish', 'fish', 24, 66, 11) /* v882: f-bubbles.webp is really a galaxy picture, removed from Oceania */ + wxP('wave', 'splash', 14, 52, 18),
  mercury: WXK.mercury + wxT(20, 8, .3) + wxT(80, 12, 1.2),
  venus: WXK.venus + wxT(20, 8, .3) + wxT(80, 12, 1.2),
  earth: WXK.earth + wxO('fall', 'left:36.6%;top:64%;width:6.6%;height:16%') + wxT(20, 8, .3),
  mars: WXK.mars + wxT(20, 8, .3) + wxT(80, 12, 1.2),
  jupiter: wxD('spot') + wxSm(35.3, 9, 0) + wxSm(50.8, 6, .7) + wxSm(53.8, 11.5, 1.4) + wxSm(46.3, 19, 1.9) + wxQ('jupiter-st0', 'star') + wxQ('jupiter-st1', 'star', -.9) + wxQ('jupiter-st2', 'star', -1.7) + wxQ('jupiter-scope', 'scope'),
  saturn: WXK.saturn + wxT(20, 8, .3) + wxT(80, 12, 1.2),
  uranus: WXK.uranus + wxT(20, 8, .3) + wxT(80, 12, 1.2),
  neptune: wxD('vtx') + wxO('gal') + wxN(24, 9, 14, 14, 0, 'rgba(255,215,240,.75)') + wxT(13.5, 5.7, 0) + wxT(52.5, 17.7, 1.1) + wxQ('neptune-comet', 'comet')
};
function wxArt(s){ const m = /^(\w+):(\w+)$/.exec(s || ''), k = m && m[2], im = '<img src="' + (WXF[k] && WXS_B.indexOf(k) >= 0 ? 'img/ar/w/m-' + k + '.webp?v=1' : wdSrc(s)) + '" alt="" draggable="false" decoding="sync" data-k="' + esc(s) + '">';
  return k && WXF[k] ? '<span class="isl-g wx-g" style="aspect-ratio:' + WXF_SZ[k][0] + '/' + WXF_SZ[k][1] + ';--isl:url(' + wdSrc(s) + ')">' + im + WXF[k] + '</span>' : im; }
function arWxDraw(w){ const h = AR.h, on = (h.subjects || []).map(x => x.s), list = w.isl.map(k => w.k + ':' + k), p = wxProg(w), first = p ? list[p.cur] : list.find(x => on.indexOf(x) >= 0) || list[0];
  sPage('ar', '<div class="ar ar-wx">' + wdTop(w.n) + (p ? arWxCard(w, p) : '') + '<div class="ar-orb sb wx" id="ar-orb"><div class="ar-ring"></div>' + list.map((s, i) => { const ok = on.indexOf(s) >= 0, d = arSubj(s), lk = ok && p && i > p.cur;
      return '<button class="ar-isl' + (ok ? '' : ' soon') + (lk ? ' lk' : '') + '" style="--c:' + AR_COL[d.c][0] + '" data-act="ar-isl" data-s="' + esc(s) + '" data-n="' + esc(d.n) + '" data-h="' + (lk ? esc(arSubj(list[i - 1]).n) : '') + '" aria-label="' + esc(d.n) + '"><span class="ar-glow"></span>' + wxArt(s) + '' + (ok ? lk ? '<em class="kw-lock">🔒</em>' : '' : '<em>قريباً</em>') + '</button>'; }).join('') +
    '</div><div class="ar-onm" id="ar-onm"><b></b><small class="isl-t"></small><small class="wx-hint"></small><span class="ar-pill" hidden><i></i><b>0</b> يلعبون الحين</span></div>' +
    '<button class="sp-play sp-play2 ar-go sb" data-act="ar-play" data-s="' + esc(first) + '" aria-label="العب"><img src="img/ar/lb-play.webp?v=3" alt="" draggable="false"><span>العب</span></button>' + arCapLine(h.today || 0) + '</div>');
  arOrb(); if (p) { const o = document.getElementById('ar-orb'); if (o && AR.wxSet !== w.k) { AR.wxSet = w.k; o.__to = p.cur; } } arFit(); requestAnimationFrame(arFit); setTimeout(arFit, 400); psCheck(w.k); }
function wdNow(k){ const h = AR.h || {}, sb = h.subjects || [], cur = sb.filter(x => x.s !== 'عامة' && x.s !== '*').reduce((a, x) => a + (x.now || 0), 0);
  const wx = sb.filter(x => /^\w+:/.test(x.s)), wxn = wx.reduce((a, x) => a + (x.now || 0), 0), wn = p => wx.filter(x => x.s.indexOf(p + ':') === 0).reduce((a, x) => a + (x.now || 0), 0);
  return k === 'cur' ? cur - wxn : k === 'isl' ? Math.max(0, (h.now || 0) - cur) : wn(k); }
function arWdHtml(){
  return '<div class="ar-orb wd" id="ar-orb"><div class="ar-ring"></div>' + WD.map((w, i) => '<button class="ar-isl wd-i' + (wdOpen(w) ? '' : ' soon') + '" style="--c:' + w.c + '" data-act="ar-wd" data-i="' + i + '" aria-label="' + esc(w.n) + '"><span class="ar-glow"></span><span class="wd-g"><img class="wd-b" src="img/ar/w/' + w.k + '.webp?v=1" alt="" draggable="false" decoding="sync" data-k="wd-' + w.k + '"><span class="mv mv-' + w.mv + '"><img src="img/ar/w/' + w.mv + '.webp?v=1" alt="" draggable="false"></span></span>' + (wdOpen(w) ? '' : '<em>قريباً</em>') + '</button>').join('') +
    '</div><div class="ar-onm wd-nm" id="ar-onm"><b></b><small class="kw-inf wd-inf"></small><span class="ar-pill" hidden><i></i><b>0</b> يلعبون الحين</span></div>';
}
function arWdInfo(i){ const nm = document.getElementById('ar-onm'); if (!nm || !AR.h) return; const w = WD[i], h = AR.h; AR.wf = i;
  nm.querySelector(':scope > b').textContent = w.n;
  const op = wdOpen(w); nm.querySelector('.wd-inf').textContent = w.d + (!op ? ' · قريباً' : w.k === 'isl' ? ' · الجزيرة ' + (kwCur(h.lvl.n) + 1) + ' من 9' : w.k === 'cur' && h.grade ? ' · الصف ' + h.grade : '');
  const pl = nm.querySelector('.ar-pill'), c = wdNow(w.k); pl.hidden = !c; pl.querySelector('b').textContent = c;
  const go = document.querySelector('.ar-go.wd'); if (go) { go.classList.toggle('off', !op); go.querySelector('span').textContent = op ? 'ادخل' : 'قريباً'; } }
function arWdDraw(){ const h = AR.h;
  sPage('ar', '<div class="ar ar-wd">' + '<span class="ar-on ar-on2" id="ar-now"' + (h.now ? '' : ' hidden') + '><i></i><b>' + (h.now || 0) + '</b> موجودين الحين</span>' +
    '<h2 class="wd-h">اختر عالمك</h2>' + arWdHtml() +
    '<p class="wd-tip">اضغط على العالم وادخل</p></div>'); /* v827 (Khalid): no red button on the worlds screen, tapping the world enters */
  arOrb(); arFit(); requestAnimationFrame(arFit); setTimeout(arFit, 400); }
function arCurDraw(){ const h = AR.h, subs = (h.subjects || []).filter(x => AR_SHOW.indexOf(x.s) >= 0 && x.s !== 'عامة');
  const chip = '<button class="wd-chip" data-act="' + (S.solo ? 'ar-grade' : 'ar-isl') + '">' + (h.grade ? 'الصف <b>' + h.grade + '</b>' : 'كل الصفوف') + '</button>';
  sPage('ar', '<div class="ar ar-cw">' + wdTop('المناهج', chip) +
    (subs.length ? arOrbHtml(subs, ['عامة'], 'sb') + '<button class="sp-play sp-play2 ar-go sb" data-act="ar-play" data-s="' + esc(subs[0].s) + '" aria-label="العب"><img src="img/ar/lb-play.webp?v=3" alt="" draggable="false"><span>العب</span></button>' + arCapLine(h.today || 0) : '<p class="muted center">أسئلة صفك تنضاف قريب.</p>') + '</div>');
  arOrb(); arFit(); requestAnimationFrame(arFit); setTimeout(arFit, 400); psCheck('cur'); }
function arWdGo(i, el){ const w = WD[i]; if (!w) return; if (!wdOpen(w)) return toast('قريباً إن شاء الله');
  if (w.k === 'cur' && S.solo && !AR.h.grade) return arGradeAsk();
  const a = document.querySelector('.ar'); el = el || document.querySelectorAll('#ar-orb .ar-isl')[i];
  const go = () => { AR.w = w.k; arDraw(); const b = document.querySelector('.ar'); if (b) b.classList.add('wd-in'); };
  if (!a || matchMedia('(prefers-reduced-motion: reduce)').matches) return go();
  if (el) el.classList.add('zoom'); a.classList.add('wd-out'); haptic && haptic(); setTimeout(go, 420); }
ACTS['ar-wd'] = t => { if (!t.classList.contains('front')) { const o = document.getElementById('ar-orb'); if (o) o.__to = +t.dataset.i; return; } arWdGo(+t.dataset.i, t); }; /* v822: tapping a side world turns it to the front */
ACTS['ar-wgo'] = () => arWdGo(AR.wf || 0);
ACTS['ar-wback'] = () => { const a = document.querySelector('.ar'), go = () => { AR.w = null; arDraw(); const b = document.querySelector('.ar'); if (b) b.classList.add('wd-back'); };
  if (!a || matchMedia('(prefers-reduced-motion: reduce)').matches) return go(); a.classList.add('wd-leave'); setTimeout(go, 300); };
function arGradeAsk(){ modal('<div class="wd-gr"><h3>أنت في أي صف؟</h3><p class="muted">نسألك مرة وحدة، والأسئلة تجيك من منهج صفك</p><div class="wd-g4">' + [6, 7, 8, 9].map(g => '<button class="wd-gb' + (AR.h && AR.h.grade === g ? ' on' : '') + '" data-act="ar-grset" data-v="' + g + '"><b>' + g + '</b>' + ['السادس', 'السابع', 'الثامن', 'التاسع'][g - 6] + '</button>').join('') + '</div></div>'); }
ACTS['ar-grade'] = () => arGradeAsk();
ACTS['ar-grset'] = async t => { const g = +t.dataset.v; t.disabled = true;
  try { await rpc('solo_set_grade', { p_token: S.token, p_grade: g }); if (S.home && S.home.me) S.home.me.grade = g; closeModals();
    AR.h = await rpc('arena_home', { p_token: S.token }).then(arH); AR.w = 'cur'; arDraw(); const b = document.querySelector('.ar'); if (b) b.classList.add('wd-in'); }
  catch(e){ t.disabled = false; toast(errMsg(e)); } };
function arDraw(){ if (!AR.w) return arWdDraw(); if (AR.w === 'cur') return arCurDraw(); const w = WD.find(x => x.k === AR.w); if (w && w.isl) { if (wdOpen(w)) return arWxDraw(w); AR.w = null; return arWdDraw(); } return arKwDraw(); }
/* v898 (Khalid «موافق عليه», preview https://claude.ai/artifact/KZpM7SNEjD7hxfjb27DUrA): «جواز السفر» + the host as storyteller.
   Each world (not المناهج) has a passport page of island stamps. The first time you enter a world its host welcomes you once;
   when an island is finished the host tells one fact about it and stamps the passport; finishing every island gives the gold stamp.
   Stamped islands are remembered per player in LS mc_ps_<token tail>; the first check only records what is already done (no flood of stamps). */
const PS_W = ['isl', 'cont', 'sol', 'art', 'hist'];
const PS_GO = { isl: '⛵ يلا نبحر', cont: '✈️ يلا نسافر', sol: '🚀 يلا ننطلق للفضاء', art: '🎨 يلا نرسم', hist: '📜 يلا نرجع بالزمن', cur: '📚 يلا نذاكر' };
const PS_HI = {
  isl: 'هلا وغلا! أنا النوخذة علي ناصر النجدي. عندنا ٩ جزر، كل جزيرة لها موضوع عن ديرتنا، وكل جزيرة تخلصها أختم لك جوازك.',
  cont: 'يا هلا ومسهلا! أنا ابن بطوطة، طفت الدنيا ٢٩ سنة. تعال نزور القارات، وكل قارة تخلصها لها ختم.',
  sol: 'أهلاً وسهلاً! أنا عباس بن فرناس، أول واحد حاول يطير. اليوم نطير في مجرّة المنوعات: كل كوكب له نوع أسئلة مكتوب تحته، وكل كوكب له ختم.',
  art: 'حياك الله! أنا المعمار سنان، بنيت مساجد وجسور. معاك ٤ جزر من الفن، وكل جزيرة لها ختم.',
  hist: 'السلام عليكم! أنا ابن خلدون، أحب التاريخ وأكتبه. معاك ٧ جزر من تاريخنا، وكل جزيرة تخلصها نختمها لك.',
  cur: 'حياك الله يا بطل! أنا ابن سينا، كنت أحب العلم من صغري. هني أسئلة كتابك المدرسي، اختار مادتك وخلنا نذاكر سوا.' };
const PS_F = {
  isl: ['أصغر جزيرة في الكويت، والسلاحف البحرية تجي تبيض على رملها كل صيف 🐢', 'جزيرة صغيرة قريبة من فيلكا، وحولها شعاب مرجانية ملوّنة 🐠', 'أول أرض كويتية ارتفع عليها علم الكويت يوم التحرير سنة ١٩٩١ 🇰🇼',
    'جزيرة مرجانية يحبها الغوّاصين، والطيور البحرية تعشش فيها 🐦', 'في جون الكويت، ولقوا فيها آثار قديمة من آلاف السنين 🏺', 'جزيرة صغيرة شمال فيلكا، فيها منارة ترشد السفن 🗼',
    'في الشمال، أرضها طين وما يسكنها أحد، والطيور المهاجرة توقف عندها 🦩', 'سكنها الناس قبل أكثر من ٤٠٠٠ سنة، وفيها معبد إغريقي قديم 🏛', 'أكبر جزيرة في الكويت، وفيها محمية طبيعية للطيور 🦅'],
  cont: { asia: 'أكبر قارة بالعالم، وفيها أعلى جبل: إيفرست 🏔', africa: 'فيها أطول نهر بالعالم: النيل، وأكبر صحراء حارة: الصحراء الكبرى 🐪', europe: 'فيها أصغر دولة بالعالم: الفاتيكان، أصغر من حديقة كبيرة ⛪',
    americas: 'فيها أكبر غابة مطيرة بالعالم: الأمازون، يسمونها رئة الأرض 🌳', oceania: 'قارة ودولة بنفس الوقت، وفيها الكنغر اللي ما تلقاه بأي مكان ثاني 🦘' },
  sol: { mercury: 'أقرب كوكب للشمس وأصغر الكواكب، سنته ٨٨ يوم بس ☀️', venus: 'أسخن كوكب، أسخن من عطارد لأن غيومه الكثيفة تحبس الحرارة 🔥', earth: 'الكوكب الوحيد اللي نعرف فيه ماي وحياة، وقمره يسبب المد والجزر 🌍',
    mars: 'الكوكب الأحمر، وفيه أعلى جبل بالمجموعة الشمسية: أوليمبوس 🚀', jupiter: 'أكبر كوكب، يساع أكثر من ١٣٠٠ أرض، وفيه عاصفة حمراء من أكثر من ١٥٠ سنة 🌪', saturn: 'حلقاته من ثلج وصخور، وهو خفيف لدرجة لو في حوض ماي كبير يطفو! 🪐',
    uranus: 'يدور وهو نايم على جنبه، كأنه كرة تتدحرج 🧊', neptune: 'أبعد كوكب عن الشمس، ورياحه أسرع رياح بالمجموعة الشمسية 💨' },
  art: { colors: 'الأحمر والأصفر والأزرق ألوان أساسية، ومنها نخلط باقي الألوان 🎨', khatt: 'ابن مقلة وضع قواعد الخط العربي قبل أكثر من ١٠٠٠ سنة ✒️', arch: 'المعمار سنان بنى مئات المساجد والجسور، وأشهرها جامع السليمانية في إسطنبول 🕌',
    craft: 'السدو حياكة بدوية من صوف الغنم ووبر الجمال، بألوان الأحمر والأسود والأبيض 🧶', cartoon: 'الرسوم المتحركة صور ثابتة ورا بعض بسرعة، ٢٤ صورة بالثانية تخليها تتحرك 🎬' },
  hist: { seerah: 'النبي ﷺ وُلد في مكة عام الفيل، والتاريخ الهجري يبدأ من هجرته للمدينة 🕋', caliphs: 'أبو بكر وعمر وعثمان وعلي رضي الله عنهم، وعمر هو اللي بدأ التقويم الهجري 📜',
    states: 'الدولة الأموية امتدت من الأندلس في الغرب لين حدود الصين في الشرق 🏰', scholars: 'الخوارزمي أبو علم الجبر، ومن اسمه جات كلمة «الخوارزمية» في الكمبيوتر 💡',
    kuwait: 'الكويت تأسست قبل أكثر من ٣٠٠ سنة، وأهلها اشتغلوا بالغوص على اللؤلؤ والتجارة ⛵', ancient: 'أهرامات الجيزة عمرها أكثر من ٤٥٠٠ سنة، وظلت أطول بناء بالعالم آلاف السنين 🔺',
    prophets: 'نوح عليه السلام بنى السفينة بأمر الله، وركب معه المؤمنين ومن كل الحيوانات زوجين 🚢',
    voyages: 'ابن بطوطة سافر ٢٩ سنة، وقطع قرابة ١٢٠ ألف كيلو بين القارات 🧭' } };
const PS_RES = { win: ['ما شاء الله! هذي الجولة كانت قوية 👏', 'كفو! الجزيرة الجاية تنتظرك', 'صح لسانك، فوز مستحق 🏆'], draw: ['تعادل! المرة الجاية الفوز إن شاء الله 🤝'], lose: ['قربت! جرّب مرة ثانية 💪', 'ولا يهمك، كل جولة تتعلم منها شي جديد', 'خسارة اليوم فوز بكرة إن شاء الله 🌱'] };
const PS_TIP = ['ركّز وجاوب بسرعة ⚡', 'اقرأ السؤال زين قبل لا تجاوب 👀', 'الصح أهم من السرعة 😉', 'خذ نفس… وبسم الله 🤲'];
const psPick = a => a[Math.floor(Math.random() * a.length)];
const psHostK = k => AR_HOST[k] ? k : 'isl';
function psList(k){ if (k === 'isl') return KW.map((x, i) => ({ n: x[0], img: 'img/ar/kw/i' + (i + 1) + '.webp?v=1', f: PS_F.isl[i] }));
  const w = WD.find(x => x.k === k); return (w && w.isl || []).map(s => ({ n: arSubj(k + ':' + s).n, img: wdSrc(k + ':' + s), f: (PS_F[k] || {})[s] || '' })); }
function psDone(k){ const h = AR.h; if (!h) return [];
  if (k === 'isl') { const n = (h.lvl && h.lvl.n) || 1; return KW.map(x => n > x[2] || (n >= 60 && x[2] === 60 && (h.lvl.stars || 0) > 0)); }
  const w = WD.find(x => x.k === k), p = w && w.isl && wxProg(w); return (w && w.isl || []).map((x, i) => !!p && (p.done || i < p.cur)); }
function psKey(){ return 'mc_ps_' + String(S.token || 'x').slice(-8); }
function psGet(){ try { return JSON.parse(LS.get(psKey()) || 'null'); } catch(e){ return null; } }
function psSave(o){ LS.set(psKey(), JSON.stringify(o)); }
function psHost(k){ const H = AR_HOST[psHostK(k)]; return { n: H[0], img: 'img/ar/h/' + psHostK(k) + '.webp?v=2', e: H[2] }; }
function psClose(){ document.querySelectorAll('.ps-ov').forEach(x => x.remove()); }
function psOv(html, cls){ psClose(); const d = document.createElement('div'); d.className = 'ps-ov ' + (cls || ''); d.innerHTML = html; document.body.appendChild(d); return d; }
function psScene(k, island, title, text, btn, act){ const H = psHost(k);
  return '<div class="ps-scene">' + (island ? '<img class="ps-isl" src="' + island + '" alt="" draggable="false">' : '') + '<div class="ps-card"><div class="ps-stamp" id="ps-stamp"></div>' +
    '<img class="ps-host" src="' + H.img + '" alt="" draggable="false"><p class="ps-who">' + esc(H.n) + ' يقول:</p><h3>' + esc(title) + '</h3><p>' + esc(text) + '</p>' +
    '<button class="ps-ok" data-act="' + act + '">' + esc(btn) + '</button></div></div>'; }
/* first entry to a world: the host welcomes once; otherwise a newly finished island is stamped (one at a time) */
function psCheck(k){ if (S.demo || (PS_W.indexOf(k) < 0 && k !== 'cur') || !AR.h) return; const g = AR.gen;
  setTimeout(() => { if (AR.gen !== g || S.tab !== 'ar' || ((AR.w || 'isl') !== k && !(k === 'isl' && AR.w === 'isl')) || document.querySelector('.ps-ov,.modal')) return;
    let o = psGet(); const d = psDone(k); if (k === 'isl' && !AR.h.lvl) return;
    if (!o) { o = { hi: {} }; if (!AR.h.lvl) return; PS_W.forEach(w => { o[w] = psDone(w).map((x, i) => x ? i : -1).filter(i => i >= 0); }); psSave(o); }
    o.hi = o.hi || {}; o[k] = o[k] || [];
    if (!o.hi[k]) { o.hi[k] = 1; psSave(o); psOv(psScene(k, '', 'أهلاً فيك!', PS_HI[k], PS_GO[k], 'ps-x'), 'hi' + (k === 'cur' ? ' cur' : '')); return; }
    if (k === 'cur') return;
    const i = d.findIndex((x, j) => x && o[k].indexOf(j) < 0); if (i < 0) return;
    const L = psList(k), it = L[i], all = d.every(Boolean) && o[k].length + 1 >= L.length;
    AR.psNew = { k, i, all };
    psOv(psScene(k, it.img, 'هذي ' + it.n + '!', it.f, 'اختم الجواز ✓', 'ps-stamp')); }, 650); }
ACTS['ps-x'] = () => psClose();
ACTS['ps-stamp'] = t => { const n = AR.psNew; if (!n) return psClose(); t.hidden = true; const s = document.getElementById('ps-stamp'), it = psList(n.k)[n.i];
  if (s) { s.innerHTML = '<div><span>' + psHost(n.k).e + '</span>' + esc(it.n) + '<br>مختوم</div>'; s.classList.add('hit'); }
  haptic && haptic(); FX.tone && FX.tone(523, .12, .3); setTimeout(() => FX.tone && FX.tone(784, .18, .3), 140);
  const o = psGet() || { hi: {} }; o[n.k] = (o[n.k] || []).concat([n.i]); psSave(o); AR.psNew = null;
  setTimeout(() => { if (!n.all) { psClose(); return psCheck(n.k); } const W = n.k === 'isl' ? 'جزر الكويت' : (WD.find(x => x.k === n.k) || {}).n;
    psOv(psScene(n.k, '', 'خلّصت كل ' + W + '! 🏆', 'هذا ختمك الذهبي، تستاهله. افتح جوازك وشوف كل أختامك.', 'افتح الجواز', 'ps-open'), 'gold');
    const g = document.getElementById('ps-stamp'); if (g) { g.classList.add('gd'); g.innerHTML = '<div><span>★</span>ذهبي</div>'; requestAnimationFrame(() => g.classList.add('hit')); } FX.win && FX.win(true); }, 1400); };
/* the passport page: one tab per world, 3 stamps a row, tap a stamp to read its fact again */
function psPage(k){ k = PS_W.indexOf(k) >= 0 ? k : 'isl'; AR.psTab = k; const o = psGet() || {}, d = psDone(k), L = psList(k), got = L.filter((x, i) => d[i]).length, nx = d.indexOf(false), H = psHost(k);
  const tabs = PS_W.map(w => { const W = WD.find(x => x.k === w) || {}, op = w === 'isl' || wdOpen(W); return '<button class="' + (w === k ? 'on' : '') + (op ? '' : ' lk') + '" data-act="ps-tab" data-k="' + w + '">' + esc(w === 'isl' ? 'الكويت' : W.n) + (op ? '' : ' 🔒') + '</button>'; }).join('');
  const rot = [-8, 6, -4, 9, -7, 5, -10, 4, -6];
  return '<div class="ps-pg"><div class="ps-top"><b><img class="ps-ti" src="img/ar/pass.webp?v=1" alt="">جواز السفر</b><button class="ps-cl" data-act="ps-x" aria-label="سكّر">✕</button></div><div class="ps-tabs">' + tabs + '</div>' +
    '<div class="ps-book"><div class="ps-bh"><div><h2>' + esc(k === 'isl' ? 'جزر الكويت' : (WD.find(x => x.k === k) || {}).n) + '</h2><small>المضيف: ' + esc(H.n) + '</small></div><b class="ps-cnt">' + got + ' / ' + L.length + '</b></div>' +
    '<div class="ps-bar"><i style="width:' + Math.round(got / Math.max(1, L.length) * 100) + '%"></i></div><div class="ps-grid">' +
    L.map((x, i) => '<button class="ps-st' + (d[i] ? '' : ' off') + (i === nx ? ' nx' : '') + '" data-act="ps-fact" data-k="' + k + '" data-i="' + i + '"><span class="ps-ring" style="--r:' + (d[i] ? rot[i % 9] : 0) + 'deg"><img src="' + x.img + '" alt="" draggable="false" loading="lazy"></span><b>' + esc(x.n) + '</b><em>' + (d[i] ? 'مختوم ✓' : i === nx ? 'التالية' : 'لسه') + '</em></button>').join('') +
    '</div><div class="ps-gold' + (got === L.length ? ' got' : '') + '"><span>★</span><p>' + (got === L.length ? 'ختم ذهبي! خلّصت كل الجزر 🎉' : 'الختم الذهبي يجيك لما تخلص كل الجزر') + '</p></div></div><button class="ps-rehi" data-act="ps-rehi" hidden>🔁 شوف ترحيب المضيفين مرة ثانية</button></div>'; }
ACTS['ps-rehi'] = () => { const o = psGet() || {}; o.hi = {}; psSave(o); try { Object.keys(localStorage).filter(k => k.indexOf('mc_rvs_') === 0).forEach(k => LS.del(k)); } catch(e){} psClose(); toast('تم ✓ بيرحّبون فيك من جديد'); if (AR.w) psCheck(AR.w); };
function psAdm(){ if (!hasTeacher()) return; admLoad().then(st => { const b = document.querySelector('.ps-rehi'); if (b && st && st.is) b.hidden = false; }).catch(() => {}); } /* v903 (Khalid): the replay link is for the admin only */
ACTS['ps-open'] = () => { psOv(psPage(AR.w || 'isl'), 'pg'); psAdm(); };
ACTS['ps-tab'] = t => { const o = document.querySelector('.ps-ov.pg'); if (o) o.innerHTML = psPage(t.dataset.k); psAdm(); };
ACTS['ps-fact'] = t => { if (t.classList.contains('off')) return toast(t.classList.contains('nx') ? 'خلّصها وتنختم 💪' : 'لسه ما وصلتها'); const k = t.dataset.k, it = psList(k)[+t.dataset.i], H = psHost(k);
  const f = document.createElement('div'); f.className = 'ps-fact'; f.innerHTML = '<div class="ps-fc"><img src="' + it.img + '" alt=""><h3>' + esc(it.n) + '</h3><p>' + esc(it.f) + '</p><small>' + H.e + ' ' + esc(H.n) + '</small><button data-act="ps-fx">تمام</button></div>'; document.body.appendChild(f); };
ACTS['ps-fx'] = () => document.querySelectorAll('.ps-fact').forEach(x => x.remove());
/* v900 (Khalid «بعد الجولة»): in المناهج ابن سينا introduces each subject once (before its first round) and, after a round, reviews the mistakes:
   question, your answer, the right answer, then a short explanation (payload exp/fact) or the lesson name to revise. */
const RV_SUBJ = { 'القرآن الكريم': 'القرآن كلام الله، وكل حرف تقرأه لك فيه حسنات. خلنا نشوف حفظك وفهمك 📖', 'التربية الإسلامية': 'ديننا علم وأخلاق. أسئلة عن العقيدة والعبادات والسيرة 🕌',
  'اللغة العربية': 'لغة الضاد وأجمل لغة. نحو وإملاء وقراءة، ركّز على التفاصيل ✍️', 'الرياضيات': 'الأرقام موجودة في كل شي حولك، من الساعة للفلوس. خلنا نتمرّن 🔢',
  'العلوم': 'العلم يفسّر الدنيا حولك: جسمك والنباتات والطاقة. كنت أحبها من صغري 🔬', 'اللغة الإنجليزية': 'Let\'s go! كلمات وقواعد تفتح لك العالم 🌍',
  'الاجتماعيات': 'نتعرّف على وطننا والعالم: جغرافيا وتاريخ ومواطنة 🗺' };
function rvCur(s){ return !!s && s !== '*' && s !== 'عامة' && !/^\w+:/.test(s); }
function rvIntro(t){ const s = t.dataset.s; if (!rvCur(s) || S.demo) return false; const k = 'mc_rvs_' + s; if (LS.get(k)) return false; LS.set(k, '1');
  const H = psHost('cur'); psOv(psScene('cur', wdSrc(s), s, RV_SUBJ[s] || 'خلنا نتمرّن على أسئلة كتابك، وبعد الجولة أراجع معك أخطاءك 👨‍🏫', '📚 يلا نذاكر', 'rv-go'), 'hi cur');
  AR.rvS = s; return true; }
ACTS['rv-go'] = () => { psClose(); const b = document.createElement('button'); b.dataset.s = AR.rvS; b.dataset.ok = '1'; ACTS['ar-play'](b); };
function rvBtn(r){ const m = r.miss || []; if (!m.length || !rvCur(AR.lastS)) return ''; AR.rv = m;
  return '<button class="btn ghost ps-rvb" data-act="rv-open"><img src="' + psHost('cur').img + '" alt="">راجع أخطاءك مع ابن سينا (' + m.length + ')</button>'; }
ACTS['rv-open'] = () => { const m = AR.rv || [], H = psHost('cur');
  psOv('<div class="ps-pg"><div class="ps-top"><b>📖 مراجعة أخطائك</b><button class="ps-cl" data-act="ps-x" aria-label="سكّر">✕</button></div>' +
    '<p class="ps-say"><img src="' + H.img + '" alt=""><span>' + (m.length === 1 ? 'غلطة وحدة بس! خلنا نفهمها 👌' : 'ولا يهمك، كل غلطة نفهمها ما نرجع لها 💡') + '</span></p>' +
    m.map((x, i) => '<div class="rv-c"><small>سؤال ' + (i + 1) + '</small><h3>' + esc(x.b) + '</h3>' + (x.c ? '<p class="no">✗ ' + esc(x.c) + '</p>' : '<p class="no">⏱ ما لحقت تجاوب</p>') + '<p class="ok">✓ ' + esc(x.a) + '</p>' +
      (x.e ? '<p class="ex">💡 ' + esc(x.e) + '</p>' : x.l ? '<p class="ex">📖 راجع درس: <b>' + esc(x.l) + '</b></p>' : '') + '</div>').join('') +
    '<button class="ps-ok" data-act="ps-x" style="display:block;margin:14px auto 30px">فهمت ✓</button></div>', 'pg'); };
function psBtn(){ return '<button class="ps-btn" data-act="ps-open" aria-label="جواز السفر"><img src="img/ar/pass.webp?v=1" alt="" draggable="false"></button>'; }
function arKwDraw(){
  const h = AR.h, l = h.lvl, t = h.tier, subs = (h.subjects || []).filter(x => AR_SHOW.indexOf(x.s) >= 0);
  const stg = ['مبتدئ', 'محترف', 'أسطورة'], si = l.n < 11 ? 0 : l.n < 31 ? 1 : 2;
  const gate = l.n < 11 ? 'بوابة 4 أسئلة عند مستوى 11' : l.n < 31 ? 'بوابة 6 أسئلة عند مستوى 31' : l.n < 60 ? 'القمة عند مستوى 60' : '⭐ ' + (l.stars || 0);
  sPage('ar', '<div class="ar ar-kw">' + wdTop('جزر الكويت') +
    /* v671 (Khalid «تمام»): name lives inside the level card, no second avatar, «موجودين» pill only when someone is here */
    '<span class="ar-on ar-on2" id="ar-now"' + (h.now ? '' : ' hidden') + '><i></i><b>' + (h.now || 0) + '</b> موجودين الحين</span>' +
    '<div class="ar-me ar-me2 ar-me3">' +
      '<button class="ar-ttb" data-act="s-av" aria-label="شخصيتي">' + avI(h.avatar || (S.home && S.home.student && S.home.student.avatar) || 'sb1') + '</button>' /* v846 (Khalid «تمام»): the player's own character, no island title */ + /* v728 (Khalid): the current title character sits beside the card */
      '<button class="ar-lvb" data-act="ar-lvs" aria-label="ألقابي"><span class="r1"><b class="ar-nm">' + esc(arMyName()) + '</b><b>الجزيرة ' + (kwCur(l.n) + 1) + ' من 9</b></span>' +
      '<span class="kw-trip">' + KW.map((x, i) => { const c = kwCur(l.n); return '<i class="' + (i < c || l.n > 60 ? 'd' : i === c ? 'c' : '') + '"' + (i === c && l.n <= 60 ? ' style="--p:' + Math.round((l.n - x[1] + Math.min(1, l.into / Math.max(1, l.need))) / (x[2] - x[1] + 1) * 100) + '%"' : '') + '></i>'; }).join('') + '</span>' +
      '<span class="r2"><span>' + (l.n < 60 ? 'باقي <b>' + Math.max(0, l.need - l.into) + '</b> نقطة للمحطة الجاية' : '⭐ ' + (l.stars || 0)) + '</span><small>بوبيان 🏁</small></span></button><button class="ar-chev" data-act="ar-lvs" aria-label="ألقابي">‹</button></div>' +
    (subs.length ? '<button class="kw-mix" data-act="ar-play" data-s="isl:mix">🎲 خلطة الديرة <small>من كل الجزر</small></button>' + arKwHtml() + '<button class="sp-play sp-play2 ar-go kwg" data-act="ar-play" data-s="isl:' + KW_K[kwCur(l.n)] + '" aria-label="العب"><img src="img/ar/lb-play.webp?v=3" alt="" draggable="false"><span>العب</span></button>' + arCapLine(h.today || 0) : '<p class="muted center">الأسئلة تنضاف قريب.</p>') + '</div>');
  arOrb(); arFit(); requestAnimationFrame(arFit); setTimeout(arFit, 400); { const gi = document.querySelector('.ar-go img'); if (gi && !gi.complete) gi.addEventListener('load', arFit, { once: true }); }
  { const m = document.querySelector('.kw-mix'), c = document.querySelector('.ar-kw .ar-me'); if (m && c) m.style.top = (c.offsetTop + c.offsetHeight + 8) + 'px'; } /* v932: «خلطة الديرة» sits under the level card */
  psCheck('isl'); setTimeout(ktPromo, 900);
}
/* v662 (Khalid «تمام»): level card is one row; the three stages open in a sheet */
/* v727: the chevron opens «ألقابي» */
ACTS['ar-lvs'] = () => { if (!AR.h) return; modal(ktPage()); };
/* v898 layout-jump fix: width/height of img/ar/kw/i1..i9.webp, so the search screen reserves the island's height before it loads */
const KW_AR = ['420/405', '414/420', '386/420', '420/358', '420/349', '369/420', '420/242', '420/384', '420/323'];
ACTS['ar-play'] = async t => {
  if (AR.w === 'cur' && !t.dataset.ok && rvIntro(t)) return;
  if (t.classList.contains('off')) return toast('قريباً إن شاء الله');
  if (AR.busy || S.demo) return; AR.busy = true; const g = ++AR.gen, s = t.dataset.s; AR.lastS = s; /* v875: «جولة ثانية» replays the same island */ stopTimer(); closeModals();
  const h = AR.h || {};
  /* v631 (Khalid ✓ preview): radar shows other characters blinking, the subject island, a small seconds pill, same-size buttons */
  { const im = wdSrc(s), pool = ['p1','p2','p3','p4','p5','p6','p7','p8','p9','p10','p11','p12'].filter(x => x !== h.avatar && AV_IMG[x]).sort(() => Math.random() - .5).slice(0, 5);
    const blips = pool.map((x, i) => { const a = Math.random() * 6.283, rr = 41 + Math.random() * 6; return '<span class="ar-blip" style="left:' + (50 + Math.cos(a) * rr).toFixed(1) + '%;top:' + (50 + Math.sin(a) * rr).toFixed(1) + '%;animation-delay:' + (i * .7).toFixed(1) + 's">' + avI(x) + '</span>'; }).join('');
    $app.innerHTML = '<div class="sh pvx ar-find ar-fd"><div class="ar-rad2" id="ar-rad"><i></i><i></i><span class="sweep"></span>' + arAv(h.avatar, h.nick, 'ar-me', h.av) + blips + '</div>' + (s === '*' || kwIx(s) >= 0 ? '<img class="ar-fisl ar-fkw" src="img/ar/kw/i' + ((kwIx(s) >= 0 ? kwIx(s) : kwCur(h.lvl.n)) + 1) + '.webp?v=1" alt="" draggable="false" style="aspect-ratio:' + KW_AR[kwIx(s) >= 0 ? kwIx(s) : kwCur(h.lvl.n)] + '">' /* v898: the island's box is sized before the picture loads, so the radar no longer jumps up 70px */ /* v730 (Khalid): the search screen shows your Kuwait island, not the old subject islands */ : im ? '<img class="ar-fisl" src="' + im + '" alt="" draggable="false">' : '') + '<p class="ar-fsub" id="ar-fsub">' + (s === '*' ? '' : esc(arSubj(s).n) + (AR_T[s] || kwIx(s) >= 0 ? ' · ' + esc(AR_T[s] || KW_T[kwIx(s)]) : '')) + '</p><h2 id="ar-fh">ندوّر لك خصم…</h2><p id="ar-fp">قريب من مستواك</p><span class="ar-fpill" id="ar-fpl"><i></i><b id="ar-fs">0</b> ث</span><button class="ar-fb ar-fnow" id="ar-fnow" data-act="ar-now" hidden><img src="img/ic/94.png" alt="" draggable="false">العب مع النوخذة الكبير</button><button class="ar-fb ar-fcx" id="ar-fcx" data-act="ar-cancel">إلغاء</button></div>'; }
  AR.now = false;
  try {
    /* v647 (Khalid): the search takes 5 seconds, then starts by itself (live opponent, else a real student's recorded round, else a bot); the round is only created once it ends, so cancelling costs nothing */
    let live = null, seeking = false, noSeek = false, lastSeek = -9999; const wait = 5000, t0 = performance.now(), msgs = [(s === '*' || /^\w+:/.test(s) || AR.w === 'cur') ? psHost(arHostK(s)).e + ' ' + psPick(PS_TIP) : 'قريب من مستواك', 'نطابق المستوى…', 'ندوّر بين اللاعبين…', 'قربنا…'];
    await new Promise(z => { const iv = setInterval(() => { const el = performance.now() - t0, n = document.getElementById('ar-fs'), fp = document.getElementById('ar-fp');
      if (AR.gen !== g || !n) { if (seeking) return; clearInterval(iv); return z(); }
      n.textContent = Math.floor(el / 1000); fp.innerHTML = msgs[Math.min(msgs.length - 1, Math.floor(el / wait * msgs.length))];
      /* ask the server every 1.5s: is someone else searching this subject right now? */
      if (!seeking && !live && !noSeek && el - lastSeek >= 1500 && el < wait && !AR.now) { seeking = true; lastSeek = el;
        rpc('arena_seek', { p_token: S.token, p_subject: s }).then(x => { if (x && x.round) live = x; }, () => { noSeek = true; }).then(() => { seeking = false; }); }
      if ((el >= wait || AR.now || live) && !seeking) { clearInterval(iv); z(); } }, 250); });
    if (AR.gen !== g) { if (live) rpc('arena_leave', { p_token: S.token, p_round: live.round }).catch(() => {}); return; }
    const got = [live || await rpc('arena_start', { p_token: S.token, p_subject: s })];
    if (AR.gen !== g) return;
    haptic();
    AR.r = Object.assign(got[0], { pos: 0, me: [], op: [], emoN: 3, q: got[0].question });
    /* v725 (Khalid): the bot opponent is النوخذة with his own picture */
    if (AR.r.opp && AR.r.opp.bot) { const hk = arHostK(AR.r.subject || s); AR.r.opp.hk = hk; AR.r.opp.name = AR_HOST[hk][0]; AR.r.opp.av = 'bot:' + hk; AR.r.opp.avatar = null; }
    arPoll(AR.r);
    await arLock(g); if (AR.gen !== g) return;
    await arVs(g); if (AR.gen !== g) return;
    arQ();
  } catch(e){ if (AR.gen === g) { toast(errMsg(e)); arHome(); } }
  finally { AR.busy = false; }
};
/* v648 (Khalid «نفذ ونجرب»): one «العب» for everyone (one queue); while searching the islands spin, and once matched
   they slow down and stop on the subject the server chose (day island weighted, ×2 points) */
function arSpinList(){ const on = ((AR.h && AR.h.subjects) || []).map(x => x.s).filter(x => AR_SHOW.indexOf(x) >= 0 && AR_IMG[x]); return on.length ? on : AR_SHOW.filter(x => AR_IMG[x]); }
function arSpinHtml(){ const l = arSpinList(); return '<div class="ar-sorb" id="ar-sorb">' + l.map(x => '<span class="ar-sisl" data-s="' + esc(x) + '"><img src="img/ar/' + AR_IMG[x] + '.webp?v=2" alt="" draggable="false">' + '</span>').join('') + '</div>'; }
function arSpinRun(){ const o = document.getElementById('ar-sorb'); if (!o) return; const els = [].slice.call(o.children), n = els.length, SP = AR.sp = { ang: 0, v: .0045, to: null, fi: -1 };
  let last = performance.now();
  const place = () => { const RX = Math.min(118, o.offsetWidth * .36), RY = 30; let best = -2, bi = 0;
    els.forEach((e, i) => { const a = SP.ang + i * 2 * Math.PI / n, y = Math.cos(a), d = (y + 1) / 2;
      e.style.transform = 'translate(' + (Math.sin(a) * RX).toFixed(1) + 'px,' + (y * RY).toFixed(1) + 'px) scale(' + (.42 + .58 * d).toFixed(3) + ')'; e.style.zIndex = Math.round(d * 100); e.style.opacity = (.35 + .65 * d).toFixed(2); if (y > best) { best = y; bi = i; } });
    if (SP.fi !== bi) { SP.fi = bi; FX.tick && SP.to && FX.tick(false); } };
  const tick = t => { if (!o.isConnected || AR.sp !== SP) return; const dt = Math.min(50, t - last); last = t;
    if (SP.to) { const u = Math.min(1, (t - SP.to.t0) / SP.to.T); SP.ang = SP.to.a0 + SP.to.D * (1 - Math.pow(1 - u, 3)); if (u >= 1) { place(); return SP.to.done(); } } else SP.ang += SP.v * dt;
    place(); requestAnimationFrame(tick); };
  place(); requestAnimationFrame(tick); }
function arSpinTo(g, subj){ const SP = AR.sp, o = document.getElementById('ar-sorb'); if (!SP || !o) return Promise.resolve();
  const els = [].slice.call(o.children), n = els.length, i = Math.max(0, els.findIndex(e => e.dataset.s === subj)), P = 2 * Math.PI;
  let aT = -i * P / n; const min = SP.ang + P * 1.25; while (aT < min) aT += P;
  const D = aT - SP.ang, T = Math.max(1400, Math.min(3200, 3 * D / SP.v));
  return new Promise(res => { SP.to = { a0: SP.ang, D, T, t0: performance.now(), done: () => {
    els[i].classList.add('win'); o.classList.add('done'); haptic();
    const fs = document.getElementById('ar-fsub'); if (fs) fs.innerHTML = esc(arSubj(subj).n);
    setTimeout(res, AR.gen === g ? 900 : 0); } }; });
}
/* v648: tap an island = practice that subject, no opponent, no points */
ACTS['ar-prac'] = async t => {
  if (AR.busy || S.demo) return; AR.busy = true; const g = ++AR.gen, s = t.dataset.s; stopTimer(); closeModals();
  try { const r = await rpc('arena_start', { p_token: S.token, p_subject: 'prac:' + s }); if (AR.gen !== g) return;
    r.opp = Object.assign({}, r.opp, { ans: [], emo: [] });
    AR.r = Object.assign(r, { pos: 0, me: [], op: [], emoN: 0, q: r.question, prac: true, live: false });
    haptic(); arQ();
  } catch(e){ if (AR.gen === g) { toast(errMsg(e)); arHome(); } }
  finally { AR.busy = false; }
};
/* v649 (Khalid): leaving the app mid-round. Arena: away more than 30s ends the round with no points (like «خروج»);
   shorter and the clock keeps running. Practice just carries on. Class round: the clock never stops; if a question ran out
   while away, say so on return. */
{ let hid = 0, clsLeft = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hid = Date.now(); const n = document.querySelector('.play.cr #tnum'); clsLeft = n ? Number(n.textContent) || 0 : 0; return; }
    if (!hid) return; const away = Date.now() - hid; hid = 0;
    const r = AR.r, inAr = r && !r.done && !r.dead && !r.prac && document.querySelector('.ar-round:not(.cr)');
    if (inAr && away > 30000) { AR.gen++; AR.tm = null; clearTimeout(AR.ot); r.dead = true; rpc('arena_leave', { p_token: S.token, p_round: r.round }).catch(() => {}); arHome(); setTimeout(() => toast('طلعت من الجولة فانتهت، وما انحسبت'), 400); return; }
    if (!inAr && clsLeft && away >= clsLeft * 1000 && document.querySelector('.play.cr #tnum')) setTimeout(() => toast('فاتك سؤال لأنك طلعت من التطبيق'), 300);
    clsLeft = 0; });
}
/* v631: found → the opponent locks on the radar for a moment */
function arLock(g){ const rad = document.getElementById('ar-rad'), o = AR.r && AR.r.opp; if (!rad || !o) return Promise.resolve();
  rad.classList.add('found'); const el = document.createElement('span'); el.className = 'ar-blip lock'; el.innerHTML = arAv(o.avatar, o.name, '', o.av); rad.appendChild(el);
  const hh = document.getElementById('ar-fh'); if (hh) hh.innerHTML = 'لقينا خصمك: <b>' + esc(o.name || '') + '</b>';
  ['ar-fp', 'ar-fpl', 'ar-fnow', 'ar-fcx'].forEach(k => { const x = document.getElementById(k); if (x) { x.style.visibility = 'hidden'; x.style.pointerEvents = 'none'; } });
  return new Promise(res => setTimeout(res, AR.gen === g ? 1100 : 0)); }
/* v631 (Khalid ✓ preview): face-off in the app theme: black, red, gold; crossed pencils, then 3-2-1 in the same circle */
function arVs(g){
  const r = AR.r, h = AR.h || {}, o = r.opp, im = AR_IMG[r.subject];
  $app.innerHTML = '<div class="ar-vs2 vs4"><div class="side a">' + arAv(h.avatar, h.nick, '', h.av) + '<b>' + esc(h.nick || 'أنت') + '</b><small>' + esc(wtTitle(arHostK(r.subject))) + '</small></div>' +
    '<div class="mid"><div class="sw" id="ar-num" role="status" aria-label="مواجهة"></div></div>' +
    '<div class="side b">' + arAv(o.avatar, o.name, '', o.av) + '<b>' + esc(o.name || '') + '</b>' + (o.bot ? '<small>مضيف ' + (WT_NAME[o.hk] || 'الجزر') + '</small>' : '') + '</div>' /* v893 (Khalid «الأول احلى»): column layout, small gold countdown ring with room around it */ +
    '<p class="cap">' + (r.live ? '<span class="ar-live"><i></i>مباشر</span> · ' : '') + (r.subject && r.subject !== '*' && wdSrc(r.subject) ? '<img src="' + wdSrc(r.subject) + '" alt="" draggable="false">' + esc(arSubj(r.subject).n) + ' · ' : h.lvl ? '<img src="img/ar/kw/i' + (kwCur(h.lvl.n) + 1) + '.webp?v=1" alt="" draggable="false">' + esc(KW[kwCur(h.lvl.n)][0]) + ' · ' : '') /* v734 (Khalid): no subject names any more, show the island */ + '' + r.nq + ' أسئلة · ' + r.secs + ' ث للسؤال</p></div>';
  return new Promise(res => { let c = 3;
    const step = () => { if (AR.gen !== g) return res(); const n = document.getElementById('ar-num'); if (c === 0 || !n) return res();
      n.innerHTML = '<span class="cd">' + c + '</span>'; FX.tick && FX.tick(c === 1); c--; setTimeout(step, 800); };
    setTimeout(step, 1600); });
}
/* Khalid 2026-11-30: a row of dots per player instead of the dhow bar; green = right, grey = wrong, ring = still to play */
function arDots(a){ const n = (AR.r && AR.r.nq) || 3; let h = ''; for (let i = 0; i < n; i++) h += '<i class="' + (a[i] === true ? 'dk' : a[i] === false ? 'dx' : '') + '"></i>'; return h; }
function arScore(){ const r = AR.r, m = r.me.filter(Boolean).length, o = r.op.filter(Boolean).length; return { m, o, pct: 50 + (m - o) * (40 / r.nq) }; }
function arCrown(s){ return s.m > s.o ? 25 : s.o > s.m ? 75 : 50; }
function arPW(s){ const n = (AR.r && AR.r.nq) || 1; return Math.max(0, Math.min(1, .5 + (s.m - s.o) / (2 * n))); }
/* v732 (Khalid): the points bar is a sea; the boat sails toward the opponent while you lead */
function arPens(s){ const w = arPW(s); return '<div class="ar-sea"><i class="fl op"></i><i class="fl me"></i><span class="wv"></span><img class="bt" id="ar-boat" src="img/ar/boom.webp?v=1" alt="" draggable="false" style="--w:' + w.toFixed(3) + '"></div>'; }
function arPensOld(s){ const w = arPW(s); return '<div class="ar-pens"><div class="pn op" id="ar-po" style="--w:' + (1 - w).toFixed(3) + '"><i class="t"></i><i class="b"></i><i class="h"></i></div><div class="pn me" id="ar-pm" style="--w:' + w.toFixed(3) + '"><i class="h"></i><i class="b"></i><i class="t"></i></div></div>'; }
function arTug(){ { const md = document.getElementById('ar-md'), od = document.getElementById('ar-od'); if (md) md.innerHTML = arDots(AR.r.me); if (od) od.innerHTML = arDots(AR.r.op); const a = document.getElementById('ar-m'), b = document.getElementById('ar-o'), s0 = arScore(); if (md && a && b) { a.textContent = s0.m; b.textContent = s0.o; return; } } const s = arScore(), w = arPW(s), bt = document.getElementById('ar-boat'); if (bt) { bt.style.setProperty('--w', w.toFixed(3)); document.getElementById('ar-m').textContent = s.m; document.getElementById('ar-o').textContent = s.o; return; } const pm = document.getElementById('ar-pm'), po = document.getElementById('ar-po'); if (!pm || !po) return; const win = w > .5 ? pm : w < .5 ? po : null, lose = w > .5 ? po : w < .5 ? pm : null; pm.style.setProperty('--w', w.toFixed(3)); po.style.setProperty('--w', (1 - w).toFixed(3)); if (lose) { lose.classList.remove('snap'); void lose.offsetWidth; lose.classList.add('snap'); }
  const cr = document.getElementById('ar-crown'); if (cr) cr.style.right = arCrown(s) + '%';
  document.getElementById('ar-m').textContent = s.m; document.getElementById('ar-o').textContent = s.o; }
/* v631: face-off bar = gold (you) vs red (opponent), score pills under the pictures, a crown over whoever leads */
/* v926 (Khalid: long host name cut in the score box): short names in the score box; the full name stays on the face-off screen */
function arShort(n){ const m = { 'النوخذة علي ناصر النجدي': 'النوخذة', 'عباس بن فرناس': 'ابن فرناس', 'المعمار سنان': 'سنان' }; if (m[n]) return m[n]; const w = String(n).trim().split(/\s+/); return n.length > 11 && w.length > 2 ? w.slice(0, 2).join(' ') : n; }
function arTugHtml(){ const r = AR.r, h = AR.h || {}, s = arScore();
  return '<div class="ar-tug ar-tg2' + (r.prac ? ' prac' : '') + '"><div class="pl"><span class="ar-avw" id="ar-mav">' + arAv(h.avatar, h.nick, '', h.av) + '</span><span class="ar-scp">أنت<b id="ar-m">' + s.m + '</b></span><span class="ar-dots" id="ar-md">' + arDots(r.me) + '</span></div>' +
    '<div class="ar-tgm"><span class="ar-vsx">ضد</span></div>' +
    '<div class="pl"><span class="ar-avw" id="ar-oav">' + arAv(r.opp.avatar, r.opp.name, '', r.opp.av) + '</span><span class="ar-scp">' + esc(arShort(r.opp.name || '')) + '<b id="ar-o">' + s.o + '</b></span><span class="ar-dots" id="ar-od">' + arDots(r.op) + '</span></div></div>'; }
/* v714 (Khalid): shrink each answer's text until it fits inside the cream face of its tile (long answers used to overflow) */
function fitOpts(root){ try { (root || document).querySelectorAll('.play .opts .opt').forEach(b => { const t = b.querySelector('.txt'); if (!t) return; t.style.removeProperty('font-size'); let fs = parseFloat(getComputedStyle(t).fontSize) || 19, n = 0; /* at most 3 lines; shrink the font down to 12px to get there */ const ln = b.closest('.ar-round') ? 2 : 3; while (t.scrollHeight > fs * 1.65 * ln && fs > 12 && n++ < 10) { fs -= 1; t.style.setProperty('font-size', fs + 'px', 'important'); } }); } catch (e) {} }
/* v925 (Khalid «ثبّت بطاقات الأسئلة والأجوبة بحجم واحد»): the question card has a fixed height; a long question shrinks its font to fit instead of growing the card */
function arFitQ(){ try { const b = document.querySelector('.ar-round .qbox'), t = b && b.querySelector(':scope > span'); if (!t) return; t.style.removeProperty('font-size'); let fs = parseFloat(getComputedStyle(t).fontSize) || 20, n = 0; const room = () => b.clientHeight - (b.querySelector('.ar-qimg') ? b.querySelector('.ar-qimg').offsetHeight + 6 : 0) - 20; while (t.scrollHeight > room() && fs > 13 && n++ < 12) { fs -= 1; t.style.setProperty('font-size', fs + 'px', 'important'); } } catch (e) {} }
function arQ(){
  const r = AR.r, q = r.q, g = AR.gen; AR.lock = false; clearTimeout(AR.ot);
  const long = q.options.some(o => String(o).length > 22), isGame = !!(q.payload && q.payload.kind === 'game'), isTf = !isGame && (!!q.tf || q.options.length === 2); const isOrd = !isGame && !!q.ord; AR.ord = []; /* v950 batch 3: true/false inside arena rounds */
  $app.innerHTML = '<div class="play pv pvx ar-round"><button class="icon-btn pv-btn ar-x" data-act="ar-quit" aria-label="الخروج من الجولة"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4.5h4.5v15H14"/><path d="M13 12H4.5M8.5 8 4.5 12l4 4"/></svg></button>' + arTugHtml() +
    '<div class="ar-clk" id="timer"><i class="ar-rays"></i><img class="bl" src="img/ic/22.png" alt="" draggable="false"><div class="ar-swc"><b id="tnum">' + arD(r.secs) + '</b><small>ثانية</small></div><img class="bl r" src="img/ic/22.png" alt="" draggable="false"><i id="tfg" hidden></i></div>' +
    '<div class="pv-panel"><div class="qbox' + (q.image ? ' has-img' : '') + '">' + (q.image ? '<img class="q-img ar-qimg' + (q.reveal === 'blur' ? ' blur' : '') + '" id="ar-qimg" src="' + esc(q.image) + '" alt="صورة السؤال" draggable="false">' : '') + '<span>' + esc(q.body) + '</span></div><div class="pts-pop" id="pop"></div>' +
    (isGame ? '<div class="mg" id="mg"></div></div>' : (isOrd ? '<p class="ar-ordh">اضغطها بالترتيب الصحيح</p>' : '') + '<div class="opts kc' + (long ? ' long' : '') + (isTf ? ' tf' : '') + (isOrd ? ' ord' : '') + '">' + q.options.map((o, i) => '<button class="opt oc' + i + '" data-act="' + (isOrd ? 'ar-ord' : 'ar-ans') + '" data-idx="' + i + '">' + (isTf ? '<span class="letter shp" aria-hidden="true">' + ['✓', '✗'][i] + '</span>' : isOrd ? '<span class="letter shp" aria-hidden="true"></span>' : '') + '<span class="txt">' + esc(o) + '</span></button>').join('') + '</div></div>') + arHpHtml(isGame || isTf || isOrd) + '</div>'; /* Khalid 2026-11-30: reactions row removed from the round */
  /* v814 (Khalid 2026-11-30): exit = a small door button at the top, between the two players, away from the timer and the answers */
  AR.q0 = performance.now(); requestAnimationFrame(() => { fitOpts(); arFitQ(); });
  /* memory mini-game inside the arena: same games as the class round, the result goes to arena_answer as 0 (won) / 1 (lost) */
  MG.end = null; MG.tap = null;
  if (isGame) { S.locked = false; MG.end = ok => { if (AR.lock || AR.gen !== g || AR.r !== r) return; AR.lock = true; AR.tm = null; arSubmit(ok ? 0 : 1); }; mgStart({ question: q, arena: true }); }
  (r.opp.emo || []).forEach(e => { if (e.pos === r.pos) setTimeout(() => { if (AR.gen !== g || AR.r !== r || r.pos !== e.pos || arMuted()) return; arBubble('ar-oav', e.k); }, Math.max(700, (e.t || 1) * 1000)); });
  const begin = () => { if (AR.gen !== g || AR.r !== r) return;
  rpc('arena_served', { p_token: S.token, p_round: r.round, p_pos: r.pos }).catch(() => {});
  const st = AR.tm = {}; let end = performance.now() + r.secs * 1000; st.add = s => { end += s * 1000; }; const num = document.getElementById('tnum'), fg = document.getElementById('tfg'), box = document.getElementById('timer'), qi = document.querySelector('#ar-qimg.blur'); let shown = -1;
  const tick = () => { if (AR.tm !== st || AR.gen !== g) return; const left = Math.max(0, (end - performance.now()) / 1000), sec = Math.ceil(left), tot = Math.max(r.secs, left);
    if (sec !== shown) { shown = sec; num.textContent = arD(sec); if (sec <= 5 && sec > 0) { box.classList.add('hurry'); FX.tick && FX.tick(); } } /* v876 (Khalid): clock sound only in the last 5 seconds; the world music fills the rest */ /* v869 (Khalid «صوت عداد الوقت ما يظهر في بعض الجزر»): the clock ticks softly every second, not only in the last 5 (20/15 s islands were silent until the answer); a memory game's show phase keeps its own ticks */
    { const fr = Math.max(0, Math.min(1, left / tot)), h = Math.round(120 * fr); if (qi) qi.style.filter = 'blur(' + (18 * fr).toFixed(1) + 'px)'; fg.style.width = fr * 100 + '%'; fg.classList.toggle('hurry', left <= 5); box.style.setProperty('--p', fr.toFixed(3)); const tc = left <= 2 ? '#FF5A6E' : left <= 5 ? '#F0AD38' : '#39C7CF'; void h; box.style.setProperty('--hc', tc); fg.style.setProperty('background', tc, 'important'); fg.style.setProperty('box-shadow', '0 0 10px ' + tc + 'aa', 'important'); }
    if (left <= 0) { AR.tm = null; if (!AR.lock) { AR.lock = true; MG.end = null; MG.tap = null; arSubmit(null); } return; }
    requestAnimationFrame(tick); };
  tick();
  /* the recorded opponent answers at the moment they really answered */
  const oa = (r.opp.ans || [])[r.pos]; if (oa) AR.ot = setTimeout(() => { if (AR.gen !== g || r.op[r.pos] !== undefined) return; r.op[r.pos] = !!oa.ok; arTug(); }, Math.max(800, oa.t * 1000));
  };
  if (!hpTip(begin)) begin();
}
/* v737 (Khalid «تمام خوش فكرة»): sea-heritage helps, one per round, each opens on an island (server arena_help) */
const HP = [['fanar', 'الفنار', 'شال جوابين غلط', 1], ['shiraa', 'الشراع', '+5 ثواني', 2], ['seeb', 'السيب', 'يبدّل السؤال', 4], ['dana', 'الدانة', '+10 إذا جاوبت صح', 6], ['gargoor', 'القرقور', 'فخ: إذا جاوبت صح تنقص نقطة من خصمك', 8]];
const HP_D = { fanar: 'يشيل جوابين غلط، ويبقى لك جوابين بس تختار منهم', shiraa: 'يزيد وقت السؤال ٥ ثواني', seeb: 'يبدّل السؤال بسؤال ثاني', dana: 'إذا جاوبت صح تاخذ ١٠ نقاط زيادة', gargoor: 'فخ لخصمك: إذا جاوبت صح وهو بعد جاوب صح، تنقص منه نقطة' };
/* v742 (Khalid): the lighthouse opens after 3 rounds, the rest by island */
function hpOpen(){ const h = AR.h || {}, isl = h.lvl ? kwCur(h.lvl.n) + 1 : 1; return HP.filter(x => x[3] <= isl && (x[0] !== 'fanar' || (h.games || 0) >= 3)); }
/* v742 (Khalid): a newly opened help is explained in a bubble above its button before the clock starts; ✕ or 6 s closes it and the round begins */
function hpTip(begin){ const h = AR.h, r = AR.r; if (!h || S.demo || r.help) return false; const sid = (S.home && S.home.student && S.home.student.id) || 'me', k = 'mc_hp_' + sid, seen = (LS.get(k) || '').split(',').filter(Boolean);
  const x = hpOpen().find(y => seen.indexOf(y[0]) < 0 && document.querySelector('#ar-hp [data-k="' + y[0] + '"]')); if (!x) return false;
  LS.set(k, seen.concat(x[0]).join(',')); const btn = document.querySelector('#ar-hp [data-k="' + x[0] + '"]'), opts = $app.querySelector('.opts,.mg');
  if (opts) opts.classList.add('hp-wait'); btn.classList.add('hp-glow');
  const tip = document.createElement('div'); tip.className = 'hp-tip'; tip.innerHTML = '<button class="hp-tx" aria-label="إغلاق">' + ic('x') + '</button><b>' + (seen.length ? 'مساعدة جديدة: ' : '') + x[1] + '</b><p>' + HP_D[x[0]] + '</p><small>تقدر تستخدم مساعدة وحدة بكل جولة</small><i class="hp-bar"></i>';
  document.body.appendChild(tip); const tw = Math.min(300, innerWidth - 24); tip.style.width = tw + 'px';
  const place = () => { if (!tip.isConnected) return; const br = btn.getBoundingClientRect(); tip.style.left = Math.max(12, Math.min(innerWidth - tw - 12, br.left + br.width / 2 - tw / 2)) + 'px'; tip.style.bottom = (innerHeight - br.top + 16) + 'px'; tip.style.setProperty('--ax', (br.left + br.width / 2 - parseFloat(tip.style.left)) + 'px'); };
  place(); requestAnimationFrame(place); setTimeout(place, 250); setTimeout(place, 700); /* the round settles (fonts, fitOpts) after the tip is shown: keep it glued to its button */
  let done = false; const end = () => { if (done) return; done = true; tip.remove(); btn.classList.remove('hp-glow'); if (opts) opts.classList.remove('hp-wait'); begin(); };
  tip.querySelector('.hp-tx').onclick = end; setTimeout(end, 6000); return true; }
function arHpHtml(isGame){ const r = AR.r, a = hpOpen().filter(x => !(isGame && x[0] === 'fanar'));
  if (!a.length) return '';
  return '<div class="ar-hp" id="ar-hp">' + a.map(x => { const used = r.help && r.help.k === x[0], off = !!r.help;
    return '<button class="' + (used ? 'used' : '') + '" data-act="ar-hp" data-k="' + x[0] + '"' + (off ? ' disabled' : '') + ' aria-label="' + x[1] + ': ' + x[2] + '"><img src="img/ar/hp-' + x[0] + '.webp?v=1" alt="" draggable="false"><small>' + x[1] + '</small></button>'; }).join('') + '</div>'; }
ACTS['ar-hp'] = async t => { const r = AR.r, g = AR.gen, k = t.dataset.k, pos = r && r.pos; if (!r || r.help || AR.lock || r.hpBusy) return;
  const x = HP.find(y => y[0] === k); r.hpBusy = true; document.querySelectorAll('#ar-hp button').forEach(b => { b.disabled = true; });
  try { const res = await rpc('arena_help', { p_token: S.token, p_round: r.round, p_kind: k });
    if (AR.gen !== g || AR.r !== r || r.pos !== pos) return; r.help = { k, pos }; t.classList.add('used'); toast(x[1] + ': ' + x[2]);
    if (k === 'fanar') (res.hide || []).forEach(i => { const b = $app.querySelector('.opt[data-idx="' + i + '"]'); if (b) { b.disabled = true; b.classList.add('hp-gone'); } });
    else if (k === 'shiraa') { if (AR.tm && AR.tm.add) AR.tm.add(5); }
    else if (k === 'seeb') { if (res.question) { r.q = res.question; arQ(); } }
    else { const qb = $app.querySelector('.qbox'); if (qb) qb.insertAdjacentHTML('beforeend', '<img class="hp-badge" src="img/ar/hp-' + k + '.webp?v=1" alt="">'); }
  } catch(e){ if (AR.gen !== g) return; const m = String(e && e.message || ''); toast(m.includes('locked') ? 'هذي المساعدة تنفتح بجزيرة ' + x[3] + ' 🔒' : m.includes('help_used') ? 'مساعدة وحدة بس بالجولة' : errMsg(e));
    if (!r.help && !m.includes('help_used')) document.querySelectorAll('#ar-hp button').forEach(b => { b.disabled = false; }); }
  finally { r.hpBusy = false; } };
ACTS['ar-ans'] = t => { if (AR.lock) return; AR.lock = true; AR.tm = null; arSubmit(Number(t.dataset.idx)); };
/* v953 batch 3: «رتّب» in the arena — tap in order (tap again to undo from that one); the server gets 10^n + display indices like the class round */
ACTS['ar-ord'] = t => { if (AR.lock || !AR.r || !AR.r.q) return; const i = +t.dataset.idx, n = AR.r.q.options.length, at = AR.ord.indexOf(i);
  if (at >= 0) AR.ord.splice(at); else AR.ord.push(i);
  $app.querySelectorAll('.opts.ord .opt').forEach(b => { const k = AR.ord.indexOf(+b.dataset.idx); b.classList.toggle('picked', k >= 0); b.querySelector('.shp').textContent = k >= 0 ? String(k + 1) : ''; });
  haptic();
  if (AR.ord.length === n) { AR.lock = true; AR.tm = null; let code = Math.pow(10, n); AR.ord.forEach((d, k) => { code += d * Math.pow(10, n - 1 - k); }); arSubmit(code); } };
ACTS['ar-now'] = t => { AR.now = true; t.disabled = true; };
ACTS['ar-cancel'] = () => { AR.gen++; AR.busy = false; rpc('arena_leave', { p_token: S.token, p_round: null }).catch(() => {}); arHome(); };
ACTS['ar-quit'] = async () => { if (!await ask('الجولة ما تنحسب لك.', { title: 'الخروج من الجولة؟', ok: 'خروج', cancel: 'أكمل الجولة', danger: true, safe: true })) return; AR.gen++; AR.tm = null; clearTimeout(AR.ot); if (AR.r) { AR.r.dead = true; rpc('arena_leave', { p_token: S.token, p_round: AR.r.round }).catch(() => {}); } arHome(); };
async function arSubmit(idx){
  const r = AR.r, g = AR.gen, pos = r.pos; AR.tm = null; MG.end = null; MG.tap = null;
  const btns = $app.querySelectorAll('.opt'), mgEl = document.getElementById('mg'); btns.forEach(b => { b.disabled = true; }); { const qi = document.getElementById('ar-qimg'); if (qi) { qi.style.filter = ''; qi.classList.remove('blur'); } }
  try {
    const res = await rpc('arena_answer', { p_token: S.token, p_round: r.round, p_pos: pos, p_chosen: idx });
    if (AR.gen !== g) return;
    const ci = res.correct_index;
    if (res.order) { const mine = AR.ord || []; btns.forEach((b, i) => { const k = res.order.indexOf(i), sh = b.querySelector('.shp'); if (sh) sh.textContent = String(k + 1); b.classList.add(mine[k] === i ? 'good' : 'bad'); }); }
    else btns.forEach((b, i) => { if (i === ci) { b.classList.add('good'); optMark(b, '✓', 'الإجابة الصحيحة'); } else if (i === idx) { b.classList.add('bad'); optMark(b, '✗', 'إجابتك، غير صحيحة'); } else b.classList.add('dim'); });
    r.me[pos] = !!res.correct; clearTimeout(AR.ot);
    if (!res.correct && !mgEl && r.q && Array.isArray(r.q.options) && ci != null) (r.miss = r.miss || []).push({ b: r.q.body, a: String(r.q.options[ci]), c: idx != null ? String(r.q.options[idx]) : '', l: r.q.lesson || '', e: r.q.exp || r.q.fact || '' }); /* v900 مراجعة ابن سينا */
    if (!r.live && r.op[pos] === undefined) { const oa = (r.opp.ans || [])[pos]; r.op[pos] = !!(oa && oa.ok); }
    arTug();
    if (mgEl) { mgEl.classList.add(res.correct ? 'won' : 'lost'); if (res.correct) FX.correct(mgEl, 10 + (res.speed || 0), 1); else FX.wrong(null, idx == null); }
    else if (res.order) { if (res.correct) FX.correct($app.querySelector('.opts.ord'), 10 + (res.speed || 0), 1); else FX.wrong(null, idx == null); }
    else if (res.correct) FX.correct(btns[ci], 10 + (res.speed || 0), 1); else FX.wrong(idx != null ? btns[idx] : null, idx == null);
    const pop = document.getElementById('pop'); if (pop) { pop.className = 'pts-pop ' + (res.correct ? 'good' : 'bad'); pop.textContent = res.correct ? '+' + (10 + (res.speed || 0)) + ' نقطة' : (idx == null ? 'انتهى الوقت' : ''); }
    if (res.correct) { const mv = document.getElementById('ar-mav'); if (mv) { const c = document.createElement('i'); c.className = 'ar-coins'; mv.appendChild(c); setTimeout(() => c.remove(), 1300); } }
    setTimeout(() => { if (AR.gen !== g) return; if (res.summary) return arResult(res.summary); if (res.wait) return arWait(); r.pos = pos + 1; r.q = res.question; arQ(); }, res.correct ? 1200 : 2500);
  } catch(e){ if (AR.gen !== g) return; toast(errMsg(e)); arHome(); }
}
/* live rounds: the opponent's answers and reactions arrive by polling; the result waits until both have finished */
function arPoll(r){ if (!r.live) return;
  const tick = async () => { if (AR.r !== r || r.dead || r.done) return;
    try { const p = await rpc('arena_peek', { p_token: S.token, p_round: r.round }); if (AR.r !== r || r.dead || r.done) return;
      if (p) { r.op = (p.ans || []).map(Boolean); const em = p.emo || []; em.slice(r.oemo || 0).forEach(e => { if (!arMuted()) arBubble('ar-oav', e.k); }); r.oemo = em.length; arTug();
        if (p.summary && r.waiting) return arResult(p.summary); } } catch(e){}
    setTimeout(tick, r.waiting ? 900 : 1200); };
  setTimeout(tick, 1200); }
function arWait(){ const r = AR.r; r.waiting = true;
  $app.innerHTML = '<div class="sh pvx ar-res ar-wait">' + arTugHtml() + '<div class="spin"></div><h1>ننتظر خصمك يخلص…</h1><p>النتيجة تطلع أول ما يجاوب آخر سؤال</p></div>'; }
function arResult(sm){
  const r = AR.r, g = ++AR.gen, b = sm.before, a = sm.after, SEG = 14, f0 = Math.round(b.into / b.need * SEG), f1 = sm.up ? SEG : Math.round(a.into / a.need * SEG);
  r.done = true;
  if (r.prac || sm.prac) { $app.innerHTML = '<div class="sh pvx ar-res ar-pres"><div class="ar-rhero"><img class="ar-rico" src="img/ar/rs-' + (sm.me === r.nq ? 'trophy' : 'medal') + '.webp?v=1" alt="" draggable="false">' + (sm.me === r.nq && r.nq ? '<img class="ar-rst" src="img/ar/rs-stars.webp?v=1" alt="" draggable="false">' : '') + '<div class="ar-rbn"><h1>' + (sm.me === r.nq ? 'كلها صح!' : sm.me + ' من ' + r.nq + ' صح') + '</h1></div></div>' +
      '<p class="ar-vsbot">تدريب بدون نقاط</p>' +
      rvBtn(r) + '<button class="btn" data-act="ar-play" data-s="*">العب ضد خصم</button><button class="btn ghost" data-act="s-tab" data-t="ar">رجوع للحلبة</button></div>';
    FX.meh && FX.meh(); return; }
  const head = { win: 'فزت!', draw: 'تعادل!', lose: 'قربت!' }[sm.result], hk = { win: 'trophy', draw: 'draw', lose: 'medal' }[sm.result] || 'medal';
  /* v637: result hero from the ChatGPT sheet: confetti, trophy / medal / shields, red ribbon with the title, three stars for a perfect round */
  const hero = '<div class="ar-rhero ' + esc(sm.result) + '">' + '<img class="ar-rico" src="img/ar/rs-' + hk + '.webp?v=1" alt="" draggable="false">' +
    (sm.me === r.nq && r.nq ? '<img class="ar-rst" src="img/ar/rs-stars.webp?v=1" alt="" draggable="false">' : '') + '<div class="ar-rbn"><h1>' + head + '</h1></div></div>';
  document.body.classList.remove('ar-lock'); /* v917: result screen scrolls (the island orb lock stayed on) */
  $app.innerHTML = '<div class="sh pvx ar-res ar-res2">' + arTugHtml() + /* v918 (Khalid «احذفهم»): no ribbon and no «لعبت ضد» line; the host speaks instead */ (hero && '') +
    '<p class="ps-say"><img src="' + psHost(arHostK(AR.lastS)).img + '" alt=""><span>' + esc(psPick(PS_RES[sm.result] || PS_RES.lose)) + '</span></p>' + (r.opp && r.opp.bot ? '' : '<div class="ar-remo" id="ar-remo"><div>' + Object.keys(AR_EM).map(k => '<button data-act="ar-remo" data-k="' + k + '" aria-label="' + AR_EMN[k] + '">' + arEm(k) + '</button>').join('') + '</div></div>') + /* Khalid: no reactions against the bot */
    '<div class="ar-gain"><span id="ar-gn">+0</span> <small>نقطة</small></div>' + ((AR.h && AR.h.today >= 20) ? '<p class="ar-cap lo">خلصت نقاط اليوم، هذي الجولة للمتعة</p>' : (AR.h && AR.h.today >= 10) ? '<p class="ar-cap lo">نص النقاط: لعبت ' + AR.h.today + ' جولات اليوم</p>' : '') +
    '<div class="ar-rows"><div><span>إجابات صح (' + sm.me + ' من ' + r.nq + ')</span><b>+' + sm.correct_pts + '</b></div><div><span>سرعة</span><b>+' + sm.speed_pts + '</b></div><div><span>' + { win: 'فوز', draw: 'تعادل', lose: 'مشاركة' }[sm.result] + '</span><b>+' + sm.bonus + '</b></div>' + '</div>' +
    '<div class="ar-lvb"><div class="segs">' + Array.from({ length: SEG }, (_, i) => '<i class="' + (i < f0 ? 'f' : i < f1 ? 'f new' : '') + '" style="animation-delay:' + (.9 + (i - f0) * .12).toFixed(2) + 's"></i>').join('') + '</div>' +
    '<div class="l"><span>مستوى <b>' + b.n + '</b></span><span>' + (sm.up ? 'اكتمل!' : 'باقي ' + (a.need - a.into) + ' لمستوى ' + (a.n + 1)) + '</span></div></div>' +
    (sm.up ? '<div class="ar-up">' + (sm.tier_up ? 'انفتحت بوابة ' + (a.n >= 31 ? 6 : 4) + ' أسئلة! ' : '') + 'صعدت لدرجة ' + a.n + '، عقربك تقدّم ثانية</div>' : '') +
    rvBtn(r) + /* v919 (Khalid «الأزرار توو مچ»): one red «جولة ثانية», a small row for تحدَّ ربعك / ستوري, and «رجوع» as plain text */ '<div class="ar-rbtns ar-rb2"><button class="btn" data-act="ar-play" data-s="' + esc(AR.lastS || '*') + '">جولة ثانية</button>' + (r.round ? '<div class="ar-shr"><button class="btn ghost ar-dare" data-act="ar-dare">⚔️ تحدَّ ربعك</button></div>' : '') + '<button class="ar-back" data-act="s-tab" data-t="ar">رجوع للحلبة</button></div></div>';
  AR.last = { round: r.round, me: sm.me, nq: r.nq, result: sm.result, t: Math.round((r.me || []).reduce((a, x) => a + (+(x && x.t) || 0), 0)) };
  let n = 0; const step = Math.max(1, Math.round(sm.pts / 22)), iv = setInterval(() => { n = Math.min(sm.pts, n + step); const el = document.getElementById('ar-gn'); if (!el || AR.gen !== g) return clearInterval(iv); el.textContent = '+' + n; if (n >= sm.pts) clearInterval(iv); }, 40);
  if (AR.h) { if (AR.h.kpts != null) { AR.h.lvlAll = a; if (/^(\*|isl:)/.test(r.subject || AR.lastS || '*')) { AR.h.kpts = (+AR.h.kpts || 0) + sm.pts; AR.h.lvl = arLvl(AR.h.kpts); } } else AR.h.lvl = a; AR.h.pts = (AR.h.pts || 0) + sm.pts; AR.h.today = (AR.h.today || 0) + 1; AR.h.games = (AR.h.games || 0) + 1; }
  if (sm.result === 'win' || sm.up) FX.win && FX.win(sm.me === r.nq); else FX.meh && FX.meh();
  if (S.solo) soloCodeAfter();
}
/* ===== v736 growth (Khalid «تمام» 2026-11-30): «تحدَّ ربعك» link with the same questions, story card, sql/arena_dare.sql ===== */
const DARE = {};
function dareUrl(c){ return location.origin + location.pathname + '#/d/' + c; }
function cvTxt(x, t, X, Y, w, size, col, maxW){ x.font = w + ' ' + size + 'px ' + (getComputedStyle(document.body).fontFamily || 'system-ui'); x.fillStyle = col; x.fillText(t, X, Y, maxW); }
function cvRing(x, im, cx, cy, r){ const g = x.createRadialGradient(cx, cy - r * .2, r * .1, cx, cy, r); g.addColorStop(0, '#2F6285'); g.addColorStop(1, '#16354D');
  x.save(); x.shadowColor = 'rgba(245,183,43,.5)'; x.shadowBlur = 50; x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.restore();
  if (im) { x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip(); const w = r * 1.85, h = w * im.height / im.width; x.drawImage(im, cx - w / 2, cy + r - h + 4, w, h); x.restore(); }
  x.lineWidth = r * .075; x.strokeStyle = '#F5B72B'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); }
function cvPill(x, t, cx, cy, size, bg, sh){ x.font = '900 ' + size + 'px ' + (getComputedStyle(document.body).fontFamily || 'system-ui'); const w = x.measureText(t).width + size * 2.4, h = size * 1.7;
  const rr = (yy, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(cx - w / 2, yy - h / 2, w, h, h / 2); x.fill(); }; if (sh) rr(cy + size * .18, sh); rr(cy, bg); x.fillStyle = '#fff'; x.fillText(t, cx, cy + 2); }
function cvSea(x, W, H){ const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0B1729'); g.addColorStop(.55, '#16354D'); g.addColorStop(1, '#105762'); x.fillStyle = g; x.fillRect(0, 0, W, H); } /* v766: Night Sea behind every shared image */
function cvBg(x, W, H, cy){ cvSea(x, W, H); const g = x.createRadialGradient(W / 2, cy, 40, W / 2, cy, W * .7); g.addColorStop(0, 'rgba(57,199,207,.16)'); g.addColorStop(1, 'rgba(57,199,207,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
function cvLogo(x, im, cx, y, w){ if (!im) return; const h = w * im.height / im.width; x.save(); const c2 = document.createElement('canvas'); c2.width = w; c2.height = h; const y2 = c2.getContext('2d'); y2.drawImage(im, 0, 0, w, h);
  y2.globalCompositeOperation = 'destination-in'; y2.translate(w / 2, h / 2); y2.scale(1, h / w); const m = y2.createRadialGradient(0, 0, w * .33, 0, 0, w * .5); m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); y2.fillStyle = m; y2.fillRect(-w / 2, -w / 2, w, w); x.drawImage(c2, cx - w / 2, y); x.restore(); }
function arMeInfo(){ const h = AR.h || {}, l = h.lvl || { n: 1 }, k = kwCur(l.n); return { nick: h.nick || '', k, isl: KW[k][0], ch: ktImg(ktG(), k), dist: (S.home && S.home.me && S.home.me.district) || LB.dist || '' }; }
async function arStoryCanvas(){ const a = AR.last || {}, m = arMeInfo(), W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const [lg, isl, ch, gull] = await Promise.all([shImg('img/logo-hero.webp'), shImg('img/ar/kw/i' + (m.k + 1) + '.webp?v=1'), shImg(m.ch), shImg('img/ar/kw/gull.webp?v=1')]);
  cvBg(x, W, H, 760); x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl';
  cvLogo(x, lg, W / 2, 30, 420);
  if (gull) { x.save(); x.translate(290, 0); x.scale(-1, 1); x.drawImage(gull, 0, 400, 170, 170 * gull.height / gull.width); x.restore(); }
  if (isl) { const w = 620, h = w * isl.height / isl.width; x.save(); x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = 60; x.shadowOffsetY = 40; x.drawImage(isl, W / 2 - w / 2, 1100 - h, w, h); x.restore(); }
  cvRing(x, ch, W - 280, 480, 150);
  cvTxt(x, m.nick, W / 2, 1190, 900, 70, '#fff');
  cvTxt(x, a.result === 'win' ? 'فزت ' + a.me + ' من ' + a.nq + ' ⚡' : a.me + ' من ' + a.nq + ' صح ⚡', W / 2, 1300, 900, 104, '#F5B72B', W - 80);
  const chips = ['🏝 ' + m.isl + ' · ' + (m.k + 1) + ' من 9'].concat(m.dist ? ['📍 ' + m.dist] : []).concat(a.t ? ['⏱ ' + a.t + ' ثانية'] : []);
  x.font = '800 38px ' + (getComputedStyle(document.body).fontFamily || 'system-ui'); const ws = chips.map(t => x.measureText(t).width + 60), tot = ws.reduce((p, q) => p + q, 0) + 16 * (chips.length - 1); let cx = W / 2 + tot / 2;
  chips.forEach((t, i) => { const w = ws[i]; x.fillStyle = '#16354D'; x.beginPath(); x.roundRect(cx - w, 1400, w, 64, 32); x.fill(); x.strokeStyle = '#3F6580'; x.lineWidth = 2; x.stroke(); x.fillStyle = '#fff'; x.fillText(t, cx - w / 2, 1433); cx -= w + 16; });
  cvTxt(x, 'تقدر تغلبني؟', W / 2, 1640, 900, 76, '#fff');
  x.direction = 'ltr'; cvPill(x, location.host || 'beat60s.com', W / 2, 1770, 56, '#C8102E', '#8E0B21');
  return c; }
async function arInviteCanvas(d){ const m = arMeInfo(), W = 1080, H = 1080, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const [lg, ch, boom] = await Promise.all([shImg('img/logo-hero.webp'), shImg(m.ch), shImg('img/ar/boom.webp?v=1')]);
  cvBg(x, W, H, 540); x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl';
  cvLogo(x, lg, W / 2, 0, 320);
  cvTxt(x, (d.nick || m.nick) + ' يتحداك ⚔️', W / 2, 300, 900, 74, '#F5B72B', W - 80);
  cvRing(x, ch, W - 225, 515, 135);
  x.fillStyle = '#16354D'; x.beginPath(); x.arc(225, 515, 135, 0, 7); x.fill(); x.lineWidth = 10; x.strokeStyle = '#F5B72B'; x.stroke(); cvTxt(x, '؟', 225, 530, 900, 160, '#F5B72B');
  const sg = x.createLinearGradient(0, 545, 0, 589); sg.addColorStop(0, '#36c3f0'); sg.addColorStop(1, '#0b6fb8'); x.fillStyle = sg; x.beginPath(); x.roundRect(370, 545, W - 740, 44, 22); x.fill();
  if (boom) x.drawImage(boom, W / 2 - 85, 410, 170, 170 * boom.height / boom.width);
  x.direction = 'ltr'; cvTxt(x, d.nick || m.nick, W - 225, 690, 800, 34, '#fff'); x.direction = 'rtl'; cvTxt(x, 'أنت', 225, 690, 800, 34, '#fff');
  cvTxt(x, 'جاب ' + d.me + ' من ' + d.nq + (d.t ? ' بـ' + d.t + ' ثانية' : '') + '، نفس الأسئلة تنتظرك', W / 2, 800, 800, 44, '#C7C7CC', W - 80);
  cvPill(x, 'اقبل التحدي 👆', W / 2, 970, 52, '#C8102E', '#8E0B21');
  return c; }
async function arShareCanvas(c, text, name){ const blob = await new Promise(r => c.toBlob(r, 'image/png')), file = blob && new File([blob], name, { type: 'image/png' });
  if (file && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text }); return; } catch(e){ if (e && e.name === 'AbortError') return; } }
  modal('<div class="sh-mo center"><img class="sh-img" src="' + c.toDataURL('image/png') + '" alt=""><p class="sub">اضغط على الصورة مطوّلاً واحفظها</p><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(text) + '">💬 أرسل بالواتساب</a><button class="btn ghost" data-act="copy" data-v="' + esc(text) + '">📋 نسخ الرسالة</button></div>'); }
ACTS['ar-story'] = async () => { try { const c = await arStoryCanvas(); await arShareCanvas(c, 'تقدر تغلبني؟ 🔥\n' + location.origin + location.pathname, 'beat60s.png'); } catch(e){ toast(errMsg(e)); } };
ACTS['ar-dare'] = async t => { const a = AR.last; if (!a || !a.round || DARE.busy) return; DARE.busy = true; if (t) t.disabled = true;
  try { const d = await rpc('arena_dare_create', { p_token: S.token, p_round: a.round }); d.t = d.t || a.t;
    const c = await arInviteCanvas(d), msg = d.nick + ' يتحداك ⚔️ جاب ' + d.me + ' من ' + d.nq + ' في دقيقة، تقدر تغلبه؟ نفس الأسئلة 👇\n' + dareUrl(d.code);
    await arShareCanvas(c, msg, 'tahaddi.png'); }
  catch(e){ toast(errMsg(e)); } finally { DARE.busy = false; if (t) t.disabled = false; } };
/* the friend opens #/d/CODE: who dares you + «اقبل التحدي»; with no account yet the code waits in LS until the arena opens */
async function dareLanding(code){ document.body.classList.remove('wide'); $app.innerHTML = '<div class="sh pvx dr-land"><div class="spin"></div></div>';
  let d = null; try { d = await rpc('arena_dare_peek', { p_code: code }); } catch(e){}
  if (!d) { LS.del('mc_dare'); $app.innerHTML = '<div class="sh pvx dr-land"><p class="muted center">الرابط انتهى أو غلط.</p><button class="btn" data-act="dr-home">ادخل اللعبة</button></div>'; return; }
  const g = d.gender === 'f' ? 'g' : 'b', k = kwCur(d.lvl || 1);
  $app.innerHTML = '<div class="sh pvx dr-land"><img class="dr-lg" src="img/logo-hero.webp" alt="" draggable="false">' +
    '<div class="dr-vs"><span class="dr-av"><img src="' + ktImg(g, k) + '" alt="" draggable="false"></span><img class="dr-boom" src="img/ar/boom.webp?v=1" alt="" draggable="false"><span class="dr-av dr-q">؟</span></div>' +
    '<h2><bdi>' + esc(d.nick) + '</bdi> يتحداك!</h2><p class="dr-sub">جاب <b>' + d.me + ' من ' + d.nq + '</b>' + (d.t ? ' بـ<b>' + d.t + ' ثانية</b>' : '') + '.<br>جاوب نفس أسئلته وحاول تغلبه.</p>' +
    '<button class="btn dr-go" data-act="dr-go" data-c="' + esc(code) + '">اقبل التحدي</button>' +
    (S.token ? '' : '<p class="dr-hint">ما عندك حساب؟ تسويه بـ4 ضغطات، بدون رمز</p><button class="btn ghost" data-act="dr-code">عندي رمز من معلمي</button>') + '</div>'; }
ACTS['dr-home'] = () => { location.hash = '#/s'; };
ACTS['dr-code'] = () => { history.replaceState(null, '', '#/s'); studentLogin(); };
ACTS['dr-go'] = async t => { const code = t.dataset.c; LS.set('mc_dare', code);
  if (!S.token) { history.replaceState(null, '', '#/s'); return (profs().length || soLast() || soWebIOS()) ? studentLogin() : ACTS['solo-new'](); }
  LS.del('mc_dare'); if (AR.busy) return; AR.busy = true; const g = ++AR.gen; t.disabled = true;
  try { if (!AR.h) AR.h = await rpc('arena_home', { p_token: S.token }).then(arH);
    const r = await rpc('arena_dare_start', { p_token: S.token, p_code: code }); if (AR.gen !== g) return;
    history.replaceState(null, '', '#/s'); S.tab = 'ar'; haptic();
    AR.r = Object.assign(r, { pos: 0, me: [], op: [], emoN: 3, q: r.question }); arPoll(AR.r);
    await arVs(g); if (AR.gen !== g) return; arQ(); }
  catch(e){ toast(errMsg(e)); history.replaceState(null, '', '#/s'); if (S.token) arHome(); }
  finally { AR.busy = false; } };
/* after the arena opens: a waiting dare link, and friends who answered my dares */
function dareAfterHome(){ const c = LS.get('mc_dare'); if (c && S.token) { LS.del('mc_dare'); return dareLanding(c); }
  if (DARE.news || !S.token) return; DARE.news = 1;
  rpc('arena_dare_news', { p_token: S.token }).then(l => { if (!l || !l.length || S.tab !== 'ar') return; const x = l[l.length - 1];
    toast((l.length > 1 ? l.length + ' من ربعك قبلوا تحديك، آخرهم ' : '') + x.nick + ' ' + (x.result === 'win' ? 'غلبك 😮 رد عليه بتحدي!' : x.result === 'draw' ? 'تعادل معك 🤝' : 'قبل تحديك وخسر 😎')); }, () => {}); }
/* ===== v740 «أبطال الأسبوع» (Khalid «تمام» 2026-11-30): last week's top 3 per district (or Kuwait), card on top of المراكز + certificate, sql/arena_champs.sql ===== */
const CH = {};
const chMedal = k => ['🥇', '🥈', '🥉'][k - 1] || '';
function chImg(r){ const f = r.avatar && AV_IMG[r.avatar]; return f ? 'av/' + f + '.webp' : ktImg(r.gender === 'f' ? 'g' : 'b', kwCur(r.lvl || 1)); }
function chMon(d){ try { const a = new Date(d + 'T12:00:00'); return 'شهر ' + ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'][a.getMonth()] + ' ' + a.getFullYear(); } catch(e){ return ''; } }
function chWeek(d){ try { const a = new Date(d + 'T12:00:00'), b = new Date(a.getTime() + 6 * 864e5), m = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  return a.getDate() + (a.getMonth() === b.getMonth() ? '' : ' ' + m[a.getMonth()]) + ' – ' + b.getDate() + ' ' + m[b.getMonth()]; } catch(e){ return ''; } }
function chWhere(c){ return c.district ? 'منطقة ' + c.district : 'الكويت'; }
async function champsGet(area){ const k = area || 'mine'; if (CH[k] && Date.now() - CH[k].at < 3e5) return CH[k].d; const d = await rpc('arena_champs', { p_token: S.token, p_area: k }); CH[k] = { d, at: Date.now() }; return d; }
async function champsInto(tk){ let c; try { c = await champsGet('month'); } catch(e){ return; }
  const body = document.getElementById('lb-body'); if (!c || !c.rows || !c.rows.length || !body || S.tab !== 'lb' || LB.t !== 'ar') return;
  const order = [2, 1, 3].map(k => c.rows.find(r => r.rank === k)).filter(Boolean);
  const el = document.createElement('button'); el.className = 'ch-card'; el.dataset.act = 'ch-open'; el.dataset.a = c.area;
  el.innerHTML = '<b class="ch-h">👑 أبطال الشهر الماضي · الكويت</b><span class="ch-pod">' + order.map(r => '<span class="ch-p r' + r.rank + (r.me ? ' me' : '') + '"><span class="ch-av"><img src="' + chImg(r) + '" alt="" draggable="false"></span><em>' + chMedal(r.rank) + '</em><bdi>' + esc(r.name) + '</bdi></span>').join('') + '</span>';
  body.prepend(el); }
function chCertHtml(c, r){ return '<div class="ch-cert"><div class="ch-crown">👑</div><h3>' + (r.rank === 1 ? 'بطل ' : 'المركز ' + ['', 'الأول', 'الثاني', 'الثالث'][r.rank] + ' في ') + esc(chWhere(c)) + '</h3><p class="ch-wk">' + esc(chMon(c.week)) + '</p>' +
  '<span class="ch-av big"><img src="' + chImg(r) + '" alt="" draggable="false"></span><b class="ch-nm"><bdi>' + esc(r.name) + '</bdi></b><p class="ch-wk">' + chMedal(r.rank) + ' ' + r.pts + ' نقطة</p></div>'; }

/* v934 (Khalid «تمام» preview https://claude.ai/artifact/GWfw4cs7YN3sLGS5pviF1v): the monthly champion certificate is a full-screen ceremony:
   podium rises, the player lands on his step with his medal and confetti, then the scroll (Khalid's ChatGPT art img/cert/scroll.webp)
   opens: both rods start at the top and the bottom rod rolls down. Tap skips to the open scroll. */
function chCeremony(d, me){ const old = document.getElementById('chx'); if (old) old.remove();
  const rk = ['', 'الأول', 'الثاني', 'الثالث'], title = me.rank === 1 ? 'بطل ' + chWhere(d) : 'المركز ' + rk[me.rank] + ' في ' + chWhere(d);
  const step = k => { const r = d.rows.find(x => x.rank === k); if (!r) return '<div class="chx-st chx-s' + k + ' none"><div class="chx-blk">' + k + '</div></div>';
    return '<div class="chx-st chx-s' + k + (r.me ? ' me' : '') + '">' + (r.me ? '<span class="chx-md">' + chMedal(k) + '</span>' : '') + '<span class="chx-av"><img src="' + chImg(r) + '" alt="" draggable="false"></span><div class="chx-blk">' + k + '</div><bdi class="chx-nm">' + esc(r.name) + '</bdi></div>'; };
  const el = document.createElement('div'); el.id = 'chx'; el.className = 'chx';
  el.innerHTML = '<div class="chx-dim"></div><div class="chx-beam"></div><div class="chx-hd"><small>' + esc(chMon(d.week)) + '</small><b>👑 أبطال ' + esc(chWhere(d)) + '</b></div>' +
    '<div class="chx-pod">' + step(2) + step(1) + step(3) + '</div>' +
    '<div class="chx-sc"><div class="chx-scroll"><img class="chx-bg" src="img/cert/scroll.webp?v=1" alt="" draggable="false"><span class="chx-rodb"></span><div class="chx-txt">' +
      '<h2>شهادة تفوّق</h2><p class="t">' + esc(title) + '</p><p class="m">' + esc(chMon(d.week)) + '</p><span class="chx-pa"><img src="' + chImg(me) + '" alt="" draggable="false"></span>' +
      '<b class="n"><bdi>' + esc(me.name) + '</bdi></b><p class="p">' + chMedal(me.rank) + ' ' + me.pts + ' نقطة</p></div></div></div>' +
    '<div class="chx-bt"><button class="btn" data-act="ch-share" data-a="' + esc(d.area) + '">شارك الشهادة</button><button class="chx-back" data-act="chx-close">رجوع</button></div><p class="chx-skip">اضغط للتخطي</p>';
  document.body.appendChild(el); document.body.classList.add('chx-on'); const tm = [];
  const open = () => { tm.forEach(clearTimeout); el.classList.add('go', 'cert'); };
  el.addEventListener('click', e => { if (!e.target.closest('.chx-bt')) open(); });
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('go')));
  tm.push(setTimeout(() => { if (FX.win) FX.win(true); }, 1800), setTimeout(open, 3000)); }
ACTS['chx-close'] = () => { const el = document.getElementById('chx'); document.body.classList.remove('chx-on'); if (el) { el.classList.add('out'); setTimeout(() => el.remove(), 250); } };
ACTS['ch-open'] = async t => { const c = CH.month; if (!c) return; const d = c.d, me = d.rows.find(r => r.me); if (me) return chCeremony(d, me);
  modal('<div class="ch-mo">' + (me ? chCertHtml(d, me) + '<button class="btn" data-act="ch-share" data-a="' + esc(d.area) + '">📤 شارك الشهادة</button>' :
    '<h3 class="sheet-t">👑 أبطال الشهر الماضي</h3><p class="ch-wk">الكويت · ' + esc(chMon(d.week)) + '</p><div class="ch-list">' + d.rows.map(r => '<div class="ch-row"><em>' + chMedal(r.rank) + '</em><span class="ch-av sm"><img src="' + chImg(r) + '" alt="" draggable="false"></span><bdi>' + esc(r.name) + '</bdi><b>' + r.pts + '</b></div>').join('') + '</div><p class="ch-wk">أول كل شهر نعلن الأبطال الجدد. العب هالشهر وخلك منهم!</p>') +
    '<button class="btn ghost" data-act="close-modal">رجوع</button></div>'); };
async function chCertCanvas(d, r){ const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const [lg, ch, sc] = await Promise.all([shImg('img/logo-hero.webp'), shImg(chImg(r)), shImg('img/cert/scroll.webp?v=1')]);
  cvSea(x, W, H); /* v934: the same scroll as the ceremony */
  const sw = 900, sh = sc ? sw * sc.height / sc.width : 1088, sx = (W - sw) / 2, sy = 40; if (sc) x.drawImage(sc, sx, sy, sw, sh);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; const cx = W / 2, top = sy + sh * .17;
  cvTxt(x, 'شهادة تفوّق', cx, top + 60, 900, 72, '#8A5A0B');
  cvTxt(x, r.rank === 1 ? 'بطل ' + chWhere(d) : 'المركز ' + ['', 'الأول', 'الثاني', 'الثالث'][r.rank] + ' في ' + chWhere(d), cx, top + 150, 900, 58, '#2B1D0E', sw * .7);
  cvTxt(x, chMon(d.week), cx, top + 215, 600, 36, '#7A6548');
  cvRing(x, ch, cx, top + 390, 130);
  x.direction = 'ltr'; cvTxt(x, r.name, cx, top + 580, 900, 60, '#2B1D0E', sw * .7); x.direction = 'rtl';
  cvTxt(x, chMedal(r.rank) + ' ' + r.pts + ' نقطة', cx, top + 655, 800, 44, '#8A5A0B');
  cvLogo(x, lg, cx, sy + sh + 20, 230);
  return c; }
ACTS['ch-share'] = async t => { const c = CH.month; if (!c) return; const me = c.d.rows.find(r => r.me); if (!me) return;
  try { const cv = await chCertCanvas(c.d, me); await arShareCanvas(cv, (me.rank === 1 ? 'صرت بطل ' : 'خذيت المركز ' + ['', 'الأول', 'الثاني', 'الثالث'][me.rank] + ' في ') + 'الكويت الشهر الماضي 👑\n' + location.origin + location.pathname, 'champion.png'); } catch(e){ toast(errMsg(e)); } };
/* once a week: if I am in last week's top 3 (my district, else Kuwait) the certificate pops up when the arena opens */
async function champsPop(){ if (CH.pop || !S.token) return; CH.pop = 1; let d; try { d = await champsGet('month'); } catch(e){ return; }
  const me = d && d.rows && d.rows.find(r => r.me); if (!me) return; const k = 'mc_champ_' + d.week + '_' + d.area; if (LS.get(k)) return; LS.set(k, '1');
  if (S.tab !== 'ar' || document.querySelector('.modal')) return;
  chCeremony(d, me); }
ACTS['s-tab'] = async t => { const k = t.dataset.t; if (!S.home) return;
  if ((k === 'me' || k === 'bd') && S.tab === k && t instanceof Element && !document.querySelector('.modal') && $app.querySelector(':scope > .sh') && !$app.querySelector('.s-back')) { try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch(e){} return; }
  if (k === 'ar' || (S.solo && (k === 'home' || k === 'bd'))) return arHome();
  if (S.solo && k === 'me') return soloMe();
  if (k === 'home') return renderHome();
  if (k === 'bd') return sPage('bd', '<div class="s-pgc">' + badgesHtml() + '</div>');
  if (k === 'me') { const h = S.home, n = (h.student.name || '?').trim();
    return sPage('me', '<div class="s-pgc"><h3>👤 أنا</h3><div class="s-me"><button class="s-me-av ' + lvlFrame() + (h.student.avatar ? ' em' : '') + '" data-act="s-av" aria-label="اختر شخصيتك">' + (h.student.avatar ? avI(h.student.avatar) : esc(n.charAt(0))) + '<span class="s-av-ed">✏️</span></button><b>' + esc(n) + '</b><small>' + esc(h.class.name) + '</small>' + '<div class="s-me-st">' + (h.rank ? '<span><small>🏆 الترتيب بالصف</small><b>' + h.rank + '</b></span>' : '') + '<span><small>⭐ النقاط</small><b>' + Number(h.total_points || 0).toLocaleString('en-US') + '</b></span>' + (S.daily && S.daily.xp != null ? '<span><small>⚡ المستوى</small><b>' + lvlOf(S.daily.xp).n + '</b></span>' : '') + '</div></div>' +
      '<div class="s-me-o s-me-3">' + [['s-rep-me', '📊', 'تقريري'], ['s-lvl', '⚡', 'مستواي'], ['s-profile', '🪪', 'ملفي']].map(o => '<button data-act="' + o[0] + '"><i>' + o[1] + '</i>' + o[2] + '</button>').join('') + '</div>' +
      '<div class="s-me-l">' + [['s-sound-tab', ic('fx'), 'المؤثرات', FX.on()], ['s-music-tab', ic('sound'), 'الموسيقى', MU.on()], ['s-push-tab', ic('bell'), 'الإشعارات', pushOn()], ['s-switch', ic('refresh'), 'غيّر اللاعب']].map(o => '<button data-act="' + o[0] + '"><i>' + o[1] + '</i><span class="grow">' + o[2] + '</span>' + (o.length > 3 ? '<em class="sw' + (o[3] ? ' on' : '') + '"></em>' : '<span class="set-chev">' + ic('back') + '</span>') + '</button>').join('') + '</div>' +
      (hasTeacher() ? '<button class="btn s-me-t" data-act="s-to-teacher">👨‍🏫 رجوع لحساب المعلم</button>' : '') +
      '<div class="s-me-x"><button class="btn ghost s-me-out" data-act="s-logout-ask">' + ic('logout') + ' تسجيل الخروج</button><button class="btn s-del" data-act="s-del-me">' + ic('trash') + ' حذف حسابي</button></div>' +
      '</div>'); }
  if (k === 'lb') { if (S.demo) return toast('المراكز تظهر في التحدي الفعلي'); return lbPage(); }
};
/* v510 (Khalid): «المراكز» = my class | the public arena (today · this week · all time) */
const LB = { t: 'cls', p: 'day' }; /* v897 (Khalid «يس»): public ranks = اليوم · هالشهر, all of Kuwait, no districts */
/* v535 (Khalid «نفذ»): «المرحلة» = one ranking across the classes that share the challenge; the tab shows only when the challenge has more than one class (rpc stage_rank, sql/stage_rank.sql) */
const lbStgKey = () => 'mc_stg_' + String(S.token || '').slice(0, 12);
const lbStgOn = () => LS.get(lbStgKey()) === '1';
function lbStgSet(on){ if (on === lbStgOn()) return false; on ? LS.set(lbStgKey(), '1') : LS.del(lbStgKey()); return true; }
function lbStgHtml(d){ const rows = d.rows || [], me = d.me, md = ['🥇', '🥈', '🥉'], hp = !!d.hide_pts, st = (S.home && S.home.student) || {}, cl = (S.home && S.home.class) || {};
  const row = (r, mine) => '<div class="lbx-r lba-r' + (mine ? ' me' : '') + '"><span class="lbx-no' + (r.rank <= 3 ? ' md' : '') + '">' + (r.rank <= 3 ? md[r.rank - 1] : r.rank) + '</span>' + arAv(r.avatar, r.name, 'lba-av') +
    '<span class="lba-nm"><b>' + esc(r.name || '') + (mine ? ' <small>(أنت)</small>' : '') + '</b><small>' + esc(r.cls || '') + '</small></span>' + (hp ? '' : '<b class="lba-p">' + nf(r.pts) + '</b>') + '</div>';
  if (!rows.length) return '<div class="lbx-empty"><span>🚀</span><b>ما أحد لعب للحين</b><small>العب جولتك وكن أول المرحلة!</small></div>';
  return '<div class="lbx-list">' + rows.map(r => row(r, r.me)).join('') + '</div>' +
    (me && me.rank > 10 && me.pts > 0 ? '<div class="lba-me">' + row({ rank: me.rank, pts: me.pts, name: fmtStu(st.name, 'first'), avatar: st.avatar, cls: cl.name }, true) + '</div>' : '') +
    (me ? '<div class="lbx-zero">' + (me.pts > 0 ? 'مركزك ' + me.rank + ' من ' + d.total : 'العب جولتك عشان يطلع مركزك بين ' + d.total) + '</div>' : ''); }
function lbTabs(){ if (LB.t === 'stg' && !lbStgOn()) LB.t = 'cls'; if (S.solo) LB.t = 'ar';
  return (S.solo ? '<h3 class="lb-solo-h">المراكز</h3><div hidden>' : '') + '<div class="lb-seg' + (lbStgOn() ? ' s3' : '') + '">' + [['cls', 'صفّي']].concat(lbStgOn() ? [['stg', 'المرحلة']] : [], [['ar', 'التحدي العام']]).map(x => '<button class="' + (LB.t === x[0] ? 'on' : '') + '" data-act="lb-t" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' + (S.solo ? '</div>' : '') +
  (LB.t === 'ar' ? '<div class="lb-per">' + [['day', 'اليوم'], ['month', 'هالشهر']].map(x => '<button class="' + (LB.p === x[0] ? 'on' : '') + '" data-act="lb-p" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
    (false ? '<div class="lb-area">' + [['kw', 'الكويت'], ['mine', LB.dist]].map(x => '<button class="' + ((LB.a || 'kw') === x[0] ? 'on' : '') + '" data-act="lb-a" data-v="' + x[0] + '">' + esc(x[1]) + '</button>').join('') + '</div>' : '') : ''); }
function lbArHtml(d){ const rows = (d && d.rows) || [], me = d && d.me, md = ['🥇', '🥈', '🥉'];
  const row = (r, mine) => '<div class="lbx-r lba-r' + (mine ? ' me' : '') + '"><span class="lbx-no' + (r.rank <= 3 ? ' md' : '') + '">' + (r.rank <= 3 ? md[r.rank - 1] : r.rank) + '</span>' + arAv(r.avatar, r.name, 'lba-av', r.av) +
    '<span class="lba-nm"><b>' + esc(r.name || '') + (r.ok ? ' <i class="lba-ok" title="طالب في صف">✓</i>' : '') + (mine ? ' <small>(أنت)</small>' : '') + '</b><small>' + (r.lvl ? 'مستوى ' + r.lvl : '') + '</small></span><b class="lba-p">' + nf(r.pts) + '</b></div>';
  if (!rows.length) return '<div class="lbx-empty"><span>🚀</span><b>ما أحد لعب ' + { day: 'اليوم', week: 'هالأسبوع', month: 'هالشهر', all: '' }[LB.p] + ' للحين</b><small>العب تحدي وكن أول المراكز!</small></div><button class="btn" data-act="s-tab" data-t="ar">العب الحين</button>';
  const h = AR.h || {}, st = (S.home && S.home.student) || {};
  return '<div class="lbx-list">' + rows.map(r => row(r, r.me)).join('') + '</div>' +
    (me ? '<div class="lba-me">' + (me.rank > 20 ? row({ rank: me.rank, pts: me.pts, name: h.nick || fmtStu(st.name, 'first'), avatar: st.avatar, av: h.av, ok: !!(S.home && S.home.class) }, true) : '') +
      '<p class="lba-next">' + (me.above ? 'باقي <b>' + nf(me.above.gap) + '</b> نقطة وتعدّي <b>' + esc(me.above.name || '') + '</b>' : 'أنت الأول! حافظ على مركزك') + '</p></div>' : '') +
    (!me ? '<div class="lbx-zero">ما لك مركز ' + { day: 'اليوم', week: 'هالأسبوع', month: 'هالشهر', all: '' }[LB.p] + ' للحين. تحدي واحد يدخلك القائمة!</div>' : ''); }
async function lbPage(){ const tk = LB.t + LB.p + (LB.n = (LB.n || 0) + 1);
  sPage('lb', '<div class="s-pgc">' + lbTabs() + '<div id="lb-body"><div class="spin"></div></div></div>');
  const put = html => { const c = document.getElementById('lb-body'); if (c && S.tab === 'lb' && tk === LB.t + LB.p + LB.n) { c.innerHTML = html; return c; } };
  try {
    if (LB.t === 'ar') { let d; try { if (LB.p !== 'day' && LB.p !== 'month') LB.p = 'day'; d = await rpc('arena_rank2', { p_token: S.token, p_period: LB.p, p_area: 'kw' }); if (d && d.district && LB.dist !== d.district) { LB.dist = d.district; const sg = document.querySelector('.s-pgc > .lb-per'); if (sg && !document.querySelector('.lb-area')) { const w = document.createElement('div'); w.innerHTML = lbTabs(); const ns = w.querySelector('.lb-area'); if (ns) sg.after(ns); } } } catch(e){ if (/function|schema cache/i.test(e.message || '')) return put('<div class="lbx-empty"><span>⏳</span><b>مراكز التحدي العام قريباً</b></div>'); throw e; } put(lbArHtml(d)); if (LB.p === 'week') champsInto(tk); return; }
    if (LB.t === 'stg') { const d = await rpc('stage_rank', { p_token: S.token }); if (!d || !d.multi) { lbStgSet(false); LB.t = 'cls'; return lbPage(); } put(lbStgHtml(d)); return; }
    if (!S.demo) rpc('stage_rank', { p_token: S.token }).then(d => { if (lbStgSet(!!(d && d.multi)) && S.tab === 'lb') { const sg = document.querySelector('.s-pgc > .lb-seg'); if (sg) { const t = document.createElement('div'); t.innerHTML = lbTabs(); sg.replaceWith(t.firstChild); } } }).catch(() => {});
    const res = await rpc('class_leaderboard', { p_token: S.token });
    const hidden = res && res.hidden, hp = !!(res && res.hide_pts), rows = res && res.rows ? res.rows : res;
    const c = put('<div id="goal" class="lb-goal"></div>' + leadersHtml(rows, hidden, hp)); if (c) { goalPaint(S.daily); const me = c.querySelector('.lbx-r.me'); if (me) setTimeout(() => me.scrollIntoView({ block: 'center', behavior: 'smooth' }), 150); }
  } catch(e){ toast(errMsg(e)); }
}
ACTS['lb-t'] = t => { if (LB.t === t.dataset.v) return; LB.t = t.dataset.v; lbPage(); };
ACTS['lb-a'] = t => { if ((LB.a || 'kw') === t.dataset.v) return; LB.a = t.dataset.v; lbPage(); };
ACTS['lb-p'] = t => { if (LB.p === t.dataset.v) return; LB.p = t.dataset.v; lbPage(); };
function pushOn(){ if (isApp()) return LS.get('mc_push') === '1'; return LS.get('mc_push') === '1' && !!window.Notification && Notification.permission === 'granted'; }
ACTS['s-push-tab'] = async t => {
  if (!pushOn()) return ACTS['s-push'](t);
  if (!await ask('ما يوصلك تذكير الجولة ولا رسائل معلمك على الجوال. الرسائل تظل تحت الجرس 🔔.', { title: 'توقف الإشعارات؟', ok: 'إيقاف' })) return;
  try { if (NP()) await NP().unregister(); else { const r = await navigator.serviceWorker.ready, sub = await r.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } } catch(e){}
  LS.set('mc_push', '0'); const i = t.querySelector('i'); if (i) i.textContent = '🔕'; const w = t.querySelector('.sw'); if (w) w.classList.remove('on'); toast('وقفت الإشعارات');
};
ACTS['s-sound-tab'] = t => { const on = FX.toggle(); const w = t.querySelector('.sw'); if (w) w.classList.toggle('on', on); };
ACTS['s-badges'] = () => modal('<div class="bg2-mod">' + badgesHtml() + '<button class="btn soft" style="margin-top:14px" data-act="close-modal">إغلاق</button></div>');
ACTS['s-rename'] = async () => {
  const v = await ask('اكتب اسمك الثلاثي', { input: S.home.student.name, ok: 'حفظ', danger: false }); if (v == null) return;
  try { const r = await rpc('student_rename', { p_token: S.token, p_name: v }); S.home.student.name = r.name; closeModals(); renderHome(); bellBadge(); toast('تم تعديل اسمك'); } catch(e){ toast(errMsg(e)); }
};
function cdText(){ const day = 864e5, k = 3 * 36e5, now = Date.now(), next = Math.floor((now + k) / day) * day + day - k, d = Math.max(0, next - now); const p = x => String(x).padStart(2, '0'); return p(Math.floor(d / 36e5)) + ':' + p(Math.floor(d % 36e5 / 6e4)) + ':' + p(Math.floor(d % 6e4 / 1e3)); }
function startCountdown(){ clearInterval(S.cdT); const el = document.getElementById('cd'); if (!el) return; const day0 = todayKW(); S.cdT = setInterval(() => { const e = document.getElementById('cd'); if (!e) return clearInterval(S.cdT); const t = cdText(); e.textContent = t; if (t === '00:00:00' || todayKW() !== day0) { clearInterval(S.cdT); setTimeout(() => S.demo ? null : loadHome(), 1500); } }, 1000); }
/* a teacher signed in on this device (supabase auth token in storage) */
function hasTeacher(){ try { return Object.keys(localStorage).some(k => /^sb-.*-auth-token$/.test(k) && localStorage.getItem(k)); } catch(e){ return false; } }
ACTS['s-to-teacher'] = () => { closeModals(); location.hash = '#/t/home'; };
ACTS['s-menu'] = () => {
  const m = LS.get('mc_mode') || 'auto';
  modal('<div class="sheet"><div class="sheet-list">' +
    '<button class="sheet-i" data-act="s-profile">' + ic('user') + '<span>ملفي</span></button>' +
    '<button class="sheet-i" data-act="s-sound-row">' + ic(FX.on() ? 'sound' : 'mute') + '<span>المؤثرات: ' + (FX.on() ? 'مفعّلة' : 'مكتومة') + '</span></button>' +
    '<button class="sheet-i" data-act="s-music-row">' + ic(MU.on() ? 'sound' : 'mute') + '<span>الموسيقى: ' + (MU.on() ? 'مفعّلة' : 'مكتومة') + '</span></button>' +
    '<button class="sheet-i" data-act="s-switch">' + ic('users') + '<span>غيّر اللاعب</span></button>' +
    (hasTeacher() ? '<button class="sheet-i" data-act="s-to-teacher">' + ic('back') + '<span>رجوع لحساب المعلم</span></button>' : '') +
    '</div><div class="sheet-list"><button class="sheet-i danger" data-act="s-logout-ask">' + ic('logout') + '<span>تسجيل الخروج</span></button></div>' +
    '<button class="sheet-i sheet-cancel" data-act="close-modal">إغلاق</button></div>');
};
ACTS['s-sound-row'] = t => { const on = FX.toggle(); t.innerHTML = ic(on ? 'sound' : 'mute') + '<span>المؤثرات: ' + (on ? 'مفعّلة' : 'مكتومة') + '</span>'; };
ACTS['s-music-row'] = t => { const on = MU.toggle(); t.innerHTML = ic(on ? 'sound' : 'mute') + '<span>الموسيقى: ' + (on ? 'مفعّلة' : 'مكتومة') + '</span>'; };
ACTS['s-music-tab'] = t => { const on = MU.toggle(); const w = t.querySelector('.sw'); if (w) w.classList.toggle('on', on); };
ACTS['s-del-me'] = async () => {
  if (S.demo) return toast('هذا تجريبي');
  if (!await ask('ينقفل حسابك الحين، وينحذف نهائياً بعد 14 يوم. تقدر تتراجع قبلها. اكتب «حذف» للتأكيد.', { title: 'حذف حسابك؟', input: '', require: 'حذف', ok: 'حذف حسابي', danger: true })) return;
  try { await rpc('student_delete_me', { p_token: S.token }); } catch(e){ return toast(errMsg(e)); }
  closeModals(); delPending();
};
ACTS['s-logout-ask'] = async () => { const code = LS.get('mc_code');
  if (!await ask('تحتاجه عشان ترجع.', { title: code ? 'صوّر رمزك قبل ما تطلع' : 'تسجيل الخروج؟', html: code ? `<div class="dlg-code" dir="ltr">${esc(code)}</div><button type="button" class="dlg-cp" data-act="copy" data-v="${esc(code)}">📋 انسخ الرمز</button>` : '', cancel: 'رجوع', ok: 'اطلع', danger: true })) return; closeModals(); ACTS['s-logout'](); };
const S_AVS = ['p1','p2','p3','p4','p5','p6','p7','p8','p9','p10','p11','p12','🦁','🐯','🐼','🦊','🐨','🐸','🦉','🦅','🐬','🐢','🦄','🐉'];
ACTS['ar-pf-pic'] = () => { S.avFrom = 'ar'; ACTS['s-av'](); };
/* v480 (Khalid: the picker was one long page of pictures): big preview on top + 3 small tabs, one screen, no scrolling */
function avTabs(){ const g = S.home && S.home.student && S.home.student.gender, sx = g === 'f' ? ['g'] : g === 'm' ? ['b'] : ['b', 'g']; /* v758 (Khalid): one page «بحّارتي»: free sailors first, then the island titles; boys see boys, girls see girls */
  const isl = AR.h && AR.h.lvl ? kwCur(AR.h.lvl.n) + 1 : 1;
  return [{ k: 'p', l: 'بحّارتي', a: sx.flatMap(x => ['s' + x + '1'].concat((v => /^(s[bg][2-6]|t[bg][1-9])$/.test(v) && v[1] === x ? [v] : [])(S.home.student.avatar || ''))), w: sx.flatMap(x => x === 'b' ? AV_WB : AV_WG), t: sx.flatMap(x => [1,2,3,4,5,6,7,8,9].map(i => 't' + x + i)), isl }]; }
function avBig(){ const v = S.avPick, n = (S.home && S.home.student && S.home.student.name) || ''; return '<div class="av2-big' + (v ? '' : ' no') + '">' + (v ? (AV_IMG[v] ? avI(v) : '<em>' + esc(v) + '</em>') : '<em>' + esc(String(n).trim().charAt(0) || '🙂') + '</em>') + '</div>'; }
function avGrid(){ const t = avTabs()[0], got = Math.min(9, t.isl);
  const tile = a => '<button class="' + (a === S.avPick ? 'on' : '') + '" data-act="s-avp" data-v="' + a + '">' + avI(a) + '</button>';
  return '<div class="s-avg s-avf">' + t.a.concat(t.w).map(tile).join('') + '</div>' + /* v825 (Khalid «البحارة ليش وايد»): one sailor + one character per world; other sailors only for whoever already wears one */
    ''; } /* v828 (Khalid): island titles removed from the picker (whoever wears one keeps it) */
function avHtml(first){ const tabs = avTabs(); if (!tabs.some(x => x.k === S.avTab)) S.avTab = (tabs.find(x => x.a.indexOf(S.avPick) >= 0) || tabs[0]).k;
  const nm = String((S.home.student.name || '')).trim().split(/\s+/)[0];
  return (first ? '' : '<button type="button" class="modal-x" data-act="close-modal" aria-label="إغلاق">' + ic('x') + '</button>') + '<div class="s-avs av2' + (first ? ' av2-first' : '') + '">' + (first ? '<h3>هلا ' + esc(nm) + ' 👋</h3><p class="av2-sub">اختر شخصيتك</p>' : '<h3>شخصياتي</h3>') +
    '<div id="av2-big">' + avBig() + '</div>' +
    (tabs.length < 2 ? '' : '<div class="av2-tabs">' + tabs.map(x => '<button class="' + (x.k === S.avTab ? 'on' : '') + '" data-act="s-avt" data-k="' + x.k + '">' + x.l + '</button>').join('') + '</div>') +
    '<div id="av2-grid">' + avGrid() + '</div>' +
    '<button class="btn" data-act="s-avs"' + (first ? ' data-first="1"' : '') + '>' + (first ? 'يلا نلعب' : 'حفظ') + '</button>' +
    (first ? '<button class="av2-skip" data-act="av-skip">تخطّي</button>' : '') + '</div>'; } /* v719 (Khalid): «بدون شخصية» removed */
ACTS['s-av'] = async () => { if (!S.home) return; S.avPick = S.home.student.avatar || ''; S.avTab = '';
  if (!S.daily && !S.demo) { try { S.daily = await rpc('student_daily', { p_token: S.token }); } catch(e){} }
  if (!AR.h && !S.demo) { try { AR.h = await rpc('arena_home', { p_token: S.token }).then(arH); } catch(e){} }
  modal(avHtml(false)); };
ACTS['s-avlk'] = t => { toast('توصل جزيرة ' + KW[+t.dataset.i][0] + ' وتنفتح لك 🔒'); haptic(); };
ACTS['s-avt'] = t => { S.avTab = t.dataset.k; t.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t)); const g = document.getElementById('av2-grid'); if (g) g.innerHTML = avGrid(); haptic(); };
ACTS['s-avp'] = t => { S.avPick = t.dataset.v; t.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t)); const b = document.getElementById('av2-big'); if (b) b.innerHTML = avBig(); haptic(); };
/* first time a student opens the app: one skippable screen to pick a character, then straight to «العب» */
function avFirst(){ const h = S.home; if (!h || S.demo || h.student.avatar) return; const k = 'mc_av1_' + String(S.token || '').slice(0, 12); if (LS.get(k) || S.avAsked) return; S.avAsked = true; /* v517 (Khalid): keeps coming back until he picks a character or taps «تخطّي»; a refresh or going back no longer counts as an answer */
  popQ(1, () => { if (!S.home || S.home.student.avatar) return; S.avPick = (S.home.student.gender === 'f' ? 'sg1' : 'sb1'); S.avTab = 'p'; modal(avHtml(true)); }); }
ACTS['av-skip'] = () => { LS.set('mc_av1_' + String(S.token || '').slice(0, 12), '1'); closeModals(); };
ACTS['s-avs'] = async t => { const v = t.dataset.v != null ? t.dataset.v : S.avPick; if (S.demo) { S.home.student.avatar = v; closeModals(); return ACTS['s-tab']({ dataset: { t: 'me' } }); }
  try { await rpc('student_set_avatar', { p_token: S.token, p_av: v || '' }); S.home.student.avatar = v || null; if (AR.h) AR.h.avatar = v || null; closeModals(); if (t.dataset.first) return loadHome(); toast(v ? 'انحفظت شخصيتك' : 'انشالت الشخصية'); if (S.avFrom === 'ar') { S.avFrom = ''; if (AR.pf) { modal('<div class="ar-pf" id="ar-pf">' + arPfHtml() + '</div>'); } if (S.tab === 'ar') arDraw(); } else ACTS['s-tab']({ dataset: { t: 'me' } }); } catch (e) { toast(errMsg(e)); } };
ACTS['s-profile'] = () => { closeModals();
  const h = S.home;
  const code = LS.get('mc_code');
  sPage('me', '<div class="s-pgc"><div class="rp2-top"><button class="icon-btn s-back" data-act="s-tab" data-t="me" aria-label="رجوع">' + ic('back') + '</button><h3>🪪 ملفي</h3></div><div class="s-prof s-prof-pg"><div class="sp-rows">' +
    '<div class="r"><span>الاسم</span><b>' + esc(h.student.name) + '</b></div>' +
    '<div class="r"><span>الصف</span><b>' + esc(h.class.name) + '</b></div>' +
    (S.prefs && S.prefs.teacher && S.prefs.teacher.name ? '<div class="r"><span>المعلم</span><b>' + esc([S.prefs.teacher.title, S.prefs.teacher.name].filter(Boolean).join(' ')) + '</b></div>' : '') +
    (S.prefs && S.prefs.teacher && S.prefs.teacher.subject ? '<div class="r"><span>المادة</span><b>' + esc(String(S.prefs.teacher.subject).split('|').join('، ')) + '</b></div>' : '') +
    (S.prefs && S.prefs.teacher && S.prefs.teacher.school ? '<div class="r"><span>المدرسة</span><b>' + esc(S.prefs.teacher.school) + '</b></div>' : '') +
    (code ? '<div class="r"><span>رمز الدخول</span><button class="code-pill" data-act="copy" data-v="' + esc(code) + '">' + esc(code) + ' ' + ic('layers') + '</button></div>' : '') +
    '<div class="r"><span>نقاطي</span><b>' + (h.total_points || 0) + '</b></div>' +
    (h.rank && h.total_points ? '<div class="r"><span>ترتيبي</span><b>' + h.rank + ' من ' + h.class.size + '</b></div>' : '') + '</div>' +
    (S.prefs && S.prefs.rename ? '<button class="btn soft" data-act="s-rename">' + ic('edit') + ' تعديل اسمي</button>' : '') +
    '</div></div>');
};
ACTS['s-leaders'] = async () => {
  if (S.demo) return toast('المتصدرون يظهرون في التحدي الفعلي');
  const m = modal('<h3>المتصدرون</h3><div class="spin"></div>');
  try {
    const res = await rpc('class_leaderboard', { p_token: S.token });
    const hidden = res && res.hidden, hp = !!(res && res.hide_pts), rows = res && res.rows ? res.rows : res;
    m.querySelector('.modal').classList.add('lbx-m');
    m.querySelector('.modal').innerHTML = leadersHtml(rows, hidden, hp);
  } catch(e){ m.remove(); toast(errMsg(e)); }
};

function leadersHtml(rows, hidden, hp){
  const P = r => hp && !r.is_me ? '' : r.points;
  const th = document.body.dataset.theme || 'mid';
  const on = rows.filter(r => r.points > 0), zero = rows.filter(r => !(r.points > 0)), me = rows.find(r => r.is_me);
  const ini = n => esc(String(n || '?').trim().split(/\s+/)[0]);
  const top = on.slice(0, 3), rest = on.slice(3), max = Math.max(1, ...on.map(r => r.points));
  const pod = top.length && !hidden ? '<div class="lbx-pod">' + [1, 0, 2].map(i => { const r = top[i]; if (!r) return '<div class="lbx-pd empty"></div>';
      return '<div class="lbx-pd p' + (i + 1) + (r.is_me ? ' me' : '') + '"><div class="lbx-av">' + (r.av ? '<span class="lbx-em">' + avI(r.av) + '</span>' : ini(r.name).charAt(0)) + '<span class="lbx-md">' + (i + 1) + '</span></div><b>' + ini(r.name) + '</b><span class="lbx-pts">' + P(r) + '</span><div class="lbx-step"></div></div>'; }).join('') + '</div>' : '';
  const list = (hidden ? on : rest).map(r => '<div class="lbx-r' + (r.is_me ? ' me' : '') + '"><span class="lbx-no">' + r.rank + '</span>' + (r.av ? '<span class="lbx-ea">' + avI(r.av) + '</span>' : '') + '<span class="lbx-nm">' + esc(r.name) + (r.is_me ? ' <small>(أنت)</small>' : '') + (hp ? '' : '<i><u style="width:' + Math.round(r.points * 100 / max) + '%"></u></i>') + '</span><b>' + P(r) + '</b></div>').join('');
  const meZero = me && !(me.points > 0);
  return '<div class="lbx pvx"><div class="lbx-top"><h3>🏆 المتصدرون</h3><span>' + esc(S.home.class.name) + '</span><button class="lbx-x" data-act="close-modal" aria-label="إغلاق">' + ic('x') + '</button></div>' +
    (hidden ? '<div class="lbx-hid">المراكز تطلع لما يخلص التحدي 🤫<small>هذا مركزك أنت فقط</small></div>' : '') +
    (on.length ? pod + (list ? '<div class="lbx-list">' + list + '</div>' : '') : '<div class="lbx-empty"><span>🚀</span><b>العب وكن الأول!</b></div>') +
    (on.length && zero.length && !hidden ? '<div class="lbx-zero">' + (meZero ? '<b>أنت و' + (zero.length - 1) + ' آخرون</b>' : '<b>' + zero.length + ' طالب/ـة</b>') + ' ما لعبوا بعد</div>' : '') +
    '</div>';
}

/* ---- game effects: sound, haptics, particles ---- */
const FX = (() => {
  let ac = null;
  const reduce = () => (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const on = () => LS.get('mc_sound') !== '0';
  if (!LS.get('mc_snd877')) { LS.set('mc_snd877', '1'); LS.set('mc_sound', '1'); } /* v877: effects were off on Khalid's phone while music played; switch them back on once */
  const ctx = () => { if (ac && ac.state === 'closed') ac = null; if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); ac.onstatechange = () => { if (ac && ac.state === 'running') document.dispatchEvent(new Event('mc-audio-on')); }; } catch(e){} } if (ac && ac.state !== 'running' && !document.hidden) { try { ac.resume(); } catch(e){} } return ac; };
  document.addEventListener('touchstart', () => ctx(), { passive: true });
  document.addEventListener('click', () => ctx());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ctx(); else if (ac && ac.state === 'running') { try { ac.suspend(); } catch(e){} } }); /* v861: suspend while away so iOS resumes cleanly; music restarts on 'running' */
  addEventListener('pageshow', () => ctx());
  /* v787 sound pack: pre-decoded mp3 effects, synth tones remain as fallback until they load */
  const SFX = {}, SV = (document.querySelector('script[src*="app.js"]') || {}).src, SVER = (SV && SV.split('?v=')[1]) || '1';
  let sfxLoading = false;
  function sfxLoad(){ if (sfxLoading) return; const c = ctx(); if (!c || c.state !== 'running') return; sfxLoading = true;
    ['tap','tick','tick_final','countdown','correct1','correct2','correct3','wrong','meh','win','levelup','coin','box','duel','whoosh'].forEach(k =>
      fetch('snd/fx/' + k + '.mp3?v=' + SVER).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => c.decodeAudioData(b, ok, no))).then(buf => { SFX[k] = buf; }).catch(() => {})); }
  ['touchend', 'click'].forEach(e => document.addEventListener(e, () => setTimeout(sfxLoad, 200), { passive: true }));
  function play(k, vol, at){ const c = ctx(); if (!c || !on() || !SFX[k]) return false;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = SFX[k]; g.gain.value = (vol == null ? 1 : vol) * .12; /* v878 (Khalid «صوت المؤثرات عالي»): halved again */ /* v809 (Khalid): effects were too loud */ s.connect(g).connect(c.destination); s.start(c.currentTime + (at || 0)); return true; }
  function tone(f, d, type, vol, at, slide){
    const c = ctx(); if (!c || !on()) return;
    const t = c.currentTime + (at || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime((vol || .2) * .25, t + .01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + .05);
  }
  function noise(d, vol){
    const c = ctx(); if (!c || !on()) return;
    const b = c.createBuffer(1, c.sampleRate * d, c.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 2);
    const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = vol || .5; s.buffer = b; s.connect(f).connect(g).connect(c.destination); s.start();
  }
  const vib = p => { try {
    const H = isApp() && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics;   /* v551: iPhone has no navigator.vibrate, use the native Taptic engine in the app */
    if (H) { if (Array.isArray(p)) H.notification({ type: p[0] >= 100 ? 'ERROR' : 'WARNING' }); else H.impact({ style: p <= 25 ? 'LIGHT' : p <= 40 ? 'HEAVY' : 'MEDIUM' }); return; }
    navigator.vibrate && navigator.vibrate(p); } catch(e){} };
  const layer = () => { let l = document.getElementById('fx'); if (!l) { l = document.createElement('div'); l.id = 'fx'; document.body.appendChild(l); } return l; };
  function burst(x, y, colors, n, spread){
    if (reduce()) return;
    const L = layer();
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i'); p.className = 'fx-p' + (i % 3 === 0 ? ' star' : '');
      const ang = Math.random() * Math.PI * 2, dist = (spread || 90) * (.5 + Math.random());
      p.style.cssText = `left:${x}px;top:${y}px;background:${colors[i % colors.length]};--dx:${Math.cos(ang) * dist}px;--dy:${Math.sin(ang) * dist - 30}px;--r:${Math.random() * 720 - 360}deg;--s:${.6 + Math.random() * .9}`;
      L.appendChild(p); setTimeout(() => p.remove(), 1000);
    }
  }
  function flash(cls, ms){ if (reduce()) return; const L = layer(), f = document.createElement('div'); f.className = 'fx-flash ' + cls; L.appendChild(f); setTimeout(() => f.remove(), ms || 600); }
  function floatText(x, y, txt, cls){ const L = layer(), d = document.createElement('div'); d.className = 'fx-float ' + (cls || ''); d.textContent = txt; d.style.left = x + 'px'; d.style.top = y + 'px'; L.appendChild(d); setTimeout(() => d.remove(), 1300); }
  function confetti(ms){
    if (reduce()) return;
    const cv = document.createElement('canvas'); cv.className = 'fx-confetti'; layer().appendChild(cv);
    const W = cv.width = innerWidth * devicePixelRatio, H = cv.height = innerHeight * devicePixelRatio, g = cv.getContext('2d');
    const cols = ['#F5B72B', '#FFE48A', '#C8102E', '#FF5A66', '#3B6BF0', '#1FA971', '#9B51E0'];
    const ps = Array.from({ length: 140 }, () => ({ x: Math.random() * W, y: -Math.random() * H * .6, w: (6 + Math.random() * 8) * devicePixelRatio, h: (8 + Math.random() * 10) * devicePixelRatio, vy: (2 + Math.random() * 3) * devicePixelRatio, vx: (Math.random() - .5) * 2 * devicePixelRatio, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: cols[Math.random() * cols.length | 0] }));
    const t0 = performance.now();
    (function f(t){
      g.clearRect(0, 0, W, H);
      const fade = Math.min(1, Math.max(0, (ms - (t - t0)) / 600));
      ps.forEach(p => { p.y += p.vy; p.x += p.vx + Math.sin((t + p.r * 100) / 300) * .8; p.r += p.vr; g.save(); g.globalAlpha = fade; g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); });
      if (t - t0 < ms) requestAnimationFrame(f); else cv.remove();
    })(t0);
  }
  return {
    reduce, on, ctx, play, toggle(){ LS.set('mc_sound', on() ? '0' : '1'); return on(); },
    tick(final, soft){ if (play(final ? 'tick_final' : 'tick', soft ? .45 : .8)) return; tone(final ? 1100 : 880, .06, 'square', soft ? .035 : .06); },
    heart(){ tone(70, .14, 'sine', .55); tone(60, .16, 'sine', .45, .18); vib([30, 80, 30]); },
    correct(btn, pts, combo){
      const k = Math.pow(1.122, Math.max(0, Math.min(3, (combo || 1) - 1)));
      if (!play('correct' + Math.max(1, Math.min(3, combo || 1)))) { tone(660 * k, .12, 'triangle', .22); tone(990 * k, .2, 'triangle', .22, .1); tone(1320 * k, .25, 'sine', .15, .2); } vib(25);
      if (!btn) return; const r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      burst(x, y, ['#F5B72B', '#FFE48A', '#4FD394', '#fff'], 26, 120);
      if (pts) floatText(x, r.top, '+' + pts, 'good');
      flash('good', 500);
    },
    wrong(btn, timeout){
      if (!play('wrong')) { tone(392, .18, 'sine', .14); tone(330, .3, 'sine', .12, .14); } vib(40);
      if (timeout) { const t = document.querySelector('.timer'); if (t) { const r = t.getBoundingClientRect(); floatText(r.left + r.width / 2, r.top + r.height / 2, 'انتهى الوقت!', 'bad'); } }
    },
    explode(){
      if (reduce()) { tone(200, .3, 'sine', .08); return Promise.resolve(); }
      return new Promise(res => {
        const L = layer(), w = document.createElement('div'); w.className = 'fx-bomb';
        w.innerHTML = '<div class="fx-clock"><img src="icon-512.png?i=11" alt=""></div>'; L.appendChild(w);
        tone(200, 1.1, 'sawtooth', .07, 0, 900);
        let k = 0; const iv = setInterval(() => { tone(900 + k * 120, .05, 'square', .08); k++; }, 150);
        setTimeout(() => {
          clearInterval(iv); noise(1.2, .9); tone(60, .8, 'sine', .7, 0, 30); vib([120, 50, 200]);
          w.classList.add('boom'); flash('boom', 900);
          burst(innerWidth / 2, innerHeight / 2, ['#F5B72B', '#FF5A66', '#C8102E', '#FFE48A', '#555'], 70, Math.min(innerWidth, 420) * .7);
          document.body.classList.add('quake'); setTimeout(() => document.body.classList.remove('quake'), 600);
          setTimeout(() => { w.remove(); res(); }, 750);
        }, 1300);
      });
    },
    win(perfect){
      if (play('win')) { if (perfect) play('levelup', .8, .9); } else { [523, 659, 784, 1047].forEach((f, i) => tone(f, .28, 'triangle', .2, i * .12));
      tone(1319, .6, 'sine', .14, .5); if (perfect) [1047, 1319, 1568].forEach((f, i) => tone(f, .35, 'triangle', .14, .9 + i * .1)); }
      vib([30, 40, 30, 40, 80]);
      const st = document.body.dataset.stage, k = st === 'p' ? 1 : st === 's' ? .4 : .7;
      confetti(Math.round((perfect ? 4200 : 3000) * k));
    },
    meh(){ if (play('meh')) return; tone(523, .2, 'triangle', .15); tone(659, .3, 'triangle', .15, .15); }
  };
})();

/* background music (student only): calm on student screens, livelier track during a round; fades between, respects the sound switch, stops when the app is hidden */
const MU = (() => {
  const V = (document.querySelector('script[src*="app.js"]') || {}).src; const ver = (V && V.split('?v=')[1]) || '1';
  const T = { calm: { url: 'snd/m-calm.mp3?v=' + ver, vol: .12 }, round: { url: 'snd/m-round.mp3?v=' + ver, vol: .13 } };
  const on = () => LS.get('mc_music') !== '0';
  let cur = null, want = null, started = false, loading = {};
  function load(k){ if (T[k].buf) return Promise.resolve(T[k].buf); if (loading[k]) return loading[k]; const ac = FX.ctx(); if (!ac) return Promise.resolve(null);
    return loading[k] = fetch(T[k].url).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then(buf => (T[k].buf = buf)).catch(() => null); }
  function stop(k, fade){ const t = T[k]; if (!t || !t.src) return; const ac = FX.ctx(), s = t.src, g = t.gain; t.src = null; try { g.gain.cancelScheduledValues(ac.currentTime); g.gain.setValueAtTime(g.gain.value, ac.currentTime); g.gain.linearRampToValueAtTime(0, ac.currentTime + fade); s.stop(ac.currentTime + fade + .05); } catch(e){ try { s.stop(); } catch(_){} } }
  function play(k){ const t = T[k]; if (t.src) return; load(k).then(buf => { const ac = FX.ctx(); if (!buf || !ac || want !== k || t.src || ac.state !== 'running') return;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(ac.destination); s.start(0);
    g.gain.linearRampToValueAtTime(t.vol, ac.currentTime + 1.4); t.src = s; t.gain = g; }); }
  function pick(){
    if (document.hidden || !on()) return null;
    if (document.body.classList.contains('wide') || location.hash.indexOf('#/p/') === 0 || location.hash.indexOf('#/t') === 0) return null;
    const root = document.getElementById('app'); if (!root) return null;
    if (root.querySelector('.sl-red')) return null;
    if (root.querySelector('.play.pv.pvx')) return 'mar'; /* v872 (Khalid picked «ماريمبا»): soft synth marimba + slow heartbeat during a round */
    if (root.querySelector('.sh.pvx')) return 'calm';
    return null;
  }
  /* v872 round music: generated marimba ostinato (A C E C B... ) over a low pad and a slow double heartbeat, scheduled 1.2s ahead */
  let syn = null;
  const SYN = { cur: { n: [220, 329.6, 261.6, 329.6, 246.9], bpm: 56, t: 'sine', d: .35, c: 1600, g: .045, b: [55, 110] },
    isl: { n: [293.7, 349.2, 329.6, 293.7, 261.6, 293.7], bpm: 54, t: 'sine', d: .4, c: 1500, g: .045, b: [73.4, 146.8], wave: 1 },
    cont: { n: [220, 261.6, 293.7, 329.6, 392, 329.6, 293.7, 261.6], bpm: 58, t: 'sine', d: .3, c: 1700, g: .045, b: [55, 82.4] },
    sol: { n: [440, 659.3, 587.3, 523.3], bpm: 44, bell: 1, g: .032, b: [41.2, 61.7] },
    hist: { n: [293.7, 311.1, 370, 392, 440, 392, 370, 311.1], bpm: 50, t: 'triangle', d: 1, c: 1200, g: .04, b: [73.4, 110] },
    art: { n: [261.6, 329.6, 392, 523.3, 392, 329.6], bpm: 54, t: 'triangle', d: .9, c: 2500, g: .036, b: [65.4, 130.8] } };
  function synStart(){ const ac = FX.ctx(); if (syn || !ac || ac.state !== 'running') return; const t = ac.currentTime, out = ac.createGain(); out.gain.setValueAtTime(.0001, t); out.gain.exponentialRampToValueAtTime(.6, t + 1.2); out.connect(ac.destination);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320; const pg = ac.createGain(); pg.gain.value = .05; lp.connect(pg); pg.connect(out);
    const osc = []; /* v877 (Khalid «فيها زنة»): the low 55-110 Hz drone pad was the hum, removed */
    const rv = ac.createConvolver(), rl = ac.sampleRate * 1.8, ir = ac.createBuffer(2, rl, ac.sampleRate); for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < rl; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / rl, 3); } rv.buffer = ir; const wet = ac.createGain(); wet.gain.value = .22; rv.connect(wet); wet.connect(out); /* soft room reverb */
    const P = SYN[(typeof AR !== 'undefined' && AR.w && document.querySelector('.ar-round') ? AR.w : 'cur')] || SYN.cur; /* v874 (Khalid «موافق على الموسيقى لكل جزيرة»): each world has its own marimba version */
    osc.forEach((o, i) => { o.frequency.value = P.b[i]; });
    const N = P.n, S = 60 / P.bpm / 2, HB = 60 / 28;
    const note = (w, f) => { (P.bell ? [[1, 1], [2.76, .5]] : [[1, 1], [4, .1], [9.9, .03]]).forEach(([m, k]) => { const o = ac.createOscillator(), g = ac.createGain(), F = ac.createBiquadFilter(), d = P.bell ? 2.2 : m > 1 ? P.d * .3 : P.d; o.type = 'sine'; /* v877 real marimba partials (1, 4, 9.9) in pure sine, no buzzy triangle */ o.frequency.value = f * m; F.type = 'lowpass'; F.frequency.value = P.bell ? 4000 : m > 1 ? 6000 : P.c; g.gain.setValueAtTime(.0001, w); g.gain.exponentialRampToValueAtTime(P.g * k, w + .02); g.gain.exponentialRampToValueAtTime(.0001, w + d); o.connect(F); F.connect(g); g.connect(out); g.connect(rv); o.start(w); o.stop(w + d + .05); }); };
    if (P.wave) { const nb = ac.createBuffer(1, ac.sampleRate * 3.6, ac.sampleRate), x = nb.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; P.wb = nb; }
    const kick = (w, f, v, d) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * 2.2, w); o.frequency.exponentialRampToValueAtTime(f, w + .06); g.gain.setValueAtTime(.0001, w); g.gain.exponentialRampToValueAtTime(v, w + .008); g.gain.exponentialRampToValueAtTime(.0001, w + d); o.connect(g); g.connect(out); o.start(w); o.stop(w + d + .05); };
    syn = { out, osc, nn: t + .3, k: 0, nh: t + .3, nw: t + .5 };
    const pump = () => { if (!syn) return; const now = ac.currentTime; while (syn.nn < now + 1.2) { note(syn.nn, N[syn.k++ % N.length]); syn.nn += S; } while (syn.nh < now + 1.2) { kick(syn.nh, 52, .16, .26); kick(syn.nh + .26, 48, .1, .24); syn.nh += HB; } if (P.wb) while (syn.nw < now + 1.2) { const sr = ac.createBufferSource(), F = ac.createBiquadFilter(), g = ac.createGain(), w = syn.nw; sr.buffer = P.wb; F.type = 'lowpass'; F.frequency.value = 500; g.gain.setValueAtTime(.0001, w); g.gain.exponentialRampToValueAtTime(.035, w + 1.8); g.gain.exponentialRampToValueAtTime(.0001, w + 3.6); sr.connect(F); F.connect(g); g.connect(out); sr.start(w); syn.nw += 4; } };
    pump(); syn.iv = setInterval(pump, 300); }
  function synStop(f){ if (!syn) return; const s = syn, ac = FX.ctx(); syn = null; clearInterval(s.iv); try { const t = ac.currentTime; s.out.gain.cancelScheduledValues(t); s.out.gain.setValueAtTime(s.out.gain.value, t); s.out.gain.linearRampToValueAtTime(0, t + f); s.osc.forEach(o => o.stop(t + f + .05)); setTimeout(() => { try { s.out.disconnect(); } catch (e) {} }, (f + .3) * 1000); } catch (e) { try { s.out.disconnect(); } catch (_) {} } }
  function ev(){ const k = pick(); want = k; const ac = FX.ctx();
    for (const n in T) if (n !== k) stop(n, n === 'round' && k === 'calm' ? 1.2 : .8);
    if (k !== 'mar') synStop(.6); else if (ac && ac.state === 'running') synStart();
    if (k && k !== 'mar' && ac && ac.state === 'running') play(k); }
  let tm = 0; const sched = () => { clearTimeout(tm); tm = setTimeout(ev, 150); };
  const root = document.getElementById('app'); if (root) new MutationObserver(sched).observe(root, { childList: true });
  addEventListener('hashchange', sched); document.addEventListener('visibilitychange', () => { if (document.hidden) { for (const n in T) stop(n, .2); synStop(.1); } else setTimeout(ev, 400); }); document.addEventListener('mc-audio-on', sched);
  ['touchend', 'click'].forEach(e => document.addEventListener(e, () => setTimeout(ev, 120), { passive: true }));
  setInterval(ev, 4000);
  return { eval: ev, on, toggle(){ LS.set('mc_music', on() ? '0' : '1'); ev(); return on(); } };
})();
ACTS['s-sound'] = t => { const on = FX.toggle(); t.innerHTML = ic(on ? 'sound' : 'mute'); toast(on ? 'الصوت مفعّل' : 'الصوت مكتوم'); };

/* ---- theme preview (no server calls) ---- */
const DEMO_Q = [
  { body: 'ما عاصمة دولة الكويت؟', options: ['الكويت', 'دبي', 'القاهرة', 'الرياض'], c: 0 },
  { body: 'كم يساوي 7 × 8 ؟', options: ['54', '56', '63', '48'], c: 1 },
  { body: 'أي الكواكب أقرب إلى الشمس؟', options: ['الزهرة', 'المريخ', 'عطارد', 'الأرض'], c: 2 },
  { body: 'ما جمع كلمة «كتاب»؟', options: ['كتابات', 'كاتب', 'مكتبة', 'كُتُب'], c: 3 }
];
function pvClose(show){
  let x = document.getElementById('pv-x');
  if (!show) { if (x) x.remove(); document.documentElement.classList.remove('pvmode'); return; }
  document.documentElement.classList.add('pvmode');
  if (x) return;
  x = document.createElement('button'); x.id = 'pv-x'; x.type = 'button'; x.setAttribute('aria-label', 'إغلاق المعاينة'); x.innerHTML = '<span>معاينة · لا تُحتسب نقاط</span><b>✕</b>';
  x.addEventListener('click', () => { stopTimer(); const b = LS.get('mc_pvback') || '#/t/home'; LS.del('mc_pvback'); location.hash = b.indexOf('#/p/') === 0 ? '#/t/home' : b; q4TryBack(); });
  document.body.appendChild(x);
}
function demoStart(th){
  stopTimer(); closeModals();
  document.body.classList.remove('wide');
  setTheme(['kids', 'mid', 'uni'].includes(th) ? th : 'mid'); applyMode();
  S.demo = { pts: 0, ok: 0 };
  try { const dq = JSON.parse(LS.get('mc_demoq') || 'null'); S.demoQ = Array.isArray(dq) && (dq.length >= 4 || dq.length === 1) ? dq : null; } catch(e){ S.demoQ = null; }
  S.home = { class: { name: 'صف تجريبي', size: 24, style: th }, student: { name: 'طالب تجريبي' }, competition: { days_left_points: 4 }, phase: 'points', total_points: 120, rank: 3, gap: 40, streak: 2, wrong_count: 0, badges: [{ k: 'fast', n: 4 }, { k: 'first', n: 1 }, { k: 'practice', n: 9 }, { k: 'streak', n: 2 }, { k: 'perfect', n: 0 }, { k: 'correct', n: 18 }] };
  /* one question only (admin «جرّب السؤال»): straight into the question, no home screen */
  if (S.demoQ && S.demoQ.length === 1) { S.log = []; S.gen = (S.gen || 0) + 1; return demoQ(1); }
  renderHome();
}
function demoQ(pos){
  if (pos === 1) { S.demo.pts = 0; S.demo.ok = 0; }
  const q = (S.demoQ || DEMO_Q)[pos - 1], ord = q.payload && q.payload.kind === 'order';
  S.demoPerm = ord ? q.options.map((_, k) => k).sort(() => Math.random() - .5) : null;
  showQuestion({ attempt_id: 0, kind: 'practice', position: pos, total: (S.demoQ || DEMO_Q).length, seconds_left: 15, question: { body: q.body, options: ord ? S.demoPerm.map(k => q.options[k]) : q.options, payload: q.payload || null } });
}
function demoSubmit(idx, seq){
  const st = S.cur, q = (S.demoQ || DEMO_Q)[st.position - 1], ok = seq ? seq.every((x, k) => S.demoPerm[x] === k) : idx === q.c, d = S.demo;
  const left = Number((document.getElementById('tnum') || {}).textContent) || 0, pts = ok ? 50 + left * 10 : 0;
  if (ok) { S.demo.ok++; S.demo.pts += pts; }
  (S.log = S.log || []).push({ q: q.body, o: q.options, c: q.c, x: idx, ok });
  const btns = $app.querySelectorAll('.opt');
  if (seq) ordMark(btns, seq, q.options.map((_, k) => S.demoPerm.indexOf(k)), ok); else
  btns.forEach((b, i) => { b.disabled = true; b.classList.add(i === q.c ? 'good' : i === idx ? 'bad' : 'dim'); if (i === q.c) optMark(b, '✓', 'الإجابة الصحيحة'); else if (i === idx) optMark(b, '✗', 'إجابتك، غير صحيحة'); });
  if (q.payload && q.payload.kind === 'game') { if (ok) FX.correct(document.getElementById('mg'), pts); else FX.wrong(null, idx == null); }
  else if (seq) { if (ok) FX.correct(btns[seq[seq.length - 1]], pts); else FX.wrong(null, false); }
  else if (ok) FX.correct(btns[q.c], pts); else FX.wrong(idx != null ? btns[idx] : null, idx == null);
  const pop = document.getElementById('pop');
  if (pop) { pop.className = 'pts-pop ' + (ok ? 'good' : 'bad'); pop.textContent = ok ? '+' + pts + ' نقطة' : (idx == null ? 'انتهى الوقت' : 'إجابة غير صحيحة'); }
  setTimeout(() => { if (S.demo !== d || S.cur !== st || !$app.querySelector('.play')) return; const n = (S.demoQ || DEMO_Q).length; if (n === 1) { const x = document.getElementById('pv-x'); if (x) x.click(); return; } if (st.position >= n) showResult({ kind: 'practice', correct_count: S.demo.ok, total_points: S.demo.pts }); else demoQ(st.position + 1); }, 1500);
}

/* ---- play ---- */
function stopTimer(){ document.body.classList.remove('danger'); if (S.timer) { cancelAnimationFrame(S.timer.raf); S.timer = null; } }
ACTS['s-start'] = async (t) => {
  if (S.starting) return;
  S.log = [];
  if (S.demo) return demoQ(1);
  const lbl = t.innerHTML, gen = S.gen = (S.gen || 0) + 1;
  S.starting = true; t.setAttribute('aria-busy', 'true'); t.textContent = 'جارٍ التحضير…';
  const resumed = S.resuming; S.resuming = false;
  try {
    if (resumed) { await countIn(gen, 'نكمل جولتك…'); if (S.gen !== gen) return; }
    const st = await rpc('start_attempt', { p_token: S.token, p_kind: t.dataset.kind });
    if (S.gen !== gen) return;
    if (st.finished) { LS.del('mc_prac'); toast('أنهيت هذه الجولة'); return loadHome(); }
    if (t.dataset.kind !== 'official' && t.dataset.kind !== 'knockout') LS.set('mc_prac', String(Date.now()));
    if (!resumed && st.position === 1 && st.seconds_left >= 14) await countIn(gen);
    if (S.gen !== gen) return;
    showQuestion(st);
  } catch(e){
    if (S.gen !== gen) return;
    if (document.contains(t)) { t.removeAttribute('aria-busy'); t.innerHTML = lbl; }
    toast(errMsg(e));
    if (String(e.message || '').includes('invalid_session')) ACTS['s-logout']();
    else if (String(e.message || '').includes('del_pending')) delPending();
    else if (/already_played|official_not_open/.test(String(e.message || ''))) loadHome();
  } finally { S.starting = false; }
};
/* 3-2-1 before the round */
function countIn(gen, txt){
  const th = document.body.dataset.theme || 'mid';
  $app.innerHTML = '<div class="sh pvx cin"><div class="cin-n" id="cin" data-n="3" role="status">3</div><p class="cin-t">' + (txt || 'استعد!') + '</p></div>';
  return new Promise(res => { let n = 3; FX.tick && FX.tick();
    const step = () => { if (S.gen !== gen) return res(); n--; const el = document.getElementById('cin'); if (n <= 0 || !el) return res();
      el.textContent = n; el.dataset.n = n; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; FX.tick && FX.tick(); setTimeout(step, 800); };
    setTimeout(step, 800); });
}
/* themed backdrops for the question screen (kids / mid / uni) */
const PV_BG = {
  kids: '<i class="cl c1"></i><i class="cl c2"></i><i class="cl c3"></i>' +
    '<svg class="pv-land" viewBox="0 0 400 120" preserveAspectRatio="xMidYMax slice"><path d="M0 70 Q60 30 130 62 T260 58 T400 50 V120 H0Z" fill="#7CCB5A"/><path d="M0 92 Q90 60 190 86 T400 80 V120 H0Z" fill="#4FAE3E"/>' +
    '<g fill="#3E9A32"><circle cx="40" cy="78" r="16"/><circle cx="62" cy="84" r="12"/><circle cx="340" cy="74" r="17"/><circle cx="362" cy="82" r="12"/></g>' +
    '<g transform="translate(160 66)"><rect x="0" y="16" width="80" height="34" rx="2" fill="#FFD27A"/><path d="M-6 18 L40 -2 L86 18Z" fill="#E8544E"/><rect x="34" y="28" width="12" height="22" fill="#8A5A2B"/><rect x="10" y="24" width="12" height="10" fill="#7FC4F5"/><rect x="58" y="24" width="12" height="10" fill="#7FC4F5"/><path d="M40 -2 V-14 L52 -10 L40 -6" fill="#E8544E" stroke="#8A5A2B" stroke-width="1.5"/></g></svg>',
  mid: '<svg class="pv-ic pv-book" viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M32 10C24 4 12 4 4 7v34c8-3 20-3 28 3 8-6 20-6 28-3V7c-8-3-20-3-28 3zM32 10v34M10 16c5-1 11-1 16 1M10 24c5-1 11-1 16 1M38 17c5-2 11-2 16-1M38 25c5-2 11-2 16-1"/></svg>' +
    '<svg class="pv-ic pv-cup" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M14 6h20v12a10 10 0 0 1-20 0zM14 10H6c0 8 4 12 9 13M34 10h8c0 8-4 12-9 13M24 28v8M16 42h16l-2-6H18z"/></svg>' +
    '<svg class="pv-waves" viewBox="0 0 400 110" preserveAspectRatio="none"><path d="M0 40 C90 0 170 70 260 36 S380 20 400 30 V110 H0Z" fill="#F5B72B"/><path d="M0 62 C100 30 190 96 290 62 S380 50 400 58 V110 H0Z" fill="#0E6E70"/><path d="M0 86 C110 66 210 110 400 80 V110 H0Z" fill="#0A4F51"/></svg>',
  uni: '<svg class="pv-bld" viewBox="0 0 160 120" fill="none"><rect x="20" y="30" width="110" height="80" fill="#E9EEF0"/><rect x="20" y="22" width="110" height="10" fill="#D7DEE1"/><rect x="88" y="10" width="52" height="100" fill="#DCE3E6"/>' +
    '<g fill="#C9D3D7"><rect x="30" y="44" width="14" height="22"/><rect x="50" y="44" width="14" height="22"/><rect x="70" y="44" width="14" height="22"/><rect x="30" y="74" width="14" height="22"/><rect x="50" y="74" width="14" height="22"/><rect x="70" y="74" width="14" height="22"/>' +
    '<rect x="96" y="20" width="36" height="8"/><rect x="96" y="34" width="36" height="8"/><rect x="96" y="48" width="36" height="8"/><rect x="96" y="62" width="36" height="8"/><rect x="96" y="76" width="36" height="8"/></g>' +
    '<circle cx="12" cy="92" r="12" fill="#D5E2D8"/><circle cx="150" cy="96" r="10" fill="#D5E2D8"/><rect x="0" y="108" width="160" height="4" fill="#DCE3E6"/></svg>' +
    '<svg class="pv-waves" viewBox="0 0 400 90" preserveAspectRatio="none"><path d="M0 30 C70 10 120 60 200 90 H0Z" fill="#0E6E70"/><path d="M0 60 C60 50 110 70 150 90 H0Z" fill="#F5B72B" opacity=".9"/></svg>'
};
const PV_GLASS = '<svg class="pv-glass" viewBox="0 0 140 170" aria-hidden="true"><defs><linearGradient id="pvg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#FFE48A"/><stop offset=".55" stop-color="#F5B72B"/><stop offset="1" stop-color="#C98A0B"/></linearGradient></defs>' +
  '<g stroke="#F5B72B" stroke-width="6" stroke-linecap="round"><path d="M8 60 L-6 52"/><path d="M6 85 H-10"/><path d="M8 110 L-6 118"/><path d="M132 60 L146 52"/><path d="M134 85 H150"/><path d="M132 110 L146 118"/></g>' +
  '<path d="M28 22 H112 C112 58 88 70 80 85 C88 100 112 112 112 148 H28 C28 112 52 100 60 85 C52 70 28 58 28 22Z" fill="#FFE9C4" stroke="#E09A12" stroke-width="4"/>' +
  '<path d="M44 140 C50 120 64 112 70 106 C76 112 90 120 96 140Z" fill="#F5B72B" opacity=".75"/>' +
  '<rect x="14" y="6" width="112" height="18" rx="8" fill="url(#pvg)"/><rect x="14" y="146" width="112" height="18" rx="8" fill="url(#pvg)"/></svg>' +
  '<svg class="pv-star s1" viewBox="0 0 24 24"><path d="M12 2l3 6.6 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21.2l1.5-7L2 9.4l7-.8z"/></svg>' +
  '<svg class="pv-star s2" viewBox="0 0 24 24"><path d="M12 2l3 6.6 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21.2l1.5-7L2 9.4l7-.8z"/></svg>';
function showQuestion(st){
  stopTimer();
  S.gen = (S.gen || 0) + 1; clearTimeout(S.nextT);
  S.cur = st; S.locked = false; S.ord = [];
  const q = st.question, th = document.body.dataset.theme || 'mid', isOrd = !!(q.payload && q.payload.kind === 'order'), isGame = !!(q.payload && q.payload.kind === 'game');
  let dots = '';
  const L0 = S.log || [], lg = st.position > 1 ? L0.slice(-(st.position - 1)) : [], lo = st.position - 1 - lg.length;
  for (let i = 1; i <= st.total; i++) { const e = i < st.position && i - 1 - lo >= 0 ? lg[i - 1 - lo] : null; dots += '<span class="dot' + (i < st.position ? ' done' + (e ? (e.ok ? ' ok' : ' no') : '') : i === st.position ? ' cur' : '') + '"></span>'; }
  const long = q.options.some(o => String(o).length > 22);
  $app.innerHTML =
    '<div class="play pv pvx ar-round cr">' +
    '<div class="play-top"><button class="icon-btn pv-btn" data-act="s-quit" aria-label="الخروج للرئيسية">' + ic('home') + '</button>' +
    '<div class="pv-head"><b class="pv-pill">السؤال ' + st.position + ' من ' + st.total + '</b><div class="dots">' + dots + '</div>' +
    (st.kind === 'practice' ? '<span class="pv-kind">تدريب</span>' : '') + (S.home && S.home.student && S.home.student.avatar && !S.demo ? '<span class="pv-av ' + lvlFrame() + '" id="pvav">' + avI(S.home.student.avatar) + '</span>' : '') + '<span class="pv-pts" id="pvpts">' + lg.reduce((a, x) => a + (x.p || 0), 0) + '</span></div>' +
    '<button class="icon-btn pv-btn pv-snd" data-act="s-sound" aria-label="الصوت">' + ic(FX.on() ? 'sound' : 'mute') + '</button></div>' +
    '<div class="ar-clk cr-clk' + (st.position === st.total ? ' last' : '') + '" id="timer"><i id="tfill" hidden></i><i class="ar-rays"></i><img class="bl" src="img/ic/22.png" alt="" draggable="false"><div class="ar-swc"><b id="tnum">' + Math.ceil(st.seconds_left) + '</b><small>ثانية</small></div><img class="bl r" src="img/ic/22.png" alt="" draggable="false"><i id="tfg" hidden></i></div>' +
    '<div class="pv-panel"><div class="qbox' + (q.image ? ' has-img' : '') + '">' + (q.image ? '<img class="q-img" src="' + esc(q.image) + '" alt="' + esc(q.image_alt || 'صورة مرفقة بالسؤال') + '">' : '') + '<span>' + esc(q.body) + '</span><div class="pts-pop" id="pop"></div></div>' +
    (isOrd ? '<div class="ord-hint">اضغطها بالترتيب 1 ← ' + ['', '', '', '3', '4'][q.options.length] + '</div>' : '') +
    (isGame ? '<div class="mg" id="mg"></div></div></div>' : '<div class="opts kc' + (long ? ' long' : '') + (q.options.length === 2 ? ' tf' : '') + (isOrd ? ' ord' : '') + '">' + q.options.map((o, i) => '<button class="opt oc' + i + '" data-act="' + (isOrd ? 's-ord' : 's-answer') + '" data-idx="' + i + '">' + (isOrd || q.options.length === 2 ? '<span class="letter shp" aria-hidden="true">' + (isOrd ? '' : ['✓', '✗'][i]) + '</span>' : '') + '<span class="txt">' + esc(o) + '</span></button>').join('') + '</div></div></div>');
  runTimer(st.seconds_left, st.secs); requestAnimationFrame(() => fitOpts());
  if (isGame) mgStart(st);
}
/* ---- memory mini-games: question payload {kind:'game', g:'squares'|'seq'|'pairs'|'where'|'cups'|'diff'|'path'|'digits', lv} ----
   options are ['نجحت','ما نجحت'] with correct_index 0: the client plays the game and submits 0 (won) or 1 (lost). The round timer runs the whole time. */
const MG = { tap: null };
const mgSleep = ms => new Promise(r => setTimeout(r, ms));
const mgPick = (n, k) => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, k); };
const mgGrid = (n, cells) => '<div class="mg-grid" style="--n:' + n + '">' + Array.from({ length: cells || n * n }, (_, i) => '<button type="button" class="mg-c" data-act="mg-c" data-c="' + i + '" aria-label="مربع ' + (i + 1) + '"></button>').join('') + '</div>';
/* v818 (Khalid's ChatGPT sea-gear icons 2026-11-30): the shape games (pairs / where / diff) show 12 pearl-diving items img/mg/g1..12.webp on glass tiles (.mg-grid.ic) */
const MG_G = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], mgI = k => '<img class="mg-ic" src="img/mg/g' + k + '.webp?v=1" alt="" draggable="false">';
const mgGear = k => mgPick(MG_G.length, k).map(i => MG_G[i]);
function mgSay(t){ const e = $app.querySelector('.qbox > span'); if (e) e.textContent = t; }
function mgEnd(ok){ if (S.locked) return; if (MG.end) { const f = MG.end; MG.end = null; MG.tap = null; return f(ok); } S.locked = true; MG.tap = null; stopTimer(); submit(ok ? 0 : 1); }
ACTS['mg-c'] = t => { if (S.locked || !MG.tap) return; haptic(); MG.tap(Number(t.dataset.c), t); };
/* grid games (squares, sequence): slide the finger over the cells without lifting it. A cell counts only when the finger
   passes near its centre, so sliding between cells through the corners touches nothing. Tapping still works. */
function mgDrag(e, mv){
  if (S.locked || !MG.tap || !document.querySelector('#mg .mg-grid.drag')) { MG.dOn = false; return; }
  const t = e.touches[0]; if (!t) return;
  const el = document.elementFromPoint(t.clientX, t.clientY), c = el && el.closest ? el.closest('.mg-grid.drag .mg-c') : null;
  if (!mv) { MG.dOn = !!(e.target.closest && e.target.closest('.mg-grid.drag')); MG.dl = -1; }
  if (!MG.dOn) return;
  e.preventDefault(); if (!c) return;
  const r = c.getBoundingClientRect(), i = Number(c.dataset.c);
  if (mv && Math.hypot(t.clientX - r.left - r.width / 2, t.clientY - r.top - r.height / 2) > r.width * .38) return;
  if (i === MG.dl) return; MG.dl = i; haptic(); MG.tap(i, c);
}
document.addEventListener('touchstart', e => mgDrag(e, false), { passive: false });
document.addEventListener('touchmove', e => { if (MG.dOn) mgDrag(e, true); }, { passive: false });
['touchend', 'touchcancel'].forEach(k => document.addEventListener(k, () => { MG.dOn = false; }));
async function mgStart(st){
  const p = st.question.payload, gen = S.gen, box = document.getElementById('mg'); MG.tap = null; if (!st.arena) MG.end = null;
  if (!box) return;
  const lv = Math.max(1, Number(p.lv) || 1), at = (arr) => arr[Math.min(arr.length, lv) - 1];
  const live = () => S.gen === gen && !S.locked && document.getElementById('mg') === box;
  const cell = i => box.querySelector('[data-c="' + i + '"]');
  if (p.g === 'squares') {
    const [n, k] = at([[3, 3], [3, 4], [4, 4], [4, 5], [4, 6], [5, 7]]), lit = mgPick(n * n, k), got = [];
    box.innerHTML = mgGrid(n); mgSay('احفظ مكان المحار المفتوح');
    await mgSleep(300); if (!live()) return; lit.forEach(i => cell(i).classList.add('lit'));
    await mgSleep(1100 + k * 200); if (!live()) return; lit.forEach(i => cell(i).classList.remove('lit'));
    mgSay('اضغط أو اسحب على المحار اللي كان مفتوح'); box.firstChild.classList.add('drag');
    MG.tap = i => { if (got.includes(i)) return;
      if (!lit.includes(i)) { cell(i).classList.add('no'); lit.forEach(j => cell(j).classList.add('ok')); return mgEnd(false); }
      got.push(i); cell(i).classList.add('ok'); if (got.length === k) mgEnd(true); };
  } else if (p.g === 'seq') {
    const k = at([3, 4, 5, 6]), s = []; let pos = 0;
    for (let i = 0; i < k; i++) { let c; do { c = Math.floor(Math.random() * 9); } while (c === s[i - 1]); s.push(c); }
    box.innerHTML = mgGrid(3); mgSay('تابع الترتيب');
    await mgSleep(400);
    for (const c of s) { if (!live()) return; cell(c).classList.add('lit'); FX.tick(); await mgSleep(430); if (!live()) return; cell(c).classList.remove('lit'); await mgSleep(140); }
    if (!live()) return; mgSay('عيد نفس الترتيب'); box.firstChild.classList.add('drag');
    MG.tap = i => { const b = cell(i);
      if (i !== s[pos]) { b.classList.add('no'); cell(s[pos]).classList.add('ok'); return mgEnd(false); }
      pos++; b.classList.add('ok'); if (pos === k) return mgEnd(true); setTimeout(() => b.classList.remove('ok'), 200); };
  } else if (p.g === 'pairs') {
    const np = at([3, 4]), E = mgGear(np), deck = E.concat(E);
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    let open = [], found = 0, lock = false;
    box.innerHTML = mgGrid(np === 3 ? 3 : 4, deck.length); box.firstChild.classList.add('cards', 'ic'); mgSay('دوّر الأزواج المتشابهة');
    MG.tap = async i => { const b = cell(i); if (lock || b.firstChild) return;
      b.innerHTML = mgI(deck[i]); b.classList.add('flip'); open.push(i); if (open.length < 2) return;
      const a = open[0], c = open[1]; open = [];
      if (deck[a] === deck[c]) { cell(a).classList.add('ok'); cell(c).classList.add('ok'); found++; if (found === np) mgEnd(true); return; }
      lock = true; await mgSleep(550); if (!live()) return; [a, c].forEach(x => { cell(x).innerHTML = ''; cell(x).classList.remove('flip'); }); lock = false; };
  } else if (p.g === 'where') {
    const [n, k] = at([[3, 3], [3, 4], [3, 5], [4, 6]]), E = mgGear(k), pos = mgPick(n * n, k), t = Math.floor(Math.random() * k);
    box.innerHTML = mgGrid(n); box.firstChild.classList.add('ic'); mgSay('احفظ مكان كل شكل');
    await mgSleep(300); if (!live()) return; pos.forEach((c, i) => { cell(c).innerHTML = mgI(E[i]); });
    await mgSleep(1300 + k * 350); if (!live()) return; pos.forEach(c => { cell(c).innerHTML = ''; });
    mgSay('وين كان هذا؟'); { const e = $app.querySelector('.qbox > span'); if (e) e.insertAdjacentHTML('beforeend', ' <span class="mg-ask">' + mgI(E[t]) + '</span>'); }
    MG.tap = i => { pos.forEach((c, j) => { cell(c).innerHTML = mgI(E[j]); });
      if (i === pos[t]) { cell(i).classList.add('ok'); mgEnd(true); } else { cell(i).classList.add('no'); cell(pos[t]).classList.add('ok'); mgEnd(false); } };
  } else if (p.g === 'diff') {
    /* what changed? shapes show, hide for a moment, come back with one of them replaced */
    const k = at([3, 4, 5, 6]), pos = mgPick(9, k), em = mgGear(k + 1), t = Math.floor(Math.random() * k);
    box.innerHTML = mgGrid(3); box.firstChild.classList.add('ic'); mgSay('احفظ الأشكال');
    await mgSleep(300); if (!live()) return; pos.forEach((c, i) => { cell(c).innerHTML = mgI(em[i]); });
    await mgSleep(1300 + k * 350); if (!live()) return; pos.forEach(c => { cell(c).innerHTML = ''; });
    await mgSleep(450); if (!live()) return; pos.forEach((c, i) => { cell(c).innerHTML = mgI(i === t ? em[k] : em[i]); });
    mgSay('أي شكل تغيّر؟');
    MG.tap = i => { if (!pos.includes(i)) return;
      if (i === pos[t]) { cell(i).classList.add('ok'); mgEnd(true); } else { cell(i).classList.add('no'); cell(pos[t]).classList.add('ok'); mgEnd(false); } };
  } else if (p.g === 'path') {
    /* a connected path lights up step by step on a 4x4 grid; walk it again in the same order */
    const n = 4, k = at([4, 5, 6, 7]); let pt = [], pos = 0;
    for (let tries = 0; tries < 200 && pt.length !== k; tries++) { pt = [Math.floor(Math.random() * 16)];
      while (pt.length < k) { const c = pt[pt.length - 1], x = c % n, y = (c - x) / n;
        const nb = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n).map(([a, b]) => b * n + a).filter(v => !pt.includes(v));
        if (!nb.length) break; pt.push(nb[Math.floor(Math.random() * nb.length)]); } }
    box.innerHTML = mgGrid(n); box.firstChild.classList.add('ic', 'pth'); mgSay('تابع طريق البوم');
    const boat = c => { box.querySelectorAll('.mg-ic').forEach(e => e.remove()); if (c != null) cell(c).innerHTML = mgI(1); }; /* v819: the dhow sails along the path */
    await mgSleep(400);
    for (const c of pt) { if (!live()) return; cell(c).classList.add('lit'); boat(c); FX.tick(); await mgSleep(330); }
    await mgSleep(500); if (!live()) return; pt.forEach(c => cell(c).classList.remove('lit')); boat(null);
    mgSay('امشِ نفس الطريق بالضغط أو السحب'); box.firstChild.classList.add('drag');
    MG.tap = i => { if (cell(i).classList.contains('ok')) return;
      if (i !== pt[pos]) { cell(i).classList.add('no'); pt.forEach(c => { if (c !== i) cell(c).classList.add('lit'); }); return mgEnd(false); }
      cell(i).classList.add('ok'); boat(i); pos++; if (pos === pt.length) mgEnd(true); };
  } else if (p.g === 'digits') {
    /* digits flash one at a time; type them back in order on a keypad */
    const k = at([3, 4, 5, 6]), d = []; let typed = '';
    for (let i = 0; i < k; i++) { let x; do { x = Math.floor(Math.random() * 10); } while (x === d[i - 1]); d.push(x); }
    box.innerHTML = '<div class="mg-big" id="mg-big"></div>'; mgSay('احفظ الأرقام بالترتيب');
    const big = box.firstChild;
    await mgSleep(400);
    for (const x of d) { if (!live()) return; big.textContent = x; FX.tick(); await mgSleep(600); if (!live()) return; big.textContent = ''; await mgSleep(150); }
    if (!live()) return; mgSay('اكتب الأرقام بالترتيب');
    box.innerHTML = '<div class="mg-num"><div class="mg-typed" id="mg-typed">' + '·'.repeat(k) + '</div><div class="mg-keys">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(x => '<button type="button" class="mg-k" data-act="mg-c" data-c="' + x + '">' + x + '</button>').join('') + '</div></div>';
    const out = box.querySelector('.mg-typed');
    MG.tap = i => { if (i !== d[typed.length]) { out.textContent = d.join(''); out.classList.add('no'); return mgEnd(false); }
      typed += i; out.textContent = typed + '·'.repeat(k - typed.length); if (typed.length === k) { out.classList.add('ok'); mgEnd(true); } };
  } else {
    const moves = at([4, 6, 8, 10]), sp = at([380, 320, 260, 210]), slot = [0, 1, 2], ball = Math.floor(Math.random() * 3);
    box.innerHTML = '<div class="mg-cups">' + [0, 1, 2].map(i => '<button type="button" class="mg-cup' + (i === ball ? ' ball' : '') + '" data-act="mg-c" data-c="' + i + '" aria-label="كوب" style="--x:' + i + ';transition-duration:' + sp + 'ms"><b></b><i></i></button>').join('') + '</div>';
    mgSay('تابع الكوب اللي تحته اللؤلؤة');
    await mgSleep(300); if (!live()) return; cell(ball).classList.add('up'); await mgSleep(900); if (!live()) return; cell(ball).classList.remove('up'); await mgSleep(380);
    for (let m = 0; m < moves; m++) { if (!live()) return; const [a, b] = mgPick(3, 2); [slot[a], slot[b]] = [slot[b], slot[a]]; cell(a).style.setProperty('--x', slot[a]); cell(b).style.setProperty('--x', slot[b]); await mgSleep(sp + 50); }
    if (!live()) return; mgSay('وين اللؤلؤة؟');
    MG.tap = i => { cell(ball).classList.add('up'); cell(i).classList.add(i === ball ? 'okc' : 'noc'); if (i !== ball) cell(i).classList.add('up'); mgEnd(i === ball); };
  }
}
function runTimer(secs, tot){
  const total = tot || 15, end = performance.now() + secs * 1000;
  const num = document.getElementById('tnum'), fg = document.getElementById('tfg');
  const state = { raf: 0 };
  S.timer = state;
  const box = document.getElementById('timer'), fill = document.getElementById('tfill'), last = box.classList.contains('last');
  let shown = -1;
  const tick = () => {
    if (S.timer !== state) return;
    const left = Math.max(0, (end - performance.now()) / 1000), sec = Math.ceil(left);
    num.textContent = sec;
    if (sec !== shown) {
      shown = sec;
      if (sec <= 5 && sec > 0) {
        box.classList.add('hurry'); box.classList.remove('beat'); void box.offsetWidth; box.classList.add('beat');
        if (last) { FX.heart(); document.body.classList.add('danger'); } else FX.tick();
      }
    }
    if (last && left <= 5) fill.style.transform = `scale(${Math.min(1, (5 - left) / 5)})`;
    if (fg.tagName === 'circle') { fg.style.strokeDashoffset = String(301.6 * (1 - left / total)); fg.style.stroke = left <= 5 ? '#E5484D' : ''; }
    else {
      const fr = Math.max(0, Math.min(1, left / total)), h = Math.round(120 * fr); /* green → yellow → red */
      fg.style.width = fr * 100 + '%'; fg.classList.toggle('hurry', left <= 5); box.style.setProperty('--p', fr.toFixed(3)); box.style.setProperty('--hc', `hsl(${h},78%,46%)`);
      fg.style.setProperty('background', `linear-gradient(hsl(${h},85%,58%),hsl(${h},85%,42%))`, 'important');
      fg.style.setProperty('box-shadow', `0 0 10px hsla(${h},90%,55%,.7)`, 'important');
    }
    if (left <= 0) { stopTimer(); document.body.classList.remove('danger'); if (!S.locked) { S.locked = true; submit(null); } return; }
    state.raf = requestAnimationFrame(tick);
  };
  tick();
}
ACTS['s-ord'] = t => {
  if (S.locked) return; const i = Number(t.dataset.idx), n = S.cur.question.options.length, at = S.ord.indexOf(i);
  if (at >= 0) { S.ord.splice(at); } else S.ord.push(i);
  $app.querySelectorAll('.opts.ord .opt').forEach(b => { const k = S.ord.indexOf(Number(b.dataset.idx)); b.classList.toggle('picked', k >= 0); b.querySelector('.shp').textContent = k >= 0 ? '1234'[k] : ''; });
  haptic();
  if (S.ord.length === n) { S.locked = true; stopTimer(); let code = Math.pow(10, n); S.ord.forEach((d, k) => { code += d * Math.pow(10, n - 1 - k); }); submit(code, S.ord.slice()); }
};
ACTS['s-answer'] = (t) => { if (S.locked) return; S.locked = true; stopTimer(); submit(Number(t.dataset.idx)); };
ACTS['s-quit'] = async () => {
  if (S.demo) { stopTimer(); return renderHome(); }
  if (!await ask('الأسئلة المتبقية ستُحتسب بلا نقاط عند انتهاء وقتها.', { title: 'الخروج من الجولة؟', ok: 'خروج', cancel: 'أكمل الجولة', danger: true, safe: true })) return;
  stopTimer(); S.noAuto = true; LS.del('mc_prac'); loadHome();
};
/* correct answers in a row at the end of this round's log (visual only, points unchanged) */
function comboN(pos){ const L = (S.log || []).slice(-(pos || 4)); let n = 0; for (let i = L.length - 1; i >= 0 && L[i].ok; i--) n++; return n; }
function comboTxt(n){ return n >= 4 ? ' · كاملة! 🏆' : n === 3 ? ' · ما ينوقف!' : n === 2 ? ' · مولّع!' : ''; }
async function submit(idx, seq){
  if (S.demo) return demoSubmit(idx, seq);
  const st = S.cur, gen = S.gen;
  if (!st) return;
  const pop0 = document.getElementById('pop'); if (pop0) { pop0.className = 'pts-pop wait'; pop0.textContent = 'جارٍ تسجيل الإجابة…'; }
  $app.querySelectorAll('.opt').forEach(b => { b.disabled = true; });
  try {
    const res = await rpc('submit_answer', { p_token: S.token, p_attempt: st.attempt_id, p_position: st.position, p_chosen: idx });
    if (S.gen !== gen || S.cur !== st) return; // left the question meanwhile
    const r = res.result, ci = r.correct_index != null ? r.correct_index : (r.correct ? idx : null);
    (S.log = S.log || []).push({ q: st.question.body, o: st.question.options, c: ci, x: seq ? null : idx, ok: !!r.correct, p: r.correct ? (r.points || 0) : 0 });
    { const pe = document.getElementById('pvpts'); if (pe && r.correct) { const L = (S.log || []).slice(-st.position); pe.textContent = '' + L.reduce((a, x) => a + (x.p || 0), 0); pe.classList.remove('bump'); void pe.offsetWidth; pe.classList.add('bump'); } }
    const btns = $app.querySelectorAll('.opt');
    const isGame = !!(st.question.payload && st.question.payload.kind === 'game'), mgEl = document.getElementById('mg');
    if (isGame) { if (mgEl) mgEl.classList.add(r.correct ? 'won' : 'lost'); }
    else if (st.question.payload && st.question.payload.kind === 'order') ordMark(btns, seq || [], r.order, r.correct);
    else btns.forEach((b, i) => {
      b.disabled = true;
      if (i === ci) { b.classList.add('good'); optMark(b, '✓', 'الإجابة الصحيحة'); }
      else if (i === idx) { b.classList.add('bad'); optMark(b, '✗', 'إجابتك، غير صحيحة'); }
      else b.classList.add('dim');
    });
    const combo = comboN(st.position);
    if (isGame) { if (r.correct) FX.correct(mgEl, r.points, combo); else FX.wrong(null, idx == null || r.timeout); }
    else if (seq) { if (r.correct) FX.correct(btns[seq[seq.length - 1]], r.points, combo); else FX.wrong(null, r.timeout); }
    else if (r.correct) FX.correct(btns[ci], r.points, combo); else FX.wrong(idx != null ? btns[idx] : null, idx == null || r.timeout);
    { const av = document.getElementById('pvav'); if (av) { av.classList.remove('hop', 'nope'); void av.offsetWidth; av.classList.add(r.correct ? 'hop' : 'nope'); } }
    const dl = $app.querySelectorAll('.dots .dot')[st.position - 1]; if (dl) dl.classList.add('done', r.correct ? 'ok' : 'no');
    const pop = document.getElementById('pop');
    if (pop) {
      pop.className = 'pts-pop ' + (r.correct ? 'good' + (combo >= 2 ? ' combo' : '') : 'bad');
      pop.textContent = r.correct ? '+' + r.points + ' نقطة' + comboTxt(combo) : (idx == null || r.timeout ? 'انتهى الوقت' : '');
      /* v639: answer streak flame on the stopwatch (2+ right in a row) */
      if (r.correct && combo >= 2) { const tb = document.getElementById('timer'); if (tb) { let f = tb.querySelector('.cr-fire'); if (!f) { f = document.createElement('span'); f.className = 'cr-fire'; tb.appendChild(f); } f.innerHTML = '<b>' + combo + '</b>'; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); } }
    }
    clearTimeout(S.nextT);
    S.nextT = setTimeout(() => {
      if (S.gen !== gen || S.cur !== st) return;
      if (res.next && res.next.finished) showResult(res.summary);
      else showQuestion(res.next);
    }, r.correct ? 1200 : 2500);
  } catch(e){
    if (S.gen !== gen || S.cur !== st) return;
    S.locked = false;
    toast('تعذّر تسجيل الإجابة. نتحقق من جولتك…');
    let nx = null;
    for (let k = 0; k < 4 && !nx; k++) {
      try { nx = await rpc('resume_attempt', { p_token: S.token, p_attempt: st.attempt_id }); }
      catch(e2){ if (/invalid_session|del_pending/.test(String(e2 && e2.message))) break; await new Promise(r => setTimeout(r, 1500 * (k + 1))); }
      if (S.gen !== gen) return;
    }
    if (nx) { if (nx.finished) loadHome(); else showQuestion(nx); }
    else { toast('ما فيه اتصال. ارجع للرئيسية وأكمل جولتك لما يرجع النت'); loadHome(); }
  }
}
function ordMark(btns, seq, order, ok){
  btns.forEach(b => { const i = Number(b.dataset.idx), mine = seq.indexOf(i), right = order ? order.indexOf(i) : (ok ? mine : -1);
    b.disabled = true; if (right >= 0) b.querySelector('.shp').textContent = '1234'[right];
    b.classList.add(ok || (right >= 0 && mine === right) ? 'good' : right >= 0 ? 'bad' : 'dim'); });
}
function optMark(b, sym, sr){ if (b.querySelector('.opt-mk')) return; const m = document.createElement('span'); m.className = 'opt-mk'; m.textContent = sym; m.setAttribute('aria-hidden', 'true'); b.appendChild(m); b.setAttribute('aria-label', (b.querySelector('.txt') || b).textContent + '، ' + sr); }
function reviewHtml(){
  const L = (S.log || []).slice(-4); if (!L.length) return '';
  const bad = L.filter(x => !x.ok), good = L.filter(x => x.ok), ans = x => Array.isArray(x.o) && x.c != null ? esc(x.o[x.c]) : '';
  return (bad.length ? '<div class="rv2-h">راجع أخطاءك <span>' + bad.length + '</span></div>' +
    bad.map(x => '<div class="rv2-w"><p>' + esc(x.q) + '</p>' +
      '<div class="rv2-l no"><i>✕</i>' + (x.x == null ? '<b class="nt">خلص الوقت</b>' : '<b>' + esc(x.o[x.x]) + '</b>') + '<small>إجابتك</small></div>' +
      (ans(x) ? '<div class="rv2-l ok"><i>✓</i><b>' + ans(x) + '</b><small>الصحيحة</small></div>' : '') + '</div>').join('') +
    '<button class="rv2-dr" data-act="s-start" data-kind="review">🔁 تدرّب على أخطائك</button>'
    : '<div class="rv2-all">ما غلطت في ولا سؤال 👏<small>كمّل كذا وتتصدر الترتيب</small></div>') +
    (good.length && bad.length ? '<details class="rv2-ok"><summary><i>✓</i>جاوبت ' + good.length + ' صح<em>‹</em></summary>' + good.map(x => '<div class="rv2-g">' + esc(x.q) + '<small>' + ans(x) + '</small></div>').join('') + '</details>' : '');
}
async function showResult(sm){
  LS.del('mc_prac');
  stopTimer(); S.gen = (S.gen || 0) + 1; S.cur = null;
  if (sm && Array.isArray(sm.review) && S.log) { const L = S.log.slice(-sm.review.length); sm.review.forEach((v, i) => { if (L[i] && L[i].c == null) L[i].c = v.c; }); }
  const cc = sm ? sm.correct_count : 0, qn = (sm && sm.total) || 4, lose = cc <= 1, win = cc >= qn - 1, perfect = cc === qn;
  if (sm && sm.kind !== 'practice' && S.token) try { LS.set(resKey(S.token), JSON.stringify({ c: cc, n: qn })); const rk = 'mc_rtn_' + String(S.token).slice(0, 12); LS.set(rk, String((+LS.get(rk) || 0) + 1)); } catch(e){}
  setTimeout(() => { if (win) FX.win(perfect); else FX.meh(); }, 250);
  const head = perfect ? 'مثالي!' : lose ? 'كل بطل يبدأ كذا' : 'خلصت!';
  const sub = perfect ? (qn === 3 ? '3 من 3' : '4 من 4') + '، لا يُهزم!' : win ? 'أداء ممتاز، استمر!' : lose ? 'تدرّب على أخطائك وارجع أقوى' : 'قريب من القمة، حاول بكرة';
  const stars = Array.from({ length: qn }, (_, i) => i).map(i => '<span class="star-s' + (i < cc ? ' on' : '') + '" style="animation-delay:' + (0.5 + i * 0.25) + 's">' + ic('star') + '</span>').join('');
  let rankRow = '';
  if (sm && sm.kind === 'official' && sm.rank_after) {
    const d = sm.rank_before - sm.rank_after;
    const delta = d > 0 ? '<span class="up"><img class="cr-upi" src="img/ar/cr-up.webp?v=1" alt="">صعدت ' + d + '</span>' : d < 0 ? '<span class="down">▼ نزلت ' + (-d) + '</span>' : '<span class="muted">بلا تغيير</span>';
    rankRow = '<div class="r"><span>ترتيبي الجديد</span><b><span class="cr-rk">' + sm.rank_after + '</span> ' + delta + '</b></div>';
    if (d > 0) S.upMsg = '⬆ صعدت ' + (d === 1 ? 'مركز' : d === 2 ? 'مركزين' : d + ' مراكز') + '!';
  }
 const L4 = (S.log || []).slice(-qn), answered = L4.length ? L4.filter(x => x.x != null).length : (sm ? sm.correct_count : 0);
  const toAr = n => String(n);
  const th = document.body.dataset.theme || 'mid';
  $app.innerHTML = '<div class="sh pvx">' +
    '<div class="result ' + (win ? 'is-win' : lose ? 'is-lose' : '') + '"><div class="medal-wrap">' + (win ? '<div class="rays"></div>' : '') + '<img class="cr-rico" src="img/ar/rs-' + (win ? 'trophy' : 'medal') + '.webp?v=1" alt="" draggable="false"></div>' +
    '<div class="ar-rbn cr-rbn"><h2 class="center res-h">' + head + '</h2></div><p class="center muted" style="margin-top:-8px">' + sub + (sm && sm.kind === 'practice' ? ' · تدريب' : sm && sm.kind === 'knockout' ? ' · مواجهة التصفيات' : '') + '</p>' +
    (sm && sm.kind === 'knockout' ? '<p class="center sub">تُحسم المواجهة بعدد الإجابات الصحيحة ثم السرعة، وتظهر النتيجة في الرئيسية عندما ينهي منافسك.</p>' : '') +
    (sm ? '<div class="rs-ok">جاوبت صح على <b>' + (sm.correct_count || 0) + ' من ' + qn + '</b></div>' : '') +
    '<div class="stars-row">' + stars + '</div>' +
    '<div class="center rs-st2"><img class="cr-chest" src="img/ar/cr-chest.webp?v=1" alt="" draggable="false"><div class="big" id="bigpts">0</div><div class="muted">' + (sm && sm.kind === 'practice' ? 'نقاط تدريب · ما تنحسب' : 'نقاط هذه الجولة') + '</div></div>' +
    (rankRow ? '<div class="rows card rs-st3">' + rankRow + '</div>' : '') +
    (S.upMsg ? '<div class="s-up">' + S.upMsg + '</div>' : '') +
    (sm && sm.kind !== 'practice' && sm.total_points > 0 ? shBtn('pts', { n: toAr(sm.total_points), p: perfect }, '📤 تحدّى أصحابك') : '') +
    reviewHtml() +
    '<button class="btn rv2-done" data-act="s-reload">تم</button></div></div>';
  const target = sm ? sm.total_points : 0, el = document.getElementById('bigpts'), t0 = performance.now();
  if (FX.reduce()) { if (el) el.textContent = target; } else setTimeout(() => { const t1 = performance.now(); (function roll(t){ const k = Math.min(1, Math.max(0, (t - t1) / 1000)), e = 1 - Math.pow(1 - k, 3); if (el) el.textContent = Math.round(target * e); if (k < 1) requestAnimationFrame(roll); })(t1); }, 1500);
}

/* ======================================================
   SHARE CARD (v270, Khalid «الطلاب يسوقون»): first name + avatar + achievement → PNG → share sheet; link opens #/w/NAME
   ====================================================== */
const SHK = {
  badge: (a) => [a.i || '⚡', 'شارة جديدة: ' + a.n, a.d || ''],
  level: (a) => ['🎖', 'المستوى ' + a.n, a.d || ''],
  star: () => ['🌟', 'نجم الأسبوع في الصف', 'أعلى تحسّن هالأسبوع'],
  pts: (a) => [a.p ? '💯' : '🔥', 'حصلت على ' + a.n + ' نقطة', 'تقدر تفوز علي؟ 💪']
};
function shMe(){ const st = (S.home && S.home.student) || {}; const a = AV_OLD[st.avatar] || st.avatar || '', f = /^p\d/.test(a) ? a : AV_IMG[a]; return { n: String(st.name || '').trim().split(/\s+/)[0] || 'بطل', av: f ? '' : (a || '🙂'), img: f ? 'av/' + f + '.webp' : '' }; }
const shImg = src => new Promise(r => { if (!src) return r(null); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
function shLink(){ return location.origin + location.pathname + '#/w'; }
async function shDraw(kind, a){
  const [icn, t1, t2] = SHK[kind](a || {}), me = shMe(), W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), F = getComputedStyle(document.body).fontFamily || 'system-ui', f = (w, s) => w + ' ' + s + 'px ' + F;
  cvSea(x, W, H);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl';
  x.fillStyle = '#16354D'; x.beginPath(); x.arc(W / 2, 260, 150, 0, 7); x.fill(); x.lineWidth = 12; x.strokeStyle = '#F5C542'; x.stroke();
  const im = await shImg(me.img);
  if (im) { x.save(); x.beginPath(); x.arc(W / 2, 260, 144, 0, 7); x.clip(); x.drawImage(im, W / 2 - 144, 116, 288, 288); x.restore(); } else { x.font = f(400, 170); x.fillText(me.av || '🙂', W / 2, 272); }
  x.fillStyle = '#fff'; x.font = f(800, 84); x.fillText(me.n, W / 2, 500);
  x.font = f(400, 230); x.fillText(icn, W / 2, 750);
  x.fillStyle = '#F5C542'; x.font = f(800, 66); x.fillText(t1, W / 2, 960, W - 120);
  if (t2) { x.fillStyle = '#C7C7CC'; x.font = f(500, 44); x.fillText(t2, W / 2, 1040, W - 120); }
  x.fillStyle = '#3F6580'; x.fillRect(80, 1170, W - 160, 3);
  x.textAlign = 'right'; x.fillStyle = '#fff'; x.font = f(800, 52); x.fillText('تحدي', W - 90, 1250); const w1 = x.measureText('تحدي ').width;
  x.fillStyle = '#F5C542'; x.fillText('الستين', W - 90 - w1, 1250);
  x.textAlign = 'left'; x.fillStyle = '#C7C7CC'; x.font = f(500, 38); x.fillText(kind === 'pts' ? '👈 شارك الحين' : '👈 جرّبها مع صفك', 90, 1250);
  return { c, t1, me };
}
async function shareCard(kind, a){
  const { c, t1, me } = await shDraw(kind, a), url = shLink(), text = kind === 'pts' ? 'حصلت على ' + a.n + ' نقطة في «تحدي الستين» 🔥 تقدر تفوز علي؟\nشارك الحين 👇' : t1 + ' في «تحدي الستين» 🏆';
  const blob = await new Promise(r => c.toBlob(r, 'image/png')), file = blob && new File([blob], 'tahaddi.png', { type: 'image/png' });
  if (file && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text: text + '\n' + url }); return; } catch(e){ if (e && e.name === 'AbortError') return; } }
  const src = c.toDataURL('image/png');
  modal('<div class="sh-mo center"><h3>📤 شارك إنجازك</h3><img class="sh-img" src="' + src + '" alt=""><p class="sub">اضغط على الصورة مطوّلاً واحفظها، أو أرسل الرابط</p><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(text + '\n' + url) + '">💬 واتساب</a></div>');
}
ACTS['s-share'] = t => shareCard(t.dataset.k, { n: t.dataset.n, d: t.dataset.d, p: t.dataset.p === '1' });

/* ======================================================
   CERTIFICATES (v718, Khalid): top 3 of a finished class challenge get a landscape certificate (canvas → PNG),
   beige like the answer card, wine side panel with the medal, small red 60s logo + link at the bottom.
   o = { name, rank 1-3, title, cls, date (yyyy-mm-dd), teacher, f (girl) }
   ====================================================== */
const CERT_M = [['g', '#FFF1BF', '#D8A63C', '#8A6113', '#8A6113'], ['s', '#FFFFFF', '#B3BCC8', '#5F6875', '#353C46'], ['b', '#FFE2C2', '#D9955A', '#6E3D17', '#5A2E0E']];
const CERT_R = ['المركز الأول', 'المركز الثاني', 'المركز الثالث'];
const arD = s => String(s).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
let certFont = null;
function certFontLoad(){
  if (!certFont) certFont = (async () => { try { const ff = new FontFace('CertRuqaa', 'url(fonts/arefruqaa-arabic.woff2?v=1)', { weight: '700' }); await ff.load(); document.fonts.add(ff); } catch(e){} try { await document.fonts.load('800 20px Cairo', 'شهادة'); } catch(e){} })();
  return certFont;
}
async function certDraw(o){
  await certFontLoad();
  const W = 1200, H = 848, S = 1.5, c = document.createElement('canvas'); c.width = W * S; c.height = H * S;
  const x = c.getContext('2d'); x.scale(S, S);
  const m = CERT_M[Math.min(2, Math.max(0, (o.rank || 1) - 1))], [mk, g1, g2, g3, num] = m;
  const CA = (w, s) => w + ' ' + s + 'px Cairo, system-ui, sans-serif', RQ = s => '700 ' + s + 'px CertRuqaa, Cairo, serif';
  const [medal, logo] = await Promise.all([shImg('img/cert/m-' + mk + '.webp?v=1'), shImg('img/cert/logo-navy.webp?v=1')]);
  /* paper */
  let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#FFF8EC'); g.addColorStop(1, '#F4DFBC'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.save(); x.globalAlpha = .05; x.strokeStyle = '#16354D'; x.lineWidth = 1; for (let r = 9; r < 760; r += 9) { x.beginPath(); x.arc(435, 424, r, 0, 7); x.stroke(); } x.restore();
  /* side panel (right) */
  const PX = 870, PW = 330;
  g = x.createRadialGradient(PX + PW / 2, 340, 10, PX + PW / 2, 340, 620); g.addColorStop(0, '#16354D'); g.addColorStop(.6, '#1B4560'); g.addColorStop(1, '#0E2033');
  x.fillStyle = g; x.fillRect(PX, 0, PW, H);
  x.save(); x.beginPath(); x.rect(PX, 0, PW, H); x.clip(); x.globalAlpha = .16; x.strokeStyle = '#F0CF7A'; x.lineWidth = 1;
  const p1 = new Path2D('M30 4l7.6 18.4L56 30l-18.4 7.6L30 56l-7.6-18.4L4 30l18.4-7.6z'), p2 = new Path2D('M30 12l12.7 5.3L48 30l-5.3 12.7L30 48l-12.7-5.3L12 30l5.3-12.7z');
  for (let ty = 0; ty < H; ty += 60) for (let tx = PX; tx < W; tx += 60) { x.save(); x.translate(tx, ty); x.stroke(p1); x.stroke(p2); x.restore(); }
  x.restore();
  g = x.createLinearGradient(PX, 0, PX + 14, 0); g.addColorStop(0, g3); g.addColorStop(.4, g1); g.addColorStop(.6, g2); g.addColorStop(1, g3); x.fillStyle = g; x.fillRect(PX, 0, 14, H);
  x.save(); x.globalAlpha = .75; x.strokeStyle = g2; x.lineWidth = 1.5; x.strokeRect(PX + 36, 22, PW - 58, H - 44); x.restore();
  if (medal) { const mw = 250, mh = mw * medal.height / medal.width, mx = PX + 7 + (PW - 7) / 2 - mw / 2, my = (H - mh) / 2;
    x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 18; x.shadowOffsetY = 14; x.drawImage(medal, mx, my, mw, mh); x.restore();
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = RQ(96);
    const ny = my + mh * .6; x.fillStyle = 'rgba(255,255,255,.6)'; x.fillText(arD(o.rank), mx + mw / 2, ny + 1); x.fillStyle = num; x.fillText(arD(o.rank), mx + mw / 2, ny); }
  /* main frame */
  x.strokeStyle = g2; x.lineWidth = 1.5; x.strokeRect(22, 24, PX - 46, H - 48);
  x.save(); x.globalAlpha = .5; x.lineWidth = 1; x.strokeRect(28, 30, PX - 58, H - 60); x.restore();
  const cx = 435; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl';
  const dia = (px, py, r, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(px, py - r); x.lineTo(px + r, py); x.lineTo(px, py + r); x.lineTo(px - r, py); x.closePath(); x.fill(); };
  x.fillStyle = '#16354D'; x.font = CA(800, 20); x.fillText('شهادة', cx, 113); const ew = x.measureText('شهادة').width / 2 + 16; dia(cx - ew, 115, 4, g2); dia(cx + ew, 115, 4, g2);
  x.fillStyle = '#16354D'; x.font = RQ(92); x.fillText('شكر وتقدير', cx, 200);
  x.fillStyle = '#5A7387'; x.font = CA(600, 20); x.fillText(o.f ? 'تُمنح هذه الشهادة للطالبة' : 'تُمنح هذه الشهادة للطالب', cx, 280);
  let ns = 88; x.font = RQ(ns); while (ns > 48 && x.measureText(o.name).width > 690) { ns -= 4; x.font = RQ(ns); }
  x.fillStyle = '#0B1729'; x.fillText(o.name, cx, 372);
  x.strokeStyle = g2; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx - 200, 445); x.lineTo(cx - 32, 445); x.moveTo(cx + 32, 445); x.lineTo(cx + 200, 445); x.stroke();
  dia(cx, 445, 10, '#16354D'); dia(cx - 18, 445, 6, g2); dia(cx + 18, 445, 6, g2);
  /* message: mixed colours, laid out right to left by hand */
  const seg = [[o.f ? 'لحصولها على ' : 'لحصوله على ', '#16354D', 600], [CERT_R[o.rank - 1], '#16354D', 800], [' في تحدي الصف، تقديرًا ' + (o.f ? 'لتميّزها والتزامها.' : 'لتميّزه والتزامه.'), '#16354D', 600]];
  x.textAlign = 'right'; let tw = 0; seg.forEach(s => { x.font = CA(s[2], 21); tw += x.measureText(s[0]).width; });
  let sx = cx + tw / 2; seg.forEach(s => { x.font = CA(s[2], 21); x.fillStyle = s[1]; x.fillText(s[0], sx, 494); sx -= x.measureText(s[0]).width; });
  x.textAlign = 'center'; x.fillStyle = '#16354D'; x.font = CA(600, 21); x.fillText(o.f ? 'واصلي تألقك، فالقمة تليق بك.' : 'واصل تألقك، فالقمة تليق بك.', cx, 533);
  const chip = [o.title, o.cls].filter(Boolean).join('  |  ');
  if (chip) { x.font = CA(700, 16); const cw = Math.min(640, x.measureText(chip).width + 40), ch = 38, cy = 592;
    x.fillStyle = 'rgba(22,53,77,.08)'; x.strokeStyle = 'rgba(22,53,77,.25)'; x.lineWidth = 1; x.beginPath(); if (x.roundRect) x.roundRect(cx - cw / 2, cy - ch / 2, cw, ch, 19); else x.rect(cx - cw / 2, cy - ch / 2, cw, ch); x.fill(); x.stroke();
    x.fillStyle = '#16354D'; x.fillText(chip, cx, cy + 1, cw - 30); }
  /* footer: teacher (right), date (left), logo + link (centre) */
  const sig = (sx2, v, l) => { x.fillStyle = '#16354D'; x.font = CA(800, 19); x.fillText(v, sx2, 733, 230); x.strokeStyle = g2; x.lineWidth = 1.5; x.beginPath(); x.moveTo(sx2 - 105, 757); x.lineTo(sx2 + 105, 757); x.stroke(); x.fillStyle = '#5A7387'; x.font = CA(600, 14); x.fillText(l, sx2, 776); };
  sig(655, o.teacher || ' ', o.tf ? 'توقيع المعلمة' : 'توقيع المعلم');
  sig(215, o.date ? arD(String(o.date).slice(0, 10).split('-').reverse().join(' / ')) : ' ', 'التاريخ');
  if (logo) { const lw = 86, lh = lw * logo.height / logo.width; x.save(); x.globalAlpha = .85; x.drawImage(logo, cx - lw / 2, 790 - lh, lw, lh); x.restore(); }
  x.save(); x.globalAlpha = .85; x.fillStyle = '#16354D'; x.font = CA(700, 14); x.direction = 'ltr'; x.fillText('beat60s.com', cx, 804); x.restore();
  return c;
}
const certBlob = c => new Promise(r => c.toBlob(r, 'image/png'));
const certFileName = o => 'شهادة-' + String(o.name || '').replace(/[\\/:*?"<>|]/g, '').trim().replace(/\s+/g, '-') + '.png';
async function certShare(list){
  const files = []; for (const o of list) { const b = await certBlob(o.cv); if (b) files.push(new File([b], certFileName(o), { type: 'image/png' })); }
  const text = list.length === 1 ? 'شهادة ' + CERT_R[list[0].rank - 1] + ' في «' + (list[0].title || 'تحدي الستين') + '» 🏅' : 'شهادات أبطال «' + (list[0].title || 'التحدي') + '» 🏅';
  if (files.length && navigator.canShare && navigator.canShare({ files })) { try { await navigator.share({ files, text }); return; } catch(e){ if (e && e.name === 'AbortError') return; } }
  list.forEach(o => { const a = document.createElement('a'); a.href = o.cv.toDataURL('image/png'); a.download = certFileName(o); document.body.appendChild(a); a.click(); a.remove(); });
  toast('انحفظت الشهادة ✓');
}
let CERTS = [];
async function certOpen(list, head){
  modal('<div class="aw-sheet cert-mo"><h3>' + head + '</h3><div class="cert-wait">يجهّز الشهادات…</div></div>');
  try { for (const o of list) o.cv = await certDraw(o); } catch(e){ closeModals(); return toast('تعذّر تجهيز الشهادة'); }
  CERTS = list;
  const el = document.querySelector('.cert-mo'); if (!el) return;
  el.innerHTML = '<h3>' + head + '</h3>' + list.map((o, i) => '<div class="cert-it"><img src="' + o.cv.toDataURL('image/jpeg', .85) + '" alt="' + esc(CERT_R[o.rank - 1] + ': ' + o.name) + '"><button class="btn" data-act="cert-one" data-i="' + i + '">' + (list.length > 1 ? 'شارك شهادة ' + esc(o.name.split(/\s+/)[0]) : 'شاركها') + '</button></div>').join('') +
    (list.length > 1 ? '<button class="btn ghost" data-act="cert-all">شارك الكل</button>' : '');
}
ACTS['cert-one'] = t => { const o = CERTS[+t.dataset.i]; if (o) certShare([o]); };
ACTS['cert-all'] = () => { if (CERTS.length) certShare(CERTS); };
/* teacher: results page of a finished challenge */
ACTS['r-cert'] = () => {
  const k = RS.k || {}, cl = (RS.classes || []).find(c => c.id === RS.id) || {}, rows = RS.rows.filter(r => r.pts > 0).sort((a, b) => b.pts - a.pts);
  const out = []; let rk = 0, prev = null;
  rows.forEach((r, i) => { if (r.pts !== prev) { rk = i + 1; prev = r.pts; } if (rk <= 3) out.push({ name: r.name, rank: rk, title: String(RS.title || '').split('·').pop().trim(), cls: RS.name, date: k.end_date, teacher: tName(), tf: SG('def_gender') === 'f', f: cl.gender === 'f' || r.gender === 'f' }); });
  if (!out.length) return toast('ما فيه مراكز للحين');
  certOpen(out, '🏅 شهادات المراكز الأولى');
};
/* student: final rank 1-3 on the finished challenge */
ACTS['s-cert'] = () => {
  const h = S.home || {}, c = h.competition || {}, t = (S.prefs && S.prefs.teacher) || {}, st = h.student || {}, cl = h.class || {};
  certOpen([{ name: st.name || '', rank: h.rank, title: String(c.title || '').split('·').pop().trim(), cls: cl.name || '', date: c.end_date, teacher: [t.title, t.name].filter(Boolean).join(' '), f: st.gender === 'f' || cl.gender === 'f' }], '🏅 شهادتك');
};
function shBtn(kind, a, label){ a = a || {}; return '<button class="btn sh-btn" data-act="s-share" data-k="' + kind + '"' + (a.n != null ? ' data-n="' + esc(String(a.n)) + '"' : '') + (a.d ? ' data-d="' + esc(a.d) + '"' : '') + (a.p ? ' data-p="1"' : '') + '>' + (label || '📤 شارك إنجازك') + '</button>'; }
/* landing page for people who open the shared link */
function shLanding(n){
  document.body.classList.remove('wide');
  $app.innerHTML = '<div class="sh pvx"><div class="shl">' +
    '<div class="shl-m">🏆</div><h2>' + (n ? esc(n) + ' يلعب «تحدي الستين»' : 'صفك كله يتحدى كل يوم') + '</h2>' +
    '<p>جولة وحدة باليوم، دقيقة وحدة، أسئلة من المنهج. والصف كله يتنافس على الترتيب.</p>' +
    '<div class="shl-st"><div><b>1</b>المعلم يسوي تحدي من الأسئلة الجاهزة</div><div><b>2</b>يرسل رمز الصف للطلاب</div><div><b>3</b>كل يوم دقيقة لعب ونقاط وشارات</div></div>' +
    '<a class="btn" href="#/t">👨‍🏫 أنت معلم؟ سوّ تحدي لصفك مجاناً</a><a class="shl-s" href="#/s">عندك رمز من معلمك؟ ادخل من هنا</a></div></div>';
}

/* ======================================================
   TEACHER
   ====================================================== */
const T = { user: null, name: '', classTab: 'students', authMode: 'in', qf: { status: 'all', level: 'all', type: 'all', subj: '', cu: '' } };
const CK = { cls: null, students: [], comp: null, pending: [] };
const QS = { list: [], glob: [], globalCount: 0, stats: {}, q: '', sel: new Set(), selOn: false, dup: new Set(), norm: {} };
const TYPE_AR = { curriculum: 'منهج', general: 'عام', quick: 'سرعة بديهة', memory: 'ذاكرة' };
const LEVEL_AR = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' };
const STATUS_AR = { draft: 'مسودة', approved: 'متاح', rejected: 'مرفوض' };
const STYLE_AR = { kids: 'مرح · ابتدائي', mid: 'مرح قليلاً · متوسط', uni: 'هادئ · ثانوي' };
const STYLE_SW = { kids: 'linear-gradient(135deg,#FFD9B0,#E3262F)', mid: 'linear-gradient(135deg,#C8102E,#F5B72B)', uni: 'linear-gradient(135deg,#FAF6F3,#7A1220)' };
const LOGO_S = '<div class="logo" style="width:42px;height:42px" aria-hidden="true"><img src="icon-192.png?i=11" alt=""></div>';
const NAV = [['home', 'الرئيسية', 'home'], ['classes', 'الصفوف', 'layers'], ['new', 'تحدي', 'plus'], ['questions', 'الأسئلة', 'help'], ['settings', 'الإعدادات', 'gear']];
const NAV_EMO = { home:'🏠', classes:'👥', questions:'❓', settings:'⚙️' };
/* v211 (Khalid): line icons + «تحدي» = answer-squares logo (bigger, no label) + red count badges */
const NAV_LN = {"home": '<img class="nav-ln nav-3d" src="img/ic/26.png" alt="" aria-hidden="true" decoding="sync" draggable="false">', "classes": '<img class="nav-ln nav-3d" src="img/ic/24.png" alt="" aria-hidden="true" decoding="sync" draggable="false">', "questions": '<img class="nav-ln nav-3d" src="img/ic/27.png" alt="" aria-hidden="true" decoding="sync" draggable="false">', "settings": '<img class="nav-ln nav-3d" src="img/ic/28.png" alt="" aria-hidden="true" decoding="sync" draggable="false">'};
/* v487 admin app: its own bottom bar while on #/t/admin… (Khalid 2026-11-27) */
/* v613 (Khalid): teacher online ping every minute while the app is on screen (rpc teacher_ping, sql/teacher_online.sql) → green dot in admin «الحسابات» */
const tPing = () => { try { if (T.user && !T.user.real && document.visibilityState === 'visible' && !/^#\/(s|c|j|p)\b/.test(location.hash)) sb.rpc('teacher_ping').then(() => {}, () => {}); } catch(e){} };
setInterval(tPing, 60e3); document.addEventListener('visibilitychange', tPing); setTimeout(tPing, 4e3);
const admMode = () => location.hash.indexOf('#/t/admin') === 0;
const ALN = p => `<svg class="nav-ln" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const ADM_NAV = [['admin', 'الرئيسية', NAV_LN.home, 1], ['admin/acc', 'الحسابات', NAV_LN.classes, 1], ['admin/arena', 'التحدي العام', NAV_LN.home.replace('26.png', '50.png'), 1], ['admin/bank', 'البنك', NAV_LN.questions, 1], ['admin/more', 'المزيد', NAV_LN.home.replace('26.png', '88.png'), 1]];
const curNav = () => admMode() ? ADM_NAV : NAV;
const admNb = () => { const n = ((ADM.fb || []).length + (ADM.rep || []).length); return n ? `<em class="nb">${n > 9 ? '9+' : n}</em>` : ''; };
/* v303 (Khalid): centre tab icon = golden stopwatch from the app icon (was the 4 answer squares) */
const NAV_SQ = '<img class="nav-sq" src="nav-watch.png?i=1" alt="" draggable="false" decoding="sync">';
try { ['r','b','y','g'].forEach(k => { const i = new Image(); i.src = 'aw-' + k + '.png'; }); } catch (e) {}
try { const _nw = new Image(); _nw.src = 'nav-watch.png?i=1'; window._nw = _nw; if (_nw.decode) _nw.decode().catch(() => {}); } catch (e) {}
const NB = (() => { try { return JSON.parse(LS.get('mc_nb') || '{}') || {}; } catch (e) { return {}; } })();
const nbHtml = k => (k === 'classes') ? `<em class="nb" data-nb="${k}"${NB[k] ? '' : ' hidden'}>${NB[k] > 99 ? '99+' : (NB[k] || '')}</em>` : k === 'home' ? `<em class="nb nb-o" data-nb="homew"${NB.homew ? '' : ' hidden'}></em>` : '';
/* v526 (Khalid 👍): red number = needs the teacher's decision (pending students + «دخل باسمي»); orange dot, no number = something incomplete */
const NBX = { p: 0, c: 0 };
const nbCls = () => nbSet('classes', NBX.p + NBX.c);
const profMiss = () => { const m = []; if (!SG('school')) m.push('s'); if (!SG('def_gender')) m.push('g'); if (!String(SG('prof_stage') || '').split('|').filter(Boolean).length) m.push('st'); if (!mySubjects().length) m.push('sj'); return m; };
const pmDot = k => profMiss().indexOf(k) >= 0 ? '<i class="pm-dot"></i>' : '';
const pmSync = () => { const h = !T.user || !profMiss().length; document.querySelectorAll('.t-av .av-dot').forEach(e => { e.hidden = h; }); };
function nbSet(k, n){ NB[k] = n || 0; LS.set('mc_nb', JSON.stringify(NB)); document.querySelectorAll('.nb[data-nb="' + k + '"]').forEach(e => { e.hidden = !NB[k]; e.textContent = NB[k] > 99 ? '99+' : (NB[k] || ''); }); }
let NB_T = 0;
function nbPending(){ if (Date.now() - NB_T < 60000 || !T.user) return; NB_T = Date.now(); ntLoad();
  sb.from('students').select('id,classes!inner(archived,teacher_id)', { count: 'exact', head: true }).eq('approved', false).eq('classes.archived', false).eq('classes.teacher_id', T.user.id).then(r => { if (!r.error) { NBX.p = r.count || 0; nbCls(); } }); }
/* ===== v274 teacher bell: computed notices (rpc teacher_notices), seen keys in LS ===== */
const NT = { n: 0, items: [] };
const ntSeen = () => { try { return JSON.parse(LS.get('mc_nt_seen') || '[]'); } catch(e){ return []; } };
function ntItems(d){ const it = [], fn = x => fmtStu(x || '');
  (d.claims || []).forEach(x => it.push({ k: 'c:' + x.sid + ':' + x.at, e: '🚨', t: '«' + fn(x.name) + '»: أحد دخل باسمي', s: 'اضغط عشان تصلحها', h: '#/t/class/' + x.cid, b: 'صلّحها' }));
  (d.pending || []).forEach(x => it.push({ k: 'p:' + x.cid + ':' + x.n, e: '🙋', t: x.n === 1 ? 'طالب جديد ينتظر موافقتك' : x.n + ' طلاب ينتظرون موافقتك', s: 'صف ' + x.cls, h: '#/t/class/' + x.cid, b: 'افتح' }));
  (d.ended || []).forEach(x => it.push({ k: 'e:' + x.g, e: '🏆', t: 'خلص «' + x.title + '»', s: x.win ? 'الفايز: ' + fn(x.win) : 'ما لعب أحد', h: '#/t/results/' + x.cid + '/' + x.comp }));
  (d.idle || []).forEach(x => it.push({ k: 'i:' + x.g + ':' + d.today, e: '😴', t: (x.n === 1 ? 'طالب ما لعب' : x.n + ' ما لعبوا') + ' من 3 أيام', s: (x.names || []).map(fn).map(n => n.split(' ')[0]).join('، ') + (x.n > 3 ? ' وغيرهم' : ''), h: '#/t/ch/' + x.g, b: 'ذكّرهم' }));
  (d.yd || []).forEach(x => it.push({ k: 'y:' + x.g + ':' + d.yday, e: '📊', t: 'ملخص ' + (cfDays(d.yday, d.today) === 1 ? 'أمس' : 'آخر يوم دراسي') + ': لعب ' + x.p + ' من ' + x.n, s: x.title, h: '#/t/ch/' + x.g }));
  return it; }
async function ntLoad(){ try { const d = await rpc('teacher_notices'), del = ntDel(); NT.items = ntItems(d || {}).filter(x => del.indexOf(x.k) < 0); } catch(e){ return; }
  NBX.c = NT.items.filter(x => x.k.indexOf('c:') === 0).length; nbCls();
  const seen = ntSeen(); NT.n = NT.items.filter(x => seen.indexOf(x.k) < 0).length;
  document.querySelectorAll('.t-bell-n').forEach(el => { el.hidden = !NT.n; el.textContent = NT.n > 9 ? '9+' : NT.n; }); }
const ntDel = () => { try { return JSON.parse(LS.get('mc_nt_del') || '[]'); } catch(e){ return []; } };
function ntHide(keys){ try { LS.set('mc_nt_del', JSON.stringify(ntDel().concat(keys).slice(-200))); } catch(e){} NT.items = NT.items.filter(x => keys.indexOf(x.k) < 0); }
function ntSheet(){ const seen = ntSeen(), it = NT.items.slice().sort((a, b) => (seen.indexOf(a.k) >= 0) - (seen.indexOf(b.k) >= 0));
  const h = `<div class="aw-sheet nt-sheet"><div class="nt-hd"><h3>الإشعارات</h3>${it.length > 1 ? '<button class="nt-all" data-act="nt-clear">مسح الكل</button>' : ''}</div>${it.length ? it.map(x => `<div class="nt-r"><button class="nt-i${seen.indexOf(x.k) < 0 ? ' new' : ''}" data-act="nt-go" data-h="${esc(x.h)}"><i>${x.e}</i><span class="grow"><b>${esc(x.t)}</b><small>${esc(x.s || '')}</small></span>${x.b ? `<em>${x.b}</em>` : ''}</button><button class="nt-x" data-act="nt-del" data-k="${esc(x.k)}" aria-label="حذف الإشعار">✕</button></div>`).join('') : '<div class="nt-empty">ما فيه شي جديد 👌</div>'}</div>`;
  const cur = document.querySelector('.nt-sheet'); if (cur) cur.outerHTML = h; else modal(h);
  try { LS.set('mc_nt_seen', JSON.stringify(seen.concat(NT.items.map(x => x.k).filter(k => seen.indexOf(k) < 0)).slice(-80))); } catch(e){}
  NT.n = 0; document.querySelectorAll('.t-bell-n').forEach(el => { el.hidden = true; }); }
ACTS['t-bell'] = async () => { ntSheet(); await ntLoad(); if (document.querySelector('.nt-sheet')) ntSheet(); };
ACTS['nt-del'] = t => { ntHide([t.dataset.k]); ntSheet(); };
ACTS['nt-clear'] = () => { ntHide(NT.items.map(x => x.k)); ntSheet(); };
ACTS['nt-go'] = t => { closeModals(); go(t.dataset.h); };
const navIc = n => n[3] ? n[2] + (n[0] === 'admin/rep' ? admNb() : '') : n[0] === 'new' ? NAV_SQ : NAV_LN[n[0]] ? NAV_LN[n[0]] + nbHtml(n[0]) : ic(n[2]);

const LS_TNEWLBL = () => true;
function shell(title, body, active, top, back){
  return `<div class="t-top"><div class="brand">${back ? (back.indexOf('act:') === 0 ? `<button class="icon-btn back-btn" data-act="${back.slice(4)}" aria-label="رجوع">${ic('back')}</button>` : `<a class="icon-btn back-btn" href="${back}" aria-label="رجوع">${ic('back')}</a>`) : LOGO_S}<span class="t-title${String(title).length > 19 ? ' t-xl' : String(title).length > 13 ? ' t-lg' : ''}">${esc(title)}</span></div><div class="t-acts">${top || ''}<button class="t-bell" data-act="t-bell" aria-label="الإشعارات">${ic('bell')}<em class="t-bell-n"${NT.n ? '' : ' hidden'}>${NT.n > 9 ? '9+' : NT.n}</em></button><button class="t-av" data-act="t-menu" aria-label="حسابي">${avatarHtml('t-av-img')}<i class="av-dot"${profMiss().length ? '' : ' hidden'}></i></button></div></div>` +
    `<div class="t-body">${body}</div>` +
    `<nav class="t-nav${admMode() ? ' adm-nav' : ''}" data-k="${admMode() ? 'a' : 't'}" aria-label="القائمة"><span class="lens" style="--i:${NAVI.prev}"></span>${curNav().map(n => `<a href="#/t/${n[0]}" class="${n[0] === active ? 'on' : ''}${n[0] === 'new' ? ' t-sq' : ''}"${n[0] === 'new' ? ' aria-label="تحدي جديد"' : ''}>${navIc(n)}${n[0] === 'new' && !LS_TNEWLBL() ? '' : `<span>${n[1]}</span>`}</a>`).join('')}</nav>` + (setTimeout(nbPending, 0) && '');
}
const NAVI = { prev: 0 };
const PCACHE = {}; // last rendered teacher page per hash, shown instantly while fresh data loads
/* v422 (Khalid: 1-2s blank on every screen after reopen): keep the main tabs' last render across app restarts */
const PC_KEEP = ['#/t/home', '#/t/classes', '#/t/questions', '#/t/settings', '#/t/comps'];
function pcSave(){ try { const o = { _u: T.user && T.user.id }; PC_KEEP.forEach(h => { if (PCACHE[h]) o[h] = PCACHE[h]; }); LS.set('mc_pc', JSON.stringify(o)); } catch(e){} }
function pcLoad(uid){ try { const o = JSON.parse(LS.get('mc_pc') || '{}'); if (o._u && o._u !== uid) { LS.del('mc_pc'); return; } Object.keys(o).forEach(h => { if (h !== '_u' && !PCACHE[h]) PCACHE[h] = o[h]; }); } catch(e){} }
/* appearance: light / dark / auto */
const MQ = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
function applyMode(){
  /* v698: students and game screens stay dark; the teacher chooses فاتح / داكن / تلقائي (default داكن) */
  const wide = document.body.classList.contains('wide'), m = LS.get('mc_mode') || 'dark';
  const dark = !wide || !!document.querySelector('.ta') || m === 'dark' || (m === 'auto' && !!(MQ && MQ.matches));
  document.body.classList.toggle('dark', dark);
  applyLook();
  const meta = document.querySelector('meta[name=theme-color]'); if (meta) meta.content = dark && document.body.classList.contains('wide') ? '#161112' : '#C8102E';
}
if (MQ && MQ.addEventListener) MQ.addEventListener('change', applyMode);
const MODE_AR = { light: 'فاتح', dark: 'داكن', auto: 'تلقائي' };
function modeSeg(){ const m = LS.get('mc_mode') || 'dark'; return `<div class="tabs mode-seg">${['light', 'dark', 'auto'].map(k => `<button type="button" class="${m === k ? 'on' : ''}" data-act="set-mode" data-v="${k}">${ic(k === 'light' ? 'sun' : k === 'dark' ? 'moon' : 'gear')} ${MODE_AR[k]}</button>`).join('')}</div>`; }
ACTS['set-mode'] = t => { LS.set('mc_mode', t.dataset.v); applyMode(); t.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t)); const v = document.getElementById('mode-val'); if (v) v.textContent = MODE_AR[t.dataset.v]; };
/* iOS-style push navigation: sub pages slide in, back slides out, swipe back from anywhere */
const NS = { stack: [], cur: null, keepY: null, swipe: false };
function pgBg(){ const tb = $app.querySelector(':scope > .t-body'), d = document.documentElement.style; d.setProperty('--pgh', innerHeight + 'px'); d.setProperty('--pgy', (tb ? -tb.getBoundingClientRect().top : 0) + 'px'); }
function snapLayer(html, y, cls){
  const r = $app.getBoundingClientRect();
  const L = document.createElement('div'); L.className = 'pg-layer ' + (cls || '');
  L.innerHTML = `<div class="pg-in" style="left:${r.left}px;width:${r.width}px"><div class="pg-sc" style="transform:translateY(${-y}px)">${html}</div></div>`;
  document.body.appendChild(L);
  const tt = L.querySelector('.pg-sc > .t-top'); if (tt && y > 0) { const c = tt.cloneNode(true); c.classList.add('pg-tt'); L.firstChild.prepend(c); tt.style.visibility = 'hidden'; }
  return L;
}
/* v485 (Khalid: the header «shakes» when a page opens): the bell and the avatar are the same on every page, so they stay put
   while the pages slide under them, instead of two copies sliding past each other */
function actsPin(ms){
  document.querySelectorAll('.pg-acts').forEach(e => e.remove());
  const src = [...$app.querySelectorAll(':scope > .t-top .t-bell, :scope > .t-top .t-av')]; if (!src.length) return;
  const box = document.createElement('div'); box.className = 'pg-acts';
  src.forEach(e => { const r = e.getBoundingClientRect(), c = e.cloneNode(true); c.removeAttribute('data-act'); c.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;margin:0`; box.appendChild(c); });
  document.body.appendChild(box); document.documentElement.classList.add('pg-pin');
  clearTimeout(actsPin.t); actsPin.t = setTimeout(() => { box.remove(); if (!document.querySelector('.pg-acts')) document.documentElement.classList.remove('pg-pin'); }, ms);
}
const pageEls = () => [...$app.querySelectorAll(':scope > .t-top, :scope > .t-body, :scope > .sh.s-tabpg')];
function view(title, body, active, top, back){
  const h = location.hash, prev = NS.cur, first = h !== prev;
  if (first && body.indexOf('<div class="spin"></div>') === 0) {
    if ((!NS.pend || NS.pend.h !== h) && $app.querySelector(':scope > .t-body')) NS.pend = { h, html: pageEls().map(e => e.outerHTML).join(''), y: scrollY };
    return viewRaw(title, body, active, top, back);
  }
  const pend = NS.pend && NS.pend.h === h ? NS.pend : null; NS.pend = null;
  let mode = null, oldHtml = pend ? pend.html : '', oldY = pend ? pend.y : scrollY;
  if (first && prev != null && (pend || $app.querySelector(':scope > .t-body')) && h.indexOf('#/t') === 0) {
    const tp = NS.stack[NS.stack.length - 1];
    if (tp && tp.h === h) mode = 'pop';
    else if (back) mode = 'push';
    else NS.stack = [];
    if (mode && !pend) oldHtml = pageEls().map(e => e.outerHTML).join('');
    if (mode === 'push') NS.stack.push({ h: prev, html: oldHtml, y: oldY });
  }
  const keep = !first ? (NS.keepY != null ? NS.keepY : scrollY) : null; NS.keepY = null;
  if (!first && NS.anim) {
    const cur = pageEls().map(e => getComputedStyle(e).transform);
    viewRaw(title, body, active, top, back); window.scrollTo(0, keep);
    pageEls().forEach((e, i) => { e.style.transition = 'none'; e.style.transform = cur[i] && cur[i] !== 'none' ? cur[i] : ''; });
    requestAnimationFrame(() => requestAnimationFrame(() => pageEls().forEach(e => { e.style.transition = 'transform .25s cubic-bezier(.2,.8,.2,1)'; e.style.transform = ''; })));
    return;
  }
  viewRaw(title, body, active, top, back);
  NS.cur = h;
  if (keep != null) window.scrollTo(0, keep);
  if (mode === 'pop') { const e = NS.stack.pop(); window.scrollTo(0, e.y); }
  if (NS.swipe) { NS.swipe = false; document.querySelectorAll('.pg-layer').forEach(x => x.remove()); $app.classList.remove('pg-anim'); return; }
  if (!mode || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const els = pageEls(), W = $app.offsetWidth;
  actsPin(mode === 'push' ? 380 : 340);
  if (mode === 'push') {
    const L = snapLayer(oldHtml, oldY, 'under');
    els.forEach(e => { e.style.transition = 'none'; e.style.transform = `translateX(${-W}px)`; });
    pgBg(); $app.classList.add('pg-anim');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      els.forEach(e => { e.style.transition = 'transform .34s cubic-bezier(.2,.8,.2,1)'; e.style.transform = ''; });
      L.firstChild.style.transition = 'transform .34s cubic-bezier(.2,.8,.2,1)'; L.firstChild.style.transform = `translateX(${W * .3}px)`; L.classList.add('dim');
    }));
    NS.anim = true; setTimeout(() => { L.remove(); pageEls().forEach(e => { e.style.transition = ''; e.style.transform = ''; }); $app.classList.remove('pg-anim'); NS.anim = false; }, 380);
  } else {
    const L = snapLayer(oldHtml, oldY, 'over');
    els.forEach(e => { e.style.transition = 'none'; e.style.transform = `translateX(${W * .3}px)`; });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      els.forEach(e => { e.style.transition = 'transform .3s cubic-bezier(.2,.8,.2,1)'; e.style.transform = ''; });
      L.firstChild.style.transition = 'transform .3s cubic-bezier(.2,.8,.2,1)'; L.firstChild.style.transform = `translateX(${-W}px)`;
    }));
    NS.anim = true; setTimeout(() => { L.remove(); pageEls().forEach(e => { e.style.transition = ''; e.style.transform = ''; }); NS.anim = false; }, 340);
  }
}
function viewRaw(title, body, active, top, back){
  applyMode();
  // a slow page that finishes loading after the user already moved to another tab must not take over the screen
  if (location.hash.indexOf('#/t') === 0) {
    const hp = (location.hash.match(/^#\/t\/([a-z]+)/) || [])[1] || 'home';
    const want = { class: 'classes', results: 'home', comps: 'home', qshare: 'questions' }[hp] || hp;
    const isTab = k => NAV.some(n => n[0] === k);
    if (!admMode() && isTab(want) && isTab(active) && active !== want) return;
    if (body.indexOf('<div class="spin"></div>') !== 0) { PCACHE[location.hash] = { title, body, top, back }; if (PC_KEEP.includes(location.hash)) { clearTimeout(pcSave.t); pcSave.t = setTimeout(pcSave, 800); } }
  }
  const i0 = curNav().findIndex(n => n[0] === active), i = Math.max(0, i0);
  const nav0 = $app.querySelector(':scope > .t-nav'), nav = nav0 && nav0.dataset.k === (admMode() ? 'a' : 't') ? nav0 : null, oldTop = $app.querySelector(':scope > .t-top'), oldBody = $app.querySelector(':scope > .t-body');
  /* v629: cached page then identical fresh page → don't rebuild (stops icons/pictures flashing) */
  const vk = location.hash + '\u0001' + title + '\u0001' + body + '\u0001' + (top || '') + '\u0001' + (back || '') + '\u0001' + active, vl = viewRaw.last;
  viewRaw.last = { k: vk, t: Date.now(), pc: !!viewRaw.fromCache };
  if (nav && oldTop && oldBody && vl && vl.pc && vl.k === vk && Date.now() - vl.t < 8000) { viewRaw.last = vl; if (!viewRaw.fromCache) vl.pc = false; return; }
  if (nav && oldTop && oldBody) {
    // keep the tab bar on screen; swap only the header and the page
    const tmp = document.createElement('div'); tmp.innerHTML = shell(title, body, active, top, back);
    const nTop = tmp.querySelector('.t-top'), oAv = oldTop.querySelector('.t-av'), nAv = nTop.querySelector('.t-av'), oB = oldTop.querySelector('.t-bell'), nB = nTop.querySelector('.t-bell');
    /* v622: move the unchanged avatar and bell buttons into the new header, so the picture doesn't flash */
    if (oAv && nAv && oAv.innerHTML === nAv.innerHTML) nAv.replaceWith(oAv);
    if (oB && nB && oB.innerHTML === nB.innerHTML) nB.replaceWith(oB);
    oldTop.replaceWith(nTop); oldBody.replaceWith(tmp.querySelector('.t-body'));
    nav.querySelectorAll('a').forEach((a, j) => a.classList.toggle('on', j === i0));
    const lens = nav.querySelector('.lens'); if (lens) { lens.style.opacity = i0 < 0 ? '0' : ''; lensMove(nav, i); }
    NAVI.prev = i; window.scrollTo(0, 0); return;
  }
  $app.innerHTML = shell(title, body, active, top, back); window.scrollTo(0, 0);
  const lens = $app.querySelector('.lens');
  if (lens && i0 < 0) lens.style.opacity = '0';
  if (lens) requestAnimationFrame(() => requestAnimationFrame(() => { lensMove($app.querySelector('.t-nav'), i); NAVI.prev = i; }));
}
/* liquid-glass lens: drag across the tab bar (teacher .t-nav and student .s-nav) */
(function(){
  let drag = null;
  const items = nav => [...nav.querySelectorAll(':scope > a, :scope > button')];
  const idxAt = (nav, x) => { const n = items(nav).length, r = nav.getBoundingClientRect(), w = r.width / n; return Math.max(0, Math.min(n - 1, Math.floor((r.right - x) / w))); };
  /* v813: a cancelled touch (iOS turns it into a scroll) left the lens under the touched tab while another tab stayed marked → two highlighted tabs. Put the lens back under the real tab. */
  const back = d => { if (!d || !d.lens || !d.nav.isConnected) return; const k = items(d.nav).findIndex(el => el.classList.contains('on')); if (k >= 0) { d.lens.style.setProperty('--i', k); d.nav.dataset.cur = String(k); } };
  const reset = () => { if (drag && drag.lens) { drag.lens.classList.remove('drag', 'live'); back(drag); } if (drag) items(drag.nav).forEach(el => el.classList.remove('hover')); drag = null; };
  document.addEventListener('touchcancel', reset, { passive: true });
  document.addEventListener('touchstart', e => {
    reset();
    const nav = e.target.closest && e.target.closest('.t-nav,.s-nav'); if (!nav || e.touches.length > 1) return;
    drag = { nav, lens: nav.querySelector('.lens'), x0: e.touches[0].clientX, y0: e.touches[0].clientY, moved: false };
    if (drag.lens) { const k = idxAt(nav, e.touches[0].clientX); drag.lens.classList.add('drag'); drag.lens.style.setProperty('--i', k); items(nav).forEach((el, j) => el.classList.toggle('hover', j === k)); }
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!drag || !drag.nav.isConnected || !drag.lens) { drag = null; return; }
    const x = e.touches[0].clientX; if (Math.abs(x - drag.x0) > 6) drag.moved = true;
    if (!drag.moved) return;
    e.preventDefault();
    const n = items(drag.nav).length, r = drag.nav.getBoundingClientRect(), w = r.width / n, pos = Math.max(0, Math.min(n - 1, (r.right - x) / w - .5));
    drag.lens.classList.add('drag', 'live'); drag.lens.style.setProperty('--i', pos);
    const k = idxAt(drag.nav, x); items(drag.nav).forEach((el, j) => el.classList.toggle('hover', j === k));
  }, { passive: false });
  document.addEventListener('touchend', e => {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.lens) setTimeout(() => d.lens.classList.remove('drag', 'live'), d.moved ? 0 : 70);
    items(d.nav).forEach(el => el.classList.remove('hover'));
    if (!d.moved && d.lens && Math.abs(e.changedTouches[0].clientY - d.y0) > 12) { back(d); return; } /* v813: finger slid up/down = no tap, no click follows */
    if (!d.moved && d.lens) { /* v257: tap → mark the tab at once, don't wait for the page to load */
      const k = idxAt(d.nav, e.changedTouches[0].clientX); d.nav.dataset.cur = String(k); if (d.nav.classList.contains('t-nav')) NAVI.prev = k; else S.navPrev = k;
      items(d.nav).forEach((el, j) => el.classList.toggle('on', j === k)); return; }
    if (!d.moved || !d.lens) return;
    const k = idxAt(d.nav, e.changedTouches[0].clientX); d.lens.style.setProperty('--i', k); d.nav.dataset.cur = String(k); if (d.nav.classList.contains('t-nav')) NAVI.prev = k; else S.navPrev = k;
    const el = items(d.nav)[k];
    if (d.nav.classList.contains('t-nav')) { const h = '#/t/' + curNav()[k][0]; if (location.hash !== h) location.hash = h; }
    else if (el && !el.classList.contains('on')) el.click();
  });
})();
function go(h){ if (location.hash === h) route(); else location.hash = h; }

/* ---- auth ---- */
function authFormHtml(){
  const up = T.authMode === 'up';
  return `<form class="card col" data-form="t-auth" autocomplete="on" method="post" action="#">
    <div class="tabs"><button type="button" class="${up ? '' : 'on'}" data-act="t-mode" data-mode="in">تسجيل الدخول</button><button type="button" class="${up ? 'on' : ''}" data-act="t-mode" data-mode="up">إنشاء حساب</button></div>
    ${up ? '<div class="field"><label for="a-name">الاسم</label><input class="input" id="a-name" name="name" required></div>' : ''}
    <div class="field"><label for="a-email">البريد الإلكتروني</label><input class="input" id="a-email" name="email" type="email" required dir="ltr" value="${esc(T.authEmail || '')}" placeholder="example@school.edu.kw" autocomplete="username" autocapitalize="off" spellcheck="false"></div>
    <div class="field"><label for="a-pw">كلمة المرور</label><input class="input" id="a-pw" name="password" type="password" required minlength="6" dir="ltr" aria-describedby="a-pw-h" autocomplete="${up ? 'new-password' : 'current-password'}"><small class="sub" id="a-pw-h">${up ? '6 أحرف على الأقل' : ''}</small></div>
    ${up ? '' : '<button type="button" class="link forgot" data-act="t-forgot">نسيت كلمة المرور؟</button>'}
    <div id="aerr"></div>
    <button class="btn" type="submit">${up ? 'إنشاء حساب المعلم' : 'دخول المعلم'}</button>
    ${!up && bioOn() ? '<button type="button" class="bio-ic" id="bio-ic" data-act="t-bio" aria-label="الدخول بالبصمة">' + BIO_FACE + '</button>' : ''}
    ${cfg.GOOGLE_LOGIN ? '<button type="button" class="btn ghost" data-act="t-oauth" data-p="google">المتابعة باستخدام Google</button>' : ''}
    ${cfg.APPLE_LOGIN ? '<button type="button" class="btn ghost" data-act="t-oauth" data-p="apple">المتابعة باستخدام Apple</button>' : ''}
  </form>`;
}
function teacherAuth(){
  document.body.classList.remove('ar-lock');
  $app.innerHTML = `
  <div class="ta"><div class="hero lg-rays"><img class="ta-hero lg" src="img/intro-a.webp?v=1" decoding="sync" alt="" draggable="false"><img class="ta-wm lg-wm" src="img/wordmark2.webp?v=1" decoding="sync" alt="تحدي الستين، منصة تحديات تعليمية" draggable="false"></div>
  <div class="pad col">${authFormHtml()}
  <button class="ta-stu" data-act="go-student">🎒 أنت طالب؟ <b>ادخل برمزك</b></button>
  ${isStandalone() ? '' : '<a class="ta-about" href="about.html">تعرّف على تحدي الستين ‹</a>'}</div></div>`;
  try { applyMode(); } catch (e) {} /* v805: login is always dark Night Sea, also right after logout */
  try { bioIcon(); } catch (e) {} /* v839 (Khalid): Face ID runs only when the button is tapped, not on app open */
}
ACTS['t-forgot'] = async () => {
  const cur = (document.getElementById('a-email') || {}).value || '';
  const email = await ask('سنرسل رابطاً لتعيين كلمة مرور جديدة إلى بريدك.', { title: 'استعادة كلمة المرور', input: cur, placeholder: 'example@school.edu.kw', dir: 'ltr', email: true, ok: 'إرسال الرابط', danger: false });
  if (!email) return;
  const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: location.origin + location.pathname });
  if (error) return toast('تعذّر إرسال الرابط: ' + errMsg(error));
  ask(`أرسلنا رابط الاستعادة إلى ${email.trim()}.\n\nالخطوة التالية: افتح الرسالة واضغط الرابط، وستظهر لك خانة كلمة المرور الجديدة. إذا لم تصل خلال دقائق فافحص مجلد الرسائل غير المرغوبة.`, { title: 'تم الإرسال ✉️', alert: true, ok: 'حسناً', danger: false });
};
/* returning from an e-mail link (sign-up confirm / password recovery) */
async function authReturn(){
  const h = location.hash, rec = /type=recovery/.test(h);
  const err = (h.match(/error_description=([^&]+)/) || [])[1];
  /* links made before v278 had «#/t/home#access_token=…», which supabase-js can't read: set the session by hand */
  const at = (h.match(/access_token=([^&#]+)/) || [])[1], rt = (h.match(/refresh_token=([^&#]+)/) || [])[1];
  const ss = await sb.auth.getSession();
  if (at && rt && !(ss.data && ss.data.session)) { try { await sb.auth.setSession({ access_token: decodeURIComponent(at), refresh_token: decodeURIComponent(rt) }); } catch(e){} }
  history.replaceState(null, '', location.pathname + '#/t/home');
  if (err) toast(decodeURIComponent(err.replace(/\+/g, ' ')));
  await teacherRoute();
  if (rec) newPassword();
}
function newPassword(){
  modal(`<h3>كلمة مرور جديدة</h3><form class="col" data-form="st-pass-save"><div class="field"><label for="np">كلمة المرور الجديدة</label><input class="input" id="np" name="p1" type="password" minlength="6" required dir="ltr" autocomplete="new-password"></div><p class="sub">6 أحرف على الأقل.</p><button class="btn" type="submit">حفظ</button></form>`);
  setTimeout(() => { const i = document.getElementById('np'); if (i) i.focus(); }, 80);
}
ACTS['t-mode'] = t => {
  T.authMode = t.dataset.mode;
  const f = document.querySelector('.ta form.card');
  if (!f) return teacherAuth();
  const y = window.scrollY, em = f.querySelector('#a-email'); if (em) T.authEmail = em.value;
  f.outerHTML = authFormHtml(); try { bioIcon(); } catch (e) {} window.scrollTo(0, y); /* swap only the form: hero image stays, no flash/jump */
};
ACTS['t-oauth'] = async t => {
  const { error } = await sb.auth.signInWithOAuth({ provider: t.dataset.p, options: { redirectTo: location.origin + location.pathname + '#/t/home' } });
  if (error) toast(errMsg(error));
};
ACTS['t-bio'] = async () => {
  const box = document.getElementById('aerr');
  try {
    await BIO().verifyIdentity({ reason: 'الدخول إلى تحدي الستين' });
    const c = await BIO().getCredentials({ server: BIO_SRV });
    const { error } = await sb.auth.signInWithPassword({ email: c.username, password: c.password });
    if (error) { await bioOff(); teacherAuth(); const b = document.getElementById('aerr'); if (b) b.innerHTML = '<div class="err">تغيّرت كلمة المرور. سجّل دخولك مرة وحدة وفعّل Face ID من جديد.</div>'; return; }
    go('#/t/home');
  } catch(e){ if (box && !/cancel/i.test(String((e && e.message) || ''))) box.innerHTML = '<div class="err">ما تأكدت البصمة. جرّب مرة ثانية أو ادخل بكلمة المرور.</div>'; }
};
/* v551 teacher lock: Face ID when coming back to the app after a minute (option in «حسابي», app only) */
const lockOn = () => !!BIO() && LS.get('mc_lock') === '1' && hasTeacher();
async function lockCheck(){
  if (!lockOn() || document.getElementById('lockov')) return;
  const o = document.createElement('div'); o.id = 'lockov';
  o.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;color:#fff;font-family:inherit';
  o.innerHTML = '<div style="font-size:64px">🔒</div><b style="font-size:20px">تحدي الستين مقفل</b><button class="btn" data-lk="open" style="max-width:280px;width:100%">افتح بالوجه</button><button class="link" data-lk="out" style="color:#C7C7CC">تسجيل الخروج</button>';
  document.body.appendChild(o);
  const tryOpen = async () => { try { await BIO().verifyIdentity({ reason: 'فتح تحدي الستين' }); o.remove(); } catch(e){} };
  o.addEventListener('click', e => { const k = e.target.closest('[data-lk]'); if (!k) return; if (k.dataset.lk === 'open') tryOpen(); else { o.remove(); ACTS['t-logout'](); } });
  tryOpen();
}
{ let hid = 0;
  document.addEventListener('visibilitychange', () => { if (document.hidden) hid = Date.now(); else if (hid && Date.now() - hid > 60000) { hid = 0; lockCheck(); } });
  setTimeout(lockCheck, 200); }
ACTS['st-lock'] = async () => {
  if (LS.get('mc_lock') === '1') { LS.del('mc_lock'); toast('انوقف القفل'); return tAccount(); }
  if (!(await bioAvail())) return toast('فعّل Face ID من إعدادات الآيفون أول');
  try { await BIO().verifyIdentity({ reason: 'تفعيل القفل' }); LS.set('mc_lock', '1'); toast('تفعّل القفل ✓'); tAccount(); } catch(e){}
};
const pwBad = v => /[^\x20-\x7E]/.test(String(v || ''));
const PW_MSG = 'كلمة المرور بأحرف وأرقام إنجليزية فقط (بدون عربي)';
const latinDig = v => String(v || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
ACTS['t-auth'] = async f => {
  const box = document.getElementById('aerr');
  box.innerHTML = '';
  const email = f.email.value.trim(), raw = f.password.value, password = latinDig(raw);
  try {
    if (T.authMode === 'up') {
      if (pwBad(raw)) throw new Error(PW_MSG);
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { name: (f.name.value || '').trim() }, emailRedirectTo: location.origin + location.pathname } });
      if (error) throw error;
      if (data.user && data.user.identities && !data.user.identities.length) { T.authMode = 'in'; T.authEmail = email; teacherAuth(); const b2 = document.getElementById('aerr'); if (b2) b2.innerHTML = '<div class="err">هذا البريد عنده حساب. سجّل الدخول بكلمة المرور.</div>'; return; }
      if (!data.session) { T.authEmail = email; return tCheckMail(email); }
    } else {
      let used = password;
      let { error } = await sb.auth.signInWithPassword({ email, password });
      if (error && raw !== password) { used = raw; ({ error } = await sb.auth.signInWithPassword({ email, password: raw })); }
      if (error) throw error;
      go('#/t/home'); bioOffer(email, used); return;
    }
    go('#/t/home');
  } catch(e){ box.innerHTML = `<div class="err">${esc(errMsg(e))}</div>`; }
};
/* after sign-up: one clear screen instead of a small line under the form */
function tCheckMail(email){
  const card = document.querySelector('form[data-form="t-auth"]'); if (!card) return;
  const gm = /@(gmail|googlemail)\.com$/i.test(email), ol = /@(outlook|hotmail|live|moe\.edu\.kw)/i.test(email);
  card.outerHTML = `<div class="card col cm-mail"><div class="cm-ic">📩</div><h2>تحقق من بريدك</h2>
    <p>أرسلنا رابط التفعيل إلى</p><b dir="ltr" class="cm-em">${esc(email)}</b>
    <p class="sub">افتح الرسالة واضغط الرابط، وبيدخلك على طول. ما وصلت؟ شوف مجلد الرسائل غير المرغوبة.</p>
    ${gm ? '<a class="btn" href="https://mail.google.com/mail/u/0/#inbox" target="_blank" rel="noopener">افتح Gmail</a>' : ol ? '<a class="btn" href="https://outlook.office.com/mail/" target="_blank" rel="noopener">افتح البريد</a>' : ''}
    <button class="btn ${gm || ol ? 'soft' : ''}" data-act="t-resend" id="t-resend">أعد إرسال الرسالة</button>
    <button class="btn ghost" data-act="t-mode" data-mode="in">فعّلت الحساب؟ سجّل الدخول</button></div>`;
  tResendCd(document.getElementById('t-resend'));
  scrollTo(0, 0);
}
ACTS['t-resend'] = async t => { const email = T.authEmail; if (!email || t.disabled) return; t.disabled = true;
  const { error } = await sb.auth.resend({ type: 'signup', email, options: { emailRedirectTo: location.origin + location.pathname } });
  if (error) { t.disabled = false; return toast(/rate|seconds|security/i.test(error.message || '') ? 'انتظر شوي وحاول مرة ثانية' : errMsg(error)); }
  toast('أرسلناها مرة ثانية ✓'); tResendCd(t); };
function tResendCd(t){ if (!t) return; let n = 60; t.disabled = true; t.textContent = 'أعد الإرسال بعد ' + n + ' ث';
  const iv = setInterval(() => { n--; if (!document.body.contains(t)) return clearInterval(iv); if (n <= 0) { clearInterval(iv); t.disabled = false; t.textContent = 'أعد إرسال الرسالة'; } else t.textContent = 'أعد الإرسال بعد ' + n + ' ث'; }, 1000); }
ACTS['t-logout'] = async () => { T.loggedOut = 1; teacherAuth.asked = 1; if (LS.get('mc_tpush') === '1') await tPushStop(); LS.del('mc_pc'); Object.keys(PCACHE).forEach(h => delete PCACHE[h]); await sb.auth.signOut(); T.user = null; teacherAuth(); };

/* ---- admin: dashboard + support access (view only until «تفعيل الدعم») ---- */
const ADM = { st: null, tab: 'act', d: null };
const ADM_READ = /^(admin_|question_pool|question_stats|shared_preview|teacher_bracket|teacher_class_results|teacher_comp_bracket|teacher_comp_results|teacher_student_report)/;
const admView = () => !!(ADM.st && ADM.st.act && !ADM.st.act.can_write && location.hash.indexOf('#/t') === 0);
const admFake = new Proxy(function(){}, { get(t, k){ if (k === 'then') return r => r({ data: null, error: { message: 'adm_view' } }); return () => admFake; } });
(function(){
  const from = sb.from.bind(sb), call = sb.rpc.bind(sb);
  sb.from = n => { const q = from(n); if (admView()) ['insert', 'update', 'upsert', 'delete'].forEach(k => { q[k] = () => admFake; }); return q; };
  sb.rpc = (n, a, o) => ((admView() && !ADM_READ.test(n)) || (ADM.st && ADM.st.act && n === 'delete_my_account')) ? admFake : call(n, a, o);
})();
async function admLoad(){ if (ADM.st) return ADM.st; try { ADM.st = await rpc('admin_state') || { is: false }; } catch(e){ ADM.st = { is: false }; } return ADM.st; }
function admApply(u){
  const a = ADM.st && ADM.st.act;
  T.user = a ? { id: a.teacher_id, email: a.email || '', app_metadata: {}, real: u } : u;
  let b = document.getElementById('adm-bar');
  document.documentElement.classList.toggle('admmode', !!a);
  if (!a) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'adm-bar'; document.body.appendChild(b); }
  b.className = a.can_write ? 'on' : '';
  const nm = esc(a.name || (a.email || '').split('@')[0]);
  b.innerHTML = `<span class="grow">${a.can_write ? '🛠 الدعم مفعّل · ' : '👁 '}${nm}</span>` +
    (a.can_write ? `<button data-act="adm-w" data-w="0">إيقاف الدعم</button>` : `<button data-act="adm-w" data-w="1">🛠 تفعيل الدعم</button>`) +
    `<button data-act="adm-exit">↩ اللوحة</button>`;
}
ACTS['adm-w'] = async t => {
  const on = t.dataset.w === '1', a = ADM.st.act;
  if (on && !await ask('أي تعديل ينحفظ في حسابه وباسمك.', { title: 'تفعيل الدعم؟', ok: 'تفعيل', danger: false })) return;
  try { ADM.st = await rpc('admin_act', { p_teacher: a.teacher_id, p_write: on }); admApply(T.user.real); toast(on ? 'الدعم مفعّل 🛠' : 'رجعت للمشاهدة 👁'); } catch(e){ toast(errMsg(e)); }
};
ACTS['adm-exit'] = async () => { try { await rpc('admin_act', { p_teacher: null }); } catch(e){} location.hash = '#/t/admin'; location.reload(); };
ACTS['adm-enter'] = async t => { try { await rpc('admin_act', { p_teacher: t.dataset.id, p_write: false }); location.hash = '#/t/home'; location.reload(); } catch(e){ toast(errMsg(e)); } };
ACTS['adm-tab'] = t => { ADM.tab = t.dataset.t; admRender(); };
const admAgo = d => { if (!d) return '—'; const day = t => { const z = new Date(t); z.setHours(0, 0, 0, 0); return z.getTime(); }; const x = Math.round((day(Date.now()) - day(d)) / 864e5); return x <= 0 ? 'اليوم' : x === 1 ? 'أمس' : x < 30 ? `قبل ${x} يوم` : new Date(d).toLocaleDateString('ar-KW', { day: 'numeric', month: 'long' }); };
const nf = n => Number(n || 0).toLocaleString('en-US');
async function tAdmin(p){
  if (!ADM.st.is) return tHome();
  p = p || []; const sub = p[0] || '';
  const act = sub === 'rate' || sub === 'met' || sub === 'rep' ? 'admin/more' : sub ? 'admin/' + sub : 'admin';
  const V = (title, body, back) => view(title, body, act, '', back);
  if (sub === 'rep') { V('البلاغات', '<div id="ad-fb"></div><div id="ad-rep"></div><div id="ad-none"></div>', '#/t/admin/more'); await Promise.all([admFb(), admReports()]);
    const n = document.getElementById('ad-none'); if (n && !(ADM.fb || []).length && !(ADM.rep || []).length) n.innerHTML = '<div class="ad-empty"><b>✅</b><p>ما فيه بلاغات</p></div>'; return; }
  if (sub === 'bank') return admBankPg(p[1], p[2] ? decodeURIComponent(p[2]) : null);
  if (sub === 'more') return V('المزيد', admMoreHtml());
  if (sub === 'rate') return admRate(p[1] === 's' ? 's' : 't');
  if (sub === 'met') { V('القياس', '<div id="ad-met"></div>', '#/t/admin/more'); return admMetrics(); }
  if (sub === 'arena') { V('التحدي العام', '<div class="spin"></div>'); return admArena(); }
  if (sub === 'wq') return admWq(p[1] || null, p[2] || null);
  if (!ADM.d) { V(sub === 'acc' ? 'الحسابات' : 'لوحة المشرف', '<div class="spin"></div>'); try { ADM.d = await rpc('admin_overview'); } catch(e){ return V('لوحة المشرف', `<p class="sub center">${esc(errMsg(e))}</p>`); } }
  if (sub === 'acc') return admAcc();
  admRender();
}
/* v487 rating popup (teacher after first student plays, student after 3rd round) */
const RT = { k: 't', s: 0, c: '' };
const rtKey = k => k === 's' ? 'mc_rt_s_' + String(S.token || '').slice(0, 12) : 'mc_rt_t_' + ((T.user && T.user.id) || '').slice(0, 12);
/* v552 (App Store 5.6.3): never ask on first launch; only after the app was opened on several different days */
const rtDays = k => { const key = rtKey(k) + '_d', day = new Date().toISOString().slice(0, 10); let a = []; try { a = JSON.parse(LS.get(key) || '[]'); } catch(e){} if (a.indexOf(day) < 0) { a.push(day); a = a.slice(-10); LS.set(key, JSON.stringify(a)); } return a.length; };
const rtDue = k => { if (RT['a' + k]) return false; if (rtDays(k) < 2) return false; const v = LS.get(rtKey(k)); return !v || (v !== 'done' && /^\d+$/.test(v) && Date.now() - +v > 14 * 864e5); };
/* v552 (Khalid): teacher is asked after his first challenge has finished, and never on the first day on this device */
async function rtTeacher(){ if (ADM.st && ADM.st.act) return; if (!rtDue('t') || rtTeacher.on) return; rtTeacher.on = 1;
  try { const r = await sb.from('competitions').select('id', { count: 'exact', head: true }).or('status.neq.active,end_date.lt.' + todayKW()); if (!(r.count > 0)) { rtTeacher.on = 0; return; } } catch(e){ rtTeacher.on = 0; return; }
  setTimeout(() => { if (location.hash.indexOf('#/t/home') === 0 && !document.querySelector('.modal-back')) rateAsk('t'); else rtTeacher.on = 0; }, 1500); }
function rateAsk(k){
  RT.k = k; RT.s = 0; RT.c = ''; RT['a' + k] = 1;
  modal(`<div class="rt-box"><div class="rt-e">${k === 's' ? '🎮' : '👋'}</div><h3>${k === 's' ? 'عجبتك اللعبة؟' : 'شرايك في تحدي الستين؟'}</h3><p class="sub">${k === 's' ? 'قيّمها بالنجوم' : 'رأيك يساعدنا نطوّرها'}</p>
    <div class="rt-stars">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-act="rt-s" data-v="${n}" aria-label="${n} نجوم">★</button>`).join('')}</div>
    <button type="button" class="link rt-cm" data-act="rt-cm">✍️ اكتب تعليق</button><p class="rt-ct" id="rt-ct" hidden></p>
    <div class="col"><button class="btn" id="rt-go" data-act="rt-send" disabled>إرسال</button><button class="btn ghost" data-act="rt-later">لاحقاً</button></div></div>`);
  rtMid();
}
const rtMid = () => { const m = [...document.querySelectorAll('.modal-back')].pop(); if (m) m.classList.add('rt-mid'); };
ACTS['rt-s'] = t => { RT.s = +t.dataset.v; t.parentElement.querySelectorAll('button').forEach((b, j) => b.classList.toggle('on', j < RT.s)); const g = document.getElementById('rt-go'); if (g) g.disabled = false; };
ACTS['rt-cm'] = () => {
  modal(`<div class="rt-in"><h3>اكتب تعليقك</h3><textarea class="input" id="rt-tx" maxlength="500" rows="5" placeholder="${RT.k === 's' ? 'شنو عجبك؟ وشنو ما عجبك؟' : 'شنو عجبك؟ وشنو نحسّن؟'}">${esc(RT.c)}</textarea><div class="col"><button class="btn" data-act="rt-cm-ok">تم</button></div></div>`); rtMid();
  setTimeout(() => { const x = document.getElementById('rt-tx'); if (x) x.focus(); }, 50); };
ACTS['rt-cm-ok'] = () => { const x = document.getElementById('rt-tx'); RT.c = x ? x.value.trim() : ''; const m = [...document.querySelectorAll('.modal-back')].pop(); if (m) m.remove();
  const c = document.getElementById('rt-ct'); if (c) { c.hidden = !RT.c; c.textContent = '«' + RT.c + '»'; } const k = document.querySelector('.rt-cm'); if (k && RT.c) k.textContent = '✏️ عدّل التعليق'; };
ACTS['rt-later'] = () => { const v = LS.get(rtKey(RT.k)); LS.set(rtKey(RT.k), v ? 'done' : String(Date.now())); closeModals(); };
ACTS['rt-send'] = async () => { if (!RT.s) return;
  try { await rpc(RT.k === 's' ? 'student_rate' : 'teacher_rate', RT.k === 's' ? { p_token: S.token, p_stars: RT.s, p_comment: RT.c || null } : { p_stars: RT.s, p_comment: RT.c || null }); } catch(e){}
  LS.set(rtKey(RT.k), 'done'); closeModals(); toast('شكراً 🙏'); };
const admIsTest = t => /e2e|اختبار آلي/i.test((t.email || '') + ' ' + (t.name || ''));
function admRender(){
  /* home: attention line (only when reports), 4 key numbers, one chart */
  const d = ADM.d, k = (n, l, e, id) => `<div class="ad-k"${id ? ` id="${id}"` : ''}><b>${n}</b><span>${l}</span>${e ? `<em>${e}</em>` : ''}</div>`;
  view('لوحة المشرف', `<div id="ad-att"></div>
    <div class="ad-k4">${k(nf(d.teachers), 'معلم', d.teachers_week ? `+${d.teachers_week} هالأسبوع` : '')}${k(nf(d.students), 'طالب', d.students_week ? `+${d.students_week} هالأسبوع` : '')}${k('—', 'لعبوا اليوم', '', 'ad-today')}${k(nf(d.rounds_week), 'جولة هالأسبوع', `اليوم ${nf(d.rounds_today)}`)}</div>
    <div id="ad-chart"></div>`, 'admin');
  admMetrics();
  Promise.all([admFb(), admReports()]).then(() => { const n = (ADM.fb || []).length + (ADM.rep || []).length, el = document.getElementById('ad-att');
    if (el && n) el.innerHTML = `<a class="ad-attn" href="#/t/admin/rep"><span>🚩</span><b class="grow">${n === 1 ? 'بلاغ واحد ينتظرك' : `${n} بلاغات تنتظرك`}</b><span class="set-chev">${ic('back')}</span></a>`;
    const nav = document.querySelector('.t-nav.adm-nav a[href="#/t/admin/rep"]'); if (nav && n && !nav.querySelector('.nb')) nav.insertAdjacentHTML('beforeend', admNb()); });
}
function admAcc(){
  const d = ADM.d, today = new Date().toDateString(), q = (ADM.q || '').trim();
  const L = (d.list || []).filter(t => !admIsTest(t) && (!q || (t.name || '').indexOf(q) >= 0 || (t.email || '').indexOf(q) >= 0)).sort(ADM.tab === 'new' ? (a, b) => new Date(b.created_at) - new Date(a.created_at) : (a, b) => b.rounds - a.rounds || new Date(b.last_sign_in_at || 0) - new Date(a.last_sign_in_at || 0));
  const rows = L.map(t => `<button class="ad-tr" data-act="adm-one" data-id="${t.id}"><span class="ad-av">${esc((t.name || '?')[0])}</span><span class="grow"><b>${esc(t.name || '')}${t.last_seen && Date.now() - new Date(t.last_seen) < 3 * 60e3 ? '<i class="ad-dot" title="متصل الحين"></i>' : ''}</b><small>${t.classes} صفوف · ${t.students} طالب · آخر دخول ${admAgo(t.last_sign_in_at)}</small></span><span class="ad-n"><b>${nf(t.rounds)}</b><small>جولة</small></span></button>`).join('') || '<p class="sub center">ما في نتائج</p>';
  if (document.getElementById('ad-list')) { document.getElementById('ad-list').innerHTML = rows; return; }
  view('الحسابات', `<input class="input ad-q" id="ad-q" type="search" placeholder="🔍 ابحث باسم المعلم" value="${esc(q)}">
    <div class="ad-segs"><button data-act="adm-tab" data-t="act" class="${ADM.tab === 'act' ? 'on' : ''}">الأنشط</button><button data-act="adm-tab" data-t="new" class="${ADM.tab === 'new' ? 'on' : ''}">الجدد</button></div>
    <div class="ad-rows" id="ad-list">${rows}</div><p class="sub center">النقطة الخضراء: متصل الحين · الجولات آخر 7 أيام</p>`, 'admin/acc');
}
document.addEventListener('input', e => { if (e.target.id === 'ad-q') { ADM.q = e.target.value; admAcc(); } });
function admMoreHtml(){
  const r = ADM.rt || {}, st = k => r[k] && r[k].n ? `⭐ ${r[k].avg} · ${r[k].n}` : '';
  return sGrp('الآراء', [
    sRow({ act: 'go', attrs: 'data-h="#/t/admin/rate/t"', icon: 'star', label: 'تقييمات المعلمين', val: st('t') }),
    sRow({ act: 'go', attrs: 'data-h="#/t/admin/rate/s"', icon: 'star', label: 'تقييمات الطلبة', val: st('s') })]) +
    sGrp('أدوات', [
    sRow({ act: 'go', attrs: 'data-h="#/t/admin/rep"', icon: 'flag', label: 'البلاغات', sub: 'بلاغات الأسئلة والملاحظات' }),
    sRow({ act: 'go', attrs: 'data-h="#/t/admin/met"', icon: 'chart', label: 'القياس', sub: 'الرجوع · السلسلة · الصناديق' }),
    sRow({ act: 'ob-demo', icon: 'play', label: 'جرّب جولة البداية' })]) +
    '';
}
/* ratings: in-app stars + optional comment (sql/ratings.sql) */
async function admRate(k){
  const title = k === 's' ? 'تقييمات الطلبة' : 'تقييمات المعلمين';
  view(title, '<div class="spin"></div>', 'admin/more', '', '#/t/admin/more');
  let L; try { L = await rpc('admin_ratings', { p_kind: k }) || []; } catch(e){ L = []; }
  const n = L.length, avg = n ? (L.reduce((a, r) => a + r.stars, 0) / n) : 0, by = [5, 4, 3, 2, 1].map(s => [s, L.filter(r => r.stars === s).length]);
  const stars = v => '★★★★★'.slice(0, v) + '<i>' + '★★★★★'.slice(v) + '</i>';
  view(title, n ? `<div class="ad-card ad-rt"><div class="ad-rt-a"><b>${avg.toFixed(1)}</b><span class="ad-st">${stars(Math.round(avg))}</span><small>${n} تقييم</small></div>
      <div class="ad-rt-b">${by.map(x => `<div><span>${x[0]}</span><i><u style="width:${n ? Math.round(x[1] / n * 100) : 0}%"></u></i></div>`).join('')}</div></div>
    <div class="ad-h">التعليقات</div><div class="ad-rows">${L.filter(r => r.comment).map(r => `<div class="ad-tr ad-cm"><span class="grow"><span class="ad-st sm">${stars(r.stars)}</span><b>${esc(r.comment)}</b><small>${esc(r.who || '')} · ${admAgo(r.created_at)}</small></span></div>`).join('') || '<p class="sub center">ما فيه تعليقات بعد</p>'}</div>`
    : '<div class="ad-empty"><b>⭐</b><p>ما فيه تقييمات بعد</p></div>', 'admin/more', '', '#/t/admin/more');
}
/* bank: subjects by stage → lessons → questions; edits apply to everyone (sql/bank_admin.sql) */
const ADM_ST = [['primary', 'ابتدائي'], ['middle', 'متوسط'], ['secondary', 'ثانوي'], ['gen', 'عامة']];
const GR_AR = ['', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر', 'الحادي عشر', 'الثاني عشر'];
async function admBankPg(cu, les){
  if (!ADM.bank) { view('البنك', '<div class="spin"></div>', 'admin/bank'); try { ADM.bank = await rpc('admin_bank'); } catch(e){ return view('البنك', `<p class="sub center">${esc(errMsg(e))}</p>`, 'admin/bank'); } }
  const B = ADM.bank || { cus: [], gen: [] };
  if (cu) return admBankCuPg(B.cus.concat((B.gen || []).map(g => ({ id: g.id, subject: g.name, grade: 0 }))).find(c => c.id === cu), les);
  const st = ADM.bst || 'middle', tot = B.cus.reduce((a, c) => a + c.n, 0) + (B.gen || []).reduce((a, c) => a + c.n, 0);
  const chips = `<div class="ad-segs">${ADM_ST.map(x => `<button data-act="adm-bst" data-v="${x[0]}" class="${st === x[0] ? 'on' : ''}">${x[1]}</button>`).join('')}</div>`;
  /* v488 (Khalid «طويلة جدا»): one grade at a time, subjects as 2-column tiles, empty subjects in one line */
  const tile = (h, name, n, sub, cls) => `<button class="ad-bt ${cls}" data-act="go" data-h="#/t/admin/bank/${h}"><i></i><b>${esc(name)}</b><strong>${nf(n)}</strong><small>${sub}</small></button>`;
  let body = '';
  if (st === 'gen') { const F = (B.gen || []).filter(g => g.n), E0 = (B.gen || []).filter(g => !g.n);
    body = `<div class="ad-bts">${F.map(g => tile(g.id, g.ic + ' ' + g.name, g.n, 'سؤال', g.n < 50 ? 'warn' : 'full')).join('')}</div>${E0.length ? `<p class="ad-bempty">ما فيها أسئلة: ${E0.map(g => esc(g.name)).join('، ')}</p>` : ''}`; }
  else { const C = B.cus.filter(c => c.stage === st), S0 = [...new Set(C.map(c => c.subject))];
    const SB = S0.map(n => { const R = C.filter(c => c.subject === n).sort((a, b) => a.grade - b.grade); return { n, R, q: R.reduce((a, c) => a + c.n, 0), thin: R.reduce((a, c) => a + c.thin, 0), first: R.find(c => c.n) }; });
    const F = SB.filter(x => x.q).sort((a, b) => b.q - a.q), E0 = SB.filter(x => !x.q);
    const dots = x => `<span class="ad-gd">${x.R.map(c => `<em class="${!c.n ? 'z' : c.thin ? 'y' : 'g'}">${c.grade}</em>`).join('')}</span>`;
    body = SB.length ? (F.length ? `<div class="ad-bts">${F.map(x => `<button class="ad-bt ${x.thin ? 'warn' : 'full'}" data-act="go" data-h="#/t/admin/bank/${x.first.id}"><i></i><b>${SUBJ_EMOJI[x.n] || '📘'} ${esc(x.n)}</b><strong>${nf(x.q)}</strong>${dots(x)}<small>${x.thin ? `⚠️ ${x.thin} دروس ناقصة` : 'كاملة'}</small></button>`).join('')}</div>` : '')
      + (E0.length ? `<p class="ad-bempty">ما فيها أسئلة: ${E0.map(x => esc(x.n)).join('، ')}</p>` : '') + '<p class="ad-bleg"><em class="g"></em>كامل <em class="y"></em>فيه نقص <em class="z"></em>فاضي</p>'
      : '<div class="ad-empty"><b>📚</b><p>ما فيه مواد بهالمرحلة بعد</p></div>'; }
  view('البنك', `<div class="ad-btot"><b>${nf(tot)}</b><span>سؤال في البنك</span></div>${chips}${body}`, 'admin/bank');
}
ACTS['adm-bgr'] = t => { ADM.bgr = ADM.bgr || {}; ADM.bgr[ADM.bst || 'middle'] = +t.dataset.v; NS.keepY = scrollY; admBankPg(); };
ACTS['adm-bst'] = t => { ADM.bst = t.dataset.v; admBankPg(); };
async function admBankCuPg(c, les){
  if (!c) return go('#/t/admin/bank');
  /* v488 subject page like the teacher's questions sheet: grade chips, lessons with what is missing */
  const NEED = 8, back = les ? '#/t/admin/bank/' + c.id : '#/t/admin/bank', title = les || c.subject;
  view(title, '<div class="spin"></div>', 'admin/bank', '', back);
  let Q = []; if (c.n !== 0) try { Q = (ADM.bq = ADM.bq || {})[c.id] || (ADM.bq[c.id] = await rpc('admin_bank_cu', { p_cu: c.id }) || []); } catch(e){ return view(title, `<p class="sub center">${esc(errMsg(e))}</p>`, 'admin/bank', '', back); }
  if (!les) {
    const sib = c.grade ? (ADM.bank.cus || []).filter(x => x.subject === c.subject && x.stage === c.stage).sort((a, b) => a.grade - b.grade) : [];
    const chips = sib.length > 1 ? `<div class="ad-grs">${sib.map(x => `<button data-act="go" data-h="#/t/admin/bank/${x.id}" class="${x.id === c.id ? 'on' : ''}${x.n ? '' : ' z'}"><b>${x.grade}</b><small>${x.n ? nf(x.n) : 'فاضي'}</small></button>`).join('')}</div>` : '';
    const L = [...new Set(Q.map(q => q.lesson || 'بدون درس'))].map(l => [l, Q.filter(q => (q.lesson || 'بدون درس') === l).length]);
    const thin = L.filter(x => x[1] < NEED), need = thin.reduce((a, x) => a + NEED - x[1], 0);
    const sum = !L.length ? '<div class="ad-empty"><b>📭</b><p>ما فيها أسئلة بهالصف بعد</p></div>'
      : `<div class="ad-bsum ${thin.length ? 'warn' : 'full'}"><b>${nf(Q.length)} سؤال · ${L.length} درس</b><span>${thin.length ? `⚠️ ${thin.length} دروس ناقصة · تحتاج ${need} سؤال` : '✓ كل الدروس كاملة'}</span></div>`;
    const row = x => `<button class="ad-tr ad-lr" data-act="go" data-h="#/t/admin/bank/${c.id}/${encodeURIComponent(x[0])}"><span class="grow"><b>${esc(x[0])}</b><i class="ad-lb"><u class="${x[1] < NEED ? 'y' : 'g'}" style="width:${Math.min(100, Math.round(x[1] / NEED * 100))}%"></u></i></span><span class="ad-ln"><b>${x[1]}</b><small class="${x[1] < NEED ? 'y' : 'g'}">${x[1] < NEED ? `ينقصه ${NEED - x[1]}` : '✓'}</small></span></button>`;
    return view(title, `${chips}${sum}${L.length ? `<div class="ad-rows">${L.map(row).join('')}</div><p class="sub center">الدرس الكامل فيه ${NEED} أسئلة أو أكثر</p>` : ''}`, 'admin/bank', '', back);
  }
  const R = Q.filter(q => (q.lesson || 'بدون درس') === les); ADM.rep = ADM.rep || []; ADM.bqs = R;
  view(title, `<div class="ad-rows">${R.map((q, i) => `<button class="ad-tr" data-act="adm-bq" data-i="${i}"><span class="ad-qi">${i + 1}</span><span class="grow"><b>${esc(q.body)}</b><small>✓ ${esc(q.options[q.correct_index] || '')}</small></span></button>`).join('')}</div><p class="sub center">أي تعديل هنا يمشي على كل المعلمين</p>`, 'admin/bank', '', back);
}
ACTS['adm-bq'] = t => { const q = (ADM.bqs || [])[+t.dataset.i]; if (!q) return;
  modal(`<h3>سؤال في البنك</h3><p class="ad-qb">${esc(q.body)}</p><div class="ad-qo">${q.options.map((o, j) => `<span class="${j === q.correct_index ? 'ok' : ''}">${j === q.correct_index ? '✓ ' : ''}${esc(o)}</span>`).join('')}</div>
    <div class="col"><button class="btn" data-act="adm-bqe" data-i="${t.dataset.i}">✏ عدّله للجميع</button><button class="btn soft" data-act="adm-qdel" data-id="${q.id}">🗑 احذفه للجميع</button></div>`); };
ACTS['adm-bqe'] = t => { const q = (ADM.bqs || [])[+t.dataset.i]; if (!q) return; ADM.rep = [q].concat((ADM.rep || []).filter(r => r.id !== q.id)); ACTS['adm-qed']({ dataset: { i: '0' } }); };
/* teacher problem reports in the admin page */
async function admFb(force){
  let L; try { L = (!force && ADM.fb) || (ADM.fb = await rpc('admin_feedback')); } catch(e){ return; }
  const el = document.getElementById('ad-fb'); if (!el) return;
  el.innerHTML = L && L.length ? `<div class="ad-h ad-att">📮 بلاغات المعلمين <span>${L.length}</span></div><div class="ad-rows">${L.map((r, i) => `<button class="ad-tr" data-act="adm-fb" data-i="${i}"><span class="grow"><b>${esc(String(r.body || '').split('\n')[0])}</b><small>${esc(r.teacher || r.email || 'معلم')} · ${esc((r.meta && r.meta.title) || r.page || '')} · ${admAgo(r.created_at)}${r.image ? ' · 📷' : ''}</small></span></button>`).join('')}</div>` : '';
}
ACTS['adm-fb'] = t => { const r = (ADM.fb || [])[+t.dataset.i]; if (!r) return; const m = r.meta || {};
  modal(`<h3>بلاغ من ${esc(r.teacher || 'معلم')}</h3><p class="sub" dir="ltr">${esc(r.email || '')}</p><div class="ad-fbb">${esc(r.body || '').replace(/\n/g, '<br>')}</div>
    ${r.image ? `<a href="${esc(r.image)}" target="_blank" rel="noopener"><img class="ad-fbi" src="${esc(r.image)}" alt="صورة الشاشة"></a>` : ''}
    <div class="ad-fbm"><span>📍 ${esc(m.title || '—')}</span><span dir="ltr">${esc(r.page || '')}</span><span>📱 ${esc(m.device || '—')}</span><span>🔖 الإصدار ${esc(m.ver || '—')}</span><span>🕒 ${admAgo(r.created_at)}</span></div>
    <div class="col"><button class="btn" data-act="adm-fb-done" data-id="${r.id}">✓ تم</button></div>`); };
ACTS['adm-fb-done'] = async t => { try { await rpc('admin_feedback_done', { p_id: t.dataset.id }); } catch(e){ return toast(errMsg(e)); } closeModals(); toast('تم'); ADM.fb = null; admFb(true); };
/* v342 bank reports: teachers flag a bank question, the admin edits or deletes it for everyone (sql/bank_admin.sql) */
async function admReports(force){
  let L; try { L = (!force && ADM.rep) || (ADM.rep = await rpc('admin_reports')); } catch(e){ return; }
  const el = document.getElementById('ad-rep'); if (!el) return;
  el.innerHTML = L && L.length ? `<div class="ad-h ad-att">🚩 بلاغات الأسئلة <span>${L.length}</span></div><div class="ad-rows">${L.map((r, i) => `<button class="ad-tr" data-act="adm-rep" data-i="${i}"><span class="grow"><b>${esc(r.body)}</b><small>${esc([r.subject, r.lesson].filter(Boolean).join(' · ') || TYPE_AR[r.qtype] || '')}${r.notes[0] ? ' · «' + esc(String(r.notes[0]).slice(0, 60)) + '»' : ''}</small></span><span class="ad-n"><b>${r.n}</b><small>بلاغ</small></span></button>`).join('')}</div>` : '';
}
ACTS['adm-rep'] = t => { const r = (ADM.rep || [])[+t.dataset.i]; if (!r) return;
  const game = r.payload && r.payload.kind === 'game';
  modal(`<h3>بلاغ عن سؤال</h3><p class="ad-qb">${esc(r.body)}</p>
    <div class="ad-qo">${r.options.map((o, j) => `<span class="${j === r.correct_index ? 'ok' : ''}">${j === r.correct_index ? '✓ ' : ''}${esc(o)}</span>`).join('')}</div>
    ${r.notes.length ? `<div class="ad-qn">${r.notes.map(n => `<p>«${esc(n)}»</p>`).join('')}</div>` : '<p class="sub">بدون ملاحظة</p>'}
    <div class="col">${game ? '' : `<button class="btn" data-act="adm-qed" data-i="${t.dataset.i}">✏ عدّله للجميع</button>`}<button class="btn soft" data-act="adm-qdel" data-id="${r.id}">🗑 احذفه من البنك للجميع</button><button class="btn ghost" data-act="adm-rep-x" data-id="${r.id}">تجاهل البلاغ</button></div>`);
};
ACTS['adm-qed'] = t => { const r = (ADM.rep || [])[+t.dataset.i]; if (!r) return; closeModals();
  modal(`<h3>تعديل للجميع</h3><form class="col" data-form="adm-qsave"><input type="hidden" name="id" value="${r.id}">
    <div class="field"><label for="aq-b">السؤال</label><textarea class="input" id="aq-b" name="b" required maxlength="400">${esc(r.body)}</textarea></div>
    <div class="field"><label>الإجابات (اختر الصحيحة)</label>${r.options.map((o, j) => `<div class="ad-qr"><input type="radio" name="c" id="aq-c${j}" value="${j}"${j === r.correct_index ? ' checked' : ''} aria-label="الإجابة الصحيحة"><input class="input" id="aq-o${j}" name="o${j}" value="${esc(o)}" maxlength="120" required></div>`).join('')}</div>
    ${r.payload && r.payload.kind === 'order' ? '<p class="sub">سؤال ترتيب: اكتب الأشياء بالترتيب الصحيح.</p>' : ''}
    <button class="btn" type="submit">حفظ للجميع</button></form>`);
};
ACTS['adm-qsave'] = async f => { const r = (ADM.rep || []).find(x => x.id === f.id.value); if (!r) return;
  const opts = r.options.map((_, j) => f['o' + j].value.trim()), ci = r.payload && r.payload.kind === 'order' ? 0 : +f.c.value;
  if (opts.some(o => !o) || new Set(opts).size < opts.length) return toast('الإجابات لازم تكون مكتوبة ومختلفة');
  try { await rpc('admin_question_set', { p_q: r.id, p_body: f.b.value.trim(), p_options: opts, p_correct: ci }); } catch(e){ return toast(errMsg(e)); }
  closeModals(); toast('انحفظ للجميع ✓'); ADM.bq = null; ADM.bank = null; if (location.hash.indexOf('#/t/admin/wq/') === 0 && ADM.wqs) { NS.keepY = scrollY; const w = ADM.wqs.find(x => x.id === r.id); if (w) { w.body = f.b.value.trim(); w.options = opts; w.correct_index = ci; } return wqList(); } if (location.hash.indexOf('#/t/admin/bank') === 0) teacherRoute(); else admReports(true);
};
ACTS['adm-qdel'] = async t => {
  if (!await ask('ينحذف من البنك عند كل المعلمين، وما يرجع.', { title: 'حذف للجميع؟', ok: 'حذف', danger: true })) return;
  try { await rpc('admin_question_delete', { p_q: t.dataset.id }); } catch(e){ return toast(/function|not find/i.test(String(e.message)) ? 'شغّل ملف bank_admin.sql أول' : errMsg(e)); }
  toast('انحذف من البنك');
  if (t.dataset.back === 'led') { await tQuestions(); return q4LedSheet(QS.led); }
  closeModals(); admReports(true);
};
ACTS['adm-rep-x'] = async t => { try { await rpc('admin_reports_close', { p_q: t.dataset.id }); } catch(e){ return toast(errMsg(e)); } closeModals(); admReports(true); };
/* v173 retention / habit metrics (sql/metrics.sql) */
async function admMetrics(){
  let m; try { m = ADM.m || (ADM.m = await rpc('admin_metrics')); } catch(e){ return; }
  if (!m) return;
  const pc = (a, b) => b ? Math.round(a / b * 100) + '%' : '—';
  const days = m.days || [], act = m.active || 0, td = days.length ? days[days.length - 1].n : 0, mx = Math.max(1, ...days.map(x => x.n));
  const r = m.ret || {}, rt = n => { const x = r['d' + n] || {}; return x.base ? `<div class="ad-k"><b>${pc(x.back || 0, x.base)}</b><span>رجعوا بعد ${n === 1 ? 'يوم' : n + ' أيام'}</span><em>من ${nf(x.base)} طالب</em></div>` : ''; };
  const wd = ['ح','ن','ث','ر','خ','ج','س'];
  const t = document.getElementById('ad-today'); if (t) t.innerHTML = `<b>${nf(td)}</b><span>طالب لعبوا اليوم</span><em>من ${nf(act)} نشيط</em>`;
  const c = document.getElementById('ad-chart');
  if (c) c.innerHTML = `<div class="ad-card"><div class="ad-ct"><b>آخر 14 يوم</b><small>طلاب لعبوا الجولة</small></div><div class="ad-bars">${days.map(x => { const d = new Date(x.d + 'T12:00:00'); return `<div title="${x.d}: ${x.n}">${x.n ? `<em>${x.n}</em>` : ''}<i class="${x.n ? '' : 'z'}" style="height:${Math.round(x.n / mx * 100)}%"></i><small>${wd[d.getDay()]}</small></div>`; }).join('')}</div></div>`;
  const el = document.getElementById('ad-met'); if (!el) return;
  el.innerHTML = `<div class="ad-k4">${rt(1)}${rt(7)}${rt(30)}${k2(m.streak && m.streak.avg != null ? m.streak.avg : 0, 'متوسط السلسلة 🔥', `أطول ${m.streak && m.streak.max || 0}`)}${k2(nf(m.boxes || 0), 'صندوق انفتح', 'آخر 7 أيام')}${(ADM.d ? k2(nf(ADM.d.live), 'تحدي شغّال') : '')}</div>`;
  function k2(n, l, e){ return `<div class="ad-k"><b>${n}</b><span>${l}</span>${e ? `<em>${e}</em>` : ''}</div>`; }
}
/* v678 (Khalid «كلها»): public challenge for the admin (rpc admin_arena, sql/admin_arena.sql) */
async function admArena(){
  let m; try { m = await rpc('admin_arena'); } catch(e){ return view('التحدي العام', `<p class="sub center">${esc(errMsg(e))}</p>`, 'admin/arena'); }
  if (location.hash !== '#/t/admin/arena') return;
  const k = (n, l, e) => `<div class="ad-k"><b>${n}</b><span>${l}</span>${e ? `<em>${e}</em>` : ''}</div>`, pc = (a, b) => b ? Math.round(a / b * 100) + '%' : '—';
  const t = m.today || {}, d = m.drop || {}, r = m.ret || {}, al = m.alerts || {}, tot = m.total || {};
  const bars = (o, lab) => { const e = Object.entries(o || {}).sort((x, y) => y[1] - x[1]), mx = Math.max(1, ...e.map(x => x[1]));
    return e.length ? e.map(([key, n]) => `<div class="ad-hb"><span>${esc(lab ? lab(key) : key)}</span><i><u style="width:${Math.round(n / mx * 100)}%"></u></i><b>${n}</b></div>`).join('') : '<p class="sub center">ما فيه بيانات بعد</p>'; };
  const GR = { 6: 'سادس', 7: 'سابع', 8: 'ثامن', 9: 'تاسع', '?': 'غير معروف' }, GN = { m: 'أولاد', f: 'بنات', '?': 'غير معروف' };
  const sj = (m.subj || []).map(x => `<div class="ad-hb"><span>${esc((AR_SUBJ[x.s] || {}).n || x.s)}</span><i><u style="width:${x.q ? Math.round(x.ok / x.q * 100) : 0}%"></u></i><b>${pc(x.ok, x.q)}</b><small>${x.n} جولة</small></div>`).join('') || '<p class="sub center">ما فيه جولات آخر 7 أيام</p>';
  const top = (m.top || []).map((x, i) => `<div class="ad-tr"><span class="ad-av">${i + 1}</span><span class="grow"><b>${esc(x.nick || '')}</b><small>${x.g ? 'الصف ' + x.g + ' · ' : ''}${x.solo ? 'بدون رمز' : 'طالب صف'} · ${x.n} جولة</small></span><b>${nf(x.pts)}</b></div>`).join('') || '<p class="sub center">ما فيه أحد هالأسبوع</p>';
  view('التحدي العام', `
    <button class="btn soft wq-go" data-act="go" data-h="#/t/admin/wq">📝 أسئلة التحدي: راجع وعدّل</button>
    <div class="ad-h">الحين</div>
    <div class="ad-k4">${k(nf((m.now || {}).here), 'موجودين باللعبة')}${k(nf((m.now || {}).playing), 'يلعبون جولة')}</div>
    <div class="ad-h">اليوم</div>
    <div class="ad-k4">${k(nf(t.new_solo), 'لاعب جديد بدون رمز')}${k(nf(t.players), 'لعبوا اليوم')}${k(nf(t.rounds), 'جولة اليوم', t.left ? `${t.left} طلعوا بنصها` : '')}${k(pc(t.live, t.rounds), 'ضد لاعب مباشر', `مسجّل ${pc(t.rec, t.rounds)} · آلي ${pc(t.bot, t.rounds)}`)}</div>
    <div class="ad-h">جربوا وطلعوا</div>
    <div class="ad-k4">${k(nf(d.never), 'سجّل وما لعب')}${k(nf(d.one), 'لعب جولة وحدة', 'وما رجع')}${k(nf(d.gone3), 'ما رجع من 3 أيام')}${k(nf(tot.players), 'لعبوا من البداية', `${nf(tot.rounds)} جولة · ${nf(tot.solo)} حساب بدون رمز`)}</div>
    <div class="ad-h">الرجوع</div>
    <div class="ad-k4">${k(pc(r.r1, r.b1), 'رجعوا ثاني يوم', `من ${nf(r.b1)} لاعب`)}${k(pc(r.r7, r.b7), 'رجعوا بعد أسبوع', `من ${nf(r.b7)} لاعب`)}</div>
    <div class="ad-h">اللاعبين</div>
    <div class="ad-card">${bars(m.grade, x => GR[x] || 'الصف ' + x)}</div>
    <div class="ad-card">${bars(m.gender, x => GN[x] || x)}<div class="ad-hb"><span>بدون رمز</span><i><u style="width:${pc((m.kind || {}).solo, ((m.kind || {}).solo || 0) + ((m.kind || {}).cls || 0)).replace('—', '0')}"></u></i><b>${nf((m.kind || {}).solo)}</b></div><div class="ad-hb"><span>طلاب صفوف</span><i><u style="width:${pc((m.kind || {}).cls, ((m.kind || {}).solo || 0) + ((m.kind || {}).cls || 0)).replace('—', '0')}"></u></i><b>${nf((m.kind || {}).cls)}</b></div></div>
    <div class="ad-card">${bars(m.district)}</div>
    <div class="ad-h">الجزر · نسبة الصح آخر 7 أيام</div>
    <div class="ad-card">${sj}</div>
    <div class="ad-h">تنبيهات آخر 7 أيام</div>
    <div class="ad-k4">${k(nf(al.not_kw), 'محاولة من برّا الكويت', `من ${nf(al.tries)} تسجيل`)}${k(nf(al.dev_limit), 'جهاز وصل الحد', '3 حسابات باليوم')}</div>
    <div class="ad-h">أفضل 10 هالأسبوع</div>
    <div class="ad-rows">${top}</div>`, 'admin/arena');
}
/* v944 (Khalid «صفحة داخل التطبيق»): admin «أسئلة التحدي» = world chips → island tiles → questions; tap a question to edit, stop/start, change level or delete */
const WQ_LV = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' };
const wqName = (w, i) => { if (w === 'isl') { const j = KW_K.indexOf(i); return j >= 0 ? KW[j][0] + ' · ' + KW_T[j].replace(/^\S+\s/, '') : i; } return (AR_SUBJ[w + ':' + i] || {}).n || i; };
const wqWorlds = () => WD.filter(w => w.k !== 'cur');
async function admWq(w, isl){
  const back = isl ? '#/t/admin/wq' : '#/t/admin/arena';
  if (!isl) {
    if (!ADM.wq) { view('أسئلة التحدي', '<div class="spin"></div>', 'admin/arena', '', back); try { ADM.wq = await rpc('admin_wq') || []; } catch(e){ return view('أسئلة التحدي', `<p class="sub center">${esc(/function|not find/i.test(String(e.message)) ? 'شغّل ملف admin_world_questions.sql أول' : errMsg(e))}</p>`, 'admin/arena', '', '#/t/admin/arena'); } }
    const W = wqWorlds(); if (w) ADM.wqW = w; const cur = w || ADM.wqW || W[0].k, wd = W.find(x => x.k === cur) || W[0];
    const chips = `<div class="ad-segs wq-segs">${W.map(x => `<button data-act="wq-w" data-v="${x.k}" class="${x.k === wd.k ? 'on' : ''}">${esc(x.n)}</button>`).join('')}</div>`;
    const keys = wd.k === 'isl' ? KW_K : (wd.isl || []);
    const R = keys.map(k => ADM.wq.find(r => r.w === wd.k && r.isl === k) || { w: wd.k, isl: k, on: 0, off: 0, e: 0, m: 0, h: 0 });
    const tot = R.reduce((a, r) => a + r.on, 0), offT = R.reduce((a, r) => a + r.off, 0);
    const tile = r => `<button class="ad-bt ${Math.min(r.e, r.m, r.h) < 20 ? 'warn' : 'full'}" data-act="go" data-h="#/t/admin/wq/${wd.k}/${r.isl}"><i></i><b>${esc(wqName(wd.k, r.isl))}</b><strong>${nf(r.on)}</strong><small class="wq-lv"><em class="wq-l easy">${r.e}</em><em class="wq-l medium">${r.m}</em><em class="wq-l hard">${r.h}</em></small>${r.off ? `<small class="wq-off">${r.off} موقوف</small>` : ''}</button>`;
    const A = ADM.wq, sm = k => A.reduce((a, r) => a + (+r[k] || 0), 0), allOn = sm('on'), hasT = A.some(r => 'img' in r);
    const byW = W.map(x => [x.n, A.filter(r => r.w === x.k).reduce((a, r) => a + r.on, 0)]);
    const stat = `<div class="wq-stat"><div class="wq-tot"><b>${nf(allOn)}</b><span>سؤال شغّال بالتحدي${sm('off') ? ` · ${nf(sm('off'))} موقوف` : ''}</span></div>
      <div class="wq-lv3"><span class="easy"><b>${nf(sm('e'))}</b>سهل</span><span class="medium"><b>${nf(sm('m'))}</b>متوسط</span><span class="hard"><b>${nf(sm('h'))}</b>صعب</span></div>
      ${hasT ? `<div class="wq-ty"><span><b>${nf(allOn - sm('img') - sm('game'))}</b>نصّية</span><span><b>${nf(sm('img'))}</b>بالصور</span><span><b>${nf(sm('game'))}</b>ألعاب ذاكرة</span></div>` : ''}
      <div class="wq-bw">${byW.map(x => `<span>${esc(x[0])} <b>${nf(x[1])}</b></span>`).join('')}</div></div>`;
    return view('أسئلة التحدي', `${stat}${chips}<div class="ad-btot"><b>${nf(tot)}</b><span>سؤال شغّال في ${esc(wd.n)}${offT ? ` · ${offT} موقوف` : ''}</span></div><div class="ad-bts wq-bts">${R.map(tile).join('')}</div><p class="ad-bleg wq-leg"><em class="wq-l easy">سهل</em><em class="wq-l medium">متوسط</em><em class="wq-l hard">صعب</em> · النقطة الصفرا = مستوى فيه أقل من 20</p>`, 'admin/arena', '', back);
  }
  view(wqName(w, isl), '<div class="spin"></div>', 'admin/arena', '', back);
  let Q; try { Q = await rpc('admin_wq', { p_w: w, p_isl: isl }) || []; } catch(e){ return view(wqName(w, isl), `<p class="sub center">${esc(errMsg(e))}</p>`, 'admin/arena', '', back); }
  ADM.wqs = Q; ADM.wqk = [w, isl]; ADM.wqW = w; wqList();
}
function wqList(){
  const Q = ADM.wqs || [], [w, isl] = ADM.wqk, f = ADM.wqf || 'all';
  const F = [['all', 'الكل'], ['easy', 'سهل'], ['medium', 'متوسط'], ['hard', 'صعب'], ['off', 'موقوف']];
  const L = Q.map((q, i) => [q, i]).filter(([q]) => f === 'all' ? true : f === 'off' ? !q.on : q.on && q.level === f);
  const cnt = k => k === 'all' ? Q.length : k === 'off' ? Q.filter(q => !q.on).length : Q.filter(q => q.on && q.level === k).length;
  const st = q => q.n ? `لعبوه ${q.n} · صح ${Math.round(q.ok / q.n * 100)}%` : 'ما انلعب بعد';
  const row = ([q, i]) => `<button class="ad-tr wq-r${q.on ? '' : ' off'}" data-act="wq-q" data-i="${i}"><span class="ad-qi">${i + 1}</span><span class="grow"><b>${q.image ? '🖼 ' : ''}${esc(q.body)}</b><small>✓ ${esc((q.options || [])[q.correct_index] || '')}</small><small class="wq-st"><em class="wq-l ${q.level}">${WQ_LV[q.level] || q.level}</em>${q.on ? '' : '<em class="wq-l off">موقوف</em>'}${st(q)}${q.n >= 5 && q.ok / q.n < .25 ? ' ⚠️' : ''}</small></span></button>`;
  view(wqName(w, isl), `<div class="ad-segs wq-f">${F.map(x => `<button data-act="wq-f" data-v="${x[0]}" class="${f === x[0] ? 'on' : ''}">${x[1]} <small>${cnt(x[0])}</small></button>`).join('')}</div>
    ${L.length ? `<div class="ad-rows">${L.map(row).join('')}</div>` : '<div class="ad-empty"><b>📭</b><p>ما فيه أسئلة هني</p></div>'}<p class="sub center">⚠️ = أغلب اللاعبين يغلطون فيه</p>`, 'admin/arena', '', '#/t/admin/wq');
}
ACTS['wq-w'] = t => { ADM.wqW = t.dataset.v; NS.keepY = scrollY; admWq(t.dataset.v); };
ACTS['wq-f'] = t => { ADM.wqf = t.dataset.v; wqList(); };
ACTS['wq-q'] = t => { const i = +t.dataset.i, q = (ADM.wqs || [])[i]; if (!q) return;
  modal(`<div class="wq-sh"><p class="ad-qb">${esc(q.body)}</p>${q.image ? `<img class="wq-img" src="${esc(q.image)}" alt="">` : ''}
    <div class="ad-qo">${(q.options || []).map((o, j) => `<span class="${j === q.correct_index ? 'ok' : ''}">${j === q.correct_index ? '✓ ' : ''}${esc(o)}</span>`).join('')}</div>
    <p class="sub wq-n">${q.n ? `لعبوه ${q.n} مرة · جاوبوه صح ${Math.round(q.ok / q.n * 100)}%` : 'ما انلعب بعد'}</p>
    <div class="ad-segs">${Object.keys(WQ_LV).map(k => `<button data-act="wq-lv" data-i="${i}" data-v="${k}" class="${q.level === k ? 'on' : ''}">${WQ_LV[k]}</button>`).join('')}</div>
    <div class="col"><button class="btn" data-act="wq-ed" data-i="${i}">✏ تعديل</button>
    <div class="ad-2b"><button class="btn ghost" data-act="wq-on" data-i="${i}">${q.on ? 'أوقفه' : 'فعّله'}</button><button class="btn ghost ad-del2" data-act="wq-del" data-i="${i}">🗑 حذف</button></div></div></div>`); };
const wqSet = async (i, a, msg) => { const q = ADM.wqs[i]; try { await rpc('admin_wq_set', Object.assign({ p_q: q.id }, a)); } catch(e){ return toast(errMsg(e)); }
  if ('p_on' in a) q.on = a.p_on; if (a.p_level) q.level = a.p_level; ADM.wq = null; NS.keepY = scrollY; closeModals(); toast(msg); wqList(); };
ACTS['wq-lv'] = t => { const q = ADM.wqs[+t.dataset.i]; if (q && q.level !== t.dataset.v) wqSet(+t.dataset.i, { p_level: t.dataset.v }, 'صار ' + WQ_LV[t.dataset.v] + ' ✓'); };
ACTS['wq-on'] = t => { const q = ADM.wqs[+t.dataset.i]; if (q) wqSet(+t.dataset.i, { p_on: !q.on }, q.on ? 'انوقف' : 'رجع يشتغل ✓'); };
ACTS['wq-ed'] = t => { const q = ADM.wqs[+t.dataset.i]; if (!q) return; ADM.rep = [q].concat((ADM.rep || []).filter(r => r.id !== q.id)); ADM.wqEd = 1; ACTS['adm-qed']({ dataset: { i: '0' } }); };
ACTS['wq-del'] = async t => { const i = +t.dataset.i, q = ADM.wqs[i]; if (!q) return;
  if (!await ask('ينحذف نهائياً وما يرجع. إذا تبي ترجعه بعدين خلّه «موقوف».', { title: 'حذف السؤال؟', ok: 'حذف', danger: true })) return;
  try { await rpc('admin_question_delete', { p_q: q.id }); } catch(e){ return toast(errMsg(e)); }
  ADM.wqs.splice(i, 1); ADM.wq = null; closeModals(); toast('انحذف'); wqList(); };
/* v617 (Khalid 👍): teacher sheet = avatar + name + email + one status line, 3 numbers, non-zero extras only, main enter button + two small (message / delete) */
ACTS['adm-one'] = t => {
  const x = (ADM.d.list || []).find(r => r.id === t.dataset.id); if (!x) return;
  const on = x.last_seen && Date.now() - new Date(x.last_seen) < 3 * 60e3;
  const st = on ? '<span class="ad-s1 g">🟢 متصل الحين</span>'
    : !x.last_sign_in_at ? `<span class="ad-s1 w">سجّل ${admAgo(x.created_at)} · ما فعّل الإيميل</span>`
    : `<span class="ad-s1${x.classes ? '' : ' w'}">سجّل ${admAgo(x.created_at)} · آخر دخول ${admAgo(x.last_sign_in_at)}${x.classes ? '' : ' · ما سوّى صف بعد'}</span>`;
  const ex = [x.live ? `${nf(x.live)} تحدي شغّال` : '', x.own_q ? `${nf(x.own_q)} سؤال كتبه بنفسه` : ''].filter(Boolean).join(' · ');
  modal(`<div class="ad-sh ad-sh2"><div class="ad-h2"><span class="ad-av">${esc((x.name || '?')[0])}</span><div class="grow"><h3>${esc(x.name || '')}</h3><p class="sub" dir="ltr">${esc(x.email || '')}</p></div></div>${st}
    <div class="ad-st3"><div><b>${nf(x.classes)}</b><span>صفوف</span></div><div><b>${nf(x.students)}</b><span>طالب</span></div><div><b>${nf(x.rounds)}</b><span>جولة</span></div></div>
    ${ex ? `<p class="ad-ex">${ex}</p>` : ''}
    <button class="btn" data-act="adm-enter" data-id="${x.id}">👁 ادخل على حسابه</button>
    <div class="ad-2b">${x.email ? `<a class="btn ghost" href="mailto:${esc(x.email)}">✉️ راسله</a>` : ''}${x.id !== T.user.id ? `<button class="btn ghost ad-del2" data-act="adm-del" data-id="${x.id}">🗑 حذف</button>` : ''}</div></div>`);
};
ACTS['adm-del'] = async t => {
  const x = (ADM.d.list || []).find(r => r.id === t.dataset.id); if (!x) return;
  if (!await ask(`تنحذف صفوفه (${nf(x.classes)}) وطلابه (${nf(x.students)}) وكل شي له، وما ترجع. اكتب «حذف» للتأكيد.`, { title: `حذف حساب ${x.name || x.email || ''}؟`, input: '', require: 'حذف', ok: 'حذف الحساب', danger: true })) return;
  try { await rpc('admin_delete_teacher', { p_teacher: x.id }); closeModals(); toast('انحذف الحساب'); ADM.d.list = ADM.d.list.filter(r => r.id !== x.id); admRender(); }
  catch(e){ toast(/function|not find/i.test(String(e.message)) ? 'شغّل ملف admin_delete.sql أول' : errMsg(e)); }
};

/* ---- router ---- */
async function teacherRoute(){
  stopTimer();
  document.body.classList.add('wide');
  setTheme('mid');
  const { data } = await sb.auth.getSession();
  if (!data.session) return teacherAuth();
  const parts = location.hash.replace(/^#\/t\/?/, '').split('/');
  const page = parts[0] || 'home';
  if (!ADM.st) pcLoad(data.session.user.id);
  const navTab = page === 'class' ? 'classes' : page;
  let cached = PCACHE[location.hash];
  viewRaw.fromCache = true;
  if (cached && !ADM.st) view(cached.title, cached.body, navTab, cached.top, cached.back);
  viewRaw.fromCache = false;
  await admLoad(); admApply(data.session.user);
  if (ADM.st && ADM.st.act) { Object.keys(PCACHE).forEach(h => delete PCACHE[h]); LS.del('mc_pc'); cached = null; }
  viewRaw.fromCache = !!cached; if (cached) view(cached.title, cached.body, navTab, cached.top, cached.back); else view('', '<div class="spin"></div>', navTab); viewRaw.fromCache = false;
  try {
    if (!T.name) {
      const r = await sb.from('teachers').select('display_name,avatar_url,settings').eq('id', T.user.id).maybeSingle();
      T.name = (r.data && r.data.display_name) || (T.user.email || '').split('@')[0];
      T.avatar = (r.data && r.data.avatar_url) || '';
      T.settings = (r.data && r.data.settings) || {};
      if (OB.want) { OB.want = 0; setTimeout(() => obStart(true), 400); } else if (T.settings.ob !== 'done' && !(SG('prof_subject') && SG('prof_stage')) && !(ADM.st && ADM.st.act)) setTimeout(obStart, 400);
    }
    if (page === 'classes' || page === 'comps') { CL.tab = page; CL.cur = null; await tClasses(); }
    else if (page === 'new') await tNew();
    else if (page === 'join') tJoin();
    else if (page === 'class') await tClass(parts[1]);
    else if (page === 'questions') await tQuestions(true);
    else if (page === 'subj') { QS.subj3 = decodeURIComponent(parts[1] || ''); SJ.open = SJ.keep || null; SJ.keep = null; SJ.fold = {}; await tQuestions(); }
    else if (page === 'qshare') { T.qf.status = 'approved'; await tQuestions(); qSharePreview(parts[1]); }
    else if (page === 'results') await tResults(parts[1], parts[2]);
    else if (page === 'ch') { CL.tab = 'comps'; CL.cur = null; await tClasses(); }
    else if (page === 'settings') await tSettings();
    else if (page === 'admin') await tAdmin(parts.slice(1));
    else if (page === 'sg') parts[1] === 'st' ? tSSet() : tSetGroup(parts[1]);
    else if (page === 'qset' || page === 'rset' || page === 'rules') tRules();
    else if (page === 'account') await tAccount();
    else if (page === 'send') await tSend();
    else if (page === 'myprofile') tMyProfile();
    else if (page === 'opt') tOpt(parts[1]);
    else if (page === 'tb') tTB();
    else if (page === 'sset') tSSet();
    else if (page === 'hidden') await tHidden();
    else if (page === 'rep') await tStuRep(parts[1]);
    else if (page === 'entry') await tEntry();
    else if (page === 'appear') tAppear();
    else if (page === 'msgtpl') tMsgTpl();
    else if (page === 'export') await tExport();
    else if (page === 'archive') await tArchive();
    else await tHome();
  } catch(e){
    view('', `<div class="err">${esc(errMsg(e))}</div><button class="btn" data-act="t-retry">إعادة المحاولة</button>`, page);
  }
}
ACTS['t-retry'] = () => teacherRoute();

/* ---- home (dashboard) ---- */
/* v402 (Khalid): tell the teacher when a class's grade has no ready questions in the bank */
const NBC = { k: '', t: 0, v: '' };
async function noBankNote(classes){
  const key = classes.map(c => c.id + c.name).join('|');
  if (NBC.k === key && Date.now() - NBC.t < 600000) return NBC.v;
  const v = await noBankNote0(classes); NBC.k = key; NBC.t = Date.now(); NBC.v = v; return v;
}
async function noBankNote0(classes){
  try {
    await loadCurricula().catch(() => {});
    const bad = [];
    for (const c of classes) {
      const g = nwGrade(c); if (!g) continue;
      const ids = CU.list.filter(x => !x.owner_id && x.stage === (c.stage || 'primary') && x.grade === g).map(x => x.id);
      let has = false;
      if (ids.length) { const r = await sb.from('questions').select('id').in('curriculum_id', ids).eq('status', 'approved').limit(1); has = !!(r.data && r.data.length); }
      if (!has) bad.push(c.name);
    }
    if (!bad.length) return '';
    return `<a class="h-nb" href="#/t/questions"><span class="e">📚</span><span class="grow"><b>ما عندنا أسئلة جاهزة لـ ${esc(bad.join('، '))}</b><small>ضيف أسئلتك أنت من «الأسئلة»، ونضيف الجاهزة قريب</small></span><i>‹</i></a>`;
  } catch (e) { return ''; }
}
async function tHome(){
  const gaP = rpc('live_t_active').catch(() => null);
  const [cl, cp, fin] = await Promise.all([
    sb.from('classes').select('*').eq('archived', false).order('created_at'),
    sb.from('competitions').select('*').eq('status', 'active').order('created_at', { ascending: false }),
    sb.from('competitions').select('id', { count: 'exact', head: true }).eq('status', 'finished')
  ]);
  const hasPast = !!(fin && (fin.count || 0) > 0);
  if (cl.error) throw cl.error;
  if (cp.error) throw cp.error;
  const classes = cl.data, compBy = {}; tPushAsk(classes.length);
  cp.data.forEach(c => { if (!compBy[c.class_id]) compBy[c.class_id] = c; });
  if (!classes.length) cp.data = [];
  // one card per running challenge: big «played today X of Y»; nothing else (Khalid: no clutter)
  const groups = {}, order = [];
  cp.data.forEach(c => { if (!classes.some(k => k.id === c.class_id)) return; const g = c.group_id || c.id; if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(c); });
  const poolP = Promise.all(order.map(g => { const c = groups[g][0]; return c.paused_at ? null : rpc('question_pool', { p_types: c.qtypes || ['curriculum', 'general', 'quick'], p_cu: c.curriculum_id || null, p_lessons: c.lessons && c.lessons.length ? c.lessons : null }).catch(() => null); }));
  const res = await Promise.all(order.map(g => Promise.all(groups[g].map(c => rpc('teacher_class_results', { p_class: c.class_id }).catch(() => null)))));
  const pool = await poolP, noQ = k => typeof pool[k] === 'number' && pool[k] < 4; nbSet('homew', order.filter((g, k) => noQ(k)).length);
  { let left = 0; order.forEach((g, k) => { const c = groups[g][0], ph = phaseOf(c); if (c.paused_at || (ph !== 'points' && ph !== 'knockout')) return; left += res[k].filter(Boolean).flat().filter(r => !r.played_today).length; }); nbSet('home', left); }
  const cards = order.map((g, k) => {
    const cs = groups[g], c = cs[0], rs = res[k].filter(Boolean).flat(), n = rs.length, played = rs.filter(r => r.played_today).length;
    const names = cs.map(x => (classes.find(y => y.id === x.class_id) || {}).name).filter(Boolean).join('، ');
    const ph = phaseOf(c), pct = n ? Math.round(played * 100 / n) : 0;
    const dl = Math.round((new Date(c.end_date) - new Date(todayKW())) / 864e5);
    const mid = c.paused_at ? `<div class="hc-big">⏸</div><div class="hc-sub">متوقف مؤقتاً</div>`
      : noQ(k) ? `<div class="hc-big">⚠️</div><div class="hc-sub hc-noq">ما فيه أسئلة كافية</div>`
      : ph === 'upcoming' ? `<div class="hc-big hc-day">${esc(fmtDate(c.start_date))}</div><div class="hc-sub">يبدأ</div>`
      : `<div class="hc-ring" style="--p:${pct}"><div><b>${played}</b><small>من ${n}</small></div></div><div class="hc-sub">لعبوا اليوم</div>`;
    return `<a class="hc" href="#/t/ch/${c.group_id || c.id}"><b class="hc-t">${esc(c.title || 'تحدي')}</b><small class="hc-c">${esc(names)}${ph === 'points' || ph === 'knockout' ? ` · باقي ${daysAr(Math.max(0, dl))}` : ''}</small>${mid}</a>`;
  });
  const hv = LS.get('mc_hv') || 'big', hvb = (k, i, l) => `<button class="${hv === k ? 'on' : ''}" data-act="h-view" data-v="${k}" aria-label="${l}">${i}</button>`;
  const html = cards.length ? `<div class="hv">${hvb('big', '<i class="hv-i1"></i>', 'مربعات كبيرة')}${hvb('two', '<i class="hv-i2"></i>', 'مربعين')}${hvb('list', '<i class="hv-i3"></i>', 'صفوف')}</div><div class="hcs hv-${hv}">${cards.join('')}</div>` : `<div class="emp"><div class="emp-r"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v2a3 3 0 0 0 3 3M16 6h3v2a3 3 0 0 1-3 3M12 13v4M8 20h8M10 17h4v3h-4z"/></svg></div><b>ما عندك تحدي الحين</b><small>3 خطوات وتخلص</small><a class="emp-add" href="#/t/new"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>ابدأ تحدي</a></div>`;
  const obCard = cards.length && T.settings && T.settings.ob === 'skip' && !T.settings.obCard ? `<div class="ob-card"><button class="grow" data-act="ob-open"><b>👋 كمّل ملفك</b><small>المرحلة، المواد، المدرسة</small></button><button class="ob-cx" data-act="ob-cardx" aria-label="إغلاق">✕</button></div>` : '';
  const nbKey = classes.map(c => c.id + c.name).join('|'), nbNote = '<div id="nb-slot">' + (NBC.k === nbKey ? NBC.v : '') + '</div>';
  if (classes.length && !(NBC.k === nbKey && Date.now() - NBC.t < 600000)) noBankNote(classes).then(v => { const sl = document.getElementById('nb-slot'); if (sl) sl.innerHTML = v; });
  let lvNote = ''; try { const ga = classes.length ? await gaP : null; if (ga) { const gc = classes.find(x => x.id === ga.class_id); if (gc) lvNote = `<button class="lv-card" data-act="lv-resume" data-id="${ga.id}" data-c="${gc.id}"><span>🔴</span><div><b>لعبة شغالة في ${esc(gc.name)}</b><small>ارجع لها</small></div><i>‹</i></button>`; } } catch(e){}
  let stp = ''; try { stp = await stepsCard(classes, cp.data, res); } catch(e){}
  view('الرئيسية', obCard + lvNote + stp + nbNote + html, 'home', hasPast ? `<a class="h-hist" href="#/t/comps"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/></svg>السابقة</a>` : '');
}
/* ---- v474 «خطواتك» (Khalid, after watching a new teacher get stuck): the home page says what is left until the first student plays ----
   classes ✓ → students ✓ → every class has a challenge (same grade joins the running one) → send the codes. Gone once any student has played. */
const STP = {};
const stpFem = () => SG('prof_title') === 'أستاذة';
const stpGrade = n => { const t = String(n || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)); const m = t.match(/\d+/); if (m) return +m[0]; for (let i = GRADES.length - 1; i >= 0; i--) if (t.indexOf(GRADES[i].replace(/^ال/, '')) >= 0) return i + 1; return 0; };
const stpSent = id => LS.get('mc_sent_' + id) === '1';
async function stepsCard(classes, comps, res){
  const played = (res || []).flat().flat().some(r => r && (r.rounds > 0 || r.played_today));
  rtTeacher();
  if (!classes.length || (T.settings && T.settings.stepsOff)) return '';
  if (played) { if (!(T.settings || {}).stepsOff && !(ADM.st && ADM.st.act)) saveSettings({ stepsOff: 1 }); return ''; }
  const st = await sb.from('students').select('class_id'); if (st.error) return '';
  const cnt = {}; st.data.forEach(x => { cnt[x.class_id] = (cnt[x.class_id] || 0) + 1; });
  const total = st.data.length, fem = stpFem(), W = fem ? 'الطالبات' : 'الطلاب', w1 = fem ? 'طالبة' : 'طالب';
  const has = new Set(comps.map(c => c.class_id)), bare = classes.filter(c => !has.has(c.id));
  /* a class with no challenge joins the running challenge of the same grade, if there is one */
  const plan = bare.map(c => { const g = stpGrade(c.name), t = g && comps.find(k => { const kc = classes.find(x => x.id === k.class_id); return kc && stpGrade(kc.name) === g; }); return { c, t: t || null }; });
  const joinable = plan.filter(p => p.t), unsent = classes.filter(c => has.has(c.id) && !stpSent(c.id));
  Object.assign(STP, { classes, comps, cnt, plan, fem });
  const s1 = true, s2 = total > 0, s3 = s2 && !bare.length && comps.length > 0, s4 = s3 && !unsent.length;
  const left = [s2, s3, s4].filter(v => !v).length; if (!left) return '';
  const cur = !s2 ? 2 : !s3 ? 3 : 4;
  const row = (n, ok, t, sub, btn) => `<div class="stp-r${ok ? ' dn' : n === cur ? ' cur' : ''}"><span class="stp-n">${ok ? '✓' : n}</span><div><b>${t}</b><small>${sub}</small></div>${!ok && btn ? btn : ''}</div>`;
  const b = (act, l, main) => `<button class="stp-b${main ? '' : ' s'}" data-act="${act}">${l}</button>`;
  /* v532 (Khalid 👍): «ضمّها» only names the classes it can really join (a running challenge of their grade exists); the first grade left without any challenge gets its own row with «ابدأ تحدي» and those classes ticked */
  const nCls = k => k === 1 ? 'صف واحد' : k === 2 ? 'صفّين' : k + (k < 11 ? ' صفوف' : ' صف');
  const lone = plan.filter(p => !p.t), g1 = lone.length ? stpGrade(lone[0].c.name) : 0, grp = lone.filter(p => stpGrade(p.c.name) === g1).map(p => p.c); STP.grp = grp;
  const t3 = !comps.length ? 'ابدأ أول تحدي' : joinable.length ? nCls(joinable.length) + ' بدون تحدي' : bare.length ? nCls(grp.length) + ' بدون تحدي' : 'التحدي';
  const sub3 = !comps.length ? '٣ خطوات وتخلص' : joinable.length ? esc(joinable.map(p => p.c.name).join('، ')) : bare.length ? esc(grp.map(c => c.name).join('، ')) : 'كل الصفوف داخلة';
  const bNew = main => b('stp-new', fem ? 'ابدئي تحدي' : 'ابدأ تحدي', main);
  const btn3 = !s2 ? '' : !comps.length ? `<a class="stp-b${cur === 3 ? '' : ' s'}" href="#/t/new">ابدأ</a>` : joinable.length ? b('stp-join', fem ? 'ضمّيها' : 'ضمّها', cur === 3) : bNew(cur === 3);
  const row3b = s2 && comps.length && joinable.length && grp.length ? row(3, false, nCls(grp.length) + ' بدون تحدي', esc(grp.map(c => c.name).join('، ')), bNew(false)) : '';
  return `<div class="stp"><button class="stp-x" data-act="stp-off" aria-label="إخفاء">✕</button><h3>👋 باقي لك ${left === 1 ? 'خطوة وحدة' : left === 2 ? 'خطوتين' : left + ' خطوات'}</h3><small>وتبدأ ${fem ? 'طالباتك يلعبون' : 'طلابك يلعبون'}</small><div class="stp-bar"><i style="width:${(4 - left) * 25}%"></i></div>
    ${row(1, s1, 'الصفوف', classes.length + (classes.length > 2 && classes.length < 11 ? ' صفوف' : ' صف'))}
    ${row(2, s2, W, s2 ? total + ' ' + w1 : 'أضف أسماء ' + W + ' لصفوفك', `<a class="stp-b" href="#/t/classes">أضف</a>`)}
    ${row(3, s3, t3, sub3, btn3)}${row3b}
    ${row(4, s4, (fem ? 'أرسلي الرموز لل' : 'أرسل الرموز لل') + W.slice(2), s3 && unsent.length < classes.length ? 'باقي ' + unsent.length + ' من ' + classes.length : 'ولا ' + w1 + ' لعب' + (fem ? 'ت' : '') + ' لين الحين', s2 && comps.length ? b('stp-send', fem ? 'أرسلي' : 'أرسل', cur === 4) : '')}
  </div>`;
}
ACTS['stp-off'] = async () => { if (!await ask('تقدر تكمل الخطوات من صفحة الصفوف والتحدي.', { title: 'إخفاء الخطوات؟', ok: 'إخفاء', danger: false })) return; await saveSettings({ stepsOff: 1 }); const e = document.querySelector('.stp'); if (e) e.remove(); };
/* v534 (Khalid 👍): a challenge named after one class («تحدي 9K · …») takes the grade's name once other classes join it */
function joinTitle(title, cname){ const g = stpGrade(cname), t = String(title || ''); return g && GRADES[g - 1] && cname && t.indexOf(cname) >= 0 ? t.replace(cname, GRADES[g - 1]) : t; }
async function joinPrep(k){ const kc = (STP.classes || CL.classes || []).find(x => x.id === k.class_id) || (CL.byId || {})[k.class_id] || {}, gid = k.group_id || k.id, title = joinTitle(k.title, kc.name), up = {};
  if (!k.group_id) up.group_id = gid; if (title !== k.title) up.title = title;
  if (Object.keys(up).length) { const u = k.group_id ? await sb.from('competitions').update(up).eq('group_id', gid) : await sb.from('competitions').update(up).eq('id', k.id); if (u.error) throw u.error; }
  return { gid, title }; }
ACTS['stp-new'] = () => { const ids = (STP.grp || []).map(c => c.id);
  Object.assign(NW, { board: false, step: 1, cls: ids, multi: false, cu: null, subj: '', days: 7, made: null, lessons: null, les: {}, allSubj: false, diff: null, startOff: 0, koQ: 8, prizes: null, sel: null, cus: null, gtypes: null }); NW.keep = true; go('#/t/new'); };
ACTS['stp-join'] = async t => {
  const j = (STP.plan || []).filter(p => p.t), rest = (STP.plan || []).filter(p => !p.t); if (!j.length) return go('#/t/new');
  const by = {}; j.forEach(p => { const k = STP.classes.find(x => x.id === p.t.class_id); (by[k.name] = by[k.name] || []).push(p.c.name); });
  const txt = Object.keys(by).map(k => by[k].join(' و') + ' مع ' + k).join('\n');
  if (!await ask(txt, { title: 'نضمها لنفس التحدي؟', ok: 'ضم', danger: false })) return;
  t.setAttribute('aria-busy', 'true');
  const prep = new Map(); try { for (const p of j) if (!prep.has(p.t.id)) prep.set(p.t.id, await joinPrep(p.t)); } catch(e){ t.removeAttribute('aria-busy'); return toast(errMsg(e)); }
  const rows = j.map(p => { const o = Object.assign({}, p.t), x = prep.get(p.t.id); delete o.id; delete o.created_at; o.class_id = p.c.id; o.group_id = x.gid; o.title = x.title; return o; });
  const r = await sb.from('competitions').insert(rows); if (r.error) { t.removeAttribute('aria-busy'); return toast(errMsg(r.error)); }
  for (const p of j) { if (!p.c.self_join || !p.c.join_code) try { await rpc('set_self_join', { p_class: p.c.id, p_on: true }); } catch(e){} }
  toast('انضمت ✓'); rerender();
};
const stpMsg = c => `انضم لتحدي «${c.name}» في «تحدي الستين» 🎯\nاضغط الرابط واختر اسمك:\n${joinLink(c.join_code)}\nأو اكتب رمز الصف: ${fmtCode(c.join_code)}\n\n📲 حمّل التطبيق على الآيفون:\n${APP_STORE}`;
ACTS['stp-send'] = () => go('#/t/send');
async function tSend(){
  const [cl, cp, st] = await Promise.all([sb.from('classes').select('*').eq('archived', false).order('created_at'), sb.from('competitions').select('class_id').eq('status', 'active'), sb.from('students').select('class_id')]);
  if (cl.error) throw cl.error;
  const has = new Set((cp.data || []).map(c => c.class_id)), cnt = {}; (st.data || []).forEach(x => { cnt[x.class_id] = (cnt[x.class_id] || 0) + 1; });
  const fem = stpFem(), w1 = fem ? 'طالبة' : 'طالب';
  for (const c of cl.data) if (has.has(c.id) && (!c.self_join || !c.join_code)) try { c.join_code = await rpc('set_self_join', { p_class: c.id, p_on: true }); c.self_join = true; } catch(e){}
  STP.send = cl.data;
  const list = cl.data.filter(c => has.has(c.id) && c.join_code), no = cl.data.filter(c => !has.has(c.id));
  view(fem ? 'أرسلي الرموز' : 'أرسل الرموز', `<p class="snd-p">رسالة وحدة لقروب كل صف. ${fem ? 'الطالبة تضغط الرابط وتختار اسمها' : 'الطالب يضغط الرابط ويختار اسمه'}.</p>` +
    (list.length ? list.map(c => `<div class="snd${stpSent(c.id) ? ' done' : ''}" data-id="${c.id}"><div><b>${esc(c.name)}</b><small>${stpSent(c.id) ? '✓ انرسلت' : (cnt[c.id] || 0) + ' ' + w1}</small></div><button class="snd-q" data-act="snd-qr" data-id="${c.id}">QR للسبورة</button><button class="snd-w" data-act="snd-wa" data-id="${c.id}">واتساب</button></div>`).join('') : `<div class="h-empty"><b>ما فيه صف له تحدي</b><small>ابدأ تحدي أول</small></div>`) +
    (no.length ? `<p class="snd-no">بدون تحدي: ${esc(no.map(c => c.name).join('، '))}</p>` : ''), 'home', '', '#/t/home');
}
const sndMark = id => { LS.set('mc_sent_' + id, '1'); const e = document.querySelector('.snd[data-id="' + id + '"]'); if (e) { e.classList.add('done'); const s = e.querySelector('small'); if (s) s.textContent = '✓ انرسلت'; } };
ACTS['snd-wa'] = t => { const c = (STP.send || []).find(x => x.id === t.dataset.id); if (!c) return; sndMark(c.id); window.open('https://wa.me/?text=' + encodeURIComponent(stpMsg(c)), '_blank'); };
ACTS['snd-qr'] = async t => { const c = (STP.send || []).find(x => x.id === t.dataset.id); if (!c) return;
  modal(`<div class="snd-qm"><h3>${esc(c.name)}</h3><div class="snd-qb nw-qr" data-link="${esc(joinLink(c.join_code))}"><div class="spin"></div></div><p>صوّر الرمز بكاميرا الجوال واختر اسمك</p><b dir="ltr">${esc(fmtCode(c.join_code))}</b></div>`);
  try { await loadJs(QRJS, 'qrcode'); const el = document.querySelector('.snd-qb'); if (el) el.innerHTML = qrSvg(el.dataset.link); sndMark(c.id); } catch(e){ const el = document.querySelector('.snd-qb'); if (el) el.innerHTML = '<small>تعذّر رسم الرمز، استخدم الرمز المكتوب</small>'; } };
ACTS['h-view'] = t => { LS.set('mc_hv', t.dataset.v); { const v = t.dataset.v, pc = PCACHE[location.hash] || PCACHE['#/t/home']; [pc, PCACHE['#/t/home'], PCACHE['#/t']].forEach(c => { if (c && c.body) c.body = c.body.replace(/class="hcs hv-\w+"/, 'class="hcs hv-' + v + '"').replace(/<button class="(?:on)?" data-act="h-view" data-v="(\w+)"/g, (m, k) => '<button class="' + (k === v ? 'on' : '') + '" data-act="h-view" data-v="' + k + '"'); }); clearTimeout(pcSave.t); pcSave.t = setTimeout(pcSave, 800); } document.querySelectorAll('.hv button').forEach(b => b.classList.toggle('on', b === t)); const h = document.querySelector('.hcs'); if (h) h.className = 'hcs hv-' + t.dataset.v; haptic(); };
/* ---- first-time profile: 3 quick skippable screens (stage, subjects, school + district) ---- */
const OB_STAGES = ['ابتدائي', 'متوسط', 'ثانوي'];
const OB_DIST = ['العاصمة', 'حولي', 'الفروانية', 'الجهراء', 'الأحمدي', 'مبارك الكبير'];
const OB = {};
/* v194: onboarding is a challenge round (no skip): stage → subjects → grade → section → profile summary (tap to edit, «المزيد» = school/district) → class code */
async function obStart(demo){
  if (document.getElementById('ob')) return;
  demo = demo === true;
  Object.assign(OB, { demo, st: new Set(demo ? [] : String(SG('prof_stage') || '').split('|').filter(Boolean)), sj: new Set(demo ? [] : mySubjects()), gr: null, grs: [], secs: new Set(), sec: null, made: null, school: SG('school') || '', g: demo ? '' : SG('def_gender') || '', d: SG('district') || '', more: false, edit: false, redo: false, pts: 0, hasCls: false, code: '', cname: '' });
  if (!demo) try { const r = await sb.from('classes').select('id').limit(1); OB.hasCls = !!(r.data && r.data.length); } catch(e){}
  obStep(2); /* v368 (Khalid): 3 screens = subjects → grade+section → class code; stage comes from the grade */
}
const obQn = () => OB.hasCls ? 1 : 2;
function obGrades(){ return [...OB.st].map(v => OB_STAGES.indexOf(v)).filter(i => i >= 0).sort().flatMap(i => NC_ST[i][2].map((g, k) => ({ st: NC_ST[i][0], g, l: NC_ST[i][0] === 'university' ? 'السنة ' + UNI_Y[k] : GRADES[g - 1] }))); }
function obStep(n){
  OB.n = n; let el = document.getElementById('ob'); if (!el) { el = document.createElement('div'); el.id = 'ob'; document.body.appendChild(el); }
  const Q = obQn(), tile = (on, v, e, act) => `<button class="ob-t${on ? ' on' : ''}" data-act="${act || 'ob-pick'}" data-v="${esc(v)}">${e ? `<span class="e">${e}</span>` : ''}<b>${esc(v)}</b></button>`;
  const qi = n - 1, head = n >= 2 && n <= 3 ? `<div class="obr-top"><span class="obr-pill">${n === 3 ? 'آخر خطوة' : 'السؤال ' + qi + ' من ' + Q}</span><span class="obr-pts">⭐ ${OB.pts}</span></div><div class="obr-dots">${Array.from({ length: Q + 1 }, (_, i) => `<i class="${i + 1 < qi ? 'ok' : i + 1 === qi ? 'cur' : ''}"></i>`).join('')}</div>` : '';
  const q = (t, sub) => `<div class="obr-q">${t}${sub ? `<small>${sub}</small>` : ''}</div>`;
  let b = '';
  if (n === 1) b = q('أي مراحل تدرّس؟', '<b class="obr-multi">☑️ اختر كل اللي تدرّسها</b>') + `<div class="ob-g obr-chk">${OB_STAGES.map((v, i) => tile(OB.st.has(v), v, ['🎒', '📘', '🎓', '🏛️'][i])).join('')}</div><button class="btn obr-go" data-act="ob-next" ${OB.st.size ? '' : 'disabled'}>${OB.st.size ? `التالي (${OB.st.size} مختارة)` : 'اختر مرحلة أو أكثر'}</button>`;
  if (n === 2) b = q('أي مواد تدرّس؟', '<b class="obr-multi">☑️ اختر كل اللي تدرّسها</b>') + (() => { const all = OB_BANK, cut = false, extra = [...OB.sj].filter(v => all.indexOf(v) < 0), sh = cut ? all.filter((v, i) => i < 8 || OB.sj.has(v)) : all;
      return `<div class="ob-g obr-chk g3 obr-sm obs">${sh.concat(extra).map(v => tile(OB.sj.has(v), v, SUBJ_EMOJI[v] || '📘')).join('')}${cut ? `<button class="ob-t" data-act="ob-more"><span class="e">➕</span><b>مواد أخرى</b></button>` : `<button class="ob-t" data-act="ob-other"><span class="e">✍️</span><b>أخرى</b></button>`}</div>`; })() + `<button class="btn obr-go" data-act="ob-next" ${OB.sj.size ? '' : 'disabled'}>${OB.sj.size ? `التالي (${OB.sj.size} مختارة)` : 'اختر مادة أو أكثر'}</button>`;
  if (n === 3) { const secs = secList().slice(0, 9), g0 = OB.grs[0];
    const si0 = NC_ST.findIndex(x => OB.gst ? x[0] === OB.gst : g0 ? x[0] === g0.st : OB.st.has(OB_STAGES[NC_ST.indexOf(x)])), cur = NC_ST[si0 < 0 ? 0 : si0];
    const gl = (st, g, k) => st === 'university' ? 'السنة ' + UNI_Y[k] : GRADES[g - 1];
    b = q('أي صفوف تدرّس؟', 'اختر صف أو أكثر، وتضيف الباقي بعدين') +
      `<div class="gp-seg">${NC_ST.map(x => `<button class="${x === cur ? 'on' : ''}" data-act="ob-gst" data-st="${x[0]}">${x[1]}</button>`).join('')}</div>` +
      `<div class="gp-grid${cur[2].length === 4 ? ' c2' : ''}">${cur[2].map((g, k) => { const on = OB.grs.some(x => x.st === cur[0] && x.g === g), l = gl(cur[0], g, k); return `<button class="gp-t${on ? ' on' : ''}" data-act="ob-gr1" data-st="${cur[0]}" data-g="${g}" data-l="${esc(l)}">${esc(l)}</button>`; }).join('')}</div>` +
      `<div class="ob-sg"><span>مدرستك</span><div class="gp-seg">${[['m', 'بنين'], ['f', 'بنات'], ['mix', 'مختلط']].map(x => `<button class="${OB.g === x[0] ? 'on' : ''}" data-act="ob-sg" data-v="${x[0]}">${x[1]}</button>`).join('')}</div></div>` +
      `<button class="btn obr-go" data-act="ob-finish" ${g0 ? '' : 'disabled'}>${g0 ? (OB.grs.length > 1 ? 'أنشئ الصفوف (' + OB.grs.length + ')' : 'أنشئ الصف') : 'اختر الصف'}</button>`; }
  if (n === 4) b = q('أي شعب؟', '<b class="obr-multi">☑️ اختر كل الشعب</b>') + `<div class="ob-g obr-chk g3">${secList().slice(0, 9).map(x => `<button class="ob-t obr-sec${OB.secs.has(x) ? ' on' : ''}" data-act="ob-sec" data-v="${esc(x)}"><b>${esc(x)}</b></button>`).join('')}</div>${OB.secs.size ? `<button class="btn obr-go" data-act="ob-next">التالي (${OB.secs.size} مختارة)</button>` : `<button class="btn soft obr-go" data-act="ob-next">بدون شعبة</button>`}`;
  if (n === 5) {
    const row = (k, l, v) => `<button class="obr-row" data-act="ob-row" data-q="${k}"><span>${l}</span><b>${esc(v || '—')}</b><i>تعديل</i></button>`;
    const cn = obClasses().map(x => x.name).join('، ');
    b = `<div class="obr-hero"><div class="obr-stars">⭐${'⭐'.repeat(Q - 1)}</div><h2>مثالي! هذا ملفك 🏆</h2><p>اضغط على أي سطر تبي تعدله</p></div>
      <div class="obr-sum">${row(1, 'المرحلة', [...OB.st].join('، '))}${row(2, 'المادة', [...OB.sj].join('، '))}</div>
      ${OB.hasCls ? '' : `<div class="obr-cls"><span>صفوفك</span><div>${OB.grs.map((g, k) => `<button class="obr-cl" data-act="ob-grx" data-k="${k}">${esc(cnameOf(g.st, g.g, ''))} <i>✕</i></button>`).join('')}<button class="obr-cl add" data-act="ob-row" data-q="3">＋ أضف</button></div></div>`}
      <div class="obr-more"><label for="ob-school">المدرسة</label><input class="input ob-in" id="ob-school" maxlength="80" placeholder="اسم المدرسة (اختياري)" value="${esc(OB.school)}"><label>المنطقة التعليمية</label><div class="ob-g g3">${OB_DIST.map(v => tile(OB.d === v, v, '', 'ob-dist')).join('')}</div></div>
      <button class="btn obr-go" data-act="ob-finish">${OB.hasCls ? 'تمام 👍' : 'تمام، ادعُ طلابك 📲'}</button>`;
  }
  if (n === 6 && OB.made && OB.made.length > 1) {
    b = `<div class="obr-hero"><div class="obr-big">📲</div><h2>رموز صفوفك</h2><p>أرسل لكل صف رمزه في الواتساب. أول ما يدخلون يطلعون عندك.</p></div>
      <div class="obr-codes">${OB.made.map(c => { const m = `انضم لتحدي «${c.name}» في «تحدي الستين» 🎯\nرمز الصف: ${fmtCode(c.code)}\nأو اضغط الرابط:\n${joinLink(c.code)}`; return `<div class="obr-cr"><b>${esc(c.name)}</b><span dir="ltr">${esc(fmtCode(c.code))}</span><button class="btn sm" data-act="c-share-wa" data-v="${esc(m)}">شارك</button></div>`; }).join('')}</div>
      <button class="btn soft obr-go" data-act="ob-close">خذني للرئيسية</button>`;
  } else if (n === 6) {
    const msg = `انضم لتحدي «${OB.cname}» في «تحدي الستين» 🎯\nرمز الصف: ${fmtCode(OB.code)}\nأو اضغط الرابط:\n${joinLink(OB.code)}`;
    b = `<div class="obr-hero"><div class="obr-big">📲</div><h2>رمز صفك</h2><div class="obr-code" dir="ltr">${esc(fmtCode(OB.code))}</div><p>أرسله لطلابك في الواتساب. أول ما يدخلون يطلعون عندك.</p></div>
      <button class="btn obr-go" data-act="c-share-wa" data-v="${esc(msg)}">شارك الرمز</button><button class="btn soft" data-act="ob-close">خذني للرئيسية</button>`;
  }
  if (n === 2 || n === 3) b = b.replace(/<button class="btn( soft)? obr-go" data-act="ob-(next|finish)"[^>]*>.*?<\/button>/, m => `<div class="obr-nav">${n > 2 ? '<button class="btn soft obr-bk" data-act="ob-back" aria-label="رجوع">→</button>' : ''}${m}</div>`);
  el.innerHTML = `${OB.demo ? '<button class="obr-demo" data-act="ob-close">تجربة · لا يُحفظ شي ✕</button>' : ''}<div class="ob-b obr">${head}${b}</div><div class="obr-pop" id="obr-pop"></div>`;
}
function obClasses(){ const secs = OB.sec ? [OB.sec] : OB.secs.size ? [...OB.secs] : [''], seen = new Set(), out = [];
  OB.grs.forEach(g => secs.forEach(sc => { const name = cnameOf(g.st, g.g, sc); if (!seen.has(name)) { seen.add(name); out.push({ name, st: g.st }); } })); return out; }
function obAns(){
  if (OB.redo) { if (OB.n === 1 && !OB.hasCls) { OB.grs = []; return obStep(3); } OB.redo = false; return obStep(5); }
  if (OB.edit) { OB.edit = false; return obStep(5); }
  OB.pts += 10; haptic();
  const p = document.getElementById('obr-pop'); if (p) { p.textContent = '+10' + (OB.n >= obQn() ? ' · كاملة! 🏆' : OB.n === 3 ? ' · ما ينوقف 🔥🔥' : OB.n === 2 ? ' · مولّع 🔥' : ''); p.classList.remove('go'); void p.offsetWidth; p.classList.add('go'); }
  try { FX.tick && FX.tick(); } catch(e){}
  setTimeout(() => { if (OB.n === 2 && OB.hasCls) { const f = document.createElement('button'); return ACTS['ob-finish'](f); } obStep(3); }, 650);
}
ACTS['ob-pick'] = t => { const v = t.dataset.v, set = OB.n === 1 ? OB.st : OB.sj; set.has(v) ? set.delete(v) : set.add(v); haptic(); obStep(OB.n); };
ACTS['ob-next'] = () => obAns();
ACTS['ob-more'] = () => { OB.more = true; obStep(2); };
ACTS['ob-other'] = async () => { const v = await ask('اكتب اسم المادة', { title: 'مادة ثانية', input: '', placeholder: 'مثلاً: القرآن الكريم', ok: 'أضف', danger: false });
  const x = (v || '').trim().slice(0, 40); if (!x) return; OB.sj.add(x); obStep(2); };
ACTS['ob-sg'] = t => { OB.g = OB.g === t.dataset.v ? '' : t.dataset.v; haptic(); obStep(3); };
ACTS['ob-gst'] = t => { OB.gst = t.dataset.st; haptic(); obStep(3); };
ACTS['ob-gr1'] = t => { const st = t.dataset.st, g = +t.dataset.g, i = OB.grs.findIndex(x => x.st === st && x.g === g); if (i >= 0) OB.grs.splice(i, 1); else OB.grs.push({ st, g, l: t.dataset.l }); OB.st = new Set(OB.grs.map(x => OB_STAGES[NC_ST.findIndex(y => y[0] === x.st)])); haptic(); obStep(3); };
ACTS['ob-sec1'] = t => { OB.sec = OB.sec === t.dataset.v ? null : t.dataset.v; haptic(); obStep(3); };
ACTS['ob-back'] = () => { if (OB.n > 2) { OB.edit = false; OB.redo = false; obStep(OB.n - 1); } };
ACTS['ob-gr'] = t => { const g = obGrades()[+t.dataset.k]; if (!g) return; const i = OB.grs.findIndex(x => x.st === g.st && x.g === g.g); i >= 0 ? OB.grs.splice(i, 1) : OB.grs.push(g); haptic(); obStep(3); };
ACTS['ob-sec'] = t => { const v = t.dataset.v || ''; if (!v) return obAns(); OB.secs.has(v) ? OB.secs.delete(v) : OB.secs.add(v); haptic(); obStep(4); };
ACTS['ob-row'] = t => { const k = +t.dataset.q; OB.edit = k !== 1; OB.redo = k === 1; obStep(k); };
ACTS['ob-grx'] = t => { if (OB.grs.length <= 1) return toast('لازم صف واحد على الأقل'); OB.grs.splice(+t.dataset.k, 1); haptic(); obStep(5); };
ACTS['ob-more'] = () => { OB.more = true; obStep(5); };
ACTS['ob-dist'] = t => { const sc = document.getElementById('ob-school'); if (sc) OB.school = sc.value; OB.d = OB.d === t.dataset.v ? '' : t.dataset.v; obStep(5); };
document.addEventListener('input', e => { if (e.target.id === 'ob-school') OB.school = e.target.value; });
ACTS['ob-finish'] = async t => {
  if (!OB.sj.size || (!OB.hasCls && !OB.grs.length)) return toast('كمّل الإجابات أول');
  if (OB.demo) { OB.made = obClasses().map((c, i) => ({ name: c.name, code: 'DEMO1' + i })); OB.code = OB.made[0].code; OB.cname = OB.made[0].name; return obStep(6); }
  t.disabled = true; t.textContent = 'لحظة…';
  const p = { ob: 'done', prof_subject: [...OB.sj].join('|') }; if (OB.st.size) p.prof_stage = [...OB.st].join('|');
  if (OB.school.trim()) p.school = OB.school.trim().slice(0, 80);
  if (OB.d) p.district = OB.d;
  if (OB.g) p.def_gender = OB.g;
  try {
    await saveSettings(p);
    if (OB.hasCls) { document.getElementById('ob').remove(); toast('أهلاً فيك 👋'); return rerender(); }
    OB.made = [];
    for (const c of obClasses()) {
      const style = c.st === 'primary' ? 'kids' : c.st === 'university' ? 'uni' : 'mid';
      const { data, error } = await sb.from('classes').insert({ teacher_id: T.user.id, name: c.name, stage: c.st, style, gender: schG() }).select().single();
      if (error) throw error;
      const code = await rpc('set_self_join', { p_class: data.id, p_on: true });
      OB.made.push({ name: c.name, code: typeof code === 'string' ? code : (data.join_code || '') });
    }
    OB.code = OB.made[0].code; OB.cname = OB.made[0].name; OB.hasCls = true;
    Object.keys(PCACHE).forEach(h => delete PCACHE[h]);
    obStep(6);
  } catch(e){ t.disabled = false; t.textContent = 'أنشئ الصف'; toast(errMsg(e)); }
};
ACTS['ob-close'] = () => { const el = document.getElementById('ob'); if (el) el.remove(); if (OB.demo) return; /* demo opens on top of the page you were on (admin dashboard): stay there */ location.hash = '#/t/home'; rerender(); };
ACTS['ob-open'] = () => obStart();
ACTS['ob-demo'] = () => obStart(true);
ACTS['ob-cardx'] = async () => { await saveSettings({ obCard: 1 }); rerender(); };
/* ---- «تحدي جديد»: who → subject → how long → ready (one question per screen) ---- */
const NW = { step: 1, cls: [], multi: false, cu: null, subj: '', days: 7, made: null, poll: null, startOff: 0, koQ: 8 };
/* v153 prizes: optional text for 1st/2nd/3rd (competitions.prizes text[]); the app only shows it, the teacher hands it over */
const PZ_MD = ['🥇', '🥈', '🥉'], PZ_AR = ['الأول', 'الثاني', 'الثالث'];
const pzVal = a => a && a.some(Boolean) ? { prizes: a.map(x => x || '') } : {};
function pzRow(a, w){ const on = a && a.some(Boolean);
  return `<button type="button" class="ce1-row pz-row" data-act="pz-open" data-w="${w}"><span class="ce1-e">🎁</span><span class="grow"><b>${on ? 'الجائزة' : 'جائزة؟'}</b><small>${on ? esc(a.map((x, i) => x ? PZ_MD[i] + ' ' + x : '').filter(Boolean).join(' · ')) : 'اختياري، مثل قسيمة أو درع'}</small></span><span class="ce1-ch">←</span></button>`; }
function pzLine(a, cls){ if (!a || !a.some(Boolean)) return '';
  return `<div class="${cls}">${a.map((x, i) => x ? `<span>${PZ_MD[i]} جائزة ${PZ_AR[i]}: <b>${esc(x)}</b></span>` : '').join('')}</div>`; }
ACTS['pz-open'] = t => { const w = t.dataset.w, a = (w === 'nw' ? NW.prizes : CC.prizes) || [];
  modal(`<form class="aw-sheet pz-sh" data-form="pz-save" data-w="${w}"><h3>🎁 الجائزة</h3><p class="pz-n">اكتب الجائزة، وتطلع للطلاب فوق زر «العب». أنت تسلّمها بنفسك.</p>
    ${PZ_MD.map((m, i) => `<label class="pz-f"><span>${m}</span><input class="input" name="p${i}" maxlength="60" value="${esc(a[i] || '')}" placeholder="جائزة ${PZ_AR[i]}${i ? ' (اختياري)' : ''}"></label>`).join('')}
    <button class="btn" type="submit">حفظ</button>${a.some(Boolean) ? '<button type="button" class="link pz-del" data-act="pz-del" data-w="' + w + '">بدون جائزة</button>' : ''}</form>`); };
function pzSet(w, v){ if (w === 'nw') NW.prizes = v; else CC.prizes = v; closeModals();
  const el = document.querySelector(`.pz-row[data-w="${w}"]`); if (el) el.outerHTML = pzRow(v, w); }
ACTS['pz-save'] = f => { const v = [0, 1, 2].map(i => f['p' + i].value.replace(/\s+/g, ' ').trim()); pzSet(f.dataset.w, v.some(Boolean) ? v : null); };
ACTS['pz-del'] = t => pzSet(t.dataset.w, null);
const SUBJ_EMOJI_TXT = { 'الرياضيات': '📐', 'التربية الإسلامية': '🕌', 'اللغة العربية': '📖', 'العلوم': '🔬', 'اللغة الإنجليزية': '🔤', 'الاجتماعيات': '🗺️', 'الحاسوب': '💻', 'القرآن الكريم': '📗', 'الكيمياء': '⚗️', 'الفيزياء': '🧲', 'الأحياء': '🧬', 'الجيولوجيا': '🪨', 'المعلوماتية': '💻', 'الفرنسية': '🇫🇷', 'التاريخ': '🏛️', 'الجغرافيا': '🌍', 'علم النفس': '🧠', 'الفلسفة': '💭', 'الدستور': '⚖️' };
const SUBJ_EMOJI = { 'الرياضيات': '<i class="si s1"></i>', 'التربية الإسلامية': '<i class="si s2"></i>', 'اللغة العربية': '<i class="si s3"></i>', 'العلوم': '<i class="si s4"></i>', 'اللغة الإنجليزية': '<i class="si s5"></i>', 'الاجتماعيات': '<i class="si s6"></i>', 'الحاسوب': '<i class="si s7"></i>', 'القرآن الكريم': '<i class="si s8"></i>', 'الكيمياء': '<i class="si s9"></i>', 'الفيزياء': '<i class="si s10"></i>', 'الأحياء': '<i class="si s11"></i>', 'الجيولوجيا': '<i class="si s12"></i>', 'المعلوماتية': '<i class="si s13"></i>', 'الفرنسية': '<i class="si s14"></i>', 'التاريخ': '<i class="si s15"></i>', 'الجغرافيا': '<i class="si s16"></i>', 'علم النفس': '<i class="si s17"></i>', 'الفلسفة': '<i class="si s18"></i>', 'الدستور': '<i class="si s19"></i>' };
const SI = n => `<i class="si s${n}"></i>`;
/* v609 (Khalid): 3D icons replace UI emoji everywhere in the DOM (not in rounds, mini games, inputs, avatars or share texts) */
const EMO_SI = {'🏁':112,'🤖':94,'🚨':48,'🙏':89,'👀':90,'🔑':91,'🤝':92,'🔍':93,'🔎':93,'📚':64,'💯':65,'⏳':66,'⌛':66,'👍':67,'👏':68,'❌':69,'🎮':70,'⏸️':71,'⏸':71,'🔒':72,'🔓':72,'🔊':73,'🔇':74,'🔕':74,'🖨️':75,'🖨':75,'🖼️':76,'🖼':76,'📱':77,'📺':78,'✨':79,'🎲':80,'💡':81,'👑':82,'🏫':83,'🎒':84,'📢':85,'🎓':86,'🛠️':87,'🛠':87,'⚡':22,'📘':27,'🌍':21,'🧠':23,'🏠':26,'🏅':30,'🎖':30,'🌙':52,'🔁':62,'📞':61,'⏰':25,'🥇':39,'🥈':38,'🥉':37,'⭐':40,'🌟':40,'🏆':29,'🔔':36,'🔥':32,'✉️':42,'✉':42,'📷':43,'✏️':44,'✏':44,'🗑️':45,'🗑':45,'🚩':50,'📤':46,'🔗':46,'⚠️':48,'⚠':48,'📊':47,'🎉':49,'🎯':35,'💪':58,'👋':59,'📋':60,'📲':61,'🔄':62,'👁️':63,'👁':63,'🛡️':33,'🛡':33,'🎁':34,'✅':41,'🚀':51,'👤':31,'👥':24,'⚙️':28,'❓':27,'ℹ️':53,'💬':57,'🗄️':54,'📥':55,'🚪':56,'⏱️':25,'⏱':25,'📅':27,'📝':44,'✍️':20};
const EMO_RE = new RegExp('(' + Object.keys(EMO_SI).sort((a, b) => b.length - a.length).map(k => k.replace(/[\u{FE0F}]/gu, '\\uFE0F')).join('|') + ')', 'gu');
const EMO_SKIP = 'option,select,.play,.qbox,[class^="mg"],[class*=" mg-"],input,textarea,[contenteditable],script,style,.no-si,.avatar,.av-btn,.s-me-av,.lbx-av,.av2,.ar-av,.ob-av,title';
function emoSwap(root){
  if (!root || root.nodeType !== 1 && root.nodeType !== 3) return;
  const nodes = [];
  if (root.nodeType === 3) nodes.push(root);
  else { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) nodes.push(n); }
  nodes.forEach(t => { const v = t.nodeValue; if (!v || !EMO_RE.test(v)) return; EMO_RE.lastIndex = 0; const p = t.parentElement; if (!p || p.closest(EMO_SKIP)) return;
    const f = document.createDocumentFragment(); let last = 0; v.replace(EMO_RE, (m, _g, i) => { if (i > last) f.appendChild(document.createTextNode(v.slice(last, i))); const e = document.createElement('i'); e.className = 'si s' + EMO_SI[m] + ' si-in'; e.setAttribute('aria-hidden', 'true'); f.appendChild(e); last = i + m.length; return m; });
    if (last < v.length) f.appendChild(document.createTextNode(v.slice(last))); t.replaceWith(f); });
}
try { const mo = new MutationObserver(ms => ms.forEach(m => { if (m.type === 'characterData') emoSwap(m.target); else m.addedNodes.forEach(emoSwap); })); const go = () => { emoSwap(document.body); mo.observe(document.body, { childList: true, subtree: true, characterData: true }); }; if (document.body) go(); else document.addEventListener('DOMContentLoaded', go); } catch(_){}

/* v664 Quran: tokens [[S:A]] (whole ayah + its number), [[S:A:i]] (word i), [[S:A:i-j]] (words i..j) inside any question text are drawn
   with the Madinah mushaf page fonts (QCF V1, Quran Foundation). quran.js holds QD["S:A"] = [page, firstGlyphHex, glyphsPerWord, mushafText].
   Until the page font loads (or with no internet) the words show as Unicode text in the KFGQPC Hafs font (fonts/UthmanicHafs.woff2). */
const QA_RE = /\[\[(\d{1,3}):(\d{1,3})(?::(\d{1,2})(?:-(\d{1,2}))?)?\]\]/g, QA_SKIP = 'textarea,input,script,style,[contenteditable]';
const QF = {};
function qaData(){ if (window.QD) return Promise.resolve(); if (!QF.js) QF.js = new Promise((ok, no) => { const e = document.createElement('script'); e.src = 'quran.js?v=1'; e.onload = ok; e.onerror = () => { QF.js = null; no(); }; document.head.appendChild(e); }); return QF.js; }
function qaFont(pg){ if (!QF[pg]) { try { const f = new FontFace('qcf' + pg, 'url(https://verses.quran.foundation/fonts/quran/hafs/v1/woff2/p' + pg + '.woff2)'); QF[pg] = f.load().then(x => { document.fonts.add(x); return true; }, () => { QF[pg] = null; return false; }); } catch(_){ return Promise.resolve(false); } } return QF[pg]; }
function qaGlyphs(d){ const out = []; let c = parseInt(d[1], 16); const lens = String(d[2]).split('!')[0]; const ex = String(d[2]).split('!')[1];
  if (ex) { const a = ex.split('.').map(h => String.fromCodePoint(parseInt(h, 16))); let k = 0; for (const n of lens) { out.push(a.slice(k, k + +n).join('')); k += +n; } return out; }
  for (const n of lens) { let w = ''; for (let i = 0; i < +n; i++) { w += String.fromCodePoint(c); c = c === 0xfbb1 ? 0xfbd3 : c + 1; } out.push(w); } return out; }
const qaNum = n => String(n).replace(/\d/g, x => '٠١٢٣٤٥٦٧٨٩'[x]);
function qaSpan(m, s, a, i, j){ const d = window.QD && QD[s + ':' + a]; const e = document.createElement('span'); e.className = 'qa';
  if (!d) { e.textContent = m; return e; }
  const words = d[3].split(' '), g = qaGlyphs(d), whole = !i, from = whole ? 0 : +i - 1, to = whole ? words.length - 1 : (j ? +j : +i) - 1;
  e.textContent = words.slice(from, to + 1).join(' ') + (whole ? ' ' + qaNum(a) : '');
  e.dataset.g = g.slice(from, to + 1).join(' ') + (whole ? ' ' + g[g.length - 1] : ''); e.dataset.p = d[0];
  qaFont(d[0]).then(ok => { if (ok && e.isConnected !== false) { e.textContent = e.dataset.g; e.style.fontFamily = 'qcf' + d[0] + ',hafs'; e.classList.add('qcf'); } });
  return e; }
function qaSwap(root){
  if (!root || root.nodeType !== 1 && root.nodeType !== 3) return;
  const nodes = []; if (root.nodeType === 3) nodes.push(root); else { if (!root.textContent || root.textContent.indexOf('[[') < 0) return; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) nodes.push(n); }
  nodes.forEach(t => { const v = t.nodeValue; if (!v || v.indexOf('[[') < 0) return; const p = t.parentElement; if (!p || p.closest(QA_SKIP)) return;
    if (!window.QD) { qaData().then(() => qaSwap(t.isConnected ? t : null)).catch(() => {}); return; }
    const f = document.createDocumentFragment(); let last = 0; QA_RE.lastIndex = 0; let m;
    while ((m = QA_RE.exec(v))) { if (m.index > last) f.appendChild(document.createTextNode(v.slice(last, m.index))); f.appendChild(qaSpan(m[0], m[1], m[2], m[3], m[4])); last = m.index + m[0].length; }
    if (last < v.length) f.appendChild(document.createTextNode(v.slice(last)));
    t.replaceWith(f);
    const box = p.closest('.qbox'); if (box && !box.querySelector('.qa-src')) { const c = document.createElement('small'); c.className = 'qa-src'; c.textContent = 'Quran fonts provided by Quran Foundation'; box.appendChild(c); } });
}
try { const mo = new MutationObserver(ms => ms.forEach(m => { if (m.type === 'characterData') qaSwap(m.target); else m.addedNodes.forEach(qaSwap); })); const go = () => { qaSwap(document.body); mo.observe(document.body, { childList: true, subtree: true, characterData: true }); }; if (document.body) go(); else document.addEventListener('DOMContentLoaded', go); } catch(_){}

/* Kuwait subjects per stage (/mnt/project-files/curricula/kuwait-curricula.md) */
const OB_SUBJ = { 'ابتدائي': ['التربية الإسلامية', 'اللغة العربية', 'الرياضيات', 'العلوم', 'اللغة الإنجليزية', 'الاجتماعيات', 'الحاسوب'],
  'متوسط': ['التربية الإسلامية', 'القرآن الكريم', 'اللغة العربية', 'الرياضيات', 'العلوم', 'اللغة الإنجليزية', 'الاجتماعيات', 'الحاسوب'],
  'ثانوي': ['التربية الإسلامية', 'القرآن الكريم', 'اللغة العربية', 'اللغة الإنجليزية', 'الرياضيات', 'الكيمياء', 'الفيزياء', 'الأحياء', 'الجيولوجيا', 'المعلوماتية', 'الفرنسية', 'التاريخ', 'الجغرافيا', 'علم النفس', 'الفلسفة', 'الدستور'],
  'جامعة': ['التربية الإسلامية', 'اللغة العربية', 'اللغة الإنجليزية', 'الرياضيات', 'العلوم', 'الحاسوب'] };
/* v411 (Khalid): only the subjects that have ready bank questions + «أخرى» */
const OB_BANK = ['التربية الإسلامية', 'اللغة العربية', 'الرياضيات', 'العلوم', 'اللغة الإنجليزية', 'الاجتماعيات'];
const obSubjList = () => { const out = []; (OB.st.size ? [...OB.st] : ['متوسط']).forEach(st => (OB_SUBJ[st] || []).forEach(x => { if (out.indexOf(x) < 0) out.push(x); })); [...OB.sj].forEach(x => { if (out.indexOf(x) < 0) out.push(x); }); return out; };
function nwGrade(c){ const n = (c && c.name) || ''; for (let i = GRADES.length - 1; i >= 0; i--) if (n.indexOf(GRADES[i]) >= 0) return i + 1; const m = n.match(/\d+/); return m ? Number(m[0]) : null; }
async function qCounts(){
  const or = 'owner_id.is.null,owner_id.eq.' + T.user.id;
  const [rg, r] = await Promise.all([sb.from('questions').select('qtype').or(or).eq('status', 'approved').in('qtype', ['general', 'quick', 'memory']).order('id').range(0, 999),
    qPages(() => sb.from('questions').select('curriculum_id').or(or).eq('status', 'approved').not('curriculum_id', 'is', null).order('id'))]);
  NW.gen = {}; (rg.data || []).forEach(q => { NW.gen[q.qtype] = (NW.gen[q.qtype] || 0) + 1; });
  NW.glob = {}; (r.data || []).forEach(q => { NW.glob[q.curriculum_id] = (NW.glob[q.curriculum_id] || 0) + 1; });
}
/* subjects a class can use: ready subjects for its stage/grade + the teacher's own; extra = ids to keep shown (already chosen) */
function subjList(c, extra){
  const g = nwGrade(c), glob = NW.glob || {};
  const mine = CU.list.filter(x => x.owner_id && x.owner_id === T.user.id && glob[x.id]);
  let cus = CU.list.filter(x => !x.owner_id && x.stage === (c.stage || 'primary') && glob[x.id]);
  if (g) { const exact = cus.filter(x => x.grade === g); if (exact.length) cus = exact; }
  /* v239 (Khalid): only the teacher's own subjects (profile), others behind «مادة ثانية؟» */
  let hid = 0, less = 0; { const my = mySubjects(); if (my.length && NW.allSubj) less = 1; if (my.length && !NW.allSubj) { const f = cus.filter(x => my.includes(x.subject) || (extra || []).includes(x.id)); hid = new Set(cus.map(x => x.subject)).size - new Set(f.map(x => x.subject)).size; cus = f; } }
  const bySub = {}; cus.forEach(x => { (bySub[x.subject] = bySub[x.subject] || []).push(x); });
  const list = []; Object.keys(bySub).forEach(sb2 => { const xs = bySub[sb2]; (xs.length === 1 || g ? [xs[0]] : xs).forEach(x => list.push([x, xs.length === 1 || g ? (x.grade ? gradeAr(x) + ' · ' : '') + glob[x.id] + ' سؤال' : gradeAr(x)])); });
  mine.forEach(x => list.push([x, glob[x.id] + ' سؤال']));
  list.hid = hid; list.less = less;
  (extra || []).forEach(id => { if (!list.some(y => y[0].id === id)) { const x = CU.list.find(y => y.id === id); if (x) list.push([x, (glob[id] || 0) + ' سؤال']); } });
  return list;
}
function subjTiles(c, sel, act, extra, afterMine){
  const tile = (k, e, n, sm, off) => `<button type="button" class="nw-tile nw-mt${sel.includes(k) ? ' on' : ''}${off ? ' off' : ''}" data-act="${act}" data-k="${esc(k)}"${off ? ' disabled' : ''}><span class="nw-ck">${sel.includes(k) ? '✓' : ''}</span><span class="nw-e">${e}</span><b>${esc(n)}</b><small>${esc(sm)}</small></button>`;
  const gen = NW.gen || {};
  const sl = subjList(c, extra);
  /* v384 (Khalid): a subject he teaches with no questions yet shows greyed, never another teacher's subject in its place */
  const none = mySubjects().filter(s => !sl.some(([x]) => x.subject === s));
  const myS = mySubjects(), isMine = x => !myS.length || myS.includes(x.subject) || !!x.owner_id;
  const ot = sl.filter(([x]) => !isMine(x)).map(([x, sm]) => tile(x.id, SUBJ_EMOJI[x.subject] || '📚', String(x.subject).replace(/^(اللغة|التربية) /, ''), sm)).join('');
  const mt = sl.filter(([x]) => isMine(x)).map(([x, sm]) => tile(x.id, SUBJ_EMOJI[x.subject] || '📚', String(x.subject).replace(/^(اللغة|التربية) /, ''), sm)).join('')
    + none.map(s => tile('x:' + s, SUBJ_EMOJI[s] || '📚', String(s).replace(/^(اللغة|التربية) /, ''), 'ما فيها أسئلة بعد', true)).join('');
  if (none.length) afterMine = (afterMine || '') + `<button type="button" class="link nw-link" data-act="nw-goq">＋ أضف أسئلة ${esc(none[0])}</button>`;
  const gt = NW_GEN.filter(o => gen[o[0]] || sel.includes(o[0])).map(o => tile(o[0], o[1], o[2], gen[o[0]] ? gen[o[0]] + ' سؤال' : '', false)).join('');
  return (mt || ot ? `${mt ? `<div class="nw-lbl">موادي</div><div class="nw-tiles">${mt}</div>` : ''}${afterMine || ''}${ot ? `<div class="nw-lbl">مواد أخرى</div><div class="nw-tiles">${ot}</div>` : ''}${sl.hid ? `<button type="button" class="link nw-link nw-more-subj" data-act="nw-allsubj">مادة ثانية؟</button>` : sl.less ? `<button type="button" class="link nw-link nw-more-subj" data-act="nw-mysubj">موادي بس</button>` : ''}` : '') + (gt ? `<div class="nw-lbl">أسئلة عامة</div><div class="nw-tiles">${gt}</div>` : '');
}
ACTS['nw-goq'] = () => go('#/t/questions');
async function tNew(fresh){
  if ((!QS.glob || !QS.pick) && !QS.loading) { QS.loading = qsLoad().catch(() => {}).then(() => { QS.loading = null; }); } /* v391: start loading the bank now so the lessons row is ready at step 2 */
  /* v366 (Khalid): board mode has its own entry #/t/new/board (home card) */
  const brd = location.hash.indexOf('#/t/new/board') === 0;
  /* v380 (Khalid): coming back within 10 minutes continues from the same step */
  const resume = NW.ts && Date.now() - NW.ts < 600000 && NW.step > 1 && NW.step < 4 && (NW.board === brd || !brd); /* v530: «تحدي مباشر» picked by the switch on #/t/new survives a swipe back from the lessons page */
  if (fresh !== false && !NW.keep && !resume) Object.assign(NW, { board: brd, step: 1, cls: [], multi: false, cu: null, subj: '', days: brd ? 0 : 7, made: null, lessons: null, les: {}, allSubj: false, diff: null, startOff: 0, koQ: 8, prizes: null, sel: null, cus: null, gtypes: null }); NW.keep = false;
  /* v423 (Khalid: ＋ تحدي slow): subjects/question counts load in the background; only step 2 waits for them */
  const prep = Promise.all([loadCurricula().catch(() => {}), qCounts().catch(() => {})]);
  NW.prepP = prep; prep.then(() => { if (NW.prepP === prep) NW.prepP = null; });
  const [cl, cp] = await Promise.all([sb.from('classes').select('*').eq('archived', false).order('created_at'), sb.from('competitions').select('id,class_id').eq('status', 'active')]);
  if (cl.error) throw cl.error;
  NW.classes = cl.data; NW.busy = new Set((cp.data || []).map(c => c.class_id));
  const free = NW.classes.filter(c => !NW.busy.has(c.id));
  if (NW.step === 1 && NW.classes.length === 1 && free.length === 1) { NW.cls = [free[0].id]; NW.step = 2; NW.skip1 = true; } else NW.skip1 = false;
  nwRender();
}
const EMP_IC = {cls: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3 2.8-4.6 5.5-4.6s4.9 1.6 5.5 4.6"/><circle cx="17" cy="9" r="2.4"/><path d="M16.5 14.6c2.2.1 3.7 1.5 4.1 3.9"/>', clock: '<circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V9.5M9.5 3h5M12 3v3.5"/>'};
const empNoCls = (ic, t, sm, act) => `<div class="emp"><div class="emp-r"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${EMP_IC[ic]}</svg></div><b>${t}</b><small>${sm}</small><button class="emp-add" data-act="${act}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>إضافة صف</button></div>`;
const WB_IC = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M7 9h6M7 12h9"/><path d="M8 20l1.5-4M16 20l-1.5-4"/></svg>';
const nwModes = () => NW.board ? `<div class="nw-modes"><button class="${NW.phones !== false ? 'on' : ''}" data-act="nw-ph" data-v="1"><span class="e">📱</span><b>بجوالات الطلاب</b><small>السؤال على السبورة والجواب من جوالاتهم</small></button><button class="${NW.phones === false ? 'on' : ''}" data-act="nw-ph" data-v="0"><span class="e">🖥</span><b>بدون جوالات</b><small>فرق على السبورة والمعلم يضغط</small></button></div>` : '';
const nwMode = () => `<div class="nw-mode" role="tablist"><button class="${NW.board ? '' : 'on'}" data-act="nw-mode" data-b="0">تحدي يومي</button><button class="${NW.board ? 'on' : ''}" data-act="nw-mode" data-b="1">${WB_IC}<span>تحدي مباشر</span></button></div>` + nwModes();
function nwRender(){
  clearInterval(NW.poll);
  NW.ts = Date.now();
  /* v475: a half-loaded render (spinner / lessons row still loading) is short, so the browser drops the scroll to 0; remember where the teacher was and put it back once the full step is drawn */
  const popE = NS.stack[NS.stack.length - 1], popY = popE && popE.h === location.hash && NS.cur !== location.hash ? popE.y || 0 : 0;
  const sameSt = NW.rSt === NW.step, wantY = sameSt ? Math.max(scrollY, NW.yKeep || 0, popY) : 0; NW.rSt = NW.step;
  const st = NW.step, dots = st < 4 && NW.classes.length ? `<div class="nw-dots">${[1, 2, 3].map(i => `<i class="${i <= st ? 'on' : ''}${i < st ? ' done' : ''}"></i>`).join('')}</div>` : '';
  let b = '';
  if (st === 1) {
    if (!NW.classes.length) b = empNoCls('clock', 'تحتاج صف عشان تبدأ', 'أضف صفك، وبترجع هنا تكمل التحدي مباشرة.', 'nw-addcls');
    else b = nwMode() + `<h2 class="nw-q">لمين التحدي؟</h2>${!NW.board && NW.classes.length > 1 ? '<p class="nw-hint">اختر صف أو أكثر من نفس المرحلة</p>' : ''}${(gs => gs.map(g => (gs.length > 1 ? `<div class="cp-gh nw-gh"><b>${g.label}</b></div>` : '') + `<div class="nw-tiles">${g.items.map(c => { const busy = NW.busy.has(c.id), on = NW.cls.includes(c.id); return `<button class="nw-tile${on ? ' on' : ''}${busy ? ' busy' : ''}" data-act="nw-cls-pick" data-id="${c.id}"><span class="nw-e">👥</span><b>${esc(c.name)}</b><small>${busy ? 'عنده تحدي الحين' : STAGE_AR[c.stage] || ''}</small></button>`; }).join('')}</div>`).join(''))(clsGroups(NW.classes))}
      ${NW.multi || (!NW.board && NW.classes.length > 1) || NW.cls.length ? `<button class="btn nw-go" data-act="nw-next" ${NW.cls.length ? '' : 'disabled'}>${NW.cls.length > 1 ? 'التالي · ' + NW.cls.length + ' صفوف' : 'التالي'}</button>` : ''}`;
  }
  if (st === 2 && NW.prepP) { const p = NW.prepP; p.then(() => { if (NW.step === 2 && location.hash.indexOf('#/t/new') === 0) nwRender(); }); b = (NW.skip1 ? nwMode() : '') + '<div class="spin"></div>'; }
  else if (st === 2) {
    /* v161: pick one or more: the teacher's subjects + general categories (Khalid) */
    const c = NW.classes.find(x => x.id === NW.cls[0]) || {};
    /* v390: a subject picked earlier (another class / grade) that isn't shown as a tile must not stay selected */
    if (NW.sel && NW.glob) { const ok = new Set(subjList(c).map(y => y[0].id)); NW.sel = NW.sel.filter(k => NW_GEN.some(o => o[0] === k) || ok.has(k)); }
    const sel = NW.sel || (NW.sel = []);
    const names = sel.map(nwName).filter(Boolean);
    b = (NW.skip1 ? nwMode() : '') + `<h2 class="nw-q">عن أي مادة؟</h2><p class="nw-note">اختر وحدة أو أكثر</p>
      ${subjTiles(c, sel, 'nw-subj', undefined, nwLesRow(sel))}
      <p class="nw-note">${names.length > 1 ? 'الأسئلة تجي خليط من: ' + esc(names.join('، ')) : ''}</p><div class="nw-sp"></div>
      <button class="btn nw-go" data-act="nw-subj-next" ${sel.length ? '' : 'disabled'}>التالي${sel.length ? ' (' + sel.length + ')' : ''}</button>`;
  }
  if (st === 3) {
    const end = addDays(todayKW(), Math.max(1, NW.days) - 1);
    /* v365 (Khalid): duration first; other options folded into one «الإعدادات» row; «الحين في الصف» = small link under */
    const dz = `<h2 class="nw-q">كم يوم؟</h2><div class="nw-days">${NW.days === 0 ? `<button class="nw-now on" data-act="nw-days" data-d="0">⚡ الحين في الصف<small>يبدأ وينتهي بنفس الحصة</small></button>` : ''}${[[3, '3 أيام'], [7, '7 أيام'], [14, '14 يوم']].map(d => `<button class="${NW.days === d[0] ? 'on' : ''}" data-act="nw-days" data-d="${d[0]}">${d[1]}</button>`).join('')}</div>`;
    if (NW.board) b = `<h2 class="nw-q">الفرق</h2>` + bdOpts(); else if (NW.days === 0) b = dz + bdOpts(); else
    b = dz + `
      <p class="nw-note">${esc(nwEndTxt())}</p>
      ${NW.more ? '' : `<button type="button" class="nw-set1" data-act="nw-more"><span class="ce1-e">⚙️</span><span class="grow"><b>الإعدادات</b><small>${esc(nwSumTxt())}</small></span><em>تعديل ←</em></button>`}
      <div class="nw-grp"${NW.more ? '' : ' hidden'}>
        <button type="button" class="ce1-row" data-act="nw-opt" data-k="start"><span class="ce1-e">📅</span><span class="grow"><b>يبدأ</b></span><em class="nw-v">${esc(nwStartTxt())}</em><span class="ce1-ch">←</span></button>
        <button type="button" class="ce1-row" data-act="nw-opt" data-k="diff"><span class="ce1-e">🎚️</span><span class="grow"><b>الصعوبة</b></span><em class="nw-v">${esc(nwDiffTxt())}</em><span class="ce1-ch">←</span></button>
        <button type="button" class="ce1-row" data-act="nw-ko"><span class="ce1-e">⚔️</span><span class="grow"><b>مواجهة في النهاية</b><small>${NW.koQ ? 'يتأهل ' + NW.koQ + ' · آخر ' + Math.ceil(Math.log2(NW.koQ)) + ' أيام' : 'الأوائل يتنافسون وجهاً لوجه'}</small></span><span class="ios-sw ${NW.koQ ? 'on' : ''}"><i></i></span></button>
        ${pzRow(NW.prizes, 'nw')}
        <button type="button" class="nw-less" data-act="nw-more">إخفاء ⌃</button>
      </div><div class="nw-sp"></div><button class="btn nw-go" data-act="nw-start">ابدأ التحدي 🚀</button>`;
  }
  if (st === 4) {
    const m = NW.made || [];
    b = `<h2 class="nw-q">جاهز! 🎉</h2>${m.map(x => `<div class="nw-ready"><small>${m.length > 1 ? esc(x.c.name) + ' · ' : ''}الطلاب يدخلون بهذا الرمز</small><div class="nw-code" dir="ltr">${esc(fmtCode(x.code))}</div><div class="nw-qr" data-link="${esc(joinLink(x.code))}"></div></div>`).join('')}
      <button class="btn nw-go nw-wa" data-act="nw-wa">أرسل للطلاب في واتساب</button><div class="nw-2"><button class="btn soft" data-act="nw-copy">📋 نسخ الرسالة</button><button class="btn soft" data-act="nw-show">📺 اعرض الرمز</button></div>
      <div class="nw-live" id="nw-live"></div><a class="link nw-link" href="#/t/home">تم ‹</a>`;
  }
  const canBack = st > 1 && st < 4 && !(st === 2 && NW.skip1);
  /* v361 (Khalid): main button pinned at the bottom, small back arrow on its right; top arrow hidden (still there for swipe back) */
  if (st < 4) b = b.replace(/<button class="btn nw-go"[^>]*>[^<]*<\/button>(?![\s\S]*nw-go)/, m => `<div class="nw-foot">${canBack ? `<button type="button" class="nw-bk" data-act="nw-back" aria-label="رجوع">${ic('back')}</button>` : ''}${m}</div>`);
  view(NW.board ? 'العب في الصف' : 'تحدي جديد', `<div class="nw${NW.board ? ' nw-brd' : ''}">${dots}${b}</div>`, 'new', '', canBack ? 'act:nw-back' : '');
  { const half = st === 2 && (!!NW.prepP || !QS.glob || !QS.pick); if (wantY > 0) window.scrollTo(0, wantY); NW.yKeep = half ? wantY : 0; }
  if (st === 4) { nwQr(); nwLive(); NW.poll = setInterval(() => { if (location.hash.indexOf('#/t/new') !== 0 || NW.step !== 4) return clearInterval(NW.poll); nwLive(); }, 5000); }
}
const fmtCode = c => String(c || '');
async function nwQr(){ try { await loadJs(QRJS, 'qrcode'); document.querySelectorAll('.nw-qr').forEach(el => { el.innerHTML = qrSvg(el.dataset.link); }); } catch(e){} }
async function nwLive(){
  const el = document.getElementById('nw-live'); if (!el || !NW.made) return;
  const r = await sb.from('students').select('name,created_at,class_id').in('class_id', NW.made.map(x => x.c.id)).gte('created_at', NW.t0).order('created_at', { ascending: false }).limit(60);
  const xs = r.data || [];
  el.innerHTML = `<div class="nw-lh"><b>دخلوا الحين</b><em>${xs.length}</em></div>${xs.length ? xs.map(x => `<div class="nw-lr">${esc(x.name)}<span>جديد</span></div>`).join('') : '<div class="nw-lr nw-wait">ننتظر أول طالب… تتحدث القائمة لحالها</div>'}`;
}
ACTS['nw-back'] = () => { if (NW.step > 1 && !(NW.step === 2 && NW.skip1)) { NW.step--; nwRender(); } else go('#/t/home'); };
ACTS['nw-cls-pick'] = async t => { const id = t.dataset.id;
  /* v362 (Khalid): confirm before replacing a running challenge */
  if (!NW.board && NW.busy.has(id) && !NW.cls.includes(id)) { const c = NW.classes.find(x => x.id === id) || {}; if (!await ask('الجديد يوقف القديم، ونقاطه تنحفظ في «التحديات السابقة».', { title: (c.name || 'هذا الصف') + ' عنده تحدي شغّال', cancel: 'رجوع', ok: 'كمّل', danger: false })) return; }
  /* v525 (Khalid: «ما في خيار أختار أكثر من صف»): with several classes a tap ticks the class, «التالي» moves on; one challenge = one grade */
  if (NW.multi || (!NW.board && NW.classes.length > 1)) { const gr = x => stpGrade((NW.classes.find(c => c.id === x) || {}).name), g0 = gr(id);
    if (NW.cls.includes(id)) NW.cls = NW.cls.filter(x => x !== id);
    else { const same = NW.cls.filter(x => gr(x) === g0); if (same.length !== NW.cls.length) toast('كل مرحلة لها تحدي، اخترنا لك هالمرحلة بس'); NW.cls = same.concat(id); }
    return nwRender(); }
  NW.cls = [id]; NW.step = 2; nwRender(); };
ACTS['nw-ph'] = t => { NW.phones = t.dataset.v === '1'; nwRender(); };
ACTS['nw-mode'] = t => { const b = t.dataset.b === '1'; if (NW.board === b) return; NW.board = b; NW.days = b ? 0 : 7; NW.cls = NW.skip1 ? NW.cls : []; NW.multi = false; { const h = b ? '#/t/new/board' : '#/t/new'; if (location.hash !== h) { try { history.replaceState(null, '', h); NS.cur = h; } catch(e){} } } nwRender(); };
ACTS['nw-multi'] = () => { NW.multi = true; NW.cls = []; nwRender(); };
ACTS['nw-next'] = () => { if (NW.cls.length) { NW.step = 2; nwRender(); } };
const NW_GEN = [['general', SI(21), 'ثقافة عامة'], ['quick', SI(22), 'سرعة بديهة'], ['memory', SI(23), 'ذاكرة']];
function nwName(k){ const o = NW_GEN.find(x => x[0] === k); if (o) return o[2]; const cu = CU.list.find(x => x.id === k); return cu ? String(cu.subject).replace(/^(اللغة|التربية) /, '') : ''; }
ACTS['nw-subj'] = async t => { const k = t.dataset.k, sel = NW.sel || (NW.sel = []), add = !sel.includes(k); NW.sel = add ? sel.concat(k) : sel.filter(x => x !== k); nwRender();
  if (!add || NW_GEN.some(o => o[0] === k)) return; if (!QS.glob || !QS.pick) { try { await qsLoad(); } catch(e){ return; } nwRender(); }
  if ((NW.sel || []).includes(k) && Object.keys(q4By(k)).length && !nwPkOn(k)) ACTS["nw-pk"]({ dataset: { cu: k } }); };
ACTS['nw-subj-next'] = () => { const sel = NW.sel || []; if (!sel.length) return;
  const cus = sel.filter(k => !NW_GEN.some(o => o[0] === k));
  { const z = QS.glob && QS.pick ? cus.find(cu => Object.keys(q4By(cu)).length && !nwPkOn(cu)) : null; if (z) { toast('شغّل درس واحد على الأقل'); return nwPkSheet(z); } }
  NW.cus = cus; NW.cu = cus[0] || null; NW.gtypes = sel.filter(k => NW_GEN.some(o => o[0] === k));
  NW.subj = sel.length === 1 ? nwName(sel[0]) : sel.length === 2 ? sel.map(nwName).join(' و') : 'منوعة'; if (NW.board && NW.phones !== false) return liveStart(); NW.step = 3; nwRender(); };
/* v233 (Khalid): pick lessons (one subject) + start / difficulty / knockout rows on the last step */
function nwLesCus(sel){ return (sel || []).filter(k => !NW_GEN.some(o => o[0] === k)); }
/* chosen lessons per subject: null = all */
function nwLesGet(cu){ const ls = (CFL[cu] || []).map(x => x[0]); NW.les = NW.les || {};
  if (cu in NW.les) return NW.les[cu];
  if (NW.lessons && NW.lessons.length) { const f = ls.filter(l => NW.lessons.includes(l)); return f.length && f.length < ls.length ? f : null; }
  return null; }
/* v379 (Khalid): lessons are chosen ONLY on the questions page (✓ = plays in every challenge). The challenge just shows
   how many are on and «📚 غيّر الدروس» opens the same ✓ list. */
function nwLesRow(sel){ const cus = nwLesCus(sel); if (!cus.length) return '';
  if (!QS.glob || !QS.pick) { qsLoad().then(() => { if (NW.step === 2 && location.hash.indexOf('#/t/new') === 0) nwRender(); }, () => {}); return ''; }
  const rows = cus.map(cu => { const by = q4By(cu), ls = q4VisLes(cu, by), on = ls.filter(l => by[l].some(q4On)), qn = on.reduce((n, l) => n + by[l].filter(q4On).length, 0);
    if (!ls.length) return '';
    return `<button type="button" class="ce1-row nw-pk-row${on.length ? '' : ' none'}" data-act="nw-pk" data-cu="${cu}"><span class="ce1-e">📚</span><span class="grow"><b>${cus.length > 1 ? 'دروس ' + esc(nwName(cu)) + ' · ' + esc(q4Gr(CU.list.find(x => x.id === cu) || {})) : 'الدروس'}</b><small>${on.length ? on.length + ' من ' + ls.length + ' شغّالة · ' + qn + ' سؤال' : 'ما فيه ولا درس شغّال'}</small></span><em class="nw-v">غيّر ←</em></button>`; }).join('');
  return rows ? `<div class="nw-grp">${rows}</div>` : ''; }
/* v390: official lessons only (same rule as the questions page) */
function q4VisLes(cu, by){ by = by || q4By(cu); const M = (QS.cl || {})[cu] || {}, c = CU.list.find(x => x.id === cu) || {}; let ls = Object.keys(by);
  if (ls.some(l => M[l] && M[l].t)) ls = ls.filter(l => (M[l] && M[l].t) || c.owner_id || q4Mine(cu, l)); return ls; }
function nwPkOn(cu){ const by = q4By(cu); return Object.keys(by).filter(l => by[l].some(q4On)).length; }
/* v389 (Khalid): same layout as the questions page: official lessons only, grouped by term and section */
function nwPkSheet(cu){ const by = q4By(cu), c = CU.list.find(x => x.id === cu) || {}, M = (QS.cl || {})[cu] || {}, hasMap = Object.keys(by).some(l => M[l] && M[l].t);
  let ls = Object.keys(by).sort((a, b) => (a === NO_LESSON) - (b === NO_LESSON));
  if (hasMap) { ls = ls.filter(l => (M[l] && M[l].t) || c.owner_id || q4Mine(cu, l));
    ls.sort((a, b) => { const x = M[a] || {}, y = M[b] || {}; return (x.t || 9) - (y.t || 9) || String(x.g || '').localeCompare(String(y.g || ''), 'ar') || (x.o || 999) - (y.o || 999); }); }
  const gl = l => { const m = M[l]; return hasMap ? (m && m.t ? SJ_TN[m.t] + (m.g ? ' · ' + m.g : '') : 'دروسي') : ''; };
  NW.pkLs = ls; NW.pkCu = cu;
  const html = `<div class="aw-sheet nw-pk"><h3>${SUBJ_EMOJI[c.subject] || '📘'} ${esc(nwName(cu))}</h3><p class="sub">اللي عليه ✓ يطلع للطلاب. نفس الاختيار اللي في صفحة الأسئلة.</p>
    <div class="q4-rows">${ls.map((l, i) => { const on = by[l].some(q4On), hd = gl(l) !== (i ? gl(ls[i - 1]) : null) && gl(l) ? `<div class="nw-lbl" style="margin:14px 0 4px">${esc(gl(l))}</div>` : ''; return hd + `<div class="q4-rw"><button class="q4-ck${on ? ' added' : ''}" data-act="nw-pk-t" data-i="${i}" role="checkbox" aria-checked="${on}" aria-label="${esc(q4LN(cu, l))}">✓</button><button class="q4-rt" data-act="nw-pk-t" data-i="${i}"><span class="grow"><b>${esc(q4LN(cu, l))}</b><small>${by[l].length} ${by[l].length > 2 && by[l].length < 11 ? 'أسئلة' : 'سؤال'}</small></span></button></div>`; }).join('')}</div>
    <button class="btn" data-act="nw-pk-done">تم</button></div>`;
  const open = document.querySelector('.modal .nw-pk'); if (open) { const mo = open.closest('.modal'), y = mo.scrollTop; open.outerHTML = html; mo.scrollTop = y; } else modal(html); }
/* v390 (Khalid «التصميم مختلف»): «غيّر الدروس» in a new challenge opens the very same subject page (tabs, sections, ✓); back returns to the challenge */
ACTS['nw-pk'] = t => { const cu = t.dataset.cu, c = CU.list.find(x => x.id === cu); if (!c) return; QS.subj3 = c.subject; QS.subjCu = cu; SJ.back = NW.board ? '#/t/new/board' : '#/t/new'; go('#/t/subj/' + encodeURIComponent(c.subject)); };
ACTS['nw-pk-t'] = async t => { const l = (NW.pkLs || [])[+t.dataset.i]; if (l == null) return; const qs = q4LesQs(NW.pkCu, l); if (!qs.length) return;
  const on = !qs.some(q4On); haptic(); q4Fast(qs, on, () => nwPkSheet(NW.pkCu)); };
ACTS['nw-pk-done'] = () => { closeModals(); nwRender(); };
async function nwLesLoad(cu){ if (CFL[cu]) return;
  const r = await sb.from('questions').select('lesson').eq('curriculum_id', cu).eq('status', 'approved').not('lesson', 'is', null).order('created_at').limit(5000);
  const cnt = {}, order = []; (r.data || []).forEach(q => { if (!cnt[q.lesson]) order.push(q.lesson); cnt[q.lesson] = (cnt[q.lesson] || 0) + 1; }); CFL[cu] = order.map(l => [l, cnt[l]]); }
const nwLesOn = cu => new Set(nwLesGet(cu) || (CFL[cu] || []).map(x => x[0]));
function nwLesSheet(cu){ const ls = CFL[cu] || [], on = nwLesOn(cu), all = on.size === ls.length;
  return `<div class="aw-sheet nw-ls"><div class="nw-ls-h"><h3>أي دروس شرحت${(NW.sel || []).filter(k => !NW_GEN.some(o => o[0] === k)).length > 1 ? ' في ' + esc(nwName(cu)) : ''}؟</h3><button type="button" class="nw-ls-all" data-act="nw-les-all" data-cu="${cu}">${all ? 'إلغاء الكل' : 'الكل'}</button></div>
    <p class="sub">ضغطة طويلة على درس = من الأول لين هذا الدرس</p>
    <div class="nw-ls-list">${ls.map(([l], i) => `<button type="button" class="nw-ls-r${on.has(l) ? ' on' : ''}" data-act="nw-les-t" data-cu="${cu}" data-i="${i}"><span class="nw-ls-c">${ic('check')}</span><span class="grow">${esc(l)}</span><small>${i + 1}</small></button>`).join('')}</div>
    <button class="btn" data-act="nw-les-done" ${on.size ? '' : 'disabled'}>تم</button></div>`; }
function nwLesSet(cu, set){ const ls = CFL[cu] || []; NW.les = NW.les || {}; NW.les[cu] = set.size === ls.length ? null : ls.map(x => x[0]).filter(l => set.has(l));
  const m = document.querySelector('.nw-ls'); if (m) { /* v244: update in place so the sheet doesn't jump to the top */
    const on = nwLesOn(cu); m.querySelectorAll('.nw-ls-r').forEach(r => { const x = ls[Number(r.dataset.i)]; r.classList.toggle('on', !!x && on.has(x[0])); });
    const a = m.querySelector('.nw-ls-all'); if (a) a.textContent = on.size === ls.length ? 'إلغاء الكل' : 'الكل';
    const d = m.querySelector('[data-act="nw-les-done"]'); if (d) d.disabled = !on.size; }
  const v = document.querySelector('[data-act="nw-les"][data-cu="' + cu + '"] .nw-v'), n = NW.les[cu] ? NW.les[cu].length : 0; if (v) v.textContent = n ? n + ' من ' + ls.length : 'كلها (' + ls.length + ')'; }
/* lessons saved on the challenge: null if every chosen subject is «all», else the union (all lessons for untouched subjects) */
function nwLesSave(cus){ const parts = cus.map(cu => nwLesGet(cu)); if (!parts.some(Boolean)) return null;
  return [...new Set(cus.flatMap((cu, i) => parts[i] || (CFL[cu] || []).map(x => x[0])))]; }
ACTS['nw-les'] = t => modal(nwLesSheet(t.dataset.cu));
ACTS['nw-les-all'] = t => { const cu = t.dataset.cu, ls = CFL[cu] || [], on = nwLesOn(cu); nwLesSet(cu, on.size === ls.length ? new Set() : new Set(ls.map(x => x[0]))); };
ACTS['nw-les-t'] = t => { if (NW.lpLong) { NW.lpLong = false; return; } const cu = t.dataset.cu, l = (CFL[cu] || [])[Number(t.dataset.i)]; if (!l) return; const on = nwLesOn(cu); on.has(l[0]) ? on.delete(l[0]) : on.add(l[0]); nwLesSet(cu, on); };
ACTS['nw-les-done'] = () => { closeModals(); nwRender(); };
(function(){ let tm = null;
  document.addEventListener('pointerdown', e => { const r = e.target.closest && e.target.closest('.nw-ls-r'); if (!r) return; NW.lpLong = false; clearTimeout(tm);
    tm = setTimeout(() => { NW.lpLong = true; const cu = r.dataset.cu, k = Number(r.dataset.i); nwLesSet(cu, new Set((CFL[cu] || []).slice(0, k + 1).map(x => x[0]))); haptic(); }, 450); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => document.addEventListener(ev, () => clearTimeout(tm)));
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.nw-ls-r')) e.preventDefault(); });
})();
function nwStart(){ const d = todayKW(); if (NW.startOff === 7) { const w = new Date(d + 'T12:00:00').getDay(); return addDays(d, (7 - w) % 7 || 7); } return addDays(d, NW.startOff || 0); }
const nwStartTxt = () => NW.startOff === 7 ? 'الأحد الجاي' : NW.startOff === 1 ? 'بكرة' : 'اليوم';
const nwDiffTxt = () => { const k = NW.diff || (T.settings || {}).difficulty || 'normal', d = DIFF.find(x => x[0] === k); return d ? (k === 'adaptive' ? 'حسب الطالب' : d[1]) : 'متوسط'; };
function nwEndTxt(){ const st = nwStart(), sp = cfSpan(st, NW.days, NW.koQ, 24); return 'من ' + (NW.startOff ? fmtDay(st) : 'اليوم') + ' لين ' + fmtDay(sp.end_date); }
function nwSumTxt(){ const pz = NW.prizes && NW.prizes.some(Boolean); return [nwStartTxt() === 'اليوم' ? 'يبدأ اليوم' : 'يبدأ ' + nwStartTxt(), nwDiffTxt(), NW.koQ ? 'مواجهة' : 'بدون مواجهة', pz ? 'فيه جائزة' : 'بدون جائزة'].join(' · '); }
ACTS['nw-more'] = () => { NW.more = !NW.more; nwRender(); };
function nwSpanTxt(){ const st = nwStart(), sp = cfSpan(st, NW.days, NW.koQ, 24);
  return 'من ' + fmtDay(st) + ' إلى ' + fmtDay(sp.end_date) + (NW.koQ ? ' · آخر ' + Math.ceil(Math.log2(NW.koQ)) + ' أيام مواجهات' : ''); }
ACTS['nw-opt'] = t => { const k = t.dataset.k;
  if (k === 'start') return modal(`<div class="aw-sheet"><h3>يبدأ</h3>${[[0, 'اليوم'], [1, 'بكرة'], [7, 'الأحد الجاي', 'بداية الأسبوع الدراسي']].map(o => cf3Opt('nw-set', 'start:' + o[0], (NW.startOff || 0) === o[0], o[1], o[2])).join('')}</div>`);
  if (k === 'diff') { const cur = NW.diff || (T.settings || {}).difficulty || 'normal';
    return modal(`<div class="aw-sheet"><h3>الصعوبة</h3>${DIFF.slice().sort((a, b) => (b[0] === 'adaptive') - (a[0] === 'adaptive')).map(d => cf3Opt('nw-set', 'diff:' + d[0], cur === d[0], d[0] === 'adaptive' ? 'حسب الطالب' : d[1], d[2])).join('')}</div>`); }
  if (k === 'ko') return modal(`<div class="aw-sheet"><h3>كم يتأهل للمواجهة؟</h3><p class="sub">من كل صف، حسب ترتيب النقاط.</p>${[[4, 'دوران · يومان'], [8, '3 أدوار · 3 أيام'], [16, '4 أدوار · 4 أيام']].map(o => cf3Opt('nw-set', 'ko:' + o[0], NW.koQ === o[0], o[0] + ' طلاب', o[1])).join('')}</div>`);
};
ACTS['nw-set'] = t => { const [k, v] = t.dataset.v.split(':');
  if (k === 'start') NW.startOff = Number(v); else if (k === 'diff') NW.diff = v; else if (k === 'ko') NW.koQ = Number(v);
  closeModals(); nwRender(); };
ACTS['nw-ko'] = () => { if (NW.koQ) { NW.koQ = 0; nwRender(); } else ACTS['nw-opt']({ dataset: { k: 'ko' } }); };
ACTS['nw-mysubj'] = () => { NW.allSubj = false; const el = document.getElementById('ce-subj'); if (el) { el.innerHTML = ceTiles(); return; } nwRender(); };
ACTS['nw-allsubj'] = () => { NW.allSubj = true; const el = document.getElementById('ce-subj'); if (el) { el.innerHTML = ceTiles(); return; } nwRender(); };
ACTS['nw-days'] = t => { NW.days = Number(t.dataset.d); nwRender(); };
ACTS['nw-cls'] = async f => {
  const name = f.n.value.replace(/\s+/g, ' ').trim(), stg = (f.querySelector('[name=st]:checked') || f.querySelector('[name=st]') || {}).value || defStage(f.n.value);
  if (name.length < 2) return toast('اكتب اسم الصف');
  const style = stg === 'primary' ? 'kids' : stg === 'university' ? 'uni' : 'mid';
  const { data, error } = await sb.from('classes').insert({ teacher_id: T.user.id, name, stage: stg, style, gender: schG() }).select().single();
  if (error) return toast(errMsg(error));
  learnStage(stg); NW.classes = [data]; NW.cls = [data.id]; NW.step = 2; NW.skip1 = false; nwRender();
};
ACTS['nw-start'] = async t => {
  if (NW.saving) return; NW.saving = true; t.setAttribute('aria-busy', 'true'); t.textContent = 'لحظة…';
  let endedIds = [];
  try {
    const today = nwStart(), sp = cfSpan(today, NW.days, NW.koQ, 24), gid = crypto.randomUUID();
    const cs = NW.classes.filter(c => NW.cls.includes(c.id));
    const title = cs.length === 1 ? `تحدي ${cs[0].name} · ${NW.subj}` : `تحدي ${NW.subj}`;
    if (!SG('prof_subject') && NW.cu && SUBJECTS.includes(NW.subj)) saveSettings({ prof_subject: NW.subj }).catch(() => {});
    // questions: the chosen subject's ready questions go into «أسئلتي» so the challenge can use them
    {
      let qq = sb.from('questions').select('id').is('owner_id', null).eq('status', 'approved').limit(5000);
      const cus = NW.cus || (NW.cu ? [NW.cu] : []), gts = NW.gtypes || (NW.cu ? [] : ['general', 'quick']);
      const ors = gts.length ? ['qtype.in.(' + gts.join(',') + ')'] : []; /* v379: curriculum lessons come from the ✓ on the questions page, never auto-picked */
      if (ors.length) qq = qq.or(ors.join(',')); else qq = null;
      const [all, mine] = qq ? await Promise.all([qq, qPages(() => sb.from('question_picks').select('question_id').order('question_id'))]) : [{ data: [] }, { data: [] }];
      const have = new Set((mine.data || []).map(x => x.question_id)), todo = (all.data || []).map(x => x.id).filter(id => !have.has(id));
      for (let i = 0; i < todo.length; i += 500) { const rows = todo.slice(i, i + 500).map(id => ({ question_id: id })); let r = await sb.from('question_picks').insert(rows); if (r.error && r.error.code === '23505') { const cur = await qPages(() => sb.from('question_picks').select('question_id').order('question_id')), hv = new Set((cur.data || []).map(x => x.question_id)); const rest = rows.filter(x => !hv.has(x.question_id)); r = rest.length ? await sb.from('question_picks').insert(rest) : { error: null }; } if (r.error) throw r.error; }
      if (QS.pick) todo.forEach(id => QS.pick.add(id));
    }
    const busy = cs.filter(c => NW.busy.has(c.id)).map(c => c.id);
    if (busy.length) { const r = await sb.from('competitions').update({ status: 'finished' }).in('class_id', busy).eq('status', 'active').select('id'); if (r.error) throw r.error; endedIds = (r.data || []).map(x => x.id); }
    const cus2 = NW.cus || (NW.cu ? [NW.cu] : []), gts2 = NW.gtypes || (NW.cu ? ['general', 'quick'] : ['general', 'quick']);
    const qtypes = (cus2.length ? ['curriculum'] : []).concat(gts2.length ? gts2 : cus2.length ? [] : ['general', 'quick']);
    const multi = cus2.length > 1 ? { curricula: cus2 } : {};
    const r = await sb.from('competitions').insert(cs.map(c => Object.assign({ class_id: c.id, group_id: gid, title, start_date: today, points_end_date: sp.points_end_date, end_date: sp.end_date,
      group_size: 6, qualifiers: NW.koQ || 8, round_window_hours: 24, curriculum_id: NW.cu, difficulty: NW.diff || (T.settings || {}).difficulty || 'normal', qtypes, lessons: null }, multi, pzVal(NW.prizes))));
    if (r.error) throw r.error;
    endedIds = [];
    NW.made = [];
    for (const c of cs) { let code = c.join_code; if (!c.self_join || !code) code = await rpc('set_self_join', { p_class: c.id, p_on: true }); NW.made.push({ c, code }); }
    NW.t0 = new Date(Date.now() - 60000).toISOString(); NW.step = 4; Object.keys(PCACHE).forEach(h => { if (h === '#/t/home' || h === '#/t/comps') delete PCACHE[h]; });
    nwRender();
  } catch(e){
    let back = ''; if (endedIds.length) { try { const r = await sb.from('competitions').update({ status: 'active' }).in('id', endedIds); if (r.error) throw r.error; back = ' بقيت الصفوف في تحديها السابق.'; } catch(e3){ back = ' تنبيه: التحدي السابق ما رجع، راجعه من التحديات.'; } }
    toast(errMsg(e) + back); t.removeAttribute('aria-busy'); t.textContent = 'ابدأ التحدي 🚀'; }
  NW.saving = false;
};
/* v501 one invite message for WhatsApp and copy: join link + class code + App Store link (the link preview picture comes from og:image in index.html) */
const APP_STORE = 'https://apps.apple.com/app/id6837764184';
const nwMsg = () => { const m = NW.made || [];
  return (m.length > 1 ? 'انضموا لتحدي «تحدي الستين» 🎯⏱️\nكل صف يدخل من رابطه ويختار اسمه:\n' + m.map(x => `\n${x.c.name}\n${joinLink(x.code)}\nالرمز: ${fmtCode(x.code)}`).join('\n')
    : m.length ? `انضم لتحدي «${m[0].c.name}» في «تحدي الستين» 🎯⏱️\nاضغط الرابط واختر اسمك:\n${joinLink(m[0].code)}\nأو اكتب رمز الصف: ${fmtCode(m[0].code)}` : '') + `\n\n📲 حمّل التطبيق على الآيفون:\n${APP_STORE}`; };
ACTS['nw-wa'] = () => { open('https://wa.me/?text=' + encodeURIComponent(nwMsg()), '_blank'); };
ACTS['nw-copy'] = async () => { const v = nwMsg(); try { await navigator.clipboard.writeText(v); toast('انتسخت الرسالة، الصقها وين ما تبي ✅'); } catch(e){ copyBox(v, 'رسالة الدعوة'); } };
ACTS['nw-show'] = async () => { const x = (NW.made || [])[0]; if (!x) return; let qr = ''; try { await loadJs(QRJS, 'qrcode'); qr = qrSvg(joinLink(x.code)); } catch(e){}
  const w = document.createElement('div'); w.className = 'joinshow'; w.innerHTML = `<button class="joinshow-x" aria-label="إغلاق">${ic('x')}</button><b>${esc(x.c.name)}</b><span>ادخل التطبيق واكتب الرمز</span><div class="nw-code nw-code-xl" dir="ltr">${esc(fmtCode(x.code))}</div>${qr ? `<div class="joinshow-qr">${qr}</div>` : ''}`;
  w.querySelector('.joinshow-x').onclick = () => w.remove(); document.body.appendChild(w); };
function tJoin(){
  view('انضم', `<form class="tj" data-form="t-join"><div class="tj-em">🎯</div><h2>عندك رمز؟</h2><input class="tj-in" name="code" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC123" dir="ltr" aria-label="رمز الصف"><button class="btn tj-go" type="submit">ادخل</button><p class="sub">ادخل كطالب برمز الصف، مثلاً عشان تجرّب التحدي بعين طلابك.</p></form>`, 'join');
}
ACTS['t-join'] = f => { const v = normCode(f.code.value); if (v.length < 4) return toast('اكتب الرمز كامل'); location.hash = '#/j/' + encodeURIComponent(v); };
/* ---- v409 «لعب مباشر في الصف»: the board shows the question, students answer on their phones (fun only) ---- */
const LV = { tm: null, off: 0, revFor: -1, busy: false };
function lvQ(q){ return q.body; }
async function liveQs(){
  const sel = 'id,body,options,correct_index,curriculum_id,lesson,payload,qtype,status';
  const cus = NW.cus || (NW.cu ? [NW.cu] : []), gts = NW.gtypes || [];
  const jobs = [];
  if (cus.length) {
    jobs.push(sb.from('questions').select(sel + ',question_picks!inner(teacher_id)').eq('question_picks.teacher_id', T.user.id).eq('status', 'approved').in('curriculum_id', cus).limit(2000));
    jobs.push(sb.from('questions').select(sel).eq('owner_id', T.user.id).eq('status', 'approved').in('curriculum_id', cus).limit(2000));
  }
  if (gts.length) jobs.push(sb.from('questions').select(sel).is('owner_id', null).eq('status', 'approved').in('qtype', gts).limit(2000));
  const rs = await Promise.all(jobs);
  const les = {}; cus.forEach(cu => { try { les[cu] = nwLesGet(cu); } catch(e){ les[cu] = null; } });
  let pool = []; rs.forEach(r => (r.data || []).forEach(q => pool.push(q)));
  pool = pool.filter(q => Array.isArray(q.options) && q.options.length >= 2 && q.options.length <= 4 && q.correct_index != null && !(q.payload && (q.payload.kind === 'order' || q.payload.kind === 'game')) &&
    (!q.curriculum_id || !les[q.curriculum_id] || les[q.curriculum_id].includes(q.lesson)));
  const seen = new Set(); pool = pool.filter(q => !seen.has(q.id) && seen.add(q.id));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, 10).map(q => ({ body: q.body, options: q.options, c: q.correct_index }));
}
async function liveStart(){
  if (LV.busy) return; LV.busy = true; toast('لحظة…');
  try {
    const cid = NW.cls[0], c = (NW.classes || []).find(x => x.id === cid) || {};
    const qs = await liveQs();
    if (qs.length < 4) { LV.busy = false; return toast('ما فيه أسئلة كافية (٤ على الأقل)، علّم دروس في «الأسئلة»'); }
    let code = c.join_code; if (!c.self_join || !code) code = await rpc('set_self_join', { p_class: cid, p_on: true });
    const id = await rpc('live_create', { p_class: cid, p_qs: qs, p_secs: 20 });
    LV.busy = false; liveBoard(id, c, code);
  } catch(e){ LV.busy = false; toast(errMsg(e)); }
}
function liveBoard(id, c, code){
  let el = document.getElementById('lvb'); if (el) el.remove();
  el = document.createElement('div'); el.id = 'lvb'; el.className = 'lvb'; document.body.appendChild(el);
  const link = joinLink(code); let qrh = '';
  loadJs(QRJS, 'qrcode').then(() => { qrh = qrSvg(link); lvbDraw.last = null; }).catch(() => {});
  const st = { id, c, code, link, s: null };
  const poll = async () => {
    if (!document.getElementById('lvb')) { clearInterval(LV.tm); return; }
    try { const s = await rpc('live_t_state', { p_game: id }); LV.off = Date.parse(s.now) - Date.now(); st.s = s; lvbDraw(el, st, () => qrh); lvbAuto(st); } catch(e){}
  };
  clearInterval(LV.tm); LV.tm = setInterval(poll, 1000); poll();
  el.addEventListener('click', async e => {
    const b = e.target.closest('[data-lv]'); if (!b) return;
    const a = b.dataset.lv;
    if (a === 'x') { if (st.s && st.s.status !== 'done') { try { await rpc('live_t_act', { p_game: id, p_act: 'end' }); } catch(x){} } clearInterval(LV.tm); el.remove(); return; }
    try { await rpc('live_t_act', { p_game: id, p_act: a }); poll(); } catch(x){ toast(errMsg(x)); }
  });
}
function lvbAuto(st){
  const s = st.s; if (!s || s.status !== 'q' || LV.revFor === s.qi + ':' + st.id) return;
  const left = s.secs * 1000 - (Date.now() + LV.off - Date.parse(s.q_at));
  if (left <= 0 || (s.players.length && s.answered >= s.players.length)) { LV.revFor = s.qi + ':' + st.id; rpc('live_t_act', { p_game: st.id, p_act: 'reveal' }).catch(() => {}); }
}
function lvbDraw(el, st, qrf){
  const s = st.s; if (!s) return; const L = ['أ', 'ب', 'ج', 'د'];
  const pl = s.players || [], top = n => pl.slice(0, n).map((p, i) => `<div class="lv-row"><b>${i + 1}</b><span>${p.av ? avI(p.av) : ''} ${esc(p.name)}</span><em>${p.pts}</em></div>`).join('');
  let h = `<button class="lv-x" data-lv="x" aria-label="إنهاء">${ic('x')}</button>`;
  if (s.status === 'lobby') {
    h += `<div class="lv-t"><h1>العب في الصف الحين</h1><span class="lv-pill">${esc(st.c.name || '')}</span></div>
      <div class="lv-join"><div><div class="lv-h">ادخل التطبيق beat60s.com واكتب رمز الصف</div><div class="lv-code" dir="ltr">${esc(fmtCode(st.code))}</div></div><div class="lv-qr">${qrf()}</div></div>
      <div class="lv-chips">${pl.map(p => `<span class="lv-chip">${p.av ? avI(p.av) : ''} ${esc(p.name)}</span>`).join('') || '<span class="lv-h">ننتظر الطلاب…</span>'}</div>
      <div class="lv-h">${pl.length} لاعب دخلوا · ${s.n} أسئلة · ٢٠ ثانية لكل سؤال · للمتعة بس</div>
      <button class="lv-go" data-lv="start" ${pl.length ? '' : 'disabled'}>ابدأ ▶</button>`;
  } else if (s.status === 'q') {
    const left = Math.max(0, s.secs * 1000 - (Date.now() + LV.off - Date.parse(s.q_at))), pct = Math.round(left / (s.secs * 1000) * 100);
    h += `<div class="lv-t"><span class="lv-pill">السؤال ${s.qi + 1} من ${s.n}</span><span class="lv-pill">${s.answered} جاوبوا من ${pl.length}</span></div>
      <div class="lv-bar"><i style="width:${pct}%"></i></div><div class="lv-q">${esc(s.q.body)}</div>
      <div class="lv-opts">${s.q.options.map((o, i) => `<div class="lv-o"><b>${L[i]}</b> ${esc(o)}</div>`).join('')}</div>
      <button class="lv-go lv-sm" data-lv="reveal">أظهر الجواب</button>`;
  } else if (s.status === 'reveal') {
    const tot = (s.votes || []).reduce((a, b) => a + b, 0) || 1;
    h += `<div class="lv-t"><span class="lv-pill">النتيجة</span></div><div class="lv-q">${esc(s.q.body)}</div>
      <div class="lv-opts">${s.q.options.map((o, i) => `<div class="lv-o ${i === s.c ? 'ok' : 'no'}"><i style="width:${Math.round((s.votes[i] || 0) / tot * 100)}%"></i><span><b>${L[i]}</b> ${esc(o)}</span><em>${s.votes[i] || 0}</em></div>`).join('')}</div>
      <div class="lv-top">${top(3)}</div><button class="lv-go" data-lv="next">${s.qi + 1 >= s.n ? 'الفائزون' : 'السؤال التالي'} ◀</button>`;
  } else {
    h += `<div class="lv-t"><h1>🏆 الفائزون</h1><span class="lv-pill">للمتعة بس</span></div><div class="lv-pod">${pl.slice(0, 3).map((p, i) => `<div class="p${i + 1}">${['🥇', '🥈', '🥉'][i]}<b>${p.av ? avI(p.av) : ''} ${esc(p.name)}</b><small>${p.pts}</small></div>`).join('')}</div><button class="lv-go" data-lv="x">إنهاء</button>`;
  }
  const key = s.status + s.qi + pl.length + (s.answered || 0) + (s.status === 'q' ? '' : '');
  if (s.status === 'q') { const bar = el.querySelector('.lv-bar i'); if (bar && el.dataset.k === 'q' + s.qi + pl.length) { bar.style.width = Math.round(Math.max(0, s.secs * 1000 - (Date.now() + LV.off - Date.parse(s.q_at))) / (s.secs * 1000) * 100) + '%'; const p2 = el.querySelector('.lv-t .lv-pill:last-child'); if (p2) p2.textContent = s.answered + ' جاوبوا من ' + pl.length; return; } el.dataset.k = 'q' + s.qi + pl.length; }
  else el.dataset.k = '';
  el.innerHTML = h;
}
/* student side */
function livePoll(){
  clearInterval(livePoll.t);
  const tick = async () => {
    const slot = document.getElementById('lv-slot'); if (!slot) { clearInterval(livePoll.t); return; }
    try { const g = await rpc('student_live', { p_token: S.token }); slot.innerHTML = g ? `<button class="lv-card" data-act="lv-join" data-id="${g.id}"><span>🔴</span><div><b>لعبة مباشرة الحين</b><small>انضم</small></div><i>‹</i></button>` : ''; } catch(e){}
  };
  tick(); livePoll.t = setInterval(tick, 4000);
}
ACTS['lv-resume'] = async t => { try { const c = (await sb.from('classes').select('*').eq('id', t.dataset.c).single()).data; let code = c.join_code; if (!c.self_join || !code) code = await rpc('set_self_join', { p_class: c.id, p_on: true }); liveBoard(t.dataset.id, c, code); } catch(e){ toast(errMsg(e)); } };
ACTS['lv-join'] = async t => { const id = t.dataset.id; try { await rpc('live_join', { p_token: S.token, p_game: id }); liveStudent(id); } catch(e){ toast('انتهت اللعبة'); } };
function liveStudent(id){
  let el = document.getElementById('lvs'); if (el) el.remove();
  el = document.createElement('div'); el.id = 'lvs'; el.className = 'lvs'; document.body.appendChild(el);
  let off = 0, last = '';
  const draw = s => {
    const L = ['أ', 'ب', 'ج', 'د'];
    let h = `<div class="lvs-top"><span>⭐ ${s.pts}</span><span>${s.status === 'lobby' ? '' : 'مركزك ' + s.rank + ' من ' + s.players}</span></div>`;
    if (s.status === 'lobby') h += `<div class="lvs-mid"><div class="e">✅</div><b>دخلت!</b><small>ننتظر المعلم يبدأ… (${s.players} دخلوا)</small></div>`;
    else if (s.status === 'q') {
      const left = Math.max(0, s.secs * 1000 - (Date.now() + off - Date.parse(s.q_at))), pct = Math.round(left / (s.secs * 1000) * 100);
      h += `<div class="lvs-bar"><i style="width:${pct}%"></i></div><div class="lvs-q">${esc(s.q.body)}</div><div class="lvs-o">${s.q.options.map((o, i) => `<button class="${s.choice === i ? 'pick' : ''}" data-i="${i}" ${s.choice != null ? 'disabled' : ''}><b>${L[i]}</b> ${esc(o)}</button>`).join('')}</div>${s.choice != null ? '<div class="lvs-wait">انحفظ جوابك ✓ ننتظر الباقي…</div>' : ''}`;
    } else if (s.status === 'reveal') h += `<div class="lvs-mid"><div class="e">${s.choice == null ? '⏱' : s.ok ? '🎉' : '💪'}</div><b>${s.choice == null ? 'انتهى الوقت' : s.ok ? 'صح! +' + s.got + ' نقطة' : 'غلط'}</b><small>الجواب: ${esc(s.q.options[s.c])}</small></div>`;
    else h += `<div class="lvs-mid"><div class="e">${s.rank === 1 ? '🥇' : s.rank === 2 ? '🥈' : s.rank === 3 ? '🥉' : '🎮'}</div><b>المركز ${s.rank} من ${s.players}</b><small>${s.pts} نقطة · للمتعة بس</small><button class="lvs-back" data-lv="back">رجوع</button></div>`;
    const k = s.status + s.qi + (s.choice == null ? 'n' : s.choice) + s.pts + s.rank + s.players;
    if (s.status === 'q' && k === last) { const b = el.querySelector('.lvs-bar i'); if (b) b.style.width = Math.round(Math.max(0, s.secs * 1000 - (Date.now() + off - Date.parse(s.q_at))) / (s.secs * 1000) * 100) + '%'; return; }
    last = k; el.innerHTML = h;
  };
  let busy = false, fails = 0;
  const tm = setInterval(async () => {
    if (!document.getElementById('lvs')) return clearInterval(tm);
    if (busy) return; busy = true;
    try { const s = await rpc('live_s_state', { p_token: S.token, p_game: id }); fails = 0; off = Date.parse(s.now) - Date.now(); draw(s); }
    catch(e){ if (++fails >= 8 || /invalid_session|not_found|forbidden/.test(String(e && e.message))) { clearInterval(tm); el.remove(); toast('انقطعت اللعبة'); loadHome(); } else if (fails === 3) toast('نعيد الاتصال…'); }
    finally { busy = false; }
  }, 1000);
  el.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.lv === 'back') { clearInterval(tm); el.remove(); loadHome(); return; }
    if (b.dataset.i !== undefined) { try { await rpc('live_answer', { p_token: S.token, p_game: id, p_choice: +b.dataset.i }); haptic(); } catch(x){ toast('ما وصلت إجابتك، اضغطها مرة ثانية'); } }
  });
}
ACTS['h-retry'] = t => { t.setAttribute('aria-busy', 'true'); t.textContent = 'جارٍ التحميل…'; tHome().catch(e => { toast('ما زال التحميل متعذّراً. تأكد من الاتصال'); t.removeAttribute('aria-busy'); t.textContent = 'إعادة المحاولة'; }); };
ACTS['h-res-idle'] = t => { RS.sort = 'idle'; RS.q = ''; location.hash = '#/t/results/' + t.dataset.c; };

/* ---- quick-start wizard ---- */
const STAGES = [['primary', 'ابتدائي', 'الصفوف 1–5', 'kids', 'star'], ['middle', 'متوسط', 'الصفوف 6–9', 'mid', 'layers'], ['secondary', 'ثانوي', 'الصفوف 10–12', 'mid', 'chart']];
const QTYPES = [['curriculum', 'المنهج', 'أسئلة من مادتك', 'layers'], ['general', 'معلومات عامة', 'ثقافة ومعرفة', 'help'], ['quick', 'سرعة بديهة', 'حساب وألغاز', 'clock'], ['memory', 'الذاكرة', 'تذكّر وترتيب', 'star']];
const SUBJECTS = ['عام', 'اللغة العربية', 'الرياضيات', 'العلوم', 'التربية الإسلامية', 'اللغة الإنجليزية', 'الاجتماعيات', 'الحاسوب', 'أخرى'];
const METHODS = [['manual', 'إضافة يدوية', 'اكتب اسم الصف وأسماء الطلبة', 'edit'], ['file', 'رفع ملف Excel', 'عدة صفوف دفعة واحدة', 'upload'], ['self', 'يسجّل الطلبة عبر الرابط', 'رابط يسجل به الطلبة بأنفسهم', 'user']];
const W = { step: 0, stage: null, qtypes: ['curriculum', 'general', 'quick'], subject: 'عام', method: null, cname: '', names: '', self: '', multi: null, compNow: true, start: '' };
const WSTEPS = ['الصف والطلبة', 'المراجعة'];
function wSave(){
  const g = id => document.getElementById(id);
  if (g('w-cname')) W.cname = g('w-cname').value.trim();
  if (g('w-names')) W.names = g('w-names').value;
  if (g('w-self')) W.self = g('w-self').value;
  if (g('w-sub')) W.subject = g('w-sub').value;
  if (g('w-start')) W.start = g('w-start').value;
}
function renderWizard(){
  /* two steps: (1) stage + class + how students join, (2) editable summary: class, competition date, question source */
  if (W.step > 2) W.step = 2;
  const s = W.step;
  const prog = `<div class="w-prog">${WSTEPS.map((n, i) => `<div class="w-st ${i + 1 < s ? 'done' : i + 1 === s ? 'cur' : ''}"><span>${i + 1 < s ? '✓' : i + 1}</span><small>${n}</small></div>`).join('')}</div>`;
  let body = '', ok = true;
  if (s === 1) {
    let how = '';
    if (W.method === 'manual') {
      how = `<div class="field"><label for="w-cname">اسم الصف</label><input class="input" id="w-cname" value="${esc(W.cname)}" placeholder="مثال: السادس / أ"></div>
        <div class="field"><label for="w-names">أسماء الطلبة <small class="muted">اسم في كل سطر، ويمكن إضافة الرقم بعد فاصلة. يمكنك تركها فارغة الآن.</small></label><textarea class="input" id="w-names" rows="6" placeholder="سارة العتيبي، 1001&#10;ليان الزامل، 1002">${esc(W.names)}</textarea></div>`;
    } else if (W.method === 'file') {
      const g = W.multi;
      how = `<p class="sub">ملف واحد بثلاثة أعمدة: الاسم، رقم الطالب، الصف.</p>
        <div class="row"><button class="btn" data-act="w-file">${ic('upload')} ${g ? 'اختيار ملف آخر' : 'اختيار الملف'}</button><button class="btn soft" data-act="t-multi-sample">${ic('download')} نموذج</button></div><input type="file" id="wxl" accept=".xlsx,.xls,.csv" class="hide" data-change="w-file-chosen">` +
        (g ? `<div class="card"><b>سيُضاف ${Object.values(g).reduce((a, x) => a + x.length, 0)} طالب/ـة في ${Object.keys(g).length} صف</b>${Object.keys(g).map(k => `<div class="row between dash-link"><span>${esc(k)}</span><span class="sub">${g[k].length}</span></div>`).join('')}</div>` : '');
    } else if (W.method === 'self') {
      how = `<div class="field"><label for="w-self">أسماء الصفوف <small class="muted">صف في كل سطر. نعطيك رابطاً لكل صف يسجّل منه الطلبة أسماءهم ويحصلون على رموزهم.</small></label><textarea class="input" id="w-self" rows="4" placeholder="السادس / أ&#10;السادس / ب">${esc(W.self)}</textarea></div>`;
    }
    body = `<h2 class="w-h">الصف والطلبة</h2>
      <div class="field"><label>المرحلة الدراسية</label><div class="picks picks2">${STAGES.map(x => `<button class="pick ${W.stage === x[0] ? 'on' : ''}" data-act="w-stage" data-v="${x[0]}"><span class="pick-ic">${ic(x[4])}</span><b>${x[1]}</b><small>${x[2]}</small></button>`).join('')}</div></div>
      <div class="field"><label>طريقة إضافة الطلبة</label><div class="picks">${METHODS.map(x => `<button class="pick wide ${W.method === x[0] ? 'on' : ''}" data-act="w-method" data-v="${x[0]}"><span class="pick-ic">${ic(x[3])}</span><div><b>${x[1]}</b><small>${x[2]}</small></div></button>`).join('')}</div></div>
      ${how}`;
    ok = !!W.stage && !!W.method && (W.method !== 'file' || !!W.multi);
  } else {
    if (!W.start) W.start = todayKW();
    const pe = addDays(W.start, 4), end = addDays(pe, 3), stg = STAGES.find(x => x[0] === W.stage);
    const clsTxt = W.method === 'manual' ? `${esc(W.cname)}${W.names.trim() ? ' · ' + W.names.split('\n').filter(x => x.trim()).length + ' طالب/ـة' : ' · بدون طلبة الآن'}` :
      W.method === 'file' ? `${Object.keys(W.multi || {}).length} صف · ${Object.values(W.multi || {}).reduce((a, x) => a + x.length, 0)} طالب/ـة من الملف` :
      `${W.self.split('\n').filter(x => x.trim()).length} صف · يسجّل الطلبة عبر الرابط`;
    body = `<h2 class="w-h">راجع قبل الإنشاء</h2>
      <div class="set-grp">
        <button class="set-row" data-act="w-prev"><span class="grow rl-txt"><b>الصف</b><small>${stg ? stg[1] + ' · ' : ''}${clsTxt}</small></span><span class="link">تعديل</span></button>
      </div>
      <div class="field"><label>التحدي</label><div class="tabs"><button type="button" class="${W.compNow ? 'on' : ''}" data-act="w-comp" data-v="1">أنشئها الآن</button><button type="button" class="${!W.compNow ? 'on' : ''}" data-act="w-comp" data-v="0">لاحقاً</button></div></div>
      ${W.compNow ? `<div class="card col"><div class="field"><label for="w-start">موعد بداية التحدي</label><input class="input" type="date" id="w-start" value="${W.start}" data-change="w-start"></div>
        <div class="row between"><span class="sub">جمع النقاط</span><b>${esc(fmtDate(W.start))} ← ${esc(fmtDate(pe))}</b></div>
        <div class="row between"><span class="sub">التصفيات حتى</span><b>${esc(fmtDate(end))}</b></div>
        <p class="sub">جولة رسمية يومياً: 4 أسئلة × 15 ثانية. يتأهل 8 للتصفيات. تقدر تعدّلها بعدين من التحدي.</p></div>` : ''}
      <div class="field"><label>مصدر الأسئلة</label><div class="lv-chips w-chips">${QTYPES.map(x => `<button type="button" class="${W.qtypes.includes(x[0]) ? 'on' : ''}" data-act="w-qtype" data-v="${x[0]}" aria-pressed="${W.qtypes.includes(x[0])}">${x[1]}</button>`).join('')}</div></div>
      ${W.qtypes.includes('curriculum') ? `<div class="field"><label for="w-sub">المادة</label><select class="input" id="w-sub">${SUBJECTS.map(x => `<option ${W.subject === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>` : ''}`;
    ok = W.qtypes.length > 0;
  }
  const nav = `<div class="row w-nav">${s > 1 ? `<button class="btn soft" data-act="w-prev">رجوع</button>` : ''}<button class="btn" data-act="${s === 2 ? 'w-finish' : 'w-next'}" ${ok ? '' : 'disabled'}>${s === 2 ? (W.compNow && W.start > todayKW() ? 'إنشاء وجدولة التحدي' : 'إنشاء') : 'التالي'}</button></div>`;
  view('إعداد سريع', `<div class="card w-card">${prog}<div class="col">${body}</div></div>${nav}`, 'home');
}
ACTS['w-stage'] = t => { wSave(); W.stage = t.dataset.v; renderWizard(); };
ACTS['w-qtype'] = t => { wSave(); const k = t.dataset.v; W.qtypes = W.qtypes.includes(k) ? W.qtypes.filter(x => x !== k) : W.qtypes.concat(k); renderWizard(); };
ACTS['w-method'] = t => { wSave(); W.method = t.dataset.v; renderWizard(); };
ACTS['w-comp'] = t => { wSave(); W.compNow = t.dataset.v === '1'; renderWizard(); };
ACTS['w-start'] = () => { wSave(); renderWizard(); };
ACTS['w-prev'] = () => { wSave(); W.step = 1; renderWizard(); };
ACTS['w-next'] = () => {
  wSave();
  if (W.method === 'manual' && !W.cname) return toast('اكتب اسم الصف');
  if (W.method === 'self' && !W.self.trim()) return toast('اكتب اسم صف واحد على الأقل');
  W.step = 2; renderWizard();
};
ACTS['w-file'] = () => document.getElementById('wxl').click();
ACTS['w-file-chosen'] = async t => {
  const file = t.files && t.files[0]; if (!file) return;
  try {
    const list = parseMulti(await readRows(file)); t.value = '';
    if (!list.length) return toast('لم أجد بيانات. تأكد من الأعمدة: الاسم، رقم الطالب، الصف');
    const g = {}; list.forEach(x => (g[x.cls] = g[x.cls] || []).push({ name: x.name, student_no: x.student_no, phone: x.phone, gender: x.gender }));
    W.multi = g; renderWizard();
  } catch(e){ toast('تعذّرت قراءة الملف'); }
};
ACTS['w-finish'] = async t => {
  wSave();
  t.disabled = true; t.textContent = 'جارٍ الإنشاء...';
  const st = STAGES.find(x => x[0] === W.stage);
  const base = { teacher_id: T.user.id, gender: schG(), stage: W.stage, style: st ? st[3] : 'mid', qtypes: W.qtypes, subject: W.qtypes.includes('curriculum') ? W.subject : null };
  const plan = [];
  if (W.method === 'manual') plan.push({ name: W.cname, rows: W.names.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const p = l.split(/[،,\t]/); return { name: p[0].trim(), student_no: (p[1] || '').trim() }; }) });
  else if (W.method === 'file') Object.keys(W.multi).forEach(k => plan.push({ name: k, rows: W.multi[k] }));
  else W.self.split('\n').map(x => x.trim()).filter(Boolean).forEach(k => plan.push({ name: k, rows: [], self: true }));
  /* resumable: a retry after a partial failure continues from what was already saved (no duplicate classes / students / competitions) */
  const P = W.prog = W.prog || { gid: crypto.randomUUID(), by: {} };
  const made = []; let added = 0; const gid = P.gid;
  try {
    for (const p of plan) {
      const g = P.by[p.name] = P.by[p.name] || { c: null, batches: 0, added: 0, self: false, comp: false };
      if (!g.c) { const r = await sb.from('classes').insert(Object.assign({ name: p.name }, base)).select().single(); if (r.error) throw r.error; g.c = r.data; }
      const c = g.c;
      for (let i = g.batches * 150; i < p.rows.length; i += 150) { const x = await rpc('add_students', { p_class: c.id, p_rows: p.rows.slice(i, i + 150) }); g.added += x.added.length; g.batches++; }
      added += g.added;
      if (p.self && !g.self) { c.join_code = await rpc('set_self_join', { p_class: c.id, p_on: true }); g.self = true; }
      if (W.compNow && !g.comp) {
        const pe = addDays(W.start, 4);
        const k = await sb.from('competitions').insert({ class_id: c.id, group_id: gid, qtypes: W.qtypes, difficulty: (T.settings || {}).difficulty || 'normal', title: 'تحدي تحدي الستين', start_date: W.start, points_end_date: pe, end_date: addDays(pe, 3), group_size: 6, qualifiers: 8, round_window_hours: 24 });
        if (k.error) throw k.error;
        g.comp = true;
      }
      made.push(c);
    }
  } catch(e){
    const vals = Object.values(P.by), nc = vals.filter(g => g.c).length, ns = vals.reduce((a, g) => a + g.added, 0);
    await ask((nc || ns ? `حُفظ حتى الآن: ${nc} صف${ns ? ' و' + ns + ' طالب/ـة' : ''}. ` : 'لم يُحفظ شيء بعد. ') + 'اضغط «إكمال الإنشاء» لإكمال الباقي دون تكرار ما حُفظ.\n\nالسبب: ' + errMsg(e), { title: 'لم يكتمل الإعداد', alert: true, ok: 'حسناً', danger: false });
    t.disabled = false; t.textContent = 'إكمال الإنشاء'; return;
  }
  W.prog = null;
  const links = made.filter(c => c.join_code);
  view('تم الإعداد 🎉', `<div class="card col center"><div class="medal" style="width:96px;height:96px">${ic('check')}</div><b style="font-size:20px">جاهز!</b><p class="sub">أُنشئ ${made.length} صف${added ? ' وأُضيف ' + added + ' طالب/ـة' : ''}${W.compNow ? '، والتحدي يبدأ ' + esc(fmtDate(W.start)) : ''}.</p></div>` +
    (links.length ? `<div class="card col"><b>روابط التسجيل</b>${links.map(c => `<div class="col" style="gap:6px"><b>${esc(c.name)}</b><div class="join-box" dir="ltr">${esc(joinLink(c.join_code))}</div><button class="btn sm" data-act="copy" data-v="${esc(joinLink(c.join_code))}">نسخ الرابط</button></div>`).join('')}</div>` : '') +
    `<a class="btn" href="#/t/classes" style="text-decoration:none">${ic('send')} مشاركة طريقة الدخول</a>
     ${W.compNow ? `<a class="btn soft" href="#/t/comps" style="text-decoration:none">عرض التحدي</a>` : ''}
     ${(QS.list || []).some(q => q.status === 'draft') ? `<a class="btn ghost" href="#/t/questions" style="text-decoration:none">مراجعة الأسئلة المنتظرة</a>` : ''}
     <button class="btn ghost" data-act="w-done">الرئيسية</button>`, 'home');
  Object.assign(W, { step: 0, stage: null, method: null, cname: '', names: '', self: '', multi: null, start: '' });
};
ACTS['w-done'] = () => go('#/t/home');

/* ---- classes ---- */
function styleCards(sel){
  return `<div class="style-cards">${['kids', 'mid', 'uni'].map(k => `<button type="button" class="style-card ${k === sel ? 'on' : ''}" data-act="pick-style" data-style="${k}"><div class="sw" style="background:${STYLE_SW[k]}"></div>${STYLE_AR[k]}</button>`).join('')}</div>`;
}
ACTS['pick-style'] = t => {
  t.parentElement.querySelectorAll('.style-card').forEach(b => b.classList.remove('on'));
  t.classList.add('on');
  const hid = t.closest('form') && t.closest('form').querySelector('[name=style]');
  if (hid) hid.value = t.dataset.style;
};
const CL = { classes: [], archived: [], byId: {}, students: {}, comps: {}, stat: {}, q: {}, sort: {}, sent: new Set(), open: new Set(), tab: 'classes' };
async function tClasses(){
  const [c, s, k] = await Promise.all([
    sb.from('classes').select('*').order('created_at'),
    sb.from('students').select('*').order('created_at'),
    sb.from('competitions').select('*').eq('status', 'active').order('created_at'),
    sb.from('competitions').select('id,group_id,class_id,title,start_date,end_date').eq('status', 'finished').order('end_date', { ascending: false }).limit(120)
  ]).then(r => { CL.past = (r[3] && r[3].data) || []; return r; });
  if (c.error) throw c.error; if (s.error) throw s.error; if (k.error) throw k.error;
  CL.classes = c.data.filter(x => !x.archived); CL.archived = c.data.filter(x => x.archived); CL.byId = {}; CL.students = {}; CL.comps = {}; CL.allComps = k.data;
  c.data.forEach(x => { CL.byId[x.id] = x; CL.students[x.id] = []; });
  s.data.forEach(x => { if (CL.students[x.class_id]) CL.students[x.class_id].push(x); });
  k.data.forEach(x => { CL.comps[x.class_id] = x; });
  CL.stat = {};
  if (k.data.length) {
    const a = await sb.from('attempts').select('student_id,play_date,total_points').eq('kind', 'official').eq('status', 'finished').in('competition_id', k.data.map(x => x.id));
    const td = todayKW();
    (a.data || []).forEach(r => { const o = CL.stat[r.student_id] || (CL.stat[r.student_id] = { pts: 0, rounds: 0, today: false }); o.pts += r.total_points || 0; o.rounds++; if (r.play_date === td) o.today = true; if (!o.last || r.play_date > o.last) o.last = r.play_date; });
  }
  await loadCurricula().catch(() => {});
  if (T.compPreset && CL.tab === 'comps') { const p = T.compPreset; T.compPreset = null; if (CL.classes.length) { T.compEdit = 'new'; await ACTS['cp-new'](); CC.cu = p.cu || ''; CC.lessons = p.lessons || []; renderClasses(); return; } }
  renderClasses();
}
function renderClasses(){
  if (location.hash.indexOf('#/t/ch/') === 0 && !T.compEdit) return renderChallenge(decodeURIComponent(location.hash.slice(7)));
  const cl = CL.tab !== 'comps';
  const more = '';
  const onNew = location.hash.indexOf('#/t/new') === 0;
  const cur = cl && CL.cur && !CL.sel && CL.byId[CL.cur];
  if (cl && CL.cur && !cur && !CL.sel) { CL.cur = null; CL.last = null; return location.replace('#/t/classes'); }
  if (cur) { view(cur.name, classPage(cur), 'classes', `<button class="icon-btn" data-act="c-pmore" aria-label="المزيد">${ic('more')}</button>`, '#/t/classes'); if (CL.addFocus) { const i = document.querySelector('.cp1 .cl-add1 input'); CL.addFocus = null; if (i) i.focus(); } return; }
  if (!cl && !onNew && T.compEdit && T.compEdit !== 'new') { view('تعديل التحدي', compForm(), 'home', `<button class="icon-btn" data-act="cp-cancel" aria-label="إغلاق">${ic('x')}</button>`); cfAuto(); cfUpdate(); cfLessons(); ceSum(); return; }
  view(cl ? 'الصفوف' : onNew && T.compEdit ? 'تحدي جديد' : T.compEdit ? 'التحديات' : 'التحديات السابقة', (cl ? classesList() : compsPanel()) + selBar(), cl ? 'classes' : onNew ? 'new' : 'home', more, cl || onNew ? undefined : '#/t/home');
  cfAuto(); cfUpdate(); cfLessons();
  if (CL.addFocus) { const i = document.querySelector(`.cls[data-cid="${CL.addFocus}"] .cl-add1 input`); CL.addFocus = null; if (i) i.focus(); }
}
/* challenge page (v109): big «played today», remind the rest, ranking; everything else under ⋯ */
function renderChallenge(gid){
  const ks = (CL.allComps || []).filter(k => (k.group_id || k.id) === gid); if (!ks.length) return location.replace('#/t/home');
  if (CL.chg !== gid) CL.chSel = null;
  const c = ks[0], ph = phaseOf(c), multi = ks.length > 1;
  const st = ks.flatMap(k => (CL.students[k.class_id] || []).filter(x => x.approved !== false).map(x => Object.assign({ _c: (CL.byId[k.class_id] || {}).name }, x)));
  const n = st.length, played = st.filter(x => CST(x.id).today).length, left = n - played;
  const days = ph === 'points' ? cfDays(todayKW(), c.points_end_date) : ph === 'knockout' ? cfDays(todayKW(), c.end_date) : null;
  const meta = c.paused_at ? '⏸ متوقف مؤقتاً' : (PHASE_AR[ph] || '') + (days != null ? ' · ' + (days > 0 ? 'باقي ' + daysAr(days) : 'آخر يوم') : '');
  const rows = st.slice().sort((a, b) => CST(b.id).pts - CST(a.id).pts || a.name.localeCompare(b.name, 'ar'));
  const names = ks.map(k => (CL.byId[k.class_id] || {}).name).filter(Boolean).join('، ');
  CL.chg = gid;
  const body = `<div class="ch1"><div class="ch-sub">${esc(names)}</div><div id="ch-warn"></div>
    <div class="ch-hero"><small>لعبوا اليوم</small><div class="ch-big"><b>${played}</b> <span>من ${n}</span></div><div class="ch-bar"><i style="width:${n ? played * 100 / n : 0}%"></i></div>
    ${left && !c.paused_at && ph === 'points' ? `<button class="btn ch-rem" data-act="ch-remind">🔔 ذكّر الباقين (${left})</button>` : ''}</div>
    ${chJoinLine(ks)}${chIdleLine(ks, st, ph)}
    <div class="ch-acts">${[['cp-try', '🎮', 'جرّب'], ['ch-code', '🔗', 'الرمز'], ['ch-edit', '✏️', 'تعديل'], ['ch-det', '📊', 'التفاصيل']].map(o => `<button class="ch-a" data-act="ch-run" data-a="${o[0]}" data-g="${esc(gid)}"><span>${o[1]}</span>${o[2]}</button>`).join('')}</div>
    <div class="ch-2">${c.paused_at ? `<button class="ch-b" data-act="cp-resume" data-g="${esc(gid)}">▶️ استئناف</button>` : `<button class="ch-b" data-act="cp-pause" data-g="${esc(gid)}">⏸ إيقاف مؤقت</button>`}<button class="ch-b end" data-act="cp-end" data-g="${esc(gid)}">🏁 إنهاء</button></div>
    <p class="ch-meta">${esc(meta)}</p><div id="ch-star"></div>
    ${rows.length && !CL.chSel ? chMsgLine(rows) : ''}
    ${rows.length ? `<div class="ch-lh">${CL.chSel ? `<button class="ch-mini soft" data-act="ch-all">${CL.chSel.size === rows.length ? 'إلغاء الكل' : 'اختر الكل'}</button><button class="ch-mini soft" data-act="ch-sel-x">إلغاء</button>` : `<button class="ch-mini" data-act="ch-sel">✉️ إرسال رسالة</button><span></span>`}</div>
    <div class="cp-list${CL.chSel ? ' picking' : ''}">${rows.map((x, i) => { const k = CST(x.id); return `<button class="cp-row${k.today ? '' : ' dim'}${k.pts ? '' : ' z'}${CL.chSel && CL.chSel.has(x.id) ? ' on' : ''}" data-act="${CL.chSel ? 'ch-pick' : 'ch-stu'}" data-id="${x.id}">${CL.chSel ? '<i class="ch-ck">✓</i>' : ''}<span class="cp-rk">${!k.pts ? `<i class="cp-in">${esc((fmtStu(x.name) || '').trim().charAt(0))}</i>` : i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span><span class="grow"><b>${x.avatar ? avI(x.avatar) + ' ' : ''}${esc(fmtStu(x.name))}${k.today ? ' <i class="cp-ok">✓</i>' : ''}</b>${chMb(x.id)}${multi ? `<small class="ch-cls">${esc(x._c || '')}</small>` : ''}</span><span class="cp-pts">${k.pts || '—'}</span></button>`; }).join('')}</div>`
      : `<div class="cl-empty sm"><b>ما فيه طلاب بعد</b><small>شارك رمز الصف من ⋯</small></div>`}</div>`;
  view(String(c.title || 'التحدي').split('·').pop().trim(), body + (CL.chSel ? `<div class="ch-sendbar"><button class="btn" data-act="ch-send" ${CL.chSel.size ? '' : 'disabled'}>✉️ أرسل إلى ${CL.chSel.size}</button></div>` : ''), 'home', '', '#/t/home');
  chWarn(c); chStar(ks); chMsgLoad(gid, rows.map(x => x.id));
}
/* v490 (Khalid): who got a message today and who is left; ✓ when read */
async function chMsgLoad(gid, ids){
  if (CL.chMsg && CL.chMsg.g === gid && Date.now() - CL.chMsg.t < 60000) return;
  const from = new Date(todayKW() + 'T00:00:00+03:00').toISOString();
  const r = await sb.from('messages').select('id,student_id,kind,body,created_at,read_at').in('student_id', ids).gte('created_at', from).order('created_at', { ascending: false });
  if (r.error) return; const m = {}; (r.data || []).forEach(x => { (m[x.student_id] = m[x.student_id] || []).push(x); });
  CL.chMsg = { g: gid, t: Date.now(), m }; if (CL.chg === gid && location.hash.indexOf('#/t/ch/') === 0 && Object.keys(m).length) chRe();
}
const chMsgs = id => (CL.chMsg && CL.chMsg.m[id]) || [];
const chMb = id => { const L = chMsgs(id); if (!L.length) return ''; const x = L[0], rd = L.every(y => y.read_at);
  return ` <span class="ch-mb${rd ? ' rd' : ''}" data-act="ch-msg" data-id="${id}" role="button" aria-label="رسائل اليوم">${(MSG_K[x.kind] || ['', '', '✉️'])[2]}${L.length > 1 ? '<em>' + L.length + '</em>' : ''}${rd ? '<u>✓</u>' : ''}</span>`; };
function chMsgLine(rows){ const sent = rows.filter(x => chMsgs(x.id).length).length; if (!sent) return '';
  const left = rows.length - sent, read = rows.filter(x => { const L = chMsgs(x.id); return L.length && L.every(y => y.read_at); }).length;
  return `<div class="ch-ml"><span class="grow"><b>✉️ أرسلت اليوم لـ ${sent} من ${rows.length}</b><small>قرأها ${read}${left ? ` · باقي ${left}` : ''}</small></span>${left ? '<button class="btn sm" data-act="ch-rest">أرسل للباقين</button>' : ''}</div>`; }
ACTS['ch-rest'] = () => { CL.chSel = new Set(chStudents().filter(x => x.approved !== false && !chMsgs(x.id).length).map(x => x.id)); chRe(); };
ACTS['ch-msg'] = t => { const id = t.dataset.id, s = chStudents().find(x => x.id === id), L = chMsgs(id); if (!s || !L.length) return;
  const tm = d => new Date(d).toLocaleTimeString('ar-KW-u-nu-latn', { hour: 'numeric', minute: '2-digit' });
  modal(`<div class="col ch-mv"><h3>رسائل اليوم · ${esc(fmtStu(s.name))}</h3>${L.map(x => `<div class="ch-mi"><div class="ch-mih"><b>${(MSG_K[x.kind] || ['رسالة', '', '✉️'])[2]} ${(MSG_K[x.kind] || ['رسالة'])[0]}</b><small>${tm(x.created_at)} · ${x.read_at ? '<span class="rd">✓ قرأها ' + tm(x.read_at) + '</span>' : 'ما قرأها للحين'}</small></div><p>${esc(x.body)}</p></div>`).join('')}<button class="btn ghost" data-act="close-modal">تم</button></div>`).classList.add('rt-mid'); };
/* v174 «نجم الأسبوع» (Thu–Sat): most improved student vs last week (sql/week_star.sql) */
async function chStar(ks){
  let r = []; try { r = await Promise.all(ks.map(k => rpc('teacher_week_star', { p_class: k.class_id }).catch(() => null))); } catch(e){ return; }
  const el = document.getElementById('ch-star'); if (!el) return;
  el.innerHTML = r.filter(Boolean).map(x => `<button class="ch-star" data-act="ch-stu" data-id="${esc(x.id)}"><span class="ch-star-i">${x.av ? avI(x.av) : '⭐'}</span><span class="grow"><small>⭐ نجم الأسبوع</small><b>${esc(fmtStu(x.name))}</b><small>تحسّن ${x.up} نقطة بالجولة عن الأسبوع اللي قبل · شجّعه 👏</small></span></button>`).join('');
}
/* v123: warn when the challenge has fewer than 4 questions in «أسئلتي», with a one-tap fix */
async function chWarn(c){
  let n = 0; try { n = await rpc('comp_pool', { p_comp: c.id }); } catch(e){ n = -1; } if (n < 0) try { n = await rpc('question_pool', { p_types: c.qtypes || ['curriculum', 'general', 'quick'], p_cu: c.curriculum_id || null, p_lessons: c.lessons && c.lessons.length ? c.lessons : null }); } catch(e){ return; }
  const el = document.getElementById('ch-warn'); if (!el) return; if (n >= 4) { el.innerHTML = ''; return; }
  const rm = document.querySelector('.ch-rem'); if (rm) rm.remove();
  el.innerHTML = `<div class="ch-warn"><b>⚠️ ما فيه أسئلة كافية</b><small>الطلاب ما يقدرون يلعبون حتى تضيف أسئلة</small><button class="btn" data-act="ch-fill">أضف الأسئلة الجاهزة</button></div>`;
}
ACTS['ch-fill'] = async t => { const c = chComps()[0]; if (!c) return;
  CC.qtypes = (c.qtypes || ['curriculum', 'general', 'quick']).slice(); CC.cu = c.curriculum_id || ''; CC.lessons = (c.lessons || []).slice(); CC.lastPd = 0;
  await ACTS['cf-addready'](t); await chWarn(c); };
/* v525 (Khalid «نفذ»): classes of the same grade with no running challenge can join this one in one tap */
function chBare(ks){ const gs = new Set(ks.map(k => stpGrade((CL.byId[k.class_id] || {}).name)).filter(Boolean)); if (!gs.size) return [];
  return (CL.classes || []).filter(c => !CL.comps[c.id] && gs.has(stpGrade(c.name))); }
function chJoinLine(ks){ const b = chBare(ks); if (!b.length || ks[0].status === 'finished') return '';
  return `<div class="ch-join"><span class="grow"><b>${esc(b.map(c => c.name).join('، '))}</b><small>${b.length === 1 ? 'صف من نفس المرحلة بدون تحدي' : 'صفوف من نفس المرحلة بدون تحدي'}</small></span><button class="stp-b" data-act="ch-join">${b.length === 1 ? 'ضمّه' : 'ضمّها'}</button></div>`; }
ACTS['ch-join'] = async t => { const ks = chComps(), b = chBare(ks); if (!ks.length || !b.length) return;
  if (!await ask(b.map(c => c.name).join(' و') + ': نفس الأسئلة والمدة، وكل صف برمزه.', { title: 'نضمها لهالتحدي؟', ok: 'ضم', danger: false })) return;
  t.disabled = true; const base = Object.assign({}, ks[0]); delete base.id; delete base.created_at;
  try { const x = await joinPrep(ks[0]); base.group_id = x.gid; base.title = ks.length > 1 ? ks[0].title : x.title; } catch(e){ t.disabled = false; return toast(errMsg(e)); }
  const r = await sb.from('competitions').insert(b.map(c => Object.assign({}, base, { class_id: c.id }))); if (r.error) { t.disabled = false; return toast(errMsg(r.error)); }
  for (const c of b) { if (!c.self_join || !c.join_code) try { await rpc('set_self_join', { p_class: c.id, p_on: true }); } catch(e){} }
  toast('انضمت ✓'); rerender(); };
const chComps = () => (CL.allComps || []).filter(k => (k.group_id || k.id) === CL.chg);
const chStudents = () => chComps().flatMap(k => CL.students[k.class_id] || []);
/* v580 (Khalid): one alert for students who have not played for 3+ days */
const dayDiff = (a, b) => Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 864e5);
function chIdleIds(ks, st){ const td = todayKW(), c = ks[0]; if (!c || c.paused_at || !c.start_date || dayDiff(c.start_date, td) < 3) return [];
  return st.filter(x => { const l = CST(x.id).last; return l ? dayDiff(l, td) >= 3 : true; }).map(x => x.id); }
function chIdleLine(ks, st, ph){ if (ph !== 'points') return ''; const ids = chIdleIds(ks, st); if (!ids.length) return '';
  return `<button class="ch-idle" data-act="ch-idle">⏰ ${ids.length} ${ids.length === 1 ? 'طالب' : 'طلاب'} ما لعبوا من 3 أيام<b>ذكّرهم</b></button>`; }
ACTS['ch-idle'] = () => { const ks = chComps(), c = ks[0]; if (!c) return;
  const ids = chIdleIds(ks, chStudents().filter(x => x.approved !== false)); if (!ids.length) return;
  CL.remIds = ids; CL.remTxt = `يا أبطال ⏱️ ما لعبتوا من فترة في «${c.title || 'تحدي الستين'}»، ارجعوا ولعبوا دقيقة وحدة اليوم!`;
  modal(`<div class="s-avs center"><h3>⏰ ذكّر ${ids.length} ${ids.length === 1 ? 'طالب' : 'طلاب'}</h3><p class="sub">ما لعبوا من 3 أيام أو أكثر. توصلهم رسالة داخل التطبيق.</p>
    <button class="btn" data-act="ch-rem-in">أرسل التذكير</button><button class="btn soft" data-act="ch-rem-wa">أو شارك بقروب الواتساب</button></div>`); };
ACTS['ch-remind'] = () => { const ks = chComps(), c = ks[0]; if (!c) return;
  const cls = ks.map(k => CL.byId[k.class_id]).filter(Boolean), url = location.origin + location.pathname;
  const txt = `يا أبطال ⏱️ لا تنسون جولة اليوم في «${c.title || 'تحدي الستين'}»، دقيقة وحدة بس!\n` + cls.map(x => x.join_code ? `${ks.length > 1 ? x.name + ': ' : ''}${joinLink(x.join_code)}` : url).join('\n');
  const left = chStudents().filter(x => x.approved !== false && !CST(x.id).today);
  CL.remTxt = txt; CL.remIds = left.map(x => x.id);
  modal(`<div class="s-avs center"><h3>🔔 ذكّر ${left.length} ${left.length === 1 ? 'طالب' : 'طلاب'}</h3><p class="sub">توصلهم رسالة داخل التطبيق، وإشعار للي مفعّل الإشعارات.</p>
    <button class="btn" data-act="ch-rem-in">أرسل التذكير</button><button class="btn soft" data-act="ch-rem-wa">أو شارك بقروب الواتساب</button></div>`); };
ACTS['ch-rem-wa'] = () => { closeModals(); window.open('https://wa.me/?text=' + encodeURIComponent(CL.remTxt || ''), '_blank'); };
ACTS['ch-rem-in'] = async t => { const ids = CL.remIds || []; if (!ids.length || t.disabled) return; t.disabled = true;
  const rows = ids.map(id => { const s = chStudents().find(x => x.id === id) || { name: '' }; return { student_id: id, kind: 'encourage', body: `هلا ${String(s.name).split(' ')[0]} 👋 باقي لك جولة اليوم، دقيقة وحدة بس! ⏱️` }; });
  const { error } = await sb.from('messages').insert(rows); t.disabled = false;
  if (error) return toast(errMsg(error)); closeModals(); CL.chMsg = null; chRe(); toast('انرسل التذكير لـ ' + ids.length + ' 🔔'); };
/* v181 pick some or all students on the challenge page, then the usual message composer (encourage / praise / advice) */
const chRe = () => { NS.keepY = scrollY; renderChallenge(CL.chg); };
ACTS['ch-sel'] = () => { CL.chSel = new Set(); chRe(); };
ACTS['ch-sel-x'] = () => { CL.chSel = null; chRe(); };
ACTS['ch-pick'] = t => { const id = t.dataset.id; CL.chSel.has(id) ? CL.chSel.delete(id) : CL.chSel.add(id); haptic(); chRe(); };
ACTS['ch-all'] = () => { const all = chStudents().filter(x => x.approved !== false).map(x => x.id); CL.chSel = CL.chSel.size === all.length ? new Set() : new Set(all); chRe(); };
ACTS['ch-send'] = () => { const ks = chComps(), list = [];
  ks.forEach(k => { const c = CL.byId[k.class_id]; if (!c) return; (CL.students[k.class_id] || []).forEach(s => { if (CL.chSel.has(s.id)) list.push(clStu(c, s)); }); });
  if (!list.length) return; CL.chSel = null; chRe(); msgSend(list); };
ACTS['ch-in'] = async t => { if (t.disabled) return; t.disabled = true;
  const { error } = await sb.from('messages').insert([{ student_id: t.dataset.id, kind: t.dataset.k, body: t.dataset.v }]); t.disabled = false;
  if (error) return toast(errMsg(error)); closeModals(); toast(t.dataset.n ? (t.dataset.k === 'praise' ? 'وصل التشجيع لـ ' : 'وصل التذكير لـ ') + t.dataset.n + ' ✓' : 'انرسلت ✓'); };
ACTS['ch-stu'] = t => { const s = chStudents().find(x => x.id === t.dataset.id); if (!s) return; const k = CST(s.id), url = location.origin + location.pathname;
  const inMsg = k.today ? `أحسنت يا ${s.name.split(' ')[0]} 🌟 لعبت جولة اليوم، استمر!` : `هلا ${s.name.split(' ')[0]} 👋 باقي لك جولة اليوم، دقيقة وحدة بس! ⏱️`;
  const msg = k.today ? `أحسنت يا ${s.name.split(' ')[0]} 🌟 لعبت جولة اليوم، استمر!` : `هلا ${s.name.split(' ')[0]} 👋 باقي لك جولة اليوم في «تحدي الستين»، دقيقة وحدة بس!\nادخل من هنا:\n${url}#/c/${s.code}`;
  modal(`<div class="st1"><div class="st1-h"><b>${esc(s.name)}</b><button class="icon-btn st1-x" data-act="close-modal" aria-label="إغلاق">${ic('x')}</button></div>
    <div class="st1-stats"><div><b>${k.pts}</b><small>نقطة</small></div><div><b>${k.rounds}</b><small>جولات</small></div></div>
    <div class="st1-today ${k.today ? 'on' : ''}">${k.today ? 'لعب اليوم ✓' : 'ما لعب اليوم'}</div>
    <div class="st1-msg"><small>${k.today ? 'رسالة تشجيع' : 'رسالة تذكير'} توصله داخل التطبيق:</small><p>${esc(inMsg)}</p></div>
    <button class="btn cp-share" data-act="ch-in" data-id="${esc(s.id)}" data-n="${esc(s.name.split(' ')[0])}" data-k="${k.today ? 'praise' : 'encourage'}" data-v="${esc(inMsg)}">${k.today ? 'أرسل التشجيع 🌟' : 'أرسل التذكير 🔔'}</button>
    <button class="btn soft" data-act="ch-wa" data-ph="${esc(s.phone || '')}" data-v="${esc(msg)}">أو أرسلها واتساب</button>
    <button class="btn soft" data-act="s-rep" data-id="${esc(s.id)}">📊 تقريره</button></div>`); };
ACTS['ch-wa'] = t => { let ph = (t.dataset.ph || '').replace(/[^0-9]/g, ''); if (ph.length === 8) ph = '965' + ph; else if (ph.startsWith('00')) ph = ph.slice(2); closeModals(); window.open('https://wa.me/' + ph + '?text=' + encodeURIComponent(t.dataset.v), '_blank'); };
ACTS['ch-more'] = () => { const ks = chComps(), c = ks[0]; if (!c) return; const g = c.group_id || c.id;
  const O = [c.paused_at ? ['cp-resume', '▶️', 'استئناف', `data-g="${g}"`] : ['cp-pause', '⏸', 'إيقاف مؤقت', `data-g="${g}"`], ['cp-end', '🏁', 'إنهاء', `data-g="${g}"`]];
  modal(`<div class="st1"><div class="st1-h"><b>${esc(c.title || 'التحدي')}</b><button class="icon-btn st1-x" data-act="close-modal" aria-label="إغلاق">${ic('x')}</button></div><div class="st1-opts">${O.map(o => `<button class="st1-o" data-act="ch-run" data-a="${o[0]}" ${o[3]}><span class="e">${o[1]}</span><b>${o[2]}</b></button>`).join('')}</div></div>`); };
ACTS['ch-run'] = t => { closeModals(); const a = t.dataset.a; setTimeout(() => ACTS[a](t), 30); };
ACTS['ch-code'] = async () => { const cls = [...new Set(chComps().map(k => k.class_id))].map(i => CL.byId[i]).filter(Boolean); if (!cls.length) return;
  const one = cls.length === 1; if (one && !cls[0].self_join) return go('#/t/class/' + cls[0].id);
  // merged challenge: every class enters with its own code, so the student only sees the names of his class
  for (const c of cls) if (!c.self_join || !c.join_code) try { const code = await rpc('set_self_join', { p_class: c.id, p_on: true }); c.self_join = true; if (typeof code === 'string') c.join_code = code; } catch(e){}
  // v504 (Khalid): the code sheet always offers WhatsApp, copy and show-on-screen
  modal(`<div class="chc"><h3>${one ? 'رمز الدخول' : 'كل صف له رمزه'}</h3>${one ? '' : '<p class="sub">الطالب يدخل برمز صفه ويشوف أسماء صفه بس</p>'}${cls.map(c => { const m = esc(stpMsg(c)); return `<div class="chc-b${one ? ' one' : ''}" data-cid="${c.id}"><div class="chc-h"><b>${esc(c.name)}</b><span dir="ltr">${esc(fmtCode(c.join_code || ''))}</span></div><div class="chc-a"><button class="chc-wa" data-act="c-share-wa" data-v="${m}">💬 واتساب</button><button data-act="copy" data-v="${m}">📋 نسخ</button><button data-act="c-joinshow">📺 عرض</button></div></div>`; }).join('')}</div>`); };
ACTS['ch-det'] = () => { const k = chComps()[0]; if (k) go('#/t/results/' + k.class_id); };
ACTS['ch-edit'] = t => { closeModals(); ACTS['cp-edit']({ dataset: { g: t.dataset.g } }); };
ACTS['c-tab'] = t => { T.compEdit = null; go('#/t/' + t.dataset.t); };
/* v498 classes grouped by grade (Khalid): «السادس» together, «السابع» together; headers only when there is more than one grade */
const clsGrade = n => { const t = String(n || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  for (const i of [11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]) { const w = GRADES[i].replace(/^ال/, ''); if (new RegExp('(^|[\\s/\\-])(ال)?' + w.replace('أ', '[أا]') + '(?![\\u0621-\\u064A])').test(t) && !(i < 2 && /عشر/.test(t))) return i + 1; }
  const m = t.match(/\d+/); return m && +m[0] >= 1 && +m[0] <= 12 ? +m[0] : 0; };
function clsGroups(list){ const by = {}; list.forEach(c => { const g = clsGrade(c.name); (by[g] = by[g] || []).push(c); });
  const ks = Object.keys(by).map(Number).sort((a, b) => (a || 99) - (b || 99));
  ks.forEach(k => by[k].sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar', { numeric: true })));
  return ks.map(k => ({ g: k, label: k ? GRADES[k - 1] : 'صفوف أخرى', items: by[k] })); }
const clsTiles = (list, tile, cls) => { const gs = clsGroups(list); return gs.length < 2 ? `<div class="cp-tiles${cls || ''}">${(gs[0] ? gs[0].items : []).map(tile).join('')}</div>` : gs.map(g => `<div class="cp-gh"><b>${g.label}</b><span>${g.items.length === 1 ? 'صف واحد' : g.items.length === 2 ? 'صفين' : g.items.length + ' صفوف'}</span></div><div class="cp-tiles${cls || ''}">${g.items.map(tile).join('')}</div>`).join(''); };
/* compact rows inside folding grade lists (Khalid: smaller, rows, collapsible); closed grades remembered in LS mc_cg_closed */
const cgClosed = () => { try { return JSON.parse(LS.get('mc_cg_closed') || '[]'); } catch(e){ return []; } };
function clsRows(list){ const gs = clsGroups(list), cl = cgClosed();
  const row = c => { const st0 = CL.students[c.id] || [], comp = CL.comps[c.id], p = st0.filter(x => CST(x.id).today).length;
    const bn = (String(c.name).match(/[0-9٠-٩]+(?!.*[0-9٠-٩])/) || [String(c.name).trim().charAt(0)])[0];
    return `<div class="sw-row cg-sw"><div class="sw-act"><div class="sw-r"><button class="del" data-act="c-del" data-cid="${c.id}"><i>${ic('trash')}</i><span>حذف</span></button></div><div class="sw-l"></div></div><div class="sw-main cg-r" role="button" tabindex="0" data-act="c-open" data-id="${c.id}" data-cid="${c.id}"><span class="cg-bd">${esc(bn)}</span><span class="cg-t"><b>${esc(c.name)}</b><small>${st0.length} طالب${comp ? ' · لعب اليوم ' + p : ''}</small></span><span class="set-chev">${ic('back')}</span></div></div>`; };
  if (gs.length < 2) return `<div class="cg-l">${(gs[0] ? gs[0].items : []).map(row).join('')}</div>`;
  return gs.map(g => g.items.length === 1 ? `<div class="cg-l cg-solo">${row(g.items[0])}</div>` : `<details class="cg-g" data-g="${g.g}"${cl.indexOf(g.g) < 0 ? ' open' : ''}><summary data-act="cg-tog"><b>${g.label}</b><span class="cg-m"><i class="cg-ch">${ic('back')}</i><em>${g.items.reduce((n, c) => n + (CL.students[c.id] || []).length, 0)}</em>${ic('user')}</span></summary><div class="cg-l">${g.items.map(row).join('')}</div></details>`).join(''); }
ACTS['cg-tog'] = t => { const d = t.parentElement; d.open = !d.open; LS.set('mc_cg_closed', JSON.stringify([...document.querySelectorAll('details.cg-g:not([open])')].map(x => +x.dataset.g))); };
function classesList(){
  const top = CL.sel ? '' : `<button class="btn cl-add" data-act="aw-start">${ic('plus')} إضافة طلبة</button><div class="cl-newc"><button class="link" data-act="t-add-class">＋ صف جديد</button></div><input type="file" id="awimg" accept="image/*" class="hide" data-change="aw-img"><input type="file" id="awxl" accept=".xlsx,.xls,.csv" class="hide" data-change="aw-xl"><input type="file" id="mxl" accept=".xlsx,.xls,.csv" class="hide" data-change="t-multi-chosen"><input type="file" id="xl" accept=".xlsx,.xls,.csv" class="hide" data-change="t-xl-chosen">`;
  const arch = CL.archived && CL.archived.length && !CL.sel ? `<a class="cl-arch cl-arch-l" href="#/t/archive">${ic('layers')} الصفوف المؤرشفة (${CL.archived.length})<span class="grow"></span>${ic('back')}</a>` : '';
  if (!CL.sel) return (CL.classes.length ? `<div class="cl-toprow"><button class="btn cp-newc" data-act="c-addsheet">＋ صف جديد</button>${CL.classes.length > 1 ? '<button class="btn ghost cl-selb" data-act="c-select">تحديد</button>' : ''}</div>` + clsRows(CL.classes) : empNoCls('cls', 'ما عندك صفوف بعد', 'أضف صفك الأول، وبعدها تضيف الطلاب.', 'c-addsheet')) + arch + `<input type="file" id="awimg" accept="image/*" class="hide" data-change="aw-img"><input type="file" id="awxl" accept=".xlsx,.xls,.csv" class="hide" data-change="aw-xl"><input type="file" id="mxl" accept=".xlsx,.xls,.csv" class="hide" data-change="t-multi-chosen"><input type="file" id="xl" accept=".xlsx,.xls,.csv" class="hide" data-change="t-xl-chosen">`;
  if (CL.sel.type === 'classes') return '<div class="cg-l cg-pickl">' + CL.classes.map(c => { const on = CL.sel.ids.has(c.id), st0 = CL.students[c.id] || [];
    return `<button class="cg-r cg-pick${on ? ' picked' : ''}" data-act="c-pick" data-id="${c.id}" aria-pressed="${on}"><span class="cg-ck">${on ? '✓' : ''}</span><span class="cg-t"><b>${esc(c.name)}</b><small>${st0.length} طالب</small></span></button>`; }).join('') + `</div><div style="height:120px"></div>`;
  if (!CL.classes.length) return top + `<div class="cl-empty">${ic('users')}<b>لا يوجد طلبة بعد</b><small>اضغط «إضافة طلبة» فوق، وصوّر كشف الأسماء أو الصقه، وخلال دقيقة يصير الصف جاهز.</small></div>` + arch;
  return top + CL.classes.map(classSection).join('') + arch;
}
const CST = id => CL.stat[id] || { pts: 0, rounds: 0, today: false };
/* simple class page (v98): big code + one share button, new students, ranked list, add row; rest under ⋯ */
function classPage(c){
  const st0 = CL.students[c.id] || [], comp = CL.comps[c.id];
  const nw = st0.filter(x => x.approved === false), ok = st0.filter(x => x.approved !== false);
  const st = ok.slice().sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  const box = c.self_join ? `<div class="cp-code"><small>الطلاب يدخلون بهذا الرمز</small><b dir="ltr">${esc(fmtCode(c.join_code || ''))}</b><button class="btn cp-share" data-act="c-share">شارك الرمز</button></div>`
    : st0.length ? `<div class="cp-code"><small>كل طالب له رمز دخول خاص</small><button class="btn cp-share" data-act="c-send">شارك رموز الطلاب</button></div>` : '';
  const cl = st0.filter(x => x.claim_at), clb = cl.map(x => `<div class="cp-claim"><span class="grow"><b>🚨 «${esc(fmtStu(x.name))}»: أحد دخل باسمي</b><small>شكله طالب ثاني اختار اسمه بالغلط</small></span><button class="btn sm" data-act="nm-fix" data-id="${x.id}" data-cid="${c.id}">صلّحها</button></div>`).join('');
  if (!st0.length) return `<div class="cp1" data-cid="${c.id}"><div class="emp"><div class="emp-r"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.4"/><path d="M5 20c.7-3.6 3.4-5.6 7-5.6s6.3 2 7 5.6"/></svg></div><b>ما فيه طلاب في ${esc(c.name)}</b><small>اختر الطريقة الأسهل لك، وتقدر تجمع أكثر من طريقة.</small><button class="emp-add" data-act="aw-start" data-cid="${c.id}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>إضافة طلاب</button></div></div>`;
  return `<div class="cp1" data-cid="${c.id}">${clb}${box}${st.length > 10 ? '<div class="cp-q"><input class="cp-qi" type="search" placeholder="بحث بالاسم" autocomplete="off"></div>' : ''}<div class="cp-list">` +
    nw.map(x => `<div class="cp-row"><span class="grow"><b>${esc(x.name)}</b> <span class="cn-tag">جديد</span></span><button class="cn-ok" data-act="s-approve" data-id="${x.id}" aria-label="موافقة">✓</button><button class="cn-no" data-act="s-reject" data-id="${x.id}" aria-label="حذف">✕</button></div>`).join('') +
    st.map((x, i) => `<div class="sw-row cp-swr"><div class="sw-act"><div class="sw-r"><button class="del" data-act="t-del-student" data-id="${x.id}"><i>${ic('trash')}</i><span>حذف</span></button></div><div class="sw-l"><button class="wa" data-act="s-wa" data-id="${x.id}"><i>${ic('send')}</i><span>واتساب</span></button></div></div><div class="sw-main cp-row" data-act="s-card" data-id="${x.id}" role="button" tabindex="0"><span class="cp-rk">${i + 1}</span><span class="grow"><b>${esc(fmtStu(x.name))}</b>${x.del_req ? ' <span class="cn-tag cn-del">طلب حذف</span>' : ''}</span><span class="chev">${ic('back')}</span></div></div>`).join('') +
    `<form class="cl-add1 cp-add" data-form="c-add1"><span class="pl">＋</span><input name="n" placeholder="اكتب اسم طالب" autocomplete="off" enterkeyhint="send"><button class="btn sm" type="submit">إضافة</button></form>` +
    `<button class="cp-many" data-act="aw-start" data-cid="${c.id}">📷 أضف أسماء كثيرة: صورة، Excel، أو لصق</button></div></div>`;
}
ACTS['c-open'] = t => go('#/t/class/' + t.dataset.id);
/* v593: the Classes tab remembers the class you were in (like iOS tabs): leaving to another tab and coming back reopens it; back / tapping the tab inside the class goes to the list */
let TABTAP = 0;
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.t-nav a')) TABTAP = Date.now(); }, true);
document.addEventListener('touchend', e => { if (e.target.closest && e.target.closest('.t-nav')) TABTAP = Date.now(); }, true);
window.addEventListener('hashchange', e => {
  const o = e.oldURL || '', n = e.newURL || '', isCls = u => /#\/t\/class\/[^/?]+/.test(u);
  if (/#\/t\/classes$/.test(n)) {
    if (isCls(o)) CL.last = null;
    else if (CL.last && Date.now() - TABTAP < 700 && CL.byId && CL.byId[CL.last]) location.replace('#/t/class/' + CL.last);
  }
});
/* v581 (Khalid): long-press a student on the class page to select, drag a finger over more names to add them */
const CPS = { on: false, ids: new Set(), lp: 0, drag: false, hold: 0 };
function cpSelBar(){ let b = document.getElementById('cp-selbar'); if (!CPS.on) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'cp-selbar'; document.body.appendChild(b); }
  const n = CPS.ids.size; b.innerHTML = `<button class="x" data-cps="x" aria-label="إلغاء">✕</button><b>${n ? n + ' محدد' : 'حدد الطلاب'}</b><button class="soft" data-cps="all">الكل</button><button data-cps="wa"${n ? '' : ' disabled'}>واتساب</button><button class="dng" data-cps="del"${n ? '' : ' disabled'}>🗑 حذف</button>`; }
function cpMark(row, on){ if (!row) return; const id = row.querySelector('[data-id]').dataset.id; on ? CPS.ids.add(id) : CPS.ids.delete(id); row.classList.toggle('cps-on', on); }
function cpExit(){ CPS.on = false; CPS.ids.clear(); document.querySelectorAll('.cps-on').forEach(r => r.classList.remove('cps-on')); document.querySelectorAll('.cp1.picking').forEach(e => e.classList.remove('picking')); cpSelBar(); }
document.addEventListener('touchstart', e => { const row = e.target.closest && e.target.closest('.cp-swr'); if (!row || e.target.closest('.sw-act')) return; clearTimeout(CPS.lp); CPS.drag = false;
  const t0 = e.touches[0], x0 = t0.clientX, y0 = t0.clientY;
  CPS.lp = setTimeout(() => { CPS.lp = 0; if (!CPS.on) { CPS.on = true; row.closest('.cp1').classList.add('picking'); } G = null; CPS.drag = true; CPS.mode = true; CPS.path = [row]; CPS.hold = Date.now(); haptic(); cpMark(row, true); cpSelBar(); }, 450);
  if (CPS.on) { const rc = row.getBoundingClientRect(); if (x0 - rc.left < 72) { clearTimeout(CPS.lp); CPS.lp = 0; CPS.drag = true; CPS.hold = Date.now(); G = null; CPS.mode = !row.classList.contains('cps-on'); CPS.path = [row]; cpMark(row, CPS.mode); haptic(); if (CPS.ids.size) cpSelBar(); else cpExit(); } }
  row._xy = [x0, y0]; }, { passive: true });
document.addEventListener('touchmove', e => { const t = e.touches[0];
  if (CPS.lp) { const row = e.target.closest && e.target.closest('.cp-swr'); const xy = row && row._xy; if (!xy || Math.abs(t.clientX - xy[0]) > 10 || Math.abs(t.clientY - xy[1]) > 10) { clearTimeout(CPS.lp); CPS.lp = 0; } return; }
  if (CPS.drag) { e.preventDefault(); const el = document.elementFromPoint(t.clientX, t.clientY), row = el && el.closest && el.closest('.cp-swr'); if (row) { const P = CPS.path = CPS.path || [], k = P.indexOf(row);
      if (k < 0) { P.push(row); if (row.classList.contains('cps-on') !== CPS.mode) { cpMark(row, CPS.mode); haptic(); } }
      else if (k === P.length - 2) { const g = P.pop(); cpMark(g, !CPS.mode); haptic(); }
      if (CPS.ids.size) cpSelBar(); } } }, { passive: false });
document.addEventListener('touchend', () => { clearTimeout(CPS.lp); CPS.lp = 0; CPS.drag = false; }, { passive: true });
document.addEventListener('touchcancel', () => { clearTimeout(CPS.lp); CPS.lp = 0; CPS.drag = false; }, { passive: true });
document.addEventListener('click', e => { const row = e.target.closest && e.target.closest('.cp-swr');
  if (CPS.on && row) { e.stopPropagation(); e.preventDefault(); if (Date.now() - CPS.hold < 600) return; cpMark(row, !row.classList.contains('cps-on')); haptic(); if (!CPS.ids.size) { cpExit(); } else cpSelBar(); return; }
  const b = e.target.closest && e.target.closest('[data-cps]'); if (!b) return; e.stopPropagation(); e.preventDefault(); const a = b.dataset.cps;
  if (a === 'x') return cpExit();
  if (a === 'all') { const rows = [...document.querySelectorAll('.cp-swr')], all = rows.every(r => r.classList.contains('cps-on')); rows.forEach(r => cpMark(r, !all)); if (all) cpExit(); else cpSelBar(); return; }
  const ids = [...CPS.ids], all = Object.values(CL.students).flat(); if (!ids.length) return;
  if (a === 'wa') { const url = location.origin + location.pathname, txt = ids.map(id => all.find(x => x.id === id)).filter(Boolean).map(x => `${x.name}: ${x.code}\n${url}#/c/${x.code}`).join('\n\n'); window.open('https://wa.me/?text=' + encodeURIComponent('رموز الدخول إلى «تحدي الستين»:\n\n' + txt), '_blank'); return; }
  if (a === 'del') { cpDelSel(ids); } }, true);
window.addEventListener('hashchange', () => { if (CPS.on) cpExit(); });
async function cpDelSel(ids){ const cid = (document.querySelector('.cp1') || {}).dataset && document.querySelector('.cp1').dataset.cid, arr = CL.students[cid] || [];
  const gone = ids.map(id => ({ s: arr.find(x => x.id === id), i: arr.findIndex(x => x.id === id) })).filter(x => x.s); if (!gone.length) return;
  if (!await hideStu(gone.map(x => x.s.id))) return; gone.forEach(x => { const i = arr.findIndex(y => y.id === x.s.id); if (i >= 0) arr.splice(i, 1); }); cpExit(); renderClasses();
  undoToast('تم حذف ' + gone.length + (gone.length === 1 ? ' طالب' : ' طلاب'), async () => { try { for (const x of gone) await rpc('teacher_restore_student', { p_student: x.s.id }); gone.sort((a, b) => a.i - b.i).forEach(x => arr.splice(Math.min(x.i, arr.length), 0, x.s)); renderClasses(); toast('رجعوا ✓'); } catch(e){ toast(errMsg(e)); } }); }

/* v577: search box on the class page (more than 10 students) */
document.addEventListener('input', e => { const q = e.target.closest && e.target.closest('.cp-qi'); if (!q) return; const v = q.value.trim(); q.closest('.cp1').querySelectorAll('.cp-swr').forEach(r => { const n = (r.querySelector('.grow b') || {}).textContent || ''; r.style.display = !v || n.includes(v) ? '' : 'none'; }); });

/* v430 (Khalid): long press on a class square opens its ⋯ sheet */
(() => { let tm = null, x0 = 0, y0 = 0, fired = false;
  const end = () => { clearTimeout(tm); tm = null; };
  document.addEventListener('touchstart', e => { const t = e.target.closest && e.target.closest('.cp-tile[data-cid]'); fired = false; if (!t) return;
    const p = e.touches[0]; x0 = p.clientX; y0 = p.clientY; end();
    tm = setTimeout(() => { tm = null; fired = true; try { navigator.vibrate && navigator.vibrate(15); } catch(_){} ACTS['c-cmore'](t); }, 480); }, { passive: true });
  document.addEventListener('touchmove', e => { if (!tm) return; const p = e.touches[0]; if (Math.abs(p.clientX - x0) > 10 || Math.abs(p.clientY - y0) > 10) end(); }, { passive: true });
  document.addEventListener('touchend', e => { end(); if (fired && e.target.closest && e.target.closest('.cp-tile')) e.preventDefault(); }, { passive: false });
  document.addEventListener('touchcancel', end, { passive: true });
  document.addEventListener('click', e => { if (fired && e.target.closest && e.target.closest('.cp-tile')) { fired = false; e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.cp-tile')) e.preventDefault(); });
})();
ACTS['c-pmore'] = t => { const el = document.querySelector('.cp1[data-cid]'); if (el) ACTS['c-cmore'](el, t && t.closest ? t.closest('button') : null); };
ACTS['c-share'] = t => { const c = ctx(t); if (!c) return; const link = joinLink(c.join_code);
  const msg = `انضم لتحدي «${c.name}» في «تحدي الستين» 🎯\nرمز الصف: ${fmtCode(c.join_code || '')}\nأو اضغط الرابط:\n${link}\n\n📲 حمّل التطبيق على الآيفون:\n${APP_STORE}`;
  sheet('شارك الرمز', [
    { act: 'c-share-wa', attrs: `data-v="${esc(msg)}"`, icon: 'send', label: 'واتساب' },
    { act: 'm-run', attrs: `data-a="c-poster" data-cid="${c.id}"`, icon: 'image', label: 'بوستر الصف' },
    { act: 'm-run', attrs: `data-a="c-joinshow" data-cid="${c.id}"`, icon: 'eye', label: 'اعرض على الشاشة' },
    { act: 'copy', attrs: `data-v="${esc(link)}"`, icon: 'layers', label: 'نسخ الرابط' }]); };
/* v522 (Khalid 2026-11-27): «بوستر الصف» = shareable image (code + QR to beat60s.com/ios) + ready message, from the class share sheet */
const IOS_LINK = 'https://beat60s.com/ios';
function pstTxt(c){
  const f = c.gender === 'f', subj = (SG('prof_subject') || '').split('|').filter(Boolean), sj = subj.length === 1 ? subj[0] : '';
  const who = tName().trim();
  return { f, sj, who, h: f ? 'استعدّي للتحدي!' : 'استعدّ للتحدي!',
    s1: f ? 'حمّلي التطبيق' : 'حمّل التطبيق', s1b: (f ? 'صوّري الرمز أو ادخلي ' : 'صوّر الرمز أو ادخل ') + 'beat60s.com/ios',
    s2: f ? 'ادخلي برمز الصف' : 'ادخل برمز الصف', s2b: f ? 'واختاري اسمك من القائمة' : 'واختر اسمك من القائمة',
    s3: f ? 'تدرّبي من الحين' : 'تدرّب من الحين', s3b: f ? 'جرّبي جولة تدريب وكوني جاهزة أول يوم 💪' : 'جرّب جولة تدريب وكن جاهز أول يوم 💪',
    foot: (f ? 'أندرويد أو كمبيوتر؟ ادخلي من ' : 'أندرويد أو كمبيوتر؟ ادخل من ') + 'beat60s.com',
    sub: 'جولة كل يوم في دقيقة وحدة' + (sj ? ' من دروس ' + sj : '') };
}
function pstMsg(c){ const x = pstTxt(c), code = c.join_code || '';
  return (x.f ? 'السلام عليكم بناتي الحلوات 🌸' : 'السلام عليكم يا أبطال 👋') + '\n\n' +
    (x.f ? 'استعدوا! ' : 'استعدوا! ') + 'بنبدأ تحدّي «تحدي الستين»' + (x.sj ? ' في ' + x.sj : '') + ' 🏆\nكل يوم جولة سريعة مدتها دقيقة وحدة، واللي ' + (x.f ? 'تجمع' : 'يجمع') + ' أكثر نقاط ' + (x.f ? 'تفوز' : 'يفوز') + ' ✨\n\n' +
    '📲 ' + (x.f ? 'حمّلي' : 'حمّل') + ' التطبيق (آيفون وآيباد):\n' + IOS_LINK + '\n\n💻 أندرويد أو كمبيوتر: ' + (x.f ? 'ادخلي' : 'ادخل') + ' من هالرابط (الرمز ينكتب لحاله):\nhttps://beat60s.com/#/j/' + code + '\n\n' +
    '🔑 رمز الصف: ' + fmtCode(code) + '\n' + (x.f ? 'بعدها اختاري اسمك من القائمة.' : 'بعدها اختر اسمك من القائمة.') + '\n\n' +
    '💪 ' + (x.f ? 'تقدرين تتدربين' : 'تقدر تتدرب') + ' من الحين بجولات تدريب، عشان ' + (x.f ? 'تكونين جاهزة' : 'تكون جاهز') + ' من أول يوم.\n\nبالتوفيق للجميع 🤍' + (x.who ? '\n' + x.who : ''); }
const pstImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
async function pstDraw(c){
  const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), x = pstTxt(c);
  try { await Promise.all([900, 800, 700].map(w => document.fonts.load(w + ' 40px Cairo'))); } catch(e){}
  let logo = null; try { logo = await pstImg('about-logo.webp'); } catch(e){}
  try { await loadJs(QRJS, 'qrcode'); } catch(e){}
  cvSea(g, W, H);
  /* sun rays = same as the welcome page hero (24 rays: #D7102A 7deg / #140205 8deg, fading out from the logo) */
  const cx = W / 2, cy = 215, R = 1150, rc = document.createElement('canvas'); rc.width = W; rc.height = H; const rx = rc.getContext('2d');
  rx.fillStyle = 'rgba(0,0,0,0)'; rx.fillRect(0, 0, W, H); rx.fillStyle = 'rgba(57,199,207,.2)'; const d = Math.PI / 180;
  for (let a = 0; a < 360; a += 15) { rx.beginPath(); rx.moveTo(cx, cy); rx.arc(cx, cy, R, (a - 90) * d, (a - 83) * d); rx.closePath(); rx.fill(); }
  const mk = rx.createRadialGradient(cx, cy, 0, cx, cy, 760); mk.addColorStop(0, 'rgba(0,0,0,1)'); mk.addColorStop(.45, 'rgba(0,0,0,.55)'); mk.addColorStop(1, 'rgba(0,0,0,0)');
  rx.globalCompositeOperation = 'destination-in'; rx.fillStyle = mk; rx.fillRect(0, 0, W, H);
  g.drawImage(rc, 0, 0);
  if (logo) cvLogo(g, logo, cx, 20, 520);
  g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const T = (s, y, sz, w, col, xx) => { g.font = w + ' ' + sz + 'px Cairo, sans-serif'; g.fillStyle = col; g.fillText(s, xx == null ? cx : xx, y); };
  T('تحدي الستين · ' + c.name, 388, 34, 800, '#F5C542');
  g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 24; T(x.h + ' 🏆', 492, 88, 900, '#fff'); g.restore();
  T(x.sub, 556, 33, 700, '#E5E5EA');
  const rr = (X, Y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(X, Y, w, h, r) : g.rect(X, Y, w, h); };
  const card = (y, h, n, t, s) => { rr(70, y, W - 140, h, 34); g.fillStyle = 'rgba(16,40,62,.9)'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#3F6580'; g.stroke();
    const ny = y + h / 2; g.beginPath(); g.arc(W - 70 - 30 - 33, ny, 33, 0, 7); g.fillStyle = '#F5C542'; g.fill();
    g.textAlign = 'center'; T(String(n), ny + 14, 38, 900, '#000', W - 70 - 30 - 33);
    g.textAlign = 'right'; T(t, ny - 4, 40, 900, '#fff', W - 70 - 30 - 66 - 26); T(s, ny + 40, 27, 700, '#C7C7CC', W - 70 - 30 - 66 - 26); g.textAlign = 'center'; };
  card(600, 218, 1, x.s1, x.s1b);
  if (window.qrcode) { const q = qrcode(0, 'M'); q.addData(IOS_LINK); q.make(); const m = q.getModuleCount(), S = 170, X = 100, Y = 624;
    rr(X, Y, S, S, 22); g.fillStyle = '#fff'; g.fill(); const cs = (S - 28) / m; g.fillStyle = '#000';
    for (let r = 0; r < m; r++) for (let k = 0; k < m; k++) if (q.isDark(r, k)) g.fillRect(X + 14 + k * cs, Y + 14 + r * cs, cs + .4, cs + .4); }
  card(836, 170, 2, x.s2, x.s2b);
  g.font = '900 58px Cairo, sans-serif'; g.direction = 'ltr'; const code = fmtCode(c.join_code || ''), cw = Math.max(240, g.measureText(code).width + 30 * 2 + (code.length - 1) * 6);
  rr(100, 921 - 50 + 8, cw, 100, 22); g.fillStyle = '#0A1E30'; g.fill(); rr(100, 921 - 50, cw, 100, 22); g.fillStyle = '#16354D'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#E3B23C'; g.stroke();
  g.letterSpacing = '6px'; T(code, 921 + 20, 58, 900, '#fff', 100 + cw / 2); g.letterSpacing = '0px'; g.direction = 'rtl';
  card(1024, 170, 3, x.s3, x.s3b);
  T(x.foot, 1262, 27, 700, '#AEAEB2');
  if (x.who) T(x.who + (x.sj ? ' · ' + x.sj : ''), 1306, 27, 800, '#fff');
  return cv;
}
ACTS['c-poster'] = async t => { const c = ctx(t); if (!c || !c.join_code) return; closeModals();
  const el = modal('<div class="pst-m"><h3>بوستر ' + esc(c.name) + '</h3><div class="pst-img"><div class="spinner"></div></div><button class="btn" data-act="pst-share" disabled>شارك البوستر</button><button class="btn ghost" data-act="pst-copy">نسخ الرسالة</button></div>');
  el.classList.add('rt-mid');
  const cv = await pstDraw(c), url = cv.toDataURL('image/png'); const box = el.querySelector('.pst-img'); if (!box) return;
  box.innerHTML = '<img alt="بوستر الصف" src="' + url + '">';
  const b = el.querySelector('[data-act="pst-share"]'); b.disabled = false; b.dataset.cid = c.id; el.querySelector('[data-act="pst-copy"]').dataset.cid = c.id;
  cv.toBlob(bl => { el._file = new File([bl], 'بوستر-' + c.name.replace(/[\\/]/g, '-') + '.png', { type: 'image/png' }); el._url = url; }, 'image/png'); };
ACTS['pst-copy'] = async t => { const c = CL.byId[t.dataset.cid]; if (!c) return; try { await navigator.clipboard.writeText(pstMsg(c)); toast('انسخت الرسالة ✓'); } catch(e){ toast('ما قدرت أنسخ'); } };
ACTS['pst-share'] = async t => { const c = CL.byId[t.dataset.cid], m = t.closest('.modal-back'); if (!c || !m || !m._file) return; const f = m._file, msg = pstMsg(c);
  if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], text: msg }); return; } catch(e){ if (e && e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = m._url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
  try { await navigator.clipboard.writeText(msg); toast('نزل البوستر وانسخت الرسالة ✓'); } catch(e){ toast('نزل البوستر ✓'); } };
ACTS['c-share-wa'] = t => { closeModals(); window.open('https://wa.me/?text=' + encodeURIComponent(t.dataset.v), '_blank'); };
function classSection(c){
  const st0 = CL.students[c.id] || [], open = CL.open.has(c.id), comp = CL.comps[c.id];
  const ph = comp ? phaseOf(comp) : null;
  const played = st0.filter(x => CST(x.id).today).length;
  const never = comp && ph !== 'upcoming' ? st0.filter(x => !CST(x.id).rounds) : [];
  let body = '';
  if (open) {
    const link = joinLink(c.join_code), q = CL.q[c.id] || ''; let sort = CL.sort[c.id] || SG('stu_sort') || 'no'; if (sort === 'pts' && !comp) sort = 'no';
    let st = st0.map((x, i) => Object.assign({ _i: i + 1 }, x));
    if (sort === 'name') st.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    if (sort === 'pts') st.sort((a, b) => CST(b.id).pts - CST(a.id).pts);
    if (sort === 'idle') st.sort((a, b) => CST(a.id).today - CST(b.id).today || CST(a.id).rounds - CST(b.id).rounds);
    const selS = CL.sel && CL.sel.type === 'students' && CL.sel.cid === c.id;
    const fl = CL.flash && CL.flash.cid === c.id ? CL.flash : null;
    body = `<div class="cls-body">` +
      (fl ? `<div class="cl-flash"><button class="cl-flash-x" data-act="cl-flash-x" aria-label="إغلاق">${ic('x')}</button>${fl.added ? `<b>الخطوة التالية: أرسل لهم طريقة الدخول</b><small>تمت إضافة ${fl.n} طالباً إلى «${esc(c.name)}»، ولكل واحد رمز دخول خاص.</small><div class="row"><button class="btn sm wa-btn" data-act="c-send">${ic('send')} واتساب</button><button class="btn sm soft" data-act="t-print-codes">${ic('print')} طباعة البطاقات</button></div>${comp ? '' : `<button class="link" data-act="cp-new-for">أو سوّ تحدي لهذا الصف</button>`}` : `<b>✅ تم إنشاء الصف${fl.n ? ` ومعه ${fl.n} طالباً` : ''}</b><small>${fl.n ? 'الخطوة التالية: أرسل الرموز للطلاب، وبعدها سوّ تحدي.' : fl.link ? 'شارك رابط التسجيل أدناه مع الطلبة.' : 'أضف الطلاب، وبعدها سوّ تحدي.'}</small><div class="row">${fl.n ? `<button class="btn sm" data-act="c-send">${ic('send')} مشاركة رموز الدخول</button>` : ''}${comp ? '' : `<button class="btn sm soft" data-act="cp-new-for">${ic('trophy')} سوّ تحدي</button>`}</div>`}</div>` : '') +
      (CL.sel ? '' : `<div class="cl-acts">${st0.length ? `<button class="btn sm soft" data-act="c-send">${ic('send')} مشاركة رموز الدخول</button>` : '<span class="grow"></span>'}<button class="icon-btn" data-act="c-cmore" aria-label="المزيد">${ic('more')}</button></div>`) +
      (c.self_join ? `<div class="join-row"><span class="sub">رمز الصف <b class="jr-code" dir="ltr">${esc(fmtCode(c.join_code || ''))}</b></span><button class="btn sm soft" data-act="c-joinshow">عرض</button><button class="btn sm" data-act="copy" data-v="${esc(link)}">نسخ الرابط</button></div>` : '') +
      (never.length && !CL.sel ? `<div class="cl-alert">${ic('user')}<span class="grow"><b>${never.length}</b> لم يدخلوا أبداً</span><button class="btn sm soft" data-act="c-send" data-only="never">أرسل لهم الرمز</button></div>` : '') +
      (st0.length > 10 ? `<div class="cl-search">${ic('search')}<input class="cl-q" data-cid="${c.id}" placeholder="بحث بالاسم أو الرقم" value="${esc(q)}"></div>` : '') +
      (st0.length > 1 ? `<div class="lv-chips cl-sort">${[['no', 'الترتيب'], ['name', 'الاسم']].concat(comp ? [['pts', 'النقاط'], ['idle', 'لم يلعب اليوم']] : []).map(x => `<button class="${sort === x[0] ? 'on' : ''}" data-act="c-sort" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>` : '') +
      (!CL.sel ? (() => { const nw = st0.filter(x => x.approved === false); if (!nw.length) return '';
        const shared = x => x.device && st0.some(y => y.id !== x.id && y.device === x.device);
        return `<div class="cl-new"><b>طلاب جدد 🆕 <small>سجّلوا بالرمز. وافق أو احذف</small></b>${nw.map(x => `<div class="cl-new-r"><span class="grow"><b>${esc(x.name)}</b>${shared(x) ? '<small>📱 نفس جهاز طالب ثاني</small>' : ''}</span><button class="cn-ok" data-act="s-approve" data-id="${x.id}" aria-label="موافقة">✓</button><button class="cn-no" data-act="s-reject" data-id="${x.id}" aria-label="حذف">✕</button></div>`).join('')}</div>`; })() : '') +
      (st.length ? `<div class="sw-list">${st.map(x => { const k = CST(x.id), hide = q && !(x.name + ' ' + (x.student_no || '')).includes(q); return `<div class="sw-row${hide ? ' hide' : ''}" data-n="${esc(x.name + ' ' + (x.student_no || ''))}"><div class="sw-act">
          <div class="sw-r"><button class="del" data-act="t-del-student" data-id="${x.id}"><i>${ic('trash')}</i><span>حذف</span></button></div>
          <div class="sw-l"><button class="rg" data-act="t-regen" data-id="${x.id}"><i>${ic('refresh')}</i><span>رمز جديد</span></button><button class="wa" data-act="s-wa" data-id="${x.id}"><i>${ic('send')}</i><span>واتساب</span></button></div></div>
        <div class="sw-main" data-act="s-card" data-id="${x.id}" role="button" tabindex="0"${selS ? ` aria-pressed="${CL.sel.ids.has(x.id) ? 'true' : 'false'}"` : ''}>${selS ? `<span class="selmark">${ic(CL.sel.ids.has(x.id) ? 'checkc' : 'circle')}</span>` : `<span class="sw-n">${sort === 'pts' && comp ? '' : x._i}</span>`}<div class="grow"><b>${esc(fmtStu(x.name))}${x.approved === false ? ' <span class="cn-tag">جديد</span>' : ''}${k.today ? '<i class="cl-dot" title="لعب اليوم"></i>' : ''}</b><div class="sub">${esc(x.student_no) || '—'}${comp ? ` · ${k.pts} نقطة` : ''}${x.gender === 'f' ? ' · طالبة' : x.gender === 'm' ? ' · طالب' : ''}</div></div>
        ${selS ? '' : `<button class="cl-wa" data-act="s-wa" data-id="${x.id}" aria-label="إرسال الرمز واتساب">${ic('send')}</button>`}</div></div>`; }).join('')}</div>`
        : `<div class="cl-empty sm"><b>لا يوجد طلبة في ${esc(c.name)}</b><small>صوّر كشف الأسماء أو الصقه، أو اكتب الأسماء واحداً واحداً تحت.</small><button class="btn" data-act="aw-start" data-cid="${c.id}">${ic('plus')} إضافة طلبة</button></div>`) +
      (CL.sel ? '' : `<form class="cl-add1" data-form="c-add1"><span class="pl">＋</span><input name="n" placeholder="طالب" autocomplete="off" enterkeyhint="send"><button class="btn sm" type="submit">إضافة</button></form>`) + '</div>';
  }
  const selC = CL.sel && CL.sel.type === 'classes';
  const days = comp && ph === 'points' ? cfDays(todayKW(), comp.points_end_date) : null;
  const tag = comp ? `<span class="cl-tag on">${PHASE_AR[ph]}</span>${days != null ? `<span class="cl-days">${days > 0 ? 'باقي ' + days + ' يوم' : 'آخر يوم'}</span>` : ''}` : `<span class="cl-tag">بدون تحدي</span>`;
  const pct = st0.length ? Math.round(played * 100 / st0.length) : 0;
  const ring = ph === 'points' && st0.length && !selC ? `<span class="cl-ring" style="--p:${pct}" title="لعبوا اليوم"><b>${played}/${st0.length}</b><small>اليوم</small></span>` : '';
  return `<div class="cls ${open ? 'open' : ''} ${selC && CL.sel.ids.has(c.id) ? 'picked' : ''}" data-cid="${c.id}"><button class="cls-head" data-act="c-toggle" aria-expanded="${open ? 'true' : 'false'}">${selC ? `<span class="selmark">${ic(CL.sel.ids.has(c.id) ? 'checkc' : 'circle')}</span>` : ''}
    <span class="cl-ic" style="--h:${clsHue(c.name)}">${esc(clsBadge(c.name))}</span>
    <div class="grow cl-txt"><b>${esc(c.name)}</b><div class="cl-meta"><span>${st0.length} طالب${c.gender === 'f' ? ' · بنات' : c.gender === 'm' ? ' · بنين' : ''}</span>${tag}</div></div>${ring}${selC ? '' : `<span class="chev">${ic('back')}</span>`}</button>${body}</div>`;
}
ACTS['c-sort'] = t => { const c = ctx(t); CL.sort[c.id] = t.dataset.v; renderClasses(); };
ACTS['cl-flash-x'] = () => { CL.flash = null; renderClasses(); };
ACTS['cp-new-for'] = async t => { const c = ctx(t); CL.flash = null; CL.tab = 'comps'; await ACTS['cp-new'](); CC.sel = new Set([c.id]); if (location.hash !== '#/t/comps') location.hash = '#/t/comps'; else renderClasses(); };
document.addEventListener('input', e => {
  const q = e.target.closest && e.target.closest('.cl-q');
  if (q) { const v = q.value.trim(); CL.q[q.dataset.cid] = v; q.closest('.cls').querySelectorAll('.sw-row').forEach(r => r.classList.toggle('hide', !!v && !r.dataset.n.includes(v))); return; }
  const ta = e.target.closest && e.target.closest('.paste-ta');
  if (ta) pasteInfo(ta);
});
/* paste a list: one student per line, optional number after a comma or tab */
function parsePaste(txt){
  return String(txt || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => { const p = l.split(/\s*[،,\t]\s*/); const no = (p[1] || '').replace(/[^\d٠-٩]/g, '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)); return { name: p[0].replace(/^\d+[\.\-\)]\s*/, '').trim(), student_no: no }; }).filter(x => x.name.length > 1);
}
function pasteInfo(ta){
  const box = ta.parentElement.querySelector('.paste-info'); if (!box) return;
  const rows = parsePaste(ta.value), have = new Set(((CK.cls && ta.closest('[data-form="t-save-paste"]')) ? CK.students : []).map(x => x.name.trim()));
  const seen = new Set(), dup = [];
  rows.forEach(r => { if (seen.has(r.name) || have.has(r.name)) dup.push(r.name); seen.add(r.name); });
  box.innerHTML = rows.length ? `<b>${rows.length - dup.length}</b> اسم جاهز للإضافة${dup.length ? ` · <span class="bad">${dup.length} مكرر سيتم تخطيه: ${dup.slice(0, 3).map(esc).join('، ')}${dup.length > 3 ? '…' : ''}</span>` : ''}` : '';
}
const ORD = [['الحادي عشر', 11], ['الثاني عشر', 12], ['الأول', 1], ['الثاني', 2], ['الثالث', 3], ['الرابع', 4], ['الخامس', 5], ['السادس', 6], ['السابع', 7], ['الثامن', 8], ['التاسع', 9], ['العاشر', 10]];
function clsBadge(n){
  n = (n || '').trim(); const o = ORD.find(x => n.includes(x[0])); const m = n.match(/\d+/);
  const g = o ? o[1] : m ? m[0] : n.charAt(0); const sec = (n.split('/')[1] || '').trim().charAt(0);
  return g + (sec || '');
}
function clsHue(n){ const o = ORD.find(x => (n || '').includes(x[0])); if (o) return [0, 350, 25, 40, 150, 200, 215, 265, 290, 320, 10, 180, 230][o[1]]; let h = 0; for (const ch of n || '') h = (h * 31 + ch.charCodeAt(0)) % 360; return h; }
function ctx(t){ const el = t.closest('[data-cid]'); if (el) { CK.cls = CL.byId[el.dataset.cid]; CK.students = CL.students[el.dataset.cid] || []; } return CK.cls; }
function sheet(title, items){
  modal(`<div class="sheet">${title ? `<div class="sheet-t">${esc(title)}</div>` : ''}<div class="sheet-list">${items.map(x => x ? `<button class="sheet-i ${x.danger ? 'danger' : ''}" data-act="${x.act}" ${x.attrs || ''}>${ic(x.icon)}<span>${x.label}</span></button>` : '<div class="sheet-sep"></div>').join('')}</div>
    <button class="sheet-i sheet-cancel" data-act="close-modal">إلغاء</button></div>`);
}
/* v246 (Khalid screenshots): classes ⋯ = squares like the class ⋯ */
const sqO = (a, e, l, x) => `<button class="st1-o${x ? ' ' + x : ''}" data-act="${a.indexOf(':') === 0 ? a.slice(1) : 'm-run'}" data-a="${a}"><span>${e}</span>${l}</button>`;
ACTS['c-more'] = () => modal(`<div class="aw-sheet"><h3>الصفوف</h3><div class="st1-opts">${sqO(':c-xl', '📤', 'إضافة من Excel')}${sqO('c-select', '☑️', 'تحديد صفوف')}${sqO('c-del-all', '🗑️', 'حذف الصفوف', 'dng')}</div></div>`);
ACTS['c-xl'] = () => { closeModals(); setTimeout(() => modal(`<div class="aw-sheet xl2"><h3>إضافة صفوف من Excel</h3>
  <div class="xl2-s"><b>1</b><span class="grow">نزّل النموذج<small>فيه أعمدة: الاسم، الصف…</small></span><button class="btn sm soft" data-act="t-multi-sample">نزّله</button></div>
  <div class="xl2-s"><b>2</b><span class="grow">اكتب فيه أسماء طلابك وصفوفهم</span></div>
  <div class="xl2-s"><b>3</b><span class="grow">ارفعه هنا</span><button class="btn sm" data-act="m-run" data-a="t-multi-up">ارفع الملف</button></div></div>`), 30); };
/* v120: class ⋯ = six squares, like the student card */
ACTS['c-cmore'] = (t, anc) => { const c = ctx(t); if (!c) return;
  /* v431 (Khalid «روعة», preview Q7miVvGYf8QU397b55ZUP2): iOS-style context menu instead of the squares sheet */
  const I = { pr: '<path d="M7 8V4.5A1.5 1.5 0 0 1 8.5 3h7A1.5 1.5 0 0 1 17 4.5V8"/><path d="M7 17H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="7" y="14" width="10" height="7" rx="1.2"/><circle cx="17.5" cy="11" r=".6" fill="currentColor"/>', dl: '<path d="M12 3.5v11"/><path d="M7.5 10.5 12 15l4.5-4.5"/><path d="M4 15.5V18a2.5 2.5 0 0 0 2.5 2.5h11A2.5 2.5 0 0 0 20 18v-2.5"/>', up: '<path d="M12 4 2.5 9 12 14l9.5-5z"/><path d="M6.5 11.2v4.3c0 1.4 2.5 3 5.5 3s5.5-1.6 5.5-3v-4.3"/><path d="M21.5 9v5"/>', st: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68 1.65 1.65 0 0 0 10 3.17V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.14.32.43.6.77.74.2.08.41.12.64.12H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>', ar: '<rect x="2.5" y="3.5" width="19" height="5" rx="1.2"/><path d="M4.5 8.5V18a2.5 2.5 0 0 0 2.5 2.5h10a2.5 2.5 0 0 0 2.5-2.5V8.5"/><path d="M10 12.5h4"/>', del: '<path d="M4 6.5h16"/><path d="M9.5 6.5V4.8A1.3 1.3 0 0 1 10.8 3.5h2.4a1.3 1.3 0 0 1 1.3 1.3v1.7"/><path d="M6.5 6.5l.9 12.2A2 2 0 0 0 9.4 20.5h5.2a2 2 0 0 0 2-1.8l.9-12.2"/><path d="M10.2 10.5v6M13.8 10.5v6"/>' };
  const row = (a, i, l, x) => `<button class="${x || ''}" data-a="${a}"><svg viewBox="0 0 24 24">${I[i]}</svg><span>${l}</span></button>`;
  document.querySelectorAll('.cxm-w').forEach(x => x.remove());
  const w = document.createElement('div'); w.className = 'cxm-w'; w.dir = 'rtl';
  w.innerHTML = `<div class="cxm-dim"></div><div class="cxm">${row('t-print-codes', 'pr', 'طباعة البطاقات')}${row('t-export-codes', 'dl', 'تنزيل رموز الطلبة')}${row('c-promote', 'up', nextGradeName(c.name) ? 'ترقية إلى ' + esc(nextGradeName(c.name)) : 'ترقية للصف التالي')}${row('c-menu', 'st', 'إعدادات الصف')}${row('c-archive', 'ar', 'أرشفة الصف', 'sep')}${row('c-del', 'del', 'حذف الصف', 'red')}</div>`;
  document.body.appendChild(w);
  const src = anc || (t.closest && t.closest('.cp-tile')) || (t.tagName === 'BUTTON' ? t : null), m = w.querySelector('.cxm'), vw = innerWidth, vh = innerHeight;
  let r = src ? src.getBoundingClientRect() : { left: vw / 2 - 125, right: vw / 2 + 125, top: vh / 3, bottom: vh / 3, width: 250, height: 0 };
  let lift = null; if (src && src.classList.contains('cp-tile')) { lift = src.cloneNode(true); lift.className += ' cxm-lift'; lift.removeAttribute('data-act'); Object.assign(lift.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); w.appendChild(lift); }
  const mw = Math.min(260, vw - 24); m.style.width = mw + 'px'; const mh = m.offsetHeight || 330;
  /* no room above or below: slide the lifted tile up so the menu fits under it (like iOS) */
  if (lift && r.bottom + 10 + mh > vh - 20 && r.top - mh - 10 < 12) { const nt = Math.max(12, vh - 20 - mh - 10 - r.height); lift.style.top = nt + 'px'; r = { left: r.left, right: r.right, top: nt, bottom: nt + r.height, width: r.width, height: r.height }; }
  let left = Math.min(Math.max(12, (r.left + r.right) / 2 < vw / 2 && !(src && src.classList.contains('cp-tile')) ? r.left : r.right - mw), vw - mw - 12), top = r.bottom + 10; if (top + mh > vh - 20) top = Math.max(12, r.top - mh - 10);
  m.style.left = left + 'px'; m.style.top = top + 'px'; m.style.transformOrigin = (top < r.top ? 'bottom' : 'top') + (left + mw / 2 < vw / 2 ? ' left' : ' right');
  const close = () => { w.classList.remove('on'); setTimeout(() => w.remove(), 220); };
  w.querySelector('.cxm-dim').addEventListener('click', close);
  m.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; close(); const fake = document.querySelector(`[data-cid="${c.id}"]`) || t; setTimeout(() => ACTS[b.dataset.a](fake.querySelector ? (fake.querySelector('.cls-head') || fake) : fake), 30); });
  requestAnimationFrame(() => w.classList.add('on')); };
ACTS['m-run'] = t => { closeModals(); const a2 = t.dataset.a; const fake = document.querySelector(`[data-cid="${t.dataset.cid}"]`) || t; setTimeout(() => ACTS[a2](fake.querySelector ? (fake.querySelector('.cls-head') || fake) : fake), 30); };
ACTS['c-pick'] = t => { const id = t.dataset.id; CL.sel.ids.has(id) ? CL.sel.ids.delete(id) : CL.sel.ids.add(id); haptic(); const y = scrollY; renderClasses(); scrollTo(0, y); };
ACTS['c-select'] = () => { CL.sel = { type: 'classes', ids: new Set() }; renderClasses(); };
ACTS['s-select'] = t => { const c = ctx(t); CL.open.add(c.id); CL.sel = { type: 'students', cid: c.id, ids: new Set() }; renderClasses(); };
ACTS['sel-cancel'] = () => { CL.sel = null; renderClasses(); };
ACTS['sel-all'] = () => {
  const all = CL.sel.type === 'classes' ? CL.classes.map(c => c.id) : (CL.students[CL.sel.cid] || []).map(s => s.id);
  CL.sel.ids = CL.sel.ids.size === all.length ? new Set() : new Set(all); renderClasses();
};
function selBar(){
  if (!CL.sel || CL.tab !== 'classes') return '';
  const n = CL.sel.ids.size, isC = CL.sel.type === 'classes';
  return `<div class="sel-bar"><button class="link" data-act="sel-cancel">إلغاء</button><b>${n ? `تم تحديد ${n}` : isC ? 'حدد الصفوف' : 'حدد الطلبة'}</b><button class="link" data-act="sel-all">الكل</button>
    <div class="sel-acts">${!isC ? `<button class="btn sm soft" data-act="sel-move" ${n && CL.classes.length > 1 ? '' : 'disabled'}>${ic('layers')} نقل</button><button class="btn sm soft" data-act="sel-export" ${n ? '' : 'disabled'}>${ic('download')} تصدير</button><button class="btn sm soft" data-act="sel-msg" ${n ? '' : 'disabled'}>${ic('mail')} رسالة</button>` : ''}<button class="btn sm danger" data-act="sel-del" ${n ? '' : 'disabled'}>${ic('trash')} حذف</button></div></div>`;
}
const clStu = (c, s) => { const l = (CL.students[c.id] || []).slice().sort((a, b) => CST(b.id).pts - CST(a.id).pts); const p = CST(s.id).pts; return { id: s.id, name: s.name, pts: p, rank: p ? l.findIndex(x => x.id === s.id) + 1 : '—', cls: c.name }; };
ACTS['s-msg'] = t => { const c = ctx(t), s = (CL.students[c.id] || []).find(x => x.id === t.dataset.id); if (s) msgSend([clStu(c, s)]); };
ACTS['sel-msg'] = () => { const c = CL.byId[CL.sel.cid] || CL.classes.find(x => x.id === CL.sel.cid); if (!c) return; msgSend((CL.students[c.id] || []).filter(s => CL.sel.ids.has(s.id)).map(s => clStu(c, s))); };
ACTS['sel-del'] = async () => {
  const ids = [...CL.sel.ids], isC = CL.sel.type === 'classes';
  if (!await ask(isC ? `حذف ${ids.length} صف مع طلبتها ونتائجها نهائياً؟` : `حذف ${ids.length} طالب/ـة؟ نتائجهم تبقى محفوظة وتقدر ترجعهم من الإعدادات.`)) return;
  if (isC) { const { error } = await sb.from('classes').delete().in('id', ids); if (error) return toast(errMsg(error)); }
  else if (!await hideStu(ids)) return;
  CL.sel = null; toast('تم الحذف'); await tClasses();
};
ACTS['sel-move'] = () => {
  const others = CL.classes.filter(c => c.id !== CL.sel.cid);
  modal(`<h3>نقل ${CL.sel.ids.size} طالب/ـة</h3><form class="col" data-form="sel-move-save"><div class="field"><label for="mv-c">إلى الصف</label><select class="input" id="mv-c" name="cls">${others.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div><p class="sub">تبقى رموزهم ونتائجهم كما هي.</p><button class="btn" type="submit">نقل</button></form>`);
};
ACTS['sel-move-save'] = async f => {
  const ids = [...CL.sel.ids], to = f.cls.value;
  const { error } = await sb.from('students').update({ class_id: to }).in('id', ids);
  if (error) return toast(/duplicate|unique/i.test(error.message) ? 'بعض الأرقام موجودة في الصف الآخر' : errMsg(error));
  closeModals(); CL.sel = null; CL.open.add(to); toast('تم النقل'); await tClasses();
};
ACTS['sel-export'] = async () => { await XL();
  const st = (CL.students[CL.sel.cid] || []).filter(s => CL.sel.ids.has(s.id));
  const ws = XLSX.utils.aoa_to_sheet([['الاسم', 'رقم الطالب', 'الرمز']].concat(st.map(s => [s.name, s.student_no, s.code]))), wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'الرموز'); XLSX.writeFile(wb, 'رموز-محددة.xlsx');
};
ACTS['c-export-all'] = async () => { await XL();
  const wb = XLSX.utils.book_new();
  CL.classes.forEach((c, i) => { const ws = XLSX.utils.aoa_to_sheet([['الاسم', 'رقم الطالب', 'الرمز']].concat((CL.students[c.id] || []).map(s => [s.name, s.student_no, s.code]))); XLSX.utils.book_append_sheet(wb, ws, ((i + 1) + '-' + c.name).replace(/[\\\/?*\[\]:]/g, '-').slice(0, 30)); });
  XLSX.writeFile(wb, 'رموز-كل-الصفوف.xlsx');
};
ACTS['c-toggle'] = t => { const id = t.closest('[data-cid]').dataset.cid; if (CL.sel && CL.sel.type === 'classes') { CL.sel.ids.has(id) ? CL.sel.ids.delete(id) : CL.sel.ids.add(id); return renderClasses(); } CL.open.has(id) ? CL.open.delete(id) : CL.open.add(id); renderClasses(); };
ACTS['c-all'] = () => { if (CL.open.size) CL.open.clear(); else CL.classes.forEach(c => CL.open.add(c.id)); renderClasses(); };
ACTS['c-eye'] = t => {
  const sp = t.querySelector('span'), on = t.classList.toggle('shown');
  sp.textContent = on ? t.dataset.code : '••••••';
};
ACTS['s-approve'] = async t => {
  const id = t.dataset.id, { error } = await sb.from('students').update({ approved: true }).eq('id', id); if (error) return toast(errMsg(error));
  for (const k in CL.students) (CL.students[k] || []).forEach(x => { if (x.id === id) x.approved = true; }); NBX.p = Math.max(0, NBX.p - 1); nbCls(); NB_T = 0;
  renderClasses(); toast('تمت الموافقة ✓');
};
ACTS['s-reject'] = async t => {
  const id = t.dataset.id; let nm = ''; for (const k in CL.students) (CL.students[k] || []).forEach(x => { if (x.id === id) nm = x.name; });
  if (!await ask('حذف «' + nm + '»؟ تنحذف نقاطه بعد.', { ok: 'حذف' })) return;
  const { error } = await sb.from('students').delete().eq('id', id); if (error) return toast(errMsg(error));
  for (const k in CL.students) CL.students[k] = (CL.students[k] || []).filter(x => x.id !== id);
  renderClasses(); toast('تم الحذف');
};
ACTS['s-card'] = async t => {
  if (CL.sel && CL.sel.type === 'students') { const id = t.dataset.id; CL.sel.ids.has(id) ? CL.sel.ids.delete(id) : CL.sel.ids.add(id); return renderClasses(); }
  if (t.classList.contains('open')) { t.classList.remove('open'); t.style.transform = ''; t.dataset.off = 0; return; }
  const c = ctx(t), s = (CL.students[c.id] || []).find(x => x.id === t.dataset.id); if (!s) return;
  const comp = CL.comps[c.id];
  modal(st1Html(c, s));
};
/* student sheet: same order as the class page list; ‹ › or swipe moves between names without closing */
function st1Order(c){ const comp = CL.comps[c.id], st0 = CL.students[c.id] || [];
  return st0.filter(x => x.approved === false).concat(st0.filter(x => x.approved !== false).sort((a, b) => a.name.localeCompare(b.name, 'ar'))); }
function st1Html(c, s){
  const ord = st1Order(c), i = ord.findIndex(x => x.id === s.id), pv = ord[i - 1], nx = ord[i + 1], A = `data-id="${s.id}" data-cid="${c.id}"`;
  return `<div class="st1" data-cid="${c.id}" data-id="${s.id}"><div class="st1-h"><b>${esc(s.name)}</b><button class="icon-btn st1-x" data-act="close-modal" aria-label="إغلاق">${ic('x')}</button></div>
    <button class="btn cp-share" data-act="s-wa" data-id="${s.id}">أرسل له رمز الدخول</button>
    <div class="st1-opts">${[['s-edit', ic('edit'), 'تعديل الاسم'], ['s-msg', ic('mail'), 'رسالة'], ['nm-fix', ic('user'), 'أحد دخل باسمه؟'], ['t-regen', ic('refresh'), 'رمز جديد'], ['t-del-student', ic('trash'), 'حذف'], ['s-rep', ic('chart'), 'تقريره']].map(o => `<button class="st1-o" data-act="${o[0]}" ${A}><span class="e">${o[1]}</span><b>${o[2]}</b></button>`).join('')}</div>
    <div class="st1-nav"><button class="icon-btn" data-act="s-go" data-id="${pv ? pv.id : ''}" ${pv ? '' : 'disabled'} aria-label="السابق">→</button><small>${i + 1} من ${ord.length}</small><button class="icon-btn" data-act="s-go" data-id="${nx ? nx.id : ''}" ${nx ? '' : 'disabled'} aria-label="التالي">←</button></div></div>`;
}
ACTS['s-go'] = t => { const c = ctx(t), id = t.dataset.id, s = id && (CL.students[c.id] || []).find(x => x.id === id); const el = document.querySelector('.st1'); if (!s || !el) return; el.outerHTML = st1Html(c, s); };
(() => { let x0 = null, y0 = 0;
  document.addEventListener('touchstart', e => { const el = e.target.closest && e.target.closest('.st1'); x0 = el ? e.touches[0].clientX : null; y0 = el ? e.touches[0].clientY : 0; }, { passive: true });
  document.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) < 50 || Math.abs(dy) > Math.abs(dx)) return;
    const b = document.querySelectorAll('.st1-nav [data-act="s-go"]')[dx > 0 ? 1 : 0]; if (b && !b.disabled) ACTS['s-go'](b); }, { passive: true });
})();
ACTS['s-more'] = t => { const c = ctx(t), id = t.dataset.id, s = (CL.students[c.id] || []).find(x => x.id === id); if (!s) return; closeModals();
  const A = `data-id="${id}" data-cid="${c.id}"`;
  setTimeout(() => modal(`<div class="st1" data-cid="${c.id}"><div class="st1-h"><b>${esc(s.name)}</b><button class="icon-btn st1-x" data-act="close-modal" aria-label="إغلاق">${ic('x')}</button></div><div class="st1-opts">${[['s-edit', '✏️', 'تعديل الاسم'], ['s-msg', '✉️', 'رسالة'], ['t-regen', '🔄', 'رمز جديد'], ['t-del-student', '🗑️', 'حذف']].map(o => `<button class="st1-o" data-act="${o[0]}" ${A}><span class="e">${o[1]}</span><b>${o[2]}</b></button>`).join('')}</div></div>`), 30); };
ACTS['s-edit'] = t => {
  const c = ctx(t), s = (CL.students[c.id] || []).find(x => x.id === t.dataset.id); if (!s) return;
  closeModals();
  const g0 = s.gender || '', many = CL.classes.length > 1;
  modal(`<form class="se1" data-form="s-edit-save" data-id="${s.id}" data-cid="${c.id}">
    <div class="st1-h"><b>تعديل الطالب</b><button type="button" class="icon-btn st1-x" data-act="close-modal" aria-label="إغلاق">${ic('x')}</button></div>
    <input class="se1-n" name="name" value="${esc(s.name)}" required maxlength="60" aria-label="الاسم" autocomplete="off">
    <div class="se1-g">${[['m', '👦 طالب'], ['f', '👧 طالبة']].map(x => `<label class="${g0 === x[0] ? 'on' : ''}"><input type="radio" name="g" value="${x[0]}" ${g0 === x[0] ? 'checked' : ''}>${x[1]}</label>`).join('')}</div>
    <div class="se1-l">📞 هاتف الطالب أو ولي الأمر</div><input class="input se1-ph" name="ph" type="tel" value="${esc(s.phone || '')}" dir="ltr" placeholder="99999999" maxlength="20" aria-label="هاتف الطالب أو ولي الأمر">
    <details class="se1-more" ontoggle="if(this.open)setTimeout(()=>this.scrollIntoView({block:'end',behavior:'smooth'}),50)"><summary>المزيد</summary><div class="se1-l">رقم الطالب</div><input class="input" name="no" value="${esc(s.student_no || '')}" dir="ltr" inputmode="numeric" maxlength="20" placeholder="اختياري" aria-label="رقم الطالب">
      ${many ? `<div class="se1-l">نقله لصف ثاني</div><div class="se1-c">${CL.classes.map(x => `<label class="${x.id === c.id ? 'on' : ''}"><input type="radio" name="cls" value="${x.id}" ${x.id === c.id ? 'checked' : ''}>${esc(x.name)}</label>`).join('')}</div>` : ''}</details>
    ${many ? '' : `<input type="hidden" name="cls" value="${c.id}">`}
    <button class="btn se1-save" type="submit">حفظ</button></form>`);
};
ACTS['s-edit-save'] = async f => {
  const row = { name: f.name.value.trim(), student_no: f.no.value.trim(), class_id: f.cls.value, phone: normPhone(f.ph.value) || null, gender: (f.querySelector('[name=g]:checked') || {}).value || null };
  if (row.name.length < 2) return toast('اكتب الاسم');
  const dup = (CL.students[row.class_id] || []).some(x => x.id !== f.dataset.id && row.student_no && x.student_no === row.student_no);
  if (dup) return toast('رقم الطالب موجود في هذا الصف');
  const { error } = await sb.from('students').update(row).eq('id', f.dataset.id);
  if (error) return toast(/duplicate|unique/i.test(error.message) ? 'رقم الطالب موجود في هذا الصف' : errMsg(error));
  if (row.class_id !== f.dataset.cid) CL.open.add(row.class_id);
  closeModals(); toast('تم الحفظ'); await tClasses();
};
let ST_PARENT = null;
ACTS['s-parent'] = () => {
  if (!ST_PARENT) return;
  let ph = (ST_PARENT.phone || '').replace(/[^0-9]/g, '');
  if (ph.length === 8) ph = '965' + ph; else if (ph.startsWith('00')) ph = ph.slice(2);
  window.open('https://wa.me/' + ph + '?text=' + encodeURIComponent(ST_PARENT.msg), '_blank');
};
/* v489 someone joined with this student's name: sign out every device, drop the rounds played since, new code */
ACTS['nm-fix'] = async t => { const c = ctx(t), s = (CL.students[c.id] || []).find(x => x.id === t.dataset.id); if (!s) return; closeModals();
  let i = {}; try { i = await rpc('teacher_name_info', { p_student: s.id }) || {}; } catch(e){ return toast(/function|schema cache/i.test(e.message || '') ? 'تحتاج تشغيل ملف name_claim.sql أول' : errMsg(e)); }
  const nm = esc(fmtStu(s.name)), d = i.since ? new Date(i.since).toLocaleDateString('ar-KW', { day: 'numeric', month: 'long' }) : '';
  modal(`<div class="col nm1" data-cid="${c.id}"><h3>أحد دخل باسم «${nm}»؟</h3>
    <p class="sub">${i.devices ? `دخل باسمه ${i.devices === 1 ? 'جهاز واحد' : i.devices + ' أجهزة'} من ${d}${i.rounds ? `، ولعب <b>${i.rounds} ${i.rounds === 1 ? 'جولة' : 'جولات'}</b> (${nf(i.points)} نقطة)` : i.arena ? '، ولعب في التحدي العام بس' : '، وما لعب شي'}.` : 'ما دخل أي جهاز بهالاسم للحين.'}</p>
    ${i.rounds || i.arena ? `<label class="nm-wipe"><input type="checkbox" id="nm-w" checked><span>امسح كل اللي لعبه (الصف والتحدي)</span></label>` : ''}
    <button class="btn" data-act="nm-go" data-id="${s.id}" data-cid="${c.id}">طلّعه وأعطِ «${nm}» رمز جديد</button>
    ${s.claim_at ? `<button class="btn ghost" data-act="nm-x" data-id="${s.id}" data-cid="${c.id}">مو مشكلة، تجاهل</button>` : ''}</div>`).classList.add('rt-mid'); };
ACTS['nm-go'] = async t => { const c = ctx(t), s = (CL.students[c.id] || []).find(x => x.id === t.dataset.id); if (!s) return; const w = document.getElementById('nm-w');
  t.disabled = true; let r; try { r = await rpc('teacher_name_fix', { p_student: s.id, p_wipe: !!(w && w.checked) }); } catch(e){ t.disabled = false; return toast(errMsg(e)); }
  s.code = r.code; s.claim_at = null; closeModals();
  modal(`<div class="col center nm1" data-cid="${c.id}"><div class="jn-cl-e">✅</div><h3>تم</h3><p class="sub">طلع كل جهاز دخل باسم «${esc(fmtStu(s.name))}»${r.wiped ? ` وانمسحت ${r.wiped} ${r.wiped === 1 ? 'جولة' : 'جولات'}` : ''}. رمزه الجديد:</p>
    <div class="nm-code" dir="ltr">${esc(fmtCode(r.code))}</div><button class="btn" data-act="s-wa" data-id="${s.id}">أرسل له الرمز</button><button class="btn ghost" data-act="close-modal">تم</button></div>`).classList.add('rt-mid');
  tClasses(); };
ACTS['nm-x'] = async t => { const c = ctx(t), s = (CL.students[c.id] || []).find(x => x.id === t.dataset.id); try { await rpc('teacher_claim_dismiss', { p_student: t.dataset.id }); } catch(e){} if (s) s.claim_at = null; closeModals(); tClasses(); };
ACTS['s-wa'] = t => {
  const s = Object.values(CL.students).flat().find(x => x.id === t.dataset.id); if (!s) return;
  const url = location.origin + location.pathname;
  const msg = `مرحباً ${s.name}\nرمز دخولك إلى «تحدي الستين»: ${s.code}\nللدخول مباشرة اضغط الرابط:\n${url}#/c/${s.code}`;
  let ph = (s.phone || '').replace(/[^0-9]/g, '');
  if (ph.length === 8) ph = '965' + ph; else if (ph.startsWith('00')) ph = ph.slice(2);
  window.open('https://wa.me/' + (ph || '') + '?text=' + encodeURIComponent(msg), '_blank');
  CL.sent.add(s.id); if (t.classList.contains('send-row')) { t.classList.add('sent'); t.querySelector('.send-ic').innerHTML = ic('check'); const sm = t.querySelector('small'); if (sm) sm.textContent = 'فُتح واتساب ✓'; }
};
/* v528 (Khalid «نفذ ١ ٣»): sharing codes for a class with no challenge warns, never blocks */
ACTS['snd-new'] = () => { closeModals(); go('#/t/new'); };
ACTS['c-send'] = t => { const c = ctx(t), only = t.dataset.only;
  const st = only === 'never' ? CK.students.filter(x => !CST(x.id).rounds) : CK.students;
  modal(`<div class="col" data-cid="${c.id}"><h3>مشاركة رموز الدخول · ${esc(c.name)}</h3><p class="sub">اضغط الاسم وأرسل له رمزه واتساب.</p>
    ${CL.comps[c.id] ? '' : `<div class="snd-warn"><span><b>⚠️ هذا الصف ما له تحدي</b><small>الطلاب بيدخلون وما يلقون جولة</small></span><button class="btn sm" data-act="snd-new">ابدأ تحدي</button></div>`}
    <div class="send-list">${st.map(x => `<button class="send-row ${CL.sent.has(x.id) ? 'sent' : ''}" data-act="s-wa" data-id="${x.id}"><span class="grow"><b>${esc(x.name)}</b><small>${CL.sent.has(x.id) ? 'فُتح واتساب ✓' : x.phone ? esc(x.phone) : 'بدون رقم: تختار المحادثة بنفسك'}</small></span><span class="send-ic">${ic(CL.sent.has(x.id) ? 'check' : 'send')}</span></button>`).join('')}</div>
    <div class="row snd-btns"><button class="btn soft" data-act="t-print-codes">${ic('print')} طباعة البطاقات</button><button class="btn soft" data-act="t-export-codes">${ic('download')} تصدير Excel</button></div></div>`);
};
/* v250 (Khalid «يعور العين ومو مرتب»): class settings = calm grouped list, no red buttons; archive/delete live in ⋯ */
ACTS['c-menu'] = t => modal(cmHtml(ctx(t)));
function cmHtml(c){ const on = !!c.self_join, lk = joinLink(c.join_code);
  return (`<div class="aw-sheet cm2" data-cid="${c.id}"><h3>إعدادات الصف</h3>
    <div class="set-h">اسم الصف</div><div class="set-grp"><form data-form="c-rename" data-cid="${c.id}" class="cm2-name"><input id="cr-n" name="name" value="${esc(c.name)}" required autocomplete="off" enterkeyhint="done"></form></div>
    <div class="set-h">الطلبة</div><div class="cg">${genderSeg('cg', c.gender || '', [['m', 'بنين'], ['f', 'بنات'], ['mix', 'مختلط']])}</div>
    <div class="set-h">التسجيل بالرابط</div><div class="set-grp">
      <button class="set-row" data-act="t-self" data-on="${on ? 0 : 1}" role="switch" aria-checked="${on}"><span class="grow rl-txt"><b>الطلبة يسجّلون بأنفسهم</b><small>بالرابط أو QR</small></span><span class="ios-sw${on ? ' on' : ''}"><i></i></span></button>
      <button class="set-row${on ? '' : ' cm2-off'}" data-act="copy" data-v="${esc(lk)}" ${on ? '' : 'disabled'}><span class="grow">نسخ الرابط</span><span class="cm2-v" dir="ltr">${esc(c.join_code || '')}</span></button><button class="set-row${on ? '' : ' cm2-off'}" data-act="c-joinshow" ${on ? '' : 'disabled'}><span class="grow">عرض QR بملء الشاشة</span></button>
    </div></div>`); }
document.addEventListener('change', e => { const i = e.target; if (i && i.id === 'cr-n' && i.form && i.value.trim()) i.form.requestSubmit(); });
document.addEventListener('change', e => { const r = e.target.closest && e.target.closest('.cg input'); if (!r) return; const c = ctx(r);
  sb.from('classes').update({ gender: r.value || null }).eq('id', c.id).then(({ error }) => { if (error) return toast(errMsg(error)); c.gender = r.value; r.closest('.seg-g').querySelectorAll('label').forEach(l => l.classList.toggle('on', l.contains(r))); toast('تم الحفظ'); renderClasses(); }); });
ACTS['c-archive'] = async t => { const c = ctx(t);
  if (!await ask(`أرشفة «${c.name}»؟ يختفي من القوائم وتبقى نتائجه، وتقدر تسترجعه من أسفل صفحة الصفوف.`, { ok: 'أرشفة' })) return;
  const { error } = await sb.from('classes').update({ archived: true }).eq('id', c.id); if (error) return toast(errMsg(error));
  closeModals(); CL.open.delete(c.id); toast('تمت الأرشفة'); await tClasses(); };
ACTS['c-unarchive'] = async t => { const { error } = await sb.from('classes').update({ archived: false }).eq('id', t.dataset.id); if (error) return toast(errMsg(error)); toast('تم الاسترجاع'); await tClasses(); };
function nextGradeName(n){
  const o = ORD.find(x => n.includes(x[0])); if (o) return o[1] >= 12 ? null : n.replace(o[0], GRADES[o[1]]);
  const m = String(n).match(/[0-9٠-٩]+/); if (!m) return null; /* v252: digits like 7G → 8G */
  const v = Number(m[0].replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))); if (!v || v >= 12) return null;
  const nx = /[٠-٩]/.test(m[0]) ? String(v + 1).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : String(v + 1); return n.replace(m[0], nx);
}
ACTS['c-promote'] = async t => { const c = ctx(t), nn = nextGradeName(c.name);
  const v = await ask(`نفس الطلبة ورموزهم ونقاطهم، بس يتغير اسم الصف. مثلاً في بداية السنة الجديدة.`, { title: 'ترقية «' + c.name + '» إلى:', input: nn || '', placeholder: 'اسم الصف الجديد', ok: 'ترقية' });
  const name = (v || '').trim(); if (!name || name === c.name) return;
  const { error } = await sb.from('classes').update({ name }).eq('id', c.id); if (error) return toast(errMsg(error));
  toast('تمت الترقية'); await tClasses(); };
ACTS['c-joinshow'] = async t => { const c = ctx(t); if (!c || !c.self_join) return; const link = joinLink(c.join_code);
  let qr = ''; try { await loadJs(QRJS, 'qrcode'); qr = qrSvg(link); } catch(e){}
  const w = document.createElement('div'); w.className = 'joinshow'; w.innerHTML = `<button class="joinshow-x" aria-label="إغلاق">${ic('x')}</button><b>${esc(c.name)}</b><span>امسح الرمز بكاميرا الجوال للتسجيل</span>${qr ? `<div class="joinshow-qr">${qr}</div>` : ''}<code dir="ltr">${esc(link)}</code>`;
  w.querySelector('.joinshow-x').onclick = () => w.remove(); closeModals(); document.body.appendChild(w); };
ACTS['c-del-all'] = async () => {
  const n = CL.classes.length, st = Object.values(CL.students).reduce((x, s) => x + s.length, 0);
  const v = await ask(`سيتم حذف ${n} صف و${st} طالب/ـة وكل النتائج والتحديات نهائياً.\nللتأكيد اكتب كلمة: حذف`, { title: 'حذف جميع الصفوف', input: '', placeholder: 'حذف', require: 'حذف', ok: 'حذف الكل' });
  if ((v || '').trim() !== 'حذف') return v === null ? null : toast('لم يتم الحذف');
  const { error } = await sb.from('classes').delete().in('id', CL.classes.map(c => c.id));
  if (error) return toast(errMsg(error));
  CL.open.clear(); toast('تم حذف جميع الصفوف'); await tClasses();
};
ACTS['c-rename'] = async f => {
  const { error } = await sb.from('classes').update({ name: f.name.value.trim() }).eq('id', f.dataset.cid);
  if (error) return toast(errMsg(error)); const c = CL.byId[f.dataset.cid]; if (c) c.name = f.name.value.trim(); if (document.activeElement) document.activeElement.blur(); toast('تم الحفظ'); await tClasses();
};
ACTS['c-style'] = async t => {
  const c = ctx(t);
  const { error } = await sb.from('classes').update({ style: t.dataset.style }).eq('id', c.id);
  if (error) return toast(errMsg(error));
  c.style = t.dataset.style; t.parentElement.querySelectorAll('.style-card').forEach(b => b.classList.toggle('on', b === t)); toast('تم تغيير النمط');
};
ACTS['c-del'] = async t => {
  const c = ctx(t);
  if (!await ask(`حذف «${c.name}» وكل طلبته ونتائجهم نهائياً؟`)) { document.querySelectorAll('.sw-main.open').forEach(x => { x.classList.remove('open'); x.style.transform = ''; x.dataset.off = 0; }); return; }
  const { error } = await sb.from('classes').delete().eq('id', c.id);
  if (error) return toast(errMsg(error)); closeModals(); CL.open.delete(c.id); await tClasses();
};
const GRADES = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر', 'الحادي عشر', 'الثاني عشر'];
const genderSeg = (name, cur, opts) => `<div class="tabs seg-g">${opts.map(x => `<label class="${(cur || '') === x[0] ? 'on' : ''}"><input type="radio" name="${name}" value="${x[0]}" ${(cur || '') === x[0] ? 'checked' : ''}>${x[1]}</label>`).join('')}</div>`;
/* new class: stage → grade → section → gender, name builds itself */
const NC_ST = [['primary', 'ابتدائي', [1, 2, 3, 4, 5]], ['middle', 'متوسط', [6, 7, 8, 9]], ['secondary', 'ثانوي', [10, 11, 12]]];
const UNI_Y = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة'];
const NC = {};
function ncName(){ if (NC.custom) return NC.custom; return cnameOf(NC.stage, NC.grade, NC.sec); }
function ncHtml(){
  const st = NC_ST.find(x => x[0] === NC.stage), last = (T.settings || {}).lastStage, sts = stOpts(NC_ST);
  const chip = (act, v, label, on, big) => `<button type="button" class="nc2-c${big ? ' big' : ''}${on ? ' on' : ''}" data-act="${act}" data-v="${v}">${label}</button>`;
  const name = ncName(), mix = SG('def_gender') === 'mix';
  const gd = `<div class="nc2-s"><div class="nc2-l">الطلبة</div><div class="nc2-g3">${[['m', 'بنين'], ['f', 'بنات'], ['mix', 'مختلط']].map(x => chip('nc2-gd', x[0], x[1], x[0] === NC.g, 1)).join('')}</div></div>`;
  return `<div class="nc2"><h3>صف جديد</h3>
    ${myStages().length && !NC.allSt ? `<button type="button" class="link nc2-all" data-act="nc2-all">مرحلة ثانية؟</button>` : ''}${sts.length > 1 ? `<div class="nc2-s"><div class="nc2-l">المرحلة ${last && last === NC.stage ? '<small>✓ آخر مرحلة اخترتها</small>' : ''}</div><div class="nc2-g4">${sts.map(x => chip('nc2-st', x[0], x[1], x[0] === NC.stage, 1)).join('')}</div></div>` : ''}
    ${st ? `<div class="nc2-s"><div class="nc2-l">${NC.stage === 'university' ? 'السنة' : 'الصف'}</div><div class="nc2-gr" style="--n:${st[2].length > 5 ? 5 : st[2].length}">${st[2].map((g, k) => chip('nc2-gr', g, NC.stage === 'university' ? UNI_Y[k] : GRADES[g - 1], g === NC.grade)).join('')}</div></div>` : ''}
    ${mix ? gd : ''}
    <details class="nc2-det"${NC.det || NC.sec || (NC.g && !schG() && !mix) ? ' open' : ''}><summary>تفاصيل الصف <small class="sub">${[NC.sec ? 'الشعبة ' + esc(NC.sec) : '', NC.g && !mix ? { m: 'بنين', f: 'بنات', mix: 'مختلط' }[NC.g] : ''].filter(Boolean).join(' · ') || (schG() || mix ? 'الشعبة (اختياري)' : 'الشعبة ونوع الصف (اختياري)')}</small></summary>
    <div class="nc2-s"><div class="nc2-l">الشعبة</div><div class="nc2-gr" style="--n:${Math.min(5, secList().length)}">${secList().map(x => chip('nc2-sec', x, x, x === NC.sec)).join('')}</div></div>
    ${schG() || mix ? '' : gd}</details>
    <label class="nc2-name"><div class="grow"><small>اسم الصف</small><input class="nc2-inp" id="nc2-in" value="${esc(name)}" maxlength="60" placeholder="اختر الصف أو اكتب اسمه" autocomplete="off" enterkeyhint="done"></div></label>
    <button class="btn" data-act="nc2-save" ${name ? '' : 'disabled'}>إنشاء الصف</button></div>`;
}
function ncRender(){ const m = document.querySelector('.nc2'); if (m) { m.outerHTML = ncHtml(); if (NC.editing) { const i = document.getElementById('nc2-in'); if (i) { i.focus(); i.select(); } } } }
document.addEventListener('input', e => { if (e.target.id !== 'nc2-in') return; NC.custom = e.target.value.replace(/\s+/g, ' ').trim(); const b = document.querySelector('[data-act="nc2-save"]'); if (b) b.disabled = NC.custom.length < 2; });
document.addEventListener('keydown', e => { if (e.target.id === 'nc2-in' && e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
/* iPad/tablet: scale the page up to fill the screen (student layout 540 wide, teacher .wide 720 wide) */
(() => {
  const m = document.querySelector('meta[name=viewport]'); if (!m || !(navigator.maxTouchPoints > 0)) return;
  const DEF = m.content, fit = () => {
    const a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height);
    const land = (screen.orientation && /landscape/.test(screen.orientation.type)) || Math.abs(window.orientation || 0) === 90;
    const wide = document.body.classList.contains('wide') && !document.querySelector('#app .ta, #app > .sh.sl'), W = land ? b : a, H = land ? a : b, s = wide ? Math.min(W / 720, H / 960) : Math.min(W / 540, H / 720);
    const c = s > 1.15 ? 'width=' + Math.round(W / s) + ',user-scalable=no,viewport-fit=cover' : DEF;
    if (m.content !== c) m.content = c;
  };
  fit(); new MutationObserver(fit).observe(document.body, { attributes: true, attributeFilter: ['class'] }); { const ap = document.getElementById('app'); if (ap) new MutationObserver(fit).observe(ap, { childList: true }); } /* v863 (Khalid): teacher login uses the student scale so the logo stays put */
  addEventListener('orientationchange', () => setTimeout(fit, 50)); if (screen.orientation) screen.orientation.addEventListener('change', fit);
})();
/* iOS keyboard: lift bottom sheets above it */
if (window.visualViewport) { const kb = () => { const v = visualViewport, h = Math.max(0, window.innerHeight - v.height - v.offsetTop); document.documentElement.style.setProperty('--kb', h + 'px'); }; visualViewport.addEventListener('resize', kb); visualViewport.addEventListener('scroll', kb); }
/* v511 (Khalid, iPad photo): the floating tab bar sat on top of the list while the keyboard was open; hide both bars while typing on touch screens */
(() => { let tm = 0; const typing = el => el && (el.tagName === 'TEXTAREA' || el.isContentEditable || (el.tagName === 'INPUT' && !/^(checkbox|radio|range|button|submit|file|color)$/.test(el.type)));
  document.addEventListener('focusin', e => { if (typing(e.target)) { clearTimeout(tm); document.body.classList.add('kb-on'); } });
  document.addEventListener('focusout', () => { clearTimeout(tm); tm = setTimeout(() => { if (!typing(document.activeElement)) document.body.classList.remove('kb-on'); }, 200); });
  /* v559: removing the focused input (login re-render) fires no focusout, so the bars stayed hidden */
  setInterval(() => { if (document.body.classList.contains('kb-on') && !typing(document.activeElement)) document.body.classList.remove('kb-on'); }, 700); })();
/* v698: some phones report a 0 status-bar inset inside the app (content slid under the clock); then keep a fixed gap */
(() => { const chk = () => { const p = document.createElement('div'); p.style.cssText = 'position:fixed;top:0;visibility:hidden;padding-top:env(safe-area-inset-top)'; document.body.appendChild(p); const v = parseFloat(getComputedStyle(p).paddingTop) || 0; p.remove(); document.documentElement.classList.toggle('nosat', isApp() && v < 1 && innerHeight > innerWidth && /iPhone/.test(navigator.userAgent)); }; if (document.body) chk(); else addEventListener('DOMContentLoaded', chk); addEventListener('resize', chk); addEventListener('orientationchange', chk); })();
document.addEventListener('focusin', e => { const m = e.target.closest && e.target.closest('.modal'); if (m && /INPUT|TEXTAREA/.test(e.target.tagName)) setTimeout(() => e.target.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300); });
ACTS['t-add-class'] = () => { closeModals(); Object.assign(NC, { allSt: false, det: false, stage: (() => { const m = myStages(), c = SG('def_stage') || (T.settings || {}).lastStage || 'primary'; return !m.length || m.includes(c) ? c : m[0]; })(), grade: null, sec: '', g: schG() || '', custom: '', editing: false }); modal(ncHtml()); };
ACTS['nc2-st'] = t => { if (NC.stage !== t.dataset.v) NC.grade = null; NC.stage = t.dataset.v; NC.custom = ''; ncRender(); };
ACTS['nc2-gr'] = t => { NC.grade = Number(t.dataset.v); NC.custom = ''; ncRender(); };
ACTS['nc2-sec'] = t => { NC.sec = NC.sec === t.dataset.v ? '' : t.dataset.v; NC.custom = ''; ncRender(); };
ACTS['nc2-gd'] = t => { NC.g = NC.g === t.dataset.v ? '' : t.dataset.v; ncRender(); };
document.addEventListener('change', e => { if (e.target.name !== 'start_date') return; const f = e.target.form, b = f && f.querySelector('.cf2-go'); if (b && /ابدأ التحدي|جدولة التحدي/.test(b.textContent)) b.textContent = e.target.value > todayKW() ? 'جدولة التحدي' : 'ابدأ التحدي'; });
document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('nc2-det')) NC.det = e.target.open; }, true);
ACTS['nc2-edit'] = () => { NC.editing = true; ncRender(); };
ACTS['nc2-all'] = () => { NC.allSt = true; ncRender(); };
ACTS['nc2-save'] = async t => {
  const inp = document.getElementById('nc2-in'); if (inp) NC.custom = inp.value.replace(/\s+/g, ' ').trim();
  const name = ncName(); if (name.length < 2) return toast('اختر الصف أو اكتب اسمه');
  if (CL.classes.some(c => c.name.trim() === name)) return toast('يوجد صف بنفس الاسم');
  t.disabled = true; t.textContent = 'جارٍ الإنشاء…';
  const style = NC.stage === 'primary' ? 'kids' : NC.stage === 'university' ? 'uni' : 'mid';
  const { data, error } = await sb.from('classes').insert({ teacher_id: T.user.id, name, stage: NC.stage, style, gender: NC.g || null }).select().single();
  if (error) { t.disabled = false; t.textContent = 'إنشاء الصف'; return toast(errMsg(error)); }
  if ((T.settings || {}).lastStage !== NC.stage) saveSettings({ lastStage: NC.stage });
  learnStage(NC.stage);
  closeModals(); CL.open.add(data.id); CL.tab = 'classes';
  if (NWRET.on) { NWRET.on = false; if (location.hash === '#/t/new') tNew(); else location.hash = '#/t/new'; } else { CL.last = data.id; if (location.hash === '#/t/class/' + data.id) await tClasses(); else location.hash = '#/t/class/' + data.id; }
};
ACTS['nc-name'] = t => { const f = t.closest('form'); const sec = (f.querySelector('.nc-secs .on') || {}).dataset; f.name.value = f.g.value ? f.g.value + (sec && sec.v ? ' / ' + sec.v : '') : f.name.value; };
ACTS['nc-sec'] = t => { const on = t.classList.contains('on'); t.parentElement.querySelectorAll('button').forEach(b => b.classList.remove('on')); if (!on) t.classList.add('on'); const f = t.closest('form'); if (f.g.value) ACTS['nc-name'](f.g); else if (!on) f.name.value = (f.name.value.split('/')[0].trim() ? f.name.value.split('/')[0].trim() + ' / ' : '') + t.dataset.v; };
ACTS['nc-m'] = t => { const f = t.closest('form'); f.m.value = t.dataset.v; t.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t)); f.querySelectorAll('.nc-p').forEach(p => p.classList.toggle('hide', p.dataset.m !== t.dataset.v)); };
ACTS['t-save-class'] = async f => {
  const name = f.name.value.trim(); if (name.length < 2) return toast('اكتب اسم الصف');
  if (CL.classes.some(c => c.name.trim() === name)) return toast('يوجد صف بنفس الاسم');
  const g = (f.querySelector('[name=gender]:checked') || {}).value || null, m = f.m.value;
  let rows = [];
  if (m === 'paste') rows = parsePaste(f.names.value);
  if (m === 'file') { const file = f.file.files[0]; if (!file) return toast('اختر ملف الأسماء'); try { rows = parseStudents(await readRows(file)); } catch(e){ return toast('تعذّرت قراءة الملف'); } }
  if (g === 'm' || g === 'f') rows.forEach(r => { if (!r.gender) r.gender = g; });
  const btn = f.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'جارٍ الإنشاء…';
  const { data, error } = await sb.from('classes').insert({ teacher_id: T.user.id, name, style: 'mid', gender: g }).select().single();
  if (error) { btn.disabled = false; btn.textContent = 'إنشاء الصف'; return toast(errMsg(error)); }
  let added = 0;
  try { for (let i = 0; i < rows.length; i += 150) { const r = await rpc('add_students', { p_class: data.id, p_rows: rows.slice(i, i + 150) }); added += r.added.length; } } catch(e){ toast(errMsg(e)); }
  if (m === 'link') { try { await rpc('set_self_join', { p_class: data.id, p_on: true }); } catch(e){} }
  closeModals(); CL.open.add(data.id); CL.flash = { cid: data.id, n: added, link: m === 'link' }; CL.tab = 'classes';
  if (NWRET.on) { NWRET.on = false; if (location.hash === '#/t/new') tNew(); else location.hash = '#/t/new'; } else if (location.hash !== '#/t/classes') location.hash = '#/t/classes'; else await tClasses();
};

/* ---- multi-class upload ---- */
ACTS['t-multi-up'] = () => document.getElementById('mxl').click();
ACTS['t-multi-sample'] = async () => { await XL();
  const ws = XLSX.utils.aoa_to_sheet([['الاسم', 'رقم الطالب', 'الصف', 'الهاتف', 'الجنس'], ['سارة العتيبي', '1001', 'السادس / أ', '99999999', 'طالبة'], ['ليان الزامل', '1002', 'السادس / أ', '', 'طالبة'], ['نور الحربي', '2001', 'السادس / ب', '', 'طالب']]);
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'الطلبة'); XLSX.writeFile(wb, 'نموذج-الصفوف.xlsx');
};
function parseMulti(rows){
  if (!rows.length) return [];
  const head = rows[0].map(x => String(x).trim().toLowerCase());
  const isPh = h => /هاتف|جوال|موبايل|phone|mobile|واتس/.test(h), gi = head.findIndex(h => /جنس|gender|النوع/.test(h)), gv = r => gi >= 0 ? String(r[gi] == null ? '' : r[gi]).trim() : '';
  let ni = head.findIndex(h => /اسم|name/.test(h)), ri = head.findIndex(h => !isPh(h) && /رقم|number|\bid\b|\bno\b/.test(h)), ci = head.findIndex(h => /صف|فصل|شعبة|class/.test(h)), pi = head.findIndex(isPh), start = 1;
  if (ni < 0 || ci < 0) { ni = 0; ri = 1; ci = 2; pi = rows[0].length > 3 ? 3 : -1; start = 0; }
  return rows.slice(start).map(r => ({ name: String(r[ni] == null ? '' : r[ni]).trim(), student_no: ri >= 0 ? String(r[ri] == null ? '' : r[ri]).trim() : '', cls: String(r[ci] == null ? '' : r[ci]).trim(), phone: pi >= 0 ? String(r[pi] == null ? '' : r[pi]).trim() : '', gender: gv(r) })).filter(x => x.name && x.cls);
}
ACTS['t-multi-chosen'] = async t => {
  const file = t.files && t.files[0];
  if (!file) return;
  try {
    const list = parseMulti(await readRows(file));
    t.value = '';
    if (!list.length) return toast('لم أجد بيانات. تأكد من الأعمدة: الاسم، رقم الطالب، الصف');
    const g = {};
    list.forEach(x => (g[x.cls] = g[x.cls] || []).push({ name: x.name, student_no: x.student_no, phone: x.phone, gender: x.gender }));
    CK.multi = g;
    CK.mOff = new Set(); CK.mOpen = -1; modal('<div id="mp">' + mpHtml() + '</div>');
  } catch(e){ toast('تعذّرت قراءة الملف'); }
};
/* v524 (Khalid 👍): review before adding: tap a class to open its names, untick a name or a whole class to leave it out */
function mpKeys(){ return Object.keys(CK.multi || {}); }
function mpOn(ci){ const k = mpKeys()[ci]; return (CK.multi[k] || []).filter((_, i) => !CK.mOff.has(ci + ':' + i)).length; }
function mpHtml(){ const ks = mpKeys(), tot = ks.reduce((n, _, ci) => n + mpOn(ci), 0), nc = ks.filter((_, ci) => mpOn(ci)).length;
  return `<h3>معاينة الصفوف</h3><p class="muted" style="margin-bottom:10px">اضغط على الصف عشان تشوف الأسماء، وشيل ✓ عن اللي ما تبي تضيفه.</p>
    <div class="mp-list">${ks.map((k, ci) => { const rows = CK.multi[k], on = mpOn(ci), open = CK.mOpen === ci;
      return `<div class="mp-c${open ? ' open' : ''}${on ? '' : ' off'}"><div class="mp-h"><button class="mp-ck${on ? ' on' : ''}" data-act="mp-all" data-c="${ci}" aria-label="الصف كله">${on ? '✓' : ''}</button><button class="mp-t" data-act="mp-open" data-c="${ci}"><b>${esc(k)}</b><small>${on === rows.length ? rows.length + ' طالب' : on + ' من ' + rows.length}</small><i>‹</i></button></div>
        ${open ? `<div class="mp-n">${rows.map((r, i) => { const off = CK.mOff.has(ci + ':' + i); return `<button class="mp-r${off ? ' off' : ''}" data-act="mp-one" data-c="${ci}" data-i="${i}"><span class="mp-ck${off ? '' : ' on'}">${off ? '' : '✓'}</span><span>${esc(r.name)}</span></button>`; }).join('')}</div>` : ''}</div>`; }).join('')}</div>
    <div class="row" style="margin-top:14px"><button class="btn" data-act="t-multi-confirm" ${tot ? '' : 'disabled'}>${tot ? 'أضف ' + tot + ' طالب في ' + nc + (nc === 1 ? ' صف' : ' صفوف') : 'ما اخترت أحد'}</button><button class="btn soft" data-act="close-modal" style="width:auto">إلغاء</button></div>`; }
function mpDraw(){ const el = document.getElementById('mp'); if (!el) return; const sc = el.querySelector('.mp-list'), y = sc ? sc.scrollTop : 0; el.innerHTML = mpHtml(); const n = el.querySelector('.mp-list'); if (n) n.scrollTop = y; }
ACTS['mp-open'] = t => { const ci = +t.dataset.c; CK.mOpen = CK.mOpen === ci ? -1 : ci; mpDraw(); };
ACTS['mp-one'] = t => { const k = t.dataset.c + ':' + t.dataset.i; if (CK.mOff.has(k)) CK.mOff.delete(k); else CK.mOff.add(k); mpDraw(); };
ACTS['mp-all'] = t => { const ci = +t.dataset.c, rows = CK.multi[mpKeys()[ci]] || [], on = mpOn(ci); rows.forEach((_, i) => { if (on) CK.mOff.add(ci + ':' + i); else CK.mOff.delete(ci + ':' + i); }); mpDraw(); };
ACTS['t-multi-confirm'] = async t => {
  { const ks = mpKeys(), keep = {}; ks.forEach((k, ci) => { const r = CK.multi[k].filter((_, i) => !(CK.mOff && CK.mOff.has(ci + ':' + i))); if (r.length) keep[k] = r; }); CK.multi = keep; CK.mOff = new Set(); }
  t.disabled = true; t.textContent = 'جارٍ الإضافة...';
  try {
    const ex = await sb.from('classes').select('id,name');
    if (ex.error) throw ex.error;
    const byName = {}; ex.data.forEach(c => byName[c.name.trim()] = c.id);
    let added = 0, skipped = 0, made = 0;
    for (const name of Object.keys(CK.multi)) {
      let id = byName[name];
      if (!id) {
        const r = await sb.from('classes').insert({ teacher_id: T.user.id, name, stage: defStage(name), style: 'mid', gender: schG() }).select().single();
        if (r.error) throw r.error;
        id = r.data.id; made++;
      }
      const rows = CK.multi[name];
      for (let i = 0; i < rows.length; i += 150) {
        const r = await rpc('add_students', { p_class: id, p_rows: rows.slice(i, i + 150) });
        added += r.added.length; skipped += r.skipped;
      }
    }
    closeModals();
    toast(`أُنشئ ${made} صف وأُضيف ${added} طالب/ـة` + (skipped ? ` (تخطي ${skipped})` : ''));
    await tClasses();
  } catch(e){ closeModals(); toast(errMsg(e)); }
};

/* ---- class helpers ---- */
async function tClass(id){ CL.tab = 'classes'; CL.cur = id || null; if (id) CL.last = id; if (!id) return location.replace('#/t/classes'); await tClasses(); }
ACTS['t-upload'] = t => { ctx(t); document.getElementById('xl').click(); };
function joinLink(code){ return code ? location.origin + location.pathname + '#/j/' + code : ''; }
ACTS['copy'] = async t => {
  try { await navigator.clipboard.writeText(t.dataset.v); toast('تم النسخ'); }
  catch(e){ copyBox(t.dataset.v); }
};
ACTS['t-self'] = async t => {
  ctx(t);
  try {
    const code = await rpc('set_self_join', { p_class: CK.cls.id, p_on: t.dataset.on === '1' });
    const c = CK.cls, m = t.closest('.cm2'); c.self_join = t.dataset.on === '1'; if (code && typeof code === 'string') c.join_code = code;
    if (m) { m.outerHTML = cmHtml(c); haptic(); return; } /* v254: stay in the sheet, no close/reopen */
    closeModals(); await tClasses();
  } catch(e){ toast(errMsg(e)); }
};
ACTS['t-sample-students'] = async () => { await XL();
  const ws = XLSX.utils.aoa_to_sheet([['الاسم', 'رقم الطالب', 'الهاتف', 'الجنس'], ['سارة العتيبي', '1001', '99999999', 'طالبة'], ['ليان الزامل', '1002', '', 'طالبة']]);
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'الطلبة'); XLSX.writeFile(wb, 'نموذج-الطلبة.xlsx');
};
async function readRows(file){ await XL();
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  return XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' }).filter(r => r.some(c => String(c).trim() !== ''));
}
function parseStudents(rows){
  if (!rows.length) return [];
  const head = rows[0].map(x => String(x).trim().toLowerCase());
  const isPh = h => /هاتف|جوال|موبايل|phone|mobile|واتس/.test(h), gi = head.findIndex(h => /جنس|gender|النوع/.test(h)), gv = r => gi >= 0 ? String(r[gi] == null ? '' : r[gi]).trim() : '';
  let ni = head.findIndex(h => /اسم|name/.test(h)), ri = head.findIndex(h => !isPh(h) && /رقم|number|\bid\b|\bno\b/.test(h)), pi = head.findIndex(isPh), start = 0;
  if (ni >= 0) { start = 1; if (ri < 0) ri = head.length > 1 ? (ni === 0 ? 1 : 0) : -1; }
  else {
    const numeric = i => rows.every(r => /^\d+$/.test(String(r[i] == null ? '' : r[i]).trim()));
    if (rows[0].length > 1 && numeric(0)) { ri = 0; ni = 1; } else { ni = 0; ri = rows[0].length > 1 ? 1 : -1; }
  }
  return rows.slice(start).map(r => ({ name: String(r[ni] == null ? '' : r[ni]).trim(), student_no: ri >= 0 ? String(r[ri] == null ? '' : r[ri]).trim() : '', phone: pi >= 0 ? String(r[pi] == null ? '' : r[pi]).trim() : '', gender: gv(r) })).filter(x => x.name);
}
ACTS['t-xl-chosen'] = async t => {
  const file = t.files && t.files[0];
  if (!file) return;
  try {
    CK.pending = parseStudents(await readRows(file));
    t.value = '';
    if (!CK.pending.length) return toast('لم أجد أسماء في الملف');
    const haveN = new Set(CK.students.map(x => nmKey(x.name))), haveNo = new Set(CK.students.map(x => String(x.student_no || '')).filter(Boolean)), seenN = new Set(), seenNo = new Set();
    let dups = 0, noNo = 0;
    const flags = CK.pending.map(r => { let f = ''; if (haveN.has(nmKey(r.name)) || seenN.has(nmKey(r.name)) || (r.student_no && (haveNo.has(r.student_no) || seenNo.has(r.student_no)))) { f = 'dup'; dups++; } else if (!r.student_no) { f = 'nono'; noNo++; } seenN.add(nmKey(r.name)); if (r.student_no) seenNo.add(r.student_no); return f; });
    modal(`<h3>معاينة الملف</h3><div class="pv-sum"><span class="ok">${CK.pending.length - dups} جديد</span>${dups ? `<span class="dup">${dups} مكرر سيتم تخطيه</span>` : ''}${noNo ? `<span class="nono">${noNo} بدون رقم</span>` : ''}</div>
      <div class="tbl-wrap pv-tbl"><table><thead><tr><th>#</th><th>الاسم</th><th>رقم الطالب</th></tr></thead><tbody>${CK.pending.map((r, i) => `<tr class="${flags[i]}"><td>${i + 1}</td><td>${esc(r.name)}${flags[i] === 'dup' ? ' <small>مكرر</small>' : ''}</td><td>${esc(r.student_no) || '—'}</td></tr>`).join('')}</tbody></table></div>
      <div class="row" style="margin-top:14px"><button class="btn" data-act="t-confirm-upload" ${CK.pending.length - dups ? '' : 'disabled'}>إضافة ${CK.pending.length - dups} طالب</button><button class="btn soft" data-act="close-modal" style="width:auto">إلغاء</button></div>`);
  } catch(e){ toast('تعذّرت قراءة الملف'); }
};
ACTS['t-confirm-upload'] = async t => {
  t.disabled = true; t.textContent = 'جارٍ الإضافة...';
  let added = 0, skipped = 0;
  try {
    for (let i = 0; i < CK.pending.length; i += 150) {
      const r = await rpc('add_students', { p_class: CK.cls.id, p_rows: CK.pending.slice(i, i + 150) });
      added += r.added.length; skipped += r.skipped;
    }
    closeModals();
    toast(`أُضيف ${added}` + (skipped ? ` وتم تخطي ${skipped} مكرر/فارغ` : ''));
    CL.open.add(CK.cls.id); await tClasses();
  } catch(e){ closeModals(); toast(errMsg(e)); }
};
ACTS['t-add-one'] = t => ACTS['t-add-students'](t);
ACTS['t-add-students'] = t => { const c = ctx(t); const m = t.dataset.m || 'paste';
  modal(`<div class="col as" data-cid="${c.id}"><h3>إضافة طلبة · ${esc(c.name)}</h3><div class="tabs as-tabs">${[['paste', 'لصق قائمة'], ['one', 'طالب واحد'], ['file', 'ملف Excel']].map(x => `<button type="button" class="${x[0] === m ? 'on' : ''}" data-act="as-tab" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>
    <form class="col as-p ${m === 'paste' ? '' : 'hide'}" data-m="paste" data-form="t-save-paste"><textarea class="input paste-ta" name="names" rows="8" placeholder="اسم الطالب في كل سطر&#10;ويمكن إضافة الرقم بعد فاصلة:&#10;سارة العتيبي، 1001"></textarea><div class="paste-info"></div><button class="btn" type="submit">إضافة</button></form>
    <form class="col as-p ${m === 'one' ? '' : 'hide'}" data-m="one" data-form="t-save-one"><div class="field"><label for="o-n">الاسم</label><input class="input" id="o-n" name="name"></div>
      <div class="row"><div class="field grow"><label for="o-no">رقم الطالب</label><input class="input" id="o-no" name="no" dir="ltr" inputmode="numeric"></div><div class="field grow"><label for="o-ph">الهاتف (اختياري)</label><input class="input" id="o-ph" name="ph" type="tel" dir="ltr" placeholder="99999999"></div></div>
      <div class="field"><label>الجنس</label>${genderSeg('g', c.gender === 'm' || c.gender === 'f' ? c.gender : '', [['m', 'طالب'], ['f', 'طالبة'], ['', 'غير محدد']])}</div><button class="btn" type="submit">إضافة</button></form>
    <div class="col as-p ${m === 'file' ? '' : 'hide'}" data-m="file"><p class="sub">العمود الأول الاسم، والثاني رقم الطالب، ويمكن إضافة الهاتف والجنس. تشوف معاينة قبل الحفظ.</p><button class="btn" data-act="t-upload">${ic('upload')} اختيار الملف</button><button class="btn soft" data-act="t-sample-students">${ic('download')} تنزيل نموذج</button></div></div>`);
};
ACTS['as-tab'] = t => { const w = t.closest('.as'); t.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t)); w.querySelectorAll('.as-p').forEach(p => p.classList.toggle('hide', p.dataset.m !== t.dataset.v)); };
async function addRows(rows){
  const g = CK.cls.gender; if (g === 'm' || g === 'f') rows.forEach(r => { if (!r.gender) r.gender = g; });
  let added = 0, skipped = 0;
  for (let i = 0; i < rows.length; i += 150) { const r = await rpc('add_students', { p_class: CK.cls.id, p_rows: rows.slice(i, i + 150) }); added += r.added.length; skipped += r.skipped; }
  return { added, skipped };
}
ACTS['t-save-paste'] = async f => {
  const have = new Set(CK.students.map(x => x.name.trim())), rows = parsePaste(f.names.value).filter(r => !have.has(r.name));
  if (!rows.length) return toast('الصق أسماء جديدة أولاً');
  const btn = f.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'جارٍ الإضافة…';
  try { const r = await addRows(rows); closeModals(); toast(`أُضيف ${r.added}` + (r.skipped ? ` وتم تخطي ${r.skipped} مكرر` : '')); CL.open.add(CK.cls.id); await tClasses(); }
  catch(e){ btn.disabled = false; btn.textContent = 'إضافة'; toast(errMsg(e)); }
};
ACTS['t-save-one'] = async f => {
  if (f.name.value.trim().length < 2) return toast('اكتب الاسم');
  try {
    const r = await rpc('add_students', { p_class: CK.cls.id, p_rows: [{ name: f.name.value, student_no: f.no.value, phone: normPhone(f.ph.value), gender: (f.querySelector('[name=g]:checked') || {}).value || '' }] });
    if (!r.added.length) return toast('الرقم موجود مسبقاً في الصف');
    toast('تمت الإضافة، أضف التالي'); f.reset(); f.name.focus(); CL.open.add(CK.cls.id); tClasses();
  } catch(e){ toast(errMsg(e)); }
};
ACTS['t-regen'] = async t => { ctx(t); closeModals();
  if (!await ask('إنشاء رمز جديد؟ سيتوقف الرمز القديم عن العمل.')) return;
  try { await rpc('regenerate_code', { p_student: t.dataset.id }); await tClasses(); toast('تم إنشاء رمز جديد'); } catch(e){ toast(errMsg(e)); }
};
function snack(msg, onUndo, onCommit){
  const old = document.getElementById('snack'); if (old && old._commit) old._commit();
  const el = document.createElement('div'); el.id = 'snack'; el.className = 'snack'; el.setAttribute('role', 'status'); el.innerHTML = `<span>${esc(msg)}</span><button type="button">تراجع</button><i class="snack-bar" aria-hidden="true"></i>`;
  let done = false; const commit = () => { if (done) return; done = true; el.remove(); onCommit(); };
  el._commit = commit;
  el.querySelector('button').onclick = () => { if (done) return; done = true; el.remove(); onUndo(); };
  document.body.appendChild(el); setTimeout(commit, 5000);
}
window.addEventListener('pagehide', () => { const s2 = document.getElementById('snack'); if (s2 && s2._commit) s2._commit(); });
/* v268: deleting a student hides them (rpc teacher_hide_student, sql/keep_results.sql); history stays */
async function hideStu(ids){ for (const id of ids) { const { error } = await sb.rpc('teacher_hide_student', { p_student: id }); if (error) { toast(/teacher_hide_student|PGRST202|function/i.test(error.message || '') ? 'يحتاج تحديث قاعدة البيانات أول' : errMsg(error)); return false; } } return true; }
/* ===== v270 student report (teacher page, WhatsApp/PDF, student «تقريري») — sql/student_report.sql ===== */
const RP = { d: null, id: null, back: null, all: false };
const rpPct = (c, t) => t ? Math.round(c * 100 / t) : 0;
const rpLes = l => l === 'عام' ? 'أسئلة عامة' : l;
function rpLvl(x){ if (x.t < 4) return 'few'; const p = rpPct(x.c, x.t); return p >= 80 ? 'ok' : p >= 50 ? 'mid' : 'bad'; }
const RP_LV = { ok: 'متمكّن', mid: 'جيد', bad: 'يحتاج مراجعة', few: 'قليل' };
function rpTrend(d){ const w = (d.weeks || []).filter(x => x.t >= 3); if (w.length < 2) return null; return rpPct(w[w.length - 1].c, w[w.length - 1].t) - rpPct(w[0].c, w[0].t); }
function rpDate(s, y){ try { return new Date(s + 'T12:00:00').toLocaleDateString('ar-KW-u-nu-latn', y ? { day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'long' }); } catch(e){ return s; } }
/* weekly line: newest on the left (RTL time) */
function rpChart(d, light){
  const w = (d.weeks || []).filter(x => x.t > 0); if (w.length < 2) return '';
  const n = w.length, X = i => n === 1 ? 150 : 285 - i * (270 / (n - 1)), Y = p => 85 - p * .65, pts = w.map((x, i) => [X(i), Y(rpPct(x.c, x.t))]);
  const ln = light ? '#C8102E' : '#FFD60A', grid = light ? '#EEEEF1' : '#2C2C2E', txt = light ? '#16161A' : '#fff', mut = light ? '#6B6B73' : '#8E8E93';
  const last = w[n - 1], first = w[0];
  return `<svg viewBox="0 0 300 100" class="rp2-svg" aria-label="نسبة الإجابات الصحيحة أسبوع بأسبوع">${[20, 52, 85].map(y => `<line x1="0" y1="${y}" x2="300" y2="${y}" stroke="${grid}"/>`).join('')}
    ${light ? `<polygon fill="${ln}" fill-opacity=".08" points="${pts.map(p => p.join(',')).join(' ')} ${pts[n - 1][0]},85 ${pts[0][0]},85"/>` : ''}
    <polyline fill="none" stroke="${ln}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" points="${pts.map(p => p.join(',')).join(' ')}"/>
    ${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i === n - 1 ? 4.5 : 3.5}" fill="${i === n - 1 || !light ? ln : '#fff'}" stroke="${ln}" stroke-width="2"/>`).join('')}
    <text x="${pts[n - 1][0]}" y="${Math.max(11, pts[n - 1][1] - 9)}" fill="${txt}" font-size="11" font-weight="700" text-anchor="middle">${rpPct(last.c, last.t)}%</text>
    <text x="${pts[0][0]}" y="${Math.min(97, pts[0][1] + 16)}" fill="${mut}" font-size="10" text-anchor="middle">${rpPct(first.c, first.t)}%</text></svg>
    <div class="rp2-wk"><span>${rpDate(first.w)}</span><span>هالأسبوع</span></div>`;
}
function rpOpen(id){ RP.back = location.hash; go('#/t/rep/' + id); }
ACTS['s-rep'] = t => { closeModals(); rpOpen(t.dataset.id); };
async function tStuRep(id){
  const back = RP.back && RP.back.indexOf('/rep/') < 0 ? RP.back : '#/t/classes';
  view('تقرير الطالب', '<div class="spin"></div>', 'classes', '', back);
  let d; try { d = await rpc('teacher_student_report2', { p_student: id }); }
  catch(e){ return view('تقرير الطالب', `<p class="sub center">${/PGRST202|teacher_student_report2/.test(e.message || '') ? 'يحتاج تحديث قاعدة البيانات أول' : esc(errMsg(e))}</p>`, 'classes', '', back); }
  RP.d = d; RP.id = id; RP.all = false;
  view('تقرير الطالب', rpHtml(d), 'classes', '', back);
}
function rpHtml(d){
  const acc = rpPct(d.correct, d.total), tr = rpTrend(d), name = fmtStu(d.name || '');
  const hero = `<div class="rp2-hero"><div class="rp2-av">${d.avatar ? avI(d.avatar) : esc((d.name || '?').trim().charAt(0))}</div><b class="rp2-nm">${esc(name)}</b>
    <div class="rp2-pills">${d.cls ? `<span>${esc(d.cls)}</span>` : ''}<span class="g">المستوى ${lvlOf(d.xp || 0).n}</span>${d.streak ? `<span>🔥 ${d.streak} ${d.streak > 2 && d.streak < 11 ? 'أيام' : 'يوم'}</span>` : ''}</div>`;
  if (!d.rounds) return hero + `<div class="rp2-empty">ما لعب جولات رسمية للحين.${d.practice ? `<br><small>تدرّب ${d.practice} ${d.practice > 2 && d.practice < 11 ? 'مرات' : 'مرة'} بدون نقاط.</small>` : ''}</div></div>`;
  const les = d.lessons || [], wr = d.wrong || [], cm = d.comps || [];
  return hero + `<div class="rp2-nums"><div><b>${d.rounds}</b><small>جولة</small></div><div><b>${acc}%</b><small>صح</small></div><div><b>${d.avg_secs != null ? Math.round(d.avg_secs) + 'ث' : '—'}</b><small>السرعة</small></div><div><b>${d.rank || '—'}</b><small>ترتيبه</small></div></div></div>
    ${tr != null ? `<h3 class="rp2-h">هل يتحسن؟</h3><div class="rp2-card"><p class="rp2-say">${tr > 2 ? `إجاباته الصحيحة زادت <b class="up">${tr}%</b> من أول أسبوع.` : tr < -2 ? `إجاباته الصحيحة نزلت <b class="dn">${-tr}%</b> عن أول أسبوع.` : 'مستواه ثابت من أول أسبوع.'}</p>${rpChart(d)}</div>` : ''}
    ${les.length ? `<h3 class="rp2-h">دروسه</h3><div class="rp2-les">${les.map(x => { const k = rpLvl(x); return `<div class="rp2-l k-${k}"><i></i><span class="grow">${esc(rpLes(x.l))}</span><b>${k === 'few' ? 'قليل' : rpPct(x.c, x.t) + '%'}</b></div>`; }).join('')}</div>
      <div class="rp2-key"><span><i class="k-ok"></i>متمكّن</span><span><i class="k-mid"></i>بين بين</span><span><i class="k-bad"></i>يحتاج مراجعة</span></div>` : ''}
    ${wr.length ? `<h3 class="rp2-h">وين يغلط؟</h3><div id="rp2-wr">${rpWrong(wr)}</div>` : ''}
    ${cm.length || d.gone ? `<details class="rp2-det"><summary>التحديات اللي لعبها <span>${cm.length + (d.gone ? 1 : 0)}</span></summary>${cm.map(c => `<div class="rp2-ch"><b>${esc(c.t)}</b><span>${c.p ? (c.r <= 3 ? ['🥇', '🥈', '🥉'][c.r - 1] + ' ' : '') + 'المركز ' + c.r : '—'}</span></div>`).join('')}${d.gone ? `<div class="rp2-ch"><b>تحديات محذوفة</b><span class="gone">نتيجتها محفوظة</span></div>` : ''}</details>` : ''}
    <div class="rp2-bar"><button class="btn" data-act="rp-send">📤 أرسل التقرير</button></div>`;
}
function rpWrong(wr){ const list = RP.all ? wr : wr.slice(0, 3);
  return list.map(w => `<div class="rp2-mis"><q>${esc(w.q)}</q><div class="a">${w.chosen ? `<span class="w">✗ ${esc(w.chosen)}</span>` : '<span class="w">✗ ما جاوب</span>'}<span class="c">✓ ${esc(w.right || '')}</span></div></div>`).join('') +
    (!RP.all && wr.length > 3 ? `<button class="rp2-more" data-act="rp-more">كل أخطائه (${wr.length}) ‹</button>` : ''); }
ACTS['rp-more'] = () => { RP.all = true; const el = document.getElementById('rp2-wr'); if (el && RP.d) el.innerHTML = rpWrong(RP.d.wrong || []); };
ACTS['rp-send'] = () => { if (!RP.d) return; const n = fmtStu(RP.d.name || '');
  modal(`<div class="st1"><div class="st1-h"><b>أرسل تقرير ${esc(n.split(' ')[0])}</b><button class="icon-btn st1-x" data-act="close-modal" aria-label="إغلاق">${ic('x')}</button></div>
    <textarea id="rp-note" class="input rp2-note" rows="2" maxlength="300" placeholder="ملاحظتك (اختياري)">${esc(RP.note || '')}</textarea>
    <div class="st1-opts"><button class="st1-o" data-act="rp-wa"><span class="e">💬</span><b>واتساب</b></button><button class="st1-o" data-act="rp-pdf"><span class="e">📄</span><b>ملف PDF</b></button></div></div>`); };
const rpNote = () => { const el = document.getElementById('rp-note'); if (el) RP.note = el.value.trim(); return RP.note || ''; };
function rpSummary(d){ const acc = rpPct(d.correct, d.total), les = (d.lessons || []).filter(x => x.t >= 4), tr = rpTrend(d);
  const s = les.filter(x => rpLvl(x) === 'ok').map(x => rpLes(x.l)), w = les.filter(x => rpLvl(x) === 'bad').map(x => rpLes(x.l));
  return { acc, tr, s, w }; }
ACTS['rp-wa'] = async () => { const d = RP.d; if (!d) return; const note = rpNote(), m = rpSummary(d);
  let ph = ''; try { const r = await sb.from('students').select('phone').eq('id', RP.id).maybeSingle(); ph = (r.data && r.data.phone || '').replace(/[^0-9]/g, ''); } catch(e){}
  if (ph.length === 8) ph = '965' + ph; else if (ph.startsWith('00')) ph = ph.slice(2);
  const txt = `تقرير ${fmtStu(d.name || '')}${d.cls ? ' · ' + d.cls : ''}\n` +
    `لعب ${d.rounds} جولة، وإجاباته الصحيحة ${m.acc}%` + (m.tr != null && m.tr > 2 ? ` (تحسّن ${m.tr}%)` : '') + `.\n` +
    (m.s.length ? `💪 قوي في: ${m.s.join('، ')}\n` : '') + (m.w.length ? `🎯 يحتاج مراجعة: ${m.w.join('، ')}\n` : '') +
    (note ? `\n${note}\n` : '') + `\n${T.name || ''}`;
  closeModals(); window.open('https://wa.me/' + ph + '?text=' + encodeURIComponent(txt), '_blank'); };
/* PDF v2 (Khalid sample style): red band header, rings per lesson, class average, radar + bars, page 2 summary/progress/mistakes */
const RP_GR = p => p >= 90 ? ['ممتاز', 'ok'] : p >= 80 ? ['جيد جداً', 'ok'] : p >= 65 ? ['جيد', 'mid'] : p >= 50 ? ['مقبول', 'mid'] : ['يحتاج تطوير', 'bad'];
const RP_COL = { ok: '#1E8E4E', mid: '#D9930D', bad: '#C8102E' };
function rpRing(p, k, size, w){ const r = (size - w) / 2, C = 2 * Math.PI * r, f = Math.max(0, Math.min(100, p)) / 100;
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#F0E6D6" stroke-width="${w}"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${RP_COL[k]}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${(C * f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>`; }
function rpRadar(les){ const n = les.length, R = 105, cx = 160, cy = 140, ang = i => -Math.PI / 2 + i * 2 * Math.PI / n, pt = (i, p) => [cx + Math.cos(ang(i)) * R * p / 100, cy + Math.sin(ang(i)) * R * p / 100];
  const poly = f => les.map((x, i) => pt(i, f(x)).map(v => v.toFixed(1)).join(',')).join(' ');
  const grid = [25, 50, 75, 100].map(g => `<polygon points="${les.map((x, i) => pt(i, g).map(v => v.toFixed(1)).join(',')).join(' ')}" fill="${g === 100 ? '#FBF6EC' : 'none'}" stroke="#EADFC8" stroke-width="1"/>`).join('') + les.map((x, i) => `<line x1="${cx}" y1="${cy}" x2="${pt(i, 100)[0].toFixed(1)}" y2="${pt(i, 100)[1].toFixed(1)}" stroke="#EADFC8"/>`).join('');
  const me = les.map((x, i) => pt(i, rpPct(x.c, x.t)));
  const svg = `<svg viewBox="0 0 320 280" width="320" height="280">${grid}
    ${les.some(x => x.ca != null) ? `<polygon points="${poly(x => x.ca || 0)}" fill="none" stroke="#3B2A1A" stroke-width="1.6" stroke-dasharray="5 4"/>` : ''}
    <polygon points="${poly(x => rpPct(x.c, x.t))}" fill="#C8102E" fill-opacity=".22" stroke="#C8102E" stroke-width="2.4" stroke-linejoin="round"/>
    ${me.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" fill="#C8102E"/>`).join('')}</svg>`;
  const lbl = les.map((x, i) => { const p = pt(i, 122), a = Math.cos(ang(i)); return `<span class="rp4-rl" style="top:${(p[1] - 9).toFixed(0)}px;${Math.abs(a) < .2 ? `left:${(p[0] - 70).toFixed(0)}px;width:140px;text-align:center` : a > 0 ? `left:${(p[0] - 6).toFixed(0)}px;text-align:left` : `right:${(320 - p[0] - 6).toFixed(0)}px;text-align:right`}">${esc(rpLes(x.l))}</span>`; }).join('');
  return `<div class="rp4-radar">${svg}${lbl}</div>`; }
function rpPdfHtml(d, note){
  const m = rpSummary(d), les = (d.lessons || []).filter(x => x.t >= 3), today = new Date().toISOString().slice(0, 10), subj = SG('prof_subject').split('|').filter(Boolean)[0] || '';
  const name = fmtStu(d.name || ''), ini = (d.name || '?').trim().charAt(0), acc = m.acc, g0 = RP_GR(acc), ca = d.cls_acc;
  const head = `<div class="rp4-hd"><img src="icon-192.png?i=11" alt=""><div class="grow"><h1>تقرير أداء الطالب</h1><small>تحدي الستين${d.cls ? ' · الصف ' + esc(d.cls) : ''}${subj ? ' · ' + esc(subj) : ''}</small></div><span class="rp4-dt">${rpDate(today, 1)}</span></div>`;
  const foot = n => `<div class="rp4-ft"><span>${esc(d.school || 'تحدي الستين')}${d.teacher ? ' · المعلم: ' + esc(d.teacher) : ''}</span><span>${n} / 2</span></div>`;
  const diff = (a, b) => b == null ? '' : a >= b ? ` · <b class="g">أعلى بـ ${a - b}</b>` : ` · <b class="r">أقل بـ ${b - a}</b>`;
  const top = les.slice(0, 3), bars = les.slice(0, 8);
  const p1 = `<div class="rp4-pg">${head}<div class="rp4-bd">
    <div class="rp4-card rp4-who"><span class="rp4-ini">${esc(ini)}</span><div class="grow"><b>${esc(name)}</b><small>${[d.cls ? 'الصف ' + d.cls : '', d.from ? 'من ' + rpDate(d.from) + ' إلى ' + rpDate(d.to, 1) : ''].filter(Boolean).map(esc).join(' · ')}</small></div>
      <div class="rp4-ring big">${rpRing(acc, g0[1], 110, 14)}<span><b>${acc}%</b><small>نسبة الصح</small></span></div></div>
    <div class="rp4-kpi">
      <div class="rp4-card"><b>${d.rounds}</b><small>جولة رسمية</small></div>
      <div class="rp4-card"><b style="color:${RP_COL[g0[1]]}">${acc}%</b><small>نسبة الصح${ca != null ? ' · الصف ' + ca + '%' : ''}</small></div>
      <div class="rp4-card"><b>${d.avg_secs != null ? Math.max(1, Math.round(d.avg_secs)) + ' ث' : '—'}</b><small>متوسط سرعة الإجابة</small></div>
      <div class="rp4-card"><b>${d.rank || '—'}</b><small>الترتيب${d.of ? ' من ' + d.of : ''}</small></div></div>
    ${top.length ? `<h2>الدروس الأساسية</h2><div class="rp4-tops n${top.length}">${top.map(x => { const p = rpPct(x.c, x.t), g = RP_GR(p); return `<div class="rp4-card rp4-top"><b class="t">${esc(rpLes(x.l))}</b>
      <div class="rp4-ring">${rpRing(p, g[1], 120, 15)}<span><b>${p}%</b><small>${x.t} سؤال</small></span></div>
      <b class="rp4-gr" style="color:${RP_COL[g[1]]}">${g[0]}</b><small>${x.ca != null ? 'متوسط الصف ' + x.ca + '%' + diff(p, x.ca) : '&nbsp;'}</small></div>`; }).join('')}</div>` : ''}
    ${bars.length >= 2 ? `<h2>الأداء حسب الدرس</h2><div class="rp4-two${bars.length >= 3 ? '' : ' one'}">
      ${bars.length >= 3 ? `<div class="rp4-card">${rpRadar(bars)}<div class="rp4-leg"><span><i style="background:#C8102E"></i>الطالب</span><span><i style="background:#3B2A1A"></i>متوسط الصف</span></div></div>` : ''}
      <div class="rp4-card rp4-bars">${bars.map(x => { const p = rpPct(x.c, x.t), g = RP_GR(p); return `<div class="rp4-br"><span class="n">${esc(rpLes(x.l))}</span><div class="tr"><i style="width:${Math.max(4, p)}%;background:${RP_COL[g[1]]}"></i>${x.ca != null ? `<u style="right:${x.ca}%"></u>` : ''}</div><b class="p">${p}%</b></div>`; }).join('')}
        <div class="rp4-ax"><span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span></div>
        <div class="rp4-leg"><span><i style="background:${RP_COL.ok}"></i>80% فأكثر</span><span><i style="background:${RP_COL.mid}"></i>50–79%</span><span><i style="background:${RP_COL.bad}"></i>أقل من 50%</span><span><i class="ln"></i>متوسط الصف</span></div></div></div>` : ''}
  </div>${foot(1)}</div>`;
  const wr = (d.wrong || []).slice(0, 10), recs = [];
  m.w.forEach(x => recs.push(`مراجعة درس ${x} والتدرّب على أسئلته.`));
  if (d.avg_secs != null && d.avg_secs < 4 && acc < 60) recs.push('التأني في قراءة الخيارات قبل الإجابة.');
  if (m.tr != null && m.tr < -2) recs.push('مستواه نزل مؤخراً، يحتاج تشجيع ومتابعة.');
  if (!recs.length) recs.push(acc >= 85 ? 'مستوى ممتاز، نشجعه على الاستمرار.' : 'الاستمرار على الجولة اليومية يرفع المستوى.');
  const p2 = `<div class="rp4-pg">${head}<div class="rp4-bd">
    <h2>الخلاصة والتوصيات</h2><div class="rp4-two eq"><div class="rp4-card rp4-chips">${m.s.map(x => `<span class="g">💪 ${esc(x)} ${rpPct(les.find(y => rpLes(y.l) === x).c, les.find(y => rpLes(y.l) === x).t)}%</span>`).join('')}${m.w.map(x => `<span class="r">⚠️ ${esc(x)} ${rpPct(les.find(y => rpLes(y.l) === x).c, les.find(y => rpLes(y.l) === x).t)}%</span>`).join('')}${!m.s.length && !m.w.length ? '<small>تتضح نقاط القوة والضعف مع جولات أكثر.</small>' : ''}</div>
      <div class="rp4-card rp4-recs">${recs.map(x => `<div>• ${esc(x)}</div>`).join('')}</div></div>
    ${(d.weeks || []).filter(x => x.t > 0).length >= 2 ? `<h2>التقدم أسبوع بأسبوع</h2><div class="rp4-card">${m.tr != null ? `<p class="rp4-say">${m.tr > 2 ? `نسبة الصح زادت <b class="g">${m.tr}%</b> من أول أسبوع.` : m.tr < -2 ? `نسبة الصح نزلت <b class="r">${-m.tr}%</b> عن أول أسبوع.` : 'مستواه ثابت من أول أسبوع.'}</p>` : ''}${rpChart(d, 1)}</div>` : ''}
    ${wr.length ? `<h2>أسئلة أخطأ فيها: ${(d.wrong || []).length}</h2><div class="rp4-wr"><div class="rp4-wh"><span>الدرس</span><span>السؤال</span><span>إجابته</span><span>الإجابة الصحيحة</span></div>
      ${wr.map(w => `<div class="rp4-card rp4-wrow"><span class="l">${esc(rpLes(w.l || ''))}</span><span class="q">${esc(w.q)}</span><span class="x">${w.chosen ? esc(w.chosen) : 'ما جاوب'}</span><span class="c">${esc(w.right || '')}</span></div>`).join('')}</div>` : ''}
    ${note ? `<h2>ملاحظة المعلم</h2><div class="rp4-card rp4-note">${esc(note)}</div>` : ''}
    <div class="rp4-sig"><div>توقيع المعلم</div><div>توقيع ولي الأمر</div></div>
  </div>${foot(2)}</div>`;
  return p1 + p2;
}
/* html2canvas draws inline SVG badly: swap each chart for an <img> of itself */
function rpSvgImg(root){ root.querySelectorAll('svg').forEach(sv => { const c = sv.cloneNode(true), w = sv.getAttribute('width'), h = sv.getAttribute('height'); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('font-family', 'Arial, sans-serif');
  if (!w) { c.setAttribute('width', '600'); c.setAttribute('height', '200'); }
  const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(c.outerHTML); im.style.cssText = w ? `display:block;width:${w}px;height:${h}px;flex:none` : 'display:block;width:100%;height:auto'; sv.replaceWith(im); }); }
ACTS['rp-pdf'] = async t => { const d = RP.d; if (!d) return; const note = rpNote(); t.disabled = true; toast('جاري تجهيز الملف…');
  const host = document.createElement('div'); host.className = 'rp-pdf-host';
  const page = document.createElement('div'); page.className = 'rp4'; page.dir = 'rtl'; page.innerHTML = rpPdfHtml(d, note);
  host.appendChild(page); document.body.appendChild(host); rpSvgImg(page); rpSplitWords(page);
  const file = 'تقرير-' + String(d.name || 'طالب').replace(/[\\/:*?"<>|]/g, '-') + '.pdf';
  try {
    await loadScript(H2P); try { await document.fonts.ready; } catch(e){}
    await Promise.all([...page.querySelectorAll('img')].map(i => i.decode ? i.decode().catch(() => {}) : 0));
    const _sy = window.scrollY; window.scrollTo(0, 0);
    const w = html2pdf().set({ margin: 0, filename: file, image: { type: 'jpeg', quality: 0.96 }, html2canvas: { scale: 2, scrollX: 0, scrollY: 0, useCORS: true, backgroundColor: '#ffffff' }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }, pagebreak: { mode: [] } }).from(page);
    const blob = await w.outputPdf('blob'), f = new File([blob], file, { type: 'application/pdf' }); window.scrollTo(0, _sy);
    closeModals();
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: file }); } catch(e){} }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); toast('تم تنزيل التقرير'); }
  } catch(e){ toast('ما قدرنا نجهز الملف، جرّب مرة ثانية'); }
  finally { host.remove(); t.disabled = false; }
};
/* student: «تقريري» in «أنا» */
/* v479 (Khalid): a student with several teachers picks which subject's report to see, in place */
const repLbl = x => { const t = x && x.competition && x.competition.title, i = t ? t.lastIndexOf('·') : -1; return (i >= 0 ? t.slice(i + 1).trim() : '') || (x && x.class && x.class.name) || 'مادة'; };
async function repSubj(){
  const h = S.home, ps = profSame(h.student.name); if (ps.length < 2) return [];
  S.repH = S.repH || {}; S.repH[S.token] = h;
  await Promise.all(ps.filter(p => !S.repH[p.token]).map(p => rpc('student_home', { p_token: p.token }).then(x => { S.repH[p.token] = x; }).catch(() => {})));
  const a = ps.filter(p => S.repH[p.token]).map(p => ({ tok: p.token, l: repLbl(S.repH[p.token]) }));
  a.sort((x, y) => (y.tok === S.token) - (x.tok === S.token));
  return a.length > 1 ? a : [];
}
ACTS['s-rep-me'] = async t => { if (!S.home) return;
  const pick = t && t.dataset && t.dataset.tok, tok = pick && profs().some(p => p.token === pick) ? pick : S.token;
  const old = document.querySelector('.s-tabpg .rp2-body');
  if (pick && old) { old.classList.add('ld'); document.querySelectorAll('.rp2-subj button').forEach(b => b.classList.toggle('on', b.dataset.tok === tok)); }
  else sPage('me', '<div class="s-pgc"><div class="spin"></div></div>');
  let d, subs; try { [d, subs] = await Promise.all([rpc('student_my_report', { p_token: tok }), repSubj().catch(() => [])]); } catch(e){ toast(errMsg(e)); if (pick && old) { old.classList.remove('ld'); return; } return ACTS['s-tab']({ dataset: { t: 'me' } }); }
  if (S.tab !== 'me') return;
  const bar = subs.length ? '<div class="rp2-subj">' + subs.map(x => '<button class="' + (x.tok === tok ? 'on' : '') + '" data-act="s-rep-me" data-tok="' + esc(x.tok) + '">' + esc(x.l) + '</button>').join('') + '</div>' : '';
  const les = (d.lessons || []).filter(x => x.t >= 4), s = les.filter(x => rpLvl(x) === 'ok'), w = les.filter(x => rpLvl(x) !== 'ok' && rpLvl(x) !== 'few').sort((a, b) => a.c / a.t - b.c / b.t).slice(0, 4), tr = rpTrend(d);
  const c = document.querySelector('.s-tabpg .s-pgc'); if (!c) return;
  c.innerHTML = `<div class="rp2-top"><button class="icon-btn s-back" data-act="s-tab" data-t="me" aria-label="رجوع">${ic('back')}</button><h3>📊 تقريري</h3></div>${bar}<div class="rp2-body">
    <div class="rp2-hero"><div class="rp2-nums n3"><div><b>${d.rounds}</b><small>جولة</small></div><div><b>${rpPct(d.correct, d.total)}%</b><small>صح</small></div><div><b>${tr != null && tr > 0 ? '↑' + tr + '%' : lvlOf(d.xp || 0).n}</b><small>${tr != null && tr > 0 ? 'تحسّنت' : 'مستواك'}</small></div></div></div>
    ${!d.rounds ? '<div class="rp2-empty">العب جولات، وتقريرك يطلع هني.</div>' : `
    <h3 class="rp2-h">💪 دروسك القوية</h3>${s.length ? `<div class="rp2-chips">${s.map(x => `<span class="k-ok">${esc(rpLes(x.l))}</span>`).join('')}</div>` : '<p class="rp2-mut">تطلع هني لما تجاوب صح في درس أكثر من مرة.</p>'}
    <h3 class="rp2-h">🎯 تحتاج تدريب</h3>${w.length ? `<div class="rp2-chips">${w.map(x => `<span class="k-w">${esc(rpLes(x.l))}</span>`).join('')}</div>` : '<p class="rp2-mut">ما فيه دروس ضعيفة، كفو! 👏</p>'}
    ${tok === S.token ? '<button class="btn soft rp2-prac" data-act="s-start" data-kind="practice">🔁 تدرّب بدون نقاط</button>' : ''}`}
    <p class="rp2-note2">كل أسبوع تشوف هني كيف تتحسّن. التدريب ما يأثر على نقاطك.</p></div>`;
};
async function tHidden(){
  view('الطلاب المحذوفين', '<div class="spin"></div>', 'settings', '', '#/t/sset');
  let d = []; try { d = await rpc('teacher_hidden_students'); } catch(e){ return view('الطلاب المحذوفين', `<p class="sub center">${esc(errMsg(e))}</p>`, 'settings', '', '#/t/sset'); }
  view('الطلاب المحذوفين', d.length ? sGrp('', d.map(x => `<div class="set-row"><span class="grow"><b>${esc(x.name)}</b><small class="sub" style="display:block">${esc(x.cls || 'صف محذوف')} · ${x.rounds} جولة</small></span><button class="btn sm soft" data-act="hs-back" data-id="${x.id}">رجّعه</button><button class="btn sm soft dng-t" data-act="hs-purge" data-id="${x.id}" data-n="${esc(x.name)}" aria-label="حذف نهائي">${ic('trash')}</button></div>`), 'نتائجهم محفوظة وتنحسب في تقاريرهم. «رجّعه» يرجّعه لصفه بنفس نقاطه.')
    : `<div class="cl-empty sm"><b>ما فيه طلاب محذوفين</b><small>لما تحذف طالب يطلع هنا، ونتائجه تبقى محفوظة.</small></div>`, 'settings', '', '#/t/sset');
}
ACTS['hs-back'] = async t => { try { await rpc('teacher_restore_student', { p_student: t.dataset.id }); toast('رجع لصفه ✓'); CL.loaded = false; tHidden(); } catch(e){ toast(/class_gone/.test(e.message || '') ? 'صفه انحذف، ما نقدر نرجعه' : errMsg(e)); } };
ACTS['hs-purge'] = async t => { if (!await ask('تنحذف نتائجه كلها، وما ترجع.', { title: `حذف ${t.dataset.n} نهائياً؟`, ok: 'حذف', cancel: 'لا', danger: true })) return;
  try { await rpc('teacher_purge_student', { p_student: t.dataset.id }); toast('انحذف'); tHidden(); } catch(e){ toast(errMsg(e)); } };
ACTS['t-del-student'] = async t => { const c = ctx(t); closeModals();
  const arr = CL.students[c.id] || [], st0 = arr.find(x => x.id === t.dataset.id); if (!st0) return;
  if (!await hideStu([st0.id])) return;
  const i = arr.findIndex(x => x.id === st0.id); if (i >= 0) arr.splice(i, 1);
  renderClasses();
  /* v577 (Khalid): no confirm dialog, a 5-second «تراجع» instead */
  undoToast('تم حذف ' + st0.name, async () => { try { await rpc('teacher_restore_student', { p_student: st0.id }); arr.splice(Math.min(i, arr.length), 0, st0); renderClasses(); toast('رجع ' + st0.name + ' ✓'); } catch(e){ toast(/class_gone/.test(e.message || '') ? 'صفه انحذف، ما نقدر نرجعه' : errMsg(e)); } });
};
function undoToast(msg, fn){ document.querySelectorAll('.utoast').forEach(e => e.remove());
  const el = document.createElement('div'); el.className = 'utoast'; el.innerHTML = '<span></span><button type="button">تراجع</button>'; el.firstChild.textContent = msg;
  const done = () => { clearTimeout(tm); el.classList.add('out'); setTimeout(() => el.remove(), 250); };
  const tm = setTimeout(done, 5000); el.querySelector('button').onclick = () => { done(); fn(); };
  document.body.appendChild(el); }
ACTS['t-export-codes'] = async t => { ctx(t); await XL();
  const rows = [['الاسم', 'رقم الطالب', 'الهاتف', 'الرمز']].concat(CK.students.map(s => [s.name, s.student_no, s.phone || '', s.code]));
  const ws = XLSX.utils.aoa_to_sheet(rows), wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'الرموز');
  XLSX.writeFile(wb, 'رموز-' + CK.cls.name.replace(/[\\/:*?"<>|]/g, '-') + '.xlsx');
};
const QRJS = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';
const XLSXJS = 'vendor/xlsx-0.18.5.full.min.js?v=555';
const XL = () => loadJs(XLSXJS, 'XLSX').catch(() => { throw new Error('تعذر تحميل أداة Excel، تأكد من الاتصال'); });
function loadJs(src, g){ return new Promise((ok, no) => { if (window[g]) return ok(); const sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); }); }
function qrSvg(text){ try { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 3, margin: 0, scalable: true }); } catch(e){ return ''; } }
ACTS['t-print-codes'] = async t => { ctx(t);
  const url = location.origin + location.pathname;
  let qr = false; try { await loadJs(QRJS, 'qrcode'); qr = !!window.qrcode; } catch(e){}
  document.getElementById('print-area').innerHTML = `<h2 style="text-align:center;margin:0 0 10px">${esc(CK.cls.name)} — رموز الدخول إلى «تحدي الستين»</h2><p style="text-align:center;direction:ltr;margin:0 0 12px">${esc(url)}</p>` +
    `<div class="pcards">${CK.students.map(s => `<div class="pcard${qr ? ' qr' : ''}">${qr ? `<div class="pq">${qrSvg(url + '#/c/' + s.code)}</div>` : ''}<div><b>${esc(s.name)}</b><div class="pc">${esc(s.code)}</div><small>${esc(s.student_no)}</small></div></div>`).join('')}</div>` + (qr ? '<p style="text-align:center;font-size:12px;margin-top:10px">امسح الرمز بكاميرا الجوال للدخول مباشرة، أو اكتب الرمز في الموقع.</p>' : '');
  /* v252: iPhone app can't open the print dialog, so show the cards first; print / share from there */
  const w = document.createElement('div'); w.className = 'pcv'; w.innerHTML = `<div class="pcv-bar"><button class="btn sm soft" data-x>إغلاق</button><b>بطاقات الدخول</b><button class="btn sm" data-p>🖨️ طباعة</button></div><p class="pcv-t">بطاقة لكل طالب فيها اسمه ورمزه وQR. تطبعها وتوزعها، والطالب يمسح الـQR بالجوال ويدخل على طول بدون ما يكتب شي.</p><div class="pcv-in">${document.getElementById('print-area').innerHTML}</div>`;
  w.querySelector('[data-x]').onclick = () => w.remove();
  w.querySelector('[data-p]').onclick = () => { try { window.print(); } catch(e){} setTimeout(() => { if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) toast('إذا ما طلعت الطباعة: افتح الموقع من Safari واطبع من هناك'); }, 1200); };
  closeModals(); document.body.appendChild(w);
};

/* ---- competitions (one place, many classes) ---- */
const CC = { sel: new Set(), qtypes: [], subject: 'عام' };
function compGroups(){
  const g = {};
  (CL.allComps || []).forEach(c => { (g[c.group_id] = g[c.group_id] || []).push(c); });
  return Object.values(g);
}
function compsPanel(){
  if (T.compEdit) return compForm();
  /* v119: active challenges live on the home page; this page is only the past ones */
  return cpPast() || '<div class="h-empty"><div class="h-em">🏆</div><b>ما فيه تحديات سابقة</b><small>لما ينتهي تحدي، يطلع هنا مع نتائجه</small></div>';
}
function cpPast(){
  const by = {}, order = []; (CL.past || []).forEach(k => { if (!by[k.group_id]) { by[k.group_id] = []; order.push(k.group_id); } by[k.group_id].push(k); });
  if (!order.length) return '';
  CP.sel = null;
  return `<div class="cp-past"><div class="qsubs">${order.map(gid => { const g = by[gid], c = g[0];
    return `<div class="cpp-row" data-g="${esc(gid)}"><span class="cpp-ck" aria-hidden="true"></span><a class="qsub" draggable="false" href="#/t/results/${c.class_id}/${c.id}"><span class="qsub-ic" style="--c:#8E8E93">${ic('trophy')}</span><span class="grow"><b>${esc(c.title)}</b><small>${esc(fmtDate(c.start_date))} ← ${esc(fmtDate(c.end_date))} · ${g.map(x => esc((CL.byId[x.class_id] || {}).name || '')).filter(Boolean).join('، ')}</small></span><span class="set-chev cpp-chev">${ic('back')}</span></a><button class="cpp-del" data-act="cp-del-past" data-g="${esc(gid)}" aria-label="حذف نهائي">${ic('trash')}</button></div>`; }).join('')}</div></div>`;
}
/* v649 (Khalid): long-press a past challenge to start selecting; keep the finger down and slide over rows to toggle each one
   (sliding back over a row unselects it); tap toggles while selecting. Bar: select all / clear all / delete. */
const CP = { sel: null, drag: null, lp: null, until: 0 };
function cpSelUi(){ const box = document.querySelector('.cp-past'); if (!box) return; const rows = [].slice.call(box.querySelectorAll('.cpp-row'));
  box.classList.toggle('sel', !!CP.sel); rows.forEach(r => r.classList.toggle('on', !!CP.sel && CP.sel.has(r.dataset.g)));
  let bar = box.querySelector('.cpp-bar'); if (!CP.sel) { if (bar) bar.remove(); return; }
  if (!bar) { bar = document.createElement('div'); bar.className = 'cpp-bar'; box.appendChild(bar); }
  const n = CP.sel.size, all = n === rows.length;
  bar.innerHTML = `<div class="cpp-b1"><button class="link" data-act="cpp-x">تم</button><b>${n ? 'تم تحديد ' + n : 'حدد التحديات'}</b><button class="link" data-act="cpp-all">${all ? 'إلغاء الكل' : 'تحديد الكل'}</button></div><button class="btn danger" data-act="cpp-del" ${n ? '' : 'disabled'}>${ic('trash')} حذف${n ? ' (' + n + ')' : ''}</button>`; }
function cpToggle(r){ if (!r || !CP.sel) return; const g = r.dataset.g; CP.sel.has(g) ? CP.sel.delete(g) : CP.sel.add(g); FX.tick && FX.tick(false); cpSelUi(); }
document.addEventListener('pointerdown', e => { const r = e.target.closest && e.target.closest('.cp-past .cpp-row'); if (!r || e.target.closest('.cpp-bar')) return;
  clearTimeout(CP.lp && CP.lp.t); CP.lp = { x: e.clientX, y: e.clientY, t: setTimeout(() => { CP.lp = null; if (!r.isConnected) return;
    if (!CP.sel) CP.sel = new Set(); CP.sel.add(r.dataset.g); CP.drag = { last: r }; CP.until = Date.now() + 800; haptic(); cpSelUi(); }, 430) }; });
document.addEventListener('pointermove', e => {
  if (CP.lp && Math.hypot(e.clientX - CP.lp.x, e.clientY - CP.lp.y) > 10) { clearTimeout(CP.lp.t); CP.lp = null; }
  if (!CP.drag) return; const el = document.elementFromPoint(e.clientX, e.clientY), r = el && el.closest('.cp-past .cpp-row');
  if (r && r !== CP.drag.last) { CP.drag.last = r; cpToggle(r); } });
const cpUp = () => { if (CP.lp) { clearTimeout(CP.lp.t); CP.lp = null; } if (CP.drag) { CP.drag = null; CP.until = Date.now() + 400; } };
document.addEventListener('pointerup', cpUp); document.addEventListener('pointercancel', cpUp);
document.addEventListener('touchmove', e => { if (CP.drag) e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.cp-past .cpp-row')) e.preventDefault(); });
document.addEventListener('click', e => { const r = e.target.closest && e.target.closest('.cp-past .cpp-row'); if (!r || e.target.closest('.cpp-bar')) return;
  if (Date.now() < CP.until) { e.preventDefault(); e.stopPropagation(); return; }
  if (CP.sel) { e.preventDefault(); e.stopPropagation(); cpToggle(r); } }, true);
ACTS['cpp-x'] = () => { CP.sel = null; cpSelUi(); };
ACTS['cpp-all'] = () => { const rows = [].slice.call(document.querySelectorAll('.cp-past .cpp-row')); if (!CP.sel) return; CP.sel = CP.sel.size === rows.length ? new Set() : new Set(rows.map(r => r.dataset.g)); cpSelUi(); };
ACTS['cpp-del'] = async () => { const ids = CP.sel ? [...CP.sel] : []; if (!ids.length) return;
  if (!await ask('تختفي من القائمة. نقاط الطلاب ومستوياتهم وتقاريرهم تبقى.', { title: ids.length === 1 ? 'حذف التحدي؟' : `حذف ${ids.length} تحديات؟`, danger: true, ok: 'حذف', cancel: 'لا' })) return;
  const { error } = await sb.from('competitions').delete().in('group_id', ids).eq('status', 'finished'); if (error) return toast(errMsg(error));
  NT.items = NT.items.filter(x => ids.indexOf(String(x.k).slice(2)) < 0 || String(x.k).indexOf('e:') !== 0);
  Object.keys(PCACHE).forEach(h => { if (h.indexOf('#/t/results') === 0) delete PCACHE[h]; });
  CP.sel = null; toast(ids.length === 1 ? 'انحذف التحدي' : `انحذفت ${ids.length} تحديات`); await tClasses(); };
ACTS['cp-del-past'] = async t => {
  const gid = t.dataset.g, k = (CL.past || []).find(x => x.group_id === gid); if (!k) return;
  if (!await ask('يختفي من القائمة. نقاط الطلاب ومستوياتهم وتقاريرهم تبقى.', { title: `حذف «${k.title.split('·').pop().trim()}»؟`, danger: true, ok: 'حذف', cancel: 'لا' })) return;
  const { error } = await sb.from('competitions').delete().eq('group_id', gid).eq('status', 'finished'); if (!error) NT.items = NT.items.filter(x => x.k !== 'e:' + gid);
  if (error) return toast(errMsg(error));
  Object.keys(PCACHE).forEach(h => { if (h.indexOf('#/t/results') === 0) delete PCACHE[h]; });
  toast('انحذف التحدي نهائياً'); await tClasses();
};
ACTS['cp-pause'] = async t => {
  if (!await ask('الطلاب ما يلعبون لين تستأنفه، والنقاط تبقى.', { title: 'إيقاف التحدي؟', ok: 'إيقاف', cancel: 'لا', danger: false})) return;
  const { error } = await sb.from('competitions').update({ paused_at: new Date().toISOString() }).eq('group_id', t.dataset.g).eq('status', 'active');
  if (error) return toast(errMsg(error)); toast('وقّفنا التحدي'); await tClasses();
};
ACTS['cp-resume'] = async t => {
  const ks = (CL.allComps || []).filter(k => k.group_id === t.dataset.g); if (!ks.length) return;
  const today = todayKW();
  try {
    for (const k of ks) {
      const from = String(k.paused_at || '').slice(0, 10) || today, d = Math.max(0, cfDays(from, today));
      const u = { paused_at: null };
      if (d) { if (k.start_date > from) u.start_date = addDays(k.start_date, d); u.points_end_date = addDays(k.points_end_date, d); u.end_date = addDays(k.end_date, d); }
      const { error } = await sb.from('competitions').update(u).eq('id', k.id); if (error) throw error;
    }
    toast('رجع التحدي، والمواعيد تأخرت بعدد أيام الإيقاف'); await tClasses();
  } catch(e){ toast(errMsg(e)); }
};
ACTS['t-remind'] = t => {
  const s = (T.homeStats || []).find(x => x.c.id === t.dataset.c); if (!s) return;
  const left = s.rs.filter(r => !r.played_today).map(r => r.name);
  const msg = `تذكير من «تحدي الستين» ⏱️\nجولة اليوم ما زالت مفتوحة لصف ${s.c.name} حتى منتصف الليل.\nلم يلعب بعد (${left.length}): ${left.join('، ')}\nادخلوا من هنا: ${location.origin + location.pathname}`;
  open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
};
ACTS['cp-new'] = async () => {
  if (!CL.classes.length) return toast('أضف صفاً أولاً');
  await loadCurricula().catch(() => {});
  T.compEdit = 'new'; CC.sel = new Set(CL.classes.filter(c => !CL.comps[c.id]).map(c => c.id));
  const st = T.settings || {}; CC.qtypes = (st.qtypes || ['curriculum', 'general', 'quick']).slice(); CC.diff = st.difficulty || 'normal'; CC.cu = ''; CC.lessons = []; CC.cus = null; CC.gsel = null; CC.style = (CL.classes.find(c => CC.sel.has(c.id)) || CL.classes[0]).style || 'mid';
  renderClasses();
};
ACTS['cp-edit'] = async t => {
  await loadCurricula().catch(() => {});
  T.compEdit = t.dataset.g;
  const g = CL.allComps.filter(c => c.group_id === T.compEdit);
  CC.sel = new Set(g.map(c => c.class_id));
  const first = CL.byId[g[0].class_id] || {}; CC.qtypes = (g[0].qtypes || first.qtypes || ['curriculum', 'general', 'quick']).slice(); CC.diff = g[0].difficulty || 'normal'; CC.cu = g[0].curriculum_id || ''; CC.lessons = (g[0].lessons || []).slice(); CC.style = first.style || 'mid'; if (CC.cu && !CC.qtypes.includes('curriculum')) CC.qtypes = ['curriculum'].concat(CC.qtypes);
  CC.cus = g[0].curricula && g[0].curricula.length ? g[0].curricula.slice() : CC.cu ? [CC.cu] : []; CC.gsel = CC.qtypes.filter(x => x !== 'curriculum');
  await qCounts().catch(() => {});
  renderClasses();
};
ACTS['cp-cancel'] = () => { T.compEdit = null; if (location.hash.indexOf('#/t/ch/') === 0) return renderClasses(); if (location.hash.indexOf('#/t/new') === 0) return go('#/t/home'); renderClasses(); };
ACTS['cp-end'] = async t => {
  if (!await ask('النتائج تبقى في «التحديات السابقة».', { title: 'إنهاء التحدي؟', ok: 'إنهاء', cancel: 'لا', danger: true})) return;
  if (SG('msg_auto')) { const ks = (CL.allComps || []).filter(k => k.group_id === t.dataset.g); for (const k of ks) { try { const rs = await rpc('teacher_class_results', { p_class: k.class_id }); await autoPraise(k.class_id, k.id, rs.map(r => Object.assign({ cls: (CL.byId[k.class_id] || {}).name || '' }, r))); } catch(e){} } }
  const { error } = await sb.from('competitions').update({ status: 'finished' }).eq('group_id', t.dataset.g);
  if (error) return toast(errMsg(error)); await tClasses();
};
const CF_STYLES = [['kids', 'مرح', 'ابتدائي'], ['mid', 'مرح قليلاً', 'متوسط'], ['uni', 'هادئ', 'ثانوي']];
function compForm(){
  const isNew = T.compEdit === 'new', t = todayKW();
  const g = isNew ? null : CL.allComps.find(c => c.group_id === T.compEdit);
  const v = g || Object.assign({ title: cfAutoTitle(), start_date: t, group_size: 6, qualifiers: 8, round_window_hours: 24 }, cfSpan(t, 7, 8, 24));
  if (isNew) { CC.titleManual = false; CC.styleManual = false; } else { CC.titleManual = true; CC.styleManual = true; }
  CC.ko = v.end_date > v.points_end_date;
  const step = (name, label, val, min, max, hint) => `<div class="set-row cf-row"><span class="grow">${label}${hint ? `<small class="cf-hint">${hint}</small>` : ''}</span><div class="cf-step"><button type="button" data-act="cf-step" data-n="${name}" data-d="-1" aria-label="إنقاص">−</button><input name="${name}" type="number" inputmode="numeric" min="${min}" max="${max}" value="${val}"><button type="button" data-act="cf-step" data-n="${name}" data-d="1" aria-label="زيادة">+</button></div></div>`;
  if (!isNew) return compEditForm(v);
  const date = (name, label, val) => `<label class="set-row cf-row"><span class="grow">${label}</span><input class="cf-date" type="date" name="${name}" value="${val}" required></label>`;
  return `<form class="col cf cf2" data-form="cp-save">
    <div class="cf2-head"><input class="cf2-title" id="cf-title" name="title" value="${esc(v.title)}" required maxlength="80" aria-label="عنوان التحدي"><span class="cf2-pen">${ic('edit')}</span></div>
    <div class="cf2-sum" id="cf-sum"></div>
    <section class="cf2-sec"><div class="cf2-q"><span>1</span>أي صف؟<em id="cf-cnt"></em>${CL.classes.length > 2 ? '<button type="button" class="link" data-act="cp-all">الكل</button>' : ''}</div>
      <div class="cf2-cls">${CL.classes.map(c => { const other = CL.comps[c.id] && CL.comps[c.id].group_id !== T.compEdit; return `<button type="button" class="cf2-c ${CC.sel.has(c.id) ? 'on' : ''}" data-act="cp-cls" data-id="${c.id}">${ic('check')}<span>${esc(c.name)}</span>${other ? '<small>في تحدي ثاني</small>' : ''}</button>`; }).join('')}</div></section>
    <section class="cf2-sec"><div class="cf2-q"><span>2</span>كم مدتها؟</div>
      <div class="cf2-dur">${CF_DUR.map(d => `<button type="button" data-act="cf-dur" data-d="${d[0]}">${d[1]}</button>`).join('')}</div>
      <div class="cf2-end" id="cf-end"></div><div class="cf-tl" id="cf-tl"></div></section>
    <section class="cf2-sec"><div class="cf2-q"><span>3</span>من أي أسئلة؟</div>
      <select class="input cf2-sel" name="cu" data-change="cp-cu">${cuOptions(CC.cu, 'كل الأسئلة المتاحة')}</select>
      <div class="cf-les" id="cf-les"></div><div class="cf-pool" id="cf-pool"></div></section>
    <details class="cf2-more"><summary>إعدادات إضافية <small>المواعيد، التصفيات، الصعوبة</small></summary>
      <div class="set-grp cf3">
        <label class="cf3-r"><span class="grow">تبدأ</span><b id="cf3-sd"></b><i>‹</i><input class="cf3-date" type="date" name="start_date" value="${v.start_date}" required></label>
        <div class="cf3-note" id="cf3-dates"></div>
        <input type="hidden" name="points_end_date" value="${v.points_end_date}"><input type="hidden" name="end_date" value="${v.end_date}">
        <input type="hidden" name="group_size" value="${v.group_size || 6}"><input type="hidden" name="qualifiers" value="${v.qualifiers || 8}"><input type="hidden" name="round_window_hours" value="${v.round_window_hours || 24}">
      </div>
      <div class="set-grp cf3">
        <button type="button" class="cf3-r" data-act="cf3-ko"><span class="grow">تصفيات في النهاية<small>الأوائل يتنافسون وجهاً لوجه</small></span><span class="ios-sw ${CC.ko ? 'on' : ''}" id="cf3-kosw"><i></i></span></button>
        <button type="button" class="cf3-r ${CC.ko ? '' : 'hide'}" id="cf3-qr" data-act="cf3-q"><span class="grow">عدد المتأهلين</span><b id="cf3-qv"></b><i>‹</i></button>
      </div>
      <div class="set-grp cf3">
        <button type="button" class="cf3-r" data-act="cf3-diff"><span class="grow">الصعوبة</span><b id="cf3-dv"></b><i>‹</i></button>
      </div>
      <div class="set-f">كل جولة: 4 أسئلة × 15 ثانية. جولة رسمية يومياً، والتدريب مفتوح.</div>
    </details>
    <button class="btn cf2-go" type="submit">${isNew ? (v.start_date > todayKW() ? 'جدولة التحدي' : 'ابدأ التحدي') : 'حفظ التعديلات'}</button>
    <button type="button" class="link cf2-cancel" data-act="cp-cancel">إلغاء</button></form>`;
}
/* edit an existing challenge (v116): name, duration, lessons; the rest in «المزيد» (in-form overlays so the fields stay in the form) */
function compEditForm(v){
  if (CC.pzFor !== v.group_id) { CC.pzFor = v.group_id; CC.prizes = v.prizes && v.prizes.length ? v.prizes.slice() : null; }
  return `<form class="col cf cf2 ce1" data-form="cp-save">
    <input class="input ce1-n" id="cf-title" name="title" value="${esc(v.title)}" required maxlength="80" aria-label="اسم التحدي">
    <div class="ce1-q">كم مدته؟</div>
    <div class="cf2-dur">${CF_DUR.map(d => `<button type="button" data-act="cf-dur" data-d="${d[0]}">${d[1]}</button>`).join('')}</div>
    <div class="cf2-end" id="cf-end"></div>
    <div class="ce1-q">الأسئلة</div>
    <button type="button" class="ce1-row" data-act="ce-open" data-p="les"><span class="ce1-e">📖</span><span class="grow"><b id="ce-lb">كل الدروس</b><small id="ce-ls"></small></span><span class="ce1-ch">←</span></button>
    ${pzRow(CC.prizes, 'cc')}
    <button type="button" class="ce1-more" data-act="ce-open" data-p="more">المزيد ⋯</button>
    <button class="btn cf2-go ce1-save" type="submit">حفظ</button>
    <div class="ce1-sh" id="ce-les"><div class="ce1-card"><div class="ce1-h"><b>من أي مادة؟</b><button type="button" class="ce1-x" data-act="ce-close" aria-label="إغلاق">✕</button></div>
      <div id="ce-subj">${ceTiles()}</div>
      <div class="cf-les" id="cf-les"></div><div class="cf-pool" id="cf-pool"></div>
      <button type="button" class="btn" data-act="ce-close">تم</button></div></div>
    <div class="ce1-sh" id="ce-more"><div class="ce1-card"><div class="ce1-h"><b>المزيد</b><button type="button" class="ce1-x" data-act="ce-close" aria-label="إغلاق">✕</button></div>
      ${CL.classes.length > 1 ? `<div class="ce1-l">الصف</div><div class="cf2-cls">${CL.classes.map(c => { const other = CL.comps[c.id] && CL.comps[c.id].group_id !== T.compEdit; return `<button type="button" class="cf2-c ${CC.sel.has(c.id) ? 'on' : ''}" data-act="cp-cls" data-id="${c.id}">${ic('check')}<span>${esc(c.name)}</span>${other ? '<small>في تحدي ثاني</small>' : ''}</button>`; }).join('')}</div>` : ''}
      <div class="set-grp cf3">
        <label class="cf3-r"><span class="grow">يبدأ</span><b id="cf3-sd"></b><i>‹</i><input class="cf3-date" type="date" name="start_date" value="${v.start_date}" required></label>
        <div class="cf3-note" id="cf3-dates"></div>
        <input type="hidden" name="points_end_date" value="${v.points_end_date}"><input type="hidden" name="end_date" value="${v.end_date}">
        <input type="hidden" name="group_size" value="${v.group_size || 6}"><input type="hidden" name="qualifiers" value="${v.qualifiers || 8}"><input type="hidden" name="round_window_hours" value="${v.round_window_hours || 24}">
      </div>
      ${'remind_at' in v ? `<div class="set-grp cf3"><label class="cf3-r"><span class="grow">🔔 وقت التذكير<small>للي ما لعب، من الأحد للخميس</small></span><input class="cf3-time" type="time" name="remind_at" step="900" min="07:00" max="19:45" value="${esc(String(v.remind_at || '16:00').slice(0, 5))}"></label></div>` : ''}
      <div class="set-grp cf3">
        <button type="button" class="cf3-r" data-act="cf3-ko"><span class="grow">تصفيات في النهاية<small>الأوائل وجهاً لوجه</small></span><span class="ios-sw ${CC.ko ? 'on' : ''}" id="cf3-kosw"><i></i></span></button>
        <button type="button" class="cf3-r ${CC.ko ? '' : 'hide'}" id="cf3-qr" data-act="cf3-q"><span class="grow">عدد المتأهلين</span><b id="cf3-qv"></b><i>‹</i></button>
      </div>
      <div class="set-grp cf3">
        <button type="button" class="cf3-r" data-act="cf3-diff"><span class="grow">الصعوبة</span><b id="cf3-dv"></b><i>‹</i></button>
      </div>
      <button type="button" class="btn" data-act="ce-close">تم</button></div></div>
  </form>`;
}
ACTS['ce-open'] = t => { const x = document.getElementById('ce-' + t.dataset.p); if (x) x.classList.add('on'); };
ACTS['ce-close'] = t => { const x = t.closest('.ce1-sh'); if (x) x.classList.remove('on'); };
document.addEventListener('click', e => { if (e.target.classList && e.target.classList.contains('ce1-sh')) e.target.classList.remove('on'); });
/* v162: edit sheet uses the same subject squares as «تحدي جديد» (several allowed) */
function ceSel(){ return (CC.cus || []).concat(CC.gsel || []); }
function ceTiles(){ const c = CL.byId[[...CC.sel][0]] || {}; return subjTiles(c, ceSel(), 'ce-subj', CC.cus); }
ACTS['ce-subj'] = t => { const k = t.dataset.k, isG = NW_GEN.some(o => o[0] === k);
  if (isG) CC.gsel = (CC.gsel || []).includes(k) ? CC.gsel.filter(x => x !== k) : (CC.gsel || []).concat(k);
  else CC.cus = (CC.cus || []).includes(k) ? CC.cus.filter(x => x !== k) : (CC.cus || []).concat(k);
  const cu = (CC.cus || [])[0] || ''; if (cu !== CC.cu || (CC.cus || []).length > 1) CC.lessons = [];
  CC.cu = (CC.cus || []).length === 1 ? cu : cu;
  CC.qtypes = ((CC.cus || []).length ? ['curriculum'] : []).concat(CC.gsel || []); if (!CC.qtypes.length) CC.qtypes = ['general', 'quick'];
  const el = document.getElementById('ce-subj'); if (el) el.innerHTML = ceTiles();
  if ((CC.cus || []).length === 1) cfLessons(); else { const l = document.getElementById('cf-les'); if (l) l.innerHTML = ''; }
  cfUpdate(); ceSum(); };
function ceSum(){
  const lb = document.getElementById('ce-lb'), ls = document.getElementById('ce-ls'); if (!lb) return;
  const cu = CC.cu && CU.list.find(x => x.id === CC.cu), names = CC.cus ? ceSel().map(nwName).filter(Boolean) : [];
  lb.textContent = names.length > 1 ? names.join('، ') : !cu ? (names[0] || 'منوعة (ثقافة عامة وسرعة بديهة)') : `${cu.subject} · ${gradeAr(cu)} · ${!CC.lessons.length ? 'كل الدروس' : CC.lessons.length + ' دروس'}`;
  ls.textContent = CC.poolN == null ? '' : `${CC.poolN} سؤال · تكفي ${CC.poolDays} يوم ${CC.poolOk ? '✓' : '⚠️'}`;
  ls.className = CC.poolOk === false ? 'low' : '';
}
/* simple setup helpers: duration presets, auto title, auto student-screen style */
const CF_DUR = [[3, '3 أيام'], [7, '7 أيام'], [14, '14 يوم']];
function cfSpan(start, total, q, hours){
  const ko = q === 0 ? 0 : Math.ceil(Math.log2(Math.max(2, q || 8))) * Math.max(1, Math.ceil((hours || 24) / 24));
  const pts = Math.max(2, total - ko), pe = addDays(start, pts - 1);
  return { points_end_date: pe, end_date: addDays(pe, ko) };
}
function cfAutoTitle(){ const cs = CL.classes.filter(c => CC.sel.has(c.id)); return cs.length === 1 ? 'تحدي ' + cs[0].name : 'تحدي تحدي الستين'; }
const STAGE_STYLE = { primary: 'kids', middle: 'mid', secondary: 'mid', university: 'uni' };
function cfAutoStyle(){ const c = CL.classes.find(x => CC.sel.has(x.id)); return (c && STAGE_STYLE[c.stage]) || (c && c.style) || 'mid'; }
const cfQ = f => CC.ko ? Number(f.qualifiers.value) : 0;
ACTS['cf-dur'] = t => { const f = t.closest('form'), st = f.start_date.value || todayKW(); const sp = cfSpan(st, Number(t.dataset.d), cfQ(f), Number(f.round_window_hours.value));
  f.start_date.value = st; f.points_end_date.value = sp.points_end_date; f.end_date.value = sp.end_date; cfUpdate(); };
function cfAuto(){
  const f = document.querySelector('[data-form="cp-save"]'); if (!f) return;
  if (!CC.titleManual) f.title.value = cfAutoTitle();
  if (!CC.styleManual) { CC.style = cfAutoStyle(); f.querySelectorAll('.cf-th').forEach(b => b.classList.toggle('on', b.dataset.v === CC.style)); }
  cfUpdate();
}
document.addEventListener('input', e => { if (e.target.id === 'cf-title') CC.titleManual = true; });
/* live summary + timeline for the competition form */
function cfDays(a, b){ return Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 864e5); }
function cfUpdate(){
  const f = document.querySelector('[data-form="cp-save"]'); if (!f) return;
  const n = CC.sel.size, st = [...CC.sel].reduce((x, id) => x + (CL.students[id] || []).length, 0);
  const s = f.start_date.value, p = f.points_end_date.value, e = f.end_date.value;
  const pd = s && p ? cfDays(s, p) + 1 : 0, kd = p && e ? cfDays(p, e) : 0;
  const cnt = document.getElementById('cf-cnt'); if (cnt) cnt.textContent = `(${n} من ${CL.classes.length})`;
  const sum = document.getElementById('cf-sum'); if (sum) sum.textContent = n ? `${n === 1 ? 'صف واحد' : n + ' صفوف'} · ${st} طالب/ـة` : 'اختر صفاً واحداً على الأقل';
  const tot = s && e ? cfDays(s, e) + 1 : 0;
  f.querySelectorAll('[data-act="cf-dur"]').forEach(b => { const sp = s && cfSpan(s, Number(b.dataset.d), cfQ(f), Number(f.round_window_hours.value)); b.classList.toggle('on', !!sp && sp.end_date === e && sp.points_end_date === p); });
  const en = document.getElementById('cf-end'); if (en) en.textContent = s && e ? `${s === todayKW() ? 'تبدأ اليوم' : 'تبدأ ' + fmtDate(s)} وتنتهي ${fmtDate(e)} (${tot} يوماً)` : '';
  cf3Fill(f, s, p, e, kd);
  const tl = document.getElementById('cf-tl'); if (!tl) return;
  if (pd <= 0 || kd < 0) { tl.innerHTML = '<span class="cf-bad">تحقق من ترتيب التواريخ</span>'; return; }
  tl.innerHTML = `<div class="cf-bar2"><i class="pts" style="flex:${pd}"><span>نقاط · ${pd} يوم</span></i>${kd > 0 ? `<i class="ko" style="flex:${kd}"><span>تصفيات · ${kd}</span></i>` : ''}</div><div class="cf-dates"><span>${esc(fmtDate(s))}</span><span>${esc(fmtDate(e))}</span></div>`;
  tl.title = tot + ' يوم';
  cfPool(pd);
}
const POOL = {};
async function cfPool(pd){
  CC.lastPd = pd;
  const el = document.getElementById('cf-pool'); if (!el) return;
  const les = CC.cu && CC.lessons && CC.lessons.length ? CC.lessons : null;
  const key = (CC.qtypes || []).join(',') + '|' + (CC.cu || '') + '|' + (les || []).join('§');
  if (POOL[key] == null) { el.textContent = ''; try { POOL[key] = await rpc('question_pool', { p_types: CC.qtypes || [], p_cu: CC.cu || null, p_lessons: les }); } catch(e){ return; } }
  const n = POOL[key], days = Math.floor(n / 4), ok = days >= pd;
  const x = document.getElementById('cf-pool'); if (!x) return;
  x.className = 'cf-pool ' + (ok ? 'ok' : 'low');
  CC.poolN = n; CC.poolDays = days; CC.poolOk = ok; setTimeout(ceSum); x.innerHTML = `${ic(ok ? 'check' : 'help')} <span>من «أسئلتي»: ${n} سؤالاً يناسب هذا التحدي، تكفي لـ ${days} يوماً دون تكرار${ok ? '' : `. تحتاج ${pd * 4 - n} سؤالاً إضافياً لتغطية ${pd} يوم`}</span>${ok ? '' : `<button type="button" class="btn sm" data-act="cf-addready">${ic('plus')} أضف بنك الأسئلة المناسبة</button>`}`;
}
/* one tap for a new teacher: pick every ready question that fits this competition (types, curriculum, lessons) */
ACTS['cf-addready'] = async t => {
  t.setAttribute('aria-busy', 'true'); t.textContent = 'جارٍ الإضافة…';
  const types = CC.qtypes && CC.qtypes.length ? CC.qtypes : ['curriculum', 'general', 'quick', 'memory'];
  let q = sb.from('questions').select('id,qtype,curriculum_id,lesson').is('owner_id', null).eq('status', 'approved').in('qtype', types).limit(3000);
  const { data, error } = await q;
  if (error) { toast('تعذّر جلب بنك الأسئلة'); t.removeAttribute('aria-busy'); return; }
  const les = CC.cu && CC.lessons && CC.lessons.length ? new Set(CC.lessons) : null;
  const ids = (data || []).filter(x => x.qtype !== 'curriculum' || (CC.cu ? x.curriculum_id === CC.cu && (!les || les.has(x.lesson)) : true)).map(x => x.id);
  if (!ids.length) { toast('لا توجد أسئلة في البنك تناسب هذا الاختيار. أضف أسئلتك من صفحة الأسئلة'); t.remove(); return; }
  if (!QS.pick) { const r = await qPages(() => sb.from('question_picks').select('question_id').order('question_id')); QS.pickOk = !r.error; QS.pick = new Set((r.data || []).map(x => x.question_id)); }
  if (await qPickSet(ids, true)) { toast(`أُضيف ${ids.length} سؤالاً من البنك إلى أسئلتك ✓`); cfPool(CC.lastPd || 7); }
  else t.removeAttribute('aria-busy');
};
/* teacher plays a practice round with this challenge's own questions (no points, not in rankings) */
ACTS['cp-try'] = async t => {
  const ks = (CL.allComps || []).filter(k => k.group_id === t.dataset.g); if (!ks.length) return;
  const k = ks[0], cls = CL.byId[k.class_id] || {}; t.setAttribute('aria-busy', 'true');
  try {
    /* same rule as start_attempt: picked/own approved, type in the challenge's types, curriculum questions from its subjects (+ lessons) */
    const sel = 'id,body,options,correct_index,curriculum_id,lesson,payload,qtype,status';
    const q1 = sb.from('questions').select(sel + ',question_picks!inner(teacher_id)').eq('question_picks.teacher_id', T.user.id).eq('status', 'approved').limit(2000);
    const [a, b] = await Promise.all([q1, sb.from('questions').select(sel).eq('owner_id', T.user.id).eq('status', 'approved').limit(2000)]);
    const cus = new Set((k.curricula && k.curricula.length ? k.curricula : [k.curriculum_id]).filter(Boolean)), types = k.qtypes && k.qtypes.length ? k.qtypes : ['curriculum'], les = k.lessons && k.lessons.length ? new Set(k.lessons) : null;
    let pool = [...((a && a.data) || []), ...((b && b.data) || [])].filter(q => Array.isArray(q.options) && q.options.length >= 2 && types.indexOf(q.qtype || 'curriculum') >= 0 &&
      ((q.qtype || 'curriculum') !== 'curriculum' || !cus.size || (cus.has(q.curriculum_id) && (!les || les.has(q.lesson)))));
    const seen = new Set(); pool = pool.filter(q => !seen.has(q.id) && seen.add(q.id));
    if (pool.length < 4) { t.removeAttribute('aria-busy'); return toast('ما فيه أسئلة كافية في «أسئلتي» لهذا التحدي، أضف دروس من بنك الأسئلة'); }
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    LS.set('mc_demoq', JSON.stringify(pool.slice(0, 4).map(q => ({ body: q.body, options: q.options, c: q.correct_index, payload: q.payload || null }))));
    t.removeAttribute('aria-busy'); themePreview(cls.style || k.style || 'mid');
  } catch(e){ t.removeAttribute('aria-busy'); toast(errMsg(e)); }
};
ACTS['cf-preview'] = () => { LS.del('mc_demoq'); themePreview(CC.style || 'mid'); };
function themePreview(th){
  /* v123: full screen (no phone frame: iOS sized the iframe wrong) with a ✕ that returns here */
  LS.set('mc_pvback', location.hash || '#/t/home'); location.hash = '#/p/' + th; return;
  const old = document.getElementById('pvw'); if (old) old.remove();
  const w = document.createElement('div'); w.id = 'pvw'; w.className = 'pvw';
  const seg = () => CF_STYLES.map(x => `<button type="button" class="${x[0] === th ? 'on' : ''}" data-v="${x[0]}">${x[1]}</button>`).join('');
  w.innerHTML = `<div class="pvw-top"><div class="tabs">${seg()}</div><button type="button" class="pvw-x" aria-label="إغلاق">${ic('x')}</button></div>
    <div class="pvw-phone"><iframe title="معاينة" src="${location.pathname}#/p/${th}"></iframe></div>
    <div class="pvw-f">معاينة تجريبية، لا تُحتسب نقاط ولا يراها الطلبة</div>`;
  w.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('pvw-x')) { w.remove(); return; }
    if (b.dataset.v) { th = b.dataset.v; w.querySelector('.tabs').innerHTML = seg(); w.querySelector('iframe').src = location.pathname + '#/p/' + th; }
  });
  document.body.appendChild(w);
}
ACTS['cf-step'] = t => { const i = t.parentElement.querySelector('input'); const v = Math.min(Number(i.max), Math.max(Number(i.min), (Number(i.value) || 0) + Number(t.dataset.d))); i.value = v; };
document.addEventListener('input', e => { if (e.target.closest && e.target.closest('[data-form="cp-save"]')) cfUpdate(); });
/* lessons of the chosen curriculum: all by default, teacher can narrow (e.g. final-exam review) */
const CFL = {};
async function cfLessons(){
  const el = document.getElementById('cf-les'); if (!el) return;
  CC.lessons = []; el.innerHTML = ''; return; /* v379: lessons only on the questions page */
  const cu = CC.cu; if (!cu) { el.innerHTML = ''; return; }
  if (!CFL[cu]) { const r = await sb.from('questions').select('lesson').eq('curriculum_id', cu).eq('status', 'approved').not('lesson', 'is', null).order('created_at').limit(5000);
    const cnt = {}, order = []; (r.data || []).forEach(q => { if (!cnt[q.lesson]) order.push(q.lesson); cnt[q.lesson] = (cnt[q.lesson] || 0) + 1; }); CFL[cu] = order.map(l => [l, cnt[l]]); }
  const x = document.getElementById('cf-les'); if (!x || CC.cu !== cu) return;
  const ls = CFL[cu]; CC.lessons = (CC.lessons || []).filter(l => ls.some(y => y[0] === l));
  if (!ls.length) { x.innerHTML = ''; return; }
  const all = !CC.lessons.length;
  x.innerHTML = `<div class="cf-les-h"><span>الدروس</span><small>${all ? 'كل الدروس' : CC.lessons.length + ' من ' + ls.length}</small></div><div class="cf2-les">
    <button type="button" class="cf2-l all ${all ? 'on' : ''}" data-act="cp-les" data-l=""><i>${ic('check')}</i><span class="grow">كل الدروس</span><em>${ls.reduce((a, y) => a + y[1], 0)}</em></button>
    ${ls.map(([l, n], i) => `<button type="button" class="cf2-l ${!all && CC.lessons.includes(l) ? 'on' : ''}" data-act="cp-les" data-l="${esc(l)}"><i>${ic('check')}</i><span class="grow">${esc(l)}</span><em>${n}</em></button>`).join('')}</div>`;
}
ACTS['cp-cu'] = t => { CC.cu = t.value; CC.lessons = []; if (CC.cu && CC.qtypes && !CC.qtypes.includes('curriculum')) CC.qtypes = ['curriculum'].concat(CC.qtypes); cfLessons(); cfUpdate(); ceSum(); };
ACTS['cp-les'] = t => { const l = t.dataset.l;
  if (!l) CC.lessons = []; else if (CC.lessons.includes(l)) CC.lessons = CC.lessons.filter(x => x !== l); else CC.lessons.push(l);
  if (CFL[CC.cu] && CC.lessons.length === CFL[CC.cu].length) CC.lessons = [];
  cfLessons(); cfUpdate(); ceSum(); };
function cpKeep(){ const f = document.querySelector('[data-form="cp-save"]'); if (f && f.cu) CC.cu = f.cu.value; }
/* «إعدادات إضافية»: iOS-style rows; each opens a small sheet */
const fmtDay = d => { try { return new Date(d + 'T00:00:00').toLocaleDateString('ar-KW-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' }); } catch(e){ return d; } };
const fmtRange = (a, b) => a === b ? fmtDate(a) : fmtDate(a).split(' ')[1] === fmtDate(b).split(' ')[1] ? fmtDate(a).split(' ')[0] + '–' + fmtDate(b) : fmtDate(a) + ' – ' + fmtDate(b);
function cf3Fill(f, s, p, e, kd){
  const set = (id, h) => { const x = document.getElementById(id); if (x) x.innerHTML = h; };
  set('cf3-sd', s ? (s === todayKW() ? 'اليوم' : esc(fmtDay(s))) : '');
  set('cf3-dates', s && p && e ? `النقاط ${esc(fmtRange(s, p))}${kd > 0 ? ` · التصفيات ${esc(fmtRange(addDays(p, 1), e))}` : ''}` : '');
  set('cf3-qv', 'أفضل ' + f.qualifiers.value);
  set('cf3-dv', esc((DIFF.find(d => d[0] === CC.diff) || DIFF[1])[1]));
  set('cf3-tv', CC.qtypes.length === QTYPES.length ? 'الكل' : esc(QTYPES.filter(q => CC.qtypes.includes(q[0])).map(q => q[1]).join('، ')));
  set('cf3-yv', esc((CF_STYLES.find(x => x[0] === CC.style) || CF_STYLES[1])[1]));
}
function cf3Respan(f){ // keep the chosen total length, recompute points/knockout split
  const s = f.start_date.value || todayKW(), tot = Math.max(3, cfDays(CC.cfS || s, f.end_date.value) + 1);
  const sp = cfSpan(s, tot, cfQ(f), Number(f.round_window_hours.value)); f.points_end_date.value = sp.points_end_date; f.end_date.value = sp.end_date; CC.cfS = s; cfUpdate();
}
document.addEventListener('focusin', e => { if (e.target.classList && e.target.classList.contains('cf3-date')) CC.cfS = e.target.value; });
document.addEventListener('change', e => { if (e.target.classList && e.target.classList.contains('cf3-date')) { if (e.target.value < todayKW() && T.compEdit === 'new') e.target.value = todayKW(); cf3Respan(e.target.form); } });
const cf3Form = () => document.querySelector('[data-form="cp-save"]');
ACTS['cf3-ko'] = () => { const f = cf3Form(); CC.ko = !CC.ko; CC.cfS = f.start_date.value; document.getElementById('cf3-kosw').classList.toggle('on', CC.ko); document.getElementById('cf3-qr').classList.toggle('hide', !CC.ko); cf3Respan(f); };
const cf3Opt = (act, v, on, b, sm) => `<button class="aw-opt cf3-o${on ? ' on' : ''}" data-act="${act}" data-v="${v}"><span class="grow"><b>${b}</b>${sm ? `<small>${sm}</small>` : ''}</span><span class="cf3-ck">${ic('check')}</span></button>`;
ACTS['cf3-q'] = () => { const q = Number(cf3Form().qualifiers.value);
  modal(`<div class="aw-sheet"><h3>عدد المتأهلين للتصفيات</h3><p class="sub">من كل صف، حسب ترتيب النقاط.</p>${[[4, 'دوران · يومان'], [8, '3 أدوار · 3 أيام'], [16, '4 أدوار · 4 أيام']].map(x => cf3Opt('cf3-qset', x[0], q === x[0], 'أفضل ' + x[0], x[1])).join('')}</div>`); };
ACTS['cf3-qset'] = t => { const f = cf3Form(); f.qualifiers.value = t.dataset.v; CC.cfS = f.start_date.value; closeModals(); cf3Respan(f); };
ACTS['cf3-diff'] = () => modal(`<div class="aw-sheet"><h3>الصعوبة</h3>${DIFF.slice().sort((a, b) => (b[0] === 'adaptive') - (a[0] === 'adaptive')).map(d => cf3Opt('cf3-dset', d[0], CC.diff === d[0], d[1], d[2])).join('')}</div>`);
ACTS['cf3-dset'] = t => { CC.diff = t.dataset.v; closeModals(); cfUpdate(); };
ACTS['cf3-qt'] = () => { modal(`<div class="aw-sheet"><h3>أنواع الأسئلة</h3><p class="sub">اختر نوعاً واحداً أو أكثر.</p><div id="cf3-qtl">${cf3QtList()}</div><button class="btn" data-act="close-modal">تم</button></div>`); };
const cf3QtList = () => QTYPES.map(q => cf3Opt('cf3-qtset', q[0], CC.qtypes.includes(q[0]), q[1], q[2])).join('');
ACTS['cf3-qtset'] = t => { const k = t.dataset.v; if (CC.qtypes.includes(k)) { if (CC.qtypes.length === 1) return toast('اختر نوعاً واحداً على الأقل'); CC.qtypes = CC.qtypes.filter(x => x !== k); } else CC.qtypes.push(k);
  const l = document.getElementById('cf3-qtl'); if (l) l.innerHTML = cf3QtList(); cfUpdate(); };
ACTS['cf3-style'] = () => modal(`<div class="aw-sheet"><h3>شكل شاشة الطالب</h3><p class="sub">يتحدد تلقائياً من مرحلة الصف، وتقدر تغيّره.</p>
  <div class="cf-themes">${CF_STYLES.map(x => `<button type="button" class="cf-th ${CC.style === x[0] ? 'on' : ''}" data-act="cf3-yset" data-v="${x[0]}"><span class="cf-ph cf-ph-${x[0]}"><i class="t"></i><i class="q"></i><i class="o"></i><i class="o"></i><i class="o"></i></span><b>${x[1]}</b><small>${x[2]}</small></button>`).join('')}</div>
  <button type="button" class="btn soft" data-act="cf-preview">${ic('play')} معاينة كما يراها الطالب</button></div>`);
ACTS['cf3-yset'] = t => { CC.style = t.dataset.v; CC.styleManual = true; document.querySelectorAll('.cf-th').forEach(b => b.classList.toggle('on', b === t)); cfUpdate(); };
ACTS['cp-style'] = t => { CC.style = t.dataset.v; CC.styleManual = true; t.parentElement.querySelectorAll('.cf-th').forEach(b => b.classList.toggle('on', b === t)); };
ACTS['cp-diff'] = t => { CC.diff = t.dataset.v; t.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t)); const d = document.getElementById('cp-diff-d'); if (d) d.textContent = DIFF.find(x => x[0] === CC.diff)[2]; };
ACTS['cp-cls'] = t => { const id = t.dataset.id; CC.sel.has(id) ? CC.sel.delete(id) : CC.sel.add(id); t.classList.toggle('on'); cfAuto(); cfUpdate(); };
ACTS['cp-all'] = () => { CL.classes.forEach(c => CC.sel.add(c.id)); document.querySelectorAll('[data-act="cp-cls"]').forEach(b => b.classList.add('on')); cfAuto(); cfUpdate(); };
ACTS['cp-qt'] = t => { const k = t.dataset.v; if (CC.qtypes.includes(k)) { if (CC.qtypes.length === 1) return toast('اختر نوعاً واحداً على الأقل'); CC.qtypes = CC.qtypes.filter(x => x !== k); } else CC.qtypes.push(k); t.classList.toggle('on'); };
ACTS['t-suggest'] = () => {
  const f = document.querySelector('[data-form="cp-save"]');
  const start = f.start_date.value || todayKW();
  const q = Math.max(2, Number(f.qualifiers.value) || 8), rounds = Math.ceil(Math.log2(q));
  const days = Math.ceil((Number(f.round_window_hours.value) || 24) / 24);
  const pe = addDays(start, 4);
  f.start_date.value = start; f.points_end_date.value = pe; f.end_date.value = addDays(pe, rounds * days);
  cfUpdate(); toast('5 أيام لجمع النقاط ثم ' + rounds + ' أدوار تصفيات');
};
ACTS['cp-save'] = async f => {
  cpKeep();
  if (CC.cu && CC.qtypes && !CC.qtypes.includes('curriculum')) CC.qtypes = ['curriculum'].concat(CC.qtypes);
  const ids = [...CC.sel];
  if (!ids.length) return toast('اختر صفاً واحداً على الأقل');
  const p = { title: f.title.value.trim() || 'تحدي تحدي الستين', start_date: f.start_date.value, points_end_date: f.points_end_date.value, end_date: f.end_date.value,
    group_size: Number(f.group_size.value), qualifiers: Number(f.qualifiers.value), round_window_hours: Number(f.round_window_hours.value),
    curriculum_id: CC.cu || null, difficulty: CC.diff || 'normal', qtypes: CC.qtypes, lessons: CC.cu && CC.lessons && CC.lessons.length ? CC.lessons : null };
  if (CC.cus) { p.curricula = CC.cus.length > 1 ? CC.cus.slice() : null; p.curriculum_id = CC.cus[0] || null; if (CC.cus.length > 1) p.lessons = null; }
  if (f.remind_at && f.remind_at.value) { const tm = f.remind_at.value.slice(0, 5); p.remind_at = tm < '07:00' ? '07:00' : tm > '19:45' ? '19:45' : tm; }
  if (CC.prizes || (CL.allComps || []).some(c => c.group_id === T.compEdit && c.prizes)) p.prizes = CC.prizes && CC.prizes.some(Boolean) ? CC.prizes : null;
  if (!(p.start_date <= p.points_end_date && p.points_end_date <= p.end_date)) return toast('تحقق من ترتيب التواريخ');
  const isNew = T.compEdit === 'new', gid = isNew ? crypto.randomUUID() : T.compEdit;
  const inGroup = isNew ? [] : CL.allComps.filter(c => c.group_id === gid);
  const moving = ids.filter(id => CL.comps[id] && CL.comps[id].group_id !== gid);
  if (moving.length && !await ask(`${moving.length} صف عنده تحدي ثاني، بينتهي لهالصفوف. نكمل؟`)) return;
  if (CC.saving) return; CC.saving = true;
  const sbtn = f.querySelector('[type=submit]'), slbl = sbtn && sbtn.textContent; if (sbtn) { sbtn.setAttribute('aria-busy', 'true'); sbtn.textContent = 'جارٍ الحفظ…'; }
  const movedIds = moving.map(id => CL.comps[id].id); let ended = false, step = '', addedIds = [], snap = [], droppedIds = [], past = false;
  try {
    const chk = r => { if (r.error) throw r.error; };
    const keep = inGroup.filter(c => ids.includes(c.class_id)), drop = inGroup.filter(c => !ids.includes(c.class_id));
    const add = ids.filter(id => !keep.some(c => c.class_id === id));
    step = 'نقل الصفوف';
    if (movedIds.length) { chk(await sb.from('competitions').update({ status: 'finished' }).in('id', movedIds)); ended = true; }
    /* create the replacements before anything else changes; if this fails, the moved classes get their old competition back */
    if (add.length) { const ins = await sb.from('competitions').insert(add.map(id => Object.assign({ class_id: id, group_id: gid }, p))).select('id'); chk(ins); addedIds = (ins.data || []).map(x => x.id); }
    past = true;
    snap = keep.map(c => ({ id: c.id, v: Object.keys(p).reduce((o, k) => { o[k] = c[k] === undefined ? null : c[k]; return o; }, {}) }));
    step = 'حفظ الإعدادات';
    if (keep.length) chk(await sb.from('competitions').update(p).in('id', keep.map(c => c.id)));
    if (drop.length) { droppedIds = drop.map(c => c.id); chk(await sb.from('competitions').update({ status: 'finished' }).in('id', droppedIds)); }
    chk(await sb.from('classes').update({ qtypes: CC.qtypes, style: CC.style || 'mid' }).in('id', ids));
    T.compEdit = null; toast('تم الحفظ'); if (location.hash.indexOf('#/t/new') === 0) { go('#/t/home'); return; } await tClasses();
  } catch(e){
    let back = '';
    if (past) { try { if (addedIds.length) { const d = await sb.from('competitions').delete().in('id', addedIds); if (d.error) await sb.from('competitions').update({ status: 'finished' }).in('id', addedIds); } for (const x of snap) await sb.from('competitions').update(x.v).eq('id', x.id); if (droppedIds.length) await sb.from('competitions').update({ status: 'active' }).in('id', droppedIds); if (movedIds.length) await sb.from('competitions').update({ status: 'active' }).in('id', movedIds); back = ' رجع التحدي مثل ما كان.'; } catch(e4){ back = ' تنبيه: ما رجعت كل التغييرات، راجع التحدي.'; } }
    else if (ended) { const r = await sb.from('competitions').update({ status: 'active' }).in('id', movedIds); back = r.error ? ' تنبيه: لم يرجع التحدي السابق لبعض الصفوف، راجعه من التحديات.' : ' بقيت الصفوف في تحديها السابق مثل ما كان.'; }
    toast('تعذّر ' + step + '.' + back + ' حاول مجدداً');
  } finally { CC.saving = false; if (sbtn && document.contains(sbtn)) { sbtn.removeAttribute('aria-busy'); sbtn.textContent = slbl; } }
};

/* ---- questions ---- */
const QPD = 4; // questions a student plays per day
const qNorm = s => String(s || '').replace(/[ً-ْـ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().toLowerCase();
async function tQuestions(fast){ if (location.hash.indexOf('#/t/subj/') !== 0) SJ.back = null; if (fast && QS.glob && QS.glob.length) { renderQuestions(); qsLoad().catch(() => {}); return; } /* v563 (Khalid): coming back from a subject page showed stale ticks until the whole bank reloaded */ await qsLoad(); renderQuestions(); }
/* v379: loading split out so the new-challenge flow can read the ✓ lessons (picks) */
/* v387: the server returns at most 1000 rows per request, so the bank (1600+) and the picks must be read page by page */
async function qPages(mk){
  /* v391: four pages at once (4000 rows covers the bank), more only if the last one was full */
  let all = [];
  for (let i = 0; i < 20; i += 4) {
    const rs = await Promise.all([0, 1, 2, 3].map(k => mk().range((i + k) * 1000, (i + k) * 1000 + 999)));
    for (const r of rs) { if (r.error) return r; all = all.concat(r.data || []); }
    if ((rs[3].data || []).length < 1000) break;
  }
  return { data: all, error: null };
}
async function qsLoad(){
  const [own, glob, st] = await Promise.all([
    sb.from('questions').select('*').eq('owner_id', T.user.id).order('created_at', { ascending: false }),
    qPages(() => sb.from('questions').select('id,body,options,correct_index,level,qtype,curriculum_id,lesson,image,payload').is('owner_id', null).eq('status', 'approved').order('id')),
    rpc('question_stats', {}).catch(() => []),
    qPages(() => sb.from('question_picks').select('question_id').order('question_id')).then(r => r, () => ({})),
    sb.from('classes').select('name,stage').eq('archived', false).then(r => { QS.cls3 = r.data || []; }, () => {})
  ]).then(r => { QS.pickOk = !!(r[3] && !r[3].error && r[3].data); QS.pick = new Set(((r[3] && r[3].data) || []).map(x => x.question_id)); QS.hid = new Set(); return r; });
  if (own.error) throw own.error;
  await loadCurricula(true).catch(() => {});
  const hd = await sb.from('question_hides').select('question_id').then(r => r, () => ({}));
  QS.hidSet = new Set(((hd && hd.data) || []).map(x => x.question_id));
  QS.list = own.data; QS.glob = (glob.data || []).filter(q => !QS.hidSet.has(q.id)); QS.globalCount = QS.glob.length;
  /* v386: term / section / order per bank lesson (table curriculum_lessons; missing table = old flat list) */
  const cl = await qPages(() => sb.from('curriculum_lessons').select('curriculum_id,lesson,term,grp,ord').order('curriculum_id').order('lesson')).then(r => r, () => ({}));
  QS.cl = {}; ((cl && cl.data) || []).forEach(r => { (QS.cl[r.curriculum_id] = QS.cl[r.curriculum_id] || {})[r.lesson] = { t: r.term, g: r.grp || '', o: r.ord || 0 }; });
  QS.stats = {}; (st || []).forEach(r => { QS.stats[r.question_id] = r; });
  qDupIndex();
  if (!QS.sel) QS.sel = new Set();
}
function qDupIndex(){
  const m = {}; QS.list.filter(q => q.source !== 'copy').concat(QS.glob).forEach(q => { const k = qNorm(q.body); if (k) (m[k] = m[k] || []).push(q.id); });
  QS.dup = new Set(); Object.values(m).forEach(ids => { if (ids.length > 1) ids.forEach(id => QS.dup.add(id)); });
  QS.norm = m;
}
const daysAr = n => n === 1 ? 'يوماً واحداً' : n === 2 ? 'يومين' : n >= 3 && n <= 10 ? `${n} أيام` : `${n} يوماً`;
function qBank(){
  const pool = QS.list.filter(q => q.status === 'approved').concat(qPicked());
  const lv = { easy: 0, medium: 0, hard: 0 }; pool.forEach(q => { if (lv[q.level] != null) lv[q.level]++; });
  const n = pool.length, days = Math.floor(n / QPD), mine = QS.list.filter(q => q.status === 'approved').length;
  const pc = k => n ? Math.round(lv[k] * 100 / n) : 0;
  const low = days < 14, weak = n && ['easy', 'medium', 'hard'].find(k => lv[k] < n * 0.15);
  return `<div class="qb ${low ? 'low' : 'ok'}"><div class="qb-h"><b>${n}</b><span>سؤالاً متاحاً متاحاً لطلبتك</span><span class="grow"></span><em>تكفي ${daysAr(days)}</em></div>
    <div class="qb-bar">${['easy', 'medium', 'hard'].map(k => `<i class="lv-${k}" style="width:${pc(k)}%"></i>`).join('')}</div>
    <div class="qb-lg">${['easy', 'medium', 'hard'].map(k => `<span><i class="lv-${k}"></i>${LEVEL_AR[k]} ${lv[k]}</span>`).join('')}</div>
    <p class="qb-n">منها ${mine} كتبتها و${pool.length - mine} أضفتها من بنك الأسئلة.${low ? ` أضف ${14 * QPD - n} سؤالاً لتكفي أسبوعين.` : ''}${weak ? ` أسئلة مستوى «${LEVEL_AR[weak]}» قليلة.` : ''}</p></div>`;
}
function qStat(q){
  const s = QS.stats[q.id]; if (!s || !s.answered) return '';
  const p = Math.round(s.correct * 100 / s.answered);
  const tag = s.answered >= 5 && p < 35 ? '<b class="qs-hard">صعب على الطلبة</b>' : s.answered >= 5 && p > 90 ? '<b class="qs-easy">سهل جداً</b>' : '';
  return `<div class="q-stat">${ic('chart')}<span>جاوب عليه ${s.answered} ${s.answered > 10 ? 'طالباً' : s.answered > 2 ? 'طلاب' : 'طالب'} · ${p}٪ أصابوا</span>${tag}</div>`;
}
function qLesHead(list){
  const f = T.qf, P = QS.pick || new Set(), use = list, n = l => use.filter(q => q.level === l).length;
  const title = !f.gl ? 'كل أسئلة الصف' : f.gl === NO_LESSON ? 'أسئلة بدون درس' : f.gl;
  const have = list.filter(q => P.has(q.id)).length, left = list.length - have;
  return `<div class="les-h"><h3>${esc(title)}</h3>
    <div class="les-sum"><b>${use.length} سؤالاً</b><span><i class="lvd lv-easy"></i>${n('easy')} سهل</span><span><i class="lvd lv-medium"></i>${n('medium')} متوسط</span><span><i class="lvd lv-hard"></i>${n('hard')} صعب</span></div>
    <div class="les-pk${have ? ' some' : ''}">${have ? `✓ أضفت ${have} من ${list.length} إلى أسئلتك` : 'لم تضف شيئاً من هنا بعد. ما يدخل تحدياتك إلا اللي تضيفه.'}</div>
    ${left ? `<button class="btn" data-act="q-pk-all" data-on="1">${ic('plus')} أضف ${left === list.length ? 'كل' : 'الباقي من'} ${f.gl ? 'أسئلة الدرس' : 'أسئلة الصف'} (${left})</button>` : `<button class="btn soft" data-act="q-pk-all" data-on="0">${ic('x')} إزالة الكل من أسئلتي</button>`}
    ${have ? `<button class="btn soft" data-act="q-les-comp">${ic('trophy')} ابدأ تحدي من ${f.gl ? 'هذا الدرس' : 'هذا الصف'}</button>` : ''}
    <button class="btn ghost" data-act="q-show" ${use.length ? '' : 'disabled'}>${ic('eye')} اعرض في الفصل</button></div>
    <div class="les-tip">اضغط على أي سؤال لترى خياراته</div>`;
}
function qItem(q, ro){
  const sel = QS.selOn && !ro, on = QS.sel.has(q.id), open = !sel && (QS.open === q.id || q.status === 'draft');
  const picked = QS.pick && QS.pick.has(q.id), hidden = false;
  const acts = ro ? `<button class="qi2-b${picked ? '' : ' ok'}" data-act="q-pk" data-id="${q.id}">${picked ? `${ic('x')} إزالة من أسئلتي` : `${ic('plus')} أضف إلى أسئلتي`}</button><button class="qi2-b" data-act="q-report" data-id="${q.id}">${ic('flag')} بلّغ عن خطأ</button>`
    : q._pk ? `<button class="qi2-b" data-act="q-pk" data-id="${q.id}">${ic('x')} إزالة من أسئلتي</button><button class="qi2-b" data-act="q-report" data-id="${q.id}">${ic('flag')} بلّغ عن خطأ</button>` : q.status === 'draft'
    ? `<button class="qi2-b ok" data-act="t-q-status" data-id="${q.id}" data-s="approved">${ic('check')} إتاحة في التحديات</button><button class="qi2-b" data-act="t-q-edit" data-id="${q.id}">${ic('edit')} تعديل</button><button class="qi2-b del" data-act="t-q-del2" data-id="${q.id}">${ic('trash')} حذف</button>`
    : `<button class="qi2-b" data-act="t-q-edit" data-id="${q.id}">${ic('edit')} تعديل</button><button class="qi2-b" data-act="t-q-share1" data-id="${q.id}">${ic('share')} مشاركة</button><button class="qi2-b del" data-act="t-q-del2" data-id="${q.id}">${ic('trash')} حذف</button>`;
  return `<div class="qi2${ro && !picked ? ' out' : ''}${open ? ' open' : ''}${on ? ' sel' : ''}${hidden ? ' hid' : ''}" data-act="${sel ? 't-q-pick' : 't-q-open'}" data-id="${q.id}" role="button" tabindex="0" ${sel ? `aria-pressed="${on ? 'true' : 'false'}"` : `aria-expanded="${open ? 'true' : 'false'}"`}>
    ${sel ? `<span class="tick sq${on ? ' on' : ''}" aria-hidden="true">${ic('check')}</span>` : `<i class="lvd lv-${q.level}" title="${LEVEL_AR[q.level] || ''}"></i>`}
    <div class="qi2-m">${ro && picked ? '<small class="qi2-pk">✓ في أسئلتي</small>' : ro ? '<small class="qi2-out">ما يدخل التحديات</small>' : !ro && q._pk ? '<small class="qi2-pk">من بنك الأسئلة</small>' : ''}<b class="q-body">${q.image && !open ? '🖼️ ' : ''}${esc(q.body)}</b>
      ${open ? `${q.image ? `<img class="qi2-img" src="${esc(q.image)}" alt="" loading="lazy">` : ''}<div class="qi2-opts">${q.options.map((o, i) => `<span class="${i === q.correct_index ? 'c' : ''}">${i === q.correct_index ? ic('check') : ''}${esc(o)}</span>`).join('')}</div>
        <div class="qi2-meta">${LEVEL_AR[q.level] || ''} · ${TYPE_AR[q.qtype] || q.qtype}${QS.dup.has(q.id) ? ' · <b class="qi-dup">مكرر</b>' : ''}</div>${qStat(q)}${acts ? `<div class="qi2-acts">${acts}</div>` : ''}`
      : `<span class="qi2-a">${ic('check')}${esc(q.options[q.correct_index] || '')}</span>`}</div>${!sel && ((!ro && q._pk) || (ro && picked)) ? `<button class="qi2-x" data-act="q-pk" data-id="${q.id}" aria-label="إزالة من أسئلتي">${ic('x')}</button>` : ''}${!sel && ro && !picked ? `<button class="qi2-x add" data-act="q-pk" data-id="${q.id}" aria-label="أضف إلى أسئلتي">${ic('plus')}</button>` : ''}</div>`;
}
async function qPickSet(ids, on){
  if (!QS.pickOk) { toast('ميزة الإضافة من بنك الأسئلة تحتاج تحديث قاعدة البيانات أولاً'); return false; }
  const P = QS.pick || (QS.pick = new Set());
  const todo = ids.filter(id => on ? !P.has(id) : P.has(id)); if (!todo.length) return true;
  let error;
  if (on) { for (let i = 0; i < todo.length && !error; i += 500) ({ error } = await sb.from('question_picks').insert(todo.slice(i, i + 500).map(id => ({ question_id: id })))); }
  else { for (let i = 0; i < todo.length && !error; i += 200) ({ error } = await sb.from('question_picks').delete().in('question_id', todo.slice(i, i + 200))); }
  if (error) { toast('تعذّر الحفظ، تأكد من الاتصال وحاول مجدداً'); await tQuestions().catch(() => {}); return false; }
  todo.forEach(id => on ? P.add(id) : P.delete(id)); Object.keys(POOL).forEach(k => delete POOL[k]);
  return true;
}
ACTS['q-pk'] = async t => { const id = t.dataset.id, on = !(QS.pick && QS.pick.has(id));
  if (await qPickSet([id], on)) { toast(on ? 'أُضيف إلى أسئلتي ✓ وبيطلع لطلابك في التحديات' : 'أُزيل من أسئلتك، لن يظهر لطلبتك'); renderQuestions(); } };
// Lesson list: one tap adds/removes a whole lesson (✓ = in «أسئلتي», + = not yet).
ACTS['q-les-tg'] = async t => { const l = t.dataset.l, on = t.dataset.on === '1', cu = T.qf.gcu;
  const ids = QS.glob.filter(q => q.curriculum_id === cu && (q.lesson || NO_LESSON) === l).map(q => q.id);
  t.setAttribute('aria-busy', 'true'); haptic();
  if (await qPickSet(ids, on)) { toast(on ? `أُضيف الدرس إلى أسئلتك ✓ (${ids.length})` : 'أُزيل الدرس من أسئلتك'); renderQuestions(); } else t.removeAttribute('aria-busy'); };
ACTS['q-pk-all'] = async t => { const ids = qFiltered().map(q => q.id), on = t.dataset.on === '1';
  if (!on && !await ask(`إزالة ${ids.length} سؤالاً من أسئلتك؟ لن تظهر لطلبتك بعد ذلك.`, { title: 'إزالة الكل؟', ok: 'إزالة', danger: true, safe: true })) return;
  t.setAttribute('aria-busy', 'true');
  if (await qPickSet(ids, on)) { toast(on ? `أُضيف ${ids.length} سؤالاً إلى أسئلتك ✓` : 'أُزيلت من أسئلتك'); renderQuestions(); } else t.removeAttribute('aria-busy'); };
ACTS['q-hide'] = async t => {
  const id = t.dataset.id, hid = QS.hid || (QS.hid = new Set()), was = hid.has(id);
  const { error } = was ? await sb.from('question_hides').delete().eq('question_id', id) : await sb.from('question_hides').insert({ question_id: id });
  if (error) return toast(errMsg(error));
  was ? hid.delete(id) : hid.add(id); POOL && Object.keys(POOL).forEach(k => delete POOL[k]);
  toast(was ? 'رجع السؤال لتحدياتك' : 'ما راح يطلع هذا السؤال لطلبتك'); renderQuestions();
};
ACTS['q-report'] = async t => {
  const v = await ask('ما الخطأ في السؤال؟', { title: 'بلّغ عن خطأ', input: '', placeholder: 'مثال: الإجابة الصحيحة غلط', ok: 'إرسال' });
  if (v == null) return;
  const { error } = await sb.from('question_reports').insert({ question_id: t.dataset.id, note: String(v).trim().slice(0, 500) || null });
  if (error) return toast(errMsg(error)); toast('وصل البلاغ، شكراً لك');
};
ACTS['q-les-comp'] = () => { const f = T.qf; T.compPreset = { cu: f.gcu, lessons: f.gl && f.gl !== NO_LESSON ? [f.gl] : [] }; go('#/t/comps'); };
/* show questions one by one on a projector; answer revealed on tap */
const QSH = { list: [], i: 0, show: false };
ACTS['q-show'] = () => { QSH.list = qFiltered(); QSH.i = 0; QSH.show = false; if (!QSH.list.length) return; document.body.classList.add('qsh-on'); qShowRender(); };
function qShowRender(){
  let el = document.getElementById('qsh'); if (!el) { el = document.createElement('div'); el.id = 'qsh'; el.className = 'qsh'; document.body.appendChild(el); }
  const q = QSH.list[QSH.i], n = QSH.list.length;
  el.innerHTML = `<div class="qsh-top"><button class="icon-btn" data-act="qsh-x" aria-label="إغلاق">${ic('x')}</button><b>${QSH.i + 1} / ${n}</b></div>
    <div class="qsh-q">${q.image ? `<img src="${esc(q.image)}" alt="">` : ''}<h2>${esc(q.body)}</h2>
      <div class="qsh-o">${q.options.map((o, i) => `<div class="${QSH.show ? (i === q.correct_index ? 'c' : 'w') : ''}"><em>${'أبجد'[i]}</em>${esc(o)}</div>`).join('')}</div></div>
    <div class="qsh-nav"><button class="btn soft" data-act="qsh-go" data-d="-1" ${QSH.i ? '' : 'disabled'}>السابق</button>
      ${QSH.show ? `<button class="btn" data-act="qsh-go" data-d="1" ${QSH.i < n - 1 ? '' : 'disabled'}>التالي</button>` : `<button class="btn accent" data-act="qsh-rev">اكشف الجواب</button>`}</div>`;
}
ACTS['qsh-rev'] = () => { QSH.show = true; qShowRender(); };
ACTS['qsh-go'] = t => { QSH.i = Math.max(0, Math.min(QSH.list.length - 1, QSH.i + Number(t.dataset.d))); QSH.show = false; qShowRender(); };
ACTS['qsh-x'] = () => { const el = document.getElementById('qsh'); if (el) el.remove(); document.body.classList.remove('qsh-on'); };
ACTS['t-q-open'] = t => { const id = t.dataset.id, kb = document.activeElement === t; QS.open = QS.open === id ? null : id; const l = document.getElementById('qlist'); if (l) { l.innerHTML = qListHtml(); if (kb) { const n = l.querySelector('[data-id="' + id + '"][role="button"]'); if (n) n.focus({ preventScroll: true }); } } };
ACTS['t-q-share1'] = t => qShareIds([t.dataset.id]);
ACTS['t-q-del2'] = t => {
  const id = t.dataset.id, i = QS.list.findIndex(x => x.id === id); if (i < 0) return;
  const [q] = QS.list.splice(i, 1); QS.open = null; qDupIndex(); renderQuestions();
  snack('سيُحذف السؤال خلال ثوانٍ', () => { QS.list.splice(i, 0, q); qDupIndex(); renderQuestions(); },
    async () => { const { error } = await sb.from('questions').delete().eq('id', id); if (error) { toast('تعذّر حذف السؤال، أُعيد إلى القائمة'); await tQuestions(); } });
};
/* one plain sentence about the bank; details on tap */
function qOk(){
  const n = QS.list.filter(q => q.status === 'approved').length + qPicked().length, days = Math.floor(n / QPD), low = days < 14;
  return `<button class="qok${low ? ' low' : ''}" data-act="t-q-bankinfo"><span class="qok-d"></span><span class="grow"><b>عند طلبتك ${n} سؤالاً</b><small>${low ? `أضف ${14 * QPD - n} سؤالاً لتكفي أسبوعين` : `تكفيهم ${daysAr(days)}`}</small></span><i class="qok-c">‹</i></button>`;
}
ACTS['t-q-bankinfo'] = () => modal(`<h3>الأسئلة المتاحة لطلبتك</h3>${qBank()}<p class="sub">كل طالب يلعب ${QPD} أسئلة في اليوم تقريباً، فكل ${QPD} أسئلة تكفي يوماً.</p><button class="btn soft" data-act="close-modal">تمام</button>`);
/* ready-made (public) questions: subject → stage/grade → lesson → questions */
const QG = [['general', '🌍', 'معلومات عامة'], ['quick', '⚡', 'سرعة بديهة'], ['curriculum', '📚', 'أسئلة منهج']];
const NO_LESSON = '__none';
const qGlobCu = q => q.qtype === 'curriculum' && q.curriculum_id && CU.list.find(c => c.id === q.curriculum_id);
const qGlobSubj = q => { const c = qGlobCu(q); return c ? c.subject : 'مناهج أخرى'; };
function qGroups(){
  if (!QS.glob.length) return '<div class="card center muted">بنك الأسئلة فاضي حالياً.</div>';
  const cnt = {}; QS.glob.filter(q => q.qtype === 'curriculum').forEach(q => { const s = qGlobSubj(q); cnt[s] = (cnt[s] || 0) + 1; });
  const all = [...new Set(SUBJ_MAIN.concat(Object.keys(cnt)))].filter(s => cnt[s]), my = mySubjects();
  const subs = my.length ? all.filter(s => my.includes(s)) : all, other = my.length ? all.filter(s => !my.includes(s)) : [];
  const kinds = QG.filter(g => g[0] !== 'curriculum').map(g => [g, QS.glob.filter(q => q.qtype === g[0]).length]).filter(x => x[1]);
  const stages = s => [...new Set(QS.glob.filter(q => qGlobSubj(q) === s).map(q => { const c = qGlobCu(q); return c ? STAGE_AR[c.stage] : ''; }).filter(Boolean))].join('، ');
  const subBtn = s => `<button class="qsub" data-act="q-gsubj" data-s="${esc(s)}" style="--c:${SUBJ_COLOR(s)}"><span class="qsub-ic">${esc(subjMark(s))}</span><span class="grow"><b>${esc(s)}</b>${stages(s) ? `<small>${stages(s)}</small>` : ''}</span><em>${cnt[s]}</em><i>‹</i></button>`;
  return `<p class="sub q-ro">بنك أسئلة جاهزة. تصفّحه وأضف منه ما تريد إلى «أسئلتي»، وما يدخل تحدياتك إلا اللي تضيفه.</p>
    ${subs.length ? `<div class="qr-h">${my.length ? 'موادي' : 'أسئلة المناهج'}</div><div class="qsubs">${subs.map(subBtn).join('')}</div>` : my.length ? '<div class="card center muted">ما فيه أسئلة في البنك لموادك بعد.</div>' : ''}
    ${other.length ? `<details class="q-other"><summary>مواد أخرى (${other.length})</summary><div class="qsubs">${other.map(subBtn).join('')}</div></details>` : ''}
    ${!my.length && subs.length ? `<button class="q-mysub" data-act="go" data-h="#/t/opt/prof_subject">${ic('edit')} اختر موادك عشان تطلع أول</button>` : ''}
    ${kinds.length ? `<div class="qr-h">أسئلة عامة</div><div class="qsubs">${kinds.map(([g, n]) => `<button class="qsub" data-act="q-grp" data-g="${g[0]}" style="--c:${g[0] === 'quick' ? '#FF9500' : '#34C759'}"><span class="qsub-ic">${g[1]}</span><span class="grow"><b>${g[2]}</b></span><em>${n}</em><i>‹</i></button>`).join('')}</div>` : ''}`;
}
function qGlobGrades(subj){
  const qs = QS.glob.filter(q => q.qtype === 'curriculum' && qGlobSubj(q) === subj), cnt = {};
  qs.forEach(q => { const k = q.curriculum_id || '-'; cnt[k] = (cnt[k] || 0) + 1; });
  const cus = CU.list.filter(c => c.subject === subj && cnt[c.id]);
  const stg = STAGE_ORDER.filter(k => cus.some(c => c.stage === k));
  if (!stg.length) return '<div class="card center muted">لا توجد أسئلة في البنك في هذه المادة بعد.</div>';
  return `<div class="qs-stages">${stg.map(k => { const have = cus.filter(c => c.stage === k).sort((a, b) => (a.grade || 0) - (b.grade || 0));
      const soon = [];
      const all = have.map(c => ({ g: c.grade || 0, c })).concat(soon.map(g => ({ g }))).sort((a, b) => a.g - b.g);
      return `<div class="qr-h">${STAGE_AR[k]}</div><div class="qsubs">${all.map(x => x.c
        ? `<button class="qsub" data-act="q-gcu" data-id="${x.c.id}"><span class="qsub-n">${x.g || '•'}</span><span class="grow"><b>${gradeAr(x.c)}</b><small>${cnt[x.c.id]} سؤالاً</small></span><i>‹</i></button>`
        : `<div class="qsub soon"><span class="qsub-n">${x.g}</span><span class="grow"><b>الصف ${GRADES[x.g - 1]}</b><small>قريباً</small></span></div>`).join('')}</div>`; }).join('')}</div>`;
}
function qGlobLessons(cu){
  const qs = QS.glob.filter(q => q.curriculum_id === cu), cnt = {}, order = [];
  const P = QS.pick || new Set(), got = {};
  qs.forEach(q => { const k = q.lesson || NO_LESSON; if (!cnt[k]) order.push(k); cnt[k] = (cnt[k] || 0) + 1; if (P.has(q.id)) got[k] = (got[k] || 0) + 1; });
  if (!qs.length) return '<div class="card center muted">لا توجد أسئلة في هذا الصف بعد.</div>';
  const ls = order.filter(k => k !== NO_LESSON).concat(cnt[NO_LESSON] ? [NO_LESSON] : []);
  return `<div class="qr-h">الدروس (${ls.length})</div>${ls.map((k, i) => `<div class="qgrp-w"><button class="qgrp" data-act="q-gles" data-l="${esc(k)}"><span class="qgrp-e qr-n">${k === NO_LESSON ? '•' : i + 1}</span><span class="grow"><b>${k === NO_LESSON ? 'بدون درس محدد' : esc(k)}</b><small>${cnt[k]} سؤالاً${got[k] ? ` · <b class="qi2-pk" style="display:inline">✓ أضفت ${got[k] === cnt[k] ? 'الكل' : got[k]}</b>` : ''}</small></span><i>‹</i></button>${got[k] === cnt[k] ? `<button class="qgrp-tg on" data-act="q-les-tg" data-l="${esc(k)}" data-on="0" aria-label="إزالة الدرس من أسئلتي">${ic('check')}</button>` : `<button class="qgrp-tg" data-act="q-les-tg" data-l="${esc(k)}" data-on="1" aria-label="أضف الدرس إلى أسئلتي">${ic('plus')}</button>`}</div>`).join('')}
    <button class="q-flat" data-act="q-gles" data-l="">عرض كل أسئلة الصف (${qs.length})</button>`;
}
ACTS['q-grp'] = t => { T.qf.g = t.dataset.g; T.qf.gs = ''; T.qf.gcu = ''; T.qf.gl = null; QS.open = null; renderQuestions(); scrollTo(0, 0); };
ACTS['q-gsubj'] = t => { T.qf.g = 'curriculum'; T.qf.gs = t.dataset.s; T.qf.gcu = ''; T.qf.gl = null; QS.open = null; renderQuestions(); scrollTo(0, 0); };
ACTS['q-gcu'] = t => { T.qf.gcu = t.dataset.id; T.qf.gl = null; QS.open = null; renderQuestions(); scrollTo(0, 0); };
ACTS['q-gles'] = t => { T.qf.gl = t.dataset.l; QS.open = null; renderQuestions(); scrollTo(0, 0); };
/* curriculum tree: subject → stage/grade → questions */
const SUBJ_MAIN = ['اللغة العربية', 'التربية الإسلامية', 'الرياضيات', 'العلوم', 'اللغة الإنجليزية', 'الاجتماعيات'];
const STAGE_ORDER = ['primary', 'middle', 'secondary', 'university'];
function qPicked(){ const P = QS.pick || new Set(); return QS.glob.filter(q => P.has(q.id)).map(q => Object.assign(q, { status: 'approved', _pk: true })); }
function qStatusSrc(){ const f = T.qf; return f.status === 'global' ? QS.glob.filter(q => QS.searchOn || ((!f.g || q.qtype === f.g) && (!f.gcu || q.curriculum_id === f.gcu) && (!f.gl || (q.lesson || NO_LESSON) === f.gl))) : QS.list.filter(q => q.status === f.status).concat(f.status === 'approved' ? qPicked() : []); }
function qCuIds(subj){ return new Set(CU.list.filter(c => c.subject === subj).map(c => c.id)); }
function qInScope(q){
  const f = T.qf;
  if (f.cu) return q.curriculum_id === f.cu;
  if (f.subj === 'none') return !q.curriculum_id || !CU.list.some(c => c.id === q.curriculum_id);
  if (f.subj && f.subj !== '__list') return qCuIds(f.subj).has(q.curriculum_id);
  return true;
}
function qFiltered(){
  const f = T.qf, s = qNorm(QS.q);
  return qStatusSrc().filter(q => (QS.searchOn || f.status !== 'approved' || qInScope(q)) && (f.level === 'all' || q.level === f.level) && (f.type === 'all' || q.qtype === f.type) && (!s || qNorm(q.body + ' ' + q.options.join(' ')).includes(s)));
}
function gradeAr(c){ if (!c.grade) return 'كل ' + (c.stage === 'university' ? 'السنوات' : 'الصفوف'); return c.stage === 'university' ? 'السنة ' + c.grade : 'الصف ' + (GRADES[c.grade - 1] || c.grade); }
function qCrumb(){
  const f = T.qf; if (QS.searchOn) return '';
  if (f.status === 'global') {
    if (!f.g) return '';
    const parts = [`<button data-act="q-grp" data-g="">بنك الأسئلة</button>`];
    if (f.g !== 'curriculum' || !f.gs) { const g = QG.find(x => x[0] === f.g); parts.push(`<b>${g[1]} ${g[2]}</b>`); }
    else { const c = f.gcu && CU.list.find(x => x.id === f.gcu);
      parts.push(c ? `<button data-act="q-gsubj" data-s="${esc(f.gs)}">${esc(f.gs)}</button>` : `<b>${esc(f.gs)}</b>`);
      if (c) parts.push(f.gl != null ? `<button data-act="q-gcu" data-id="${c.id}">${STAGE_AR[c.stage]} · ${gradeAr(c)}</button>` : `<b>${STAGE_AR[c.stage]} · ${gradeAr(c)}</b>`);
    }
    return qBackBar(parts); }
  if (f.status === 'draft') return qBackBar([`<button data-act="t-qs" data-v="approved">أسئلتي</button>`, '<b>تنتظر مراجعتك</b>']);
  if (!f.subj) return '';
  const c = f.cu && CU.list.find(x => x.id === f.cu);
  const parts = [`<button data-act="q-nav" data-s="">كل المواد</button>`];
  if (f.subj === '__list') parts.push('<b>كل الأسئلة</b>');
  else if (f.subj === 'none') parts.push('<b>بدون منهج</b>');
  else { parts.push(c ? `<button data-act="q-nav" data-s="${esc(f.subj)}">${esc(f.subj)}</button>` : `<b>${esc(f.subj)}</b>`);
    if (c) parts.push(`<b>${STAGE_AR[c.stage]} · ${gradeAr(c)}${c.title ? ' · ' + esc(c.title) : ''}</b>`); }
  return qBackBar(parts);
}
// Clear back: a big «‹ parent» button (goes up one level) + the current place as a heading.
function qBackBar(parts){
  let i = parts.length - 1; while (i >= 0 && !parts[i].startsWith('<button')) i--;
  if (i < 0) return '';
  const up = parts[i].replace('<button ', `<button class="q-back-b" aria-label="رجوع" `).replace('>', `>${ic('back')}<span>`).replace('</button>', '</span></button>');
  const here = parts.slice(i + 1).map(p => p.replace(/<\/?b>/g, '')).join(' · ');
  return `<nav class="q-back">${up}</nav>${here ? `<h2 class="q-here">${here}</h2>` : ''}`;
}
const SUBJ_MARK = { 'اللغة العربية': 'ع', 'التربية الإسلامية': 'إ', 'الرياضيات': '÷', 'العلوم': '⚗', 'اللغة الإنجليزية': 'En', 'الاجتماعيات': 'ج', 'الحاسوب': '</>' };
const subjMark = s => SUBJ_MARK[s] || s.replace(/^(اللغة|التربية)\s+/, '').replace(/^ال/, '').slice(0, 1);
function qFolders(){
  const src = qStatusSrc(), cnt = {}; let none = 0;
  src.forEach(q => { const c = q.curriculum_id && CU.list.find(x => x.id === q.curriculum_id); if (c) cnt[c.subject] = (cnt[c.subject] || 0) + 1; else none++; });
  const subs = [...new Set(SUBJ_MAIN.concat(CU.list.map(c => c.subject)))].filter(s => cnt[s]);
  const stages = s => [...new Set(CU.list.filter(c => c.subject === s).map(c => STAGE_AR[c.stage]))].join('، ');
  const row = (act, val, color, mark, name, sub, n) => `<div class="sw-row q-swr"><div class="sw-act"><div class="sw-r"><button class="del" data-act="q-clear" data-s="${esc(val)}"><i>${ic('trash')}</i><span>حذف</span></button></div><div class="sw-l"></div></div><button class="qsub sw-main" data-act="${act}" data-s="${esc(val)}" style="--c:${color}"><span class="qsub-ic">${mark}</span><span class="grow"><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><em>${n}</em><i>‹</i></button></div>`;
  return `<div class="qsubs">${subs.map(s => row('q-nav', s, SUBJ_COLOR(s), esc(subjMark(s)), s, stages(s), cnt[s])).join('')}${none ? row('q-nav', 'none', '#8E8E93', ic('help'), 'عام وسرعة بديهة', '', none) : ''}</div>
    <p class="q-swhint">اسحب المادة لليسار لحذفها</p><div class="qsub-l"><button class="link" data-act="q-subj-pick">${ic('plus')} مادة أو صف جديد</button>${src.length > 5 ? '<button class="link" data-act="q-nav" data-s="__list">كل الأسئلة</button>' : ''}</div>`;
}
ACTS['q-subj-pick'] = () => sheet('اختر المادة', [...new Set(SUBJ_MAIN.concat(CU.list.map(c => c.subject)))].map(x => ({ act: 'm-run', attrs: `data-a="q-nav" data-s="${esc(x)}"`, icon: 'layers', label: esc(x) }))
  .concat([null, { act: 'm-run', attrs: 'data-a="q-subj-add"', icon: 'plus', label: 'مادة أخرى' }]));
function qEmpty(){
  return `<div class="q-empty2"><div class="q-empty2-ic">📝</div><b>ما عندك أسئلة بعد</b><p>التحديات تلعب من «أسئلتي» بس. اكتب أسئلتك بالزر فوق، أو أضف من بنك الأسئلة (${QS.glob.length} سؤالاً) درساً كاملاً بضغطة.</p><button class="btn" data-act="t-qs" data-v="global">${ic('plus')} أضف من بنك الأسئلة</button></div>`;
}
function qSubjectView(subj){
  // «أسئلتي» › subject: only the grades that actually have questions (adding is via «إضافة سؤال» / the bank).
  const src = qStatusSrc(), cnt = {}; src.forEach(q => { if (q.curriculum_id) cnt[q.curriculum_id] = (cnt[q.curriculum_id] || 0) + 1; });
  const mine = CU.list.filter(c => c.subject === subj && cnt[c.id]);
  if (mine.length < 2) return '';
  const ttl = c => c.title && c.owner_id ? ' · ' + esc(c.title) : '';
  return `<div class="qs-gr qs-gr-flat">${STAGE_ORDER.flatMap(k => mine.filter(c => c.stage === k).sort((a, b) => (a.grade || 0) - (b.grade || 0))).map(c => `<button class="qs-g on" data-act="q-nav-cu" data-id="${c.id}"><b>${STAGE_AR[c.stage]} · ${gradeAr(c)}${ttl(c)}</b><em>${cnt[c.id]}</em></button>`).join('')}</div>`;
}
function qListHtml(){
  const f = T.qf, ro = f.status === 'global';
  if (ro && !QS.searchOn && !f.g) return qGroups();
  if (ro && !QS.searchOn && f.g === 'curriculum' && f.gs && !f.gcu) return qGlobGrades(f.gs);
  if (ro && !QS.searchOn && f.gcu && f.gl == null) return qGlobLessons(f.gcu);
  if (!QS.list.length && !qPicked().length && !ro && !f.cu && !f.subj && !QS.searchOn) return qEmpty();
  if (f.status === 'approved' && !QS.searchOn && !f.subj) return qFolders();
  const list = qFiltered();
  if (ro && !QS.searchOn && f.gcu && f.gl != null) return qLesHead(list) + qRoList(list);
  const head = f.status === 'approved' && !QS.searchOn && f.subj && !['none', '__list'].includes(f.subj) && !f.cu ? qSubjectView(f.subj) : '';
  const addHere = f.cu ? `<button class="q-addhere" data-act="t-q-add-menu">${ic('plus')} إضافة أسئلة لهذا المنهج</button>` : '';
  if (!list.length) return head + `<div class="card center muted">${QS.searchOn ? 'لا نتائج للبحث.' : f.cu ? 'لا توجد أسئلة في هذا المنهج بعد.' : f.status === 'draft' ? 'لا توجد أسئلة بانتظار المراجعة.' : 'لا توجد أسئلة هنا.'}</div>` + addHere;
  const clr = !ro && f.status === 'approved' && f.subj && !QS.selOn ? `<button class="q-clear" data-act="q-clear">${ic('trash')} ${list.every(q => q._pk) ? 'إزالة' : 'حذف'} كل أسئلة ${f.subj === 'none' ? 'عام وسرعة بديهة' : f.subj === '__list' ? 'أسئلتي' : f.cu ? 'هذا الصف' : esc(f.subj)} (${list.length})</button>` : '';
  return head + (head ? `<div class="qs-lh">كل أسئلة ${esc(f.subj)} (${list.length})</div>` : '') + (ro ? qRoList(list) : list.map(q => qItem(q, ro)).join('')) + addHere + clr;
}
// Ready questions: the ones in «أسئلتي» first, the rest below, dimmed, under their own heading.
function qRoList(list){
  const P = QS.pick || new Set(), inn = list.filter(q => P.has(q.id)), out = list.filter(q => !P.has(q.id));
  return (inn.length && out.length ? `<div class="qs-lh in">${ic('check')} في أسئلتي، تدخل التحديات (${inn.length})</div>` : '') + inn.map(q => qItem(q, true)).join('')
    + (out.length && inn.length ? `<div class="qs-lh out">مو مضافة، ما تدخل التحديات (${out.length})</div>` : '') + out.map(q => qItem(q, true)).join('');
}
ACTS['q-nav'] = t => { if (t.classList.contains('open')) { t.classList.remove('open'); t.style.transform = ''; t.dataset.off = 0; return; } T.qf.subj = t.dataset.s; T.qf.cu = ''; QS.selOn = false; QS.sel.clear(); renderQuestions(); scrollTo(0, 0); };
ACTS['q-nav-cu'] = t => { T.qf.cu = t.dataset.id; renderQuestions(); scrollTo(0, 0); };
ACTS['q-cu-new'] = async t => {
  const row = { owner_id: T.user.id, subject: T.qf.subj, stage: t.dataset.st, grade: Number(t.dataset.g), title: null };
  const { data, error } = await sb.from('curricula').insert(row).select().single();
  if (error) return toast(errMsg(error));
  CU.list.push(data); T.qf.cu = data.id; toast(`تمت إضافة ${STAGE_AR[data.stage]} · ${gradeAr(data)}`); renderQuestions();
};
ACTS['q-subj-add'] = async () => {
  const v = await ask('اكتب اسم المادة', { title: 'مادة جديدة', input: '', placeholder: 'مثال: المكتبة', ok: 'متابعة' });
  if (v && v.trim()) { SUBJ_MAIN.push(v.trim().slice(0, 60)); T.qf.subj = v.trim().slice(0, 60); T.qf.cu = ''; renderQuestions(); }
};
function qSelBar(){
  if (!QS.selOn) return '';
  const n = QS.sel.size;
  return `<div class="q-selbar"><button class="btn sm ghost" data-act="t-q-selall">الكل</button><b>${n} محدد</b><span class="grow"></span>
    ${[...QS.sel].some(id => QS.pick && QS.pick.has(id)) ? `<button class="btn sm" data-act="t-q-bulk-unpick">${ic('x')} إزالة</button>` : `<button class="btn sm" data-act="t-q-bulk" data-s="approved" ${n ? '' : 'disabled'}>${ic('check')} إتاحة</button>`}
    <button class="btn sm soft" data-act="t-q-bulk-more" ${n ? '' : 'disabled'}>${ic('more')}</button>
    <button class="icon-btn" data-act="t-q-selx" aria-label="إلغاء التحديد">${ic('x')}</button></div>`;
}
function renderQuestions(){
  if (sjOn()) return tSubjPage();
  const f = T.qf; if (!f.type) f.type = 'all';
  if (!['approved', 'draft', 'global'].includes(f.status)) f.status = 'approved';
  const nd = QS.list.filter(q => q.status === 'draft').length;
  if (f.status === 'draft' && !nd) f.status = 'approved';
  const ro = f.status === 'global', mine = !ro;
  const pills = (k, xs) => `<div class="q-pills">${xs.map(x => `<button class="${f[k] === x[0] ? 'on' : ''}" data-act="t-qf-p" data-k="${k}" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>`;
  const search = QS.searchOn ? `<div class="q-sp"><label class="q-search">${ic('search')}<input class="q-q" type="search" placeholder="اكتب كلمة من السؤال…" value="${esc(QS.q || '')}"></label>
      <span class="q-pl">الصعوبة</span>${pills('level', [['all', 'الكل'], ['easy', '🟢 سهل'], ['medium', '🟡 متوسط'], ['hard', '🔴 صعب']])}
      <span class="q-pl">النوع</span>${pills('type', [['all', 'الكل'], ['curriculum', 'منهج'], ['general', 'عام'], ['quick', 'سرعة بديهة']])}</div>` : '';
  const top = `<button class="icon-btn${QS.searchOn ? ' on' : ''}" data-act="t-q-search" aria-label="بحث">${ic(QS.searchOn ? 'x' : 'search')}</button>`;
  const body = `${search}
    ${f.from3 ? '' : `<div class="seg2 q-tabs2"><button class="${mine ? 'on' : ''}" data-act="t-qs" data-v="approved">أسئلتي</button><button class="${ro ? 'on' : ''}" data-act="t-qs" data-v="global">بنك الأسئلة</button></div>`}
    ${QS.searchOn || (ro ? f.g : f.subj || f.status === 'draft') ? '' : qOk()}
    ${mine && !QS.selOn && !QS.searchOn ? `<div class="q-addrow"><button class="btn q-addbig" data-act="t-q-add">${ic('plus')} إضافة سؤال</button><button class="btn soft" data-act="t-q-add-menu">استيراد مجموعة</button>${QS.list.length || qPicked().length ? `<button class="icon-btn" data-act="t-q-more" aria-label="المزيد">${ic('more')}</button>` : ''}</div>` : ''}
    ${mine && nd && f.status !== 'draft' && !QS.searchOn ? `<button class="q-ban" data-act="t-qs" data-v="draft"><span>⏳ ${nd === 1 ? 'سؤال واحد ينتظر' : nd === 2 ? 'سؤالان ينتظران' : nd + ' أسئلة تنتظر'} مراجعتك</span><u>راجعها</u></button>` : ''}
    ${f.status === 'draft' && nd > 1 && !QS.selOn ? `<button class="btn accent" data-act="t-q-approve-all">${ic('check')} إتاحة الكل (${nd})</button>` : ''}
    ${qSelBar()}
    ${f.from3 && f.gl != null ? '' : qCrumb()}<div id="qlist" class="qi-list">${qListHtml()}</div>
    <input type="file" id="qxl" accept=".xlsx,.xls,.csv" class="hide" data-change="t-q-chosen"><input type="file" id="qocr" accept="image/*" class="hide" data-change="t-q-ocr-chosen">`;
  const home3 = f.status === 'approved' && !QS.searchOn && !f.subj && !QS.selOn;
  if (home3) { T.qf.from3 = false; return view('الأسئلة', q3Home() + `<input type="file" id="qxl" accept=".xlsx,.xls,.csv" class="hide" data-change="t-q-chosen"><input type="file" id="qocr" accept="image/*" class="hide" data-change="t-q-ocr-chosen">`, 'questions'); }
  view('الأسئلة', (T.qf.from3 ? `<button class="q3-back" data-act="q-home3">‹ رجوع لأسئلتي</button>` : '') + body, 'questions', top);
}
/* redesigned «أسئلتي»: the teacher's lessons with on/off switches */
function q3Cus(){
  const P = QS.pick || new Set(), ids = new Set();
  QS.glob.forEach(q => { if (q.curriculum_id && P.has(q.id)) ids.add(q.curriculum_id); });
  QS.list.forEach(q => { if (q.curriculum_id && q.status === 'approved') ids.add(q.curriculum_id); });
  return CU.list.filter(c => ids.has(c.id));
}
function q3Home(){
  const P = QS.pick || new Set(), own = QS.list.filter(q => q.status === 'approved' && !q.lesson).length, nd = QS.list.filter(q => q.status === 'draft').length;
  const cuOf = id => CU.list.find(c => c.id === id);
  // chosen lessons = picked ready questions grouped by curriculum + lesson
  const G = {}; QS.glob.forEach(q => { if (!P.has(q.id) || !q.curriculum_id) return; const k = q.curriculum_id + '|' + (q.lesson || NO_LESSON); (G[k] = G[k] || { cu: q.curriculum_id, l: q.lesson || NO_LESSON, n: 0 }).n++; });
  QS.list.forEach(q => { if (q.status !== 'approved' || !q.lesson || !q.curriculum_id) return; const k = q.curriculum_id + '|' + q.lesson; (G[k] = G[k] || { cu: q.curriculum_id, l: q.lesson, n: 0 }).n++; });
  const mine = Object.values(G).filter(g => cuOf(g.cu)); QS.mine3 = mine;
  if (!mine.some(g => g.cu === T.qf.cu3)) T.qf.cu3 = mine.length ? mine[0].cu : '';
  const total = own + mine.reduce((a, g) => a + g.n, 0), days = Math.floor(total / QPD);
  const tiles = mine.map((g, i) => { const c = cuOf(g.cu); return `<button class="q4-mt${QS.new3 === g.cu + '|' + g.l ? ' new' : ''}" data-act="q4-les" data-i="${i}"><span class="e">${SUBJ_EMOJI[c.subject] || '📘'}</span><b>${g.l === NO_LESSON ? 'أسئلة بدون درس' : esc(g.l)}</b><small>${esc(q4Gr(c))} · ${g.n} سؤال</small></button>`; }).join('')
    + (own ? `<button class="q4-mt self" data-act="q4-own"><span class="e">${SI(20)}</span><b>أسئلتي الخاصة</b><small>${own} سؤال</small></button>` : '');
  QS.new3 = null;
  const subs = q4Subjects(), mySub = new Set(mine.map(g => cuOf(g.cu).subject));
  const bank = subs.sort((x, y) => mySub.has(y.s) - mySub.has(x.s)).map(x => `<button class="q4-st${mySub.has(x.s) ? ' mine' : ''}" data-act="q4-subj" data-s="${esc(x.s)}"><span class="e">${SUBJ_EMOJI[x.s] || '📘'}</span>${esc(x.s)}<small>${x.n} درس</small></button>`).join('');
  const ownAll = QS.list.filter(q => (q.status === 'approved' || q.status === 'draft') && !q.lesson).length;
  const ownTile = ownAll ? `<button class="q4-st${own ? ' mine' : ''}" data-act="q4-own"><span class="e">✍️</span>أسئلتي الخاصة<small>${own} من ${ownAll} شغّالة</small></button>` : '';
  /* v129: one square per subject; subjects with chosen lessons are green with ✓ and come first */
  const st = {}; mine.forEach(g => { const sj = cuOf(g.cu).subject; (st[sj] = st[sj] || { l: 0, n: 0 }); st[sj].l++; st[sj].n += g.n; });
  const sq = subs.sort((x, y) => (!!st[y.s]) - (!!st[x.s])).map(x => { const m = st[x.s]; return `<button class="q5-sb${m ? ' on' : ''}" data-act="q4-subj" data-s="${esc(x.s)}"><span class="e">${SUBJ_EMOJI[x.s] || '📘'}</span><b>${esc(x.s)}</b><small>${m ? `${m.l} ${m.l === 1 ? 'درس' : 'دروس'} · ${m.n} سؤال` : x.n + ' درس'}</small></button>`; });
  /* v261 (Khalid): «موادي» (profile subjects + ones with active lessons + own) first, then «مواد أخرى» */
  const myS = new Set(mySubjects()); if (!myS.size) Object.keys(st).forEach(k => myS.add(k)); /* v384 (Khalid): «موادي» = subjects in his account only; a ✓ subject outside them sits in «مواد أخرى», still green */ const keyOf = h => (h.match(/data-s="([^"]*)"/) || [])[1];
  let sqMine = sq.filter(h => myS.has(keyOf(h)) || (!myS.size && st[keyOf(h)])), sqOther = sq.filter(h => !sqMine.includes(h));
  /* v381 (UX review): a new teacher with no subjects of his own sees the bank subjects as «موادي», no empty section */
  /* v382 (Khalid): subjects in his account always sit in «موادي», even when the bank has nothing for them yet */
  const have = new Set(subs.map(x => x.s));
  mySubjects().filter(x => !have.has(x)).forEach(x => sqMine.push(`<button class="q5-sb q5-emp" data-act="q5-empty" data-s="${esc(x)}"><span class="e">${SUBJ_EMOJI[x] || '📘'}</span><b>${esc(x)}</b><small>أضف أسئلتك</small></button>`));
  /* v561 (Khalid): a ticked subject from «مواد أخرى» must show on the main screen */
  { const onO = sqOther.filter(h => / on"/.test(h)); if (onO.length) { sqOther = sqOther.filter(h => !onO.includes(h)); sqMine = sqMine.filter(h => / on"/.test(h)).concat(onO, sqMine.filter(h => !/ on"/.test(h))); } }
  if (!sqMine.length) { sqMine = sqOther; sqOther = []; }
  if (ownAll) sqMine.splice(own ? sqMine.filter(h => / on"/.test(h)).length : sqMine.length, 0, `<button class="q5-sb${own ? ' on' : ''}" data-act="q4-own"><span class="e">${SI(20)}</span><b>أسئلتي الخاصة</b><small>${own ? own + ' شغّالة' : ownAll + ' سؤال'}</small></button>`);
  if (0) sq.splice(own ? Object.keys(st).length : sq.length, 0, `<button class="q5-sb${own ? ' on' : ''}" data-act="q4-own"><span class="e">${SI(20)}</span><b>أسئلتي الخاصة</b><small>${own ? own + ' شغّالة' : ownAll + ' سؤال'}</small></button>`);
  QS.oth = sqOther; /* v434 (Khalid «الصفحة طويلة»): other subjects live in a sheet */
  const gen = NW_GEN.map(([k, e, n]) => { const c = qGenQs(k).length; return `<button class="q5-sb q5-gen${c ? '' : ' soon'}" data-act="q5-gen" data-t="${k}"><span class="e">${e}</span><b>${n}</b><small>${c ? c + ' سؤال' : 'قريباً'}</small></button>`; }).join('');
  return `<div class="q4">
    ${total ? '' : `<div class="emp q3-emp"><div class="emp-r"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M9 8h6M9 12h6M9 16h3"/></svg></div><b>ما عندك أسئلة بعد</b><small>اختر مادتك تحت وعلّم ✓ الدروس، أو أضف أسئلتك.</small><button class="emp-add" data-act="q3-add"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>أضف سؤال</button></div>`}
    ${total ? `<button class="emp-add q3-add" data-act="q3-add"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>أضف سؤال</button><div class="q3-cap${days >= 7 ? '' : ' low'}">أسئلتك تكفي ${daysAr(days)}${days >= 7 ? '' : ' · الأفضل أسبوع'}</div>` : ''}
    <div class="q5-lbl q5-lr"><span>موادي</span></div>
    <div class="q5-sq${sqMine.length === 1 ? ' one' : ''}">${sqMine.join('')}</div>
    <details class="q5-od"><summary class="q5-orow"><span class="grow">مواد أخرى${sqOther.length ? ' (' + sqOther.length + ')' : ''}</span><span class="q4-chev">‹</span></summary>${sqOther.length ? `<div class="q5-sq">${sqOther.join('')}</div>` : ''}<button class="q5-newl" data-act="q5-newsubj">＋ مادتي مو موجودة</button></details>
    <div class="q5-lbl">أسئلة منوّعة</div><div class="q5-sq q5-g3">${gen}</div>
    </div>`;
}
ACTS['q5-oth'] = () => modal(`<div class="aw-sheet q5-osh"><h3>مواد أخرى</h3>${(QS.oth || []).length ? `<div class="q5-sq">${QS.oth.join('')}</div>` : ''}<button class="q5-newl" data-act="q5-newsubj">＋ مادتي مو موجودة</button></div>`);
const q4Gr = c => c.grade ? (c.stage === 'university' ? 'سنة ' + c.grade : (GRADES[c.grade - 1] || c.grade)).replace(/^ال/, '') : (STAGE_AR[c.stage] || '');
// curricula that fit the teacher's classes (grade from the class name, else the whole stage)
function q4Fit(){
  const cls = QS.cls3 || []; if (!cls.length) return () => true;
  const g = new Set(), st = new Set(); cls.forEach(c => { const n = nwGrade(c); if (n && c.stage) g.add(c.stage + '|' + n); else if (c.stage) st.add(c.stage); });
  return c => g.has(c.stage + '|' + c.grade) || st.has(c.stage) || (!c.grade && [...g].some(k => k.startsWith(c.stage + '|')));
}
function q4Subjects(){
  const fit = q4Fit(), have = {}; QS.glob.forEach(q => { if (q.curriculum_id) (have[q.curriculum_id] = have[q.curriculum_id] || new Set()).add(q.lesson || NO_LESSON); });
  let list = CU.list.filter(c => have[c.id] && fit(c)); if (!list.length) list = CU.list.filter(c => have[c.id]);
  const ownHas = c => (((T.settings || {}).myLes || {})[c.id] || []).length || QS.list.some(q => q.curriculum_id === c.id);
  CU.list.forEach(c => { if (!list.includes(c) && (c.id === QS.newCu || ((!c.owner_id || c.owner_id === T.user.id) && ownHas(c)))) list.push(c); });
  const by = {}; list.forEach(c => { (by[c.subject] = by[c.subject] || { s: c.subject, cus: [], n: 0 }); by[c.subject].cus.push(c); by[c.subject].n += Object.keys(q4By(c.id)).length; });
  return Object.values(by);
}
const q4Key = (cu, l) => cu + '|' + l;
const q4LN = (cu, l) => l === NO_LESSON ? 'أسئلة بدون درس' : ((((T.settings || {}).lesName) || {})[q4Key(cu, l)] || l);
const q4On = q => q.owner_id ? q.status === 'approved' : !!(QS.pick && QS.pick.has(q.id));
function q4LesQs(cu, l){ return QS.glob.filter(q => q.curriculum_id === cu && (q.lesson || NO_LESSON) === l).concat(QS.list.filter(q => q.curriculum_id === cu && q.lesson === l && (q.status === 'approved' || q.status === 'draft'))); }
function q4By(cu){
  const by = {}; QS.glob.filter(q => q.curriculum_id === cu).forEach(q => { const l = q.lesson || NO_LESSON; (by[l] = by[l] || []).push(q); });
  QS.list.filter(q => q.curriculum_id === cu && q.lesson && (q.status === 'approved' || q.status === 'draft')).forEach(q => { (by[q.lesson] = by[q.lesson] || []).push(q); });
  ((((T.settings || {}).myLes) || {})[cu] || []).forEach(l => { if (!by[l]) by[l] = []; });
  return by;
}
const q4Mine = (cu, l) => !QS.glob.some(q => q.curriculum_id === cu && (q.lesson || NO_LESSON) === l);
function q4Open(html){ const open = document.querySelector('.modal .q4-sh'); if (open) { const mo = open.closest('.modal'), y = mo ? mo.scrollTop : 0; open.outerHTML = html; if (mo) mo.scrollTop = y; } else { closeModals(); modal(html); } }
function q4SubjSheet(s){
  if (sjOn()) { if (s) QS.subj3 = s; closeModals(); return renderQuestions(); }
  if (s) { QS.subj3 = s; return go('#/t/subj/' + encodeURIComponent(s)); }
  const x = q4Subjects().find(y => y.s === s); if (!x) return;
  x.cus.sort((a, b) => (a.grade || 0) - (b.grade || 0));
  const cu = x.cus.find(c => c.id === QS.subjCu) || x.cus[0]; QS.subjCu = cu.id; QS.subj3 = s; QS.ed4 = false;
  const by = q4By(cu.id);
  const les = Object.keys(by).sort((a, b) => (a === NO_LESSON) - (b === NO_LESSON)); QS.les3 = les;
  /* v371: one mode. Switch = lesson plays in challenges; tapping the name opens its questions */
  q4Open(`<div class="q4-sh"><div class="q4-shh"><span class="e">${SUBJ_EMOJI[s] || '📘'}</span><h3>${esc(s)}</h3><button class="q4-x" data-act="close-modal" aria-label="إغلاق">✕</button></div>
    ${x.cus.length > 1 ? `<div class="q4-chips">${x.cus.map(c => `<button class="${c.id === cu.id ? 'on' : ''}" data-act="q4-gr" data-id="${c.id}">${esc(q4Gr(c))}</button>`).join('')}</div>` : ''}
    <div class="q4-rows">${les.map((l, i) => { const on = by[l].some(q4On), n = by[l].length; return `<div class="q4-rw"><button class="q4-ck${on ? ' added' : ''}" data-act="q4-tg" data-i="${i}" role="checkbox" aria-checked="${on}" aria-label="${esc(q4LN(cu.id, l))}">✓</button><button class="q4-rt" data-act="q4-led" data-i="${i}"><span class="grow"><b>${esc(q4LN(cu.id, l))}</b><small>${n} ${n > 2 && n < 11 ? 'أسئلة' : 'سؤال'}${on ? ' · طلابك يلعبون منه' : ''}${q4Mine(cu.id, l) ? ' · درسك' : ''}</small></span><span class="q4-chev">‹</span></button></div>`; }).join('')}<button class="q4-rnew" data-act="q4-newl">＋ درس جديد</button></div>
    <p class="p3-note">الدرس اللي عليه ✓ يدخل في التحديات</p>
    ${les.some(l => !by[l].some(q4On)) ? `<button class="q4-all" data-act="q4-all">شغّل كل الدروس</button>` : ''}
    ${ADM.st && ADM.st.is && !ADM.st.act && cu.owner_id && cu.owner_id === T.user.id ? `<button class="q4-all" data-act="q4-pub">📢 انشرها للكل</button>` : ''}
    <button class="p3-big" data-act="q4-done">تم</button></div>`);
}
ACTS['q4-pub'] = async t => {
  if (!await ask('تنتقل المادة ودروسها وأسئلتها لبنك الأسئلة، ويقدر كل المعلمين يضيفونها.', { title: 'نشر المادة للكل؟', ok: 'نشر', danger: false })) return;
  t.setAttribute('aria-busy', 'true');
  try { const n = await rpc('admin_publish_curriculum', { p_cu: QS.subjCu }); toast(`انتشرت للكل ✓ (${n} سؤال)`); QS.ed4 = false; await tQuestions(); q4SubjSheet(QS.subj3); }
  catch(e){ t.removeAttribute('aria-busy'); toast(/function|schema cache/i.test(e.message || '') ? 'تحتاج تشغيل ملف admin_publish.sql أول' : errMsg(e)); }
};
ACTS['q4-ed'] = () => { QS.ed4 = !QS.ed4; q4SubjSheet(QS.subj3); };
async function q4SetOn(qs, on){
  const bank = qs.filter(q => !q.owner_id).map(q => q.id), own = qs.filter(q => q.owner_id).map(q => q.id);
  if (bank.length && !await qPickSet(bank, on)) return false;
  if (own.length && !await qOwnSet(own, on)) return false;
  return true;
}
async function q4SaveSettings(){ const { error } = await sb.from('teachers').update({ settings: T.settings }).eq('id', T.user.id); if (error) { toast(errMsg(error)); return false; } return true; }
ACTS['q4-newl'] = async () => {
  const v = await ask('', { title: 'درس جديد', input: '', placeholder: 'اسم الدرس', ok: 'إضافة', danger: false }); const n = (v || '').trim().slice(0, 80); if (!n) return;
  const cu = QS.subjCu, by = q4By(cu); if (by[n]) return toast('فيه درس بنفس الاسم');
  T.settings = T.settings || {}; const m = T.settings.myLes = T.settings.myLes || {}; (m[cu] = m[cu] || []).push(n);
  if (!await q4SaveSettings()) return; q4LedSheet(n);
};
ACTS['q4-led'] = t => { const l = (QS.les3 || [])[+t.dataset.i]; if (l != null) q4LedSheet(l); };
/* v375 (Khalid): bank lessons are fixed: the teacher only switches them on/off (✓) and reports a wrong question.
   His own lessons (or his own subject) stay fully editable. The admin keeps the old controls. */

/* v376 (Khalid «أبي طريقة لعرض الدروس أوضح»): a subject opens ONE page, not stacked sheets.
   Top: lessons on + questions count + bar + «شغّل الكل / طفّ الكل». Each lesson: ✓ circle + name; the name opens its questions inline. */
const SJ = { open: null };
const sjOn = () => location.hash.indexOf('#/t/subj/') === 0;
function tSubjPage(){
  const s = QS.subj3, x = q4Subjects().find(y => y.s === s);
  if (!x) return view(s || 'المادة', '<p class="sub center">ما لقيت هالمادة</p>', 'questions', '', '#/t/questions');
  x.cus.sort((a, b) => (a.grade || 0) - (b.grade || 0));
  const cu = x.cus.find(c => c.id === QS.subjCu) || x.cus[0]; QS.subjCu = cu.id;
  const by = q4By(cu.id); let les = Object.keys(by).sort((a, b) => (a === NO_LESSON) - (b === NO_LESSON));
  { const M = (QS.cl || {})[cu.id] || {}; if (les.some(l => M[l] && M[l].t)) les = les.filter(l => (M[l] && M[l].t) || cu.owner_id || q4Mine(cu.id, l)); } /* v388: official lessons only */
  QS.les3 = les;
  const onL = les.filter(l => by[l].some(q4On)), qn = onL.reduce((n, l) => n + by[l].filter(q4On).length, 0);
  const nq = n => n + ' ' + (n > 2 && n < 11 ? 'أسئلة' : 'سؤال');
  const row = (l, i) => {
    const on = by[l].some(q4On), open = SJ.open === l, qs = open ? q4LesQs(cu.id, l) : [], bank = q4Bank(cu.id, l);
    const inner = !open ? '' : `<div class="sj-qs">${bank && qs.length ? '<p class="sj-note top">🚩 لقيت سؤال غلط؟ اضغطه وبلّغنا</p>' : ''}${qs.map((q, k) => { const ord = q.payload && q.payload.kind === 'order';
        return `<button class="sj-q" data-act="${bank ? 'q4-qv' : 'q4-qe'}" data-id="${q.id}"><em>${k + 1}</em><span class="grow"><b>${esc(q.body)}</b><small>${ord ? 'رتّب' : '✓ ' + esc(q.options[q.correct_index] || '')}</small></span></button>`; }).join('') || '<p class="p3-note">ما فيه أسئلة بعد</p>'}
      ${bank ? ''
        : `<div class="q4-2"><button class="q4-addq" data-act="q4-qe" data-id="">＋ أضف سؤال</button><button class="q4-addq" data-act="q4-imp">📷 صوّر ورقة أسئلة</button></div>
           <div class="sj-ed">${l === NO_LESSON ? '' : '<button data-act="q4-ren">✏️ تغيير الاسم</button>'}<button class="dng" data-act="q4-dell">حذف الدرس</button></div>`}</div>`;
    return `<div class="sj-l${on ? ' on' : ''}${open ? ' open' : ''}"><div class="sj-lh"><button class="q4-ck${on ? ' added' : ''}" data-act="q4-tg" data-i="${i}" role="checkbox" aria-checked="${on}" aria-label="${esc(q4LN(cu.id, l))}">✓</button><button class="sj-lt" data-act="sj-open" data-i="${i}" aria-expanded="${open}"><span class="grow"><b>${esc(q4LN(cu.id, l))}</b><small>${on ? '<i class="sj-on">يطلع لطلابك</i> · ' : ''}${nq(by[l].length)}${q4Mine(cu.id, l) ? ' · درسك' : ''}</small></span><span class="sj-ch">${open ? 'إخفاء' : 'الأسئلة'}</span></button></div>${inner}</div>`;
  };
  view(`${SUBJ_EMOJI_TXT[s] || '📘'} ${s}`,
    (x.cus.length > 1 ? `<div class="q4-chips sj-chips">${x.cus.map(c => `<button class="${c.id === cu.id ? 'on' : ''}" data-act="q4-gr" data-id="${c.id}">${esc(q4Gr(c))}</button>`).join('')}</div>` : '') +
    `<div class="sj-hero"><div class="sj-n"><em>${onL.length}</em> من ${les.length} ${les.length > 2 && les.length < 11 ? 'دروس' : 'درس'} تطلع لطلابك · ${nq(qn)}</div><div class="sj-bar"><i style="width:${les.length ? Math.round(onL.length / les.length * 100) : 0}%"></i></div>
      ${les.some(l => by[l].length) ? `<div class="sj-2"><button data-act="sj-allt">${onL.length < les.length ? 'تحديد الكل' : 'إلغاء تحديد الكل'}</button></div>` : ''}</div>
    <p class="sj-tip">👇 علّم ✓ الدروس اللي تبي طلابك ينسألون منها</p>
    ${sjBlocks(cu, les, by, row, nq) || `<div class="sj-ls">${les.map(row).join('')}<button class="q4-rnew" data-act="q4-newl">＋ درس جديد</button></div>`}
    ${ADM.st && ADM.st.is && !ADM.st.act && cu.owner_id && cu.owner_id === T.user.id ? `<button class="q4-all" data-act="q4-pub">📢 انشرها للكل</button>` : ''}
    <input type="file" id="qxl" accept=".xlsx,.xls,.csv" class="hide" data-change="t-q-chosen"><input type="file" id="qocr" accept="image/*" class="hide" data-change="t-q-ocr-chosen">`,
    'questions', '', SJ.back || '#/t/questions');
}
/* v386 (Khalid): lessons grouped by term (tabs) and section/unit (a ✓ marks the whole section) */
const SJ_CUR = () => { const m = new Date().getMonth() + 1; return m >= 9 || m === 1 ? 1 : 2; };
const SJ_TN = { 1: 'الفصل الأول', 2: 'الفصل الثاني' };
function sjBlocks(cu, les, by, row, nq){
  const M = (QS.cl || {})[cu.id] || {};
  if (!les.some(l => M[l] && M[l].t)) return null;
  const has = l => by[l].length > 0, isOn = l => by[l].some(q4On);
  /* v388 (Khalid): one design for every subject: both terms always show, even if one has no lessons yet */
  const terms = [...new Set([1, 2, ...les.filter(l => M[l] && M[l].t).map(l => M[l].t)])].sort();
  if (!terms.includes(SJ.term)) SJ.term = terms.includes(SJ_CUR()) ? SJ_CUR() : terms[0];
  const ord = l => (M[l] && M[l].o) || 999, byOrd = (a, b) => ord(a) - ord(b) || String(a).localeCompare(String(b), 'ar');
  const inT = les.filter(l => M[l] && M[l].t === SJ.term), gm = {};
  inT.forEach(l => { const g = M[l].g || ''; (gm[g] = gm[g] || []).push(l); });
  const groups = Object.keys(gm).map(g => ({ g, ls: gm[g].sort(byOrd) })).sort((a, b) => ord(a.ls[0]) - ord(b.ls[0]) || a.g.localeCompare(b.g, 'ar'));
  /* v388 (Khalid): the bank shows only the official book lessons; unlisted bank lessons are hidden, the teacher's own lessons stay */
  const un = les.filter(l => !(M[l] && M[l].t) && (cu.owner_id || q4Mine(cu.id, l))).sort((a, b) => (a === NO_LESSON) - (b === NO_LESSON));
  if (un.length && SJ.term === terms[0]) groups.push({ g: 'دروس ثانية', ls: un, other: true });
  SJ.groups = groups;
  const tabs = terms.length > 1 ? `<div class="sj-tabs">${terms.map(t => { const ls = les.filter(l => M[l] && M[l].t === t), n = ls.filter(isOn).length;
    return `<button class="${t === SJ.term ? 'on' : ''}" data-act="sj-term" data-t="${t}">${SJ_TN[t]}${t === SJ_CUR() ? '<i class="sj-cur">الحالي</i>' : ''}<small>${n} من ${ls.length} شغّالة</small></button>`; }).join('')}</div>` : '';
  const flat = groups.length === 1 && !groups[0].g;
  const secs = groups.map((gr, i) => {
    const all = gr.ls.filter(has), n = all.filter(isOn).length, q = all.filter(isOn).reduce((a, l) => a + by[l].filter(q4On).length, 0);
    const st = all.length && n === all.length ? ' added' : n ? ' part' : '';
    const key = SJ.term + '|' + i, fold = SJ.fold[key] != null ? SJ.fold[key] : (i > 0 && !n && groups.length > 1 && !gr.other);
    const rows = gr.ls.map(l => row(l, les.indexOf(l))).join('');
    if (flat) return `<div class="sj-ls" style="margin-bottom:12px">${rows}</div>`;
    return `<div class="sj-sec${fold ? ' fold' : ''}"><div class="sj-sh"><button class="q4-ck${st}" data-act="sj-sec" data-k="${i}" role="checkbox" aria-checked="${st === ' added'}" aria-label="علّم ${esc(gr.g)} كله">✓</button><button class="sj-st" data-act="sj-fold" data-k="${i}"><b>${esc(gr.g)}</b><small>${n ? `<i class="sj-on">${n} من ${all.length} تطلع</i> · ` : all.length + ' ' + (all.length > 2 && all.length < 11 ? 'دروس' : 'درس') + ' · '}${nq(n ? q : all.reduce((a, l) => a + by[l].length, 0))}</small></button><button class="sj-chv" data-act="sj-fold" data-k="${i}" aria-label="فتح أو إغلاق القسم"><svg viewBox="0 0 12 20" width="11" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2 2 10l8 8"/></svg></button></div><div class="sj-ls">${rows}</div></div>`;
  }).join('');
  return tabs + (groups.length ? '' : '<p class="sub center" style="margin:22px 0">دروس هذا الفصل قريباً</p>') + secs + `<button class="q4-rnew sj-newl" data-act="q4-newl">＋ درس جديد</button>`;
}
ACTS['sj-term'] = t => { SJ.term = +t.dataset.t; SJ.open = null; const y = scrollY; renderQuestions(); scrollTo(0, y); };
ACTS['sj-fold'] = t => { const k = SJ.term + '|' + t.dataset.k, el = t.closest('.sj-sec'); SJ.fold[k] = !(el && el.classList.contains('fold')); haptic(); const y = scrollY; renderQuestions(); scrollTo(0, y); };
/* v388 (Khalid): ✓ taps are instant: the screen changes first, the database follows in the background (rolled back with a message only if it fails) */
async function q4Fast(qs, on, after){
  const P = QS.pick || (QS.pick = new Set()), bank = qs.filter(q => !q.owner_id).map(q => q.id), own = qs.filter(q => q.owner_id);
  if (bank.length && !QS.pickOk) { toast('ميزة الإضافة من بنك الأسئلة تحتاج تحديث قاعدة البيانات أولاً'); return false; }
  const bT = bank.filter(id => on ? !P.has(id) : P.has(id)), oT = own.filter(q => (q.status === 'approved') !== on), prev = oT.map(q => q.status);
  bT.forEach(id => on ? P.add(id) : P.delete(id)); oT.forEach(q => { q.status = on ? 'approved' : 'draft'; }); Object.keys(POOL).forEach(k => delete POOL[k]);
  if (after) after(); else { const y = scrollY; if (sjOn()) renderQuestions(); else { renderQuestionsKeepModal(); q4SubjSheet(QS.subj3); } scrollTo(0, y); }
  let error;
  if (bT.length) { if (on) { for (let i = 0; i < bT.length && !error; i += 500) ({ error } = await sb.from('question_picks').insert(bT.slice(i, i + 500).map(id => ({ question_id: id })))); } else { for (let i = 0; i < bT.length && !error; i += 200) ({ error } = await sb.from('question_picks').delete().in('question_id', bT.slice(i, i + 200))); } }
  if (!error && oT.length) ({ error } = await sb.from('questions').update({ status: on ? 'approved' : 'draft' }).in('id', oT.map(q => q.id)));
  if (error) { bT.forEach(id => on ? P.delete(id) : P.add(id)); oT.forEach((q, i) => { q.status = prev[i]; }); toast('تعذّر الحفظ، تأكد من الاتصال وحاول مجدداً'); if (after) after(); else if (sjOn()) renderQuestions(); return false; }
  return true;
}
ACTS['sj-allt'] = () => {
  const cu = QS.subjCu, ls = (QS.les3 || []).filter(l => q4LesQs(cu, l).length); if (!ls.length) return;
  const on = !ls.every(l => q4LesQs(cu, l).some(q4On)); haptic(); q4Fast(ls.flatMap(l => q4LesQs(cu, l)), on);
};
ACTS['sj-sec'] = async t => {
  const gr = (SJ.groups || [])[+t.dataset.k]; if (!gr) return;
  const cu = QS.subjCu, ls = gr.ls.filter(l => q4LesQs(cu, l).length); if (!ls.length) return toast('الدروس هذي فاضية');
  const on = !ls.every(l => q4LesQs(cu, l).some(q4On)), qs = ls.flatMap(l => q4LesQs(cu, l));
  haptic(); q4Fast(qs, on);
};
ACTS['sj-open'] = t => { const l = (QS.les3 || [])[+t.dataset.i]; if (l == null) return; SJ.open = SJ.open === l ? null : l; QS.led = l; haptic(); const y = scrollY; renderQuestions(); scrollTo(0, y); };
ACTS['sj-none'] = async t => {
  const ids = QS.glob.filter(q => q.curriculum_id === QS.subjCu && (QS.pick || new Set()).has(q.id)).map(q => q.id); if (!ids.length) return;
  if (!await ask('ما يطلع أي درس من هالمادة لطلابك لين تعلّمه ✓ مرة ثانية.', { title: 'تشيل ✓ من كل الدروس؟', ok: 'شيل الكل', cancel: 'رجوع' })) return;
  t.setAttribute('aria-busy', 'true'); if (await qPickSet(ids, false)) { renderQuestions(); toast('ما عاد يطلع شي من هالمادة'); } else t.removeAttribute('aria-busy'); };
const q4Bank = (cu, l) => { const c = CU.list.find(x => x.id === cu); return !q4Mine(cu, l) && !(c && c.owner_id && c.owner_id === T.user.id) && !admBank(); };
function q4LedSheet(l){
  if (sjOn()) { QS.led = l; SJ.open = l; closeModals(); return renderQuestions(); }
  if (QS.subj3) { QS.led = l; SJ.open = SJ.keep = l; QS.qHome = false; closeModals(); return go('#/t/subj/' + encodeURIComponent(QS.subj3)); }
  QS.led = l; const cu = QS.subjCu, qs = q4LesQs(cu, l);
  if (q4Bank(cu, l)) return q4Open(`<div class="q4-sh"><div class="q4-shh"><button class="q4-x" data-act="q4-back" aria-label="رجوع">→</button><h3>${esc(q4LN(cu, l))}</h3></div>
    <div class="q4-ql">${qs.map((q, k) => `<button class="q4-qr" data-act="q4-qv" data-id="${q.id}"><em>${k + 1}</em><span class="grow"><b>${esc(q.body)}</b></span></button>`).join('') || '<p class="p3-note">ما فيه أسئلة بعد</p>'}</div>
    <p class="p3-note">أسئلة البنك ثابتة للكل. إذا لقيت سؤال غلط، اضغطه وبلّغ عنه.</p>
    <button class="p3-big" data-act="q4-back">تم</button></div>`);
  q4Open(`<div class="q4-sh"><div class="q4-shh"><button class="q4-x" data-act="q4-back" aria-label="رجوع">→</button><h3>${esc(q4LN(cu, l))}</h3>${l === NO_LESSON ? '' : '<button class="q4-x" data-act="q4-ren" aria-label="تغيير الاسم">✏️</button>'}</div>
    <div class="q4-ql">${qs.map((q, k) => `<button class="q4-qr" data-act="q4-qe" data-id="${q.id}"><em>${k + 1}</em><span class="grow"><b>${esc(q.body)}</b></span>${q.owner_id && !q4Mine(cu, l) ? '<small>عدّلته</small>' : ''}</button>`).join('') || '<p class="p3-note">ما فيه أسئلة بعد</p>'}</div>
    <div class="q4-2"><button class="q4-addq" data-act="q4-qe" data-id="">＋ أضف سؤال</button><button class="q4-addq" data-act="q4-imp">📷 من صورة أو ملف</button></div>
    <button class="q4-del" data-act="q4-dell">حذف الدرس</button>
    <button class="p3-big" data-act="q4-back">تم ✓</button></div>`);
}
ACTS['q4-qv'] = t => { const q = QS.glob.find(x => x.id === t.dataset.id); if (!q) return; QS.qv = q.id;
  const ord = q.payload && q.payload.kind === 'order';
  q4Open(`<div class="q4-sh"><div class="q4-shh"><button class="q4-x" data-act="${sjOn() ? 'close-modal' : QS.genT ? 'q5-genb' : 'q4-qvb'}" aria-label="رجوع">→</button><h3>السؤال</h3></div>
    <p class="q4-qvb">${esc(q.body)}</p>
    <div class="q4-qvo">${q.options.map((o, k) => `<div class="${!ord && k === q.correct_index ? 'ok' : ''}">${ord ? (k + 1) + '. ' : ''}${esc(o)}${!ord && k === q.correct_index ? ' ✓' : ''}</div>`).join('')}</div>
    ${ADM.st && ADM.st.is ? '<button class="p3-big" data-act="q4-try">🎮 جرّب السؤال</button>' : ''}
    <button class="p3-big q4-repb" data-act="q4-rep">🚩 فيه غلط؟ بلّغنا</button>
    <button class="p3-ghost muted" data-act="${sjOn() ? 'close-modal' : QS.genT ? 'q5-genb' : 'q4-qvb'}">رجوع</button></div>`); };
ACTS['q4-qvb'] = () => q4LedSheet(QS.led);
/* admin: play this one question exactly as a student sees it (no challenge, no points, nothing saved) */
ACTS['q4-try'] = () => { const q = QS.glob.find(x => x.id === QS.qv); if (!q) return;
  LS.set('mc_demoq', JSON.stringify([{ body: q.body, options: q.options, c: q.correct_index, payload: q.payload || null }])); closeModals(); QS.tryBack = { id: q.id, h: location.hash }; themePreview('mid'); };
/* v476 (Khalid): after trying a question, come back to that same question sheet (try again or pick another), not to the page start */
function q4TryBack(){ const b = QS.tryBack; if (!b) return; QS.tryBack = null; let n = 0;
  const iv = setInterval(() => { if (++n > 40 || location.hash !== b.h) { if (n > 40 || location.hash.indexOf('#/p/') !== 0) clearInterval(iv); return; }
    if (!QS.glob || !$app.querySelector(':scope > .t-body') || $app.querySelector('.t-body > .spin')) return;
    clearInterval(iv); if (!document.querySelector('.modal-back')) ACTS['q4-qv']({ dataset: { id: b.id } }); }, 150); }
ACTS['q4-rep'] = async t => {
  const q = QS.glob.find(x => x.id === QS.qv); if (!q) return;
  const v = await ask('', { title: 'وش الغلط؟', input: '', placeholder: 'مثل: الجواب الصح هو …', ok: 'إرسال', danger: false }); if (!String(v || '').trim()) return;
  t.setAttribute('aria-busy', 'true');
  const { error } = await sb.from('feedback').insert({ body: '🚩 بلاغ عن سؤال في البنك\nالسؤال: ' + q.body + '\nالخيارات: ' + q.options.join(' | ') + ' (الصح: ' + (q.options[q.correct_index] || '') + ')\nالدرس: ' + (QS.genT && !sjOn() ? (NW_GEN.find(g => g[0] === QS.genT) || [])[2] : q4LN(QS.subjCu, QS.led)) + '\nid: ' + q.id + '\nالملاحظة: ' + String(v).trim().slice(0, 500) });
  t.removeAttribute('aria-busy'); if (error) return toast(errMsg(error)); toast('وصل البلاغ، شكراً 🙏'); if (QS.genT && !sjOn()) return q5GenSheet(QS.genT); q4LedSheet(QS.led);
};
ACTS['q4-back'] = () => q4SubjSheet(QS.subj3);
ACTS['q4-ren'] = async () => {
  const cu = QS.subjCu, l = QS.led, v = await ask('', { title: 'اسم الدرس', input: q4LN(cu, l), ok: 'حفظ', danger: false }); const n = (v || '').trim().slice(0, 80); if (!n || n === q4LN(cu, l)) return;
  if (q4Mine(cu, l)) {
    const ids = QS.list.filter(q => q.curriculum_id === cu && q.lesson === l).map(q => q.id);
    if (ids.length) { const { error } = await sb.from('questions').update({ lesson: n }).in('id', ids); if (error) return toast(errMsg(error)); QS.list.forEach(q => { if (ids.includes(q.id)) q.lesson = n; }); }
    const m = ((T.settings || {}).myLes || {})[cu]; if (m) { const i = m.indexOf(l); if (i >= 0) m[i] = n; await q4SaveSettings(); }
    QS.led = n;
  } else { T.settings = T.settings || {}; (T.settings.lesName = T.settings.lesName || {})[q4Key(cu, l)] = n; if (!await q4SaveSettings()) return; }
  toast('تغيّر الاسم ✓'); renderQuestionsKeepModal(); q4LedSheet(QS.led);
};
ACTS['q4-dell'] = async () => {
  const cu = QS.subjCu, l = QS.led, qs = q4LesQs(cu, l);
  if (!await ask('ينشال من عندك بس.', { title: `حذف «${q4LN(cu, l)}»؟`, ok: 'حذف', danger: true })) return;
  const bank = qs.filter(q => !q.owner_id).map(q => q.id), own = qs.filter(q => q.owner_id).map(q => q.id);
  if (bank.length) { if (!await qPickSet(bank, false)) return; const { error } = await sb.from('question_hides').insert(bank.map(id => ({ question_id: id }))); if (error) return toast(errMsg(error)); }
  if (own.length) { const { error } = await sb.from('questions').delete().in('id', own); if (error) return toast(errMsg(error)); }
  const m = ((T.settings || {}).myLes || {})[cu]; if (m && m.includes(l)) { m.splice(m.indexOf(l), 1); await q4SaveSettings(); }
  toast('انحذف الدرس'); await tQuestions(); q4SubjSheet(QS.subj3);
};
ACTS['q4-qe'] = t => { QS.q4q = null; q4QForm(t.dataset.id); };
function q4QForm(id, pre){
  const q = id ? (QS.glob.find(x => x.id === id) || QS.list.find(x => x.id === id)) : null; QS.qe = id || '';
  const o = q ? q.options.slice() : pre ? pre.options.slice(0, 4) : ['', '', '', '']; while (o.length < 4) o.push(''); const ci = q ? q.correct_index : -1;
  const m = q ? (q.payload && q.payload.kind === 'order' ? 2 : q.options.length === 2 ? 1 : 0) : 0;
  const qq = QS.q4q, hd = pre && qq ? `سؤال ${qq.total - qq.list.length} من ${qq.total}` : q ? 'تعديل السؤال' : 'سؤال جديد';
  const cuo = CU.list.find(c => c.id === QS.subjCu), where = !q && cuo ? `<div class="q4-where">يروح لـ: <b>${esc(cuo.subject)} · ${esc(q4LN(cuo.id, QS.led))}</b>${QS.qHome ? '<button type="button" data-act="q3-add">تغيير</button>' : ''}</div>` : '';
  q4Open(`<div class="q4-sh"><div class="q4-shh"><button class="q4-x" data-act="${pre ? 'q4-qq-stop' : QS.qHome ? 'close-modal' : 'q4-bl'}" aria-label="رجوع">→</button><h3>${hd}</h3>${pre ? '<button class="q4-ed" data-act="q4-qq-skip">تخطّي</button>' : ''}</div>${where}
    <form class="q4-qf m${m}" id="q4-qf" data-form="q4-qsave"><input type="hidden" name="m" value="${m}"><input type="hidden" name="tfa" value="${m === 1 ? (q.correct_index === 0 ? '1' : '0') : ''}">
    ${pre || q ? '' : `<div class="p3-seg">${['4 خيارات', 'صح أو خطأ', 'رتّب'].map((x, i) => `<button type="button" class="${i === m ? 'on' : ''}" data-act="q4-mode" data-m="${i}">${x}</button>`).join('')}</div>`}
    <label for="q4b">السؤال</label><textarea class="input" id="q4b" name="b" maxlength="400" placeholder="اكتب السؤال هنا">${q ? esc(q.body) : pre ? esc(pre.body) : ''}</textarea>
    <div class="q4-tf"><label>هل الجملة صح أو خطأ؟</label><div class="p3-tfb"><button type="button" class="t${m === 1 && q.correct_index === 0 ? ' on' : ''}" data-act="q4-tfa" data-v="1">✅ صح</button><button type="button" class="f${m === 1 && q.correct_index === 1 ? ' on' : ''}" data-act="q4-tfa" data-v="0">❌ خطأ</button></div></div>
    <div class="q4-or"><label>اكتبها بالترتيب الصحيح، والتطبيق يخلطها للطالب</label>${[0, 1, 2, 3].map(i => `<div class="p3-orr"><b>${'1234'[i]}</b><input class="input" name="r${i}" maxlength="60" value="${m === 2 ? esc(q.options[i] || '') : ''}" placeholder="${i < 3 ? 'مطلوب' : 'اختياري'}"></div>`).join('')}</div>
    <div class="q4-mc"><label>اكتب الإجابات، واضغط ⭕ جنب الإجابة الصح</label>
    ${o.slice(0, 4).map((v, j) => `<div class="q4-op"><button type="button" class="${j === ci ? 'ok' : ''}" data-act="q4-ok" data-j="${j}" aria-label="الإجابة الصحيحة">${j === ci ? '✓' : ''}</button><input class="input" name="o${j}" value="${esc(v)}" maxlength="120" placeholder="الإجابة ${j + 1}"></div>`).join('')}</div>
    <input type="hidden" name="c" value="${ci}">
    ${q && !q.owner_id ? `<p class="p3-note">${admBank() ? 'التعديل يتغيّر عند كل المعلمين.' : 'التعديل عندك بس، وما يتغيّر عند المعلمين الثانيين.'}</p>` : ''}
    <button class="p3-big" type="submit">حفظ</button></form>
    ${!q && !pre ? '<button class="q5-addl" data-act="q4-imp">📷 عندك ورقة أسئلة؟ صوّرها</button>' : ''}
    ${q ? '<button class="q4-del" data-act="q4-qdel">حذف السؤال</button>' : ''}
    ${q && !q.owner_id ? `<button class="q4-rep" data-act="q-report" data-id="${q.id}">🚩 بلّغ عن خطأ في السؤال</button>` : ''}
    ${q && !q.owner_id && admBank() ? `<div class="q4-adm"><b>🛠 المشرف</b><button data-act="adm-qdel" data-id="${q.id}" data-back="led">حذف من البنك للجميع</button></div>` : ''}</div>`);
}
const admBank = () => !!(ADM.st && ADM.st.is && !ADM.st.act);
ACTS['q4-bl'] = () => q4LedSheet(QS.led);
ACTS['q4-ok'] = t => { const f = t.closest('form'); f.querySelectorAll('.q4-op button').forEach(b => { b.className = ''; b.textContent = ''; }); t.className = 'ok'; t.textContent = '✓'; f.c.value = t.dataset.j; };
ACTS['q4-mode'] = t => { const f = t.closest('form'); f.m.value = t.dataset.m; f.className = 'q4-qf m' + t.dataset.m; t.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t)); };
ACTS['q4-tfa'] = t => { const f = t.closest('form'); f.tfa.value = t.dataset.v; t.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t)); haptic(); };
ACTS['q4-qsave'] = async (f, ev) => {
  const cu = QS.subjCu, l = QS.led, body = f.b.value.trim(), m = f.m.value; let opts, ci, payload = null;
  if (!body) return toast('اكتب السؤال');
  if (m === '1') { if (f.tfa.value === '') return toast('اضغط ✅ صح أو ❌ خطأ'); opts = ['صح', 'خطأ']; ci = f.tfa.value === '1' ? 0 : 1; }
  else if (m === '2') { opts = [0, 1, 2, 3].map(i => f['r' + i].value.trim()).filter(Boolean); if (opts.length < 3) return toast('اكتب 3 أشياء على الأقل'); if (new Set(opts).size < opts.length) return toast('لازم تكون مختلفة'); ci = 0; payload = { kind: 'order' }; }
  else {
    const raw = [0, 1, 2, 3].map(j => f['o' + j].value.trim()), c = +f.c.value;
    if (c < 0) return toast('اضغط الدائرة جنب الإجابة الصحيحة');
    if (!raw[c]) return toast('اكتب الإجابة الصحيحة');
    opts = raw.filter(Boolean); ci = opts.indexOf(raw[c]); if (opts.length < 2) return toast('اكتب إجابتين على الأقل');
  }
  const old = QS.qe ? (QS.glob.find(x => x.id === QS.qe) || QS.list.find(x => x.id === QS.qe)) : null;
  if (old && !old.owner_id && admBank()) {
    if (!await ask('يتغيّر السؤال عند كل المعلمين.', { title: 'حفظ للجميع؟', ok: 'حفظ' })) return;
    try { await rpc('admin_question_set', { p_q: old.id, p_body: body, p_options: opts, p_correct: ci }); } catch(e){ return toast(/function|not find/i.test(String(e.message)) ? 'شغّل ملف bank_admin.sql أول' : errMsg(e)); }
    toast('انحفظ للجميع ✓'); await tQuestions(); return q4LedSheet(l);
  }
  const btn = f.querySelector('[type=submit]'); btn.setAttribute('aria-busy', 'true');
  let error;
  if (old && old.owner_id) ({ error } = await sb.from('questions').update({ body, options: opts, correct_index: ci, payload }).eq('id', old.id));
  else {
    const on = old ? q4On(old) : (q4LesQs(cu, l).some(q4On) || !q4LesQs(cu, l).length || q4Mine(cu, l));
    ({ error } = await sb.from('questions').insert({ owner_id: T.user.id, status: on ? 'approved' : 'draft', source: 'teacher', qtype: 'curriculum', level: (old && old.level) || 'medium', body, options: opts, correct_index: ci, payload, curriculum_id: cu, lesson: l === NO_LESSON ? null : l, image: (old && old.image) || null }));
    if (!error && old) { await qPickSet([old.id], false); ({ error } = await sb.from('question_hides').insert({ question_id: old.id })); }
  }
  if (error) { btn.removeAttribute('aria-busy'); return toast(errMsg(error)); }
  if (QS.q4q) { QS.q4q.saved++; return q4QNext(); }
  toast('انحفظ ✓'); await tQuestions(); q4LedSheet(l);
};
/* import into the open lesson: photo (read, then confirm each) or Excel (preview, then add all) */
ACTS['q4-imp'] = () => { q4File('q4ximg', 'image/*', 'q4-img'); q4File('q4xxl', '.xlsx,.xls,.csv', 'q4-xl');
  q4Open(`<div class="q4-sh"><div class="q4-shh"><button class="q4-x" data-act="q4-bl" aria-label="رجوع">→</button><h3>أضف أسئلة كثيرة</h3></div>
    <button class="q5-imp" data-act="q4-pick" data-i="q4ximg"><span class="e">📷</span><b>صوّر ورقة أسئلة</b><small>من الكتاب أو من اختبار</small></button>
    <button class="q5-imp" data-act="q4-pick" data-i="q4xxl"><span class="e">📊</span><b>ملف أسئلة من الكمبيوتر</b><small>ملف Excel، كل سؤال في سطر</small></button>
    <button class="q4-tpl" data-act="t-q-template">تنزيل ملف جاهز تعبّيه</button></div>`); };
function q4File(id, acc, ch){ let i = document.getElementById(id); if (!i) { i = document.createElement('input'); i.type = 'file'; i.id = id; i.accept = acc; i.className = 'hide'; i.dataset.change = ch; document.body.appendChild(i); } i.value = ''; return i; }
ACTS['q4-pick'] = t => document.getElementById(t.dataset.i).click();
ACTS['q4-xl'] = async t => { const file = t.files && t.files[0]; if (!file) return;
  try { const c = parseQuestions(await readRows(file)); if (!c.length) return toast('الملف فارغ'); QS.toLes = { cu: QS.subjCu, l: QS.led }; closeModals(); qPreview(c, file.name); } catch(e){ toast(errMsg(e)); } };
ACTS['q4-img'] = async t => { const file = t.files && t.files[0]; if (!file) return;
  q4Open(`<div class="q4-sh"><h3>جاري قراءة الصورة…</h3><p class="p3-note">أول مرة تأخذ دقيقة تقريباً.</p><div class="ocr-bar"><i id="ocr-p"></i></div></div>`);
  try {
    await loadJs(OCRJS, 'Tesseract');
    const w = await Tesseract.createWorker('ara+eng', 1, { logger: x => { if (x.status === 'recognizing text') { const a = document.getElementById('ocr-p'); if (a) a.style.width = Math.round(x.progress * 100) + '%'; } } });
    const { data } = await w.recognize(await shrinkImg(file, 2200)); await w.terminate();
    const qs = ocrToQs(data.text || '').map(q => ({ body: q.body, options: q.options.slice(0, 4) }));
    if (!qs.length) { toast('ما قدرت أقرأ أسئلة واضحة. جرّب صورة أوضح.'); return q4LedSheet(QS.led); }
    QS.q4q = { list: qs, total: qs.length, saved: 0 }; q4QNext();
  } catch(e){ toast('تعذّرت قراءة الصورة'); q4LedSheet(QS.led); }
};
async function q4QNext(){ const o = QS.q4q, q = o && o.list.shift(); if (q) return q4QForm('', q);
  QS.q4q = null; toast(`انضاف ${o ? o.saved : 0} سؤال ✓`); await tQuestions(); q4LedSheet(QS.led); }
ACTS['q4-qq-skip'] = () => q4QNext();
ACTS['q4-qq-stop'] = () => { if (QS.q4q) QS.q4q.list = []; q4QNext(); };
ACTS['q4-qdel'] = async () => {
  /* v408 (Khalid): no confirm dialog, instant close; DB work happens in the background */
  const id = QS.qe, q = QS.glob.find(x => x.id === id) || QS.list.find(x => x.id === id); if (!q) return;
  const gi = QS.glob.indexOf(q), li = QS.list.indexOf(q);
  if (gi >= 0) QS.glob.splice(gi, 1); if (li >= 0) QS.list.splice(li, 1);
  closeModals(); toast('انحذف السؤال'); try { q4LedSheet(QS.led); } catch (e) {}
  (async () => {
    let error;
    try {
      if (q.owner_id) ({ error } = await sb.from('questions').delete().eq('id', id));
      else { if (!await qPickSet([id], false)) throw new Error('pick'); ({ error } = await sb.from('question_hides').insert({ question_id: id })); }
    } catch (e) { error = e; }
    if (error) { toast('تعذّر الحذف، رجع السؤال'); }
    await tQuestions().catch(() => {});
  })();
};
ACTS['q4-all'] = async t => { const P = QS.pick || new Set(), ids = QS.glob.filter(q => q.curriculum_id === QS.subjCu && !P.has(q.id)).map(q => q.id); if (!ids.length) return;
  t.setAttribute('aria-busy', 'true'); if (await qPickSet(ids, true)) { renderQuestionsKeepModal(); q4SubjSheet(QS.subj3); toast('كل الدروس تطلع لطلابك ✓'); } else t.removeAttribute('aria-busy'); };
ACTS['q4-done'] = () => { closeModals(); renderQuestions(); scrollTo(0, 0); };
ACTS['q4-subj'] = t => { closeModals(); SJ.back = null; QS.subjCu = null; QS.ed4 = false; go('#/t/subj/' + encodeURIComponent(t.dataset.s)); };
ACTS['q4-gr'] = t => { QS.subjCu = t.dataset.id; q4SubjSheet(QS.subj3); };
ACTS['q4-tg'] = async t => {
  const l = (QS.les3 || [])[+t.dataset.i]; if (l == null) return;
  const qs = q4LesQs(QS.subjCu, l), on = !t.classList.contains('added'); if (!qs.length) return toast('الدرس فاضي، افتحه وأضف أسئلة');
  haptic(); if (on) QS.new3 = QS.subjCu + '|' + l; q4Fast(qs, on);
};
function q4LesSheet(i){
  const g = (QS.mine3 || [])[i]; if (!g) return closeModals();
  const c = CU.list.find(x => x.id === g.cu), P = QS.pick || new Set();
  const qs = QS.glob.filter(q => q.curriculum_id === g.cu && (q.lesson || NO_LESSON) === g.l); QS.les4 = { i, ids: qs.map(q => q.id) };
  const html = `<div class="q4-sh"><div class="q4-shh"><span class="e">${SUBJ_EMOJI[c.subject] || '📘'}</span><h3>${g.l === NO_LESSON ? 'أسئلة بدون درس' : esc(g.l)}</h3><button class="q4-x" data-act="close-modal" aria-label="إغلاق">✕</button></div>
    <p class="p3-note" style="text-align:start">${esc(c.subject)} · ${esc(q4Gr(c))} · ${qs.length} سؤال. اضغط أي سؤال تطفيه أو تشغّله، تقدر أكثر من واحد.</p>
    <div class="q4-qs">${qs.map(q => { const on = P.has(q.id); return `<button class="q4-qt${on ? ' added' : ''}" data-act="q4-q" data-id="${q.id}"><b>${esc(q.body)}</b><small>${esc(q.options[q.correct_index] || '')}</small></button>`; }).join('')}</div>
    ${qs.some(q => !P.has(q.id)) ? `<button class="q4-all" data-act="q4-qall" data-on="1">✓ شغّل كل الأسئلة</button>` : ''}
    <button class="p3-big" data-act="q4-done">تم ✓</button>
    <button class="q4-del" data-act="q4-rm">شيل الدرس</button></div>`;
  const open = document.querySelector('.modal .q4-sh');
  if (open) open.outerHTML = html; else { closeModals(); modal(html); }
}
ACTS['q4-les'] = t => q4LesSheet(+t.dataset.i);
/* own questions: same squares as a lesson; on = approved (plays in challenges), off = draft */
function q4OwnSheet(){
  const qs = QS.list.filter(q => (q.status === 'approved' || q.status === 'draft') && !q.lesson);
  const html = `<div class="q4-sh"><div class="q4-shh"><span class="e">✍️</span><h3>أسئلتي الخاصة</h3><button class="q4-x" data-act="close-modal" aria-label="إغلاق">✕</button></div>
    <p class="p3-note" style="text-align:start">${qs.length} سؤال. اضغط أي سؤال تطفيه أو تشغّله.</p>
    <div class="q4-qs">${qs.map(q => `<button class="q4-qt${q.status === 'approved' ? ' added' : ''}" data-act="q4-ownq" data-id="${q.id}"><b>${esc(q.body)}</b><small>${esc((q.options || [])[q.correct_index] || '')}</small></button>`).join('')}</div>
    ${qs.some(q => q.status !== 'approved') ? `<button class="q4-all" data-act="q4-ownall" data-on="1">✓ شغّل كل الأسئلة</button>` : `<button class="q4-all" data-act="q4-ownall" data-on="0">إيقاف الكل</button>`}
    <button class="p3-big" data-act="q4-done">تم ✓</button>
    <button class="q4-del" data-act="q-own3">تعديل أسئلتي ‹</button></div>`;
  const open = document.querySelector('.modal .q4-sh');
  if (open) open.outerHTML = html; else { closeModals(); modal(html); }
}
async function qOwnSet(ids, on){
  const { error } = await sb.from('questions').update({ status: on ? 'approved' : 'draft' }).in('id', ids);
  if (error) { toast(errMsg(error)); return false; }
  QS.list.forEach(q => { if (ids.includes(q.id)) q.status = on ? 'approved' : 'draft'; }); return true;
}
ACTS['q4-own'] = () => q4OwnSheet();
ACTS['q4-ownq'] = async t => { const id = t.dataset.id, on = !t.classList.contains('added'); t.classList.toggle('added', on); haptic();
  if (!await qOwnSet([id], on)) { t.classList.toggle('added', !on); return; } renderQuestionsKeepModal(); };
ACTS['q4-ownall'] = async t => { const on = t.dataset.on === '1', ids = QS.list.filter(q => q.status === (on ? 'draft' : 'approved')).map(q => q.id); if (!ids.length) return;
  t.setAttribute('aria-busy', 'true'); if (await qOwnSet(ids, on)) { renderQuestionsKeepModal(); q4OwnSheet(); } else t.removeAttribute('aria-busy'); };
ACTS['q4-q'] = async t => { const id = t.dataset.id, on = !(QS.pick && QS.pick.has(id));
  t.classList.toggle('added', on); haptic();
  if (!await qPickSet([id], on)) { t.classList.toggle('added', !on); return; }
  renderQuestionsKeepModal(); };
ACTS['q4-qall'] = async t => { const L = QS.les4; if (!L) return; t.setAttribute('aria-busy', 'true');
  if (await qPickSet(L.ids, true)) { renderQuestionsKeepModal(); q4LesSheet(L.i); } else t.removeAttribute('aria-busy'); };
ACTS['q4-rm'] = async () => { const L = QS.les4; if (!L) return;
  if (await qPickSet(L.ids, false)) { closeModals(); renderQuestions(); toast('انشال الدرس'); } };
/* add one question, like the preview: question, right answer, wrong ones filled in */
/* v381 (UX review): ONE add-question form everywhere. From the home page we first ask where it goes (subject, lesson). */
ACTS['q3-addgo'] = () => { QS.genT = null; QS.qHome = true; q3Where(null); };
/* v610 (Khalid): «أضف سؤال» opens the same action sheet as «إضافة صف»; photo / Excel pick the subject and lesson first */
ACTS['q3-add'] = () => asSheet('كيف تضيف الأسئلة؟', [['q3-add-w', AS_IC.pen, 'أكتب السؤال بنفسي'], ['q3-add-i', AS_IC.cam, 'أصوّر ورقة أسئلة'], ['q3-add-x', AS_IC.up, 'من ملف Excel']]);
ACTS['q3-add-w'] = () => { QS.via = null; closeModals(); ACTS['q3-addgo'](); };
ACTS['q3-add-i'] = () => { QS.via = 'img'; closeModals(); ACTS['q3-addgo'](); };
ACTS['q3-add-x'] = () => { QS.via = 'xl'; closeModals(); ACTS['q3-addgo'](); };
ACTS['q3-ws'] = t => q3Where(t.dataset.s);
ACTS['q3-wl'] = t => { const l = (QS.les3 || [])[+t.dataset.i]; if (l == null) return; QS.led = l; const v = QS.via; QS.via = null; if (v === 'img') { q4File('q4ximg', 'image/*', 'q4-img'); return document.getElementById('q4ximg').click(); } if (v === 'xl') { q4File('q4xxl', '.xlsx,.xls,.csv', 'q4-xl'); return document.getElementById('q4xxl').click(); } q4QForm(''); };
ACTS['q3-wcu'] = t => { QS.subjCu = t.dataset.id; q3Where(QS.subj3); };
function q3Where(s){
  const subs = q4Subjects(), myS = new Set(mySubjects());
  if (!s && subs.length === 1) s = subs[0].s;
  if (!s) return q4Open(`<div class="q4-sh"><div class="q4-shh"><button class="q4-x" data-act="close-modal" aria-label="إغلاق">✕</button><h3>السؤال لأي مادة؟</h3></div>
    <div class="q4-rows">${subs.sort((a, b) => myS.has(b.s) - myS.has(a.s)).map(x => `<button class="q4-rt q3-wr" data-act="q3-ws" data-s="${esc(x.s)}"><span class="e">${SUBJ_EMOJI[x.s] || '📘'}</span><span class="grow"><b>${esc(x.s)}</b></span><span class="q4-chev">‹</span></button>`).join('')}</div></div>`);
  const x = subs.find(y => y.s === s); if (!x) return; x.cus.sort((a, b) => (a.grade || 0) - (b.grade || 0));
  const cu = x.cus.find(c => c.id === QS.subjCu) || x.cus[0]; QS.subjCu = cu.id; QS.subj3 = s;
  const by = q4By(cu.id), les = Object.keys(by).sort((a, b) => (a === NO_LESSON) - (b === NO_LESSON)); QS.les3 = les;
  q4Open(`<div class="q4-sh"><div class="q4-shh"><button class="q4-x" data-act="${subs.length > 1 ? 'q3-addgo' : 'close-modal'}" aria-label="رجوع">→</button><h3>${SUBJ_EMOJI[s] || '📘'} لأي درس؟</h3></div>
    ${x.cus.length > 1 ? `<div class="q4-chips">${x.cus.map(c => `<button class="${c.id === cu.id ? 'on' : ''}" data-act="q3-wcu" data-id="${c.id}">${esc(q4Gr(c))}</button>`).join('')}</div>` : ''}
    <div class="q4-rows">${les.map((l, i) => `<button class="q4-rt q3-wr" data-act="q3-wl" data-i="${i}"><span class="grow"><b>${esc(q4LN(cu.id, l))}</b></span><span class="q4-chev">‹</span></button>`).join('')}<button class="q4-rnew" data-act="q4-newl">＋ درس جديد</button></div></div>`);
}
/* v381: general / quick / memory questions on the questions page (read-only, play when picked in a new challenge) */
const qGenQs = k => (QS.glob || []).filter(q => q.qtype === k && !q.curriculum_id);
ACTS['q5-gen'] = t => q5GenSheet(t.dataset.t);
ACTS['q5-genb'] = () => q5GenSheet(QS.genT);
function q5GenSheet(k){
  const g = NW_GEN.find(x => x[0] === k); if (!g) return; QS.genT = k; const qs = qGenQs(k);
  q4Open(`<div class="q4-sh"><div class="q4-shh"><span class="e">${g[1]}</span><h3>${g[2]}</h3><button class="q4-x" data-act="close-modal" aria-label="إغلاق">✕</button></div>
    <p class="q5-gnote">${qs.length ? `تطلع لطلابك إذا اخترت «${g[2]}» وقت ما تسوي التحدي.` : 'قريباً نضيف أسئلة هنا.'}</p>
    ${qs.length ? `<div class="q4-ql">${qs.map((q, n) => `<button class="q4-qr" data-act="q4-qv" data-id="${q.id}"><em>${n + 1}</em><span class="grow"><b>${esc(q.body)}</b></span></button>`).join('')}</div><p class="sj-note">🚩 لقيت سؤال غلط؟ اضغطه وبلّغنا</p>` : ''}
    <button class="p3-big" data-act="close-modal">تم</button></div>`);
}
ACTS['q3-add-old'] = async () => {
  await loadCurricula().catch(() => {});
  const cu = CU.list.find(c => c.id === T.qf.cu3);
  modal(`<form class="p3-add" data-form="q3-save"><h3>سؤال جديد</h3>${cu ? `<p class="p3-sub">${esc(cu.subject)} · ${gradeAr(cu)}</p>` : ''}
    <input type="hidden" name="correct" value="0"><input type="hidden" name="tfm" value="0"><input type="hidden" name="tfa" value="">
    <div class="p3-seg"><button type="button" class="on" data-act="q3-type" data-t="0">4 خيارات</button><button type="button" data-act="q3-type" data-t="1">صح أو خطأ</button><button type="button" data-act="q3-type" data-t="2">رتّب</button></div>
    <input class="p3-in" name="body" required maxlength="300" placeholder="اكتب السؤال" autocomplete="off">
    <div class="p3-tf"><p class="p3-sub">الجملة هذي…</p><div class="p3-tfb"><button type="button" class="t" data-act="q3-tfa" data-v="1">✅ صح</button><button type="button" class="f" data-act="q3-tfa" data-v="0">❌ خطأ</button></div></div>
    <div class="p3-or"><p class="p3-sub">اكتبها بالترتيب الصحيح، والتطبيق يخلطها للطالب</p>${[0, 1, 2, 3].map(i => `<div class="p3-orr"><b>${'1234'[i]}</b><input class="p3-in" name="r${i}" maxlength="60" placeholder="${i < 3 ? 'مطلوب' : 'اختياري'}" autocomplete="off"></div>`).join('')}</div>
    <div class="p3-mc"><input class="p3-in ok" name="o0" required maxlength="100" placeholder="الجواب الصحيح" autocomplete="off">
    <p class="p3-sub">خيارات خاطئة (تنكتب لحالها، عدّلها إذا تبي)</p>
    <div class="p3-rows">${[1, 2, 3].map(i => `<div class="p3-row"><input class="p3-wr" name="o${i}" required maxlength="100" placeholder="خيار خاطئ" autocomplete="off"><span class="p3-spark">✨</span></div>`).join('')}</div></div>
    <button class="p3-big" type="submit">حفظ وأضف غيره</button>
    <button type="button" class="p3-many" data-act="q3-more">📷 أضف أسئلة كثيرة من صورة أو Excel</button>
    <button type="button" class="p3-ghost muted" data-act="close-modal">خلصت</button></form>`);
  setTimeout(() => { const b = document.querySelector('.p3-add [name=body]'); if (b) b.focus(); }, 60);
};
ACTS['q3-more'] = () => { closeModals(); ACTS['t-q-add-menu'](); };
document.addEventListener('change', e => { const el = e.target; if (!el.closest || !el.closest('.p3-add')) return; if (el.name === 'o0' || el.name === 'body') { const f = el.form; if (f.o0.value.trim()) qfFillSug(f, false); } });
ACTS['q3-type'] = t => { const f = t.closest('form'), m = t.dataset.t; f.tfm.value = m; f.classList.toggle('tf', m === '1'); f.classList.toggle('or', m === '2');
  t.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t));
  [0, 1, 2, 3].forEach(i => { f['o' + i].required = m === '0'; f['r' + i].required = m === '2' && i < 3; });
  f.body.placeholder = m === '1' ? 'اكتب جملة، مثل: الصلاة خمس مرات في اليوم' : m === '2' ? 'مثل: رتّب أركان الصلاة' : 'اكتب السؤال'; f.body.focus(); };
ACTS['q3-tfa'] = t => { const f = t.closest('form'); f.tfa.value = t.dataset.v; t.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t)); haptic(); };
ACTS['q3-save'] = async f => {
  const btn = f.querySelector('[type=submit]'); if (btn.disabled) return;
  if (f.tfm.value === '2') {
    const body = f.body.value.trim(), items = [0, 1, 2, 3].map(i => f['r' + i].value.trim()).filter(Boolean); if (!body) return;
    if (items.length < 3) return toast('اكتب 3 أشياء على الأقل'); if (new Set(items).size < items.length) return toast('لازم تكون مختلفة');
    const cu = T.qf.cu3 || null; btn.disabled = true;
    const r = await sb.from('questions').insert({ owner_id: T.user.id, status: 'approved', source: 'teacher', qtype: cu ? 'curriculum' : 'general', level: 'medium', body, options: items, correct_index: 0, payload: { kind: 'order' }, curriculum_id: cu, lesson: null }).select().single();
    btn.disabled = false;
    if (r.error) return toast(/options_check/.test(r.error.message || '') ? 'رتّب يحتاج تحديث قاعدة البيانات أول' : errMsg(r.error));
    QS.list.unshift(r.data); qDupIndex(); f.body.value = ''; [0, 1, 2, 3].forEach(i => { f['r' + i].value = ''; });
    toast('انحفظ ✓ اكتب اللي بعده'); f.body.focus(); renderQuestionsKeepModal(); return;
  }
  if (f.tfm.value === '1') {
    const body = f.body.value.trim(); if (!body) return;
    if (f.tfa.value === '') return toast('اضغط ✅ صح أو ❌ خطأ');
    if ((QS.norm[qNorm(body)] || []).length) return toast('هذا السؤال موجود من قبل');
    const cu = T.qf.cu3 || null; btn.disabled = true;
    const r = await sb.from('questions').insert({ owner_id: T.user.id, status: 'approved', source: 'teacher', qtype: cu ? 'curriculum' : 'general', level: 'easy', body, options: ['صح', 'خطأ'], correct_index: f.tfa.value === '1' ? 0 : 1, curriculum_id: cu, lesson: null }).select().single();
    btn.disabled = false;
    if (r.error) return toast(/options_check|correct_index_check/.test(r.error.message || '') ? 'صح أو خطأ يحتاج تحديث قاعدة البيانات أول' : errMsg(r.error));
    QS.list.unshift(r.data); qDupIndex(); f.body.value = ''; f.tfa.value = ''; f.querySelectorAll('.p3-tfb button').forEach(b => b.classList.remove('on'));
    toast('انحفظ ✓ اكتب اللي بعده'); f.body.focus(); renderQuestionsKeepModal(); return;
  }
  const opts = [0, 1, 2, 3].map(i => f['o' + i].value.trim()), body = f.body.value.trim();
  if (new Set(opts).size < 4) return toast('الخيارات لازم تكون مختلفة');
  if ((QS.norm[qNorm(body)] || []).length) return toast('هذا السؤال موجود من قبل');
  const o = opts.slice(); for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
  const cu = T.qf.cu3 || null;
  btn.disabled = true;
  const r = await sb.from('questions').insert({ owner_id: T.user.id, status: 'approved', source: 'teacher', qtype: cu ? 'curriculum' : 'general', level: 'medium', body, options: o, correct_index: o.indexOf(opts[0]), curriculum_id: cu, lesson: null }).select().single();
  btn.disabled = false;
  if (r.error) return toast(errMsg(r.error));
  QS.list.unshift(r.data); qDupIndex();
  f.reset(); [1, 2, 3].forEach(i => { delete f['o' + i].dataset.sug; f['o' + i].classList.remove('sug'); });
  toast('انحفظ ✓ اكتب اللي بعده'); f.body.focus(); renderQuestionsKeepModal();
};
ACTS['q-cu3'] = t => { T.qf.cu3 = t.dataset.id; renderQuestions(); };
ACTS['q-sw3'] = async t => {
  const l = (QS.les3 || [])[+t.dataset.i], on = t.dataset.on === '1'; if (l == null) return;
  const ids = QS.glob.filter(q => q.curriculum_id === T.qf.cu3 && (q.lesson || NO_LESSON) === l).map(q => q.id);
  const sw = t.querySelector('.p3-sw') || t; sw.classList.toggle('on', on); haptic();
  if (await qPickSet(ids, on)) renderQuestions(); else sw.classList.toggle('on', !on);
};
ACTS['q-les3'] = t => { const l = (QS.les3 || [])[+t.dataset.i], c = CU.list.find(x => x.id === T.qf.cu3); if (l == null || !c) return;
  Object.assign(T.qf, { status: 'global', g: 'curriculum', gs: c.subject, gcu: c.id, gl: l, from3: true }); QS.open = null; renderQuestions(); scrollTo(0, 0); };
ACTS['q-own3'] = () => { closeModals(); Object.assign(T.qf, { subj: '__list', cu: '', from3: true }); renderQuestions(); scrollTo(0, 0); };
ACTS['q-bank3'] = () => { Object.assign(T.qf, { status: 'global', g: '', gs: '', gcu: '', gl: null, from3: true }); renderQuestions(); scrollTo(0, 0); };
ACTS['q-home3'] = () => { Object.assign(T.qf, { status: 'approved', subj: '', cu: '', g: '', gs: '', gcu: '', gl: null, from3: false }); QS.searchOn = false; QS.q = ''; renderQuestions(); scrollTo(0, 0); };
ACTS['t-q-search'] = () => { QS.searchOn = !QS.searchOn; if (!QS.searchOn) { QS.q = ''; T.qf.level = 'all'; T.qf.type = 'all'; } renderQuestions(); if (QS.searchOn) setTimeout(() => { const i = document.querySelector('.q-q'); if (i) i.focus(); }, 60); };
ACTS['t-qf-p'] = t => { T.qf[t.dataset.k] = t.dataset.v; renderQuestions(); };
document.addEventListener('input', e => {
  const q = e.target.closest && e.target.closest('.q-q');
  if (q) { QS.q = q.value; const l = document.getElementById('qlist'); if (l) l.innerHTML = qListHtml(); return; }
  const pt = e.target.closest && e.target.closest('.qp-ta');
  if (pt) qPasteInfo();
  const qb = e.target.closest && e.target.closest('#q-b');
  if (qb) { const k = qNorm(qb.value), w = document.getElementById('q-dupw'), id = qb.form.id.value;
    const hit = k.length > 6 && (QS.norm[k] || []).some(x => x !== id);
    if (w) w.classList.toggle('hide', !hit); }
});
ACTS['t-qs'] = t => { T.qf.status = t.dataset.v; T.qf.g = ''; T.qf.gs = ''; T.qf.gcu = ''; T.qf.gl = null; QS.open = null; if (t.dataset.v === 'global') { T.qf.subj = ''; T.qf.cu = ''; } QS.selOn = false; QS.sel.clear(); renderQuestions(); scrollTo(0, 0); };
ACTS['t-qf'] = t => { T.qf[t.dataset.k] = t.value; renderQuestions(); };
ACTS['t-q-add-menu'] = () => {
  const here = T.qf.cu && CU.list.find(c => c.id === T.qf.cu);
  modal(`<div class="aw-sheet"><h3>أضف أسئلة كثيرة</h3>${here ? `<div class="aw-from">${esc(here.subject)} · ${gradeAr(here)}</div>` : ''}
    <button class="aw-opt" data-act="m-run" data-a="t-q-ocr"><span class="aw-oi">📷</span><span class="grow"><b>صوّر ورقة أسئلة</b><small>من الكتاب أو من اختبار</small></span></button>
    <button class="aw-opt" data-act="m-run" data-a="t-q-paste"><span class="aw-oi">📋</span><span class="grow"><b>الصق أسئلة مكتوبة</b><small>سؤال في كل سطر</small></span></button>
    <button class="aw-opt" data-act="m-run" data-a="t-q-import"><span class="aw-oi">📄</span><span class="grow"><b>ملف أسئلة من الكمبيوتر</b><small>ملف Excel لعدد كبير</small></span></button>
    <button class="aw-opt" data-act="m-run" data-a="t-q-code"><span class="aw-oi">🔑</span><span class="grow"><b>رمز من زميل</b><small>أسئلة شاركها معلم آخر</small></span></button>
    <button class="q4-tpl" data-act="m-run" data-a="t-q-template">تنزيل ملف جاهز تعبّيه</button></div>`);
};
ACTS['t-q-more'] = () => sheet('أسئلتي', [
  { act: 'm-run', attrs: 'data-a="t-q-selon"', icon: 'check', label: 'تحديد عدة أسئلة' },
  { act: 'm-run', attrs: 'data-a="t-q-share-all"', icon: 'share', label: 'مشاركة أسئلتي' },
  { act: 'm-run', attrs: 'data-a="t-q-export"', icon: 'download', label: 'تنزيل أسئلتي' }
]);
ACTS['t-q-del-rejected'] = async () => {
  const n = QS.list.filter(q => q.status === 'rejected').length;
  if (!n) return toast('لا توجد أسئلة مرفوضة');
  if (!await ask(`حذف ${n} سؤالاً مرفوضاً نهائياً؟`)) return;
  const { error } = await sb.from('questions').delete().eq('owner_id', T.user.id).eq('status', 'rejected');
  if (error) return toast(errMsg(error)); await tQuestions();
};

/* question form: tap the right answer, segment pickers, save & next */
function qForm(q){
  const isNew = !q || !q.id, ocr = QS.ocrQ && QS.ocrQ.total && isNew && q;
  q = q || { qtype: QS.lastType || 'curriculum', level: QS.lastLevel || 'medium', body: '', options: ['', '', '', ''], correct_index: 0, curriculum_id: QS.lastCu || T.qf.cu3 || '' };
  const seg = (name, cur, map) => `<input type="hidden" name="${name}" value="${cur}"><div class="qf-seg" data-name="${name}">${Object.keys(map).filter(k => k !== 'memory').map(k => `<button type="button" class="${cur === k ? 'on' : ''}" data-act="qf-seg" data-v="${k}">${map[k]}</button>`).join('')}</div>`;
  return `<h3>${ocr ? `سؤال ${QS.ocrQ.total - QS.ocrQ.list.length} من ${QS.ocrQ.total} من الصورة` : isNew ? 'إضافة سؤال' : 'تعديل سؤال'}</h3>${ocr ? '<p class="sub">راجع النص واضغط الدائرة بجانب الإجابة الصحيحة.</p>' : ''}<form class="col qf" data-form="t-save-q"><input type="hidden" name="id" value="${q.id || ''}"><input type="hidden" name="next" value="">
    <div class="field"><label for="q-b">نص السؤال</label><textarea class="input" id="q-b" name="body" rows="2" required maxlength="300" placeholder="اكتب السؤال هنا">${esc(q.body)}</textarea>
      <small id="q-dupw" class="q-dupw hide">هذا السؤال موجود في البنك، ولن يُحفظ مكرراً.</small></div>
    <div class="field"><label class="qf-ol">الخيارات <small class="muted">اضغط الدائرة بجانب الإجابة الصحيحة</small></label><input type="hidden" name="correct" value="${q.correct_index}">
    ${[0, 1, 2, 3].map(i => `<div class="qo${q.correct_index === i ? ' on' : ''}"><button type="button" class="qo-c" data-act="qf-c" data-i="${i}" aria-label="الإجابة الصحيحة ${LETTERS[i]}">${ic('check')}</button><input class="input" name="o${i}" value="${esc(q.options[i])}" required maxlength="100" placeholder="${i === q.correct_index ? 'الإجابة الصحيحة' : 'خيار ' + LETTERS[i]}"></div>`).join('')}
    <button type="button" class="qf-sug" data-act="qf-sug">✨ اقترح إجابات خاطئة</button><small class="qf-sugn hide" id="qf-sugn">اقتراحات تلقائية، عدّلها إذا تحتاج.</small><div class="err hide" id="qf-cerr" role="alert">اختر الإجابة الصحيحة بالضغط على الدائرة بجانبها.</div></div>
    <details class="qf-det"${q.image || !isNew ? ' open' : ''}><summary>تفاصيل السؤال <small class="sub">${LEVEL_AR[q.level] || ''} · ${TYPE_AR[q.qtype] || ''}${q.image ? ' · صورة' : ''}</small></summary>
    <div class="field"><input type="hidden" name="image" value="${esc(q.image || '')}"><div class="q-imgf" id="q-imgf">${qImgField(q.image)}</div><input type="file" id="qf-file" accept="image/*" class="hide" data-change="qf-img-chosen"></div>
    <div class="field"><label>الصعوبة</label>${seg('level', q.level, LEVEL_AR)}</div>
    <div class="field"><label>النوع</label>${seg('qtype', q.qtype, TYPE_AR)}</div></details>
    <div class="field ${q.qtype === 'curriculum' ? '' : 'hide'}" id="q-cuf"><label for="q-cu">المنهج</label><select class="input" id="q-cu" name="cu" data-change="qf-cu">${cuOptions(q.curriculum_id || '')}</select>
      <label for="q-ls" class="q-lsl">الدرس <small class="muted">اختر من القائمة أو اكتب درساً جديداً</small></label><input class="input" id="q-ls" name="lesson" list="q-lsd" maxlength="80" autocomplete="off" value="${esc(q.lesson || (isNew ? QS.lastLesson || '' : ''))}" placeholder="مثال: الزكاة"><datalist id="q-lsd">${qLessonOpts(q.curriculum_id || '')}</datalist></div>
    ${ocr ? `<div class="grid2"><button class="btn" type="button" data-act="t-save-q-next">حفظ والتالي</button><button class="btn soft" type="button" data-act="t-q-ocr-skip">تخطي</button></div>` : isNew ? `<div class="grid2"><button class="btn" type="submit">حفظ</button><button class="btn soft" type="button" data-act="t-save-q-next">حفظ والتالي</button></div>` : `<button class="btn" type="submit">حفظ التعديل</button>`}
    ${q.id ? `<button type="button" class="btn danger" data-act="t-q-del" data-id="${q.id}">${ic('trash')} حذف السؤال</button>` : ''}</form>`;
}
ACTS['qf-seg'] = t => { const s = t.parentElement, f = t.closest('form'); f[s.dataset.name].value = t.dataset.v; s.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t));
  if (s.dataset.name === 'qtype') f.querySelector('#q-cuf').classList.toggle('hide', t.dataset.v !== 'curriculum'); };
function qLessons(cu){ if (!cu) return []; return [...new Set(QS.list.concat(QS.glob).filter(q => q.curriculum_id === cu && q.lesson).map(q => q.lesson))]; }
function qLessonOpts(cu){ return qLessons(cu).map(l => `<option value="${esc(l)}"></option>`).join(''); }
ACTS['qf-cu'] = t => { const d = document.getElementById('q-lsd'); if (d) d.innerHTML = qLessonOpts(t.value); };
ACTS['qf-c'] = t => { const f = t.closest('form'), i = Number(t.dataset.i); f.correct.value = i; const ce = document.getElementById('qf-cerr'); if (ce) ce.classList.add('hide');
  f.querySelectorAll('.qo').forEach((r, j) => { r.classList.toggle('on', j === i); r.querySelector('input').placeholder = j === i ? 'الإجابة الصحيحة' : 'خيار ' + LETTERS[j]; }); };
/* suggest wrong answers without AI: nearby numbers, true/false, or answers of similar questions in the bank */
const Q_NAMES = [
  ['أبو بكر الصديق', 'عمر بن الخطاب', 'عثمان بن عفان', 'علي بن أبي طالب', 'زيد بن حارثة', 'بلال بن رباح', 'خالد بن الوليد', 'سعد بن أبي وقاص', 'الزبير بن العوام', 'طلحة بن عبيد الله', 'عبد الرحمن بن عوف', 'أبو عبيدة بن الجراح', 'مصعب بن عمير', 'حمزة بن عبد المطلب', 'أبو هريرة', 'عبد الله بن عباس', 'عبد الله بن مسعود', 'معاذ بن جبل', 'أنس بن مالك', 'سلمان الفارسي'],
  ['آدم عليه السلام', 'نوح عليه السلام', 'إبراهيم عليه السلام', 'إسماعيل عليه السلام', 'إسحاق عليه السلام', 'يعقوب عليه السلام', 'يوسف عليه السلام', 'موسى عليه السلام', 'هارون عليه السلام', 'داود عليه السلام', 'سليمان عليه السلام', 'يونس عليه السلام', 'عيسى عليه السلام', 'هود عليه السلام', 'صالح عليه السلام', 'شعيب عليه السلام'],
  ['آدم', 'نوح', 'إبراهيم', 'إسماعيل', 'إسحاق', 'يعقوب', 'يوسف', 'موسى', 'هارون', 'داود', 'سليمان', 'يونس', 'عيسى', 'هود', 'صالح', 'شعيب', 'لوط', 'زكريا', 'يحيى', 'أيوب'],
  ['خديجة بنت خويلد', 'عائشة بنت أبي بكر', 'فاطمة الزهراء', 'حفصة بنت عمر', 'أم سلمة', 'سمية بنت خياط', 'أسماء بنت أبي بكر', 'آمنة بنت وهب', 'حليمة السعدية', 'زينب بنت جحش']
];
const QSTOP = new Set(['ما', 'من', 'هو', 'هي', 'في', 'كم', 'متى', 'اين', 'أين', 'هل', 'ماذا', 'لماذا', 'كيف', 'اي', 'أي', 'الى', 'على', 'عن', 'يسمى', 'تسمى', 'the', 'what', 'is', 'of', 'a']);
function qSuggest(body, ans, n){
  n = n || 3; ans = String(ans || '').trim(); if (!ans) return [];
  const ar = /[٠-٩]/.test(ans), toW = x => x.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)), toA = x => ar ? String(x).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : String(x);
  const shuf = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  const m = toW(ans).match(/^(-?\d+(?:[.,]\d+)?)\s*(.*)$/);
  if (m) { // number, maybe with a unit
    const dec = (m[1].split(/[.,]/)[1] || '').length, v = Number(m[1].replace(',', '.')), u = m[2] ? ' ' + m[2] : '', st = dec ? Math.pow(10, -dec) : 1;
    const year = !dec && v >= 1000 && v <= 2100;
    let pool = year ? [1, -1, 2, -2, 3, -3, 5, -5, 10, -10].map(d => v + d) : [v + st, v - st, v + 2 * st, v - 2 * st, v + 10 * st, v - 10 * st, v * 2, v / 2];
    if (!dec && v >= 10) { const r = Number(String(Math.abs(v)).split('').reverse().join('')) * Math.sign(v); pool.unshift(r); }
    pool = [...new Set(pool.map(x => Number(x.toFixed(dec))))].filter(x => x !== v && (v < 0 || x >= 0) && (dec || Number.isInteger(x)));
    const near = shuf(pool.slice(0, 5)), far = shuf(pool.slice(5));
    return near.slice(0, 2).concat(far, near.slice(2)).slice(0, n).map(x => toA(dec ? x.toFixed(dec) : x) + u);
  }
  const tf = { 'صح': 'خطأ', 'خطأ': 'صح', 'خطا': 'صح', 'نعم': 'لا', 'لا': 'نعم', 'صحيح': 'خطأ', 'true': 'false', 'false': 'true' };
  if (tf[ans.toLowerCase()]) return [tf[ans.toLowerCase()]];
  // known name families: a person answer gets other people of the same kind
  const an0 = qNorm(ans), who = /^(من|مَن)\s+(هو|هي|الذي|التي|اول|أول|اخر|آخر|اشهر|أشهر|القائل|قائل|الصحابي|الصحابية|النبي|الخليفة)/.test(qNorm(body)) || /^(who)\b/i.test(body.trim());
  const islamic = /(صحاب|خليف|أسلم|اسلم|نبي|رسول|الأنبياء|الانبياء|الإسلام|الاسلام|غزو|هجر)/.test(body), named = /\s(بن|بنت)\s|^(أبو|ابو|أم|ام)\s/.test(ans);
  const fam = Q_NAMES.find(g => g.some(x => qNorm(x) === an0)) || (who && (named || islamic)
    ? (/\sبنت\s|^(أم|ام)\s/.test(ans) ? Q_NAMES[3] : /(نبي|الأنبياء|الانبياء)/.test(body) && !named && !/(صحاب|خليف|أسلم|اسلم)/.test(body) ? Q_NAMES[2] : Q_NAMES[0]) : null);
  if (fam) return shuf(fam.filter(x => qNorm(x) !== an0)).slice(0, n);
  // similar questions: share key words (not only the opening words)
  const toks = t => qNorm(t).split(' ').filter(w => w.length > 1);
  const qt = toks(body), key = qt.filter(w => !QSTOP.has(w)), head = qt.slice(0, 2).join(' ');
  const an = qNorm(ans), aw = an.split(' ').length;
  const score = new Map();
  QS.list.concat(QS.glob).forEach(q => {
    if (!q.options || q.options.length < 2) return;
    const t = toks(q.body), k2 = new Set(t.filter(w => !QSTOP.has(w)));
    const kw = key.filter(w => k2.has(w)).length; if (!kw) return;
    let sc = kw * 2 + (head && t.slice(0, 2).join(' ') === head ? 3 : 0);
    if (sc < 4) return;
    q.options.forEach((o, i) => { const on = qNorm(o); if (!on || on === an || key.includes(on)) return;
      const w = Math.abs(on.split(' ').length - aw) <= 1 ? 1 : 0.4, v = sc * w * (i === q.correct_index ? 1.5 : 1);
      if ((score.get(o.trim()) || 0) < v) score.set(o.trim(), v); });
  });
  const ranked = [...score.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0]);
  const seen = new Set([an]); const out = [];
  shuf(ranked.slice(0, n + 3)).concat(ranked).forEach(o => { const k = qNorm(o); if (out.length < n && !seen.has(k)) { seen.add(k); out.push(o); } });
  return out;
}
function qfFillSug(f, force){
  const ci = Number(f.correct.value); if (ci < 0) { if (force) { const ce = document.getElementById('qf-cerr'); if (ce) ce.classList.remove('hide'); } return 0; }
  const ans = f['o' + ci].value, slots = [0, 1, 2, 3].filter(i => i !== ci && (force ? (!f['o' + i].value.trim() || f['o' + i].dataset.sug) : !f['o' + i].value.trim()));
  if (!slots.length) return force ? toast('امسح خانة لنقترح فيها') : 0;
  const sug = qSuggest(f.body.value, ans, slots.length);
  if (!sug.length) return force ? toast(ans.trim() ? 'ما لقيت اقتراحات مناسبة، اكتبها بنفسك' : 'اكتب الإجابة الصحيحة أولاً') : 0;
  sug.forEach((v, k) => { const el = f['o' + slots[k]]; el.value = v; el.dataset.sug = '1'; el.classList.add('sug'); });
  const nt = document.getElementById('qf-sugn'); if (nt) nt.classList.remove('hide');
  return sug.length;
}
ACTS['qf-sug'] = t => { const f = t.closest('form'); [0, 1, 2, 3].forEach(i => { const el = f['o' + i]; if (el.dataset.sug) el.value = ''; }); qfFillSug(f, true); };
document.addEventListener('focusin', e => { const el = e.target; if (el.dataset && el.dataset.sug && el.closest('.qf .qo')) setTimeout(() => el.select(), 0); });
document.addEventListener('change', e => {
  const el = e.target; if (!el.closest || !el.closest('.qf .qo')) return;
  const f = el.form; if (!f || !f.correct) return;
  if (el.name === 'o' + f.correct.value) { if (el.value.trim()) qfFillSug(f, false); }
  else { delete el.dataset.sug; el.classList.remove('sug'); }
});
function qImgField(url){ return url ? `<img src="${esc(url)}" alt=""><div class="q-imgb"><button type="button" class="btn sm soft" data-act="qf-img">تغيير الصورة</button><button type="button" class="btn sm ghost" data-act="qf-img-x">إزالة</button></div>`
  : `<button type="button" class="q-imgadd" data-act="qf-img">${ic('image')}<span>إضافة صورة للسؤال <small>(اختياري)</small></span></button>`; }
ACTS['qf-img'] = () => document.getElementById('qf-file').click();
ACTS['qf-img-x'] = t => { const f = t.closest('form'); f.image.value = ''; document.getElementById('q-imgf').innerHTML = qImgField(''); };
/* shrink a photo to a light JPEG before upload */
async function shrinkImg(file, max){
  const bmp = await createImageBitmap(file); const k = Math.min(1, (max || 1000) / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.82));
}
ACTS['qf-img-chosen'] = async t => {
  const file = t.files && t.files[0]; if (!file) return; t.value = '';
  const box = document.getElementById('q-imgf'), f = t.closest('form'); box.innerHTML = '<div class="spin sm"></div>';
  try {
    const blob = await shrinkImg(file, 1000), path = `${T.user.id}/${crypto.randomUUID()}.jpg`;
    const up = await sb.storage.from('qimg').upload(path, blob, { contentType: 'image/jpeg' }); if (up.error) throw up.error;
    const url = sb.storage.from('qimg').getPublicUrl(path).data.publicUrl;
    f.image.value = url; box.innerHTML = qImgField(url);
  } catch(e){ box.innerHTML = qImgField(f.image.value); toast('تعذر رفع الصورة: ' + errMsg(e)); }
};
ACTS['t-save-q-next'] = t => { const f = t.closest('form'); f.next.value = '1'; f.requestSubmit(); };
ACTS['t-q-add'] = async () => { QS.ocrQ = null; if (T.qf.cu) { QS.lastCu = T.qf.cu; QS.lastType = 'curriculum'; } await loadCurricula().catch(() => {}); closeModals(); modal(qForm()); setTimeout(() => { const b = document.getElementById('q-b'); if (b) b.focus(); }, 60); };
ACTS['t-q-edit'] = async t => { await loadCurricula().catch(() => {}); modal(qForm(QS.list.find(x => x.id === t.dataset.id))); };
ACTS['t-save-q'] = async f => {
  const next = f.next.value === '1'; f.next.value = '';
  const row = { qtype: f.qtype.value, level: f.level.value, body: f.body.value.trim(), options: [0, 1, 2, 3].map(i => f['o' + i].value.trim()), correct_index: Number(f.correct.value), curriculum_id: f.qtype.value === 'curriculum' ? (f.cu.value || null) : null, image: f.image.value || null };
  row.lesson = row.curriculum_id ? (f.lesson.value.replace(/\s+/g, ' ').trim().slice(0, 80) || null) : null;
  if (row.correct_index < 0) { const ce = document.getElementById('qf-cerr'); if (ce) { ce.classList.remove('hide'); ce.scrollIntoView({ block: 'center' }); } return; }
  QS.lastCu = f.cu.value; QS.lastType = row.qtype; QS.lastLevel = row.level; QS.lastLesson = row.lesson || '';
  if (new Set(row.options).size < 4) return toast('الخيارات يجب أن تكون مختلفة');
  const k = qNorm(row.body);
  if ((QS.norm[k] || []).some(x => x !== f.id.value)) return toast('هذا السؤال موجود في البنك، لا يمكن تكراره');
  if (!f.id.value && row.qtype !== 'memory') { const c = row.options[row.correct_index], o = row.options.slice(); for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } row.options = o; row.correct_index = o.indexOf(c); }
  const r = f.id.value ? await sb.from('questions').update(row).eq('id', f.id.value).select().single() : await sb.from('questions').insert(Object.assign({ owner_id: T.user.id, status: 'approved', source: 'teacher' }, row)).select().single();
  if (r.error) return toast(errMsg(r.error));
  if (f.id.value) { const i = QS.list.findIndex(x => x.id === f.id.value); if (i >= 0) QS.list[i] = r.data; } else QS.list.unshift(r.data);
  qDupIndex();
  if (QS.ocrQ && QS.ocrQ.total && !f.id.value) { QS.ocrQ.saved++; return qOcrNext(); }
  if (next) {
    f.image.value = ''; document.getElementById('q-imgf').innerHTML = qImgField('');
    f.body.value = ''; [0, 1, 2, 3].forEach(i => { const el = f['o' + i]; el.value = ''; delete el.dataset.sug; el.classList.remove('sug'); }); const sn = document.getElementById('qf-sugn'); if (sn) sn.classList.add('hide'); ACTS['qf-c'](f.querySelector('[data-i="0"]'));
    const w = document.getElementById('q-dupw'); if (w) w.classList.add('hide');
    f.body.focus(); toast(`تم الحفظ. أسئلتك المتاحة: ${QS.list.filter(q => q.status === 'approved').length}`);
    const d = document.getElementById('q-lsd'); if (d) d.innerHTML = qLessonOpts(f.cu.value);
    renderQuestionsKeepModal(); return;
  }
  closeModals(); toast(f.id.value ? 'تم حفظ التعديل' : 'تمت إضافة السؤال ودخل البنك'); if (!f.id.value && T.qf.status !== 'approved') T.qf.status = 'approved'; renderQuestions();
};
function renderQuestionsKeepModal(){ const m = [...document.querySelectorAll('.modal-back')], ys = m.map(x => { const mo = x.querySelector('.modal'); return mo ? mo.scrollTop : 0; }); m.forEach(x => x.remove()); renderQuestions(); m.forEach((x, i) => { document.body.appendChild(x); const mo = x.querySelector('.modal'); if (mo) mo.scrollTop = ys[i]; }); }

/* approve / reject with undo */
function qSetStatus(ids, s, msg){
  const prev = {}; ids.forEach(id => { const q = QS.list.find(x => x.id === id); if (q) { prev[id] = q.status; q.status = s; } });
  QS.sel.clear(); renderQuestions();
  snack(msg, () => { ids.forEach(id => { const q = QS.list.find(x => x.id === id); if (q && prev[id]) q.status = prev[id]; }); renderQuestions(); },
    async () => { const { error } = await sb.from('questions').update({ status: s }).in('id', ids); if (error) { toast(errMsg(error)); await tQuestions(); } });
}
ACTS['t-q-status'] = t => { const s = t.dataset.s; qSetStatus([t.dataset.id], s, s === 'approved' ? 'صار السؤال متاح في التحديات' : 'تم رفض السؤال'); };
ACTS['t-q-approve-all'] = () => { const ids = QS.list.filter(q => q.status === 'draft').map(q => q.id); qSetStatus(ids, 'approved', `تمت إتاحة ${ids.length} سؤالاً`); };
ACTS['t-q-del'] = async t => {
  if (!await ask('حذف هذا السؤال نهائياً؟')) return;
  const { error } = await sb.from('questions').delete().eq('id', t.dataset.id);
  if (error) return toast(errMsg(error));
  closeModals(); await tQuestions();
};

/* bulk selection */
ACTS['t-q-selon'] = () => { QS.selOn = !QS.selOn; QS.sel.clear(); renderQuestions(); };
ACTS['t-q-selx'] = () => { QS.selOn = false; QS.sel.clear(); renderQuestions(); };
ACTS['t-q-pick'] = t => { const id = t.dataset.id; QS.sel.has(id) ? QS.sel.delete(id) : QS.sel.add(id); renderQuestions(); };
ACTS['t-q-selall'] = () => { const ids = qFiltered().map(q => q.id); const all = ids.every(id => QS.sel.has(id)); ids.forEach(id => all ? QS.sel.delete(id) : QS.sel.add(id)); renderQuestions(); };
ACTS['t-q-bulk'] = t => { const ids = [...QS.sel], s = t.dataset.s; closeModals(); qSetStatus(ids, s, `${s === 'approved' ? 'تمت إتاحة' : s === 'rejected' ? 'تم رفض' : 'تم نقل'} ${ids.length} سؤالاً`); };
ACTS['t-q-bulk-more'] = () => sheet(`${QS.sel.size} سؤالاً محدداً`, [
  { act: 't-q-bulk', attrs: 'data-s="approved"', icon: 'check', label: 'إتاحة في التحديات' },
  { act: 't-q-bulk', attrs: 'data-s="draft"', icon: 'eye', label: 'إرجاعها للمراجعة' },
  { act: 't-q-bulk', attrs: 'data-s="rejected"', icon: 'x', label: 'رفض' },
  { act: 't-q-bulk-lv', attrs: 'data-v="easy"', icon: 'layers', label: 'جعلها سهلة' },
  { act: 't-q-bulk-lv', attrs: 'data-v="medium"', icon: 'layers', label: 'جعلها متوسطة' },
  { act: 't-q-bulk-lv', attrs: 'data-v="hard"', icon: 'layers', label: 'جعلها صعبة' },
  { act: 't-q-share', icon: 'share', label: 'مشاركة مع معلم' },
  null,
  { act: 't-q-bulk-del', icon: 'trash', label: 'حذف المحدد', danger: true }
]);
ACTS['t-q-bulk-lv'] = async t => { const ids = [...QS.sel]; closeModals();
  const { error } = await sb.from('questions').update({ level: t.dataset.v }).in('id', ids); if (error) return toast(errMsg(error));
  ids.forEach(id => { const q = QS.list.find(x => x.id === id); if (q) q.level = t.dataset.v; }); QS.sel.clear(); toast('تم تغيير المستوى'); renderQuestions(); };
ACTS['t-q-bulk-unpick'] = async () => { const P = QS.pick || new Set(), pk = [...QS.sel].filter(id => P.has(id)), own = [...QS.sel].filter(id => !P.has(id));
  if (!await ask(`إزالة ${pk.length} سؤالاً من البنك من أسئلتك؟ لن تظهر لطلبتك، وتبقى في بنك الأسئلة إذا احتجتها.${own.length ? `\n\n(${own.length} من أسئلتك الخاصة المحددة لن تتأثر)` : ''}`, { title: 'إزالة من أسئلتي؟', ok: 'إزالة', danger: true, safe: true })) return;
  if (await qPickSet(pk, false)) { pk.forEach(id => QS.sel.delete(id)); if (!QS.sel.size) QS.selOn = false; toast(`أُزيل ${pk.length} سؤالاً من أسئلتك`); renderQuestions(); } };
ACTS['t-q-bulk-del'] = async () => { const P = QS.pick || new Set(), pk = [...QS.sel].filter(id => P.has(id)), ids = [...QS.sel].filter(id => !P.has(id)); closeModals();
  if (!await ask(`حذف ${ids.length} سؤالاً نهائياً؟${pk.length ? ` و${pk.length} سؤالاً من البنك ستُزال من أسئلتك فقط.` : ''}`)) return;
  if (pk.length && !await qPickSet(pk, false)) return;
  const { error } = ids.length ? await sb.from('questions').delete().in('id', ids) : {}; if (error) return toast(errMsg(error));
  QS.sel.clear(); QS.selOn = false; await tQuestions(); };

// One tap: remove/delete every question in the folder the teacher is looking at.
ACTS['q-clear'] = async t => { let list;
  if (t && t.dataset.s != null) { const keep = [T.qf.subj, T.qf.cu]; T.qf.subj = t.dataset.s; T.qf.cu = ''; list = qFiltered(); [T.qf.subj, T.qf.cu] = keep; } else list = qFiltered();
  if (!list.length) return;
  const pk = list.filter(q => q._pk).map(q => q.id), ids = list.filter(q => !q._pk).map(q => q.id);
  const msg = [ids.length ? `حذف ${ids.length} سؤالاً كتبتها نهائياً` : '', pk.length ? `إزالة ${pk.length} سؤالاً من البنك من أسئلتك (تبقى في البنك)` : ''].filter(Boolean).join('، و');
  if (!await ask(msg + '؟', { title: 'تفريغ المجلد', ok: ids.length ? 'حذف' : 'إزالة' })) return;
  if (pk.length && !await qPickSet(pk, false)) return;
  const { error } = ids.length ? await sb.from('questions').delete().in('id', ids) : {}; if (error) return toast(errMsg(error));
  T.qf.subj = ''; T.qf.cu = null; await tQuestions(); toast('تم');
};
/* public bank */
ACTS['t-q-view'] = () => toast('هذا سؤال من بنك الأسئلة. انسخه إلى أسئلتك لتعدّله.');
ACTS['t-q-copy'] = async t => {
  const g = QS.glob.find(x => x.id === t.dataset.id); if (!g) return;
  const { data, error } = await sb.from('questions').insert({ owner_id: T.user.id, status: 'approved', source: 'copy', qtype: g.qtype, level: g.level, body: g.body, options: g.options, correct_index: g.correct_index }).select().single();
  if (error) return toast(errMsg(error));
  QS.list.unshift(data); qDupIndex(); toast('تم النسخ إلى أسئلتك، يمكنك تعديله الآن'); renderQuestions();
};

/* Excel template / export */
const QHEAD = ['السؤال', 'أ', 'ب', 'ج', 'د', 'الإجابة الصحيحة', 'المستوى', 'النوع'];
ACTS['t-q-template'] = async () => { await XL();
  const ws = XLSX.utils.aoa_to_sheet([QHEAD, ['ما عاصمة دولة الكويت؟', 'مدينة الكويت', 'الجهراء', 'الفحيحيل', 'الأحمدي', 'أ', 'سهل', 'عام'], ['كم يساوي 12 × 12؟', '124', '144', '154', '164', 'ب', 'متوسط', 'سرعة بديهة'], ['الصلاة خمس مرات في اليوم', '', '', '', '', 'صح', 'سهل', 'منهج'], ['رتّب خطوات الصلاة', 'الوضوء', 'استقبال القبلة', 'تكبيرة الإحرام', 'قراءة الفاتحة', 'ترتيب', 'متوسط', 'منهج']]);
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'الأسئلة'); XLSX.writeFile(wb, 'نموذج-الأسئلة.xlsx');
};
ACTS['t-q-export'] = async () => { await XL();
  const rows = [QHEAD.concat(['الحالة'])].concat(QS.list.map(q => [q.body].concat(q.options, [LETTERS[q.correct_index], LEVEL_AR[q.level], TYPE_AR[q.qtype], STATUS_AR[q.status]])));
  const ws = XLSX.utils.aoa_to_sheet(rows), wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'الأسئلة'); XLSX.writeFile(wb, 'أسئلتي.xlsx');
};
ACTS['t-q-import'] = () => { QS.toLes = null; closeModals(); document.getElementById('qxl').click(); };

/* parse rows (Excel) into checked candidates with a reason for each problem */
const Q_LV = { 'سهل': 'easy', 'متوسط': 'medium', 'صعب': 'hard', easy: 'easy', medium: 'medium', hard: 'hard' };
const Q_TY = { 'منهج': 'curriculum', 'عام': 'general', 'بديهة': 'quick', 'سرعة بديهة': 'quick', 'ذاكرة': 'general' };
function qCheck(c, seen){
  if (!c.body) return 'نص السؤال فارغ';
  if (c.options.length < 2 || (c.payload && c.options.length < 3)) return 'الخيارات ناقصة';
  if (c.options.some(o => !o)) return 'أحد الخيارات فارغ';
  if (new Set(c.options).size < c.options.length) return 'خيارات مكررة';
  if (c.correct_index < 0) return 'الإجابة الصحيحة غير واضحة';
  const k = qNorm(c.body);
  if (seen.has(k)) return 'مكرر داخل الملف';
  seen.add(k);
  if ((QS.norm[k] || []).length) return 'موجود مسبقاً في البنك';
  return '';
}
function parseQuestions(rows){
  const first = String((rows[0] || [])[0] || '');
  const head = /سؤال|question/i.test(first), body = head ? rows.slice(1) : rows, seen = new Set();
  const map = { 'أ': 0, 'ا': 0, 'a': 0, '1': 0, 'ب': 1, 'b': 1, '2': 1, 'ج': 2, 'c': 2, '3': 2, 'د': 3, 'd': 3, '4': 3 };
  return body.map((r, i) => {
    if (!r || r.every(x => String(x == null ? '' : x).trim() === '')) return null;
    let opts = [1, 2, 3, 4].map(j => String(r[j] == null ? '' : r[j]).trim());
    const ans = String(r[5] == null ? '' : r[5]).trim();
    let ci = ans.toLowerCase() in map ? map[ans.toLowerCase()] : opts.indexOf(ans), payload = null;
    /* «صح أو خطأ»: answer cell صح/خطأ with no options · «رتّب»: answer cell ترتيب, options in the right order */
    if (/^(صح|صحيح|خطأ|خطا|غلط)$/.test(ans) && !opts[2] && !opts[3]) { opts = ['صح', 'خطأ']; ci = /^صح/.test(ans) ? 0 : 1; }
    else if (/^(ترتيب|رتب|رتّب)$/.test(ans)) { opts = opts.filter(Boolean); ci = 0; payload = { kind: 'order' }; }
    const c = { line: i + (head ? 2 : 1), body: String(r[0] || '').trim(), options: opts, correct_index: ci, payload, level: Q_LV[String(r[6] || '').trim()] || 'medium', qtype: Q_TY[String(r[7] || '').trim()] || 'curriculum' };
    c.err = qCheck(c, seen); return c;
  }).filter(Boolean);
}
/* paste: one question per line → السؤال | الصحيح | خطأ | خطأ | خطأ */
function parsePasteQ(txt, level, qtype){
  const seen = new Set();
  return String(txt || '').split(/\r?\n/).map((l, i) => ({ l: l.trim(), i })).filter(x => x.l).map(x => {
    const p = x.l.split(/\s*[|\t]\s*/).map(s => s.trim());
    const right = p[1] || '', wrong = p.slice(2, 5);
    const ci = Math.floor(Math.random() * 4), opts = wrong.slice(); opts.splice(ci, 0, right);
    while (opts.length < 4) opts.push('');
    const c = { line: x.i + 1, body: p[0].replace(/^\d+[\.\-\)]\s*/, ''), options: opts.slice(0, 4), correct_index: right ? ci : -1, level, qtype };
    c.err = p.length < 5 ? 'يحتاج السؤال والإجابة الصحيحة و3 خيارات خاطئة' : qCheck(c, seen); return c;
  });
}
ACTS['t-q-paste'] = t => { if (!(t && t.dataset && t.dataset.keep)) QS.toLes = null; closeModals(); const keep = t && t.dataset && t.dataset.keep ? (QS.pasteText || '') : '';
  modal(`<h3>لصق أسئلة كنص</h3><p class="sub">كل سؤال في سطر: السؤال | الإجابة الصحيحة | خطأ | خطأ | خطأ</p>
    <textarea class="input qp-ta" rows="7" dir="auto" placeholder="ما عاصمة الكويت؟ | مدينة الكويت | الجهراء | الأحمدي | الفروانية">${esc(keep)}</textarea>
    <div class="grid2"><select class="input" id="qp-lv">${Object.keys(LEVEL_AR).map(k => `<option value="${k}" ${k === 'medium' ? 'selected' : ''}>${LEVEL_AR[k]}</option>`).join('')}</select>
    <select class="input" id="qp-ty">${['curriculum', 'general', 'quick'].map(k => `<option value="${k}">${TYPE_AR[k]}</option>`).join('')}</select></div>
    <p class="sub" id="qp-info">ترتيب الخيارات يُخلط تلقائياً.</p>
    <button class="btn" data-act="t-q-paste-go">معاينة</button>`);
  setTimeout(() => { const t = document.querySelector('.qp-ta'); if (t) t.focus(); }, 60);
};
function qPasteInfo(){ const ta = document.querySelector('.qp-ta'), el = document.getElementById('qp-info'); if (!ta || !el) return;
  const c = parsePasteQ(ta.value, 'medium', 'general'), ok = c.filter(x => !x.err).length;
  el.textContent = c.length ? `${ok} سؤالاً صالحاً${c.length - ok ? `، و${c.length - ok} سطراً فيه مشكلة` : ''}` : 'ترتيب الخيارات يُخلط تلقائياً.'; }
ACTS['t-q-paste-go'] = () => {
  QS.pasteText = document.querySelector('.qp-ta').value;
  const c = parsePasteQ(QS.pasteText, document.getElementById('qp-lv').value, document.getElementById('qp-ty').value);
  if (!c.length) return toast('الصق الأسئلة أولاً');
  closeModals(); qPreview(c, 'لصق');
};
ACTS['t-q-chosen'] = async t => {
  const file = t.files && t.files[0];
  if (!file) return;
  try { const c = parseQuestions(await readRows(file)); t.value = '';
    if (!c.length) return toast('الملف فارغ');
    qPreview(c, file.name);
  } catch(e){ toast(errMsg(e)); }
};
/* preview before inserting: valid / duplicates / errors with reasons */
function qPreview(c, src){
  QS.pv = c;
  const ok = c.filter(x => !x.err), bad = c.filter(x => x.err), dup = ok.filter(x => x.dup), nNew = ok.length - dup.length;
  modal(`<h3>معاينة الأسئلة</h3><p class="sub">${esc(src)}</p>
    <div class="pv-sum"><span class="ok">${ok.length} صالح</span>${dup.length ? `<span class="warn">${dup.length} موجود مسبقاً</span>` : ''}${bad.length ? `<span class="bad">${bad.length} فيه مشكلة</span>` : ''}</div>
    ${bad.length ? `<div class="qpv-bad"><b>لن تُضاف هذه الأسطر:</b>${bad.slice(0, 30).map(x => `<div><em>سطر ${x.line}</em> ${esc(x.err)}${x.body ? `: <span>${esc(x.body.slice(0, 40))}</span>` : ''}</div>`).join('')}${bad.length > 30 ? `<div class="muted">و${bad.length - 30} أخرى</div>` : ''}</div>` : ''}
    <div class="qpv-list">${ok.slice(0, 40).map(x => `<div class="qpv${x.dup ? ' dup' : ''}"><b>${esc(x.body)}</b><small>${esc(x.options[x.correct_index])} · ${LEVEL_AR[x.level]}${x.dup ? ' · موجود مسبقاً' : ''}</small></div>`).join('')}${ok.length > 40 ? `<p class="muted center">و${ok.length - 40} سؤالاً آخر</p>` : ''}</div>
    <label class="chk"><input type="checkbox" id="qpv-rev"> أريد مراجعتها قبل إتاحتها في التحديات</label>
    ${nNew ? '' : `<p class="err" role="status">لا توجد أسئلة جديدة لإضافتها: ${dup.length ? 'كل الأسئلة الصالحة موجودة مسبقاً.' : 'صحّح الأسطر التي فيها مشكلة.'}</p>`}
    <button class="btn" data-act="t-q-pv-save" ${nNew ? '' : 'disabled'}>${nNew ? `إضافة ${nNew} سؤالاً جديداً` : 'لا جديد لإضافته'}</button>
    ${src === 'لصق' ? `<button class="btn soft" data-act="t-q-paste" data-keep="1">رجوع لتعديل النص</button>` : ''}`);
}
ACTS['t-q-pv-save'] = async t => {
  const skip = document.getElementById('qpv-skip'), rev = document.getElementById('qpv-rev');
  const src = QS.pv.filter(x => !x.err && !x.dup && !x.saved);
  const rows = src.map(x => ({ owner_id: T.user.id, qtype: x.qtype, level: x.level, body: x.body, options: x.options, correct_index: x.correct_index, payload: x.payload || null, status: rev && rev.checked ? 'draft' : 'approved', source: 'teacher', curriculum_id: QS.toLes ? QS.toLes.cu : x.qtype === 'curriculum' ? (T.qf.cu || null) : null, lesson: QS.toLes && QS.toLes.l !== NO_LESSON ? QS.toLes.l : null }));
  if (!rows.length) return toast('لا توجد أسئلة جديدة لإضافتها');
  t.disabled = true; t.textContent = 'جارٍ الحفظ…';
  const before = QS.pv.filter(x => x.saved).length; let done = before;
  try {
    /* batches that succeed are marked saved, so a retry sends only what is left */
    for (let i = 0; i < rows.length; i += 100) { const { error } = await sb.from('questions').insert(rows.slice(i, i + 100)); if (error) throw error; src.slice(i, i + 100).forEach(x => { x.saved = true; }); done += Math.min(100, rows.length - i); }
    closeModals(); T.qf.status = rows[0].status;
    toast(`تمت إضافة ${done} سؤالاً` + (rows[0].status === 'draft' ? ' للمراجعة' : ''));
    await tQuestions(); if (QS.toLes) { QS.toLes = null; q4LedSheet(QS.led); }
  } catch(e){ t.disabled = false; const left = QS.pv.filter(x => !x.err && !x.dup && !x.saved).length;
    t.textContent = done ? `إكمال إضافة ${left} سؤالاً` : 'إعادة المحاولة';
    toast(done ? `حُفظ ${done} سؤالاً وتعذّر الباقي (${left}). اضغط لإكمال الإضافة` : 'تعذّر حفظ الأسئلة. تأكد من الاتصال وحاول مجدداً'); }
};

/* share questions between teachers by a short code */
async function qShareIds(ids){
  if (!ids.length) return toast('لا توجد أسئلة للمشاركة');
  closeModals();
  try {
    const code = await rpc('share_questions', { p_ids: ids, p_title: T.name ? 'أسئلة ' + T.name : null });
    const url = location.origin + location.pathname + '#/t/qshare/' + code;
    const msg = `أشاركك ${ids.length} سؤالاً في «تحدي الستين». افتح الرابط لإضافتها إلى أسئلتك:\n${url}\nأو أدخل الرمز: ${code}`;
    modal(`<h3>مشاركة ${ids.length} سؤالاً</h3><p class="sub">أرسل الرمز أو الرابط لزميلك، وتُضاف الأسئلة عنده جاهزة.</p>
      <div class="qs-code">${code}</div>
      <a class="btn wa-btn" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${ic('send')} إرسال عبر واتساب</a>
      <button class="btn soft" data-act="t-q-share-copy" data-u="${esc(url)}">نسخ الرابط</button>`);
  } catch(e){ toast(errMsg(e)); }
}
ACTS['t-q-share'] = () => qShareIds([...QS.sel]);
ACTS['t-q-share-all'] = () => qShareIds(QS.list.filter(q => q.status === 'approved').map(q => q.id));
ACTS['t-q-share-copy'] = t => copyBox(t.dataset.u, 'رابط المشاركة');
ACTS['t-q-code'] = async () => { closeModals();
  const v = await ask('أدخل رمز المشاركة الذي وصلك من زميلك', { title: 'إضافة أسئلة برمز', input: '', placeholder: 'مثال: K7M2QX', ok: 'عرض الأسئلة', dir: 'ltr' });
  if (v) qSharePreview(v.trim().toUpperCase());
};
async function qSharePreview(code){
  if (!code) return;
  try {
    const p = await rpc('shared_preview', { p_code: code });
    if (!p) return toast(ERR.bad_code);
    const qs = p.questions || [];
    modal(`<h3>أسئلة من ${esc(p.from || 'زميل')}</h3><p class="sub">${qs.length} سؤالاً. تُضاف إلى أسئلتك متاحة، ويمكنك تعديلها.</p>
      <div class="qpv-list">${qs.slice(0, 60).map(x => `<div class="qpv"><b>${x.image ? '🖼️ ' : ''}${esc(x.body)}</b><small>${LEVEL_AR[x.level] || ''} · ${TYPE_AR[x.qtype] || ''}</small></div>`).join('')}</div>
      <button class="btn" data-act="t-q-share-import" data-c="${esc(code)}" ${qs.length ? '' : 'disabled'}>إضافة إلى أسئلتي</button>`);
  } catch(e){ toast(errMsg(e)); }
}
ACTS['t-q-share-import'] = async t => {
  t.disabled = true;
  try { const n = await rpc('import_shared', { p_code: t.dataset.c }); closeModals();
    toast(n ? `تمت إضافة ${n} سؤالاً` : 'هذه الأسئلة موجودة عندك مسبقاً');
    if (location.hash.includes('qshare')) history.replaceState(null, '', '#/t/questions');
    T.qf.status = 'approved'; await tQuestions();
  } catch(e){ t.disabled = false; toast(errMsg(e)); }
};

/* read questions from a photo of a worksheet (OCR in the browser) */
const OCRJS = 'vendor/tesseract-5.1.1.min.js?v=555';
ACTS['t-q-ocr'] = () => { closeModals(); document.getElementById('qocr').click(); };
ACTS['t-q-ocr-chosen'] = async t => {
  const file = t.files && t.files[0]; if (!file) return; t.value = '';
  const m = modal(`<h3>قراءة الأسئلة من الصورة</h3><p class="sub" id="ocr-st">جارٍ تجهيز القارئ… أول مرة تأخذ دقيقة تقريباً.</p><div class="ocr-bar"><i id="ocr-p"></i></div>`);
  const st = p => { const a = document.getElementById('ocr-p'), b = document.getElementById('ocr-st'); if (a) a.style.width = Math.round(p * 100) + '%'; if (b && p > 0) b.textContent = 'جارٍ قراءة النص… ' + Math.round(p * 100) + '%'; };
  try {
    await loadJs(OCRJS, 'Tesseract');
    const w = await Tesseract.createWorker('ara+eng', 1, { logger: x => { if (x.status === 'recognizing text') st(x.progress); } });
    const img = await shrinkImg(file, 2200);
    const { data } = await w.recognize(img); await w.terminate();
    m.remove();
    const qs = ocrToQs(data.text || '');
    if (!qs.length) { ACTS['t-q-paste'](); const ta = document.querySelector('.qp-ta'); if (ta) ta.value = (data.text || '').trim(); return toast('لم أتعرف على أسئلة واضحة. عدّل النص هنا.'); }
    QS.ocrQ = { list: qs, total: qs.length, saved: 0 };
    await loadCurricula().catch(() => {});
    qOcrNext();
  } catch(e){ m.remove(); toast('تعذرت قراءة الصورة: ' + errMsg(e)); }
};
function qOcrNext(){
  closeModals();
  const o = QS.ocrQ; if (!o) return;
  const q = o.list.shift();
  if (!q) { const n = o.saved; QS.ocrQ = null; toast(`تمت إضافة ${n} سؤالاً من الصورة`); T.qf.status = 'approved'; renderQuestions(); return; }
  modal(qForm({ qtype: QS.lastType || 'curriculum', level: QS.lastLevel || 'medium', body: q.body, options: q.options, correct_index: -1, curriculum_id: QS.lastCu || '' }));
}
ACTS['t-q-ocr-skip'] = () => qOcrNext();
/* turn OCR text into {body, options[4]}: options marked أ) ب) ج) د) or a) b) c) d), on their own lines or inline */
function ocrToQs(text){
  const OPT = /(?:^|\s)[\(\[]?([أاإبجدabcdABCD])\s*[\)\]\-\.:ـ]\s+/g;
  const out = []; let cur = null;
  const lines = String(text).split(/\r?\n/).map(l => l.replace(/\s+/g, ' ').trim()).filter(l => l.length > 1);
  lines.forEach(l => {
    const marks = [...l.matchAll(OPT)];
    if (marks.length && marks[0].index <= 1 && cur) {
      marks.forEach((mk, i) => { const end = i + 1 < marks.length ? marks[i + 1].index : l.length; const v = l.slice(mk.index + mk[0].length, end).trim(); if (v) cur.options.push(v); });
      return;
    }
    if (marks.length >= 2 && marks[0].index > 1) { // question and options on one line
      cur = { body: l.slice(0, marks[0].index), options: [] }; out.push(cur);
      marks.forEach((mk, i) => { const end = i + 1 < marks.length ? marks[i + 1].index : l.length; const v = l.slice(mk.index + mk[0].length, end).trim(); if (v) cur.options.push(v); });
      return;
    }
    if (!cur || cur.options.length || /^[\(\[]?[\d٠-٩]+\s*[\)\]\-\.:ـ]/.test(l)) { cur = { body: l, options: [] }; out.push(cur); }
    else cur.body += ' ' + l;
  });
  return out.map(q => ({ body: q.body.replace(/^[\(\[]?[\d٠-٩]+\s*[\)\]\-\.:ـ]\s*/, '').trim().slice(0, 300), options: q.options.slice(0, 4).concat(['', '', '', '']).slice(0, 4).map(x => x.slice(0, 100)) }))
    .filter(q => q.body.length > 3 && q.options.filter(Boolean).length >= 2);
}

/* ---- add students: one button → photo / paste / file / self-join → review → which class ---- */
const AW = { rows: [], cid: null, src: '' };
const awNorm = s => String(s || '').replace(/[ً-ْـ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
function awWhere(name){ const k = awNorm(name); for (const c of CL.classes) if ((CL.students[c.id] || []).some(s => awNorm(s.name) === k)) return { c, s: CL.students[c.id].find(s => awNorm(s.name) === k) }; return null; }
function awFlag(r){
  const w = awWhere(r.name); r.where = w; r.move = false;
  r.warn = /[0-9٠-٩a-zA-Z]/.test(r.name) || r.name.split(' ').length < 2 || r.name.split(' ').length > 6;
  r.on = !w;
}
/* v591: one iOS-style action sheet for every "add" menu (title, rows, separate cancel) */
function asSheet(title, rows, cancel, note){
  const el = modal(`<div class="aw-sheet aw-as">${note ? `<div class="aw-made">${note}</div>` : ''}<div class="grp"><p>${title}</p>` + rows.map(r => `<button class="aopt" data-act="${r[0]}"${r[3] ? ` data-cid="${r[3]}"` : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${r[1]}</svg><span>${r[2]}</span></button>`).join('') + `</div><button class="cancel" data-act="close-modal">${cancel || 'إلغاء'}</button></div>`);
  el.classList.add('asx'); return el;
}
const AS_IC = { pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.4"/>', up: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>', link: '<path d="M12 16V4M7 9l5-5 5 5M5 14v6h14v-6"/>' };
ACTS['aw-start'] = t => {
  AW.cid = t && t.dataset && t.dataset.cid || null; const made = t && t.dataset && t.dataset.made;
  asSheet('كيف تضيف الطلاب؟', [['aw-paste', AS_IC.pen, 'أضيفهم بنفسي'], ['aw-photo', AS_IC.cam, 'أصوّر الكشف'], ['aw-file', AS_IC.up, 'من ملف Excel']], made ? 'لاحقاً' : 'إلغاء', made ? `✓ تم إنشاء «${esc(made)}»` : '');
};
const NWRET = { on: false };
window.addEventListener('hashchange', () => { if (location.hash.indexOf('#/t/new') !== 0) NWRET.on = false; });
ACTS['nw-addcls'] = () => { NWRET.on = true; ACTS['c-addsheet'](); };
ACTS['c-addsheet'] = () => asSheet('كيف تضيف الصفوف؟', [['t-add-class', AS_IC.pen, 'أضيف صفاً بنفسي'], ['c-photo', AS_IC.cam, 'أصوّر الكشف'], ['c-xl', AS_IC.up, 'من ملف Excel']]);
ACTS['c-photo'] = () => { AW.cid = null; AW.pick = null; AW.detect = null; closeModals(); awInput('awimg', 'image/*', 'aw-img').click(); };
/* v163: the file pickers may not be on the page (class page), so make them when needed */
function awInput(id, accept, act){ let i = document.getElementById(id); if (!i) { i = document.createElement('input'); i.type = 'file'; i.id = id; i.accept = accept; i.className = 'hide'; i.dataset.change = act; document.body.appendChild(i); } return i; }
ACTS['aw-photo'] = () => { closeModals(); awInput('awimg', 'image/*', 'aw-img').click(); };
ACTS['aw-file'] = () => { closeModals(); setTimeout(() => modal(`<div class="aw-sheet xl2"><h3>إضافة طلبة من Excel</h3>
  <div class="xl2-s"><b>1</b><span class="grow">نزّل النموذج<small>أو استخدم كشف المدرسة إذا عندك</small></span><button class="btn sm soft" data-act="t-sample-students">نزّله</button></div>
  <div class="xl2-s"><b>2</b><span class="grow">اكتب فيه أسماء الطلبة</span></div>
  <div class="xl2-s"><b>3</b><span class="grow">ارفعه هنا</span><button class="btn sm" data-act="aw-file-go">ارفع الملف</button></div></div>`), 30); };
ACTS['aw-file-go'] = () => { closeModals(); awInput('awxl', '.xlsx,.xls,.csv', 'aw-xl').click(); };
ACTS['aw-paste'] = () => { closeModals();
  modal(`<h3>كتابة أو لصق الأسماء</h3><p class="sub">اسم الطالب في كل سطر. تقدر تنسخ عمود الأسماء من Excel أو الواتساب وتلصقه هنا.</p>
    <textarea class="input paste-ta aw-ta" rows="9" dir="auto" placeholder="سارة خالد العتيبي&#10;ليان عبدالله الزامل&#10;نور محمد الحربي"></textarea><div class="paste-info"></div>
    <button class="btn" data-act="aw-paste-go">متابعة</button>`);
  setTimeout(() => { const ta = document.querySelector('.aw-ta'); if (ta) ta.focus(); }, 60);
};
ACTS['aw-paste-go'] = () => { const rows = parsePaste(document.querySelector('.aw-ta').value); if (!rows.length) return toast('اكتب الأسماء أولاً'); closeModals(); awReview(rows, 'paste'); };
ACTS['aw-xl'] = async t => { const file = t.files && t.files[0]; if (!file) return; t.value = '';
  try { const rows = parseStudents(await readRows(file)); if (!rows.length) return toast('لم أجد أسماء في الملف'); awReview(rows, 'file'); } catch(e){ toast('تعذّرت قراءة الملف'); } };
ACTS['aw-img'] = async t => {
  const file = t.files && t.files[0]; if (!file) return; t.value = '';
  const m = modal(`<div class="aw-read"><div class="aw-paper"><i style="width:70%"></i><i></i><i style="width:85%"></i><i style="width:60%"></i><i style="width:90%"></i></div>
    <div class="aw-ring" id="aw-ring" style="--p:3"><i id="aw-pct">0%</i></div><b>جارٍ قراءة الأسماء…</b><small>أول مرة تاخذ دقيقة تقريباً، والصورة ما تطلع من جوالك.</small></div>`);
  const st = p => { const r = document.getElementById('aw-ring'), x = document.getElementById('aw-pct'); if (r) r.style.setProperty('--p', Math.max(3, Math.round(p * 100))); if (x) x.textContent = Math.round(p * 100) + '%'; };
  try {
    await loadJs(OCRJS, 'Tesseract');
    /* v164: a printed table (school list) is read cell by cell from the names column, which is far more accurate */
    let text = '';
    try { text = await ocrTable(file, st); } catch(e){ text = ''; }
    if (!text) {
      const w = await Tesseract.createWorker('ara+eng', 1, { logger: x => { if (x.status === 'recognizing text') st(x.progress); } });
      const { data } = await w.recognize(await ocrPrep(file)); await w.terminate(); text = data.text || '';
    }
    m.remove();
    const data = { text };
    const { rows, cls } = namesFromOcr(text);
    if (!rows.length) { ACTS['aw-paste'](); const ta = document.querySelector('.aw-ta'); if (ta) { ta.value = (data.text || '').trim(); pasteInfo(ta); } return toast('ما قدرت أميّز الأسماء، عدّلها هنا'); }
    if (cls && !AW.cid) AW.detect = cls;
    awReview(rows, 'photo');
  } catch(e){ m.remove(); toast('تعذّرت قراءة الصورة: ' + errMsg(e)); }
};
/* table photo/scan: find ruled lines, take the widest column (names), OCR each cell as one line; '' when no table */
async function ocrTable(file, st){
  const bmp = await createImageBitmap(file), k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
  const W = Math.round(bmp.width * k), H = Math.round(bmp.height * k);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(bmp, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data, gray = new Uint8ClampedArray(W * H); let sum = 0;
  for (let i = 0; i < W * H; i++) { const y = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]; gray[i] = y; sum += y; }
  const thr = Math.min(140, sum / (W * H) * 0.6), dark = i => gray[i] < thr;
  const rowF = new Float32Array(H), colF = new Float32Array(W);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (dark(y * W + x)) { rowF[y]++; colF[x]++; }
  const grp = (f, n, lim) => { const out = []; let cur = null; for (let i = 0; i < n; i++) { if (f[i] / lim > 0.5) { if (cur && i - cur[1] <= 3) cur[1] = i; else { if (cur) out.push(Math.round((cur[0] + cur[1]) / 2)); cur = [i, i]; } } } if (cur) out.push(Math.round((cur[0] + cur[1]) / 2)); return out; };
  const ys = grp(rowF, H, W);
  if (ys.length < 4) return '';
  const tH = ys[ys.length - 1] - ys[0];
  const colIn = new Float32Array(W); for (let y = ys[0]; y < ys[ys.length - 1]; y++) for (let x = 0; x < W; x++) if (dark(y * W + x)) colIn[x]++;
  const xs = grp(colIn, W, tH);
  if (xs.length < 2) return '';
  let best = [0, 0, 0]; for (let i = 0; i < xs.length - 1; i++) if (xs[i + 1] - xs[i] > best[0]) best = [xs[i + 1] - xs[i], xs[i], xs[i + 1]];
  if (best[0] < W * 0.2) return '';
  const cell = (y0, y1, sc, bin) => { const cw = best[2] - best[1] - 8, ch = y1 - y0 - 5; const o = document.createElement('canvas'); o.width = cw * sc + 40; o.height = ch * sc + 40;
    const og = o.getContext('2d'); og.fillStyle = '#fff'; og.fillRect(0, 0, o.width, o.height); og.imageSmoothingQuality = 'high'; og.drawImage(c, best[1] + 4, y0 + 3, cw, ch, 20, 20, cw * sc, ch * sc);
    const id = og.getImageData(0, 0, o.width, o.height), p = id.data; for (let i = 0; i < p.length; i += 4) { let v = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]; if (bin) v = v < 150 ? 0 : 255; p[i] = p[i + 1] = p[i + 2] = v; } og.putImageData(id, 0, 0); return o; };
  const w = await Tesseract.createWorker('ara', 1); await w.setParameters({ tessedit_pageseg_mode: '7' });
  const out = [], n = ys.length - 1;
  try {
    for (let i = 0; i < n; i++) { st((i + 1) / n);
      const y0 = ys[i], y1 = ys[i + 1]; if (y1 - y0 < 12) continue;
      let pick = { t: '', c: -1 };
      for (const [sc, bin] of [[3, false], [2, false], [3, true]]) { const { data } = await w.recognize(cell(y0, y1, sc, bin)); const t = (data.text || '').trim(); if (t && data.confidence > pick.c) pick = { t, c: data.confidence }; if (t && data.confidence >= 80) break; }
      if (pick.t && !/^اسم|الاسم/.test(pick.t.trim())) out.push(pick.t.replace(/\s+/g, ' '));
    }
  } finally { await w.terminate(); }
  return out.length >= 3 ? out.join('\n') : '';
}
/* grayscale + stretch contrast, and flip dark screenshots to dark-on-light, so OCR reads cleaner */
async function ocrPrep(file){
  const bmp = await createImageBitmap(file); const k = Math.min(1, 2200 / Math.max(bmp.width, bmp.height)), sc = Math.max(k, Math.min(2, 1400 / Math.max(bmp.width, bmp.height)));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
  const g = c.getContext('2d'); g.drawImage(bmp, 0, 0, c.width, c.height);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data; let sum = 0;
  for (let i = 0; i < d.length; i += 4) { const y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; d[i] = y; sum += y; }
  const inv = sum / (d.length / 4) < 110;
  for (let i = 0; i < d.length; i += 4) { let y = d[i]; if (inv) y = 255 - y; y = Math.max(0, Math.min(255, (y - 128) * 1.6 + 128)); d[i] = d[i + 1] = d[i + 2] = y; }
  g.putImageData(im, 0, 0);
  return new Promise(ok => c.toBlob(ok, 'image/png'));
}
/* names list from OCR text: drop headers, numbering, and trailing ids */
const AW_HEAD = /كشف|اسماء|أسماء|الاسم|المدرسة|مدرسة|العام الدراسي|الفصل الدراسي|المعلم|الماده|المادة|التوقيع|ملاحظات|المجموع|وزارة|الإدارة|اداره|منطقة|الرقم المدني|^م\s*$/;
const AW_GR = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر', 'الحادي عشر', 'الثاني عشر'];
function namesFromOcr(text){
  const lines = String(text).split(/\r?\n/).map(l => l.replace(/[|_—–\[\]{}()«»"'*•·]/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
  let cls = null;
  for (const l of lines.slice(0, 8)) {
    const n = awNorm(l);
    const hit = CL.classes.find(c => { const k = awNorm(c.name).replace(/\s*\/\s*/g, ' '); return k.length > 2 && n.replace(/\s*[\/\-]\s*/g, ' ').includes(k); });
    if (hit) { cls = hit.id; break; }
  }
  const rows = [];
  lines.forEach(l => {
    if (AW_HEAD.test(l) || (AW_GR.some(g => l.includes(g)) && /صف|الصف|شعبة|فصل/.test(l))) return;
    let no = '';
    const tail = l.match(/[\d٠-٩]{3,}\s*$/); if (tail) { no = tail[0].trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)); l = l.slice(0, tail.index); }
    l = l.replace(/^[\d٠-٩]{1,3}\s*[\.\-\)]?\s*/, '').replace(/[\d٠-٩]+/g, ' ').replace(/[^؀-ۿa-zA-Z\s]/g, ' ').replace(/\s+/g, ' ').trim();
    let words = l.replace(/[a-zA-Z]+/g, ' ').split(' ').filter(w => w.length > 1);
    while (words.length > 2 && words[0].length <= 2 && !/^(ال|ابو|بو)$/.test(words[0])) words.shift();
    while (words.length > 2 && words[words.length - 1].length <= 2) words.pop();
    if (!words.length || (words.length === 1 && words[0].length < 3) || words.length > 6 || !/[؀-ۿ]/.test(l)) return;
    rows.push({ name: words.join(' '), student_no: no });
  });
  const seen = new Set();
  return { rows: rows.filter(r => { const k = awNorm(r.name); if (seen.has(k)) return false; seen.add(k); return true; }), cls };
}
function awReview(rows, src){
  AW.rows = rows.map(r => Object.assign({}, r)); AW.src = src; AW.codes = []; AW.savedTo = null; AW.rows.forEach(awFlag);
  awRenderReview();
}
function awRenderReview(){
  closeModals();
  const R = AW.rows, nNew = R.filter(r => r.on && !r.where).length, nOld = R.filter(r => r.where && !r.move).length, nWarn = R.filter(r => r.warn && r.on).length, nMove = R.filter(r => r.move).length;
  const tid = AW.cid || AW.pick || AW.detect || (CL.classes.length === 1 ? CL.classes[0].id : null), tc = CL.classes.find(c => c.id === tid);
  if (tc && !AW.cid) AW.pick = tc.id;
  modal(`<div class="aw-rev"><div class="aw-rh"><button class="link" data-act="close-modal">إلغاء</button><h3>راجع الأسماء</h3><span></span></div>
    <div class="aw-to">${tc ? `إلى <b>${esc(tc.name)}</b>` : '<span class="muted">لم يُحدد الصف بعد</span>'}${AW.cid ? '' : `<button class="link" data-act="aw-chg">${tc ? 'تغيير الصف' : 'اختر الصف'}</button>`}</div>
    <span class="aw-from">📋 ${AW.src === 'photo' ? 'وجدنا' : 'عندك'} ${R.length} اسماً</span>
    <div class="aw-sum"><span class="n">${nNew} جديد</span>${nOld ? `<span class="o">${nOld} مكرر (موجود مسبقاً)</span>` : ''}${nMove ? `<span class="w">${nMove} نقل</span>` : ''}${nWarn ? `<span class="w">${nWarn} يحتاج مراجعة</span>` : ''}</div>
    <div class="aw-list">${R.map((r, i) => r.where
      ? `<div class="aw-nm ${r.move ? 'move' : 'old'}"><span class="grow">${esc(r.name)}</span>${r.move ? `<em>نقل من ${esc(r.where.c.name)}</em><button class="aw-x" data-act="aw-move" data-i="${i}" aria-label="إلغاء النقل">✕</button>` : `<em>في ${esc(r.where.c.name)}</em><button class="aw-mv" data-act="aw-move" data-i="${i}">نقل؟</button>`}</div>`
      : `<div class="aw-nm${r.warn ? ' warn' : ''}${r.on ? '' : ' off'}"><input class="aw-in" data-i="${i}" value="${esc(r.name)}" aria-label="اسم الطالب">${r.warn && r.on ? '<em>تأكد من الاسم</em>' : ''}<button class="aw-x" data-act="aw-del" data-i="${i}" aria-label="${r.on ? 'حذف' : 'إرجاع'}">${r.on ? '✕' : '↺'}</button></div>`).join('')}
      <form class="aw-addline" data-form="aw-add1"><span class="pl">＋</span><input name="n" placeholder="إضافة اسم نسيته" autocomplete="off"></form></div>
    ${nNew + nMove ? '' : '<p class="sub center">لا توجد أسماء جديدة لإضافتها.</p>'}
    <button class="btn aw-go" data-act="${tc ? 'aw-save' : 'aw-next'}" ${nNew + nMove ? '' : 'disabled'}>${tc ? `أضف ${nNew + nMove} إلى ${esc(tc.name)}` : `اختر الصف (${nNew + nMove} طالباً)`}</button></div>`).classList.add('aw-full');
}
document.addEventListener('change', e => { const i = e.target.closest && e.target.closest('.aw-in'); if (!i) return; const r = AW.rows[+i.dataset.i]; r.name = i.value.replace(/\s+/g, ' ').trim(); awFlag(r); if (r.name.length < 2) r.on = false; awRenderReview(); });
ACTS['aw-del'] = t => { const r = AW.rows[+t.dataset.i]; r.on = !r.on; awRenderReview(); };
ACTS['aw-move'] = t => { const r = AW.rows[+t.dataset.i]; r.move = !r.move; awRenderReview(); };
ACTS['aw-add1'] = f => { const v = f.n.value.replace(/\s+/g, ' ').trim(); if (v.length < 2) return; const r = { name: v, student_no: '' }; awFlag(r); AW.rows.push(r); awRenderReview(); setTimeout(() => { const x = document.querySelector('.aw-addline input'); if (x) x.focus(); }, 30); };
ACTS['aw-next'] = () => { if (AW.cid) return awSave(AW.cid); awPick(); };
function awPick(self){
  closeModals();
  const pre = AW.pick || AW.detect || (CL.classes.length === 1 ? CL.classes[0].id : null); AW.pick = pre;
  const n = AW.rows.filter(r => (r.on && !r.where) || r.move).length;
  const target = CL.classes.find(c => c.id === pre);
  modal(`<div class="aw-pick"><div class="aw-rh"><button class="link" data-act="${self ? 'close-modal' : 'aw-back'}">${self ? 'إلغاء' : 'رجوع'}</button><h3>لأي صف؟</h3><span></span></div>
    ${AW.detect && !self ? `<p class="aw-hint">✓ قرأنا «${esc((CL.classes.find(c => c.id === AW.detect) || {}).name || '')}» من أعلى الكشف</p>` : ''}
    <div class="aw-grid">${CL.classes.map(c => `<button class="aw-pk${c.id === pre ? ' on' : ''}" data-act="aw-pk" data-id="${c.id}" data-self="${self ? 1 : ''}">${esc(c.name)}</button>`).join('')}<button class="aw-pk new" data-act="aw-newcls" data-self="${self ? 1 : ''}">＋ صف جديد</button></div>
    ${self ? '' : `<div class="aw-conf">${target ? `سيتم إضافة <b>${n}</b> طالباً إلى <b>${esc(target.name)}</b>` : 'اختر الصف'}</div>`}
    <button class="btn" data-act="${self ? 'aw-self-go' : 'aw-back'}" ${target ? '' : 'disabled'}>${self ? 'عرض الرابط' : 'تم'}</button></div>`).classList.add('aw-full');
}
ACTS['aw-back'] = () => awRenderReview();
ACTS['aw-pk'] = t => { AW.pick = t.dataset.id; awPick(!!t.dataset.self); };
ACTS['aw-newcls'] = async t => {
  const v = await ask('اكتب اسم الصف', { title: 'صف جديد', input: '', placeholder: 'مثال: السادس / أ', ok: 'إنشاء' });
  const name = (v || '').trim(); if (name.length < 2) return;
  if (CL.classes.some(c => c.name.trim() === name)) return toast('يوجد صف بنفس الاسم');
  const { data, error } = await sb.from('classes').insert({ teacher_id: T.user.id, name, stage: defStage(name), style: 'mid', gender: schG() }).select().single();
  if (error) return toast(errMsg(error));
  CL.classes.push(data); CL.byId[data.id] = data; CL.students[data.id] = []; AW.pick = data.id; awPick(!!t.dataset.self);
};
ACTS['aw-save'] = t => awSave(AW.cid || AW.pick, t);
ACTS['aw-chg'] = () => awPick();
async function awSave(cid, btn){
  const c = CL.classes.find(x => x.id === cid); if (!c) return;
  const g = c.gender === 'm' || c.gender === 'f' ? c.gender : '';
  if (AW.savedTo && AW.savedTo !== cid) { AW.rows.forEach(r => { r.saved = false; }); AW.codes = []; }
  const src = AW.rows.filter(r => r.on && !r.where && !r.saved && r.name.length > 1);
  const rows = src.map(r => ({ name: r.name, student_no: r.student_no || '', gender: r.gender || g }));
  const mv = AW.rows.filter(r => r.move && r.where && r.where.c.id !== cid).map(r => r.where.s.id);
  if (btn) { btn.disabled = true; btn.textContent = 'جارٍ الإضافة…'; }
  AW.savedTo = cid; AW.codes = AW.codes || [];
  const total = rows.length + AW.codes.length;
  try {
    let codes = AW.codes;
    /* each successful batch is marked saved, so a retry after a network error only sends what is left */
    for (let i = 0; i < rows.length; i += 150) { const r = await rpc('add_students', { p_class: cid, p_rows: rows.slice(i, i + 150) }); codes = AW.codes = codes.concat(r.added.map(x => x.code)); src.slice(i, i + 150).forEach(x => { x.saved = true; }); }
    if (mv.length) { const { error } = await sb.from('students').update({ class_id: cid }).in('id', mv); if (error) throw error; }
    AW.codes = []; AW.savedTo = null;
    closeModals(); AW.pick = null; AW.detect = null; AW.cid = null;
    CL.open.add(cid); CL.flash = { cid, n: codes.length + mv.length, added: true }; CL.tab = 'classes';
    if (NWRET.on) { NWRET.on = false; if (location.hash === '#/t/new') tNew(); else location.hash = '#/t/new'; } else if (location.hash !== '#/t/classes') location.hash = '#/t/classes'; else await tClasses();
    if (codes.length) snack(`تمت إضافة ${codes.length} طالباً`, async () => {
      const { error } = await sb.from('students').delete().eq('class_id', cid).in('code', codes);
      if (error) toast(errMsg(error)); CL.flash = null; await tClasses(); toast('تم التراجع');
    }, () => {});
  } catch(e){
    const n = (AW.codes || []).length;
    if (btn) { btn.disabled = false; btn.textContent = n ? 'إكمال الإضافة' : 'إعادة المحاولة'; }
    toast(n ? `أُضيف ${n} من ${total} طالباً. اضغط «إكمال الإضافة» لإضافة الباقي دون تكرار` : 'تعذّرت الإضافة: ' + errMsg(e));
  }
}
ACTS['aw-self'] = () => { AW.pick = AW.cid || (CL.classes.length === 1 ? CL.classes[0].id : null); AW.detect = null; awPick(true); };
ACTS['aw-self-go'] = async () => {
  const c = CL.classes.find(x => x.id === AW.pick); if (!c) return;
  try { if (!c.self_join) { const code = await rpc('set_self_join', { p_class: c.id, p_on: true }); c.self_join = true; if (typeof code === 'string') c.join_code = code; await tClasses(); }
    const cc = CL.classes.find(x => x.id === c.id) || c; CK.cls = cc; ACTS['c-joinshow']({ closest: () => null, dataset: {}, _c: cc });
  } catch(e){ toast(errMsg(e)); }
};
/* one quick name inside a class */
ACTS['c-add1'] = async f => {
  const c = ctx(f), v = f.n.value.replace(/\s+/g, ' ').trim(); if (v.length < 2) return toast('اكتب اسم الطالب');
  if ((CL.students[c.id] || []).some(s => awNorm(s.name) === awNorm(v))) return toast('هذا الاسم موجود في الصف');
  const g = c.gender === 'm' || c.gender === 'f' ? c.gender : '';
  try { await rpc('add_students', { p_class: c.id, p_rows: [{ name: v, student_no: '', gender: g }] }); CL.addFocus = c.id; await tClasses(); toast(`تمت إضافة ${v}`); }
  catch(e){ toast(errMsg(e)); }
};
document.addEventListener('paste', e => {
  const i = e.target.closest && e.target.closest('.cl-add1 input'); if (!i) return;
  const txt = (e.clipboardData || window.clipboardData).getData('text'); const rows = parsePaste(txt);
  if (rows.length < 2) return;
  e.preventDefault(); AW.cid = i.closest('[data-cid]').dataset.cid; awReview(rows, 'paste');
});

/* ---- results ---- */
const RS = { sort: 'pts', q: '', rows: [], name: '' };
async function tResults(classId, compId){
  if (!classId) return location.replace('#/t/comps');
  RS.comp = compId || null;
  const [cq, kq] = await Promise.all([sb.from('classes').select('id,name,gender').order('created_at'), compId
    ? sb.from('competitions').select('id,group_id,class_id,title').eq('group_id', (await sb.from('competitions').select('group_id').eq('id', compId).maybeSingle()).data?.group_id || compId)
    : sb.from('competitions').select('id,group_id,class_id,title').eq('status', 'active')]);
  if (cq.error) throw cq.error;
  const comp = (kq.data || []).find(k => k.class_id === classId);
  if (compId && comp) RS.comp = comp.id;
  const inGroup = comp ? new Set(kq.data.filter(k => k.group_id === comp.group_id).map(k => k.class_id)) : new Set([classId]);
  const classes = cq.data.filter(c => inGroup.has(c.id));
  if (!classes.length) return location.replace('#/t/comps');
  const id = classId, pick = classes.filter(c => c.id === id);
  RS.title = comp ? comp.title : 'النتائج';
  RS.err = false; RS.args = [classId, compId];
  const res = await Promise.all(pick.map(c => (RS.comp ? rpc('teacher_comp_results', { p_class: c.id, p_comp: RS.comp }) : rpc('teacher_class_results', { p_class: c.id })).then(r => r.map(x => Object.assign({ cls: c.name }, x))).catch(() => { RS.err = true; return []; })));
  RS.rows = res.flat(); RS.all = false; RS.id = id; RS.classes = classes;
  RS.name = (classes.find(c => c.id === id) || {}).name || '';
  RS.ko = null; RS.k = null;
  if (comp) { const { data: kk } = await sb.from('competitions').select('*').eq('id', RS.comp || comp.id).maybeSingle(); RS.k = kk || null; }
  if (comp && !RS.comp) { const { data: kc } = await sb.from('competitions').select('id,start_date,points_end_date,end_date,status').eq('id', comp.id).maybeSingle(); if (kc && phaseOf(kc) === 'finished') autoPraise(id, kc.id, RS.rows); }
  { try { const b = await (RS.comp ? rpc('teacher_comp_bracket', { p_class: id, p_comp: RS.comp }) : rpc('teacher_bracket', { p_class: id })); if (b && b.size && b.rounds.length && b.today >= b.rounds[0].day) RS.ko = b; } catch(e){} }
  renderResults();
}
function renderResults(){
  const rows = RS.rows, n = rows.length;
  const acc = r => r.rounds ? Math.round(r.correct * 100 / (r.rounds * qPer(r.cls))) : -1;
  const byPts = rows.slice().sort((x, y) => y.pts - x.pts);
  const rank = new Map(); let rk = 0, prev = null;
  byPts.forEach((r, i) => { if (r.pts !== prev) { rk = i + 1; prev = r.pts; } rank.set(r, rk); });
  if (!RS.all) { rows.forEach(r => { if (r.r) rank.set(r, r.r); }); byPts.sort((x, y) => (x.r || 0) - (y.r || 0)); }
  const sorters = { pts: (x, y) => y.pts - x.pts, acc: (x, y) => acc(y) - acc(x), rounds: (x, y) => y.rounds - x.rounds, idle: (x, y) => (x.played_today - y.played_today) || (x.rounds - y.rounds) };
  let list = rows.slice().sort(sorters.pts);
  const played = rows.filter(r => r.played_today).length;
  const tr = rows.reduce((a, r) => a + r.rounds, 0), tc = rows.reduce((a, r) => a + r.correct, 0);
  const avg = n ? Math.round(rows.reduce((a, r) => a + r.pts, 0) / n) : 0;
  const top3 = byPts.filter(r => r.pts > 0).slice(0, 3);
  const pod = top3.length >= 2 ? `<div class="podium">${[1, 0, 2].map(i => top3[i] ? `<div class="pd pd${i + 1}"><div class="pd-medal">${i + 1}</div><b>${esc(top3[i].name.split(' ')[0])}</b><span>${top3[i].pts}</span><div class="pd-step"></div></div>` : '<div class="pd"></div>').join('')}</div>` : '';
  const chips = RS.classes.length > 1 ? `<div class="lv-chips">${RS.classes.map(c => `<button class="${RS.id === c.id ? 'on' : ''}" data-act="r-cls" data-id="${c.id}">${esc(c.name)}</button>`).join('')}</div>` : `<div class="rs-cls">${esc(RS.name)}</div>`;
  const sorts = [['pts', 'النقاط'], ['acc', 'نسبة الصحيح'], ['rounds', 'الجولات'], ['idle', 'لم يلعبوا اليوم']];
  const max = Math.max(1, ...rows.map(r => r.pts));
  const any = rows.some(r => r.rounds > 0);
  if (!any && RS.sort === 'pts') list.sort((x, y) => x.name.localeCompare(y.name, 'ar'));
  const items = list.map(r => { const a2 = acc(r), rr = rank.get(r), md = r.pts && rr <= 3 ? ['🥇', '🥈', '🥉'][rr - 1] : '';
    return `<button class="rs2-row ${r.pts ? '' : 'z'}" data-act="r-open" data-k="${esc(r.cls + '|' + r.name + '|' + r.student_no)}">
      <span class="rs2-rk">${md || (r.pts ? rr : '–')}</span>
      <span class="grow"><b>${esc(r.name)}</b><small>${r.rounds ? r.rounds + ' جولة · ' + a2 + '% صح' : 'ما لعب'}</small></span>
      <span class="rs2-pts">${r.pts}</span></button>`; }).join('');
  if (RS.err) return view('النتائج', chips + `<div class="rs-empty rs-fail" role="alert">${ic('clock')}<div><b>تعذّر تحميل النتائج</b></div></div><button class="btn" data-act="r-retry">إعادة المحاولة</button>`, 'home', '', '#/t/home');
  /* v120: hero card (name, class, dates, champion), 3 numbers, medal list; ⋯ = again / Excel / message */
  const ko = RS.ko ? `<div class="card col ko-card"><b>${ic('trophy')} التصفيات</b>${bracketHtml(RS.ko)}${honorHtml(RS.ko)}</div>` : '';
  const k = RS.k || {}, past = k.status === 'finished', top = top3[0];
  const hero = `<div class="rs2-hero"><div class="rs2-t">${esc(String(RS.title || '').split('·').pop().trim())}</div>
    <div class="rs2-s">${esc(RS.name)}${k.start_date ? ' · ' + esc(fmtDate(k.start_date)) + ' ← ' + esc(fmtDate(k.end_date)) : ''}${past ? ' · انتهى' : ''}</div>
    ${top ? `<div class="rs2-win">🏆 <b>${esc(top.name)}</b><span>${top.pts} نقطة</span></div>` : ''}${pzLine(k.prizes, 'rs2-pz')}</div>`;
  const cert = past && top ? '<button class="btn rs2-cert" data-act="r-cert">🏅 شهادات المراكز الأولى</button>' : '';
  const nums = any ? `<div class="rs2-nums"><div><b>${n}</b><span>طالب</span></div><div><b>${past ? rows.filter(r => r.rounds).length : played}</b><span>${past ? 'شاركوا' : 'لعبوا اليوم'}</span></div><div><b>${tr ? Math.round(tc * 100 / (tr * 4)) + '%' : '—'}</b><span>إجابات صح</span></div></div>` : '';
  const body = chips + hero + cert + nums + ko +
    (!n ? `<div class="rs-empty">${ic('users')}<div><b>لا يوجد طلبة في هذا الصف</b></div></div>` :
     !any ? `<div class="rs-empty">${ic('clock')}<div><b>ما لعب أحد للحين</b></div></div>` : '') +
    (n ? `<div class="rs2-list" id="r-list">${items}</div>` : '');
  view('النتائج', body, 'home', `<button class="icon-btn" data-act="r-more" aria-label="المزيد">${ic('more')}</button>`, CL.chg && !past ? '#/t/ch/' + CL.chg : past ? '#/t/comps' : '#/t/home');
}
ACTS['r-more'] = () => modal(`<div class="aw-sheet"><h3>المزيد</h3><div class="st1-opts">
  ${RS.k ? '<button class="st1-o rs2-again" data-act="r-run" data-a="r-again"><span>🔁</span>تحدي جديد بنفس الإعدادات</button>' : ''}
  <button class="st1-o" data-act="r-run" data-a="t-res-export"><span>📥</span>تنزيل Excel</button>
  <button class="st1-o" data-act="r-run" data-a="r-msg-all"><span>✉️</span>رسالة للصف</button></div></div>`);
ACTS['r-run'] = t => { const a = t.dataset.a; closeModals(); ACTS[a](t); };
/* same challenge again: open «تحدي جديد» at the last step with classes, subject, lessons and duration filled in */
ACTS['r-again'] = async () => {
  const k = RS.k; if (!k) return;
  const { data } = await sb.from('competitions').select('class_id').eq('group_id', k.group_id);
  const days = cfDays(k.start_date, k.end_date) + 1;
  Object.assign(NW, { keep: true, step: 3, multi: false, cls: [...new Set((data || []).map(x => x.class_id))], cu: k.curriculum_id || null, cus: k.curricula && k.curricula.length ? k.curricula.slice() : k.curriculum_id ? [k.curriculum_id] : [], gtypes: (k.qtypes || ['general', 'quick']).filter(x => x !== 'curriculum'),
    subj: String(k.title || '').split('·').pop().trim() || 'منوعة', days: days > 21 ? 30 : days > 10 ? 14 : 7, made: null, prizes: k.prizes && k.prizes.length ? k.prizes.slice() : null, lessons: k.lessons && k.lessons.length ? k.lessons : null, les: {}, diff: k.difficulty || null });
  go('#/t/new');
};
ACTS['r-retry'] = t => { t.setAttribute('aria-busy', 'true'); t.textContent = 'جارٍ التحميل…'; tResults.apply(null, RS.args || [RS.id, RS.comp]).catch(() => renderResults()); };
ACTS['r-cls'] = t => go('#/t/results/' + t.dataset.id + (RS.comp ? '/' + RS.comp : ''));
const rsRank = r => { const l = RS.rows.filter(x => x.cls === r.cls); return r.r || (l.slice().sort((x, y) => y.pts - x.pts).indexOf(r) + 1); };
const rsStu = r => ({ id: r.id, name: r.name, pts: r.pts, rank: r.pts ? rsRank(r) : '—', cls: r.cls });
ACTS['r-msg'] = t => { const r = RS.rows.find(x => x.id === t.dataset.id); if (r) msgSend([rsStu(r)]); };
ACTS['r-msg-all'] = () => msgSend(RS.rows.filter(r => r.id).map(rsStu));
ACTS['r-sort'] = t => { RS.sort = t.dataset.v; renderResults(); };
document.addEventListener('input', e => {
  if (e.target.id !== 'r-q') return;
  RS.q = e.target.value.trim(); const pos = e.target.selectionStart;
  renderResults(); const i = document.getElementById('r-q'); if (i) { i.focus(); i.setSelectionRange(pos, pos); }
});
ACTS['r-open'] = t => {
  const r = RS.rows.find(x => (x.cls + '|' + x.name + '|' + x.student_no) === t.dataset.k); if (!r) return;
  const sorted = RS.rows.filter(x => x.cls === r.cls).sort((x, y) => y.pts - x.pts);
  const acc = r.rounds ? Math.round(r.correct * 100 / (r.rounds * qPer(r.cls))) + '%' : '—';
  const ini = r.name.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join(' ');
  modal(`<div class="st-card"><div class="st-top"><div class="avatar big-av">${esc(ini)}</div><div><b>${esc(r.name)}</b><div class="sub">${esc(r.cls)} · رقم ${esc(r.student_no) || '—'}</div></div></div>
    <div class="stats"><div class="stat"><b>${r.pts}</b><span>النقاط</span></div><div class="stat"><b>${r.pts ? sorted.indexOf(r) + 1 : '—'}</b><span>في صفه من ${sorted.length}</span></div><div class="stat"><b>${r.rounds}</b><span>الجولات</span></div><div class="stat"><b>${acc}</b><span>نسبة الصحيح</span></div></div>
    <div class="sub center">${r.correct} إجابة صحيحة من ${r.rounds * qPer(r.cls)} · ${r.played_today ? '<b style="color:#168A5B">لعب اليوم ✓</b>' : '<b style="color:#8a5a00">لم يلعب اليوم</b>'}</div>
    <button class="btn" style="margin-top:14px" data-act="s-rep" data-id="${r.id}">📊 تقرير الطالب</button>
    <button class="btn soft" style="margin-top:8px" data-act="r-msg" data-id="${r.id}">${ic('mail')} إرسال رسالة</button></div>`);
};
const LV_AR = { easy: 'السهلة', medium: 'المتوسطة', hard: 'الصعبة' };
/* pick the gendered form: 'راجعي/راجع' (f/m), 'الطالب/ـة', 'له/ا' */
function gx(t, g){
  if (g !== 'm' && g !== 'f') return t;
  return t.replace(/([\u0600-\u06FF]+)\/(ـ?[\u0600-\u06FF]+)/g, (m, a, b) => {
    if (b[0] === 'ـ') return g === 'm' ? a : a + b.slice(1);
    if (b === 'ا') return g === 'm' ? a : a.replace(/ه$/, '') + 'ها';
    return g === 'f' ? a : b;
  });
}
function buildReport(name, d, g){
  const pc = (c, t) => t ? Math.round(c * 100 / t) : 0;
  const acc = pc(d.correct, d.total);
  const grade = acc >= 85 ? ['متفوّق', '#168A5B'] : acc >= 70 ? ['جيد جداً', '#2F80ED'] : acc >= 55 ? ['جيد', '#8a5a00'] : ['يحتاج دعماً', '#C22E33'];
  const lv = d.by_level.map(x => ({ n: LV_AR[x.k] || x.k, k: x.k, t: x.t, c: x.c, p: pc(x.c, x.t) }));
  const sb = d.by_subject.map(x => ({ n: x.k, t: x.t, c: x.c, p: pc(x.c, x.t) }));
  const ok = a => a.filter(x => x.t >= 3).sort((x, y) => y.p - x.p);
  const strong = [], weak = [], tips = [];
  const so = ok(sb), lo = ok(lv);
  so.filter(x => x.p >= 70).slice(0, 2).forEach(x => strong.push('مادة ' + x.n + ' (' + x.p + '%)'));
  lo.filter(x => x.p >= 75).slice(0, 2).forEach(x => strong.push('الأسئلة ' + x.n + ' (' + x.p + '%)'));
  so.slice().reverse().filter(x => x.p < 60).slice(0, 2).forEach(x => { weak.push('مادة ' + x.n + ' (' + x.p + '%)'); tips.push('راجعي/راجع دروس ' + x.n + ' ثم أعيدي/أعد الحل في التدريب المفتوح.'); });
  lo.slice().reverse().filter(x => x.p < 50).slice(0, 2).forEach(x => { weak.push('الأسئلة ' + x.n + ' (' + x.p + '%)'); tips.push(x.k === 'hard' ? 'ركّزي/ركّز على فهم الأفكار الأعمق قبل السرعة، وجرّبي/جرّب الأسئلة الصعبة تدريباً.' : 'أخطاء في الأسئلة ' + x.n + ' تعني ثغرة في الأساسيات؛ يلزم مراجعة المفاهيم الأولية.'); });
  const sp = d.avg_secs;
  let speed = '—';
  if (sp != null) { speed = sp < 6 ? 'سريع' : sp <= 11 ? 'متوازن' : 'بطيء';
    if (sp < 6 && acc < 60) { weak.push('التسرّع: إجابات سريعة (' + sp + ' ث) بدقة منخفضة'); tips.push('خذي/خذ ثانية إضافية لقراءة الخيارات كلها قبل الاختيار.'); }
    else if (sp < 6) strong.push('سرعة عالية (' + sp + ' ث للسؤال)');
    if (sp > 11) { weak.push('بطء في الإجابة (' + sp + ' ث)'); tips.push('زيادة التدريب المفتوح لرفع سرعة الاسترجاع.'); } }
  if (d.timeouts && pc(d.timeouts, d.total) >= 10) { weak.push('انتهى الوقت دون إجابة ' + d.timeouts + ' مرة'); tips.push('إذا لم تعرفي/تعرف الإجابة فاختاري/اختر الأقرب بدل ترك الوقت ينتهي.'); }
  const days = d.by_day; let trend = '';
  if (days.length >= 4) { const h = Math.floor(days.length / 2), a = days.slice(0, h), b = days.slice(h), f = z => pc(z.reduce((m, x) => m + x.c, 0), z.reduce((m, x) => m + x.t, 0)), da = f(b) - f(a);
    trend = da >= 8 ? 'في تحسّن ملحوظ (+' + da + '%)' : da <= -8 ? 'تراجع في الفترة الأخيرة (' + da + '%)' : 'مستوى مستقر';
    if (da >= 8) strong.push('تطوّر مستمر في المستوى'); if (da <= -8) { weak.push('تراجع في الأداء مؤخراً'); tips.push('يُنصح بالتواصل مع الطالب/ـة لمعرفة سبب التراجع وتشجيعه/ا.'); } }
  if (days.length && days.length < 3) tips.push('المشاركة اليومية المنتظمة تعطي صورة أدق عن المستوى.');
  if (!tips.length) tips.push(acc >= 85 ? 'مستوى ممتاز: يُقترح إتاحة أسئلة أصعب له/ا أو دور قيادي في الفريق.' : 'استمرّي/استمر على التدريب اليومي للحفاظ على المستوى.');
  tips.forEach((x, i) => { tips[i] = gx(x, g); });
  const bar = (n, p, t) => '<div class="rp-bar"><span>' + esc(n) + '</span><i><b style="width:' + p + '%"></b></i><em>' + p + '% · ' + t + '</em></div>';
  const list = (arr, empty) => arr.length ? '<ul class="rp-ul">' + arr.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '<div class="sub">' + empty + '</div>';
  const text = 'تقرير المستوى: ' + name + '\nالتقدير: ' + grade[0] + ' · الدقة ' + acc + '%\nنقاط القوة: ' + (strong.join('، ') || '—') + '\nنقاط الضعف: ' + (weak.join('، ') || '—') + '\nالتوصيات: ' + tips.join(' | ');
  return { text, html: `<div class="rp"><div class="rp-head"><b>${esc(name)}</b><span style="background:${grade[1]}">${grade[0]}</span></div>
    <div class="stats"><div class="stat"><b>${acc}%</b><span>نسبة الإجابات الصحيحة</span></div><div class="stat"><b>${d.total}</b><span>أسئلة</span></div><div class="stat"><b>${sp != null ? sp + ' ث' : '—'}</b><span>${speed}</span></div></div>
    ${trend ? '<div class="sub center">' + trend + '</div>' : ''}
    <h4>حسب الصعوبة</h4>${lv.map(x => bar(x.n, x.p, x.c + '/' + x.t)).join('')}
    ${sb.length > 1 || (sb[0] && sb[0].n !== 'عام') ? '<h4>حسب المادة</h4>' + sb.map(x => bar(x.n, x.p, x.c + '/' + x.t)).join('') : ''}
    <h4>نقاط القوة</h4>${list(strong, 'لم تتضح بعد (تحتاج 3 أسئلة على الأقل في كل محور).')}
    <h4>نقاط الضعف</h4>${list(weak, 'لا توجد نقاط ضعف واضحة.')}
    <h4>توصيات</h4>${list(tips, '')}
    ${d.wrong.length ? '<h4>آخر الأسئلة الخاطئة</h4>' + d.wrong.map(w => '<div class="rp-w"><b>' + esc(w.q) + '</b><div>✅ ' + esc(w.right) + '</div><div>❌ ' + (w.chosen ? esc(w.chosen) : 'لم يجب') + '</div></div>').join('') : ''}
    <div class="row rp-acts"><button class="btn" data-act="r-report-pdf">${ic('download')} تنزيل PDF</button><button class="btn soft" data-act="r-report-copy">نسخ الملخص</button></div></div>` };
}
ACTS['r-report'] = async t => {
  const { id, name } = t.dataset; toast('جاري إعداد التقرير…');
  try {
    const [d, gq] = await Promise.all([rpc('teacher_student_report', { p_student: id }), sb.from('students').select('gender,classes(gender)').eq('id', id).maybeSingle()]);
    if (!d || !d.total) { toast('لا توجد جولات رسمية منتهية لهذا الطالب بعد'); return; }
    const gd = gq.data || {}, r = buildReport(name, d, gd.gender || (gd.classes && gd.classes.gender)); RS.lastText = r.text; RS.lastName = name; RS.lastCls = t.dataset.cls || ''; closeModals(); modal(r.html);
  } catch (e) { toast('تعذّر تحميل التقرير'); }
};
/* student report → PDF (rendered by the browser so Arabic shapes correctly) */
const H2P = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
function loadScript(src){ return new Promise((ok, no) => { if (window.html2pdf) return ok(); const sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); }); }
/* canvas draws RTL runs badly: give each word / punctuation mark its own box (mirrored brackets) */
function rpSplitWords(root){
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [];
  while (w.nextNode()) if (/\S/.test(w.currentNode.nodeValue) && !(w.currentNode.parentNode.closest && w.currentNode.parentNode.closest('svg'))) nodes.push(w.currentNode);
  nodes.forEach(n => { const f = document.createDocumentFragment();
    n.nodeValue.split(/(\s+|[.:،,؛()%·\/؟?!\-])/).forEach(p => { if (!p) return; if (/^\s+$/.test(p)) f.appendChild(document.createTextNode(p)); else { const s = document.createElement('x-w'); s.textContent = /^[()]+$/.test(p) ? p.replace(/[()]/g, c => c === '(' ? ')' : '(') : p; f.appendChild(s); } });
    n.parentNode.replaceChild(f, n); });
}
ACTS['r-report-pdf'] = async t => {
  const src = t.closest('.rp'); if (!src) return;
  t.disabled = true; const lbl = t.innerHTML; t.textContent = 'جاري التجهيز…';
  const wrap = document.createElement('div'); wrap.className = 'rp-pdf-host';
  const page = document.createElement('div'); page.className = 'rp-pdf'; page.dir = 'rtl';
  const body = src.cloneNode(true); body.querySelectorAll('.rp-acts,button').forEach(b => b.remove());
  page.innerHTML = `<div class="rp-pdf-top"><img src="icon-192.png?i=11" alt=""><div><b>تحدي الستين</b><span>تقرير أداء الطالب</span></div><div class="rp-pdf-meta">${RS.lastCls ? esc(RS.lastCls) + '<br>' : ''}${esc(RS.name || '')}<br>${new Date().toLocaleDateString('ar-KW-u-nu-latn', { year: 'numeric', month: 'long', day: 'numeric' })}</div></div>`;
  page.appendChild(body);
  page.insertAdjacentHTML('beforeend', `<div class="rp-pdf-foot">المعلم/ـة: ${esc(T.name || '')} · أُعدّ هذا التقرير آلياً من نتائج الجولات الرسمية</div>`);
  wrap.appendChild(page); document.body.appendChild(wrap); rpSplitWords(page);
  const file = 'تقرير-' + String(RS.lastName || 'طالب').replace(/[\\/:*?"<>|]/g, '-') + '.pdf';
  try {
    await loadScript(H2P);
    await html2pdf().set({ margin: [8, 8, 10, 8], filename: file, image: { type: 'jpeg', quality: 0.95 }, html2canvas: { scale: 2, scrollX: 0, scrollY: 0, useCORS: true, backgroundColor: '#ffffff' }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }, pagebreak: { mode: ['css', 'avoid-all'] } }).from(page).save();
    toast('تم تنزيل التقرير');
  } catch (e) {
    const pa = document.getElementById('print-area'); pa.innerHTML = ''; pa.appendChild(page.cloneNode(true)); window.print();
  } finally { wrap.remove(); t.disabled = false; t.innerHTML = lbl; }
};
ACTS['r-report-copy'] = () => { navigator.clipboard && navigator.clipboard.writeText(RS.lastText || ''); toast('تم النسخ'); };
ACTS['t-res-export'] = async () => { await XL();
  const rows = [['الصف', 'الاسم', 'رقم الطالب', 'النقاط', 'الجولات', 'الإجابات الصحيحة', 'نسبة الإجابات الصحيحة %', 'لعب اليوم']].concat(RS.rows.slice().sort((x, y) => y.pts - x.pts).map(r => [r.cls, r.name, r.student_no, r.pts, r.rounds, r.correct, r.rounds ? Math.round(r.correct * 100 / (r.rounds * qPer(r.cls))) : '', r.played_today ? 'نعم' : 'لا']));
  const ws = XLSX.utils.aoa_to_sheet(rows), wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'النتائج'); XLSX.writeFile(wb, 'نتائج-' + RS.name.replace(/[\\/:*?"<>|]/g, '-') + '.xlsx');
};

/* ===== settings v2: Apple-style rows, switches, number wheel, choice pages ===== */
const SDEF = { scoring: 'speed', pts_auto: true, pts_e: 15, pts_m: 30, pts_h: 45, speed_pct: 50, pen_pct: 25, lb: 'all', lb_n: 10, lb_pts: true, lb_me: true, names: 'full',
  q_src: 'all', norep: false, shuffle: false, show_ans: 'each', difficulty: 'normal', sec_style: 'letters', sec_n: 5, cname: 'slash', def_stage: '', def_gender: '',
  stu_name: 'tri_fam', stu_sort: 'no', remember: true, rename: false, prof_title: '', school: '', prof_subject: '', prof_stage: '', district: '', msg_auto: false };
const SG = k => { const v = (T.settings || {})[k]; return v === undefined || v === null ? SDEF[k] : v; };
const SET_EMO_TXT = { trophy: '🏆', users: '👥', moon: '🌙', sun: '☀️', gear: '⚙️', lock: '🛡️', help: '❓', chart: '📊', mail: '✉️', archive: '🗄️', download: '📥', upload: '📤', star: '⭐', send: '💬', info: 'ℹ️', refresh: '🔄', eye: '👁️', bell: '🔔', user: '👤', clock: '⏰', print: '🖨️', trash: '🗑️', edit: '✏️', image: '🖼️', camera: '📷', share: '🔗', sound: '🔊', mute: '🔇', layers: '📚', home: '🏠', month: '📅', play: '<i class="si s70"></i>', back: '<i class="si s31"></i>', plus: '➕', check: '✅', flag: '🚩', search: '🔍', logout: '🚪', x: '✖️', circle: '⭕', checkc: '✅', print2: '🖨️' };
const SET_EMO = { trophy: '<i class="si s29"></i>', users: '<i class="si s24"></i>', moon: '<i class="si s52"></i>', sun: '☀️', gear: '<i class="si s28"></i>', lock: '<i class="si s33"></i>', help: '<i class="si s27"></i>', chart: '<i class="si s47"></i>', mail: '<i class="si s42"></i>', archive: '<i class="si s54"></i>', download: '<i class="si s55"></i>', upload: '<i class="si s46"></i>', star: '<i class="si s40"></i>', send: '<i class="si s57"></i>', info: '<i class="si s53"></i>', refresh: '🔄', eye: '👁️', bell: '<i class="si s36"></i>', user: '<i class="si s31"></i>', clock: '<i class="si s25"></i>', print: '🖨️', trash: '<i class="si s45"></i>', edit: '<i class="si s44"></i>', image: '🖼️', camera: '<i class="si s43"></i>', share: '<i class="si s46"></i>', sound: '🔊', mute: '🔇', layers: '<i class="si s24"></i>', home: '<i class="si s26"></i>', month: '📅', play: '▶️', plus: '➕', check: '<i class="si s41"></i>', flag: '<i class="si s50"></i>', search: '🔍', logout: '<i class="si s56"></i>', x: '✖️', circle: '⭕', checkc: '✅', print2: '🖨️' };
const setIc = k => ICON[k] ? `<span class="set-ic ln" aria-hidden="true">${ic(k)}</span>` : SET_EMO[k] ? `<span class="set-ic emo" aria-hidden="true">${SET_EMO[k]}</span>` : `<span class="set-ic" style="background:#8E8E93">${ic(k)}</span>`;
const sRow = o => `<button class="set-row${o.dim ? ' dim' : ''}${o.cls ? ' ' + o.cls : ''}" data-act="${o.act}" ${o.attrs || ''}>${o.icon ? setIc(o.icon) : ''}<span class="grow${o.sub ? ' rl-txt' : ''}">${o.sub ? `<b>${o.label}</b><small>${o.sub}</small>` : o.label}</span>${o.val != null && o.val !== '' ? `<span class="set-val">${o.val}</span>` : ''}${o.noChev ? '' : `<span class="set-chev">${ic('back')}</span>`}</button>`;
const swRow = o => { const on = o.on != null ? o.on : !!SG(o.k); return `<button class="set-row" data-act="${o.act || 'sw-tog'}" data-k="${o.k}" ${o.re ? 'data-re="1"' : ''} ${o.attrs || ''} role="switch" aria-checked="${on}">${o.icon ? setIc(o.icon) : ''}<span class="grow${o.sub ? ' rl-txt' : ''}">${o.sub ? `<b>${o.label}</b><small>${o.sub}</small>` : o.label}</span><span class="ios-sw${on ? ' on' : ''}"><i></i></span></button>`; };
const sGrp = (title, rows, foot) => `${title ? `<div class="set-h">${title}</div>` : ''}<div class="set-grp">${rows.filter(Boolean).join('')}</div>${foot ? `<div class="set-f">${foot}</div>` : ''}`;
function rerender(){ NS.keepY = scrollY; teacherRoute(); }
function haptic(){ try { if (LS.get('mc_vib') === '1' && navigator.vibrate) navigator.vibrate(6); } catch(e){} }
ACTS['sw-tog'] = async t => {
  const k = t.dataset.k, on = !t.querySelector('.ios-sw').classList.contains('on');
  t.querySelector('.ios-sw').classList.toggle('on', on); t.setAttribute('aria-checked', on); haptic();
  await saveSettings({ [k]: on });
  if (t.dataset.re) rerender();
};
/* number wheel */
function pickNum(o){
  return new Promise(res => {
    const vals = []; for (let v = o.min; v <= o.max + 1e-9; v += o.step) vals.push(Math.round(v * 100) / 100);
    const fmt = o.fmt || (v => String(v));
    let idx = Math.max(0, vals.indexOf(o.value)); if (vals.indexOf(o.value) < 0) idx = vals.reduce((b, v, i) => Math.abs(v - o.value) < Math.abs(vals[b] - o.value) ? i : b, 0);
    const m = modal(`<div class="np"><div class="np-top"><button type="button" class="link" data-np="0">إلغاء</button><b>${esc(o.title)}</b><button type="button" class="link np-ok" data-np="1">تم</button></div>
      <div class="np-wheel"><div class="np-band"></div><div class="np-list">${vals.map((v, i) => `<div class="np-i${i === idx ? ' on' : ''}">${esc(fmt(v))}</div>`).join('')}</div></div>${o.hint ? `<div class="set-f center">${esc(o.hint)}</div>` : ''}</div>`);
    m.classList.add('np-back');
    const list = m.querySelector('.np-list'), H = 44, items = [...list.children];
    requestAnimationFrame(() => { list.scrollTop = idx * H; });
    let raf = 0;
    list.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const i = Math.max(0, Math.min(vals.length - 1, Math.round(list.scrollTop / H))); if (i !== idx) { items[idx].classList.remove('on'); items[i].classList.add('on'); idx = i; haptic(); } }); }, { passive: true });
    items.forEach((el, i) => el.addEventListener('click', () => list.scrollTo({ top: i * H, behavior: 'smooth' })));
    const done = v => { m.remove(); res(v); };
    m.addEventListener('click', e => { const b = e.target.closest('[data-np]'); if (b) done(b.dataset.np === '1' ? vals[idx] : null); else if (e.target === m) res(null); });
  });
}
const NUMS = {
  pts_e: { t: 'نقاط السؤال السهل', min: 0, max: 100, step: 5 }, pts_m: { t: 'نقاط السؤال المتوسط', min: 0, max: 100, step: 5 }, pts_h: { t: 'نقاط السؤال الصعب', min: 0, max: 100, step: 5 },
  speed_pct: { t: 'مكافأة السرعة', min: 0, max: 100, step: 10, fmt: v => 'لين ' + v + '%', hint: 'نسبة من نقاط السؤال لمن يجاوب فوراً، وتقل مع الوقت' },
  pen_pct: { t: 'خصم الإجابة الخاطئة', min: 0, max: 100, step: 5, fmt: v => v + '%', hint: 'نسبة من نقاط السؤال تنخصم عند الخطأ' },
  lb_n: { t: 'عدد المتصدرين', min: 3, max: 20, step: 1 }, sec_n: { t: 'عدد الشعب', min: 1, max: 15, step: 1 }
};
const numVal = k => (NUMS[k].fmt || String)(SG(k));
const numRow = (k, label, dim) => sRow({ act: 'num-pick', attrs: `data-k="${k}"${dim ? ' data-dim="1"' : ''}`, label, val: numVal(k), dim });
ACTS['num-pick'] = async t => {
  const k = t.dataset.k, N = NUMS[k];
  if (t.dataset.dim) return toast('أطفئ «تلقائي» عشان تعدّل النقاط');
  const v = await pickNum({ title: N.t, min: N.min, max: N.max, step: N.step, value: SG(k), fmt: N.fmt, hint: N.hint });
  if (v == null || v === SG(k)) return;
  await saveSettings({ [k]: v }); rerender();
};
/* choice pages (#/t/opt/<key>) */
const DIFF_ALL = () => DIFF.map(d => [d[0], d[1], d[2]]);
const OPTS = {
  difficulty: { t: 'الصعوبة الافتراضية', back: '#/t/rules', o: DIFF_ALL, foot: 'كل جولة فيها 4 أسئلة. «حسب مستوى الطالب» تصعّب الأسئلة لمن يجاوب صح وتسهّلها لمن يغلط.' },
  q_src: { t: 'مصدر الأسئلة', back: '#/t/qset', o: () => [['all', 'أسئلتي + بنك الأسئلة', 'إذا خلصت أسئلتك تكمل من البنك'], ['mine', 'أسئلتي فقط', 'لازم يكون عندك أسئلة متاحة كافية']] },
  show_ans: { t: 'إظهار الإجابة الصحيحة', back: '#/t/rules', o: () => [['each', 'بعد كل سؤال', 'يشوف الجواب الصح على طول، وبنهاية الجولة تطلع له مراجعة أخطائه بعد'], ['end', 'بنهاية الجولة بس', 'أثناء اللعب يعرف صح أو غلط بس، والجواب الصح في مراجعة آخر الجولة'], ['never', 'لا تظهر', 'يعرف الطالب بس إذا كانت إجابته صح أو خطأ']] },
  scoring: { t: 'طريقة الحساب', back: '#/t/rset', o: () => [['speed', 'الإجابة الصحيحة ومكافأة السرعة', 'نقاط السؤال + مكافأة لمن يجاوب أسرع'], ['correct', 'الصحة فقط', 'نقاط السؤال بدون مكافأة سرعة'], ['penalty', 'مع خصم للخطأ', 'مثل الأول، والخاطئة تخصم (الجولة ما تنزل تحت الصفر)']] },
  lb: { t: 'لوحة المتصدرين', back: '#/t/rset', o: () => [['all', 'كاملة', 'يشوف الطالب ترتيب كل الصف'], ['top', 'أفضل عدد', 'تحدد العدد من صفحة النتائج'], ['hidden', 'مخفية حتى النهاية', 'يشوف ترتيبه بس لين يخلص التحدي']], get: () => SG('lb') === 'top10' ? 'top' : SG('lb') },
  names: { t: 'أسماء الطلبة في اللوحة', back: '#/t/rset', o: () => [['full', 'الاسم كاملاً', 'محمد أحمد العلي'], ['first_fam', 'الأول وحرف العائلة', 'محمد ع.'], ['first', 'الاسم الأول فقط', 'محمد']] },
  prof_title: { t: 'اللقب', back: '#/t/account', o: () => [['', 'بدون', ''], ['أ.', 'أ.', ''], ['أستاذ', 'أستاذ', ''], ['أستاذة', 'أستاذة', ''], ['د.', 'د.', '']] },
  prof_stage: { t: 'المرحلة', back: '#/t/account', multi: true, o: () => OB_STAGES.map(s => [s, s, '']) },
  district: { t: 'المنطقة التعليمية', back: '#/t/account', o: () => [['', 'بدون', '']].concat(OB_DIST.map(s => [s, s, ''])) },
  prof_subject: { t: 'موادي', back: '#/t/account', multi: true, o: () => SUBJECTS.filter(s => s !== 'عام' && s !== 'أخرى').map(s => [s, s, '']), foot: 'تقدر تختار أكثر من مادة. موادك تطلع أول في «بنك الأسئلة»، والباقي تحت «مواد أخرى».' },
  sec_style: { t: 'تسمية الشعب', back: '#/t/sset', o: () => [['letters', 'حروف', 'أ، ب، ج'], ['numbers', 'أرقام', '1، 2، 3']] },
  cname: { t: 'صيغة اسم الصف', back: '#/t/sset', o: () => [['slash', 'السادس / أ', ''], ['short', '6أ', ''], ['long', 'الصف السادس - أ', '']].map(x => [x[0], cnameDemo(x[0]), '']) },
  def_stage: { t: 'المرحلة الافتراضية', back: '#/t/sset', o: () => [['', 'آخر مرحلة اخترتها', '']].concat(Object.keys(STAGE_AR).map(k => [k, STAGE_AR[k], ''])) },
  def_gender: { t: 'نوع الصف الافتراضي', back: '#/t/sset', o: () => [['', 'بدون', 'تختاره كل مرة'], ['m', 'بنين', ''], ['f', 'بنات', ''], ['mix', 'مختلط', '']] },
  stu_name: { t: 'كيف تشوف أسماء طلابك', back: '#/t/sset', o: () => [['tri_fam', 'ثلاثي مع العائلة', 'محمد أحمد علي العلي'], ['tri', 'ثلاثي بدون العائلة', 'محمد أحمد علي'], ['first_fam', 'الأول وحرف العائلة', 'محمد ع.'], ['first', 'الاسم الأول فقط', 'محمد']] },
  stu_sort: { t: 'ترتيب قائمة الطلبة', back: '#/t/sset', o: () => [['no', 'حسب الإضافة', ''], ['name', 'أبجدي', ''], ['pts', 'حسب النقاط', 'أثناء التحدي']] }
};
const optGet = k => OPTS[k].get ? OPTS[k].get() : String(SG(k));
const mySubjects = () => String(SG('prof_subject') || '').split('|').filter(Boolean);
const optLabel = k => { if (OPTS[k].multi) { const v = String(SG(k) || '').split('|').filter(Boolean); return v.length ? v.join('، ') : 'بدون'; } const x = OPTS[k].o().find(o => o[0] === optGet(k)); return x ? x[1] : ''; };
const optRow = (k, label, extra) => sRow(Object.assign({ act: 'go', attrs: `data-h="#/t/opt/${k}"`, label, val: esc(optLabel(k)) }, extra || {}));
ACTS['go'] = t => go(t.dataset.h);
function tOpt(k){
  const O = OPTS[k]; if (!O) return go('#/t/settings');
  const cur = optGet(k), curs = O.multi ? cur.split('|') : [cur];
  view(O.t, sGrp('', O.o().map(x => `<button class="set-row radio" data-act="opt-pick" data-k="${k}" data-v="${esc(x[0])}"><span class="grow rl-txt"><b>${esc(x[1])}</b>${x[2] ? `<small>${esc(x[2])}</small>` : ''}</span><span class="tick ${curs.includes(x[0]) ? 'on' : ''}">${ic('check')}</span></button>`), O.foot), 'settings', '', O.back);
}
ACTS['opt-pick'] = async t => {
  const k = t.dataset.k;
  if (OPTS[k].multi) { const tk = t.querySelector('.tick'); tk.classList.toggle('on'); haptic();
    const v = [...t.parentElement.querySelectorAll('[data-act="opt-pick"]')].filter(b => b.querySelector('.tick.on')).map(b => b.dataset.v).join('|');
    return saveSettings({ [k]: v }); }
  t.parentElement.querySelectorAll('.tick').forEach(x => x.classList.toggle('on', x.parentElement === t)); haptic();
  await saveSettings({ [k]: t.dataset.v });
};
const tName = () => (SG('prof_title') ? SG('prof_title') + ' ' : '') + (T.name || '');
const isStandalone = () => isApp() || (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;

/* ---- main settings ---- */
async function tSettings(){
  const sub = [mySubjects().join('، '), SG('school')].filter(Boolean).join(' · ');
  view('الإعدادات',
    `<button class="set-profile" data-act="go" data-h="#/t/account">${avatarHtml('big-av')}<div class="grow"><b>${esc(tName())}</b><div class="sub">${sub ? esc(sub) : `<span dir="ltr">${esc(T.user.email || '')}</span>`}</div></div><span class="set-chev">${ic('back')}</span></button>` +
    sGrp('', [sRow({ act: 'go', attrs: 'data-h="#/t/rules"', icon: 'trophy', color: '#C8102E', label: 'قواعد اللعب' }),
      sRow({ act: 'go', attrs: 'data-h="#/t/sset"', icon: 'users', color: '#1FA971', label: 'الطلاب والصفوف' }),
      sRow({ act: 'go', attrs: 'data-h="#/t/appear"', icon: 'moon', color: '#5856D6', label: 'المظهر' }),
      sRow({ act: 'go', attrs: 'data-h="#/t/sg/app"', icon: 'gear', color: '#8E8E93', label: 'التطبيق' }),
      ADM.st && ADM.st.is ? sRow({ act: 'go', attrs: 'data-h="#/t/admin"', icon: 'lock', color: '#30B0C7', label: 'المشرف' }) : '']) +
    `<div class="set-f center">تحدي الستين · الإصدار ${APP_VER}</div>`, 'settings');
}
function tSetGroup(k){
  const G = {
    ch: ['التحدي', sGrp('', [sRow({ act: 'go', attrs: 'data-h="#/t/rules"', icon: 'help', color: '#C8102E', label: 'قواعد اللعب', val: esc(optLabel('scoring') === 'الصحة فقط' ? 'الصح بس' : 'الصح + السرعة') })])],
    st: ['الطلاب', sGrp('', [sRow({ act: 'go', attrs: 'data-h="#/t/sset"', icon: 'users', color: '#1FA971', label: 'الطلبة والصفوف' }),
      sRow({ act: 'go', attrs: 'data-h="#/t/msgtpl"', icon: 'mail', color: '#2F80ED', label: 'قوالب الرسائل', val: 'تشجيع · تقدير · توصية' }),
      sRow({ act: 'go', attrs: 'data-h="#/t/archive"', icon: 'archive', color: '#A2845E', label: 'الصفوف المؤرشفة' })])],
    app: ['التطبيق', sGrp('', [
      tPushCan() ? swRow({ act: 't-push', k: 'tpush', on: tPushOn(), icon: 'bell', label: 'الإشعارات', sub: 'موافقات · نهاية التحدي · ملخص اليوم' }) : '',
      isStandalone() ? '' : sRow({ act: 'st-install', icon: 'download', color: '#2F80ED', label: 'تثبيت التطبيق على الشاشة الرئيسية' }),
      sRow({ act: 'st-invite', icon: 'star', color: '#F5B72B', label: 'دعوة زميل/ـة' }),
      sRow({ act: 'st-feedback', icon: 'send', color: '#14A89B', label: 'اقتراح أو مشكلة' }),
      sRow({ act: 'st-about', icon: 'info', color: '#8E8E93', label: 'عن التطبيق', val: 'الإصدار ' + APP_VER })]) +
      sGrp('البيانات', [
      sRow({ act: 'go', attrs: 'data-h="#/t/export"', icon: 'download', color: '#14A89B', label: 'تصدير البيانات', val: 'Excel · PDF' }),
      sRow({ act: 'st-privacy', icon: 'lock', color: '#9B51E0', label: 'الخصوصية' })])]
  }, g = G[k] || G.ch;
  view(g[0], g[1], 'settings', '', '#/t/settings');
}
const APP_VER = '0.3';
ACTS['st-about'] = () => modal(`<div class="aw-sheet"><h3>تحدي الستين</h3><p class="sub">الإصدار ${APP_VER} · تحديث ${String(document.querySelector('script[src*="app.js"]')?.src.split('v=')[1] || '')}</p></div>`);
ACTS['st-feedback'] = () => modal(`<h3>اقتراح أو مشكلة</h3><form class="col" data-form="st-feedback-send"><textarea class="input" name="b" rows="5" maxlength="2000" required placeholder="اكتب اقتراحك أو المشكلة اللي واجهتك..."></textarea><button class="btn" type="submit">${ic('send')} إرسال</button></form>`);
ACTS['st-feedback-send'] = async f => {
  const { error } = await sb.from('feedback').insert({ body: f.b.value.trim() });
  if (error) return toast(errMsg(error)); closeModals(); toast('وصلنا، شكراً لك 🙏');
};
/* teacher problem report: the screen, version and device go with it (sql/teacher_reports.sql) */
const TRP = { h: '', title: '', file: null };
function rpDevice(){ const u = navigator.userAgent; return (/iPad/.test(u) ? 'iPad' : /iPhone/.test(u) ? 'iPhone' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'جهاز آخر') + (window.Capacitor ? ' · تطبيق' : isStandalone() ? ' · مثبّت' : ' · متصفح'); }
ACTS['t-rep'] = () => { TRP.file = null;
  modal(`<h3>بلّغ عن مشكلة</h3><p class="sub">${TRP.title ? 'من شاشة «' + esc(TRP.title) + '»' : 'وش صار معك؟'}</p>
  <form class="col trp-f" data-form="t-rep-send"><textarea class="input" id="trp-b" name="b" rows="4" maxlength="1500" required placeholder="مثال: ضغطت «حفظ» وما صار شي"></textarea>
  <label class="trp-shot" id="trp-shot"><input type="file" id="trp-file" accept="image/*" data-change="trp-file" hidden><span id="trp-shot-t">📷 أرفق صورة الشاشة (اختياري)</span></label>
  <button class="btn" type="submit">${ic('send')} إرسال</button>
  <p class="sub center trp-meta">يوصلنا معه تلقائياً: الشاشة، الإصدار، ونوع جهازك.</p></form>`);
};
ACTS['trp-file'] = t => { const f = t.files && t.files[0]; if (!f) return; TRP.file = f; const l = document.getElementById('trp-shot'), u = URL.createObjectURL(f);
  if (l) { l.classList.add('on'); l.querySelector('#trp-shot-t').innerHTML = `<img src="${u}" alt="الصورة المرفقة">✓ الصورة مرفقة · غيّرها`; } };
ACTS['t-rep-send'] = async f => { const btn = f.querySelector('.btn'); if (btn.getAttribute('aria-busy')) return; btn.setAttribute('aria-busy', 'true');
  const body = f.b.value.trim(), ver = String((document.querySelector('script[src*="app.js"]') || {}).src || '').split('v=')[1] || '';
  const meta = { ver, device: rpDevice(), w: innerWidth, h: innerHeight, title: TRP.title }; let image = null;
  try { if (TRP.file) { const blob = await shrinkImg(TRP.file, 1400), path = `${T.user.id}/fb-${crypto.randomUUID()}.jpg`;
      const up = await sb.storage.from('qimg').upload(path, blob, { contentType: 'image/jpeg' }); if (!up.error) image = sb.storage.from('qimg').getPublicUrl(path).data.publicUrl; } } catch(e){}
  let { error } = await sb.from('feedback').insert({ body, page: TRP.h, meta, image });
  if (error && /column|schema/i.test(error.message || '')) ({ error } = await sb.from('feedback').insert({ body: body + '\n\n— الشاشة: ' + (TRP.title || TRP.h) + ' · ' + TRP.h + '\n— الإصدار: ' + ver + ' · ' + meta.device + (image ? '\n— صورة: ' + image : '') }));
  btn.removeAttribute('aria-busy'); if (error) return toast(errMsg(error)); closeModals(); TRP.file = null; toast('وصل البلاغ، شكراً لك 🙏');
};
ACTS['st-newyear'] = async () => {
  const { data, error } = await sb.from('classes').select('id').eq('archived', false); if (error) return toast(errMsg(error));
  if (!data.length) return toast('ما فيه صفوف نشطة');
  if (!await ask(`نؤرشف ${data.length} صف عشان تبدأ سنة جديدة؟ تبقى البيانات محفوظة وتقدر تسترجعها من «الصفوف المؤرشفة».`, { danger: false, ok: 'أرشفة الكل' })) return;
  const r = await sb.from('classes').update({ archived: true }).eq('archived', false); if (r.error) return toast(errMsg(r.error));
  toast('تمت أرشفة الصفوف، بالتوفيق في السنة الجديدة 🎉');
};

/* ---- account page ---- */
const AC_TITLES = [['', 'بدون'], ['أ.', 'أ.'], ['أستاذ', 'أستاذ'], ['أستاذة', 'أستاذة'], ['د.', 'د.']];
function accForm(){
  const st = String(SG('prof_stage') || '').split('|'), sj = mySubjects(), t = SG('prof_title') || '', d = SG('district') || '';
  const chip = (k, v, l, on, e) => `<button type="button" class="ac-c${on ? ' on' : ''}" data-act="ac-c" data-k="${k}" data-v="${esc(v)}">${e ? `<span>${e}</span>` : ''}${esc(l)}</button>`;
  return `<form class="ac-f" data-form="ac-save" autocomplete="off">
    <div class="ac-fd"><label for="ac-n">الاسم</label><input class="input" id="ac-n" name="n" value="${esc(T.name || '')}" maxlength="60" required></div>
    <div class="ac-fd"><label>اللقب</label><div class="ac-g g5">${AC_TITLES.map(x => chip('t', x[0], x[1], t === x[0])).join('')}</div></div>
    <div class="ac-fd"><label for="ac-s">المدرسة</label><input class="input" id="ac-s" name="s" value="${esc(SG('school') || '')}" maxlength="80" placeholder="اسم المدرسة"></div>
    <div class="ac-fd"><label for="ac-p">رقم الجوال</label><div class="ac-ph"><span dir="ltr">+965</span><input class="input" id="ac-p" name="p" type="tel" inputmode="tel" dir="ltr" maxlength="16" value="${esc(String(SG('phone') || '').replace(/^\+965/, ''))}" placeholder="XXXXXXXX"></div><small class="ac-hint">نستخدمه للتواصل معك فقط</small></div>
    <div class="ac-fd"><label>المرحلة</label><div class="ac-g g4">${OB_STAGES.map(v => chip('st', v, v, st.includes(v))).join('')}</div></div>
    <div class="ac-fd"><label>المواد</label><div class="ac-g g2">${SUBJECTS.filter(v => v !== 'عام' && v !== 'أخرى').map(v => chip('sj', v, v, sj.includes(v), SUBJ_EMOJI[v] || '📘')).join('')}</div></div>
    <div class="ac-fd"><label>المنطقة التعليمية</label><div class="ac-g g3">${OB_DIST.map(v => chip('d', v, v, d === v)).join('')}</div></div>
    <p class="ac-note">المدرسة والمادة واللقب تظهر للطلبة في ملفهم.</p>
    </form>`;
}
function accCard(){
  const tags = [String(SG('prof_stage') || '').split('|').filter(Boolean).join('، '), mySubjects().map(v => (SUBJ_EMOJI_TXT[v] || '📘') + ' ' + v).join('  '), [SG('school'), SG('district')].filter(Boolean).join(' · ')];
  const L = ['المرحلة', 'المواد', 'المدرسة'];
  return `<button class="ac-card" data-act="ac-open">${tags.map((v, i) => `<div class="ac-r"><span>${L[i]}</span><b>${v ? esc(v) : '<i>إضافة</i>'}</b></div>`).join('')}<div class="ac-ed">✏️ تعديل ملفي</div></button>`;
}
ACTS['ac-open'] = () => go('#/t/myprofile');
/* v481 (Khalid): school type lives in the teacher profile; a boys/girls school never gets asked per class, a mixed one picks per class */
const schG = () => { const g = SG('def_gender'); return g === 'm' || g === 'f' ? g : null; };
const AC_ROWS = [['n','الاسم'],['t','اللقب'],['s','المدرسة'],['p','رقم الجوال'],['st','المرحلة'],['sj','المواد'],['d','المنطقة']];
function acVal(k){
  if (k === 'n') return T.name || '';
  if (k === 't') return SG('prof_title') || 'بدون';
  if (k === 's') return SG('school') || '';
  if (k === 'p') return SG('phone') || '';
  if (k === 'st') return String(SG('prof_stage') || '').split('|').filter(Boolean).join('، ');
  if (k === 'sj') return mySubjects().map(v => SUBJ_EMOJI_TXT[v] || '📘').join(' ');
  return SG('district') || '';
}
function acPanel(k){
  const chip = (kk, v, l, on, e) => `<button type="button" class="ac-c${on ? ' on' : ''}" data-act="ac-pick" data-k="${kk}" data-v="${esc(v)}">${e ? `<span>${e}</span>` : ''}${esc(l)}</button>`;
  if (k === 'n') return `<input class="input" id="ac-in" data-k="n" value="${esc(T.name || '')}" maxlength="60" enterkeyhint="done">`;
  if (k === 's') return `<input class="input" id="ac-in" data-k="s" value="${esc(SG('school') || '')}" maxlength="80" placeholder="اسم المدرسة" enterkeyhint="done">`;
  if (k === 'p') return `<div class="ac-ph"><span dir="ltr">+965</span><input class="input" id="ac-in" data-k="p" type="tel" inputmode="tel" dir="ltr" maxlength="16" value="${esc(String(SG('phone') || '').replace(/^\+965/, ''))}" placeholder="XXXXXXXX"></div><small class="ac-hint">نستخدمه للتواصل معك فقط</small>`;
  if (k === 't') return `<div class="ac-g g3">${AC_TITLES.map(x => chip('t', x[0], x[1], (SG('prof_title') || '') === x[0])).join('')}</div>`;
  if (k === 'd') return `<div class="ac-g g2">${OB_DIST.map(v => chip('d', v, v, SG('district') === v)).join('')}</div>`;
  if (k === 'st') { const st = String(SG('prof_stage') || '').split('|'); return `<div class="ac-g g3">${OB_STAGES.map(v => chip('st', v, v, st.includes(v))).join('')}</div>`; }
  const sj = mySubjects(); return `<div class="ac-g g2">${SUBJECTS.filter(v => v !== 'عام' && v !== 'أخرى').map(v => chip('sj', v, v, sj.includes(v), SUBJ_EMOJI[v] || '📘')).join('')}</div>`;
}
function acRowsHtml(){
  const f = (k, lab, inner) => `<label class="ac-fl"><span>${lab}${pmDot(k)}</span>${inner}</label>`;
  const sel = (k, opts, cur) => `<select class="ac-sel" data-k="${k}">${opts.map(o => `<option value="${esc(o[0])}"${o[0] === cur ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
  const st = String(SG('prof_stage') || '').split('|'), open = AC.open === 'sj', sjv = acVal('sj');
  return `<div class="ac-grp">
    ${f('n', 'الاسم', `<input class="ac-in" data-k="n" value="${esc(T.name || '')}" maxlength="60" enterkeyhint="done">`)}
    ${f('t', 'اللقب', sel('t', AC_TITLES, SG('prof_title') || ''))}
    ${f('s', 'المدرسة', `<input class="ac-in" data-k="s" value="${esc(SG('school') || '')}" maxlength="80" placeholder="اسم المدرسة" enterkeyhint="done">`)}
    ${f('g', 'نوع المدرسة', sel('g', [['', 'اختر'], ['m', 'بنين'], ['f', 'بنات'], ['mix', 'مختلط']], SG('def_gender') || ''))}
    ${f('p', 'الجوال', `<span class="ac-pre" dir="ltr">+965</span><input class="ac-in" data-k="p" type="tel" inputmode="tel" dir="ltr" maxlength="16" value="${esc(String(SG('phone') || '').replace(/^\+965/, ''))}" placeholder="XXXXXXXX">`)}
  </div>
  <div class="ac-grp"><div class="ac-fl ac-ro"><span>البريد</span><b dir="ltr">${esc(T.user.email || '')}</b></div></div>
  <div class="ac-grp">
    <div class="ac-fl ac-st"><span>المرحلة${pmDot('st')}</span><div class="ac-g g3">${OB_STAGES.map(v => `<button type="button" class="ac-c${st.includes(v) ? ' on' : ''}" data-act="ac-pick" data-k="st" data-v="${esc(v)}">${esc(v)}</button>`).join('')}</div></div>
    <button class="ac-row${open ? ' open' : ''}" data-act="ac-edit" data-k="sj"><span>المواد${pmDot('sj')}</span><b>${sjv || '<i>إضافة</i>'}</b><em>‹</em></button>${open ? `<div class="ac-ex">${acPanel('sj')}</div>` : ''}
    ${f('d', 'المنطقة', sel('d', [['', 'اختر']].concat(OB_DIST.map(v => [v, v])), SG('district') || ''))}
  </div>`;
}
function tMyProfile(){
  AC.open = null;
  view('ملفي', `<div class="ac-page"><button class="prof-av ac-pav" data-act="av-menu" aria-label="تغيير الصورة">${avatarHtml('prof-big')}<span class="prof-cam">${ic('edit')}</span></button><div class="ac-rows">${acRowsHtml()}</div><p class="ac-note">المدرسة والمادة واللقب تظهر للطلبة في ملفهم.</p></div>`, 'settings', '', '#/t/account');
}
const acDraw = () => { const r = document.querySelector('.ac-rows'); if (r) { const y = scrollY; r.innerHTML = acRowsHtml(); scrollTo(0, y); } };
ACTS['ac-edit'] = t => {
  const k = t.dataset.k;
  if (AC.open === k) { AC.open = null; return acDraw(); }
  AC.open = k; acDraw();
  const el = document.querySelector('.ac-row.open'); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
};
async function acSave(k, val){
  if (admView()) { toast('وضع المشاهدة: فعّل الدعم عشان تعدّل'); acDraw(); return; }
  if (k === 'n') { val = val.trim(); if (!val) return toast('اكتب اسمك'); const { error } = await sb.from('teachers').update({ display_name: val }).eq('id', T.user.id); if (error) return toast(errMsg(error)); T.name = val; }
  else {
    const m = { t: 'prof_title', s: 'school', p: 'phone', st: 'prof_stage', sj: 'prof_subject', d: 'district', g: 'def_gender' };
    if (k === 's') val = val.trim().slice(0, 80);
    if (k === 'p') val = val.trim() ? normPhone(val) : '';
    await saveSettings({ [m[k]]: val });
  }
}
/* fields save when you leave the box; wheels (native selects) and chips save on change; no buttons */
async function acFlush(el){
  const i = el || document.activeElement; if (!i || !i.classList || !i.classList.contains('ac-in')) return;
  const k = i.dataset.k, cur = k === 'n' ? (T.name || '') : k === 's' ? (SG('school') || '') : String(SG('phone') || '').replace(/^\+965/, '');
  if (i.value.trim() === cur.trim()) return;
  await acSave(k, i.value); toast('انحفظ ✓');
}
ACTS['ac-pick'] = async t => {
  const k = t.dataset.k;
  t.classList.toggle('on'); haptic();
  await acSave(k, [...t.parentElement.querySelectorAll('.ac-c.on')].map(x => x.dataset.v).join('|'));
  const b = document.querySelector('.ac-row.open b'); if (b) { const v = acVal(k); b.innerHTML = v ? esc(v) : '<i>إضافة</i>'; }
};
document.addEventListener('focusin', e => { if (e.target && e.target.classList && e.target.classList.contains('ac-in')) document.body.classList.add('ac-typing'); });
document.addEventListener('focusout', e => { if (e.target && e.target.classList && e.target.classList.contains('ac-in')) { document.body.classList.remove('ac-typing'); acFlush(e.target); } });
document.addEventListener('change', async e => { const t = e.target; if (t && t.classList && t.classList.contains('ac-sel')) { await acSave(t.dataset.k, t.value); toast('انحفظ ✓'); } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.classList && e.target.classList.contains('ac-in')) { e.preventDefault(); e.target.blur(); } });
/* v383 (Khalid): «ملفي» saves by itself: a chip tap saves right away, name/school save when you leave the box. No save button. */
const AC = {};
const acDirty = () => { clearTimeout(AC.t); AC.t = setTimeout(acAuto, 500); };
async function acAuto(){
  clearTimeout(AC.t); const f = document.querySelector('.ac-f'); if (!f) return;
  const on = k => [...f.querySelectorAll(`.ac-c.on[data-k="${k}"]`)].map(x => x.dataset.v);
  const name = f.n.value.trim();
  if (name && name !== T.name) { const { error } = await sb.from('teachers').update({ display_name: name }).eq('id', T.user.id); if (error) return toast(errMsg(error)); T.name = name; }
  const p = { prof_title: on('t')[0] || '', school: f.s.value.trim().slice(0, 80), phone: f.p ? (f.p.value.trim() ? normPhone(f.p.value) : '') : (SG('phone') || ''), prof_stage: on('st').join('|'), prof_subject: on('sj').join('|'), district: on('d')[0] || '' };
  if (Object.keys(p).every(k => (SG(k) || '') === p[k])) return;
  await saveSettings(p); toast('انحفظ ✓'); const cd = document.querySelector('.ac-card'); if (cd) cd.outerHTML = accCard();
}
ACTS['ac-done'] = async () => { await acAuto(); closeModals(); };
ACTS['ac-c'] = t => { const k = t.dataset.k, g = t.parentElement;
  if (k === 't' || k === 'd') g.querySelectorAll('.ac-c').forEach(x => x.classList.toggle('on', x === t && (k === 't' || !t.classList.contains('on'))));
  else t.classList.toggle('on');
  haptic(); acDirty(); };
document.addEventListener('change', e => { if (e.target.closest && e.target.closest('.ac-f')) acAuto(); });
ACTS['ac-save'] = () => ACTS['ac-done']();
ACTS['ac-save-old'] = async f => {
  const on = k => [...f.querySelectorAll(`.ac-c.on[data-k="${k}"]`)].map(x => x.dataset.v);
  const name = f.n.value.trim(); if (!name) return toast('اكتب اسمك');
  const btn = f.querySelector('.ac-sv'); btn.setAttribute('aria-busy', 'true');
  if (name !== T.name) { const { error } = await sb.from('teachers').update({ display_name: name }).eq('id', T.user.id); if (error) { btn.removeAttribute('aria-busy'); return toast(errMsg(error)); } T.name = name; }
  await saveSettings({ prof_title: on('t')[0] || '', school: f.s.value.trim().slice(0, 80), prof_stage: on('st').join('|'), prof_subject: on('sj').join('|'), district: on('d')[0] || '' });
  btn.removeAttribute('aria-busy'); toast('انحفظ ✓'); closeModals(); rerender();
};
async function tAccount(){
  const prov = ((T.user.app_metadata || {}).provider) || 'email';
  const PROV = { email: 'البريد الإلكتروني', google: 'Google', apple: 'Apple' };
  view('حسابي', `<div class="acc-head"><button class="prof-av" data-act="av-menu" aria-label="تغيير الصورة">${avatarHtml('prof-big')}<span class="prof-cam">${ic('edit')}</span></button><b>${esc(tName())}</b><div class="sub" id="acc-stats">…</div></div>` +
    accCard() +
    sGrp('تسجيل الدخول', [`<div class="set-row"><span class="grow">طريقة الدخول</span><span class="set-val">${PROV[prov] || esc(prov)}</span></div>`,
      `<div class="set-row"><span class="grow">البريد</span><span class="set-val" dir="ltr">${esc(T.user.email || '')}</span></div>`,
      prov === 'email' ? sRow({ act: 'st-pass', label: 'تغيير كلمة المرور' }) : '',
      bioOn() ? sRow({ act: 'st-bio-off', label: 'إيقاف الدخول بـ Face ID' }) : '',
      BIO() ? sRow({ act: 'st-lock', label: 'قفل التطبيق بالوجه', val: LS.get('mc_lock') === '1' ? 'مفعّل' : 'متوقف' }) : '']) +
    sGrp('', [`<button class="set-row danger-row" data-act="st-logout-ask"><span class="grow center">تسجيل الخروج</span></button>`]) +
    sGrp('', [`<button class="set-row danger-row" data-act="st-del-acc"><span class="grow center">حذف الحساب</span></button>`], 'يحذف حسابك وكل صفوفك وطلبتك وأسئلتك نهائياً.'), 'settings', '', '#/t/settings');
  try {
    const [c, s, k] = await Promise.all([sb.from('classes').select('id', { count: 'exact', head: true }).eq('archived', false),
      sb.from('students').select('id', { count: 'exact', head: true }), sb.from('competitions').select('id', { count: 'exact', head: true }).eq('status', 'active')]);
    const el = document.getElementById('acc-stats');
    if (el) el.textContent = `${c.count || 0} صفوف · ${s.count || 0} طالب · ${k.count || 0} تحدي شغّال`;
  } catch(e){}
}
ACTS['st-school'] = async () => { const v = await ask('اسم المدرسة', { input: SG('school'), placeholder: 'مثال: مدرسة الفيحاء', ok: 'حفظ', danger: false }); if (v == null) return; await saveSettings({ school: v.trim().slice(0, 80) }); rerender(); };
ACTS['st-del-acc'] = async () => {
  if (!await ask('بينحذف حسابك وكل بياناتك نهائياً وما تقدر ترجعها. اكتب «حذف» للتأكيد.', { input: '', require: 'حذف', ok: 'حذف الحساب', danger: true })) return;
  try { await rpc('delete_my_account', {}); } catch(e){ return toast(errMsg(e)); }
  try { await sb.auth.signOut(); } catch(e){}
  T.name = null; T.settings = {}; location.hash = '#/t'; toast('تم حذف الحساب');
};

/* ---- v242 (Khalid ❤ preview https://claude.ai/artifact/9U8PfvebVym6SnstV7LxJ2): one «قواعد اللعب» page ---- */
const RL = { adv: false };
function tRules(){
  const sc = SG('scoring') || 'speed', auto = SG('pts_auto'), lb = optGet('lb'), nm = optGet('names');
  const pe = auto ? 15 : SG('pts_e'), pm = auto ? 30 : SG('pts_m'), ph = auto ? 45 : SG('pts_h');
  const maxR = Math.round((pe + 2 * pm + ph) * (sc === 'correct' ? 1 : 1 + SG('speed_pct') / 100));
  const tbk = tbKeys();
  const card = (v, e, b, sm) => `<button class="rl-pc${sc === v ? ' on' : ''}" data-act="rl-sc" data-v="${v}"><span class="rl-e">${e}</span><span class="grow"><b>${b}</b><small>${sm}</small></span><span class="rl-n"></span></button>`;
  const seg = (k, cur, opts) => `<div class="rl-sg">${opts.map(o => `<button class="${cur === o[0] ? 'on' : ''}" data-act="rl-seg" data-k="${k}" data-v="${o[0]}">${o[1]}</button>`).join('')}</div>`;
  /* v372: scoring + who sees the ranking on top; the rest folds under «⚙️ إعدادات متقدمة» */
  const advSum = [optLabel('difficulty'), optLabel('show_ans') === 'بعد كل سؤال' ? 'الإجابة بعد كل سؤال' : optLabel('show_ans'), SG('shuffle') ? 'خلط ✓' : 'بدون خلط'].filter(Boolean).join(' · ');
  view('قواعد اللعب',
    `<div class="set-h">النقاط</div><div class="rl-pts">${card('correct', '✅', 'الصح بس', 'كل إجابة صح تاخذ نقاطها')}${card('speed', '⚡', 'الصح + السرعة', 'الأسرع ياخذ لين ' + SG('speed_pct') + '٪ زيادة')}${card('penalty', '⚖️', 'الصح + السرعة − الخطأ', 'والخطأ يخصم ' + SG('pen_pct') + '٪')}</div>
    <div class="set-f">أعلى جولة تقريباً ${maxR} نقطة. التغيير يأثر على الجولات القادمة بس.</div>` +
    `<div class="set-h">الترتيب عند الطلاب</div><div class="set-grp">
      <div class="rl2-row"><span>يشوف الطالب</span>${seg('lb', lb, [['all', 'كل الصف'], ['top', 'الأوائل بس'], ['hidden', 'ترتيبه بس']])}</div>
      ${lb === 'top' ? numRow('lb_n', 'عدد الأوائل') + swRow({ k: 'lb_me', label: 'يشوف ترتيبه دائماً', sub: 'حتى لو مو من الأوائل' }) : ''}
    </div>` +
    (RL.more
      ? sGrp('متقدمة', [optRow('difficulty', 'الصعوبة الافتراضية'), optRow('show_ans', 'إظهار الإجابة الصحيحة'),
          swRow({ k: 'shuffle', label: 'خلط الخيارات', sub: 'الخيارات تنخلط، فكل طالب يشوفها بترتيب مختلف وما ينفع ينقل من غيره' }), swRow({ k: 'norep', label: 'لا تعيد سؤال جاوبه صح', sub: 'السؤال اللي جاوبه الطالب صح ما يرجع له، فيركز على الأسئلة الجديدة واللي غلط فيها' }),
          `<div class="rl2-row"><span>الأسماء عند الطلاب</span>${seg('names', nm, [['full', 'محمد أحمد العلي'], ['first_fam', 'محمد ع.'], ['first', 'محمد']])}</div>`,
          swRow({ k: 'lb_pts', label: 'إظهار نقاط الآخرين' }),
          `<button class="nw-less" data-act="rl-more">إخفاء ⌃</button>`],
        '4 أسئلة × 15 ثانية (الابتدائي 3 × 20). الصعوبة تقدر تغيّرها لكل تحدي.')
      : `<button class="nw-set1 rl-more" data-act="rl-more"><span class="rl-e rl-sl"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg></span><span class="grow"><b>إعدادات متقدمة</b><small>${esc(advSum)}</small></span><em>تعديل ←</em></button>`),
    'settings', '', '#/t/settings');
}
ACTS['rl-sc'] = async t => { haptic(); await saveSettings({ scoring: t.dataset.v }); rerender(); };
ACTS['rl-seg'] = async t => { haptic(); await saveSettings({ [t.dataset.k]: t.dataset.v }); rerender(); };
ACTS['rl-more'] = () => { RL.more = !RL.more; haptic(); rerender(); };
ACTS['rl-adv'] = () => { RL.adv = !RL.adv; rerender(); };
/* ---- question settings (old page, kept for reference; routes now go to tRules) ---- */
async function tQSet(){
  const qt = SG('qtypes') || ['curriculum', 'general', 'quick'];
  const QC = { curriculum: '#2F80ED', general: '#14A89B', quick: '#FF9500', memory: '#AF52DE' };
  view('إعدادات الأسئلة',
    sGrp('الجولة', [optRow('difficulty', 'صعوبة الجولة')], 'كل جولة فيها 4 أسئلة، ولكل سؤال 15 ثانية. الإعدادات تنطبق على كل تحدي جديد.') +
    sGrp('أنواع الأسئلة', QTYPES.map(q => swRow({ act: 'qs-type', k: q[0], on: qt.includes(q[0]), icon: q[3], color: QC[q[0]], label: q[1], sub: q[2] })), 'اختر نوع واحد على الأقل، وتنسحب الأسئلة منها عشوائياً.') +
    sGrp('أثناء اللعب', [swRow({ k: 'shuffle', label: 'خلط الخيارات', sub: 'ترتيب الخيارات يختلف لكل طالب' }), swRow({ k: 'norep', label: 'عدم تكرار الأسئلة المجابة صح' }), optRow('show_ans', 'إظهار الإجابة الصحيحة')]),
    'settings', '', '#/t/sg/ch');
}
ACTS['qs-type'] = async t => {
  let v = (SG('qtypes') || ['curriculum', 'general', 'quick']).slice(); const k = t.dataset.k;
  if (v.includes(k)) { if (v.length === 1) return toast('اختر نوع واحد على الأقل'); v = v.filter(x => x !== k); } else v.push(k);
  t.querySelector('.ios-sw').classList.toggle('on', v.includes(k)); haptic();
  await saveSettings({ qtypes: v });
};

/* ---- results settings ---- */
function tRSet(){
  const sc = SG('scoring'), auto = SG('pts_auto'), lb = optGet('lb');
  const pe = auto ? 15 : SG('pts_e'), pm = auto ? 30 : SG('pts_m'), ph = auto ? 45 : SG('pts_h');
  const maxR = Math.round((pe + 2 * pm + ph) * (sc === 'correct' ? 1 : 1 + SG('speed_pct') / 100));
  const tbk = tbKeys();
  view('إعدادات النتائج',
    sGrp('حساب النقاط', [optRow('scoring', 'الطريقة'), swRow({ k: 'pts_auto', re: 1, label: 'تلقائي', sub: 'سهل 15 · متوسط 30 · صعب 45' }),
      numRow('pts_e', 'سهل', auto), numRow('pts_m', 'متوسط', auto), numRow('pts_h', 'صعب', auto),
      sc !== 'correct' ? numRow('speed_pct', 'مكافأة السرعة') : '', sc === 'penalty' ? numRow('pen_pct', 'خصم الخطأ') : ''],
      `أعلى درجة بجولة «متوسط» تقريباً ${maxR} نقطة. التغيير يأثر على الجولات القادمة بس.`) +
    sGrp('لوحة المتصدرين للطلبة', [optRow('lb', 'اللوحة'), lb === 'top' ? numRow('lb_n', 'عدد المتصدرين') : '',
      swRow({ k: 'lb_pts', label: 'إظهار نقاط الطلبة الآخرين' }), swRow({ k: 'lb_me', label: 'إظهار ترتيب الطالب دائماً', sub: 'حتى لو مو من الأوائل' }), optRow('names', 'الأسماء في اللوحة')]),
    'settings', '', '#/t/sg/ch');
}
const TBL = { accuracy: ['نسبة الإجابات الصحيحة', 'الأعلى نسبة إجابات صحيحة'], speed: ['السرعة', 'متوسط زمن الإجابات الصحيحة'], rounds: ['المشاركة', 'عدد الجولات الرسمية'], last: ['آخر جولة', 'نقاط آخر جولة لعبها'] };
function tbKeys(){
  let a = (T.settings || {}).tb;
  if (!Array.isArray(a) || a.length !== 4) { const f = (T.settings || {}).tiebreak || 'accuracy'; a = [f].concat(['accuracy', 'speed', 'rounds', 'last'].filter(x => x !== f)); }
  return a;
}
function tTB(){
  const a = tbKeys();
  view('عند تساوي النقاط', `<div class="set-grp tb-list">${a.map((k, i) => `<div class="set-row tb-row" data-k="${k}"${i ? ` data-act="tb-mv" data-i="${i}" data-d="-1"` : ''}><span class="tb-n">${i + 1}</span><span class="grow rl-txt"><b>${TBL[k][0]}</b><small>${TBL[k][1]}</small></span><span class="drag-h" aria-hidden="true">${ic('grip')}</span></div>`).join('')}</div>
    <div class="set-f">اسحب ☰ أو اضغط على المعيار عشان يطلع فوق. لو تساوى طالبين بالنقاط، يتقدم الأعلى في المعيار الأول، ولو تساووا فيه نروح للي بعده.</div>`, 'settings', '', '#/t/rules');
}
ACTS['tb-mv'] = async t => { const keys = tbKeys().slice(), i = Number(t.dataset.i), j = i + Number(t.dataset.d); if (j < 0 || j >= keys.length) return;
  [keys[i], keys[j]] = [keys[j], keys[i]]; await saveSettings({ tb: keys }); tTB();
  const b = document.querySelector(`.tb-row[data-k="${keys[j]}"] [data-d="${t.dataset.d}"]`) || document.querySelector(`.tb-row[data-k="${keys[j]}"] .tb-b`); if (b) b.focus(); };
(function(){
  let D = null;
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.tb-row .drag-h')) e.stopPropagation(); }, true);
  document.addEventListener('pointerdown', e => {
    const h = e.target.closest('.drag-h'); if (!h) return;
    const row = h.closest('.tb-row'), list = row.parentElement, rows = [...list.children];
    D = { row, list, rows, i0: rows.indexOf(row), y0: e.clientY, H: row.offsetHeight, to: rows.indexOf(row) };
    row.classList.add('drag'); h.setPointerCapture(e.pointerId); e.preventDefault();
  });
  document.addEventListener('pointermove', e => {
    if (!D) return;
    const dy = e.clientY - D.y0, to = Math.max(0, Math.min(D.rows.length - 1, D.i0 + Math.round(dy / D.H)));
    D.row.style.transform = `translateY(${dy}px)`;
    if (to !== D.to) haptic(); D.to = to;
    D.rows.forEach((r, i) => { if (r === D.row) return; let s = 0; if (D.i0 < to && i > D.i0 && i <= to) s = -D.H; if (D.i0 > to && i < D.i0 && i >= to) s = D.H; r.style.transform = s ? `translateY(${s}px)` : ''; });
  });
  const end = async () => {
    if (!D) return; const d = D; D = null;
    const keys = d.rows.map(r => r.dataset.k), k = keys.splice(d.i0, 1)[0]; keys.splice(d.to, 0, k);
    d.rows.forEach(r => { r.style.transform = ''; r.classList.remove('drag'); });
    if (d.to !== d.i0) { await saveSettings({ tb: keys }); tTB(); }
  };
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
})();

/* ---- students & classes ---- */
const SEC_L = ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح', 'ط', 'ي', 'ك', 'ل', 'م', 'ن', 'س'];
const secList = () => { const n = SG('sec_n'); return SG('sec_style') === 'numbers' ? Array.from({ length: n }, (_, i) => String(i + 1)) : SEC_L.slice(0, n); };
function cnameOf(stage, grade, sec, fmt){
  if (!grade) return '';
  fmt = fmt || SG('cname');
  if (stage === 'university') return 'السنة ' + UNI_Y[grade - 1] + (sec ? ' / ' + sec : '');
  const g = GRADES[grade - 1];
  if (fmt === 'short') return grade + (sec ? (/^\d/.test(sec) ? '/' + sec : sec) : '');
  if (fmt === 'long') return 'الصف ' + g + (sec ? ' - ' + sec : '');
  return g + (sec ? ' / ' + sec : '');
}
const cnameDemo = f => cnameOf('primary', 6, SG('sec_style') === 'numbers' ? '1' : 'أ', f);
function fmtStu(name, mode){
  const w = String(name || '').trim().split(/\s+/).filter(Boolean); if (w.length < 2) return name || '';
  mode = mode || SG('stu_name');
  const ini = s => s.replace(/^ال/, '').charAt(0);
  if (mode === 'first') return w[0];
  if (mode === 'first_fam') return w[0] + ' ' + ini(w[w.length - 1]) + '.';
  if (mode === 'tri') return w.slice(0, 3).join(' ');
  return w.length > 4 ? w.slice(0, 3).concat(w[w.length - 1]).join(' ') : w.join(' ');
}
/* v266 (Khalid): one «الطلاب والصفوف» page; dead/old class settings removed */
function tSSet(){
  view('الطلاب والصفوف',
    sGrp('', [optRow('stu_name', 'كيف تشوف أسماء طلابك')], 'في صفحة الصف وصفحة التحدي عندك أنت. اللي يشوفه الطلاب من «قواعد اللعب».') +
    sGrp('', [sRow({ act: 'go', attrs: 'data-h="#/t/msgtpl"', icon: 'mail', color: '#2F80ED', label: 'قوالب الرسائل', val: 'تشجيع · تقدير · توصية' }),
      sRow({ act: 'go', attrs: 'data-h="#/t/archive"', icon: 'archive', color: '#A2845E', label: 'الصفوف المؤرشفة' }),
      sRow({ act: 'go', attrs: 'data-h="#/t/hidden"', icon: 'users', color: '#8E8E93', label: 'الطلاب المحذوفين' }),
      sRow({ act: 'st-newyear', icon: 'refresh', color: '#FF9500', label: 'بدء سنة دراسية جديدة' })], '«سنة جديدة» يؤرشف كل صفوفك وتبقى نتائجها محفوظة.'),
    'settings', '', '#/t/settings');
}
async function tEntry(){
  const url = location.origin + location.pathname;
  view('رابط الدخول', `<div class="card col center entry-c"><div class="entry-qr" id="entry-qr"><div class="spin"></div></div><b dir="ltr" class="entry-u">${esc(url.replace(/^https?:\/\//, ''))}</b><p class="sub">يفتح الطالب الرابط أو يصوّر الرمز، ويدخل برمزه المكون من 6 خانات.</p>
    <div class="row"><button class="btn" data-act="st-share-students">${ic('share')} مشاركة</button><button class="btn soft" data-act="copy" data-v="${esc(url)}">${ic('layers')} نسخ</button></div></div>`, 'settings', '', '#/t/sset');
  try { await loadJs(QRJS, 'qrcode'); const el = document.getElementById('entry-qr'); if (el) el.innerHTML = qrSvg(url); } catch(e){ const el = document.getElementById('entry-qr'); if (el) el.innerHTML = ''; }
}

/* ---- appearance (this device) ---- */
const ACCENTS = [['#C8102E', 'أحمر'], ['#2F6FED', 'أزرق'], ['#1E9E5A', 'أخضر'], ['#7B4BD6', 'بنفسجي'], ['#E8710A', 'برتقالي'], ['#0F9BA8', 'فيروزي']];
const FONTS = [['s', 'صغير', .92], ['m', 'وسط', 1], ['l', 'كبير', 1.1]];
function tAppear(){
  const fs = LS.get('mc_fs') || 'm', vib = !!navigator.vibrate;
  view('المظهر',
    sGrp('الوضع', [`<div class="ap-fs">${modeSeg()}<p class="sub" style="margin-top:8px">الطلاب وشاشات اللعب تبقى داكنة. «تلقائي» يتبع إعداد جهازك.</p></div>`]) +
    sGrp('حجم الخط', [`<div class="ap-fs"><div class="ap-demo" id="ap-demo" style="font-size:${Math.round(16 * (FONTS.find(f => f[0] === fs) || FONTS[1])[2])}px">كذا بيبان الكلام في التطبيق.</div><div class="ap-sq">${FONTS.map(f => `<button type="button" class="${fs === f[0] ? 'on' : ''}" data-act="ap-fs" data-v="${f[0]}"><b style="font-size:${Math.round(22 * f[2] * f[2])}px">أ</b><span>${f[1]}</span></button>`).join('')}</div></div>`]) +
    sGrp('', [swRow({ act: 'ap-ls', k: 'mc_tsnd', on: LS.get('mc_tsnd') === '1', label: 'الأصوات', sub: 'صوت خفيف عند الضغط' })].concat(vib ? [swRow({ act: 'ap-ls', k: 'mc_vib', on: LS.get('mc_vib') === '1', label: 'الاهتزاز', sub: 'اهتزاز خفيف عند الضغط' })] : []), 'تنحفظ على هذا الجهاز بس.'),
    'settings', '', '#/t/settings');
}
ACTS['ap-mode'] = t => { LS.set('mc_mode', t.dataset.v); applyMode(); t.parentElement.querySelectorAll('.tick').forEach(x => x.classList.toggle('on', x.parentElement === t)); haptic(); };
ACTS['ap-fs'] = t => { LS.set('mc_fs', t.dataset.v); applyLook(); t.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t)); const f = FONTS.find(x => x[0] === t.dataset.v), d = document.getElementById('ap-demo'); if (d && f) d.style.fontSize = Math.round(16 * f[2]) + 'px'; haptic(); };
ACTS['ap-ac'] = t => { LS.set('mc_accent', t.dataset.v); applyLook(); t.parentElement.querySelectorAll('.ac-dot').forEach(b => b.classList.toggle('on', b === t)); haptic(); };
ACTS['ap-ls'] = t => { const on = !t.querySelector('.ios-sw').classList.contains('on'); LS.set(t.dataset.k, on ? '1' : '0'); t.querySelector('.ios-sw').classList.toggle('on', on); haptic(); if (on && t.dataset.k === 'mc_tsnd') tapSound(); };
function applyLook(){
  const wide = document.body.classList.contains('wide');
  const f = FONTS.find(x => x[0] === (LS.get('mc_fs') || 'm')) || FONTS[1];
  document.documentElement.style.zoom = wide && f[2] !== 1 ? f[2] : '';
  const ac = LS.get('mc_accent');
  if (false && wide && ac) { /* fixed brand colour, no picker */ document.body.style.setProperty('--primary', ac); document.body.style.setProperty('--primary-dark', ac); }
  else { document.body.style.removeProperty('--primary'); document.body.style.removeProperty('--primary-dark'); }
}
let _actx = null;
function tapSound(){ try { _actx = _actx || new (window.AudioContext || window.webkitAudioContext)(); const o = _actx.createOscillator(), g = _actx.createGain(); o.frequency.value = 1400; g.gain.setValueAtTime(.05, _actx.currentTime); g.gain.exponentialRampToValueAtTime(.0001, _actx.currentTime + .05); o.connect(g).connect(_actx.destination); o.start(); o.stop(_actx.currentTime + .06); } catch(e){} }
document.addEventListener('click', e => { if (!document.body.classList.contains('wide')) return; if (!e.target.closest('button,a,[data-act]')) return; if (LS.get('mc_tsnd') === '1') tapSound(); haptic(); }, true);

/* ---- export / archive ---- */
const EX = { scope: 'all', cls: '', comp: '', fmt: 'xlsx' };
async function tExport(){
  const [c, k] = await Promise.all([sb.from('classes').select('id,name,archived').order('created_at'), sb.from('competitions').select('id,group_id,class_id,title,status').order('created_at', { ascending: false })]);
  if (c.error) throw c.error;
  EX.classes = c.data; EX.comps = [];
  const seen = new Set(); (k.data || []).forEach(x => { if (!seen.has(x.group_id)) { seen.add(x.group_id); EX.comps.push(x); } });
  if ((EX.scope === 'cls' && !c.data.length) || (EX.scope === 'comp' && !EX.comps.length)) EX.scope = 'all';
  const radio = (v, label, extra, off) => `<button class="set-row radio" data-act="ex-scope" data-v="${v}" ${off ? 'disabled aria-disabled="true"' : ''}><span class="grow">${label}${off ? `<small class="sub" style="display:block">${off}</small>` : ''}</span><span class="tick ${EX.scope === v ? 'on' : ''}">${ic('check')}</span></button>${EX.scope === v && extra ? extra : ''}`;
  const sel = (id, list, val, lab) => `<label class="set-row"><span class="grow muted">${lab}</span><select class="ex-sel" id="${id}">${list.map(x => `<option value="${x.id}" ${val === x.id ? 'selected' : ''}>${esc(x.name || x.title)}</option>`).join('')}</select></label>`;
  view('تصدير البيانات',
    sGrp('ماذا تصدّر؟', [radio('all', 'كل البيانات'), radio('cls', 'صف معين', c.data.length ? sel('ex-cls', c.data, EX.cls, 'الصف') : '', c.data.length ? '' : 'لا توجد صفوف بعد'), radio('comp', 'تحدي معيّن', EX.comps.length ? sel('ex-comp', EX.comps, EX.comp, 'التحدي') : '', EX.comps.length ? '' : 'ما فيه تحديات للحين')]) +
    sGrp('الصيغة', [`<div class="set-row"><div class="tabs grow">${[['xlsx', 'Excel'], ['pdf', 'PDF']].map(f => `<button type="button" class="${EX.fmt === f[0] ? 'on' : ''}" data-act="ex-fmt" data-v="${f[0]}">${f[1]}</button>`).join('')}</div></div>`], 'PDF يفتح نافذة الطباعة، واختر «حفظ PDF».') +
    `<button class="btn" data-act="ex-go">${ic('download')} تصدير</button>`, 'settings', '', '#/t/sg/app');
}
ACTS['ex-scope'] = t => { EX.scope = t.dataset.v; rerender(); };
ACTS['ex-fmt'] = t => { EX.fmt = t.dataset.v; t.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t)); };
ACTS['ex-go'] = async () => {
  const cs = document.getElementById('ex-cls'), ks = document.getElementById('ex-comp'); if (cs) EX.cls = cs.value; if (ks) EX.comp = ks.value;
  let classes = EX.classes.filter(c => !c.archived), title = 'كل البيانات';
  if (EX.scope === 'cls') { classes = EX.classes.filter(c => c.id === (EX.cls || (EX.classes[0] || {}).id)); title = (classes[0] || {}).name || ''; }
  if (EX.scope === 'comp') { const k = EX.comps.find(x => x.id === (EX.comp || (EX.comps[0] || {}).id)); if (!k) return toast('ما فيه تحديات'); const { data } = await sb.from('competitions').select('class_id').eq('group_id', k.group_id); const ids = new Set((data || []).map(x => x.class_id)); classes = EX.classes.filter(c => ids.has(c.id)); title = k.title; }
  if (!classes.length) return toast('ما فيه صفوف للتصدير');
  toast('جارٍ تجهيز الملف...');
  try {
    const s = await sb.from('students').select('*').in('class_id', classes.map(c => c.id)).order('created_at'); if (s.error) throw s.error;
    const res = await Promise.all(classes.map(x => rpc('teacher_class_results', { p_class: x.id }).catch(() => [])));
    const byId = {}; classes.forEach(x => byId[x.id] = x.name);
    const stu = [['الصف', 'الاسم', 'رقم الطالب', 'الرمز']].concat(s.data.map(x => [byId[x.class_id], x.name, x.student_no, x.code]));
    const rs = [['الصف', 'الاسم', 'رقم الطالب', 'النقاط', 'الجولات', 'الصحيحة']].concat(res.flatMap((r, i) => r.slice().sort((a, b) => b.pts - a.pts).map(x => [classes[i].name, x.name, x.student_no, x.pts, x.rounds, x.correct])));
    if (EX.fmt === 'pdf') return printTables(title, [['النتائج', rs], ['الطلبة', stu.map(r => r.slice(0, 3))]]);
    await XL();
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(stu), 'الطلبة');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rs), 'النتائج');
    XLSX.writeFile(wb, 'تحدي-الدقيقة-' + title.replace(/[\\\/?*\[\]:]/g, '-').slice(0, 40) + '.xlsx');
  } catch(e){ toast(errMsg(e)); }
};
function printTables(title, tables){
  let pa = document.getElementById('print-area'); if (!pa) { pa = document.createElement('div'); pa.id = 'print-area'; document.body.appendChild(pa); }
  pa.innerHTML = `<div class="pt-doc"><h2>تحدي الستين · ${esc(title)}</h2>${tables.map(t => `<h3>${esc(t[0])}</h3><table class="pt"><thead><tr>${t[1][0].map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t[1].slice(1).map(r => `<tr>${r.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`).join('')}</div>`;
  setTimeout(() => window.print(), 50);
}
async function tArchive(){
  const { data, error } = await sb.from('classes').select('id,name').eq('archived', true).order('created_at'); if (error) throw error;
  view('الصفوف المؤرشفة', data.length ? sGrp('', data.map(c => `<div class="set-row"><span class="grow">${esc(c.name)}</span><button class="btn sm soft" data-act="ar-restore" data-id="${c.id}">استرجاع</button></div>`), 'الصفوف المؤرشفة ما تظهر بالقوائم، وبياناتها محفوظة.')
    : `<div class="cl-empty sm"><b>ما فيه صفوف مؤرشفة</b><small>تقدر تؤرشف صف من قائمة الصفوف، أو تبدأ سنة جديدة من الإعدادات.</small></div>`, 'settings', '', '#/t/sset');
}
ACTS['ar-restore'] = async t => { const { error } = await sb.from('classes').update({ archived: false }).eq('id', t.dataset.id); if (error) return toast(errMsg(error)); toast('تم الاسترجاع'); rerender(); };

/* ---- messages: templates + sending ---- */
const MSG_K = { encourage: ['تشجيع', '#2F80ED', '💪'], praise: ['تقدير', '#E0A100', '🌟'], advice: ['توصية', '#1FA971', '💡'] };
const MSG_DEF = {
  encourage: ['يا {الاسم}، أنت قادر على الأفضل! جرّب جولة اليوم وخلّنا نشوف إبداعك 💪', 'بداية حلوة يا {الاسم}، استمر وكل يوم بتتحسن أكثر'],
  praise: ['أحسنت يا {الاسم}! جمعت {النقاط} نقطة وترتيبك {الترتيب} في الصف 🌟', 'فخور فيك يا {الاسم}، أداؤك مميز في التحدي 👏'],
  advice: ['يا {الاسم}، راجع أخطاءك من «تدرّب على أخطائك» قبل الجولة القادمة', 'يا {الاسم}، اقرأ السؤال كامل قبل ما تختار، الدقة أهم من السرعة']
};
const tplList = k => (((T.settings || {}).msg_tpl || {})[k]) || MSG_DEF[k];
const fillTpl = (s, st) => s.replace(/\{الاسم\}/g, fmtStu(st.name, 'first')).replace(/\{النقاط\}/g, st.pts != null ? st.pts : 0).replace(/\{الترتيب\}/g, st.rank || '—').replace(/\{الصف\}/g, st.cls || '');
function tMsgTpl(){
  view('قوالب الرسائل', Object.keys(MSG_K).map(k => sGrp(MSG_K[k][2] + ' ' + MSG_K[k][0], tplList(k).map((s, i) => sRow({ act: 'mt-edit', attrs: `data-k="${k}" data-i="${i}"`, label: `<span class="mt-txt">${esc(s)}</span>` }))
      .concat(`<button class="set-row" data-act="mt-edit" data-k="${k}" data-i="-1"><span class="set-ic" style="background:#34C759">${ic('plus')}</span><span class="grow" style="color:var(--primary)">إضافة قالب</span></button>`))).join('') +
    sGrp('تلقائي', [swRow({ k: 'msg_auto', label: 'تقدير تلقائي للثلاثة الأوائل', sub: 'يوصلهم أول قالب تقدير لما يخلص التحدي' })],
      'تقدر تستخدم بالقوالب: {الاسم} و{النقاط} و{الترتيب} و{الصف}، وتتعبى تلقائياً لكل طالب.'), 'settings', '', '#/t/sset');
}
ACTS['mt-edit'] = t => {
  const k = t.dataset.k, i = Number(t.dataset.i), s = i >= 0 ? tplList(k)[i] : '';
  modal(`<h3>${i >= 0 ? 'تعديل قالب' : 'قالب جديد'} · ${MSG_K[k][0]}</h3><form class="col" data-form="mt-save" data-k="${k}" data-i="${i}"><textarea class="input" name="b" rows="4" maxlength="500" required>${esc(s)}</textarea>
    <div class="lv-chips">${['{الاسم}', '{النقاط}', '{الترتيب}', '{الصف}'].map(x => `<button type="button" data-act="mt-ins" data-v="${x}">${x}</button>`).join('')}</div>
    <button class="btn" type="submit">حفظ</button>${i >= 0 ? `<button type="button" class="btn soft dng-t" data-act="mt-del" data-k="${k}" data-i="${i}">${ic('trash')} حذف القالب</button>` : ''}</form>`);
};
ACTS['mt-ins'] = t => { const ta = t.closest('form').querySelector('textarea'), p = ta.selectionStart || ta.value.length; ta.value = ta.value.slice(0, p) + t.dataset.v + ta.value.slice(p); ta.focus(); };
async function saveTpl(k, list){ const all = Object.assign({}, (T.settings || {}).msg_tpl || {}); all[k] = list; await saveSettings({ msg_tpl: all }); }
ACTS['mt-save'] = async f => { const k = f.dataset.k, i = Number(f.dataset.i), l = tplList(k).slice(), v = f.b.value.trim(); if (!v) return; if (i >= 0) l[i] = v; else l.push(v); await saveTpl(k, l); closeModals(); rerender(); };
ACTS['mt-del'] = async t => { const k = t.dataset.k, l = tplList(k).slice(), i = Number(t.dataset.i);
  if (!await ask('سيُحذف هذا القالب من رسائلك الجاهزة. الرسائل المرسلة سابقاً لا تتأثر.', { title: 'حذف القالب؟', ok: 'حذف', danger: true, safe: true })) return;
  l.splice(i, 1);
  try { await saveTpl(k, l); } catch(e){ return toast('تعذّر حذف القالب. حاول مجدداً'); }
  closeModals(); rerender(); toast('تم حذف القالب'); };
const MS = { to: [], kind: 'encourage', i: 0 };
function msgSend(students){
  if (!students.length) return toast('حدد طالب واحد على الأقل');
  Object.assign(MS, { to: students, kind: MS.kind || 'encourage', i: -1, draft: '', dirty: false }); closeModals(); modal(msgHtml());
}
/* recipients and text first; ready-made templates are optional and never wipe a typed draft silently */
function msgHtml(){
  const one = MS.to.length === 1, l = tplList(MS.kind);
  const names = MS.to.slice(0, 4).map(x => esc(fmtStu(x.name))).join('، ') + (MS.to.length > 4 ? ` و${MS.to.length - 4} آخرين` : '');
  return `<div class="msg-s"><h3>${ic('mail')} رسالة للطلبة</h3>
    <div class="ms-to"><span class="sub">إلى:</span> <b>${names}</b></div>
    <form class="col" data-form="ms-send"><label class="sr-only" for="ms-b">نص الرسالة</label><textarea class="input" id="ms-b" name="b" rows="4" maxlength="600" required placeholder="اكتب رسالتك…">${esc(MS.draft)}</textarea>
    ${one ? '' : '<small class="sub">{الاسم} و{النقاط} و{الترتيب} تتعبى لكل طالب.</small>'}
    <div class="tabs">${Object.keys(MSG_K).map(k => `<button type="button" class="${MS.kind === k ? 'on' : ''}" data-act="ms-kind" data-v="${k}">${MSG_K[k][2]} ${MSG_K[k][0]}</button>`).join('')}</div>
    <details class="ms-ready"${MS.draft ? '' : ' open'}><summary>استخدم رسالة جاهزة</summary><div class="ms-tpls">${l.map((s, i) => `<button type="button" class="ms-tpl${MS.i === i ? ' on' : ''}" data-act="ms-tpl" data-i="${i}">${esc(one ? fillTpl(s, MS.to[0]) : s)}</button>`).join('') || '<p class="sub">لا توجد رسائل جاهزة لهذا النوع.</p>'}</div></details>
    <button class="btn" type="submit">${ic('send')} إرسال${one ? '' : ' إلى ' + MS.to.length}</button></form></div>`;
}
document.addEventListener('input', e => { if (e.target.id === 'ms-b') { MS.draft = e.target.value; MS.dirty = true; } });
function msRerender(){ const m = document.querySelector('.msg-s'); if (m) m.outerHTML = msgHtml(); }
ACTS['ms-kind'] = t => { MS.kind = t.dataset.v; MS.i = -1; msRerender(); };
ACTS['ms-tpl'] = async t => {
  const i = Number(t.dataset.i), tpl = tplList(MS.kind)[i] || '', txt = MS.to.length === 1 ? fillTpl(tpl, MS.to[0]) : tpl;
  if (MS.dirty && MS.draft.trim() && MS.draft !== txt && !await ask('سيُستبدل النص الذي كتبته بالرسالة الجاهزة.', { title: 'استبدال المسودة؟', ok: 'استبدال', cancel: 'إبقاء نصي', danger: false, safe: true })) return;
  MS.i = i; MS.draft = txt; MS.dirty = false; msRerender();
};
ACTS['ms-send'] = async f => {
  const b = f.b.value.trim(); if (!b) return;
  const rows = MS.to.map(s => ({ student_id: s.id, kind: MS.kind, body: MS.to.length === 1 ? b : fillTpl(b, s) }));
  const btn = f.querySelector('button[type=submit]'); if (btn.disabled) return; const lbl = btn.innerHTML; btn.disabled = true; btn.textContent = 'جارٍ الإرسال…';
  const { error } = await sb.from('messages').insert(rows); btn.disabled = false; btn.innerHTML = lbl;
  if (error) return toast(/relation|does not exist|schema cache/i.test(error.message || '') ? 'ميزة الرسائل غير مفعّلة بعد. تواصل مع الدعم' : 'تعذّر الإرسال، تأكد من الاتصال وحاول مجدداً. نصك محفوظ.');
  MS.draft = ''; closeModals(); if (location.hash.indexOf('#/t/ch/') === 0) { CL.chMsg = null; chRe(); }
  toast(MS.to.length === 1 ? 'أُرسلت الرسالة ✓ تظهر للطالب في جرس الرسائل' : `أُرسلت إلى ${MS.to.length} طالب/ـة ✓ تظهر لهم في جرس الرسائل`);
};
async function autoPraise(classId, compId, rows){
  try {
    if (!SG('msg_auto') || !compId) return;
    const done = (T.settings || {}).msg_done || []; if (done.includes(compId)) return;
    const top = rows.filter(r => r.pts > 0 && r.id).sort((a, b) => (a.r || 99) - (b.r || 99) || b.pts - a.pts).slice(0, 3);
    if (!top.length) return;
    const tpl = tplList('praise')[0] || MSG_DEF.praise[0];
    const { error } = await sb.from('messages').insert(top.map((r, i) => ({ student_id: r.id, kind: 'praise', body: fillTpl(tpl, { name: r.name, pts: r.pts, rank: r.r || i + 1, cls: r.cls }) })));
    if (error) return;
    await saveSettings({ msg_done: done.concat(compId).slice(-200) }); toast('وصل التقدير للثلاثة الأوائل 🌟');
  } catch(e){}
}

/* ---- settings ---- */
function avatarHtml(cls){
  const ini = (T.name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join(' ');
  return T.avatar ? `<img class="avatar av-img ${cls || ''}" src="${T.avatar}" alt="">` : `<div class="avatar ${cls || ''}">${esc(ini)}</div>`;
}
function profileSheet(){
  modal(`<div class="prof">
    <button class="prof-av" data-act="av-menu" aria-label="تغيير الصورة">${avatarHtml('prof-big')}<span class="prof-cam">${ic('edit')}</span></button>
    <button class="link" data-act="av-menu">${T.avatar ? 'تعديل الصورة' : 'إضافة صورة'}</button>
    <form class="col" data-form="t-save-name" style="width:100%"><div class="set-grp">
      <label class="set-row"><span class="grow" style="flex:0 0 auto;color:var(--muted)">الاسم</span><input class="prof-in" name="name" value="${esc(T.name)}" required maxlength="60"></label>
      <div class="set-row"><span style="color:var(--muted)">البريد</span><span class="grow" dir="ltr" style="text-align:left;color:var(--muted)">${esc(T.user.email || '')}</span></div></div>
      <button class="btn" type="submit">حفظ الاسم</button></form>
    <div class="set-grp" style="width:100%"><button class="set-row" data-act="st-pass"><span class="set-ic" style="background:#8E8E93">${ic('gear')}</span><span class="grow">تغيير كلمة المرور</span><span class="set-chev">${ic('back')}</span></button></div>
    <input type="file" id="av-file" accept="image/*" class="hide" data-change="av-chosen"></div>`);
}
ACTS['st-profile'] = () => go('#/t/account');
/* profile icon menu (every teacher screen) */
/* v484 (Khalid: «نافذة تحت الأيقونة» not a bottom sheet): small menu that drops from the avatar */
const tmClose = () => document.querySelectorAll('.tm-pop-back').forEach(e => e.remove());
ACTS['t-menu'] = t => {
  if (document.querySelector('.tm-pop-back')) return tmClose();
  TRP.h = location.hash; TRP.title = ($app.querySelector(':scope > .t-top .t-title') || {}).textContent || '';
  const b = (t && t.getBoundingClientRect) ? t.getBoundingClientRect() : { bottom: 70, left: 16 };
  const el = document.createElement('div'); el.className = 'tm-pop-back';
  el.innerHTML = `<div class="tm-pop" role="menu" style="top:${Math.round(b.bottom + 10)}px;left:${Math.max(12, Math.round(b.left))}px">
    <button class="tm-p-h" role="menuitem" data-act="tm-go" data-a="${profMiss().length ? 'ac-open' : 'st-profile'}">${avatarHtml('big-av')}<span class="grow"><b>${esc(T.name)}</b><small>حسابي${profMiss().length ? ' · <u class="tm-miss">ملفك ناقص</u>' : ''}</small></span><i>‹</i></button>
    ${ADM.st && ADM.st.is && !ADM.st.act ? `<div class="tm-sw"><button class="tm-p-r${admMode() ? '' : ' on'}" role="menuitem" data-act="tm-go" data-a="tm-to-t"><span>${ic('user')}</span><span class="grow">حسابي (معلم)</span>${admMode() ? '' : '<i class="tm-ok">✓</i>'}</button><button class="tm-p-r${admMode() ? ' on' : ''}" role="menuitem" data-act="tm-go" data-a="tm-to-a"><span>${ic('check')}</span><span class="grow">لوحة المشرف</span>${admMode() ? '<i class="tm-ok">✓</i>' : ''}</button></div>` : ''}
    <button class="tm-p-r" role="menuitem" data-act="tm-go" data-a="tm-settings"><span>${ic('gear')}</span>الإعدادات</button>
    <button class="tm-p-r" role="menuitem" data-act="tm-go" data-a="t-rep"><span>${ic('flag')}</span>فيه مشكلة؟ بلّغنا</button>
    <button class="tm-p-r dng" role="menuitem" data-act="tm-go" data-a="st-logout-ask"><span>${ic('logout')}</span>تسجيل الخروج</button></div>`;
  el.addEventListener('click', e => { if (e.target === el) tmClose(); });
  document.body.appendChild(el); haptic();
};
window.addEventListener('hashchange', tmClose);
/* v615 (Khalid 👍): account switcher in the avatar menu (teacher ⇄ admin), replaces «رجوع لحسابي» in admin «المزيد» */
ACTS['tm-to-t'] = () => { if (admMode()) go('#/t/home'); };
ACTS['tm-to-a'] = () => { if (!admMode()) go('#/t/admin'); };
ACTS['tm-go'] = t => { const a = t.dataset.a; tmClose(); closeModals(); setTimeout(() => ACTS[a](t), 30); };
ACTS['tm-settings'] = () => go('#/t/settings');
ACTS['go-qset'] = () => go('#/t/qset');
ACTS['go-rset'] = () => go('#/t/rset');
ACTS['rs-pick'] = async t => {
  await saveSettings({ [t.dataset.k]: t.dataset.v });
  t.parentElement.querySelectorAll('.tick').forEach(x => x.classList.toggle('on', x.parentElement === t));
};
/* ---- question settings: curricula library + defaults ---- */
const STAGE_AR = { primary: 'ابتدائي', middle: 'متوسط', secondary: 'ثانوي', university: 'جامعة' };
const STAGE_GRADES = { primary: [1, 2, 3, 4, 5], middle: [6, 7, 8, 9], secondary: [10, 11, 12], university: [1, 2, 3, 4] };
const DIFF = [['beginner', 'مبتدئ', '2 سهل · 2 متوسط'], ['normal', 'متوسط', '1 سهل · 2 متوسط · 1 صعب'], ['advanced', 'متقدم', '2 متوسط · 2 صعب'], ['adaptive', 'حسب مستوى الطالب', 'تتغير الأسئلة حسب أداء كل طالب']];
const CU = { list: [], loaded: false, form: null };
async function loadCurricula(force){
  if (CU.loaded && !force) return CU.list;
  const { data, error } = await sb.from('curricula').select('*').order('stage').order('grade').order('subject');
  if (error) throw error; CU.list = data; CU.loaded = true; return data;
}
function cuName(c){ if (!c) return ''; const g = c.grade ? (c.stage === 'university' ? ' · السنة ' + c.grade : ' · الصف ' + c.grade) : ''; return `${c.subject} · ${STAGE_AR[c.stage]}${g}${c.title ? ' · ' + c.title : ''}`; }
function cuOptions(sel, emptyLabel){
  const subs = [...new Set(CU.list.map(c => c.subject))];
  return `<option value="">${emptyLabel || 'بدون منهج محدد'}</option>` + subs.map(s => `<optgroup label="${esc(s)}">${CU.list.filter(c => c.subject === s).map(c => `<option value="${c.id}" ${sel === c.id ? 'selected' : ''}>${STAGE_AR[c.stage]} · ${gradeAr(c)}${c.title ? ' · ' + esc(c.title) : ''}${c.owner_id ? '' : ' (عام)'}</option>`).join('')}</optgroup>`).join(''); }
function SUBJ_COLOR(s){ const m = { 'اللغة العربية': '#C8102E', 'الرياضيات': '#2F80ED', 'العلوم': '#14A89B', 'التربية الإسلامية': '#1FA971', 'اللغة الإنجليزية': '#9B51E0', 'الاجتماعيات': '#F2994A', 'الحاسوب': '#5856D6' }; return m[s] || '#8E8E93'; }
async function saveSettings(patch){
  T.settings = Object.assign({}, T.settings || {}, patch); pmSync();
  const { error } = await sb.from('teachers').update({ settings: T.settings }).eq('id', T.user.id);
  if (error) toast(errMsg(error));
}
function cuForm(c){
  c = c || { subject: '', stage: 'primary', grade: null, title: '' }; CU.form = { stage: c.stage, grade: c.grade, subject: c.subject };
  const subjOpts = SUBJECTS.filter(s => s !== 'عام' && s !== 'أخرى');
  const custom = c.subject && !subjOpts.includes(c.subject);
  if (CU.fromQ && !c.id) return modal(cuNewQ(subjOpts));
  modal(`<h3>${c.id ? 'تعديل منهج' : CU.fromQ ? 'مادة جديدة' : 'منهج جديد'}</h3><form class="col" data-form="cu-save" data-id="${c.id || ''}">
    <div class="field"><label>المادة</label><div class="lv-chips wrap">${subjOpts.map(s => `<button type="button" class="${c.subject === s ? 'on' : ''}" data-act="cu-subj" data-v="${s}">${s}</button>`).join('')}<button type="button" class="${custom ? 'on' : ''}" data-act="cu-subj" data-v="">أخرى…</button></div>
      <input class="input ${custom ? '' : 'hide'}" id="cu-custom" name="custom" placeholder="اسم المادة" value="${custom ? esc(c.subject) : ''}" maxlength="60"></div>
    <div class="field"><label>المرحلة</label><div class="tabs" id="cu-stage">${Object.keys(STAGE_AR).map(k => `<button type="button" class="${c.stage === k ? 'on' : ''}" data-act="cu-stage" data-v="${k}">${STAGE_AR[k]}</button>`).join('')}</div></div>
    <div class="field"><label>${c.stage === 'university' ? 'السنة' : 'الصف'}</label><div class="lv-chips wrap" id="cu-grade">${cuGrades(c.stage, c.grade)}</div></div>
    <div class="field${CU.fromQ ? ' hide' : ''}"><label for="cu-t">الوحدة أو العنوان (اختياري)</label><input class="input" id="cu-t" name="title" value="${esc(c.title || '')}" maxlength="80" placeholder="مثال: الوحدة الثالثة - الكسور"></div>
    <button class="btn" type="submit">حفظ</button>
    ${c.id ? `<button type="button" class="btn danger" data-act="cu-del" data-id="${c.id}">${ic('trash')} حذف المنهج</button>` : ''}</form>`);
}
function cuGrades(stage, sel){ return `<button type="button" class="${!sel ? 'on' : ''}" data-act="cu-grade" data-v="">الكل</button>` + STAGE_GRADES[stage].map(g => `<button type="button" class="${sel === g ? 'on' : ''}" data-act="cu-grade" data-v="${g}">${g}</button>`).join(''); }
ACTS['cu-add'] = () => { CU.fromQ = false; cuForm(); };
ACTS['q5-empty'] = t => { CU.preS = t.dataset.s; ACTS['q5-newsubj'](); };
ACTS['q5-newsubj'] = async () => { const r = await sb.from('classes').select('name,stage,archived'); CU.cls = (r.data || []).filter(c => !c.archived); CU.fromQ = true; cuForm(); };
// v145: «مادة جديدة» from the questions page shows only the teacher's subjects and the grades of his classes
function cuClassGrades(){
  const out = [], seen = new Set();
  (CU.cls || []).forEach(c => {
    const n = String(c.name || ''); let g = null;
    for (let i = GRADES.length - 1; i >= 0 && g == null; i--) if (n.includes(GRADES[i].replace(/^ال/, ''))) g = i + 1;
    if (g == null) { const d = n.replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).match(/\d+/); if (d) g = +d[0]; }
    const st = c.stage || 'primary', k = st + '|' + (g || ''); if (seen.has(k)) return; seen.add(k);
    out.push({ st, g, lb: g && GRADES[g - 1] ? 'الصف ' + GRADES[g - 1] : c.name });
  });
  return out.sort((a, b) => (a.g || 0) - (b.g || 0));
}
function cuNewQ(subjOpts){
  const mine = mySubjects().filter(x => subjOpts.includes(x)), gs = cuClassGrades();
  if (gs[0]) Object.assign(CU.form, { stage: gs[0].st, grade: gs[0].g }); if (mine.length === 1) CU.form.subject = mine[0];
  const pre = CU.preS && subjOpts.includes(CU.preS) ? CU.preS : ''; CU.preS = null; if (pre) CU.form.subject = pre;
  const chip = (s, on) => `<button type="button" class="${on ? 'on' : ''}" data-act="cu-subj" data-v="${s}">${s}</button>`;
  const subj = mine.length ? mine.map(s => chip(s, CU.form.subject === s)).join('') + `<button type="button" class="cu-more" data-act="cu-more">غيرها…</button><span class="cu-rest hide">${subjOpts.filter(s => !mine.includes(s)).map(s => chip(s)).join('')}${chip('').replace('></button>', '>أخرى…</button>')}</span>` : subjOpts.map(s => chip(s)).join('') + chip('').replace('></button>', '>أخرى…</button>');
  return `<h3>${pre ? esc(pre) : 'مادة جديدة'}</h3>${pre ? '<p class="p3-note" style="text-align:start">ما فيها أسئلة جاهزة بعد. اختر الصف واضغط حفظ، وبعدها تضيف دروسك وأسئلتك.</p>' : ''}<form class="col" data-form="cu-save" data-id="">
    <div class="field"><label>المادة</label><div class="lv-chips wrap">${subj}</div><input class="input hide" id="cu-custom" name="custom" placeholder="اسم المادة" maxlength="60"></div>
    <div class="field"><label>الصف</label>${gs.length ? `<div class="lv-chips wrap">${gs.map((x, i) => `<button type="button" class="${i ? '' : 'on'}" data-act="cu-cg" data-s="${x.st}" data-g="${x.g || ''}">${esc(x.lb)}</button>`).join('')}<button type="button" data-act="t-add-class">＋ صف جديد</button></div>` : `<p class="p3-note">ما عندك صفوف للحين. ضيف صفك أول، وبعدها ارجع هني.</p><button type="button" class="btn soft" data-act="t-add-class">＋ ضيف صف</button>`}</div>
    <input type="hidden" name="title" value="">
    ${gs.length ? '<button class="btn" type="submit">حفظ</button>' : ''}</form>`;
}
ACTS['cu-more'] = t => { t.classList.add('hide'); t.parentElement.querySelector('.cu-rest').classList.remove('hide'); };
ACTS['cu-cg'] = t => { CU.form.stage = t.dataset.s; CU.form.grade = t.dataset.g ? +t.dataset.g : null; t.parentElement.querySelectorAll('[data-act=cu-cg]').forEach(b => b.classList.toggle('on', b === t)); };
ACTS['cu-open'] = t => { const c = CU.list.find(x => x.id === t.dataset.id); if (!c) return; if (!c.owner_id) return toast('هذا منهج عام، تقدر تستخدمه في التحديات'); cuForm(c); };
ACTS['cu-subj'] = t => { CU.form.subject = t.dataset.v; t.closest('.lv-chips').querySelectorAll('[data-act=cu-subj]').forEach(b => b.classList.toggle('on', b === t)); document.getElementById('cu-custom').classList.toggle('hide', t.dataset.v !== ''); if (!t.dataset.v) document.getElementById('cu-custom').focus(); };
ACTS['cu-stage'] = t => { CU.form.stage = t.dataset.v; CU.form.grade = null; t.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t)); document.getElementById('cu-grade').innerHTML = cuGrades(t.dataset.v, null); };
ACTS['cu-grade'] = t => { CU.form.grade = t.dataset.v ? Number(t.dataset.v) : null; t.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t)); };
ACTS['cu-save'] = async f => {
  const subject = (CU.form.subject || f.custom.value || '').trim();
  if (!subject) return toast('اختر المادة');
  const row = { subject, stage: CU.form.stage, grade: CU.form.grade, title: f.title.value.trim() || null };
  if (CU.fromQ && !f.dataset.id) { const ex = CU.list.find(k => k.subject === subject && k.stage === row.stage && (k.grade || null) === (row.grade || null) && (!k.owner_id || k.owner_id === T.user.id)); if (ex) { closeModals(); CU.fromQ = false; QS.newCu = ex.id; QS.subjCu = ex.id; QS.ed4 = true; await tQuestions(); QS.subjCu = ex.id; return q4SubjSheet(subject); } }
  const r = f.dataset.id ? await sb.from('curricula').update(row).eq('id', f.dataset.id) : await sb.from('curricula').insert(Object.assign({ owner_id: T.user.id }, row));
  if (r.error) return toast(errMsg(r.error));
  closeModals(); toast('تم الحفظ');
  if (CU.fromQ && !f.dataset.id) { CU.fromQ = false; await tQuestions(); QS.subjCu = null; QS.ed4 = true; const nc = CU.list.find(k => k.owner_id === T.user.id && k.subject === subject && k.stage === row.stage && (k.grade || null) === (row.grade || null)); QS.newCu = nc && nc.id; const x = q4Subjects().find(y => y.s === subject); if (x) { const c = x.cus.find(k => k.owner_id && k.stage === row.stage && (k.grade || null) === (row.grade || null)); QS.subjCu = c ? c.id : null; q4SubjSheet(subject); } return; }
  CU.fromQ = false; await tQSet();
};
ACTS['cu-del'] = async t => {
  if (!await ask('حذف المنهج؟ تبقى أسئلته موجودة لكن بدون منهج.')) return;
  const { error } = await sb.from('curricula').delete().eq('id', t.dataset.id);
  if (error) return toast(errMsg(error)); closeModals(); await tQSet();
};
ACTS['st-mode'] = () => modal(`<h3>المظهر</h3>${modeSeg()}<p class="sub" style="margin-top:10px">«تلقائي» يتبع إعداد جهازك.</p>`);
function avFile(){ let i = document.getElementById('av-file'); if (!i) { i = document.createElement('input'); i.type = 'file'; i.id = 'av-file'; i.accept = 'image/*'; i.className = 'hide'; i.dataset.change = 'av-chosen'; document.body.appendChild(i); } i.value = ''; return i; }
ACTS['av-menu'] = () => {
  if (!T.avatar) return avFile().click();
  sheet('صورة الملف', [
    { act: 'av-pick', icon: 'upload', label: 'اختيار صورة جديدة' },
    { act: 'av-recrop', icon: 'edit', label: 'قص الصورة الحالية' },
    null,
    { act: 'av-del', icon: 'trash', label: 'حذف الصورة', danger: true }
  ]);
};
ACTS['av-pick'] = () => { closeModals(); avFile().click(); };
ACTS['av-recrop'] = () => { closeModals(); cropper(T.avatar); };
ACTS['av-del'] = async () => {
  if (!await ask('حذف صورة الملف؟')) return;
  const { error } = await sb.from('teachers').update({ avatar_url: null }).eq('id', T.user.id);
  if (error) return toast(errMsg(error));
  T.avatar = ''; closeModals(); rerender(); toast('تم حذف الصورة');
};
ACTS['av-chosen'] = t => {
  const f = t.files && t.files[0]; if (!f) return;
  const r = new FileReader(); r.onload = () => { closeModals(); cropper(r.result); }; r.readAsDataURL(f);
};
/* circular cropper: drag to move, pinch or slider to zoom */
function cropper(src){
  const V = 280;
  modal(`<h3 class="center">قص الصورة</h3><div class="crop-wrap"><div class="crop" id="crop"><img id="crop-img" src="${src}" alt="" draggable="false"></div></div>
    <input type="range" id="crop-z" min="1" max="4" step="0.01" value="1" class="crop-z" aria-label="تكبير">
    <div class="row"><button class="btn soft" data-act="close-modal">إلغاء</button><button class="btn" data-act="crop-save">حفظ</button></div>`);
  const img = document.getElementById('crop-img'), box = document.getElementById('crop'), zr = document.getElementById('crop-z');
  const C = { s: 1, base: 1, x: 0, y: 0 };
  const apply = () => {
    const w = img.naturalWidth * C.base * C.s, h = img.naturalHeight * C.base * C.s;
    C.x = Math.min(0, Math.max(V - w, C.x)); C.y = Math.min(0, Math.max(V - h, C.y));
    img.style.width = w + 'px'; img.style.height = h + 'px'; img.style.transform = `translate(${C.x}px,${C.y}px)`;
  };
  const zoomTo = (s, cx, cy) => {
    const old = C.s; s = Math.max(1, Math.min(4, s));
    C.x = cx - (cx - C.x) * s / old; C.y = cy - (cy - C.y) * s / old; C.s = s; zr.value = s; apply();
  };
  img.onload = () => {
    C.base = V / Math.min(img.naturalWidth, img.naturalHeight);
    C.x = (V - img.naturalWidth * C.base) / 2; C.y = (V - img.naturalHeight * C.base) / 2; apply();
  };
  if (img.complete) img.onload();
  let p = null;
  box.addEventListener('touchstart', e => {
    e.stopPropagation();
    const t = e.touches;
    p = t.length === 2 ? { d: Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY), s: C.s } : { x: t[0].clientX, y: t[0].clientY, ox: C.x, oy: C.y };
  }, { passive: true });
  box.addEventListener('touchmove', e => {
    e.preventDefault(); e.stopPropagation(); if (!p) return;
    const t = e.touches, r = box.getBoundingClientRect();
    if (t.length === 2 && p.d) { const d = Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); zoomTo(p.s * d / p.d, (t[0].clientX + t[1].clientX) / 2 - r.left, (t[0].clientY + t[1].clientY) / 2 - r.top); }
    else if (t.length === 1 && p.x !== undefined) { C.x = p.ox + t[0].clientX - p.x; C.y = p.oy + t[0].clientY - p.y; apply(); }
  }, { passive: false });
  box.addEventListener('touchend', e => { e.stopPropagation(); p = null; });
  let md = null;
  box.addEventListener('mousedown', e => { md = { x: e.clientX, y: e.clientY, ox: C.x, oy: C.y }; });
  window.addEventListener('mousemove', e => { if (!md) return; C.x = md.ox + e.clientX - md.x; C.y = md.oy + e.clientY - md.y; apply(); });
  window.addEventListener('mouseup', () => { md = null; });
  zr.addEventListener('input', () => zoomTo(Number(zr.value), V / 2, V / 2));
  CROP.get = () => {
    const out = document.createElement('canvas'); out.width = out.height = 320;
    const k = 320 / V, g = out.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 320, 320);
    g.drawImage(img, C.x * k, C.y * k, img.naturalWidth * C.base * C.s * k, img.naturalHeight * C.base * C.s * k);
    return out.toDataURL('image/jpeg', .85);
  };
}
const CROP = { get: null };
ACTS['crop-save'] = async t => {
  if (!CROP.get) return; t.disabled = true;
  const url = CROP.get();
  const { error } = await sb.from('teachers').update({ avatar_url: url }).eq('id', T.user.id);
  if (error) { t.disabled = false; return toast(errMsg(error)); }
  T.avatar = url; closeModals(); rerender(); toast('تم حفظ الصورة');
};
ACTS['st-name'] = () => modal(`<h3>الاسم</h3><form class="col" data-form="t-save-name"><div class="field"><input class="input" name="name" value="${esc(T.name)}" required maxlength="60"></div><p class="sub">يظهر هذا الاسم للطلبة في صفحة التسجيل عبر الرابط.</p><button class="btn" type="submit">حفظ</button></form>`);
ACTS['st-pass'] = () => modal(`<h3>تغيير كلمة المرور</h3><form class="col" data-form="st-pass-save"><div class="field"><label for="np">كلمة المرور الجديدة</label><input class="input" id="np" name="p1" type="password" minlength="6" required dir="ltr"></div>
  <div class="field"><label for="np2">تأكيد كلمة المرور</label><input class="input" id="np2" name="p2" type="password" minlength="6" required dir="ltr"></div><button class="btn" type="submit">حفظ</button></form>`);
ACTS['st-pass-save'] = async f => {
  if (pwBad(f.p1.value)) return toast(PW_MSG);
  if (f.p2 && latinDig(f.p1.value) !== latinDig(f.p2.value)) return toast('كلمتا المرور غير متطابقتين');
  const { error } = await sb.auth.updateUser({ password: latinDig(f.p1.value) });
  if (error) return toast(errMsg(error)); closeModals(); toast('تم تغيير كلمة المرور');
};
async function shareOrCopy(title, text, url){
  if (navigator.share) { try { await navigator.share({ title, text, url }); return; } catch(e){ if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text + '\n' + url); toast('تم نسخ الرابط'); } catch(e){ copyBox(url); }
}
ACTS['st-share-students'] = () => shareOrCopy('تحدي الستين', 'ادخل إلى «تحدي الستين» برمزك:', location.origin + location.pathname);
ACTS['st-invite'] = () => shareOrCopy('تحدي الستين', 'جرّب «تحدي الستين»: تحديات صفية ممتعة لطلابك، 4 أسئلة في 60 ثانية. سجّل مجاناً:', location.origin + location.pathname + '#/t');
ACTS['st-install'] = () => modal(`<h3>تثبيت التطبيق</h3><div class="col"><div class="set-grp">
  <div class="set-row"><span class="set-ic" style="background:#2F80ED">1</span><span class="grow">افتح الرابط في Safari</span></div>
  <div class="set-row"><span class="set-ic" style="background:#2F80ED">2</span><span class="grow">اضغط زر المشاركة ⬆︎</span></div>
  <div class="set-row"><span class="set-ic" style="background:#2F80ED">3</span><span class="grow">اختر «إضافة إلى الشاشة الرئيسية»</span></div></div>
  <p class="sub">في أندرويد: من قائمة Chrome ⋮ اختر «تثبيت التطبيق». يتحدّث التطبيق تلقائياً بعد التثبيت.</p></div>`);
ACTS['st-privacy'] = () => modal(`<h3>الخصوصية</h3><div class="col"><p>نحفظ فقط اسم الطالب ورقمه ونتائجه داخل التحدي ورقم الهاتف إن أضفته لإرسال الرمز عبر واتساب. لا نجمع بريداً أو صوراً للطلبة.</p><p>يمكنك حذف أي طالب أو صف في أي وقت، فتُحذف بياناته ونتائجه نهائياً.</p><p class="sub">بيانات كل معلم/ـة لا يراها غيره.</p><a class="btn soft" href="privacy.html" target="_blank" rel="noopener">سياسة الخصوصية كاملة</a></div>`);
ACTS['st-export'] = async () => {
  toast('جارٍ تجهيز الملف...');
  try {
    const [c, s] = await Promise.all([sb.from('classes').select('*').order('created_at'), sb.from('students').select('*').order('created_at')]);
    if (c.error) throw c.error; if (s.error) throw s.error;
    const res = await Promise.all(c.data.map(x => rpc('teacher_class_results', { p_class: x.id }).catch(() => [])));
    const byId = {}; c.data.forEach(x => byId[x.id] = x.name);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['الصف', 'الاسم', 'رقم الطالب', 'الرمز']].concat(s.data.map(x => [byId[x.class_id], x.name, x.student_no, x.code]))), 'الطلبة');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['الصف', 'الاسم', 'رقم الطالب', 'النقاط', 'الجولات', 'الصحيحة']].concat(res.flatMap((r, i) => r.map(x => [c.data[i].name, x.name, x.student_no, x.pts, x.rounds, x.correct]))), 'النتائج'));
    XLSX.writeFile(wb, 'بيانات-تحدي-الدقيقة.xlsx');
  } catch(e){ toast(errMsg(e)); }
};
ACTS['st-bio-off'] = async () => { if (await ask('تدخل بكلمة المرور مثل قبل.', { title: 'إيقاف Face ID؟', ok: 'إيقاف' })) { await bioOff(); LS.set('mc_bio_no', '1'); toast('انوقف'); tAccount(); } };
ACTS['st-logout-ask'] = async () => { if (await ask('تسجيل الخروج من الحساب؟')) ACTS['t-logout'](); };
ACTS['t-save-name'] = async f => {
  const name = f.name.value.trim();
  const { error } = await sb.from('teachers').update({ display_name: name }).eq('id', T.user.id);
  if (error) return toast(errMsg(error));
  T.name = name; closeModals(); toast('تم الحفظ'); if (/settings|account/.test(location.hash)) rerender();
};

/* ======================================================
   ROUTER
   ====================================================== */
const JN = {};
/* codes typed on an Arabic keyboard: Arabic-Indic digits → 0-9, drop spaces/marks */
function normPhone(v){ let p = String(v || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[^0-9+]/g, ''); if (p.startsWith('00')) p = '+' + p.slice(2); if (/^\d{8}$/.test(p)) p = '+965' + p; return p.slice(0, 20); }
function dcu(s){ try { return decodeURIComponent(s); } catch(e){ return s; } }
function normCode(v){ return String(v || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[^A-Za-z0-9]/g, '').toUpperCase(); }
async function studentJoin(code){
  code = normCode(code);
  document.body.classList.remove('wide');
  $app.innerHTML = '<div class="spin"></div>';
  try {
    const info = await rpc('class_join_info', { p_join: code });
    setTheme(info.style || 'mid'); LS.set('mc_theme', info.style || 'mid');
    Object.assign(JN, { code, info, first: '', fam: '' });
    jnRender((info.names || []).some(n => !n.taken) ? 'list' : 'form');
  } catch(e){
    // not a class code: maybe the student's personal code typed in «انضم» → normal login
    if (/invalid_join/.test((e && e.message) || '') && code.length === 6) { location.hash = '#/c/' + code; return; }
    $app.innerHTML = `<div class="hero">${LOGO}<h1>تحدي الستين</h1></div><div class="pad"><div class="err">${esc(errMsg(e))}</div><button class="btn" data-act="go-student" style="margin-top:14px">رجوع</button></div>`;
  }
}
function jnRender(step){
  JN.step = step;
  const i = JN.info, head = `<div class="hero jn-h">${LOGO}<p>صف <b>${esc(i.class)}</b>${i.teacher ? ' · ' + (/^(أ\.|ا\.|د\.|الأستاذ|أستاذ|استاذ|المعلم|معلم)/.test(i.teacher) ? '' : 'أ. ') + esc(i.teacher) : ''}</p></div>`;
  let b = '';
  if (step === 'list') b = `<div class="card col"><b class="jn-q">اختر اسمك</b><div class="jn-names">${i.names.map(n => `<button class="jn-n${n.taken ? ' off' : ''}" data-act="${n.taken ? 'jn-locked' : 'jn-pick'}" data-id="${n.id}">${esc(n.name)}${n.taken ? ' 🔒' : ''}</button>`).join('')}</div>
    <button class="link" data-act="jn-form">اسمي مو موجود ‹</button></div>`;
  else if (step === 'form') b = `<form class="card col" data-form="jn-next"><b class="jn-q">اسمك؟</b>
    <div class="field"><label for="jn-f">اسمك الأول</label><input class="input jn-in" id="jn-f" name="first" required maxlength="25" autocomplete="off" value="${esc(JN.first)}"></div>
    <div class="field"><label for="jn-l">اسم العائلة</label><input class="input jn-in" id="jn-l" name="fam" required maxlength="25" autocomplete="off" value="${esc(JN.fam)}"></div>
    <div id="jerr"></div><button class="btn" type="submit">التالي</button></form>`;
  else if (step === 'confirm') b = `<div class="card col center"><p class="sub">اسمك:</p><div class="jn-name">${esc(JN.name)}</div><b class="jn-q">صح؟</b>
    <div id="jerr"></div><button class="btn" data-act="jn-go">نعم صح ✓</button><button class="btn soft" data-act="${JN.pick ? 'jn-list' : 'jn-form'}">لا، أعدّل</button></div>`;
  $app.innerHTML = head + '<div class="pad col">' + b + '</div>';
  $app.querySelectorAll('.jn-in').forEach(el => el.addEventListener('input', () => { const raw = el.value.replace(/ک/g, 'ك').replace(/[یى](?=\S)/g, 'ي').replace(/ی/g, 'ى'), lat = /[A-Za-z]/.test(raw), v = raw.replace(/[^ء-ي ]/g, '').replace(/\s{2,}/g, ' '); if (v !== el.value) el.value = v;
    let h = el.parentNode.querySelector('.jn-hint'); if (lat && !h) { h = document.createElement('div'); h.className = 'jn-hint'; h.textContent = 'اكتب اسمك بالعربي (غيّر لوحة المفاتيح 🌐)'; el.after(h); } else if (!lat && h && v) h.remove(); }));
  const f = document.getElementById('jn-f'); if (f && !f.value) setTimeout(() => f.focus(), 60);
}
ACTS['jn-locked'] = t => { const n = JN.info.names.find(x => x.id === t.dataset.id); if (!n) return; JN.lock = n;
  modal(`<form class="col" data-form="jn-unlock"><h3>هذا اسمك؟</h3><p class="sub">«${esc(n.name)}» دخل من جهاز ثاني. اكتب رمزك الخاص عشان تدخل من هذا الجهاز.</p>
    <input class="input jn-code" name="code" maxlength="6" autocomplete="off" autocapitalize="characters" dir="ltr" placeholder="ABC123" required>
    <div id="jlerr"></div><button class="btn" type="submit">ادخل</button>
    <p class="sub center">ما تعرف رمزك؟ اسأل معلمك، يلقاه في صفحة الصف عند اسمك.</p>
    <button type="button" class="btn soft jn-claim" data-act="jn-claim">😟 هذا اسمي وما دخلت!</button></form>`);
  setTimeout(() => { const i = document.querySelector('.jn-code'); if (i) i.focus(); }, 60); };
/* v489 wrong name: the real student tells the teacher (sql/name_claim.sql) */
ACTS['jn-claim'] = async () => { const n = JN.lock; if (!n) return;
  try { await rpc('student_claim', { p_join: JN.code, p_student: n.id }); } catch(e){}
  const m = document.querySelector('.modal'); if (m) m.innerHTML = `<div class="col center jn-cl"><div class="jn-cl-e">📨</div><h3>وصل لمعلمك</h3><p class="sub">قلنا له إن أحد دخل باسم «${esc(n.name)}». بيطلّعه ويعطيك رمز جديد، وتدخل فيه من «عندك رمز؟».</p><button class="btn" data-act="close-modal">تمام</button></div>`; };
ACTS['jn-unlock'] = async f => { const code = f.code.value.toUpperCase().replace(/[^A-Z0-9]/g, ''), box = document.getElementById('jlerr'), btn = f.querySelector('[type=submit]');
  if (code.length < 6) { box.innerHTML = '<div class="err">اكتب الرمز كامل (6 خانات)</div>'; return; }
  btn.disabled = true;
  try { const r = await rpc('student_login', { p_code: code });
    if (!r.student || r.student.id !== JN.lock.id) { box.innerHTML = '<div class="err" role="alert">هذا الرمز مو لهذا الاسم</div>'; btn.disabled = false; return; }
    closeModals(); profAdd({ token: r.token, name: r.student.name, cls: r.class && r.class.name, code }); history.replaceState(null, '', '#/s'); loadHome();
  } catch(e){ box.innerHTML = '<div class="err" role="alert">' + esc(errMsg(e)) + '</div>'; btn.disabled = false; } };
ACTS['jn-form'] = () => { JN.pick = null; jnRender('form'); };
ACTS['jn-list'] = () => { JN.pick = null; jnRender('list'); };
ACTS['jn-pick'] = t => { const n = JN.info.names.find(x => x.id === t.dataset.id); if (!n) return; JN.pick = n.id; JN.name = n.name; jnRender('confirm'); };
ACTS['jn-next'] = f => {
  JN.first = f.first.value.trim(); JN.fam = f.fam.value.trim();
  const box = document.getElementById('jerr');
  if (JN.first.length < 2 || JN.fam.length < 2) { box.innerHTML = '<div class="err" role="alert">اكتب اسمك الأول واسم العائلة</div>'; return; }
  JN.pick = null; JN.name = JN.first + ' ' + JN.fam; jnRender('confirm');
};
ACTS['jn-go'] = async t => {
  if (t.disabled) return; t.disabled = true; t.textContent = 'لحظة…';
  try {
    const r = await rpc('student_join', { p_join: JN.code, p_name: JN.pick ? null : JN.name, p_student: JN.pick || null, p_device: devId() });
    profAdd({ token: r.token, name: r.student.name, cls: r.class.name, code: r.code });
    history.replaceState(null, '', '#/s'); loadHome();
  } catch(e){ const box = document.getElementById('jerr'), dt = String(e && e.message || '').match(/device_taken:(.+)/);
    if (box) box.innerHTML = dt ? `<div class="err jn-dt" role="alert"><b>هذا الجهاز دخل قبل باسم «${esc(dt[1].trim())}»</b>إذا كان غلط، قول لمعلمك يصلحه.</div>` : '<div class="err" role="alert">' + esc(errMsg(e)) + '</div>'; t.disabled = false; t.textContent = 'نعم صح ✓'; }
};
ACTS['j-go'] = () => { location.hash = '#/s'; };

function studentRoute(){
  document.body.classList.remove('wide');
  if (S.token) return loadHome();
  if (profs().length) return studentLogin();
  // a signed-in teacher with no student on this device goes straight to his home
  sb.auth.getSession().then(r => { if (r && r.data && r.data.session && !S.token && /^#\/s?$|^$/.test(location.hash)) location.hash = '#/t'; else if (!S.token) studentLogin(); }, () => studentLogin());
}
function route(){
  setTimeout(applyMode, 0);
  const h = location.hash || '#/s';
  if (h.indexOf('#/p/') !== 0) pvClose(false);
  if (/access_token=|error_description=|type=recovery/.test(h)) return authReturn();
  if (h === '#/t/ob') { history.replaceState(null, '', '#/t/home'); if (T.name) setTimeout(() => obStart(true), 300); else OB.want = 1; teacherRoute(); return; }
  if (h.indexOf('#/t') === 0) teacherRoute();
  else if (h.indexOf('#/j/') === 0) studentJoin(dcu(h.slice(4)));
  else if (h.indexOf('#/p/') === 0) { if (window.top !== window) document.documentElement.classList.add('embed'); else pvClose(true); demoStart(h.slice(4)); }
  else if (h.indexOf('#/w/') === 0 || h === '#/w') shLanding(dcu(h.slice(4)));
  else if (h.indexOf('#/d/') === 0) { const dc = dcu(h.slice(4)).toUpperCase().replace(/[^A-Z0-9]/g, ''); dareLanding(dc); }
  else if (h.indexOf('#/c/') === 0) { S.preCode = dcu(h.slice(4)); history.replaceState(null, '', '#/s'); studentLogin(); }
  else studentRoute();
}
window.addEventListener('hashchange', () => { saveUI(); route(); });
/* remember where the user was, restore on reopen */
function saveUI(){
  try {
    if (location.hash.indexOf('#/p/') === 0) return;
    if (location.hash.indexOf('#/j/') !== 0) LS.set('mc_last', location.hash || '#/s');
    LS.set('mc_ui', JSON.stringify({ open: [...CL.open], tab: CL.tab, sort: RS.sort, qf: T.qf, ctab: T.classTab, y: scrollY, h: location.hash }));
  } catch(e){}
}
function loadUI(){
  try {
    const u = JSON.parse(LS.get('mc_ui') || '{}');
    if (u.open) u.open.forEach(id => CL.open.add(id));
    if (u.tab) CL.tab = u.tab; if (u.sort) RS.sort = u.sort; if (u.qf) Object.assign(T.qf, u.qf);
    return u;
  } catch(e){ return {}; }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) saveUI(); });
window.addEventListener('pagehide', saveUI);
let _sc = false;
window.addEventListener('scroll', () => { const s = _sc ? scrollY > 2 : scrollY > 8; if (s !== _sc) { _sc = s; document.body.classList.toggle('scrolled', s); } }, { passive: true });
const _ui = loadUI();
if (!location.hash || location.hash === '#' || location.hash === '#/s') {
  const last = LS.get('mc_last');
  if (last && last !== '#/s' && last.indexOf('#/j/') !== 0) history.replaceState(null, '', last);
}
if (_ui.y && _ui.h === location.hash) {
  const y = _ui.y, t0 = Date.now();
  const tryScroll = () => { if (document.body.scrollHeight > y + innerHeight / 2 || Date.now() - t0 > 3000) scrollTo(0, y); else setTimeout(tryScroll, 120); };
  setTimeout(tryScroll, 300);
}
/* app feel: block pinch / double-tap zoom */
['gesturestart', 'gesturechange', 'gestureend'].forEach(ev => document.addEventListener(ev, e => { e.preventDefault(); }, { passive: false }));
/* connection banner */
function netBanner(){ let b = document.getElementById('net'); if (navigator.onLine) { if (b) b.remove(); return; } if (!b) { b = document.createElement('div'); b.id = 'net'; b.setAttribute('role', 'status'); b.textContent = 'لا يوجد اتصال بالإنترنت، تحقق من الشبكة قبل أن تبدأ الجولة'; document.body.appendChild(b); } }
window.addEventListener('online', () => { netBanner(); toast('عاد الاتصال ✓'); });
window.addEventListener('offline', netBanner);
netBanner();
document.addEventListener('touchmove', e => { if (e.touches.length > 1 && document.querySelector('.play')) e.preventDefault(); }, { passive: false });
let lastTap = 0;
document.addEventListener('touchend', e => { const n = Date.now(); if (n - lastTap < 300 && !e.target.closest('input,textarea,select')) e.preventDefault(); lastTap = n; }, { passive: false });
/* swipe from the right edge to go back; swipe rows to reveal delete */
function goBack(){
  if (document.querySelector('.modal-back')) return closeModals();
  const sbk = $app.querySelector('.s-back'); if (sbk) return sbk.click();
  const b = document.querySelector('.back-btn'); if (b) return b.click();
  if (document.querySelector('[data-act="w-prev"]')) return ACTS['w-prev']();
  if (document.querySelector('[data-act="s-quit"]')) return;
  if (location.hash.indexOf('#/t/') === 0 && !/^#\/t\/(home)?$/.test(location.hash)) return history.back();
}
let G = null;
const canSwipeBack = () => !!($app.querySelector(':scope > .t-top .back-btn') || ($app.querySelector(':scope > .sh .s-back') && S.pgSnap)) && !document.querySelector('.modal-back,.dlg-back');
function backTarget(){ if (!$app.querySelector(':scope > .t-top .back-btn') && $app.querySelector(':scope > .sh .s-back')) return { html: S.pgSnap, y: 0, nostack: true }; const tp = NS.stack[NS.stack.length - 1]; if (tp) return tp; const b = $app.querySelector(':scope > .t-top .back-btn'), h = b && b.getAttribute('href'), c = h && PCACHE[h]; return { h, html: c ? (() => { const d = document.createElement('div'); d.innerHTML = shell(c.title, c.body, '', c.top, c.back); return [...d.querySelectorAll('.t-top,.t-body')].map(e => e.outerHTML).join(''); })() : '', y: 0, nostack: true }; }
function hScrollable(el){ for (; el && el !== document.body; el = el.parentElement) { if (el.scrollWidth > el.clientWidth + 2) { const o = getComputedStyle(el).overflowX; if (o === 'auto' || o === 'scroll') return true; } } return false; }
document.addEventListener('touchstart', e => {
  if (e.touches.length !== 1 || CPS.drag) { G = null; return; }
  if (e.target.closest('.t-nav, .crop, .drag-h, .np-list, input[type=range]')) { G = null; return; }
  const t = e.touches[0], row = e.target.closest('.sw-main');
  const rw = row ? row.parentElement : null;
  const page = !row && canSwipeBack() && !hScrollable(e.target);
  G = { x: t.clientX, y: t.clientY, t0: Date.now(), row, page, edge: !row && !page && t.clientX > innerWidth - 28, dx: 0, lock: null,
    base: row ? (Number(row.dataset.off) || 0) : 0,
    wr: rw ? rw.querySelector('.sw-r').offsetWidth + 22 : 0, wl: rw && rw.querySelector('.sw-l').offsetWidth ? rw.querySelector('.sw-l').offsetWidth + 22 : 0 };
  if (!row) document.querySelectorAll('.sw-main.open').forEach(r => { if (!e.target.closest('.sw-act')) { r.classList.remove('open'); r.style.transform = ''; r.dataset.off = 0; } });
}, { passive: true });
function swipeBegin(){
  const tp = backTarget(); G.tp = tp;
  G.W = $app.offsetWidth; G.els = pageEls(); G.L = snapLayer(tp.html, tp.y, 'under dim');
  G.L.firstChild.style.transform = `translateX(${G.W * .3}px)`;
  pgBg(); $app.classList.add('pg-anim'); document.documentElement.classList.add('pg-lock');
  G.els.forEach(el => { el.style.transition = 'none'; });
}
document.addEventListener('touchmove', e => {
  if (!G) return;
  const t = e.touches[0], dx = t.clientX - G.x, dy = t.clientY - G.y;
  if (G.lock === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
    G.lock = Math.abs(dx) > Math.abs(dy) * (G.row ? 2.4 : 1.2) ? 'x' : 'y';
    if (G.page && G.lock === 'x' && dx < 0) swipeBegin(); else if (G.page) G.page = false;
  }
  if (G.lock !== 'x') return;
  G.dx = dx;
  if (G.row) {
    e.preventDefault();
    const v = Math.max(-G.wr - 20, Math.min(G.wl + 20, G.base + dx));
    G.row.style.transition = 'none'; G.row.style.transform = `translateX(${v}px)`;
  } else if (G.page && G.L) {
    e.preventDefault();
    const x = Math.min(0, dx), p = Math.min(1, -x / G.W);
    G.els.forEach(el => { el.style.transform = `translateX(${x}px)`; });
    G.L.firstChild.style.transform = `translateX(${G.W * .3 * (1 - p)}px)`; G.L.style.setProperty('--dim', String(.12 * (1 - p)));
  } else if (G.edge) {
    e.preventDefault();
    document.body.style.transform = `translateX(${Math.min(0, dx) * 0.35}px)`;
  }
}, { passive: false });
function swipeEnd(cancel){
  const g = G, ease = 'cubic-bezier(.2,.8,.2,1)';
  const v = g.dx / Math.max(1, Date.now() - g.t0), go2 = !cancel && (g.dx < -g.W * .33 || (v < -.5 && g.dx < -40));
  g.els.forEach(el => { el.style.transition = `transform .24s ${ease}`; el.style.transform = go2 ? `translateX(${-g.W}px)` : ''; });
  g.L.firstChild.style.transition = `transform .24s ${ease}`; g.L.firstChild.style.transform = go2 ? '' : `translateX(${g.W * .3}px)`;
  g.L.style.transition = 'opacity .24s'; g.L.style.setProperty('--dim', go2 ? '0' : '.12');
  setTimeout(() => {
    document.documentElement.classList.remove('pg-lock');
    if (go2) { NS.swipe = true; haptic(); const tp = g.tp; if (tp.nostack) { const b = $app.querySelector(':scope > .t-top .back-btn') || $app.querySelector(':scope > .sh .s-back'); if (b && tp.h && tp.h !== location.hash) location.hash = tp.h; else { NS.swipe = false; g.L.remove(); $app.classList.remove('pg-anim'); if (b) b.click(); } } else location.hash = tp.h; }
    else { g.L.remove(); g.els.forEach(el => { el.style.transition = ''; el.style.transform = ''; }); $app.classList.remove('pg-anim'); }
  }, 250);
}
document.addEventListener('touchend', () => {
  if (!G) return;
  if (G.row) {
    const r = G.row; r.style.transition = '';
    const v = G.base + G.dx, off = v < -45 ? -G.wr : v > 45 ? G.wl : 0;
    document.querySelectorAll('.sw-main.open').forEach(x => { if (x !== r) { x.classList.remove('open'); x.style.transform = ''; x.dataset.off = 0; } });
    r.classList.toggle('open', off !== 0); r.dataset.off = off; r.style.transform = off ? `translateX(${off}px)` : '';
  } else if (G.page && G.L) {
    swipeEnd(false);
  } else if (G.edge) {
    document.body.style.transition = 'transform .2s'; document.body.style.transform = '';
    setTimeout(() => { document.body.style.transition = ''; }, 220);
    if (G.dx < -70) goBack();
  }
  G = null;
});
document.addEventListener('touchcancel', () => { if (G && G.page && G.L) swipeEnd(true); G = null; });
sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') setTimeout(() => { if (!document.getElementById('np')) newPassword(); }, 400); if (ev === 'SIGNED_OUT' && location.hash.indexOf('#/t') === 0) teacherAuth(); });
route();
setTimeout(() => { if (document.body.classList.contains('wide')) XL().catch(() => {}); }, 3000);
if ('serviceWorker' in navigator) {
  let reloaded = false, had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had) { had = true; return; }
    if (reloaded) return;
    if (document.getElementById('app').querySelector('.play, .qbox, .timer')) return;
    reloaded = true; try { if (!document.body.classList.contains('wide') && S.token && S.tab) sessionStorage.setItem('mc_stab', S.tab); } catch(e){} location.reload();
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    const chk = () => reg.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (!document.hidden) chk(); });
    setInterval(chk, 30 * 60 * 1000);
  }).catch(() => {});
}
/* v346: tap the active tab while scrolled down → smooth scroll to top (iOS style) */
(() => { let on = false;
  addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('.t-nav > a, .s-nav > button'); on = !!(b && b.classList.contains('on')); }, true);
  addEventListener('click', e => { const b = e.target.closest && e.target.closest('.t-nav > a, .s-nav > button'); if (!b || !on) return; on = false;
    /* v909 (Khalid): scrolled down inside a page (e.g. a class) → first tap scrolls up smoothly, the next tap goes back */
    if (scrollY >= 10) { e.preventDefault(); e.stopImmediatePropagation(); return upSlow(); }
    if ($app.querySelector('.s-back, :scope > .t-top .back-btn')) { e.preventDefault(); e.stopImmediatePropagation(); return goBack(); }
  }, true);
  function upSlow(){ const y0 = scrollY, d = Math.min(900, 380 + y0 * .25), t0 = performance.now(); let stop = false;
    const halt = () => { stop = true; }; addEventListener('touchstart', halt, { once: true, passive: true });
    const f = t => { if (stop) return; const k = Math.min(1, (t - t0) / d), e2 = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; scrollTo(0, Math.round(y0 * (1 - e2))); if (k < 1) requestAnimationFrame(f); else removeEventListener('touchstart', halt); };
    requestAnimationFrame(f); }
})();
/* ===== v357 «وضع السبورة» (Khalid «تمام» 2026-11-22, preview https://claude.ai/artifact/6zr1f3JEjDCyDDvmM9g4pB):
   phones are banned in class, so one device (the teacher's / the smart board) runs the game. The class splits into teams,
   each team plays a one-minute round (3×20 / 4×15 / 6×10), one student per question answers by touching the board or telling
   the teacher. Optional memory games (same mini-games as the round). Nothing is saved to the server. ===== */
const BD = { T: 2, split: 'rand', lv: 1, rn: 1, mg: false, teams: [], qs: [], st: 'teams', gen: 0 };
const BD_LV = [[3, 20, '3 أسئلة', '20 ثانية · ابتدائي'], [4, 15, '4 أسئلة', '15 ثانية · متوسط'], [6, 10, '6 أسئلة', '10 ثواني · تحدي']];
const BD_COL = [['الأحمر', '#FF453A'], ['الأزرق', '#0A84FF'], ['الأصفر', '#FFD60A'], ['الأخضر', '#30D158']];
const BD_MG = ['squares', 'seq', 'pairs', 'where', 'cups', 'diff', 'path', 'digits'];
const bdTouch = () => (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;
function bdOpts(){
  const c = (NW.classes || []).find(x => x.id === NW.cls[0]) || {};
  if (BD.lvSet !== c.id) { BD.lvSet = c.id; BD.lv = stageOf(c.name) === 'p' ? 0 : 1; }
  const chip = (on, act, d, h) => `<button type="button" class="bd-chip${on ? ' on' : ''}" data-act="${act}" data-v="${d}">${h}</button>`;
  /* v531 (Khalid: «زجاجية وتكون أبسط»): two questions only; split, rounds and memory games sit under «المزيد» */
  const more = BD.more || BD.split === 'me' || BD.rn > 1 || BD.mg;
  return `<div class="nw-grp bd-set">
    <div class="bd-lb">كم فريق؟</div><div class="bd-row">${[2, 3, 4].map(n => chip(BD.T === n, 'bd-set-t', n, n)).join('')}</div>
    <div class="bd-lb">كم سؤال لكل فريق؟</div><div class="bd-row">${BD_LV.map((l, i) => chip(BD.lv === i, 'bd-set-lv', i, `<b>${l[2]}</b><small>${l[3]}</small>`)).join('')}</div>
    ${more ? `<div class="bd-lb">التقسيم</div><div class="bd-row">${chip(BD.split === 'rand', 'bd-set-sp', 'rand', '🎲 عشوائي')}${chip(BD.split === 'me', 'bd-set-sp', 'me', '✋ أنا أقسمهم')}</div>
    <div class="bd-lb">كم جولة لكل فريق؟</div><div class="bd-row">${[1, 2, 3].map(n => chip(BD.rn === n, 'bd-set-rn', n, n)).join('')}</div>
    <button type="button" class="ce1-row bd-mgrow" data-act="bd-set-mg"><span class="ce1-e">🧠</span><span class="grow"><b>ألعاب الذكاء</b><small>تحتاج سبورة لمس، وبدونها إنت تضغط.</small></span><span class="bd-sw${BD.mg ? ' on' : ''}"><i></i></span></button>
    ${BD.mg && !bdTouch() ? '<p class="bd-warn">هالجهاز ما فيه لمس، بتضغط إنت عن الطلاب.</p>' : ''}` : '<button type="button" class="bd-more" data-act="bd-more">المزيد ⋯</button>'}
    <p class="bd-sum">${(() => { const L = BD_LV[BD.lv], m = BD.T * BD.rn; return `المجموع <b>${L[0] * BD.rn * BD.T} سؤال</b> · تقريباً ${m === 1 ? 'دقيقة' : m === 2 ? 'دقيقتين' : m + (m <= 10 ? ' دقايق' : ' دقيقة')}`; })()}</p>
  </div><div class="nw-sp"></div><button class="btn nw-go" data-act="bd-go">📺 اعرضه بالصف</button>`;
}
ACTS['bd-more'] = () => { BD.more = true; nwRender(); };
ACTS['bd-set-t'] = t => { BD.T = Number(t.dataset.v); nwRender(); };
ACTS['bd-set-sp'] = t => { BD.split = t.dataset.v; nwRender(); };
ACTS['bd-set-lv'] = t => { BD.lv = Number(t.dataset.v); nwRender(); };
ACTS['bd-set-rn'] = t => { BD.rn = Number(t.dataset.v); nwRender(); };
ACTS['bd-set-mg'] = () => { BD.mg = !BD.mg; nwRender(); };
function bdShuffle(a){ for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function bdSplit(){
  const st = bdShuffle(BD.students.slice());
  BD.teams = BD_COL.slice(0, BD.T).map(c => ({ n: c[0], c: c[1], m: [], s: 0 }));
  st.forEach((x, i) => BD.teams[i % BD.T].m.push(x));
}
ACTS['bd-go'] = async t => {
  if (BD.busy) return; BD.busy = true; t.setAttribute('aria-busy', 'true');
  try {
    const cus = NW.cus || (NW.cu ? [NW.cu] : []), gts = (NW.gtypes || []).filter(k => k !== 'memory');
    const sel = 'id,body,options,correct_index,curriculum_id,lesson,payload,qtype';
    const ors = gts.length ? ['qtype.in.(' + gts.join(',') + ')'] : []; /* v379: curriculum lessons come from the ✓ on the questions page, never auto-picked */
    const qa = sb.from('questions').select(sel).is('owner_id', null).eq('status', 'approved').or(ors.join(',') || 'qtype.in.(general,quick)').limit(3000);
    const qb = sb.from('questions').select(sel).eq('owner_id', T.user.id).eq('status', 'approved').limit(2000);
    /* v427: bank curriculum questions of the chosen subjects count too (picked ones; whole subject if none picked) */
    const qc = cus.length ? sb.from('questions').select(sel).is('owner_id', null).eq('status', 'approved').in('curriculum_id', cus).limit(3000) : Promise.resolve({ data: [] });
    const qp = cus.length ? qPages(() => sb.from('question_picks').select('question_id').order('question_id')).then(r => r, () => ({})) : Promise.resolve({});
    const [a, b, s, c, p] = await Promise.all([qa, qb, sb.from('students').select('id,name,approved,class_id').in('class_id', NW.cls).order('name'), qc, qp]);
    if (s.error) throw s.error;
    const pk = new Set(((p && p.data) || []).map(x => x.question_id)), cq = (c.data || []).filter(q => (q.qtype || 'curriculum') === 'curriculum');
    const pkCu = new Set(cq.filter(q => pk.has(q.id)).map(q => q.curriculum_id)), cq2 = cq.filter(q => !pkCu.has(q.curriculum_id) || pk.has(q.id));
    const cuSet = new Set(cus), les = {}; cus.forEach(cu => { les[cu] = nwLesGet(cu); });
    let pool = [...(a.data || []), ...(b.data || []), ...cq2].filter(q => Array.isArray(q.options) && q.options.length >= 2 && !(q.payload && (q.payload.kind === 'order' || q.payload.kind === 'game')) &&
      ((q.qtype || 'curriculum') === 'curriculum' ? cuSet.has(q.curriculum_id) && (!les[q.curriculum_id] || les[q.curriculum_id].includes(q.lesson)) : gts.includes(q.qtype)));
    const seen = new Set(); pool = pool.filter(q => !seen.has(q.id) && seen.add(q.id));
    BD.students = (s.data || []).filter(x => x.approved !== false).map(x => ({ id: x.id, n: String(x.name || '').trim(), ok: 0 }));
    if (BD.students.length < BD.T) { toast('يحتاج ' + BD.T + ' طلاب على الأقل في الصف'); return; }
    if (pool.length < 4) { toast('ما فيه أسئلة كافية لهذي المادة أو الدروس'); return; }
    BD.qs = bdShuffle(pool); BD.qi = 0; bdSplit(); BD.st = 'teams'; BD.gen++; bdDraw();
  } catch(e){ toast(errMsg(e)); }
  finally { BD.busy = false; t.removeAttribute('aria-busy'); }
};
function bdTop(){ return `<div class="bd-top">${BD.teams.map((t, i) => `<div class="bd-sc${BD.st === 'q' && i === BD.turn ? ' turn' : ''}" style="--c:${t.c}"><span>${t.n}</span><em>${t.s}</em></div>`).join('')}</div>`; }
function bdDraw(){
  const L = BD_LV[BD.lv]; let h = '';
  if (BD.st === 'teams') {
    h = `<h2 class="bd-h">الفرق</h2>${BD.split === 'me' ? '<p class="bd-sub">اضغط اسم الطالب وينتقل للفريق اللي بعده</p>' : ''}
      <div class="bd-teams">${BD.teams.map((t, i) => `<div class="bd-tm" style="--c:${t.c}"><b>فريق ${t.n} <small>${t.m.length}</small></b><div>${t.m.map(x => `<button type="button" class="bd-nm" data-act="bd-move" data-t="${i}" data-id="${esc(x.id)}">${esc(x.n)}</button>`).join('')}</div></div>`).join('')}</div>
      <div class="bd-acts">${BD.split === 'rand' ? '<button class="btn soft" data-act="bd-reshuf">🎲 قسّمهم من جديد</button>' : ''}<div class="bd-foot"><button type="button" class="nw-bk" data-act="bd-x" aria-label="رجوع">${ic('back')}</button><button class="btn" data-act="bd-start">▶ ابدأ · ${BD.T * BD.rn === 2 ? 'جولتين' : BD.T * BD.rn + ' جولات'}</button></div></div>`;
  } else if (BD.st === 'q') {
    const t = BD.teams[BD.turn], q = BD.q, game = q.game, ans = BD.ans;
    const head = `${bdTop()}<div class="bd-who"><span class="bd-sub">فريق ${t.n} · جولة ${BD.rd + 1}/${BD.rn} · سؤال ${BD.qr + 1}/${L[0]}</span><span class="bd-pick" style="--c:${t.c}">${esc(BD.who.n)}</span>${ans == null && !BD.wait ? '<button type="button" class="bd-dice" data-act="bd-dice">🎲 غيره</button>' : ''}</div>`;
    if (BD.wait) h = head + `<div class="bd-call"><div class="bd-em">🧠</div><h2>سؤال ذكاء!</h2><p>تعال يا ${esc(BD.who.n)} للسبورة 👆</p><button class="btn" data-act="bd-gstart">جاهز</button></div>`;
    else h = head + `<div class="bd-qrow"><div class="qbox bd-q"><span>${game ? '' : esc(q.body)}</span></div><div class="bd-ring" id="bd-ring" style="--p:100"><b id="bd-left">${BD.secs}</b></div></div>` +
      (game ? '<div class="mg bd-mg" id="mg"></div>' : `<div class="bd-opts${q.options.length === 2 ? ' tf' : ''}">${q.options.map((o, i) => `<button type="button" class="bd-opt oc${i}${ans == null ? '' : i === q.correct_index ? ' good' : i === ans ? ' bad' : ' dim'}" data-act="bd-ans" data-i="${i}">${esc(o)}</button>`).join('')}</div>`) +
      `<div class="bd-fb">${ans == null ? '' : BD.ok ? `<span class="ok">✓ صح! +10 لفريق ${t.n}</span>` : ans === -1 ? '<span class="no">انتهى الوقت</span>' : '<span class="no">✗ خطأ</span>'}</div>` +
      (ans == null ? '' : `<button class="btn bd-next" data-act="bd-next">${bdNextTxt()}</button>`);
  } else {
    const o = BD.teams.slice().sort((a, b) => b.s - a.s), tie = o[1] && o[0].s === o[1].s, stars = BD.students.filter(x => x.ok).sort((a, b) => b.ok - a.ok).slice(0, 3);
    h = `<h2 class="bd-h center">${tie ? 'تعادل! 🤝' : '🏆 فاز فريق ' + o[0].n}</h2>
      <div class="bd-pod">${[o[1], o[0], o[2]].filter(Boolean).map(t => `<div><b style="color:${t.c}">${t.n}</b><small>${t.s}</small><i style="--c:${t.c};height:${t === o[0] ? 150 : t === o[1] ? 110 : 80}px">${t === o[0] ? '🥇' : t === o[1] ? '🥈' : '🥉'}</i></div>`).join('')}</div>
      ${stars.length ? `<p class="bd-stars">نجوم الحصة: <b>${stars.map(x => esc(x.n.split(' ')[0])).join('، ')}</b></p>` : ''}
      <div class="bd-acts"><button class="btn soft" data-act="bd-again">جولة ثانية بنفس الفرق</button><button class="btn" data-act="bd-x">تم</button></div>`;
  }
  $app.innerHTML = `<div class="bd"><div class="bd-bar">${BD.st === 'teams' ? '' : '<button type="button" class="bd-x" data-act="bd-x" aria-label="إغلاق">✕</button>'}${bdFsOk() ? '<button type="button" class="bd-fs" data-act="bd-fs">⛶ ملء الشاشة</button>' : ''}</div>${h}</div>`;
  if (BD.st === 'end') setTimeout(() => FX.win && FX.win(false), 200);
}
function bdNextTxt(){ const L = BD_LV[BD.lv]; if (BD.qr + 1 < L[0]) return 'السؤال التالي ›'; const nt = BD.turn + 1 < BD.T ? BD.turn + 1 : BD.rd + 1 < BD.rn ? 0 : -1; return nt < 0 ? '🏆 النتيجة' : 'دور فريق ' + BD.teams[nt].n + ' ›'; }
ACTS['bd-move'] = t => { if (BD.split !== 'me') return; const i = Number(t.dataset.t), j = (i + 1) % BD.T, from = BD.teams[i], k = from.m.findIndex(x => x.id === t.dataset.id); if (k < 0) return; BD.teams[j].m.push(from.m.splice(k, 1)[0]); bdDraw(); };
ACTS['bd-reshuf'] = () => { bdSplit(); bdDraw(); };
/* v358: iOS (iPhone/iPad, also the installed app) breaks the page layout after leaving fullscreen → no fullscreen button there;
   elsewhere only on big screens (boards/laptops) */
function bdFsOk(){ const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); return !!document.fullscreenEnabled && !ios && !(window.navigator.standalone) && innerWidth >= 900; }
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) setTimeout(() => { window.dispatchEvent(new Event('resize')); scrollTo(0, 0); }, 120); });
ACTS['bd-fs'] = () => { const d = document.documentElement; if (document.fullscreenElement) document.exitFullscreen(); else if (d.requestFullscreen) d.requestFullscreen().catch(() => {}); };
ACTS['bd-x'] = async () => { if (BD.st !== 'end' && BD.st !== 'teams' && !await ask('النتيجة ما تنحفظ.', { title: 'تطلع من اللعبة؟', cancel: 'نكمل', ok: 'اطلع', danger: true })) return; BD.gen++; clearInterval(BD.tm); MG.end = null; MG.tap = null; S.locked = true; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); nwRender(); };
ACTS['bd-start'] = () => { if (BD.teams.some(t => !t.m.length)) return toast('كل فريق يحتاج طالب واحد على الأقل'); BD.teams.forEach(t => { t.s = 0; t.used = []; }); BD.students.forEach(x => { x.ok = 0; }); BD.turn = 0; BD.rd = 0; BD.qr = 0; BD.st = 'q'; bdQ(); };
ACTS['bd-again'] = () => ACTS['bd-start']();
function bdPick(){ const t = BD.teams[BD.turn]; let left = t.m.filter(x => !t.used.includes(x.id)); if (!left.length) { t.used = []; left = t.m; } const w = left[Math.floor(Math.random() * left.length)]; t.used.push(w.id); BD.who = w; }
ACTS['bd-dice'] = () => { if (BD.ans != null) return; bdPick(); const e = $app.querySelector('.bd-pick'); if (e) { e.textContent = BD.who.n; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } haptic(); };
function bdQ(){
  const L = BD_LV[BD.lv]; BD.ans = null; BD.ok = false; clearInterval(BD.tm); BD.gen++;
  const game = BD.mg && BD.qr === L[0] - 1;
  if (game) BD.q = { game: true, payload: { kind: 'game', g: BD_MG[Math.floor(Math.random() * BD_MG.length)], lv: BD.lv + 1 } };
  else { BD.q = BD.qs[BD.qi % BD.qs.length]; BD.qi++; }
  bdPick(); BD.secs = game ? Math.max(25, L[1]) : L[1]; BD.wait = game; bdDraw(); if (!game) bdTimer();
}
ACTS['bd-gstart'] = () => { BD.wait = false; bdDraw(); S.locked = false; const g = BD.gen;
  MG.end = ok => { if (BD.gen !== g || BD.ans != null) return; bdDone(ok ? 1 : 0); };
  mgStart({ question: BD.q, arena: true }); bdTimer(); };
function bdTimer(){ const g = BD.gen, end = Date.now() + BD.secs * 1000;
  BD.tm = setInterval(() => { if (BD.gen !== g || BD.ans != null) return clearInterval(BD.tm);
    const left = Math.max(0, Math.ceil((end - Date.now()) / 1000)), e = document.getElementById('bd-left'), r = document.getElementById('bd-ring');
    if (e) e.textContent = left; if (r) r.style.setProperty('--p', left * 100 / BD.secs); if (left <= 5 && left > 0 && FX.tick) FX.tick();
    if (left <= 0) { clearInterval(BD.tm); bdDone(-1); } }, 250); }
function bdDone(v){ /* v: option index, 1/0 for a game (won/lost), -1 timeout */
  if (BD.ans != null) return; clearInterval(BD.tm); MG.tap = null; MG.end = null; S.locked = true;
  const q = BD.q, ok = v !== -1 && (q.game ? v === 1 : v === q.correct_index);
  BD.ans = q.game ? (v === -1 ? -1 : 9) : v; BD.ok = ok;
  if (ok) { BD.teams[BD.turn].s += 10; BD.who.ok++; }
  if (q.game) { const mg = document.getElementById('mg'); if (mg) mg.classList.add(ok ? 'won' : 'lost'); setTimeout(() => bdDraw(), 700); }
  else bdDraw();
  if (ok) FX.correct && FX.correct(q.game ? null : document.querySelector('.bd-opt.good'), 10, 1); else FX.wrong && FX.wrong(null, false);
}
ACTS['bd-ans'] = t => { if (BD.ans != null || BD.st !== 'q') return; haptic(); bdDone(Number(t.dataset.i)); };
ACTS['bd-next'] = () => { const L = BD_LV[BD.lv]; BD.qr++;
  if (BD.qr >= L[0]) { BD.qr = 0; BD.turn++; if (BD.turn >= BD.T) { BD.turn = 0; BD.rd++; if (BD.rd >= BD.rn) { BD.st = 'end'; return bdDraw(); } } }
  bdQ(); };

})();
/* edit-student form: highlight the chosen chip */
document.addEventListener('change', e => { const i = e.target; if (!i.closest || !i.closest('.se1-g,.se1-c')) return; i.closest('.se1-g,.se1-c').querySelectorAll('label').forEach(l => l.classList.toggle('on', l.contains(i))); });
/* v120: an eye next to every password field to show / hide it */
(function(){
  const add = i => { if (i.dataset.eye) return; i.dataset.eye = '1'; const w = document.createElement('span'); w.className = 'pw-w'; i.parentNode.insertBefore(w, i); w.appendChild(i);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pw-eye'; b.setAttribute('aria-label', 'إظهار كلمة المرور'); b.textContent = '👁'; w.appendChild(b);
    b.addEventListener('click', e => { e.preventDefault(); const on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.classList.toggle('on', on); b.setAttribute('aria-label', on ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'); }); };
  const scan = () => document.querySelectorAll('input[type=password]:not([data-eye])').forEach(add);
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true }); scan();
})();
/* v121: pull any sheet down (from anywhere on it) to close it */
(function(){
  let D = null;
  const sheetOf = t => t.closest && (t.closest('.modal-back:not(.dlg-back) .modal') || t.closest('.ce1-sh.on .ce1-card'));
  document.addEventListener('touchstart', e => {
    D = null; if (e.touches.length !== 1 || document.querySelector('.dlg-back')) return;
    const s = sheetOf(e.target); if (!s || e.target.closest('input[type=range],textarea,.crop,.drag-h')) return;
    let sc = e.target; while (sc && sc !== s && !(sc.scrollHeight > sc.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
    D = { s, sc: sc || s, y0: e.touches[0].clientY, x0: e.touches[0].clientX, t0: Date.now(), dy: 0, on: false };
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!D) return; const dy = e.touches[0].clientY - D.y0, dx = e.touches[0].clientX - D.x0;
    if (!D.on) { if (Math.abs(dy) < 8) return; if (dy < 0 || Math.abs(dx) > Math.abs(dy) || D.sc.scrollTop > 0 || D.s.scrollTop > 0) { D = null; return; } D.on = true; D.s.style.transition = 'none'; }
    e.preventDefault(); D.dy = Math.max(0, dy); D.s.style.transform = `translateY(${D.dy}px)`;
  }, { passive: false });
  const end = () => {
    if (!D || !D.on) { D = null; return; } const d = D; D = null;
    const v = d.dy / Math.max(1, Date.now() - d.t0), shut = d.dy > Math.min(140, d.s.offsetHeight * .3) || (v > .6 && d.dy > 40);
    d.s.style.transition = 'transform .22s cubic-bezier(.2,.8,.2,1)'; d.s.style.transform = shut ? `translateY(${d.s.offsetHeight + 40}px)` : '';
    setTimeout(() => { d.s.style.transition = ''; if (!shut) return; d.s.style.transform = '';
      const sh = d.s.closest('.ce1-sh'); if (sh) sh.classList.remove('on'); else { const m = d.s.closest('.modal-back'); if (m) m.remove(); } }, 220);
  };
  document.addEventListener('touchend', end); document.addEventListener('touchcancel', end);
})();
/* v799: own "open the app" banner (replaces Apple's smart banner, which hid under Safari's bar); iPhone/iPad Safari tab only */
(() => {
  try {
    if (/Beat60sApp/.test(navigator.userAgent) || navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || !/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) || !('ontouchend' in document) || localStorage.getItem('mc_appbar') === '0') return;
    const bar = document.createElement('div'); bar.id = 'appbar';
    bar.innerHTML = '<button type="button" class="ab-x" aria-label="إغلاق">✕</button><span class="ab-t"><b>تحدي الستين</b><small>افتح التطبيق للتجربة الأفضل</small></span><a class="ab-go" href="https://apps.apple.com/app/id6837764184">افتح</a>';
    document.body.prepend(bar); document.documentElement.classList.add('has-appbar');
    bar.querySelector('.ab-x').addEventListener('click', () => { try { localStorage.setItem('mc_appbar', '0'); } catch (e) {} bar.remove(); document.documentElement.classList.remove('has-appbar'); });
  } catch (e) { console.log('appbar', e && e.message); }
})();

/* v800: on-device layout probe — open the site with ?dbg=1 (stays on for the tab), tap the box to refresh */
(() => {
  try {
    if (/[?&]dbg=1/.test(location.search)) sessionStorage.setItem('mc_dbg', '1');
    /* v867: inside the app there is no address bar — tap the logo 5 times quickly to turn the probe on (again to turn it off) */
    { let n = 0, t0 = 0; document.addEventListener('pointerdown', e => { const h = document.querySelector('#app .lg-rays'); if (!h) return; const r = h.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) return; const t = Date.now(); if (t - t0 > 2500) n = 0; if (!n) t0 = t; if (++n >= 5) { n = 0; /* v869: pointerdown + hit box (logo images ignore taps) */ sessionStorage.setItem('mc_dbg', sessionStorage.getItem('mc_dbg') === '1' ? '0' : '1'); location.reload(); } }); }
    if (sessionStorage.getItem('mc_dbg') !== '1') return;
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:6px;top:90px;z-index:99999;background:rgba(0,0,0,.85);color:#0f0;font:11px/1.35 monospace;padding:6px 8px;border-radius:8px;max-width:92vw;white-space:pre-wrap;direction:ltr;text-align:left';
    const unit = u => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;visibility:hidden;height:100' + u; document.body.appendChild(d); const h = d.offsetHeight; d.remove(); return h; };
    const env = s => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;visibility:hidden;padding-top:env(safe-area-inset-' + s + ')'; document.body.appendChild(d); const h = parseFloat(getComputedStyle(d).paddingTop) || 0; d.remove(); return h; };
    const at = (x, y) => { box.style.display = 'none'; const e = document.elementFromPoint(x, y); box.style.display = ''; if (!e) return 'none'; return e.tagName + '.' + String(e.className).slice(0, 40) + ' bg=' + getComputedStyle(e).backgroundColor; };
    const run = () => { const de = document.documentElement, vv = window.visualViewport, a = document.getElementById('app'), k = a && a.firstElementChild, r = k ? k.getBoundingClientRect() : null;
      box.textContent = ['vp ' + ((document.querySelector('meta[name=viewport]') || {}).content || '') + ' ua ' + (/iPad/.test(navigator.userAgent) ? 'iPad' : /iPhone/.test(navigator.userAgent) ? 'iPhone' : 'other') + ' mtp ' + navigator.maxTouchPoints, 'v' + ((document.querySelector('script[src*="app.js"]') || {}).src || '').split('?v=')[1],
        'hash ' + location.hash, 'standalone ' + navigator.standalone + ' dm ' + (matchMedia('(display-mode: standalone)').matches),
        'screen ' + screen.width + 'x' + screen.height + ' dpr ' + devicePixelRatio,
        'inner ' + innerWidth + 'x' + innerHeight + ' client ' + de.clientWidth + 'x' + de.clientHeight,
        'vv ' + (vv ? Math.round(vv.width) + 'x' + Math.round(vv.height) + ' s' + vv.scale.toFixed(2) + ' top ' + Math.round(vv.offsetTop) : '-'),
        'vh ' + unit('vh') + ' dvh ' + unit('dvh') + ' svh ' + unit('svh') + ' lvh ' + unit('lvh'),
        'safe t' + env('top') + ' b' + env('bottom'),
        'doc scrollW ' + de.scrollWidth + ' scrollH ' + de.scrollHeight + ' bodyH ' + document.body.offsetHeight,
        'html bg ' + getComputedStyle(de).backgroundColor + ' body bg ' + getComputedStyle(document.body).backgroundColor,
        'first ' + (k ? String(k.className).slice(0, 40) + ' ' + Math.round(r.top) + '..' + Math.round(r.bottom) + ' w' + Math.round(r.width) : '-'),
        'bottom-5: ' + at(innerWidth / 2, innerHeight - 5),
        (() => { const n = document.querySelector('.s-nav,.t-nav'); if (!n) return 'nav none'; const q = n.getBoundingClientRect(), cs = getComputedStyle(n); let bad = []; for (let e = n.parentElement; e; e = e.parentElement) { const c = getComputedStyle(e); if (c.transform !== 'none' || c.filter !== 'none' || (c.backdropFilter && c.backdropFilter !== 'none') || c.perspective !== 'none' || /transform|filter/.test(c.willChange) || (c.contain && c.contain !== 'none')) bad.push(e.tagName + '#' + e.id + '.' + String(e.className).slice(0, 20)); } return 'nav ' + cs.position + ' ' + Math.round(q.top) + '..' + Math.round(q.bottom) + ' b=' + cs.bottom + ' scrollY ' + Math.round(scrollY) + ' trap[' + bad.join(',') + ']'; })(),
        'smartbanner ' + !!document.querySelector('meta[name=apple-itunes-app]') + ' appbar ' + !!document.getElementById('appbar'), 'cls ' + de.className + ' | ' + document.body.className].join('\n'); };
    box.addEventListener('click', run); document.body.appendChild(box); setInterval(run, 1500); run();
  } catch (e) {}
})();
