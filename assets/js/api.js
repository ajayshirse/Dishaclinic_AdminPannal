/* DISHA CMS – backend connection (Phase 1).
   Connects the admin `Content` store to the Spring Boot backend, ONE UNIT AT A TIME:
     home            GET/PUT /api/homepage              POST /api/homepage/publish
     about, contact, booking, privacy, terms
                     GET/PUT /api/pages/{slug}          POST /api/pages/{slug}/publish
     svc:{slug}      GET/PUT /api/services/{slug}       POST /api/services/{slug}/publish
     post:{slug}     GET/PUT /api/blogs/{slug}          POST /api/blogs/{slug}/publish
     servicesPage    GET/PUT /api/services-page         POST /api/services-page/publish
     blogsPage       GET/PUT /api/blogs-page            POST /api/blogs-page/publish
     settings        GET/PUT /api/website-settings      POST /api/website-settings/publish
   A page only loads the units it needs (Api.unitsFor), so editing the homepage never loads the other pages.
   localStorage (`disha:content`) stays as a cache only; units that have no backend yet (doctors, testimonials, SEO) are unchanged.
   Loaded after cms.js and before mods.js. The editors, schema and mapping are not touched. */
(function () {
  'use strict';
  const PAGE_SLUGS = ['about', 'contact', 'booking', 'privacy', 'terms'];
  /* service addresses used before the website moved to the new service pages */
  const RETIRED = ["piles-haemorrhoid-surgery", "fissure-treatment", "fistula-treatment", "pilonidal-sinus-surgery", "hernia-repair-surgery", "appendix-surgery", "gallbladder-stone-surgery"];
  const cl = o => JSON.parse(JSON.stringify(o));

  /* ---- unit table: how each unit is read, written and published ---- */
  const secOut = v => ({ sections: (v.sections || []).map(s => ({ id: s.id, visible: s.visible !== false, data: s.data || {} })) });
  const noLocal = v => { const o = cl(v); delete o.isNew; delete o._stub; return o };
  const def = u => {
    /* 'home' is wired directly in cms.js (Page.wire) and is deliberately not handled here. */
    if (PAGE_SLUGS.includes(u)) return { get: '/api/pages/' + u, put: '/api/pages/' + u, pub: '/api/pages/' + u + '/publish', local: r => r.content || null, out: v => cl(v) };
    if (u.startsWith('svc:')) { const s = u.slice(4); return { get: '/api/services/' + s, put: '/api/services/' + s, pub: '/api/services/' + s + '/publish', local: r => r.content ? Object.assign({}, r.content, { isNew: !!r.deletable }) : null, out: noLocal } }
    if (u.startsWith('post:')) { const s = u.slice(5); return { get: '/api/blogs/' + s, put: '/api/blogs/' + s, pub: '/api/blogs/' + s + '/publish', local: r => r.content ? Object.assign({}, r.content, { isNew: !!r.deletable }) : null, out: noLocal } }
    if (u === 'servicesPage') return { get: '/api/services-page', put: '/api/services-page', pub: '/api/services-page/publish', local: r => r.content || null, out: v => cl(v) };
    if (u === 'seo') return { get: '/api/seo/pages', put: '/api/seo/pages', pub: '/api/seo/config/publish', out: v => cl(v) };
    if (u === 'blogsPage') return { get: '/api/blogs-page', put: '/api/blogs-page', pub: '/api/blogs-page/publish', local: r => r.content || null, out: v => cl(v) };
    if (u === 'settings') return {
      get: '/api/website-settings', put: '/api/website-settings', pub: '/api/website-settings/publish',
      local: r => { const o = cl(r); ['id', 'status', 'hasUnpublishedChanges', 'updatedAt', 'publishedAt'].forEach(k => delete o[k]); return o },
      out: v => cl(v)
    };
    return null
  };
  const flagOf = r => r == null ? undefined : r.unpublishedChanges !== undefined ? r.unpublishedChanges : r.hasUnpublishedChanges;
  const isEmpty = r => r && r.status === 'Empty';

  const Api = window.Api = {
    base: String(window.DISHA_API_BASE || window.DISHACMS_API_BASE || ('http://' + (location.hostname || 'localhost') + ':9094')).replace(/\/$/, ''),
    online: null, error: '', page: '',
    def,

    /* ---- HTTP: cookie login, one silent refresh on 401, then back to the login page ---- */
    async req(path, o = {}) {
      const { method = 'GET', body, form, retry = true } = o, opt = { method, credentials: 'include', headers: {} };
      if (form) opt.body = form; else if (body !== undefined) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body) }
      let res;
      try { res = await fetch(this.base + path, opt) }
      catch (e) { const er = new Error('Cannot reach the backend at ' + this.base + '. Start the Spring Boot application and try again.'); er.network = true; throw er }
      if (res.status === 401 && path !== '/api/auth/refresh') {
        let ok = false;
        if (retry) { try { ok = (await fetch(this.base + '/api/auth/refresh', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' } })).ok } catch (e) { } }
        if (ok) return this.req(path, { method, body, form, retry: false });
        try { sessionStorage.removeItem('disha_auth') } catch (e) { }
        location.replace('../login.html'); const er = new Error('Your session has expired. Please sign in again.'); er.status = 401; throw er
      }
      const text = await res.text(); let data = null; try { data = text ? JSON.parse(text) : null } catch (e) { data = text }
      if (!res.ok) { const er = new Error((data && typeof data === 'object' && (data.message || data.error)) || ('Request failed (' + res.status + ').')); er.status = res.status; er.data = data; throw er }
      return data
    },
    fail(e) { if (window.Toast) Toast.show(e && e.message ? e.message : 'Something went wrong.', 'error'); return false },

    /* ---- which units a page needs (nothing else is loaded) ---- */
    unitsFor(page, q) {
      const s = q.get('slug'), p = q.get('page');
      switch (page) {
        case 'homepage-builder': return { units: ['settings'] };
        case 'website-settings': return { units: ['settings'] };
        case 'page-management': return { units: (p && PAGE_SLUGS.includes(p) ? [p] : PAGE_SLUGS).concat('settings') };
        case 'services': return { overview: 'svc', units: (s ? ['svc:' + s] : ['servicesPage']).concat('settings') };
        case 'blogs': return { overview: 'post', units: (s ? ['post:' + s] : ['blogsPage']).concat('settings') };
        case 'dashboard': return { overview: ['svc', 'post'], units: PAGE_SLUGS.concat('servicesPage', 'blogsPage', 'settings') };
        case 'seo-management': return { overview: 'post', units: ['seo', 'settings'] };
        default: return { units: [] }
      }
    },

    /* ---- load one unit into Content.d (draft) and Content.p (published copy when there are no unpublished changes) ---- */
    async hydrate(u) {
      const D = def(u); if (!D) return;
      if (u === 'seo') return this.hydrateSeo();
      let r; try { r = await this.req(D.get) } catch (e) { if (e.status === 404) r = null; else throw e }
      const rec = r && !isEmpty(r) ? D.local(r) : null, C = Content;
      if (!rec) { C.flags[u] = true; C.unsaved[u] = true; return }          // nothing saved yet: keep the starting content, shown as Draft
      const f = !!flagOf(r); C.unitSet(C.d, u, rec); if (!f) C.unitSet(C.p, u, cl(rec));
      C.flags[u] = f; C.unsaved[u] = false
    },

    /* ---- Page SEO: server records over the starting list, plus one entry for every new blog ---- */
    async hydrateSeo() {
      const r = await this.req('/api/seo/pages'), C = Content, saved = {};
      (r.pages || []).forEach(p => { const o = Object.assign({}, p); delete o.seoStatus; saved[o.key] = o });
      const posts = C.d.posts || [], slugs = posts.map(p => 'blog:' + p.slug);
      const list = C.d.seo.filter(e => !/^blog:/.test(e.key) || slugs.includes(e.key)).map(e => Object.assign({}, e, saved[e.key] || {}));
      posts.forEach(p => {
        const key = 'blog:' + p.slug; if (list.some(e => e.key === key)) return;
        const url = '{{siteUrl}}/blogs/view/index.html?slug=' + p.slug, title = String(p.title || '').slice(0, 300), desc = String(p.excerpt || '').slice(0, 600);
        list.push(Object.assign({ key, label: ('Blog: ' + p.slug).slice(0, 200), file: 'blogs/view/index.html?slug=' + p.slug, title, desc, canonical: url, robots: 'index,follow', ogTitle: title, ogDesc: desc, ogImage: '', ogUrl: url }, saved[key] || {}))
      });
      C.d.seo = list;
      const changed = !!r.hasUnpublishedChanges || !r.publishedAt;
      if (!changed) C.p.seo = cl(list);
      C.flags.seo = changed; C.unsaved.seo = !r.count
    },
    /* SEO edits are stored on the server as a draft */
    async saveSeo() {
      try { await this.req('/api/seo/pages', { method: 'PUT', body: Content.d.seo }); return true }
      catch (e) { return this.fail(e) }
    },

    /* ---- services / blogs list: summaries only (no section content) ---- */
    async overview(kind) {
      const svc = kind === 'svc', r = await this.req(svc ? '/api/services' : '/api/blogs'), C = Content, key = svc ? 'services' : 'posts';
      if (svc) r.services = r.services.filter(x => !RETIRED.includes(x.slug));
      /* create any website service / article the database does not have yet */
      const have = (svc ? r.services : r.posts).map(x => x.slug), missing = (svc ? window.SITE_CONTENT.services : window.SITE_CONTENT.posts).filter(x => !have.includes(x.slug));
      if (missing.length && !this._seeding && !(this._seeded || {})[kind]) { this._seeding = true; try { await this.seed(kind, missing) } finally { this._seeding = false } return this.overview(kind) }
      const stub = n => Array.from({ length: n.sectionCount || 0 }, (_, i) => ({ id: '_' + i, visible: i >= (n.hiddenSections || 0), data: {} }));
      C.d[key] = (svc ? r.services : r.posts).map(s => svc
        ? { slug: s.slug, name: s.name, visible: s.visible, order: s.order, isNew: !!s.deletable, status: s.status, listing: s.listing || {}, sections: stub(s), _stub: true }
        : { slug: s.slug, title: s.title, excerpt: s.excerpt, category: s.category, date: s.date, read: s.read, featured: !!s.featured, visible: s.visible, isNew: !!s.deletable, status: s.status, thumb: s.thumb, thumb_alt: s.thumbAlt, sections: stub(s), _stub: true });
      C.p[key] = cl(C.d[key]);
      (svc ? r.services : r.posts).forEach(s => { const u = (svc ? 'svc:' : 'post:') + s.slug; C.flags[u] = !!s.unpublishedChanges; C.unsaved[u] = false });
      const lp = r.listingPage, lu = svc ? 'servicesPage' : 'blogsPage';
      if (lp) { C.flags[lu] = isEmpty(lp) ? true : !!lp.unpublishedChanges; C.unsaved[lu] = isEmpty(lp) }
    },
    /* save the admin's starting content once for items the database does not have */
    async seed(kind, list) {
      const svc = kind === 'svc';
      for (const x of list) await this.req((svc ? '/api/services/' : '/api/blogs/') + x.slug, { method: 'PUT', body: noLocal(x) });
      (this._seeded = this._seeded || {})[kind] = true
    },

    async boot(page) {
      this.page = page; const need = this.unitsFor(page, new URLSearchParams(location.search));
      if (!need.overview && !need.units.length) return;
      try {
        for (const k of [].concat(need.overview || [])) await this.overview(k);
        await Promise.all(need.units.map(u => this.hydrate(u)));
        this.online = true; Content.save()
      } catch (e) { this.online = e.network ? false : true; this.error = e.message || 'Could not load from the backend.' }
    },
    banner() {
      if (!this.error || document.getElementById('apiBanner')) return;
      const b = document.createElement('div'); b.id = 'apiBanner'; b.setAttribute('role', 'alert');
      b.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:9999;max-width:92vw;background:#7F1D1D;color:#fff;padding:10px 16px;border-radius:12px;font:500 13px/1.4 Inter,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25)';
      b.textContent = this.error + (this.online === false ? ' Showing the copy cached in this browser; saving is switched off until the backend is reachable.' : ''); document.body.appendChild(b)
    },

    /* ---- list actions (services / blogs) ---- */
    async setVisible(kind, slug, visible) {
      try { await this.req((kind === 'svc' ? '/api/services/' : '/api/blogs/') + slug + '/visibility', { method: 'PUT', body: { visible } }); Content.flags[(kind === 'svc' ? 'svc:' : 'post:') + slug] = true; return true }
      catch (e) { return this.fail(e) }
    },
    async reorder(slugs) {
      try { await this.req('/api/services/order', { method: 'PUT', body: { slugs } }); slugs.forEach(s => Content.flags['svc:' + s] = true); return true }
      catch (e) { return this.fail(e) }
    },
    async remove(kind, slug) {
      try { await this.req((kind === 'svc' ? '/api/services/' : '/api/blogs/') + slug, { method: 'DELETE' }); return true }
      catch (e) { return this.fail(e) }
    },
    async create(kind, title, slug) {
      try { return await this.req(kind === 'svc' ? '/api/services' : '/api/blogs', { method: 'POST', body: kind === 'svc' ? { name: title, slug } : { title, slug } }) || true }
      catch (e) { return this.fail(e) }
    },

    /* ---- images: sent to the backend, the field stores the returned URL path ---- */
    imageEndpoint() {
      return ({ 'homepage-builder': '/api/homepage/image', 'page-management': '/api/pages/image', 'services': '/api/services/image', 'blogs': '/api/blogs/image', 'seo-management': '/api/blogs/image' })[this.page] || null
    },
    url(p) { return /^\/(uploads|api)\//.test(p) ? this.base + p : p }
  };

  /* ---- Content: same API as before, now backed by the server ---- */
  const C = Content, oDirty = C.dirty.bind(C), oSave = C.saveDraft.bind(C), oPub = C.publish.bind(C);
  C.flags = {}; C.unsaved = {};
  C.dirty = function (u) { return this.flags[u] !== undefined ? !!this.flags[u] : oDirty(u) };

  /* Writes the current content of the unit as the draft. Returns the server response, or null after showing the error. */
  async function push(u, D) {
    if (u.startsWith('post:')) C.normPost(C.unitGet(C.d, u));
    const v = C.unitGet(C.d, u); if (!v) { Toast.show('Nothing to save for this item.', 'error'); return null }
    if (v._stub) return {};   // list summary only: the full draft is already on the server, never overwrite it
    try {
      const r = await Api.req(D.put, { method: 'PUT', body: D.out(v) });
      const f = flagOf(r); C.flags[u] = f === undefined ? true : f; C.unsaved[u] = false; C.save(); Api.online = true; return r || {}
    } catch (e) { Api.fail(e); return null }
  }
  C.saveDraft = async function (u) {
    const D = def(u); if (!D) return oSave(u);
    const r = await push(u, D); if (!r) return false;
    this.log('Saved draft: ' + this.unitLabel(u), this.unitLabel(u), { unit: u, action: 'Draft' }); return true
  };
  /* Publish = save what is on the screen, then make that draft live. */
  C.publish = async function (u) {
    const D = def(u); if (!D) return oPub(u);
    const prev = this.unitGet(this.p, u), r = await push(u, D); if (!r) return false;
    try { await Api.req(D.pub, { method: 'POST' }) } catch (e) { return Api.fail(e) }
    this.flags[u] = false; this.unitSet(this.p, u, cl(this.unitGet(this.d, u))); this.save(); DB.set('contentPub', this.p);
    this.log('Published: ' + this.unitLabel(u), this.unitLabel(u), { unit: u, action: 'Published', snap: prev ? JSON.stringify(prev) : '' }); return true
  };

  /* ---- Media: upload to the backend (the value stored in the field is the returned /uploads/... path) ---- */
  const oSrc = Media.src.bind(Media), oUp = Media.upload.bind(Media);
  Media.src = function (p) { return /^\/(uploads|api)\//.test(p || '') ? Api.url(p) : oSrc(p) };
  Media.upload = function (file, cb, field) {
    const settings = Api.page === 'website-settings', ep = settings ? '/api/website-settings/images/' + encodeURIComponent(field || 'logo') : Api.imageEndpoint();
    if (!ep) return oUp(file, cb);
    compress(file, 1400).then(async r => {
      const blob = await (await fetch(r.src)).blob(), fd = new FormData(); fd.append('file', blob, 'image.' + (r.type === 'PNG' ? 'png' : 'jpg'));
      try { const d = await Api.req(ep, { method: 'POST', form: fd }); const url = settings ? d && d[field || 'logo'] : d && d.url; if (!url) throw new Error('The backend did not return an image address.'); cb(url) }
      catch (e) { Api.fail(e) }
    }).catch(() => Toast.show('Could not read this image file.', 'error'))
  };
})();
