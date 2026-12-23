/* DISHA CMS - Login page + Forgot password. Talks to the Spring Boot backend; sign-in lives in HttpOnly cookies (nothing secret is kept in JS). */
const API_BASE = 'http://' + (location.hostname || 'localhost') + ':9094';
window.DISHACMS_API_BASE = API_BASE;
const NET_ERR = 'Could not reach the server';
const $ = s => document.querySelector(s);
const show = (id, t) => { const e = $('#' + id); e.textContent = t || ''; e.hidden = !t };
lucide.createIcons();

/* ---------- API helper (credentials always included; errors carry the backend message) ---------- */
async function call(path, method, body) {
    let res;
    try { res = await fetch(API_BASE + path, { method, credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }) }
    catch (e) { throw new Error(NET_ERR) }
    let data = null; try { data = await res.json() } catch (e) { }
    if (!res.ok) { const er = new Error((data && data.message) || 'Something went wrong. Please try again.'); er.status = res.status; throw er }
    return data || {};
}
/* Used only for the "already signed in?" check: 401 -> try refresh once -> retry once. Never redirects (we are already on the login page). */
async function me() {
    try {
        let r = await fetch(API_BASE + '/api/auth/me', { credentials: 'include', headers: { 'Content-Type': 'application/json' } });
        if (r.status === 401) {
            const rf = await fetch(API_BASE + '/api/auth/refresh', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' } });
            if (!rf.ok) return null;
            r = await fetch(API_BASE + '/api/auth/me', { credentials: 'include', headers: { 'Content-Type': 'application/json' } });
        }
        if (!r.ok) return null;
        const d = await r.json(); return d.admin || null;
    } catch (e) { return null }
}
/* The shared header (app.js) reads the name/photo from this non-secret cache, so keep it in step with the real admin. */
const cacheAdmin = a => { try { localStorage.setItem('disha:profile', JSON.stringify({ name: a.fullName || '', email: a.email || '', phone: a.phone || '', designation: a.designation || '', image: a.image ? (/^https?:|^data:/.test(a.image) ? a.image : API_BASE + a.image) : '' })) } catch (e) { } };
const enter = a => { cacheAdmin(a); sessionStorage.setItem('disha_auth', '1'); location.href = 'pages/dashboard.html' };

/* ---------- Login Number rules ---------- */
const digitsOnly = el => el.addEventListener('input', () => { const v = el.value.replace(/\D/g, ''); if (v !== el.value) el.value = v });
const checkNumber = v => {
    if (!v) return 'Enter your Login Number.';
    if (!/^\d+$/.test(v)) return 'Login Number can contain digits only.';
    if (v.length < 4 || v.length > 12) return 'Login Number must be 4 to 12 digits.';
    if (v[0] === '0') return 'Login Number cannot start with 0.';
    return ''
};
digitsOnly($('#ln'));
digitsOnly($('#f2o'));

/* ---------- views: login form / forgot step 1 / forgot step 2 ---------- */
const VIEWS = ['lf', 'f1', 'f2'];
const view = id => { VIEWS.forEach(v => { $('#' + v).hidden = v !== id }); lucide.createIcons(); const f = { lf: '#ln', f1: '#f1n', f2: '#f2o' }[id]; f && $(f).focus() };
const busy = (id, on, label) => { const b = $('#' + id); if (on) { b.dataset.t = b.textContent; b.textContent = label; b.disabled = true } else { b.textContent = b.dataset.t || b.textContent; b.disabled = false } };
document.querySelectorAll('[data-eye]').forEach(b => b.onclick = () => { const p = $('#' + b.dataset.eye); p.type = p.type === 'password' ? 'text' : 'password' });
document.querySelectorAll('[data-back]').forEach(a => a.onclick = e => { e.preventDefault(); stopTimer(); view('lf') });

/* ---------- Login ---------- */
$('#eye').onclick = () => { const p = $('#pw'); p.type = p.type === 'password' ? 'text' : 'password' };
$('#fp').onclick = e => { e.preventDefault(); show('okm', '');['f1e', 'f1x'].forEach(i => show(i, '')); $('#f1n').value = ''; view('f1') };
$('#lf').onsubmit = async e => {
    e.preventDefault();['lne', 'pwe', 'fe'].forEach(i => show(i, '')); show('okm', '');
    const ln = $('#ln').value.trim(), pw = $('#pw').value; let ok = true;
    const m = checkNumber(ln); if (m) { show('lne', m); ok = false }
    if (!pw) { show('pwe', 'Enter your password.'); ok = false }
    if (!ok) return;
    busy('lb', true, 'Signing in...');
    try { const d = await call('/api/auth/login', 'POST', { loginNumber: ln, password: pw, rememberMe: $('#rm').checked }); enter(d.admin || {}) }
    catch (x) { show('fe', x.message); busy('lb', false) }
};

/* Already signed in? Go straight to the dashboard. */
/* Coming from an admin page (the Logout buttons in app.js only clear the UI flag): end the server session too, instead of bouncing back to the dashboard. */
if (/\/pages\//.test(document.referrer)) { call('/api/auth/logout', 'POST').catch(() => { }) }
else me().then(a => { if (a) enter(a) });

/* ---------- Forgot password ---------- */
let fpEmail = '', timer = null;
const stopTimer = () => { clearInterval(timer); timer = null };
const startTimer = (secs = 60) => {
    stopTimer(); const b = $('#f2r'); let n = secs;
    const tick = () => { if (n > 0) { b.disabled = true; b.textContent = 'Resend OTP in ' + n + 's'; n-- } else { stopTimer(); b.disabled = false; b.textContent = 'Resend OTP' } };
    tick(); timer = setInterval(tick, 1000)
};

/* password strength hint (backend rules: 8+ chars, a letter and a number; extra points only for the hint) */
$('#f2p').addEventListener('input', () => {
    const v = $('#f2p').value, h = $('#f2h');
    if (!v) { h.textContent = 'Use 8 or more characters with at least one letter and one number.'; return }
    const n = [v.length >= 8, /[a-z]/.test(v) && /[A-Z]/.test(v), /\d/.test(v), /[^A-Za-z0-9]/.test(v)].filter(Boolean).length;
    const ok = v.length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v);
    h.textContent = 'Strength: ' + ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'][n] + (ok ? '' : '. Needs 8+ characters with a letter and a number.')
});

/* Step 1 -> send OTP */
$('#f1').onsubmit = async e => {
    e.preventDefault();['f1e', 'f1x'].forEach(i => show(i, ''));
    const em = $('#f1n').value.trim();
    if (!em) { show('f1e', 'Enter your recovery email address.'); return }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { show('f1e', 'Enter a valid email address.'); return }
    busy('f1b', true, 'Sending...');
    try {
        const d = await call('/api/auth/forgot-password', 'POST', { email: em });
        fpEmail = em; $('#f2m').textContent = d.message || '';
        ['f2oe', 'f2pe', 'f2ce', 'f2x'].forEach(i => show(i, ''));
        ['f2o', 'f2p', 'f2c'].forEach(i => $('#' + i).value = '');
        view('f2'); startTimer(60);
    } catch (x) { show('f1x', x.message) }
    busy('f1b', false)
};

/* Resend OTP (same message every time, never reveals whether the number exists) */
$('#f2r').onclick = async () => {
    show('f2x', '');
    const b = $('#f2r'); b.disabled = true;
    try { const d = await call('/api/auth/forgot-password', 'POST', { email: fpEmail }); $('#f2m').textContent = d.message || ''; startTimer(60) }
    catch (x) { show('f2x', x.message); b.disabled = false }
};

/* Step 2 -> reset password */
$('#f2').onsubmit = async e => {
    e.preventDefault();['f2oe', 'f2pe', 'f2ce', 'f2x'].forEach(i => show(i, ''));
    const otp = $('#f2o').value.trim(), pw = $('#f2p').value, cf = $('#f2c').value; let ok = true;
    if (!/^\d{6}$/.test(otp)) { show('f2oe', 'Enter the 6-digit OTP.'); ok = false }
    if (pw.length < 8) show('f2pe', 'Use at least 8 characters.'), ok = false;
    else if (pw.length > 72) show('f2pe', 'Use at most 72 characters.'), ok = false;
    else if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) show('f2pe', 'Use at least one letter and one number.'), ok = false;
    if (cf !== pw) { show('f2ce', 'Passwords do not match.'); ok = false }
    if (!ok) return;
    busy('f2b', true, 'Changing...');
    try {
        await call('/api/auth/reset-password', 'POST', { email: fpEmail, otp, password: pw, confirmPassword: cf });
        /* Step 3: back to the sign-in form with the Login Number prefilled */
        stopTimer();['f2o', 'f2p', 'f2c'].forEach(i => $('#' + i).value = '');
        $('#pw').value = '';['lne', 'pwe', 'fe'].forEach(i => show(i, ''));
        show('okm', 'Password changed. Please sign in.'); view('lf'); $('#ln').focus();
    } catch (x) { show('f2x', x.message) }
    busy('f2b', false)
};