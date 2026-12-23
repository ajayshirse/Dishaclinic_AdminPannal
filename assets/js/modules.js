/* DISHA CMS – dashboard, homepage builder, settings, theme, SEO, profile */
window.Modules = window.Modules || {};
const dyn = r => $$('[data-w]', r).forEach(e => e.style.width = e.dataset.w);
const dd = (l, v) => `<dt>${l}</dt><dd>${v}</dd>`;
/* ---- Homepage Builder ---- */
Modules['homepage-builder'] = root => {
    const hp = DB.get('homepage', SEED.homepage()); let dirty = false;
    const heroF = [L('desktop', 'Desktop banner image', 'image'), L('mobile', 'Mobile banner image', 'image'), L('heading', 'Main heading', 'text', { required: true, full: true }), L('description', 'Description', 'textarea'), L('cta1', 'Primary CTA text', 'text'), L('cta1Link', 'Primary CTA link', 'text'), L('cta2', 'Secondary CTA text', 'text'), L('cta2Link', 'Secondary CTA link', 'text')];
    const persist = st => { hp.status = st; hp.updated = new Date().toISOString(); DB.set('homepage', hp); dirty = false; logActivity((st === 'Draft' ? 'Saved draft of' : 'Published') + ' homepage', 'Homepage Builder') };
    function draw() {
        root.innerHTML = pageHead('Homepage Builder', 'Edit hero content, enable, disable and reorder homepage sections.', `<button class="btn btn-ghost" id="pv">${ic('eye')}Preview</button><button class="btn btn-ghost" id="sd">${ic('save')}Save Draft</button><button class="btn btn-primary" id="pb">${ic('rocket')}Publish</button>`) + `<div class="card mb-4" id="hero"><div class="card-h"><h3>Hero section</h3>${badge(hp.status)}</div><div class="card-b">${Form.render(heroF, hp.hero)}</div></div><div class="card"><div class="card-h"><h3>Homepage sections</h3><span class="text-xs text-[#60736B]">Use arrows to reorder</span></div><div class="card-b grid gap-2" id="secs">${hp.sections.map((s, i) => `<div class="sec-row ${s.enabled ? '' : 'off'}"><div class="flex flex-col"><button class="icon-btn !h-5" data-up="${i}" ${i ? '' : 'disabled'} aria-label="Move up">${ic('chevron-up')}</button><button class="icon-btn !h-5" data-dn="${i}" ${i < hp.sections.length - 1 ? '' : 'disabled'} aria-label="Move down">${ic('chevron-down')}</button></div><div class="flex-1 min-w-0"><b>${esc(s.name)}</b><small class="block text-[#60736B] truncate">${esc(s.title)}</small></div><label class="switch" title="Enable or disable"><input type="checkbox" data-tg="${i}" ${s.enabled ? 'checked' : ''} aria-label="Enable ${esc(s.name)}"><span></span></label><button class="btn btn-ghost btn-sm" data-ed="${i}">${ic('pencil')}Edit</button></div>`).join('')}</div></div>`;
        const f = $('form', root); Form.bind(f); f.addEventListener('input', () => dirty = true); f.addEventListener('change', () => dirty = true); icons()
    }
    const syncHero = () => { Object.assign(hp.hero, Form.read($('form', root), heroF)) };
    root.addEventListener('click', async e => {
        const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
        if (d.up !== undefined || d.dn !== undefined) { syncHero(); const i = +(d.up ?? d.dn), j = d.up !== undefined ? i - 1 : i + 1;[hp.sections[i], hp.sections[j]] = [hp.sections[j], hp.sections[i]]; dirty = true; draw() }
        else if (d.ed !== undefined) { const s = hp.sections[d.ed], fl = [L('title', 'Section heading', 'text', { required: true, full: true }), L('content', 'Content', 'textarea', { rows: 4 }), L('image', 'Section image', 'image')]; Modal.open({ title: 'Edit: ' + s.name, size: 'lg', body: Form.render(fl, s), footer: '<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" data-ok>Apply</button>', onMount(m) { const fm = $('form', m); Form.bind(fm); $('[data-ok]', m).onclick = () => { if (!Form.validate(fm, fl)) return; syncHero(); Object.assign(s, Form.read(fm, fl)); dirty = true; Modal.close(); draw(); Toast.show('Section updated. Save draft to keep changes.') } } }) }
        else if (b.id === 'sd') { syncHero(); if (!Form.validate($('form', root), heroF)) return; persist('Draft'); draw(); Toast.show('Draft saved in this browser.') }
        else if (b.id === 'pb') { syncHero(); if (!Form.validate($('form', root), heroF)) return; if (await confirmBox('Mark the homepage as <b>Published</b>?', { title: 'Publish homepage?', ok: 'Publish' })) { persist('Published'); draw(); Toast.show('Homepage marked as published.') } }
        else if (b.id === 'pv') { syncHero(); const h = hp.hero; Modal.open({ title: 'Homepage preview', size: 'xl', body: `<div class="pv"><div class="pv-nav"><b>${esc((DB.get('settings', SEED.settings())).clinic)}</b><small>Home \u00b7 Services \u00b7 Contact</small></div><div class="pv-hero">${h.desktop ? `<img src="${esc(h.desktop)}" alt="" class="rounded-xl mb-4 w-full max-h-48 object-cover">` : ''}<h4>${esc(h.heading)}</h4><p>${esc(h.description)}</p>${h.cta1 ? `<span class="pv-btn">${esc(h.cta1)}</span> ` : ''}${h.cta2 ? `<span class="pv-btn !bg-white">${esc(h.cta2)}</span>` : ''}</div><div class="p-4 grid gap-3">${hp.sections.filter(s => s.enabled).map(s => `<div class="card card-b"><h4>${esc(s.title)}</h4><p class="hint">${esc(s.content)}</p></div>`).join('') || empty('layout-template', 'No sections enabled', 'Enable a section to see it here.')}</div></div>`, footer: '<button class="btn btn-ghost" data-close>Close preview</button>' }) }
    });
    root.addEventListener('change', e => { const t = e.target.dataset.tg; if (t !== undefined) { hp.sections[t].enabled = e.target.checked; dirty = true; syncHero(); draw() } });
    window.addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = '' } }); draw()
};
/* ---- Generic settings-style form ---- */
function formPage(root, o) {
    const { key, seed, fields, title, sub, after, saveText = 'Save settings', onSave, log } = o;
    let vals = DB.get(key, SEED[seed]());
    root.innerHTML = pageHead(title, sub) + `<div class="card"><div class="card-b">${Form.render(fields, vals)}</div><div class="modal-f !rounded-b-2xl"><button class="btn btn-ghost" id="rs">Reset</button><button class="btn btn-primary" id="sv">${ic('save')}${saveText}</button></div></div>` + (after ? after() : '');
    const f = $('form', root); Form.bind(f);
    $('#sv', root).onclick = () => { if (!Form.validate(f, fields)) return; vals = { ...vals, ...Form.read(f, fields) }; if (!DB.set(key, vals)) return; logActivity(log, title); onSave && onSave(vals); Toast.show(title + ' saved.') };
    $('#rs', root).onclick = async () => { if (await confirmBox('Discard your saved values and restore the defaults?', { title: 'Reset to defaults?', danger: true, ok: 'Reset' })) { DB.set(key, SEED[seed]()); logActivity('Reset to defaults', title); onSave && onSave(SEED[seed]()); formPage(root, o); Toast.show('Defaults restored.') } };
    icons(); return f
}
Modules['website-settings'] = root => formPage(root, {
    key: 'settings', seed: 'settings', title: 'Website Settings', sub: 'Global clinic information used across the website.', log: 'Updated website settings',
    fields: [L('clinic', 'Clinic name', 'text', { required: true }), L('website', 'Public website URL', 'url', { hint: 'Used by the View Website quick action' }), L('logo', 'Website logo', 'image'), L('favicon', 'Favicon', 'image'), L('phone', 'Contact number', 'tel', { required: true }), L('whatsapp', 'WhatsApp number', 'tel'), L('email', 'Email address', 'email', { required: true }), L('hours', 'Opening hours', 'text'), L('address', 'Clinic address', 'textarea', { full: true }), L('map', 'Google Maps URL', 'url', { full: true }), L('facebook', 'Facebook URL', 'url'), L('instagram', 'Instagram URL', 'url'), L('youtube', 'YouTube URL', 'url'), L('footer', 'Footer content', 'textarea', { full: true })]
});
Modules['my-profile'] = root => formPage(root, {
    key: 'profile', seed: 'profile', title: 'My Profile', sub: 'Your administrator details.', saveText: 'Save changes', log: 'Updated admin profile', onSave: () => Shell.paintProfile(),
    fields: [L('image', 'Profile image', 'image'), L('name', 'Full name', 'text', { required: true }), L('email', 'Email', 'email', { required: true }), L('phone', 'Phone', 'tel'), L('designation', 'Designation', 'text')]
});
/* ---- Theme ---- */
Modules['theme-appearance'] = root => {
    let t = DB.get('theme', SEED.theme());
    const fl = [L('primary', 'Primary colour', 'color'), L('secondary', 'Secondary colour', 'color'), L('accent', 'Accent colour', 'color'), L('font', 'Font family', 'select', { options: ['Inter', 'Plus Jakarta Sans', 'Georgia', 'Arial', 'Verdana'] }), L('btn', 'Button style', 'select', { options: [['rounded', 'Rounded'], ['pill', 'Pill'], ['square', 'Square']] }), L('radius', 'Border radius (px)', 'number'), L('card', 'Card style', 'select', { options: [['shadow', 'Soft shadow'], ['border', 'Outlined'], ['flat', 'Flat']] })];
    root.innerHTML = pageHead('Theme & Appearance', 'Customise the public website look. The live preview updates as you change values.') + notice('This styles the <b>website preview</b> only. The admin panel keeps its own consistent theme.') + `<div class="grid lg:grid-cols-5 gap-4"><div class="card lg:col-span-2"><div class="card-b">${Form.render(fl, t).replace('md:grid-cols-2', '')}</div><div class="modal-f !rounded-b-2xl"><button class="btn btn-ghost" id="rs">Reset theme</button><button class="btn btn-primary" id="sv">${ic('save')}Save theme</button></div></div><div class="card lg:col-span-3"><div class="card-h"><h3>Live preview</h3></div><div class="card-b"><div class="pv" id="pv"><div class="pv-nav"><b>DISHA Clinic</b><small>Home \u00b7 Services \u00b7 Contact</small></div><div class="pv-hero"><h4>Care that feels personal</h4><p>Sample heading and text for the preview.</p><span class="pv-btn">Book Appointment</span></div><div class="pv-cards"><div class="pv-card"><i></i><b>General Care</b></div><div class="pv-card"><i></i><b>Physiotherapy</b></div><div class="pv-card"><i></i><b>Dental Care</b></div></div></div></div></div></div>`;
    const f = $('form', root), pv = $('#pv'); Form.bind(f);
    const apply = () => { const v = Form.read(f, fl); pv.style.setProperty('--tp', v.primary); pv.style.setProperty('--ts', v.secondary); pv.style.setProperty('--ta', v.accent); pv.style.setProperty('--tr', (Number(v.radius) || 0) + 'px'); pv.style.fontFamily = v.font + ',sans-serif'; pv.dataset.btn = v.btn; pv.dataset.card = v.card; return v };
    f.addEventListener('input', apply); f.addEventListener('change', apply); apply();
    $('#sv', root).onclick = () => { if (DB.set('theme', apply())) { logActivity('Saved theme settings', 'Theme & Appearance'); Toast.show('Theme saved.') } };
    $('#rs', root).onclick = async () => { if (await confirmBox('Restore the default DISHA theme?', { title: 'Reset theme?', danger: true, ok: 'Reset' })) { DB.set('theme', SEED.theme()); logActivity('Reset theme', 'Theme & Appearance'); Modules['theme-appearance'](root); icons(); Toast.show('Theme reset.') } }; icons()
};
/* ---- SEO ---- */
Modules['seo-management'] = root => {
    const g = [L('titleTpl', 'Title template', 'text', { hint: 'Use %page% as the page name' }), L('canonical', 'Canonical base URL', 'url'), L('desc', 'Default meta description', 'textarea', { rows: 2, full: true }), L('index', 'Search engine indexing', 'select', { options: ['Allow', 'Block'] }), L('ogImage', 'Default social sharing image', 'image')];
    const top = document.createElement('div'), sub = document.createElement('div'); root.append(top, sub);
    formPage(top, { key: 'global', seed: 'global', title: 'SEO Management', sub: 'Global defaults and page-wise search settings.', fields: g, log: 'Updated global SEO settings', saveText: 'Save SEO settings' });
    sub.className = 'mt-6'; Modules.seoPages(sub); icons()
};
