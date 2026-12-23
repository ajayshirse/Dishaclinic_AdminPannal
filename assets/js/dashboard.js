/* DISHA CMS – Dashboard (compact, premium). Reads live data from the same stores as the other modules:
   Content (services, blogs, pages, testimonials, homepage), SeoStore (schema / robots / sitemap / tracking) and the activity log. */
window.Modules = window.Modules || {};
Modules.dashboard = root => {
  const C = Content.load(), now = new Date();
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const prof = DB.get('profile', SEED.profile());
  const first = String(prof.name || 'Admin').split(' ')[0];
  const hr = now.getHours(), greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const dateLong = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;

  /* ---------- data ---------- */
  const CORE = [['home', 'Homepage', 'homepage-builder.html'], ['about', 'About Us'], ['servicesPage', 'Services page'], ['blogsPage', 'Blogs page'], ['contact', 'Contact Us'], ['booking', 'Book Appointment'], ['privacy', 'Privacy Policy'], ['terms', 'Terms & Conditions']];
  const svcs = C.d.services || [], posts = C.d.posts || [], tms = C.d.testimonials || [];
  const pagesLive = CORE.filter(([u]) => !C.dirty(u)).length;
  const T = {
    services: { total: svcs.length, live: svcs.filter(s => s.visible).length },
    blogs: { total: posts.length, live: posts.filter(p => p.visible).length },
    tms: { total: tms.length, live: tms.filter(t => t.status === 'Approved').length },
    pages: { total: CORE.length, live: pagesLive }
  };
  const homeLive = !C.dirty('home');

  /* pending work */
  const pend = [];
  CORE.forEach(([u, n, href]) => { if (C.dirty(u)) pend.push({ k: 'Page', i: u === 'home' ? 'layout-template' : 'file-text', t: n, s: 'Changes saved as draft, not published yet', pill: 'Unpublished', href: href || 'page-management.html' }) });
  svcs.forEach(s => { const hid = !s.visible, d = C.dirty('svc:' + s.slug); if (hid || d) pend.push({ k: 'Service', i: 'stethoscope', t: s.name, s: hid ? 'Hidden from the website' : 'Changes saved as draft, not published yet', pill: hid ? 'Draft' : 'Unpublished', href: 'services.html?slug=' + encodeURIComponent(s.slug) }) });
  posts.forEach(p => { const hid = !p.visible, d = C.dirty('post:' + p.slug); if (hid || d) pend.push({ k: 'Blog', i: 'newspaper', t: p.title, s: hid ? 'Hidden from the website' : 'Changes saved as draft, not published yet', pill: hid ? 'Draft' : 'Unpublished', href: 'blogs.html?slug=' + encodeURIComponent(p.slug) }) });
  tms.filter(t => t.status === 'Pending').forEach(t => pend.push({ k: 'Testimonial', i: 'message-square-quote', t: t.name || 'Review', s: 'Waiting for your approval', pill: 'Needs approval', href: 'testimonials.html', pc: 'n' }));
  const PMAX = 6;

  /* SEO */
  const S = (window.SeoStore && SeoStore.load().d) || null;
  const seoRows = C.d.seo || [];
  const seoDone = seoRows.filter(e => (e.title || '').trim() && (e.desc || '').trim()).length;
  const seoReview = seoRows.filter(e => !(e.title || '').trim() || !(e.desc || '').trim() || (e.title || '').length > 65 || (e.desc || '').length > 165).length;
  const schemaOn = S ? Object.values((S.schema || {}).pages || {}).filter(e => e && e.enabled !== false).length : 0;
  const trk = S ? S.tracking || {} : {};
  const trkOn = ['ga', 'gsc', 'bing', 'gtm'].filter(k => trk[k] && trk[k].enabled && (trk[k].id || trk[k].code)).length;
  const robotsOn = !!(S && S.robots && (S.robots.content || '').trim()), mapOn = !!(S && S.sitemap && (S.sitemap.content || '').trim());
  const seoDirty = !!(window.SeoStore && SeoStore.dirty());
  const seoTools = [
    ['Schema (JSON-LD)', 'braces', schemaOn ? schemaOn + ' pages enabled' : 'Not set up', !!schemaOn, 'schema'],
    ['robots.txt', 'bot', robotsOn ? 'Ready' : 'Not set up', robotsOn, 'robots'],
    ['XML Sitemap', 'network', mapOn ? 'Ready' : 'Not set up', mapOn, 'sitemap'],
    ['Analytics & Tracking', 'bar-chart-3', trkOn ? trkOn + ' of 4 connected' : 'Not connected', !!trkOn, 'analytics']
  ];

  /* latest blogs */
  const pd = s => { const d = new Date(s); return isNaN(d) ? 0 : d.getTime() };
  const latest = posts.slice().sort((a, b) => pd(b.date) - pd(a.date)).slice(0, 4);

  /* activity */
  const acts = (getList('versions') || []).slice(0, 6);
  const rel = d => { const x = new Date(d); if (isNaN(x)) return '-'; const m = Math.round((now - x) / 6e4); if (m < 1) return 'Just now'; if (m < 60) return m + 'm ago'; const h = Math.round(m / 60); if (h < 24) return h + 'h ago'; const dd = Math.round(h / 24); return dd < 8 ? dd + 'd ago' : fmtDate(d) };
  const clean = s => String(s || '').replace(/^(Saved draft|Published|Restored previous version to draft): ?/, m => m.replace(': ', ' · '));

  /* ---------- markup ---------- */
  const lv = (v, w) => `<b>${v.live}</b> ${w}${v.total - v.live > 0 ? ` <i>·</i> ${v.total - v.live} not live` : ''}`;
  const lvT = (v, w) => `${v.live} ${w}${v.total - v.live > 0 ? ', ' + (v.total - v.live) + ' not live' : ''}`;
  const stats = [
    { l: 'Services', i: 'stethoscope', n: T.services.total, d: lv(T.services, 'live'), t: lvT(T.services, 'live'), p: pct(T.services.live, T.services.total), h: 'services.html', a: '#0B5D3B', a2: '#1E9E62' },
    { l: 'Blogs', i: 'newspaper', n: T.blogs.total, d: lv(T.blogs, 'live'), t: lvT(T.blogs, 'live'), p: pct(T.blogs.live, T.blogs.total), h: 'blogs.html', a: '#12805A', a2: '#3CC184' },
    { l: 'Testimonials', i: 'message-square-quote', n: T.tms.total, d: lv(T.tms, 'approved'), t: lvT(T.tms, 'approved'), p: pct(T.tms.live, T.tms.total), h: 'testimonials.html', a: '#D98A12', a2: '#F5BE55' },
    { l: 'SEO ready', i: 'search-check', n: seoDone, d: `<b>${seoDone}</b> ready${seoReview ? ` <i>·</i> ${seoReview} to review` : ''}`, t: `${seoDone} of ${seoRows.length} pages have SEO${seoReview ? ', ' + seoReview + ' need review' : ''}`, p: pct(seoDone, seoRows.length), h: 'seo-management.html', a: '#0F6F82', a2: '#2BB3C4' }
  ].map(x => `<a class="db-stat" style="--ac:${x.a};--ac2:${x.a2}" href="${x.h}" aria-label="${x.l}: ${x.n}. ${x.t}. Open module"><div class="db-ico">${ic(x.i)}</div><div class="db-st-t"><span class="l">${x.l}</span><span class="n" data-count="${x.n}">${x.n}</span></div><span class="db-pc">${x.p}%</span><div class="db-st-f"><span class="d">${x.d}</span><div class="db-trk" aria-hidden="true"><span class="db-fill" data-w="${x.p}"></span></div></div></a>`).join('');

  const pendH = pend.length ? `<ul class="db-list">${pend.slice(0, PMAX).map(p => `<li class="db-item"><span class="db-pi">${ic(p.i)}</span><div class="tx"><b>${esc(p.t)}</b><small>${esc(p.k)} · ${esc(p.s)}</small></div><span class="db-pill ${p.pc || 'p'}">${esc(p.pill)}</span><a class="db-edit" href="${p.href}" aria-label="Edit ${esc(p.t)}">${ic('pencil')}Edit</a></li>`).join('')}</ul>${pend.length > PMAX ? `<p class="db-more">+ ${pend.length - PMAX} more pending items</p>` : ''}`
    : `<div class="db-empty"><span class="ei">${ic('check')}</span><b>All caught up</b><span>Nothing is waiting to be published or approved.</span></div>`;

  const mIcon = m => { m = String(m || '').toLowerCase(); return /home/.test(m) ? 'layout-template' : /service/.test(m) ? 'stethoscope' : /blog/.test(m) ? 'newspaper' : /seo/.test(m) ? 'search-check' : /testimonial/.test(m) ? 'message-square-quote' : /setting/.test(m) ? 'settings' : /profile/.test(m) ? 'user-round' : /page|about|contact|booking|privacy|terms/.test(m) ? 'file-text' : 'activity' };
  const tagOf = d => /^Published/i.test(d) ? ['Published', 'c'] : /^Saved draft/i.test(d) ? ['Draft', 'p'] : /^Deleted/i.test(d) ? ['Deleted', 'r'] : /^Added/i.test(d) ? ['Added', 'n'] : /^Restored/i.test(d) ? ['Restored', 'v'] : ['Updated', 'g'];
  const strip = d => String(d || '').replace(/^(Published|Saved draft|Restored previous version to draft)\s*:\s*/i, '');

  /* latest blogs: one featured card + compact list */
  const bImg = p => { const s = p.hero_img || p.thumb; return s ? `<img src="${esc(Media.src(s))}" alt="" loading="lazy">` : `<span class="ph">${ic('image')}</span>` };
  const blogH = latest.length ? `<div class="db-bgrid">
    <a class="db-feat" href="blogs.html?slug=${encodeURIComponent(latest[0].slug)}">${bImg(latest[0])}<span class="shade"></span>
     <span class="top"><span class="db-pill ${latest[0].visible ? 'c' : 'p'}">${latest[0].visible ? 'Published' : 'Draft'}</span></span>
     <span class="bot"><small>${esc(latest[0].category || 'Blog')} · ${esc(latest[0].date || '')}</small><b>${esc(latest[0].title)}</b></span></a>
    <ul class="db-blogs">${latest.slice(1).map(p => `<li><a class="db-bl" href="blogs.html?slug=${encodeURIComponent(p.slug)}"><span class="db-th">${p.thumb ? `<img src="${esc(Media.src(p.thumb))}" alt="" loading="lazy">` : ic('image')}</span><span class="tx"><b>${esc(p.title)}</b><small>${esc(p.category || 'Blog')} · ${esc(p.date || '')}</small></span><span class="dot ${p.visible ? 'on' : ''}" title="${p.visible ? 'Published' : 'Draft'}"></span></a></li>`).join('')}</ul></div>`
    : `<div class="db-empty soft"><span class="ei">${ic('newspaper')}</span><b>No blogs yet</b><span>Create your first article to see it here.</span><a class="go" href="blogs.html?new=1">${ic('plus')}Create blog</a></div>`;

  /* SEO overview */
  const seoPct = pct(seoDone, seoRows.length);
  const seoH = `<div class="db-seo-top"><div class="db-ring" style="--p:${seoPct}"><b>${seoPct}%</b></div>
    <div class="db-seo-k"><div><b>${seoDone}<small>/${seoRows.length}</small></b><span>Pages with SEO</span></div><div class="${seoReview ? 'warn' : ''}"><b>${seoReview}</b><span>Need review</span></div></div></div>
   <div class="db-tools">${seoTools.map(t => `<a href="seo-management.html?tab=${t[4]}" class="${t[3] ? 'ok' : 'off'}"><span class="db-ti">${ic(t[1])}</span><span class="tn">${t[0]}</span><span class="st"><i></i>${t[2]}</span></a>`).join('')}</div>
   ${seoDirty ? `<p class="db-warn">${ic('alert-triangle')}SEO changes are saved as draft and not published yet.</p>` : ''}`;

  /* recent activity */
  const actH = acts.length ? `<ul class="db-tl">${acts.map(a => { const [tg, tc] = tagOf(a.desc); return `<li><span class="mi ${tc}">${ic(mIcon(a.module))}</span><div class="tx"><b>${esc(strip(a.desc))}</b><small>${esc(a.module || '')}</small></div><span class="db-pill ${tc}">${tg}</span><time>${esc(rel(a.date))}</time></li>` }).join('')}</ul>`
    : `<div class="db-empty soft"><span class="ei">${ic('history')}</span><b>No activity yet</b><span>Your saves and publishes will appear here.</span><a class="go" href="homepage-builder.html">${ic('layout-template')}Open Homepage Builder</a></div>`;

  /* ---------- charts (self-drawn SVG: works offline, no library) ---------- */
  const rows = [
    ['Services', T.services, '#0B5D3B', '#1E9E62'],
    ['Blogs', T.blogs, '#1E9E62', '#5ED39A'],
    ['Testimonials', T.tms, '#E39A1C', '#F7C45C'],
    ['Pages', T.pages, '#5FB48A', '#B9E3CB']
  ];
  const grand = rows.reduce((a, r) => a + r[1].total, 0);

  /* radial rings: one ring per content type, arc length = size relative to the biggest type */
  const mx = Math.max(1, ...rows.map(r => r[1].total)), SWEEP = .75, RR = [52, 43, 34, 25], RW = 6.5;
  const rings = rows.map((r, i) => { const rad = RR[i], C = 2 * Math.PI * rad, f = r[1].total / mx;
    return `<g transform="rotate(135 60 60)"><circle cx="60" cy="60" r="${rad}" fill="none" stroke="#E4EFE8" stroke-width="${RW}" stroke-linecap="round" stroke-dasharray="${C * SWEEP} ${C}"/>
     <circle class="seg" ${r[1].total ? '' : 'hidden'} data-i="${i}" tabindex="0" cx="60" cy="60" r="${rad}" fill="none" stroke="url(#dbd${i})" stroke-width="${RW}" stroke-linecap="round" stroke-dasharray="${Math.max(C * SWEEP * f, .01)} ${C}" style="--len:${C * SWEEP * f};--C:${C}"><title>${r[0]}: ${r[1].total} (${pct(r[1].total, grand)}%)</title></circle></g>` }).join('');
  const dDefs = rows.map((r, i) => `<linearGradient id="dbd${i}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="120" y2="120"><stop offset="0" stop-color="${r[2]}"/><stop offset="1" stop-color="${r[3]}"/></linearGradient>`).join('');
  const donutH = grand ? `<div class="db-mix"><div class="db-donut" id="dbDonut"><svg viewBox="0 0 120 120" role="img" aria-label="Content by type"><defs>${dDefs}</defs>${rings}</svg><div class="mid"><b id="dbMidN">${grand}</b><span id="dbMidL">items</span></div></div>
    <ul class="db-legend" id="dbLegend">${rows.map((r, i) => `<li data-i="${i}" style="--c1:${r[2]};--c2:${r[3]}"><i></i><span class="n">${r[0]}</span><b>${r[1].total}</b><em>${pct(r[1].total, grand)}%</em></li>`).join('')}</ul></div>`
    : `<div class="db-empty soft"><span class="ei">${ic('pie-chart')}</span><b>No content yet</b><span>Add services or blogs to see the split.</span></div>`;

  /* stacked column chart: y-axis, gridlines, live (green) + not live (gold) */
  const anyOff = rows.some(r => r[1].total - r[1].live > 0);
  const allLiveN = rows.reduce((a, r) => a + r[1].live, 0), ratePct = pct(allLiveN, grand);
  const yRaw = Math.max(4, mx) / 4, yMag = Math.pow(10, Math.floor(Math.log10(yRaw)));
  const yStep = [1, 2, 5, 10].map(k => k * yMag).find(v => v >= yRaw), yMax = Math.ceil(Math.max(4, mx) / yStep) * yStep;
  const yTicks = []; for (let v = 0; v <= yMax; v += yStep) yTicks.push(v);
  const barH = `<div class="db-bwrap" id="dbBw"><div class="db-bhead"><span class="db-rate"><b>${ratePct}%</b>${anyOff ? 'of content is live' : 'All content is live'}</span><div class="db-leg"><span><i class="l"></i>Live</span>${anyOff ? '<span><i class="d"></i>Not live</span>' : ''}</div></div>
   <div class="db-plot">${yTicks.map(v => `<div class="gl${v ? '' : ' z'}" style="--y:${v / yMax * 100}"><span>${v}</span></div>`).join('')}
    <div class="db-cols">${rows.map((r, i) => { const live = r[1].live, off = r[1].total - live, tot = r[1].total;
     return `<div class="bc" tabindex="0" style="--i:${i}" data-n="${r[0]}" data-l="${live}" data-o="${off}" data-t="${tot}" role="img" aria-label="${r[0]}: ${live} live, ${off} not live"><div class="bar" style="height:${tot / yMax * 100}%">${tot ? `<div class="stk">${live ? `<span class="lv" style="flex:${live}"></span>` : ''}${off ? `<span class="nl" style="flex:${off}"></span>` : ''}</div>` : ''}<span class="bv">${tot}</span></div></div>` }).join('')}</div></div>
   <div class="db-names">${rows.map(r => `<div><b>${r[0]}</b><small>${pct(r[1].live, r[1].total)}% live</small></div>`).join('')}</div><div class="db-tip" id="dbTip" role="status"></div></div>`;

  /* website health */
  const allLive = T.services.live + T.blogs.live + T.tms.live + T.pages.live, allTot = grand;
  const lastPub = (getList('versions') || []).find(v => v.action === 'Published');
  const toolsOn = seoTools.filter(t => t[3]).length;
  const bar = (l, v, t, cls = '') => `<div class="db-hb"><div class="k"><span>${l}</span><b>${v}<small>/${t}</small><em class="${cls}">${pct(v, t)}%</em></b></div><div class="db-trk"><span class="db-fill ${cls}" data-w="${pct(v, t)}"></span></div></div>`;
  const healthH = `<div class="db-hs ${homeLive ? '' : 'warn'}"><span class="ck">${ic(homeLive ? 'check' : 'pencil')}</span><div><b>${homeLive ? 'Homepage is live' : 'Homepage has unpublished changes'}</b><small>${lastPub ? 'Last published ' + esc(rel(lastPub.date)) : 'Nothing published from this panel yet'}</small></div></div>
   <div class="db-hbs">${bar('Content live', allLive, allTot)}${bar('Pages with SEO', seoDone, seoRows.length)}${bar('SEO tools set up', toolsOn, 4, 'g')}</div>
   <p class="db-hn">${pend.length ? ic('clipboard-list') + pend.length + ' item' + (pend.length > 1 ? 's' : '') + ' waiting in Pending work' : ic('check-circle-2') + 'Everything is published and approved'}</p>`;

  root.innerHTML = `<div class="db-cq"><div class="db">
 <section class="db-hero">
  <div class="db-mark"><img src="../assets/images/logo/emblem.png" alt="DISHA Clinic logo"></div>
  <div class="db-hello"><h1>${greet}, ${esc(first)}</h1><p>${ic('calendar-days')}${esc(dateLong)}</p></div>
  <div class="db-hstat"><span class="db-live ${homeLive ? '' : 'warn'}"><i></i>${homeLive ? 'Homepage is live' : 'Homepage has unpublished changes'}</span>
   <a class="db-view" href="#view" data-view>${ic('external-link')}View Website</a></div>
 </section>

 <section class="db-stats">${stats}</section>

 <section class="db-grid">
  <div class="db-card chart k-teal"><div class="db-ch"><h3>${ic('pie-chart')}Content overview</h3><span class="db-sub">${grand} items in total</span></div><div class="db-cb">${donutH}</div></div>
  <div class="db-card chart"><div class="db-ch"><h3>${ic('bar-chart-3')}Live vs not live</h3><span class="db-sub">by content type</span></div><div class="db-cb">${barH}</div></div>

  <div class="db-card k-amber"><div class="db-ch"><h3>${ic('clipboard-list')}Pending work${pend.length ? `<span class="db-count">${pend.length}</span>` : ''}</h3></div><div class="db-cb">${pendH}</div></div>
  <div class="db-card"><div class="db-ch"><h3>${ic('zap')}Quick actions</h3></div><div class="db-cb"><div class="db-qa">
   <a href="services.html?new=1"><span class="qi">${ic('plus-circle')}</span><span class="tx"><b>Add Service</b><small>Create a new service page</small></span>${ic('chevron-right')}</a>
   <a href="blogs.html?new=1"><span class="qi">${ic('pen-line')}</span><span class="tx"><b>Create Blog</b><small>Write a new article</small></span>${ic('chevron-right')}</a>
   <a href="homepage-builder.html#hero"><span class="qi">${ic('image')}</span><span class="tx"><b>Change Homepage Banner</b><small>Update hero image and text</small></span>${ic('chevron-right')}</a>
   <a href="website-settings.html"><span class="qi">${ic('settings')}</span><span class="tx"><b>Edit Website Settings</b><small>Contact, hours and social links</small></span>${ic('chevron-right')}</a>
  </div></div></div>


<div class="db-card k-teal"><div class="db-ch"><h3>${ic('newspaper')}Latest blogs</h3><a class="db-va" href="blogs.html">View all${ic('arrow-right')}</a></div><div class="db-cb">${blogH}</div></div>
  <div class="db-card k-blue"><div class="db-ch"><h3>${ic('search-check')}SEO overview</h3><a class="db-va" href="seo-management.html">Open SEO${ic('arrow-right')}</a></div><div class="db-cb">${seoH}</div></div>

  <div class="db-card k-violet"><div class="db-ch"><h3>${ic('history')}Recent activity</h3></div><div class="db-cb">${actH}</div></div>
  <div class="db-card"><div class="db-ch"><h3>${ic('activity')}Website status</h3></div><div class="db-cb">${healthH}</div></div>
 </section>
</div></div>`;

  /* ---------- behaviour ---------- */
  $('[data-view]', root).onclick = e => {
    e.preventDefault(); const u = C.d.settings.siteUrl || '';
    /\.example/.test(u) || !/^https?:\/\//.test(u) ? Toast.show('Enter the approved website URL in Website Settings to enable this link.', 'error') : window.open(u, '_blank', 'noopener')
  };
  requestAnimationFrame(() => requestAnimationFrame(() => $$('.db-fill', root).forEach(f => f.style.width = f.dataset.w + '%')));
  $$('[data-count]', root).forEach(el => {
    const n = +el.dataset.count; if (reduce || !n) return; const t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 650); el.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))); k < 1 && requestAnimationFrame(step) };
    el.textContent = '0'; requestAnimationFrame(step)
  });

  /* donut: hover/focus a segment or legend row -> highlight both and show it in the centre */
  const dn = $('#dbDonut', root), lg = $('#dbLegend', root);
  if (dn && lg) {
    const midN = $('#dbMidN', root), midL = $('#dbMidL', root);
    const hi = i => { if (i == null) { dn.removeAttribute('data-h'); midN.textContent = grand; midL.textContent = 'items' } else { dn.dataset.h = i; midN.textContent = rows[i][1].total; midL.textContent = rows[i][0] } $$('li', lg).forEach(li => li.classList.toggle('on', li.dataset.i == i)) };
    $$('.seg', dn).forEach(c => { const i = +c.dataset.i; c.onmouseenter = c.onfocus = () => hi(i); c.onmouseleave = c.onblur = () => hi(null) });
    $$('li', lg).forEach(li => { const i = +li.dataset.i; li.onmouseenter = () => hi(i); li.onmouseleave = () => hi(null) });
  }
  /* capsule tooltip */
  const bw_ = $('#dbBw', root), tip = $('#dbTip', root);
  if (bw_ && tip) {
    const show = g => {
      const l = +g.dataset.l, o = +g.dataset.o, t = +g.dataset.t, w = bw_.getBoundingClientRect(), r = g.querySelector('.bar').getBoundingClientRect();
      tip.innerHTML = `<b>${g.dataset.n}</b><span style="--k:#1E9E62"><i></i>Live<em>${l}</em></span><span style="--k:#F0AC38"><i></i>Not live<em>${o}</em></span><small>${pct(l, t)}% live</small>`;
      tip.style.left = Math.min(Math.max(r.left - w.left + r.width / 2, 70), w.width - 70) + 'px'; tip.style.top = (r.top - w.top - 22) + 'px'; tip.classList.add('show'); $$('.bc', bw_).forEach(x => x.classList.toggle('on', x === g))
    };
    const hide = () => { tip.classList.remove('show'); $$('.bc', bw_).forEach(x => x.classList.remove('on')) };
    $$('.bc', bw_).forEach(g => { g.onmouseenter = g.onfocus = () => show(g); g.onmouseleave = g.onblur = hide })
  }
  icons();
};
