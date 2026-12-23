/* DISHA CMS – generic CRUD engine + module configs (services, products, blogs, testimonials, pages, SEO pages) */
window.Modules = window.Modules || {};
function crud(cfg) {
   return function (root) {
      const PER = 6, qs = new URLSearchParams(location.search);
      const st = { q: qs.get('q') || '', f: {}, p: 1, rows: cfg.store ? cfg.store.get() : getList(cfg.key) };
      const save = () => cfg.store ? cfg.store.set(st.rows) : DB.set(cfg.key, st.rows);
      const fields = () => cfg.fields.map(f => f.name === cfg.catField ? { ...f, options: getList(cfg.catKey) } : f);
      const actions = cfg.rowActions || [];
      root.innerHTML = pageHead(cfg.title, cfg.sub, (cfg.catKey ? `<button class="btn btn-ghost" id="cats">${ic('tags')}Categories</button>` : '') + (cfg.noAdd ? '' : `<button class="btn btn-primary" id="add">${ic('plus')}Add ${esc(cfg.singular)}</button>`)) + (cfg.note ? notice(cfg.note) : '') + `<div class="card"><div class="toolbar"><div class="search"><i data-lucide="search"></i><input class="input" id="q" placeholder="Search ${esc(cfg.title.toLowerCase())}\u2026" value="${esc(st.q)}" aria-label="Search"></div>${(cfg.filters || []).map(f => `<select class="input" data-f="${f.k}" aria-label="${esc(f.label)}"><option value="">${esc(f.label)}: All</option>${(typeof f.options === 'function' ? f.options() : f.options).map(o => `<option>${esc(o)}</option>`).join('')}</select>`).join('')}</div><div id="tbl"></div></div>`;
      function draw() {
         let rows = st.rows.slice(); if (rows[0] && 'order' in rows[0]) rows.sort((a, b) => (a.order || 0) - (b.order || 0));
         const q = st.q.toLowerCase(); if (q) rows = rows.filter(r => cfg.searchKeys.some(k => String(r[k] || '').toLowerCase().includes(q)));
         (cfg.filters || []).forEach(f => { if (st.f[f.k]) rows = rows.filter(r => String(r[f.k]) === st.f[f.k]) });
         const pages = Math.max(1, Math.ceil(rows.length / PER)); st.p = Math.min(st.p, pages); const sl = rows.slice((st.p - 1) * PER, st.p * PER);
         if (!rows.length) { $('#tbl').innerHTML = empty(cfg.icon, 'No ' + cfg.title.toLowerCase() + ' found', st.rows.length ? 'Try a different search or clear the filters.' : 'Get started by adding your first ' + cfg.singular.toLowerCase() + '.', cfg.noAdd ? '' : `<button class="btn btn-primary mt-4" data-add>${ic('plus')}Add ${esc(cfg.singular)}</button>`); icons(); const a = $('[data-add]'); a && (a.onclick = () => openForm()); return }
         $('#tbl').innerHTML = `<div class="tbl-wrap"><table class="tbl"><thead><tr>${cfg.columns.map(c => `<th>${esc(c.label)}</th>`).join('')}<th class="text-right">Actions</th></tr></thead><tbody>${sl.map(r => `<tr>${cfg.columns.map(c => `<td>${c.render ? c.render(r) : c.badge ? badge(r[c.k]) : esc(c.date ? fmtDate(r[c.k]) : r[c.k] ?? '')}</td>`).join('')}<td class="text-right whitespace-nowrap"><button class="icon-btn" data-a="view" data-id="${r.id}" title="View" aria-label="View">${ic('eye')}</button>${actions.map((a, i) => `<button class="icon-btn" data-a="x${i}" data-id="${r.id}" title="${a.label}" aria-label="${a.label}">${ic(a.icon)}</button>`).join('')}${cfg.noEdit ? '' : `<button class="icon-btn" data-a="edit" data-id="${r.id}" title="Edit" aria-label="Edit">${ic('pencil')}</button>`}${cfg.noDelete ? '' : `<button class="icon-btn danger" data-a="del" data-id="${r.id}" title="Delete" aria-label="Delete">${ic('trash-2')}</button>`}</td></tr>`).join('')}</tbody></table></div><div class="pager"><span>Showing ${(st.p - 1) * PER + 1}\u2013${(st.p - 1) * PER + sl.length} of ${rows.length}</span><div class="pg"><button data-p="${st.p - 1}" ${st.p < 2 ? 'disabled' : ''} aria-label="Previous">\u2039</button>${Array.from({ length: pages }, (_, i) => `<button data-p="${i + 1}" class="${i + 1 === st.p ? 'on' : ''}">${i + 1}</button>`).join('')}<button data-p="${st.p + 1}" ${st.p >= pages ? 'disabled' : ''} aria-label="Next">\u203a</button></div></div>`;
         icons()
      }
      function view(r) {
         const body = cfg.view ? cfg.view(r) : `<dl class="dl">${cfg.fields.map(f => { let v = r[f.name]; if (f.type === 'image') v = v ? `<img src="${esc(v)}" alt="" class="rounded-xl max-h-48">` : '\u2014'; else if (f.type === 'editor') v = `<div class="prose">${sanitize(v)}</div>`; else if (Array.isArray(v)) v = v.length ? '<ul class="list-disc pl-5">' + v.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : '\u2014'; else v = v === '' || v == null ? '\u2014' : esc(v); return `<dt>${esc(f.label)}</dt><dd>${v}</dd>` }).join('')}</dl>`;
         Modal.open({ title: cfg.singular + ' details', size: 'lg', body, footer: `<button class="btn btn-ghost" data-close>Close</button>` })
      }
      function openForm(rec) {
         const edit = !!rec, vals = rec ? { ...rec } : { ...(cfg.defaults || {}) }, fl = fields();
         Modal.open({
            title: (edit ? 'Edit ' : 'Add ') + cfg.singular, size: 'lg', body: Form.render(fl, vals), footer: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" data-save>${edit ? 'Save changes' : 'Add ' + esc(cfg.singular)}</button>`, onMount(m) {
               const form = $('form', m); Form.bind(form);
               $('[data-save]', m).onclick = () => {
                  if (!Form.validate(form, fl)) return; const v = Form.read(form, fl);
                  if (cfg.slugFrom && !v.slug) v.slug = slugify(v[cfg.slugFrom]);
                  if (cfg.slugFrom && st.rows.some(r => r.slug === v.slug && r.id !== rec?.id)) { const e = form.elements.slug; e.classList.add('err'); const p = document.createElement('p'); p.className = 'err-msg'; p.textContent = 'This URL slug is already used.'; e.parentElement.appendChild(p); return }
                  if ('order' in (cfg.defaults || {}) && (v.order === '' || v.order == null)) v.order = Math.max(0, ...st.rows.map(r => r.order || 0)) + 1;
                  if (edit) st.rows = st.rows.map(r => r.id === rec.id ? { ...r, ...v } : r); else st.rows.unshift({ id: uid(), ...v });
                  if (!save()) return; logActivity((edit ? 'Updated ' : 'Added ') + cfg.singular.toLowerCase() + ': ' + (v[cfg.titleKey] || ''), cfg.title); Modal.close(); Toast.show(cfg.singular + (edit ? ' updated.' : ' added.')); draw()
               }
            }
         })
      }
      function cats() {
         const ck = cfg.catKey, render = () => { const l = getList(ck); $('#cl').innerHTML = l.length ? l.map((c, i) => `<div class="flex items-center justify-between py-2 border-b border-[#DDEBE2]"><span>${esc(c)}</span><button class="icon-btn danger" data-rm="${i}" aria-label="Remove ${esc(c)}">${ic('trash-2')}</button></div>`).join('') : '<p class="hint">No categories yet.</p>'; icons(); $$('[data-rm]').forEach(b => b.onclick = async () => { const l = getList(ck), n = l[b.dataset.rm]; if (st.rows.some(r => r[cfg.catField] === n)) { Toast.show('This category is in use and cannot be removed.', 'error'); return } l.splice(b.dataset.rm, 1); DB.set(ck, l); render() }) };
         Modal.open({ title: 'Manage categories', size: 'sm', body: `<div class="flex gap-2 mb-3"><input class="input" id="nc" placeholder="New category name"><button class="btn btn-primary" id="ac">Add</button></div><div id="cl"></div>`, footer: `<button class="btn btn-ghost" data-close>Done</button>`, onMount() { render(); $('#ac').onclick = () => { const v = $('#nc').value.trim(), l = getList(ck); if (!v) return Toast.show('Enter a category name.', 'error'); if (l.some(c => c.toLowerCase() === v.toLowerCase())) return Toast.show('That category already exists.', 'error'); l.push(v); DB.set(ck, l); $('#nc').value = ''; render(); Toast.show('Category added.') } }, onClose: () => draw() })
      }
      $('#q').oninput = e => { st.q = e.target.value; st.p = 1; draw() };
      $$('[data-f]').forEach(s => s.onchange = () => { st.f[s.dataset.f] = s.value; st.p = 1; draw() });
      const add = $('#add'); add && (add.onclick = () => openForm()); const c = $('#cats'); c && (c.onclick = cats);
      $('#tbl').addEventListener('click', async e => {
         const p = e.target.closest('[data-p]'); if (p && !p.disabled) { st.p = +p.dataset.p; draw(); return } const b = e.target.closest('[data-a]'); if (!b) return; const r = st.rows.find(x => x.id === b.dataset.id), a = b.dataset.a; if (!r) return;
         if (a === 'view') view(r); else if (a === 'edit') openForm(r);
         else if (a === 'del') { if (await confirmBox(`Delete <b>${esc(r[cfg.titleKey])}</b>? This cannot be undone.`, { title: 'Delete ' + cfg.singular.toLowerCase() + '?', danger: true, ok: 'Delete' })) { st.rows = st.rows.filter(x => x.id !== r.id); save(); logActivity('Deleted ' + cfg.singular.toLowerCase() + ': ' + r[cfg.titleKey], cfg.title); Toast.show(cfg.singular + ' deleted.'); draw() } }
         else if (a[0] === 'x') { const res = await actions[+a.slice(1)].fn(r); if (res === 'reload') st.rows = cfg.store ? cfg.store.get() : getList(cfg.key); else if (res !== false) { save(); logActivity(actions[+a.slice(1)].label + ': ' + r[cfg.titleKey], cfg.title) } draw() }
      });
      draw(); if (qs.get('new') === '1' && !cfg.noAdd) openForm();
   }
}
const L = (name, label, type, extra = {}) => ({ name, label, type, ...extra });
const STATUS = (opts) => L('status', 'Status', 'select', { options: opts });
const nameCell = (img, t, s) => r => `<div class="cell">${thumb(r[img], r[t])}<div><b>${esc(r[t])}</b><small>${esc(s ? r[s] : '')}</small></div></div>`;
Modules.services = crud({
   key: 'services', title: 'Services', singular: 'Service', icon: 'stethoscope', sub: 'Manage the treatments and services shown on the website.', titleKey: 'name', slugFrom: 'name', catKey: 'serviceCats', catField: 'category', searchKeys: ['name', 'category', 'short'], defaults: { status: 'Active', order: '' },
   fields: [L('name', 'Service name', 'text', { required: true }), L('category', 'Category', 'select', { options: [] }), L('short', 'Short description', 'textarea', { required: true }), L('full', 'Full description', 'textarea', { rows: 5 }), L('image', 'Featured image', 'image'), L('benefits', 'Benefits', 'list'), L('procedure', 'Procedure', 'list', { hint: 'One step per line' }), L('faqs', 'FAQs', 'list', { hint: 'One per line: Question | Answer' }), L('slug', 'URL slug', 'text', { hint: 'Auto-generated from the name if empty' }), L('order', 'Display order', 'number'), L('seoTitle', 'SEO title', 'text'), L('seoDesc', 'SEO description', 'textarea', { rows: 2 }), STATUS(['Active', 'Inactive'])],
   columns: [{ label: 'Service', render: nameCell('image', 'name', 'short') }, { label: 'Category', k: 'category' }, { label: 'Order', k: 'order' }, { label: 'Status', k: 'status', badge: 1 }], filters: [{ k: 'category', label: 'Category', options: () => getList('serviceCats') }, { k: 'status', label: 'Status', options: ['Active', 'Inactive'] }]
});
Modules.products = crud({
   key: 'products', title: 'Products', singular: 'Product', icon: 'package', sub: 'Manage products and retail items shown on the website.', titleKey: 'name', catKey: 'productCats', catField: 'category', searchKeys: ['name', 'category', 'description'], defaults: { status: 'Visible' },
   fields: [L('name', 'Product name', 'text', { required: true }), L('category', 'Category', 'select', { options: [] }), L('description', 'Description', 'textarea', { rows: 4, required: true }), L('features', 'Features', 'list'), L('price', 'Price (INR) \u2013 optional', 'number', { hint: 'Leave blank if not applicable' }), STATUS(['Visible', 'Hidden']), L('image', 'Product image', 'image')],
   columns: [{ label: 'Product', render: nameCell('image', 'name', 'category') }, { label: 'Price', render: r => r.price === '' || r.price == null ? '\u2014' : '\u20b9' + esc(r.price) }, { label: 'Status', k: 'status', badge: 1 }], filters: [{ k: 'category', label: 'Category', options: () => getList('productCats') }, { k: 'status', label: 'Visibility', options: ['Visible', 'Hidden'] }]
});
const prev = (r, extra = '') => `${r.image ? `<img src="${esc(r.image)}" alt="" class="rounded-xl w-full max-h-60 object-cover mb-4">` : ''}<h2 class="text-xl font-bold text-[#064B2E]">${esc(r.title)}</h2><p class="hint mb-3">${esc(extra)}</p><div class="prose">${sanitize(r.content)}</div>`;
Modules.blogs = crud({
   key: 'blogs', title: 'Blog Management', singular: 'Blog', icon: 'newspaper', sub: 'Write, schedule and publish clinic articles.', titleKey: 'title', slugFrom: 'title', catKey: 'blogCats', catField: 'category', searchKeys: ['title', 'author', 'category'], defaults: { status: 'Draft', author: 'DISHA Editorial Team', date: dayAgo(0) },
   fields: [L('title', 'Title', 'text', { required: true, full: true }), L('slug', 'URL slug', 'text'), L('category', 'Category', 'select', { options: [] }), L('author', 'Author', 'text', { required: true }), L('date', 'Publish date', 'date', { required: true }), STATUS(['Draft', 'Published']), L('image', 'Featured image', 'image'), L('content', 'Content', 'editor', { required: true }), L('seoTitle', 'SEO title', 'text'), L('seoDesc', 'SEO description', 'textarea', { rows: 2 })],
   columns: [{ label: 'Blog', render: nameCell('image', 'title', 'category') }, { label: 'Author', k: 'author' }, { label: 'Date', k: 'date', date: 1 }, { label: 'Status', k: 'status', badge: 1 }], filters: [{ k: 'category', label: 'Category', options: () => getList('blogCats') }, { k: 'status', label: 'Status', options: ['Draft', 'Published'] }],
   view: r => prev(r, `${r.category} \u00b7 ${r.author} \u00b7 ${fmtDate(r.date)} \u00b7 ${r.status}`)
});
Modules['page-management'] = crud({
   key: 'pages', title: 'Page Management', singular: 'Page', icon: 'file-text', sub: 'Create and edit static website pages.', titleKey: 'title', slugFrom: 'title', searchKeys: ['title', 'slug'], defaults: { status: 'Draft' },
   fields: [L('title', 'Page title', 'text', { required: true }), L('slug', 'URL slug', 'text'), STATUS(['Draft', 'Published']), L('image', 'Featured image', 'image'), L('content', 'Content', 'editor', { required: true }), L('seoTitle', 'SEO title', 'text'), L('seoDesc', 'SEO description', 'textarea', { rows: 2 })],
   columns: [{ label: 'Page', render: r => `<div class="cell"><div class="thumb">${ic('file-text')}</div><div><b>${esc(r.title)}</b><small>/${esc(r.slug)}</small></div></div>` }, { label: 'Status', k: 'status', badge: 1 }], filters: [{ k: 'status', label: 'Status', options: ['Draft', 'Published'] }], view: r => prev(r, '/' + r.slug + ' \u00b7 ' + r.status)
});
Modules.testimonials = crud({
   key: 'testimonials', title: 'Testimonials', singular: 'Testimonial', icon: 'message-square-quote', sub: 'Approve or hide patient feedback. Only add genuine, consented reviews.', titleKey: 'name', searchKeys: ['name', 'text'], defaults: { status: 'Pending', rating: 5, date: dayAgo(0) },
   fields: [L('name', 'Display name', 'text', { required: true }), L('rating', 'Rating', 'select', { options: [5, 4, 3, 2, 1] }), L('date', 'Date', 'date', { required: true }), STATUS(['Pending', 'Approved', 'Hidden']), L('text', 'Feedback text', 'textarea', { rows: 4, required: true }), L('image', 'Photo (only if permitted)', 'image')],
   columns: [{ label: 'Reviewer', render: nameCell('image', 'name') }, { label: 'Feedback', render: r => `<span class="line-clamp-2 max-w-xs inline-block">${esc(r.text)}</span>` }, { label: 'Rating', render: r => '\u2605'.repeat(r.rating) + '\u2606'.repeat(5 - r.rating) }, { label: 'Status', k: 'status', badge: 1 }], filters: [{ k: 'status', label: 'Status', options: ['Pending', 'Approved', 'Hidden'] }],
   rowActions: [{ label: 'Approve', icon: 'check-circle-2', fn: r => { r.status = 'Approved'; Toast.show('Testimonial approved.') } }, { label: 'Hide', icon: 'eye-off', fn: r => { r.status = 'Hidden'; Toast.show('Testimonial hidden.') } }]
});
const serp = (t, u, d) => `<div class="serp"><div class="u">${esc(u)}</div><div class="t">${esc(t)}</div><div class="d">${esc(d)}</div></div>`;
Modules.seoPages = crud({
   key: 'seoPages', title: 'Page-wise SEO', singular: 'SEO entry', icon: 'search-check', sub: '', titleKey: 'page', noAdd: true, noDelete: true, searchKeys: ['page', 'metaTitle'],
   fields: [L('page', 'Page', 'text', { required: true }), L('url', 'URL path', 'text'), L('metaTitle', 'Meta title', 'text', { required: true, hint: 'Recommended: up to 60 characters' }), L('metaDesc', 'Meta description', 'textarea', { rows: 3, hint: 'Recommended: up to 160 characters' }), L('canonical', 'Canonical URL', 'url'), L('ogTitle', 'Open Graph title', 'text'), L('ogDesc', 'Open Graph description', 'textarea', { rows: 2 }), L('ogImage', 'Social sharing image', 'image'), L('imageAlt', 'Image alt text', 'text'), L('indexing', 'Search engine indexing', 'select', { options: ['Index', 'Noindex'] })],
   columns: [{ label: 'Page', render: r => `<b>${esc(r.page)}</b><br><small class="text-[#60736B]">${esc(r.url)}</small>` }, { label: 'Meta title', k: 'metaTitle' }, { label: 'Indexing', k: 'indexing', badge: 1 }],
   view: r => `<div class="grid md:grid-cols-2 gap-4"><div><p class="lbl">Search result preview</p>${serp(r.metaTitle, (DB.get('global', SEED.global()).canonical || '') + r.url, r.metaDesc)}<p class="hint mt-3">Title: ${r.metaTitle.length}/60 \u00b7 Description: ${r.metaDesc.length}/160 characters</p></div><div><p class="lbl">Social share preview</p><div class="og">${r.ogImage ? `<img src="${esc(r.ogImage)}" alt="${esc(r.imageAlt)}">` : '<img alt="">'}<div><b>${esc(r.ogTitle || r.metaTitle)}</b><p class="hint">${esc(r.ogDesc || r.metaDesc)}</p></div></div></div></div>`
});
Modules.seoPages = (m => root => m(root))(Modules.seoPages);
