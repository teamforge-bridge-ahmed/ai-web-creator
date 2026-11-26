/* Storage, accounts (local to this browser), settings, projects */
(function () {
  var S = AWC.store = {};
  function jget(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { S.lastError = e; return false; } }
  S.get = jget; S.set = jset;
  S.settings = function () { return Object.assign({ ui: (navigator.language || 'en').slice(0, 2) === 'ar' ? 'ar' : 'en', dark: false, providers: { groq: { key: '', model: 'llama-3.3-70b-versatile' }, gemini: { key: '', model: 'gemini-2.0-flash' }, openrouter: { key: '', model: 'meta-llama/llama-3.3-70b-instruct:free' }, custom: { url: '', key: '', model: '' } } }, jget('awc:settings', {})); };
  S.saveSettings = function (s) { return jset('awc:settings', s); };
  // ---- accounts: PBKDF2 hashed, stored only in this browser ----
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  async function hash(pw, salt) {
    if (window.crypto && crypto.subtle) {
      var key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
      return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 120000, hash: 'SHA-256' }, key, 256));
    }
    var x = 5381, s = salt + pw; for (var i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) | 0; return 'w' + x;
  }
  S.users = function () { return jget('awc:users', []); };
  S.session = function () { return jget('awc:session', null); };
  S.user = function () { var s = S.session(); if (!s) return null; if (s.guest) return { id: 'guest', name: 'Guest', email: '', guest: true }; return S.users().filter(function (u) { return u.id === s.id; })[0] || null; };
  S.register = async function (name, email, pw) {
    email = String(email || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('bad_email');
    if (String(pw || '').length < 6) throw new Error('short_pw');
    var us = S.users(); if (us.some(function (u) { return u.email === email; })) throw new Error('exists');
    var salt = AWC.uid('s'), u = { id: AWC.uid('u_'), name: name || email.split('@')[0], email: email, salt: salt, h: await hash(pw, salt), at: Date.now() };
    us.push(u); if (!jset('awc:users', us)) throw new Error('storage'); jset('awc:session', { id: u.id }); return u;
  };
  S.login = async function (email, pw) {
    email = String(email || '').trim().toLowerCase();
    var u = S.users().filter(function (x) { return x.email === email; })[0];
    if (!u || (await hash(pw, u.salt)) !== u.h) throw new Error('bad_login');
    jset('awc:session', { id: u.id }); return u;
  };
  S.guest = function () { jset('awc:session', { guest: true }); };
  S.logout = function () { try { localStorage.removeItem('awc:session'); } catch (e) {} };
  S.changePassword = async function (old, nw) {
    var u = S.user(); if (!u || u.guest) throw new Error('no_user');
    if ((await hash(old, u.salt)) !== u.h) throw new Error('bad_login'); if (String(nw).length < 6) throw new Error('short_pw');
    var us = S.users(); us.forEach(function (x) { if (x.id === u.id) { x.salt = AWC.uid('s'); x.h = null; } });
    var t = us.filter(function (x) { return x.id === u.id; })[0]; t.h = await hash(nw, t.salt); jset('awc:users', us);
  };
  S.updateProfile = function (name) { var u = S.user(); if (!u || u.guest) return; var us = S.users(); us.forEach(function (x) { if (x.id === u.id) x.name = name; }); jset('awc:users', us); };
  S.deleteAccount = function () { var u = S.user(); if (!u) return; if (!u.guest) { jset('awc:users', S.users().filter(function (x) { return x.id !== u.id; })); } try { localStorage.removeItem('awc:p:' + u.id); } catch (e) {} S.logout(); };
  // ---- projects (per user) ----
  function pk() { var u = S.user(); return 'awc:p:' + (u ? u.id : 'guest'); }
  S.projects = function () { return jget(pk(), []); };
  S.project = function (id) { return S.projects().filter(function (p) { return p.id === id; })[0] || null; };
  S.saveProject = function (p) {
    var all = S.projects(), i = -1; all.forEach(function (x, j) { if (x.id === p.id) i = j; });
    p.updated = Date.now(); if (!p.created) p.created = p.updated;
    if (i >= 0) all[i] = p; else all.unshift(p);
    var ok = jset(pk(), all); if (!ok) throw new Error('storage'); return p;
  };
  S.addProject = function (p) { p.created = Date.now(); return S.saveProject(p); };
  S.duplicate = function (id) {
    var p = S.project(id); if (!p) return null; var c = AWC.clone(p); c.id = AWC.uid('p_'); c.name = p.name + (AWC.isAr(p.name) ? ' (نسخة)' : ' (copy)'); c.publish = null; c.trashed = false; c.created = Date.now(); c.versions = [];
    return S.saveProject(c);
  };
  S.trash = function (id, on) { var p = S.project(id); if (p) { p.trashed = on !== false; S.saveProject(p); } };
  S.remove = function (id) { jset(pk(), S.projects().filter(function (p) { return p.id !== id; })); };
  S.snapshot = function (p, label) {
    p.versions = p.versions || []; var s = AWC.clone(p); delete s.versions;
    p.versions.unshift({ at: Date.now(), label: label || '', data: s }); p.versions = p.versions.slice(0, 8);
  };
  S.usage = function () { var n = 0; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); n += (k.length + (localStorage.getItem(k) || '').length) * 2; } } catch (e) {} return n; };
  // image resize helper -> data URL
  S.fileToImage = function (file, max) {
    max = max || 1000;
    return new Promise(function (res, rej) {
      var r = new FileReader(); r.onerror = function () { rej(new Error('read')); };
      r.onload = function () {
        if (/svg/.test(file.type)) return res(r.result);
        var im = new Image(); im.onerror = function () { rej(new Error('img')); };
        im.onload = function () { var k = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); res(cv.toDataURL(/png/.test(file.type) && cv.width * cv.height < 250000 ? 'image/png' : 'image/jpeg', 0.82)); };
        im.src = r.result;
      };
      r.readAsDataURL(file);
    });
  };
})();
/* AI layer: swappable free providers, spec generation, project-aware edit operations, offline fallback */
(function () {
  var A = AWC.ai = {};
  A.lastProvider = '';
  function providersOrder() {
    var st = AWC.store.settings(), p = st.providers || {}, out = [];
    if (p.groq && p.groq.key) out.push('groq');
    if (p.gemini && p.gemini.key) out.push('gemini');
    if (p.openrouter && p.openrouter.key) out.push('openrouter');
    if (p.custom && p.custom.url) out.push('custom');
    out.push('pollinations');
    return out;
  }
  A.providers = providersOrder;
  async function fetchT(url, opt, ms, signal) {
    var ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, ms || 60000);
    if (signal) signal.addEventListener('abort', function () { ac.abort(); });
    try { opt.signal = ac.signal; return await fetch(url, opt); } finally { clearTimeout(t); }
  }
  async function openaiLike(url, key, model, messages, o) {
    var body = { model: model, messages: messages, temperature: o.temperature == null ? 0.7 : o.temperature };
    if (o.json) body.response_format = { type: 'json_object' };
    var h = { 'Content-Type': 'application/json' }; if (key) h.Authorization = 'Bearer ' + key;
    var r = await fetchT(url, { method: 'POST', headers: h, body: JSON.stringify(body) }, o.timeout, o.signal);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    var j = await r.json(); var m = j.choices && j.choices[0] && j.choices[0].message;
    var txt = m && m.content; if (!txt) throw new Error('empty'); return txt;
  }
  A.callProvider = async function (name, messages, o) {
    var p = AWC.store.settings().providers || {};
    if (name === 'pollinations') return openaiLike('https://text.pollinations.ai/openai', '', 'openai', messages, o);
    if (name === 'groq') return openaiLike('https://api.groq.com/openai/v1/chat/completions', p.groq.key, p.groq.model || 'llama-3.3-70b-versatile', messages, o);
    if (name === 'openrouter') return openaiLike('https://openrouter.ai/api/v1/chat/completions', p.openrouter.key, p.openrouter.model, messages, o);
    if (name === 'custom') return openaiLike(p.custom.url.replace(/\/$/, '') + (/chat\/completions$/.test(p.custom.url) ? '' : '/chat/completions'), p.custom.key, p.custom.model, messages, o);
    if (name === 'gemini') {
      var sys = messages.filter(function (m) { return m.role === 'system'; }).map(function (m) { return m.content; }).join('\n');
      var contents = messages.filter(function (m) { return m.role !== 'system'; }).map(function (m) { return { role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }; });
      var body = { contents: contents, generationConfig: { temperature: 0.7 } }; if (sys) body.systemInstruction = { parts: [{ text: sys }] }; if (o.json) body.generationConfig.responseMimeType = 'application/json';
      var r = await fetchT('https://generativelanguage.googleapis.com/v1beta/models/' + (p.gemini.model || 'gemini-2.0-flash') + ':generateContent?key=' + encodeURIComponent(p.gemini.key), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, o.timeout, o.signal);
      if (!r.ok) throw new Error('HTTP ' + r.status); var j = await r.json();
      var t = j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts && j.candidates[0].content.parts[0].text; if (!t) throw new Error('empty'); return t;
    }
    throw new Error('unknown provider');
  };
  // Tries providers in order; returns text. Throws if all fail.
  A.chat = async function (messages, o) {
    o = o || {}; var errs = [], order = o.only ? [o.only] : providersOrder();
    for (var i = 0; i < order.length; i++) {
      try { var t = await A.callProvider(order[i], messages, o); A.lastProvider = order[i]; return t; }
      catch (e) { if (o.signal && o.signal.aborted) throw e; errs.push(order[i] + ': ' + e.message); }
    }
    var er = new Error('ai_failed'); er.detail = errs.join(' | '); throw er;
  };
  // Cut a broken/truncated JSON text back to the last point that can be closed, then close it.
  function repairJson(s, err) {
    var m = /position (\d+)/.exec(err && err.message || ''), end = m ? +m[1] : s.length, cut = s.slice(0, end);
    for (var tries = 0; tries < 400 && cut.length > 2; tries++) {
      var st = [], inS = false, esc = false;
      for (var i = 0; i < cut.length; i++) { var c = cut[i]; if (inS) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inS = false; } else if (c === '"') inS = true; else if (c === '{' || c === '[') st.push(c); else if (c === '}' || c === ']') st.pop(); }
      var t = cut.replace(/[,:\s]+$/, ''); if (inS) t += '"';
      t = t.replace(/,\s*"[^"]*"\s*:?\s*$/, ''); t += st.reverse().map(function (x) { return x === '{' ? '}' : ']'; }).join('');
      try { return JSON.parse(t); } catch (e) { var k = Math.max(cut.lastIndexOf(','), cut.lastIndexOf('}'), cut.lastIndexOf(']')); if (k <= 0) break; cut = cut.slice(0, k); }
    }
    throw new Error('bad_json');
  }
  A.parseJson = function (t) {
    t = String(t || '').replace(/<think>[\s\S]*?<\/think>/g, '').replace(/```(?:json)?/gi, '').trim();
    var a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b <= a) throw new Error('no_json');
    var s = t.slice(a, b + 1);
    try { return JSON.parse(s); } catch (e) {
      s = s.replace(/,\s*([}\]])/g, '$1').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''); // trailing commas, control chars
      try { return JSON.parse(s); } catch (e2) { return repairJson(s, e2); }
    }
  };
  A.chatJson = async function (messages, o) {
    o = Object.assign({ json: true }, o || {}); var last;
    for (var k = 0; k < 3; k++) { try { return A.parseJson(await A.chat(messages, o)); } catch (e) { last = e; if (e.message === 'ai_failed') throw e; } }
    throw last;
  };
  A.test = async function (name) { var t0 = Date.now(); var r = await A.callProvider(name, [{ role: 'user', content: 'Reply with the single word OK' }], { timeout: 30000 }); return { ms: Date.now() - t0, text: String(r).slice(0, 60) }; };

  // ---------- site spec generation ----------
  var SPEC_SYS = 'You write website copy. Reply with ONE JSON object only, no markdown. Fields: ' +
    '{"kind":"store|company|restaurant|realestate|education|portfolio|blog|tech|services|marketing|games|app|news|creative|dashboard","lang":"ar|en","name":"brand name","logo":"one emoji",' +
    '"hero":{"eyebrow":"","title":"","sub":"","cta":""},"features":[{"icon":"emoji","title":"","text":""}] (4 items),"products":[{"icon":"emoji","name":"","price":"","desc":""}] (6 items for store/restaurant/realestate/education/services/games; 3 for company/portfolio/tech/creative; [] otherwise),' +
    '"about":"2 sentences","testimonials":[{"name":"","role":"","text":""}] (3),"faq":[{"q":"","a":""}] (3),"blog":[{"title":"","excerpt":""}] (3),"stats":[{"value":"","label":""}] (4),"team":[{"icon":"emoji","name":"","role":""}] (4),"contactSub":"","address":"","ctaTitle":"","ctaSub":"","seoDesc":"max 150 chars","palette":{"primary":"#hex","accent":"#hex"},"style":"modern|glass|bold|elegant|minimal","mode":"light|dark"}. ' +
    'Write in the language of the request (Arabic request -> Arabic, with natural Arabic copy). Be specific to the business, concrete, not generic. Prices only numbers (currency is added by the site).';
  A.genSpec = async function (prompt, hint) {
    var msgs = [{ role: 'system', content: SPEC_SYS }, { role: 'user', content: 'Request: ' + prompt + (hint && hint.kind ? '\nSite type must be: ' + hint.kind : '') + (hint && hint.lang ? '\nLanguage: ' + hint.lang : '') }];
    var j = await A.chatJson(msgs, { timeout: 90000, temperature: 0.8 });
    return j;
  };
  A.specToBuild = function (spec, prompt, base) {
    var kind = AWC.packs[spec.kind] ? spec.kind : (base.kind || 'company');
    var lang = spec.lang === 'ar' || spec.lang === 'en' ? spec.lang : base.lang;
    var col = AWC.detectColors(prompt);
    var pal = col ? { primary: col.primary, accent: col.accent } : (spec.palette && /^#[0-9a-f]{6}$/i.test(spec.palette.primary || '') && /^#[0-9a-f]{6}$/i.test(spec.palette.accent || '') ? spec.palette : null);
    function arr(a) { return Array.isArray(a) ? a.filter(function (x) { return x && typeof x === 'object'; }) : []; }
    return { kind: kind, lang: lang, name: base.name || spec.name, variant: base.variant || 0, palette: pal, style: AWC.STYLES.indexOf(spec.style) >= 0 ? spec.style : null, mode: col && col.dark ? 'dark' : (spec.mode === 'dark' || spec.mode === 'light' ? spec.mode : null), over: { name: spec.name, logo: spec.logo, hero: spec.hero || {}, features: arr(spec.features), products: arr(spec.products), about: typeof spec.about === 'string' ? spec.about : '', testimonials: arr(spec.testimonials), faq: arr(spec.faq), blog: arr(spec.blog), stats: arr(spec.stats), team: arr(spec.team), contactSub: spec.contactSub, address: spec.address, ctaTitle: spec.ctaTitle, ctaSub: spec.ctaSub, seoDesc: spec.seoDesc } };
  };
  // Immediate local skeleton from the prompt (no AI needed)
  A.localSpec = function (prompt, forced) {
    var lang = forced && forced.lang ? forced.lang : (AWC.isAr(prompt) ? 'ar' : 'en');
    var kind = forced && forced.kind ? forced.kind : AWC.detectKind(prompt), col = AWC.detectColors(prompt), nm = AWC.detectName(prompt);
    return { kind: kind, lang: lang, name: nm, variant: 0, palette: col ? { primary: col.primary, accent: col.accent } : null, mode: col && col.dark ? 'dark' : null, over: {} };
  };

  // ---------- project summary + operations ----------
  A.summary = function (pr) {
    return JSON.stringify({ name: pr.name, lang: pr.lang, theme: pr.theme, header: pr.header, footer: pr.footer, pages: pr.pages.map(function (p) { return { id: p.id, title: p.title, slug: p.slug, sections: p.sections.map(function (s) { var t = s.props.title || s.props.name || ''; return { id: s.id, type: s.type, title: String(t).slice(0, 40), items: Array.isArray(s.props.items) ? s.props.items.length : undefined }; }) }; }) });
  };
  var OPS_SYS = 'You are the editing assistant inside a website builder. The user describes a change; you return ONE JSON object: {"reply":"short friendly confirmation in the user\'s language","ops":[...]}. Never delete working content unless asked. Prefer small targeted ops. Ops (all fields JSON):\n' +
    '{"op":"setTheme","primary":"#hex","accent":"#hex","font":"cairo|tajawal|almarai|inter|poppins|playfair|system","radius":0-32,"mode":"light|dark|auto","style":"modern|glass|bold|elegant|minimal","space":0.7-1.4}  (only fields to change)\n' +
    '{"op":"setName","name":""} {"op":"setHeader","brand":"","logo":"emoji","ctaLabel":"","ctaHref":""} {"op":"setFooter","about":"","email":"","phone":"","copy":""} {"op":"setSeo","desc":"","pageId":"optional","title":""}\n' +
    '{"op":"addPage","title":"","slug":"latin-slug","sections":[{"type":"hero|features|about|stats|products|pricing|testimonials|gallery|team|faq|cta|contact|blog|article|login|dashboard|newsletter|richtext|html","props":{...}}]} {"op":"removePage","id":""} {"op":"renamePage","id":"","title":""}\n' +
    '{"op":"addSection","pageId":"","index":n,"type":"","props":{...}} {"op":"updateSection","id":"","props":{...merged into existing props; lists replace whole}} {"op":"removeSection","id":""} {"op":"moveSection","id":"","index":n} {"op":"replaceSectionHtml","id":"","html":"full custom HTML using site CSS classes: card, grid, btn, wrap"} {"op":"addCss","css":"extra css"}\n' +
    'Section props: hero{eyebrow,title,sub,cta1{label,href},cta2{label,href},img,variant center|split}; features{title,sub,items[{icon,title,text}]}; about{title,text,bullets[],img}; stats{items[{value,label}]}; products{title,sub,variant grid|list,cart,items[{icon,name,price,desc}]}; pricing{title,items[{name,price,period,features:"line\\nline",highlight,cta}]}; testimonials{title,items[{name,role,text}]}; gallery{items[{img,caption}]}; team{items[{icon,name,role}]}; faq{items[{q,a}]}; cta{title,sub,button{label,href}}; contact{title,sub,email,phone,address}; blog{title,items[{date,title,excerpt,href}]}; article{date,title,body}; login{title,mode,redirect}; dashboard{title,cards[{label,value,delta}],columns[],rows[[]]}; newsletter{title,sub}; richtext{title,body}. All section props may include bg: default|alt|primary. Pages link as slug.html (home is index.html). Use ids exactly as given in the project summary. If asked for a login system, add a login page plus a dashboard page. If asked for a store, make products with cart:true. For image fields use "art:keyword" (generated artwork).';
  A.assistant = async function (pr, history, userText, signal) {
    var msgs = [{ role: 'system', content: OPS_SYS + '\nProject summary: ' + A.summary(pr) }];
    (history || []).slice(-6).forEach(function (m) { msgs.push({ role: m.role === 'ai' ? 'assistant' : 'user', content: m.text }); });
    msgs.push({ role: 'user', content: userText });
    var j = await A.chatJson(msgs, { timeout: 90000, signal: signal, temperature: 0.5 });
    return { reply: String(j.reply || ''), ops: Array.isArray(j.ops) ? j.ops : [] };
  };
  function deepMerge(t, s) {
    Object.keys(s).forEach(function (k) {
      if (s[k] && typeof s[k] === 'object' && !Array.isArray(s[k]) && t[k] && typeof t[k] === 'object' && !Array.isArray(t[k])) deepMerge(t[k], s[k]); else t[k] = s[k];
    });
    return t;
  }
  function findSec(pr, id) { for (var i = 0; i < pr.pages.length; i++) { var j = pr.pages[i].sections.map(function (s) { return s.id; }).indexOf(id); if (j >= 0) return { page: pr.pages[i], idx: j, sec: pr.pages[i].sections[j] }; } return null; }
  var HEX = /^#[0-9a-f]{6}$/i;
  // Applies ops to a project in place, returns {done:[], skipped:[]}. Validates everything; never throws on bad ops.
  A.applyOps = function (pr, ops) {
    var done = [], skipped = [], W = pr.lang === 'ar';
    (ops || []).forEach(function (o) {
      try {
        if (!o || typeof o !== 'object') throw 0;
        switch (o.op) {
          case 'setTheme': ['primary', 'accent'].forEach(function (k) { if (o[k] && HEX.test(o[k])) pr.theme[k] = o[k]; }); if (AWC.FONTS[o.font]) pr.theme.font = o.font; if (typeof o.radius === 'number') pr.theme.radius = Math.max(0, Math.min(40, o.radius)); if (['light', 'dark', 'auto'].indexOf(o.mode) >= 0) pr.theme.mode = o.mode; if (AWC.STYLES.indexOf(o.style) >= 0) pr.theme.style = o.style; if (typeof o.space === 'number') pr.theme.space = Math.max(0.6, Math.min(1.6, o.space)); done.push('theme'); break;
          case 'setName': if (o.name) { pr.name = String(o.name).slice(0, 60); pr.header.brand = pr.name; done.push('name'); } break;
          case 'setHeader': if (o.brand) pr.header.brand = String(o.brand).slice(0, 60); if (o.logo) pr.header.logo = String(o.logo).slice(0, 4); if (o.ctaLabel != null) pr.header.cta.label = String(o.ctaLabel); if (o.ctaHref) pr.header.cta.href = String(o.ctaHref); done.push('header'); break;
          case 'setFooter': ['about', 'email', 'phone', 'copy'].forEach(function (k) { if (o[k] != null) pr.footer[k] = String(o[k]); }); done.push('footer'); break;
          case 'setSeo': if (o.pageId) { var pg = AWC.pageById(pr, o.pageId); pg.seo = pg.seo || {}; if (o.desc != null) pg.seo.desc = o.desc; if (o.title != null) pg.seo.title = o.title; } else if (o.desc != null) { pr.seo.desc = o.desc; pr.pages.forEach(function (p) { p.seo = p.seo || {}; p.seo.desc = o.desc; }); } done.push('seo'); break;
          case 'addPage': {
            var title = String(o.title || (W ? 'صفحة جديدة' : 'New page')).slice(0, 40), slug = AWC.slugify(o.slug || title), n = 1, base = slug;
            while (pr.pages.some(function (p) { return p.slug === slug; })) slug = base + '-' + (++n);
            var secs = (Array.isArray(o.sections) ? o.sections : []).map(function (s) { var t = typeof s === 'string' ? s : s && s.type; return AWC.blocks[t] ? AWC.newSection(t, pr.lang, s && s.props) : null; }).filter(Boolean);
            pr.pages.push({ id: AWC.uid('pg_'), title: title, slug: slug, nav: o.nav !== false, seo: { title: '', desc: '' }, sections: secs }); done.push('page:' + title); break; }
          case 'removePage': if (pr.pages.length <= 1) throw 0; var ix = pr.pages.map(function (p) { return p.id; }).indexOf(o.id); if (ix < 0) throw 0; var wasHome = pr.pages[ix].home || ix === 0; pr.pages.splice(ix, 1); if (wasHome) pr.pages[0].home = true; done.push('removePage'); break;
          case 'renamePage': var rp = pr.pages.filter(function (p) { return p.id === o.id; })[0]; if (!rp || !o.title) throw 0; rp.title = String(o.title).slice(0, 40); done.push('rename'); break;
          case 'addSection': {
            if (!AWC.blocks[o.type]) throw 0; var pgx = AWC.pageById(pr, o.pageId); var s = AWC.newSection(o.type, pr.lang, o.props && typeof o.props === 'object' ? o.props : null);
            var at = typeof o.index === 'number' ? Math.max(0, Math.min(pgx.sections.length, o.index)) : pgx.sections.length; pgx.sections.splice(at, 0, s); done.push('add:' + o.type); break; }
          case 'updateSection': { var f = findSec(pr, o.id); if (!f || !o.props || typeof o.props !== 'object') throw 0; deepMerge(f.sec.props, o.props); done.push('update:' + f.sec.type); break; }
          case 'removeSection': { var f2 = findSec(pr, o.id); if (!f2) throw 0; f2.page.sections.splice(f2.idx, 1); done.push('remove'); break; }
          case 'moveSection': { var f3 = findSec(pr, o.id); if (!f3 || typeof o.index !== 'number') throw 0; f3.page.sections.splice(f3.idx, 1); f3.page.sections.splice(Math.max(0, Math.min(f3.page.sections.length, o.index)), 0, f3.sec); done.push('move'); break; }
          case 'replaceSectionHtml': { var f4 = findSec(pr, o.id); if (!f4 || !o.html) throw 0; f4.sec.type = 'html'; f4.sec.props = { html: String(o.html), bg: f4.sec.props.bg || 'default' }; done.push('html'); break; }
          case 'addCss': if (!o.css) throw 0; pr.customCss = (pr.customCss || '') + '\n' + String(o.css).replace(/<\/?style[^>]*>/gi, ''); done.push('css'); break;
          default: throw 0;
        }
      } catch (e) { skipped.push(o && o.op ? o.op : '?'); }
    });
    return { done: done, skipped: skipped };
  };

  // ---------- offline fallback: understands the common requests without any AI ----------
  var PAGES = { contact: ['اتصل|تواصل|contact', ['contact', 'faq'], 'تواصل معنا', 'Contact'], about: ['من نحن|about|قصتنا', ['about', 'stats', 'team'], 'من نحن', 'About'], pricing: ['اسعار|أسعار|باقات|pricing|plans', ['pricing', 'faq'], 'الأسعار', 'Pricing'], faq: ['أسئلة|اسئلة|faq', ['faq'], 'أسئلة شائعة', 'FAQ'], blog: ['مدونة|blog|مقالات', ['blog'], 'المدونة', 'Blog'], login: ['تسجيل دخول|دخول|login|sign in|حساب|account', ['login'], 'تسجيل الدخول', 'Login'], dashboard: ['لوحة|dashboard', ['dashboard'], 'لوحة التحكم', 'Dashboard'], services: ['خدمات|services', ['products'], 'خدماتنا', 'Services'], gallery: ['معرض|gallery|صور', ['gallery'], 'المعرض', 'Gallery'], store: ['متجر|store|shop|منتجات|products', ['products'], 'المتجر', 'Shop'] };
  var SECS = { features: 'مميزات|features', stats: 'أرقام|احصائيات|إحصائيات|stats', testimonials: 'آراء|تقييمات|testimonials|reviews', pricing: 'أسعار|اسعار|باقات|pricing', faq: 'أسئلة|اسئلة|faq', gallery: 'معرض|gallery', team: 'فريق|team', cta: 'دعوة|cta|call to action', contact: 'تواصل|contact', newsletter: 'نشرة|newsletter|اشتراك', products: 'منتجات|products', about: 'من نحن|about', blog: 'مقالات|blog' };
  var FONT_KW = { cairo: 'cairo|كايرو', tajawal: 'tajawal|تجوال', almarai: 'almarai|المراعي', inter: 'inter', poppins: 'poppins', playfair: 'playfair', system: 'system|النظام' };
  A.localAssist = function (pr, text) {
    var t = text.toLowerCase(), ops = [], reply = [], W = pr.lang === 'ar', any = function (re) { return new RegExp(re, 'i').test(t); };
    var col = AWC.detectColors(text); if (col && any('لون|ألوان|الوان|color|colour|colors|اجعل.*(ازرق|أزرق|اسود|أسود|احمر|أحمر|أخضر|اخضر|بنفسجي|برتقالي|وردي)|to (blue|red|green|purple|orange|pink|black)')) { ops.push({ op: 'setTheme', primary: col.primary, accent: col.accent, mode: col.dark ? 'dark' : undefined }); reply.push(W ? 'غيّرت الألوان' : 'Changed the colors'); }
    if (any('داكن|دارك|dark mode|dark theme|الوضع الليلي')) { ops.push({ op: 'setTheme', mode: 'dark' }); reply.push(W ? 'فعّلت الوضع الداكن' : 'Dark mode on'); }
    else if (any('فاتح|light mode|light theme')) { ops.push({ op: 'setTheme', mode: 'light' }); reply.push(W ? 'فعّلت الوضع الفاتح' : 'Light mode on'); }
    Object.keys(FONT_KW).forEach(function (f) { if (any('(خط|font).*(' + FONT_KW[f] + ')|(' + FONT_KW[f] + ').*(خط|font)')) { ops.push({ op: 'setTheme', font: f }); reply.push(W ? 'غيّرت الخط' : 'Changed the font'); } });
    if (any('احترافي|professional|modern|حديث|عصري|مثل المواقع الحديثة')) { ops.push({ op: 'setTheme', style: 'modern', radius: 18, space: 1.05 }); reply.push(W ? 'طبّقت مظهرًا احترافيًا حديثًا' : 'Applied a clean modern look'); }
    if (any('أنيق|elegant|فخم|luxury')) { ops.push({ op: 'setTheme', style: 'elegant', radius: 6 }); reply.push(W ? 'طبّقت مظهرًا أنيقًا' : 'Applied an elegant look'); }
    if (any('جريء|bold')) { ops.push({ op: 'setTheme', style: 'bold', radius: 8 }); reply.push(W ? 'طبّقت مظهرًا جريئًا' : 'Applied a bold look'); }
    if (any('بسيط|minimal|مينيمال')) { ops.push({ op: 'setTheme', style: 'minimal' }); reply.push(W ? 'طبّقت مظهرًا بسيطًا' : 'Applied a minimal look'); }
    if (any('زجاج|glass')) { ops.push({ op: 'setTheme', style: 'glass' }); reply.push(W ? 'طبّقت تأثير الزجاج' : 'Applied glass style'); }
    if (any('دائري|rounded|زوايا')) { ops.push({ op: 'setTheme', radius: 28 }); reply.push(W ? 'زوايا أكثر دائرية' : 'More rounded corners'); }
    if (any('seo|محركات البحث|سيو')) { var d = pr.seo.desc || (pr.pages[0].sections[0] && (pr.pages[0].sections[0].props.sub || '')) || pr.name; ops.push({ op: 'setSeo', desc: String(d).slice(0, 155) }); reply.push(W ? 'حسّنت وصف الموقع لمحركات البحث' : 'Filled SEO descriptions'); }
    if (any('تأثيرات|حركات|animation|animations|effects')) { ops.push({ op: 'addCss', css: '.card{transition:transform .3s,box-shadow .3s}.card:hover{transform:translateY(-8px) scale(1.01)}.btn{transition:transform .25s}.btn:hover{transform:translateY(-3px) scale(1.03)}.hero h1{animation:awcIn 1s both}@keyframes awcIn{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}' }); reply.push(W ? 'أضفت حركات وتأثيرات' : 'Added motion effects'); }
    var wantAdd = any('أضف|اضف|ضيف|أنشئ|انشئ|اعمل|add|create|make');
    if (wantAdd) {
      var addedPages = {}; Object.keys(PAGES).forEach(function (k) { if (new RegExp('(صفحة|page).*(' + PAGES[k][0] + ')|(' + PAGES[k][0] + ').*(صفحة|page)', 'i').test(t) || (k === 'login' && any('نظام تسجيل|تسجيل الدخول|login system|authentication')) || (k === 'dashboard' && any('لوحة تحكم|dashboard')) || (k === 'store' && any('متجر|e-?commerce|store'))) addedPages[k] = 1; });
      Object.keys(addedPages).forEach(function (k) {
        if (pr.pages.some(function (p) { return p.slug === k || p.slug === (k === 'store' ? 'products' : k); })) return;
        var secs = PAGES[k][1].map(function (ty) { return ty === 'products' && k === 'store' ? { type: 'products', props: { cart: true, title: W ? 'المتجر' : 'Shop' } } : ty; });
        ops.push({ op: 'addPage', title: W ? PAGES[k][2] : PAGES[k][3], slug: k === 'store' ? 'shop' : k, sections: secs }); reply.push(W ? 'أضفت صفحة ' + PAGES[k][2] : 'Added the ' + PAGES[k][3] + ' page');
        if (k === 'login' && !pr.pages.some(function (p) { return p.slug === 'dashboard'; }) && !addedPages.dashboard) ops.push({ op: 'addPage', title: W ? 'لوحة التحكم' : 'Dashboard', slug: 'dashboard', sections: ['dashboard'], nav: false });
      });
      if (!Object.keys(addedPages).length) {
        Object.keys(SECS).forEach(function (k) { if (any('(قسم|section).*(' + SECS[k] + ')|(' + SECS[k] + ').*(قسم|section)')) { ops.push({ op: 'addSection', pageId: pr.pages[0].id, index: Math.max(0, pr.pages[0].sections.length), type: k }); reply.push(W ? 'أضفت قسمًا جديدًا' : 'Added a new section'); } });
      }
    }
    return { reply: reply.join(W ? '، ' : ', '), ops: ops, local: true };
  };
  // ---------- section redesign / content writing / translation ----------
  A.rewriteSection = async function (pr, sec, instruction) {
    var msgs = [{ role: 'system', content: 'You redesign ONE website section. Return JSON {"props":{...}} with the full new props for the section, same type and same prop names, keeping the meaning and language of the content unless told otherwise. Do not drop items unless asked. Image fields keep their current value or use "art:keyword".' }, { role: 'user', content: 'Site: ' + pr.name + ' (' + pr.lang + ')\nSection type: ' + sec.type + '\nCurrent props: ' + JSON.stringify(sec.props) + '\nInstruction: ' + (instruction || 'Make it more professional, persuasive and polished.') }];
    var j = await A.chatJson(msgs, { timeout: 90000 }); if (!j.props || typeof j.props !== 'object') throw new Error('no_props');
    return j.props;
  };
  A.write = async function (task, lang) {
    var t = await A.chat([{ role: 'system', content: 'You are a professional copywriter. Write only the requested text, no preface. Language: ' + (lang === 'ar' ? 'Arabic' : 'English') + '.' }, { role: 'user', content: task }], { timeout: 90000 });
    return String(t).replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  };
  var SKIP = /^(art:|data:|https?:|#|[a-z0-9_-]+\.html)/i;
  A.collectStrings = function (pr) {
    var list = [], refs = [];
    function walk(o, owner, key) {
      if (typeof o === 'string') { if (o.trim() && !SKIP.test(o.trim()) && !/^[#\d.,%$+\-\/\s]+$/.test(o) && key !== 'icon' && key !== 'html' && key !== 'variant' && key !== 'bg' && key !== 'mode' && key !== 'redirect' && key !== 'email' && key !== 'phone' && key !== 'date' && key !== 'href' && key !== 'img' && o.length < 1200) { list.push(o); refs.push([owner, key]); } return; }
      if (Array.isArray(o)) o.forEach(function (v, i) { walk(v, o, i); }); else if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { walk(o[k], o, k); });
    }
    pr.pages.forEach(function (p) { p.sections.forEach(function (s) { if (s.type !== 'html') walk(s.props, s.props, null); }); });
    return { list: list, refs: refs };
  };
  A.translate = async function (pr, to, onProgress) {
    var pre = AWC.clone(pr), tgt = to === 'ar' ? 'Arabic' : 'English';
    // include page titles, header/footer
    var c = A.collectStrings(pre);
    var extra = [[pre, 'name'], [pre.header, 'brand'], [pre.footer, 'about'], [pre.seo, 'desc']].concat(pre.pages.map(function (p) { return [p, 'title']; }));
    extra.forEach(function (e) { if (e[0][e[1]]) { c.list.push(e[0][e[1]]); c.refs.push(e); } });
    var CH = 40, done = 0;
    for (var i = 0; i < c.list.length; i += CH) {
      var slice = c.list.slice(i, i + CH);
      var j = await A.chatJson([{ role: 'system', content: 'Translate each string of the JSON array to ' + tgt + '. Keep emoji, numbers, brand names and punctuation. Return JSON {"t":[...]} with exactly the same number of items in the same order.' }, { role: 'user', content: JSON.stringify(slice) }], { timeout: 90000 });
      if (!Array.isArray(j.t) || j.t.length !== slice.length) throw new Error('mismatch');
      j.t.forEach(function (s, k) { var r = c.refs[i + k]; r[0][r[1]] = String(s); });
      done += slice.length; if (onProgress) onProgress(done / c.list.length);
    }
    pre.lang = to; pre.theme.font = to === 'ar' ? (['inter', 'poppins', 'playfair'].indexOf(pre.theme.font) >= 0 ? 'cairo' : pre.theme.font) : (['cairo', 'tajawal', 'almarai'].indexOf(pre.theme.font) >= 0 ? 'inter' : pre.theme.font);
    return pre;
  };
  // ---------- images ----------
  A.imageUrl = function (prompt, w, h, seed) { return 'https://image.pollinations.ai/prompt/' + encodeURIComponent(prompt) + '?width=' + (w || 1024) + '&height=' + (h || 768) + '&seed=' + (seed || Math.floor(Math.random() * 99999)) + '&nologo=true&safe=true'; };
  A.genImage = async function (prompt, w, h) {
    var ac = new AbortController(), tm = setTimeout(function () { ac.abort(); }, 110000);
    try {
      var r = await fetch(A.imageUrl(prompt, w, h), { signal: ac.signal }); if (!r.ok) throw new Error('HTTP ' + r.status);
      var b = await r.blob(); if (!/^image\//.test(b.type)) throw new Error('not_image');
      return await AWC.store.fileToImage(new File([b], 'ai.jpg', { type: b.type }), 1000);
    } finally { clearTimeout(tm); }
  };
})();
/* Real analysis/fix tools. Everything here inspects the actual rendered pages. */
(function () {
  var T = AWC.tools = {};
  function W(pr) { return pr.lang === 'ar'; }
  function dom(html) { return new DOMParser().parseFromString(html, 'text/html'); }
  function pagesHtml(pr) { return pr.pages.map(function (p) { return { page: p, html: AWC.renderPage(pr, p, {}) }; }); }
  // ---- bug fixer: structure checks + auto fix ----
  T.bugs = function (pr) {
    var issues = [], hrefs = {};
    pr.pages.forEach(function (p) { hrefs[AWC.pageHref(pr, p)] = 1; });
    var slugs = {};
    pr.pages.forEach(function (p) { if (slugs[p.slug]) issues.push({ sev: 'error', id: 'dupslug', page: p.id, msg: W(pr) ? 'اسم صفحة مكرر: ' + p.slug : 'Duplicate page slug: ' + p.slug }); slugs[p.slug] = 1; if (!p.sections.length) issues.push({ sev: 'warn', id: 'empty', page: p.id, msg: (W(pr) ? 'صفحة فارغة: ' : 'Empty page: ') + p.title }); });
    pr.pages.forEach(function (p) {
      p.sections.forEach(function (s) {
        var chk = function (o, path) {
          if (typeof o === 'string') { if (/^[a-z0-9_-]+\.html(#.*)?$/i.test(o) && !hrefs[o.split('#')[0]]) issues.push({ sev: 'error', id: 'link', sid: s.id, page: p.id, path: path, val: o, msg: (W(pr) ? 'رابط مكسور: ' : 'Broken link: ') + o + ' (' + p.title + ')' }); }
          else if (Array.isArray(o)) o.forEach(function (v, i) { chk(v, path + '.' + i); }); else if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { chk(o[k], path ? path + '.' + k : k); });
        };
        if (s.type !== 'html') chk(s.props, '');
        if (s.props.items && !Array.isArray(s.props.items)) issues.push({ sev: 'error', id: 'items', sid: s.id, page: p.id, msg: 'items is not a list' });
      });
    });
    if (pr.header.cta && pr.header.cta.href && /\.html/.test(pr.header.cta.href) && !hrefs[pr.header.cta.href.split('#')[0]]) issues.push({ sev: 'error', id: 'hdrlink', val: pr.header.cta.href, msg: (W(pr) ? 'رابط الهيدر مكسور: ' : 'Header button link broken: ') + pr.header.cta.href });
    return issues;
  };
  T.fixBugs = function (pr) {
    var n = 0, home = AWC.pageHref(pr, pr.pages[0]);
    var contact = pr.pages.filter(function (p) { return p.slug === 'contact'; })[0];
    function fix(o, key, holder) { var v = holder[key]; if (typeof v === 'string' && /^[a-z0-9_-]+\.html(#.*)?$/i.test(v)) { var base = v.split('#')[0], ok = pr.pages.some(function (p) { return AWC.pageHref(pr, p) === base; }); if (!ok) { holder[key] = /contact/.test(base) && !contact ? '#contact' : home; n++; } } }
    function walk(o) { if (Array.isArray(o)) o.forEach(function (v, i) { if (typeof v === 'string') fix(null, i, o); else walk(v); }); else if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { if (typeof o[k] === 'string') fix(null, k, o); else walk(o[k]); }); }
    pr.pages.forEach(function (p) { var seen = {}; p.sections.forEach(function (s) { if (s.type !== 'html') walk(s.props); }); if (seen[p.slug]) {} });
    var seen = {}; pr.pages.forEach(function (p) { var b = p.slug, k = 1; while (seen[p.slug]) p.slug = b + '-' + (++k); if (p.slug !== b) n++; seen[p.slug] = 1; });
    if (pr.header.cta && pr.header.cta.href) { var h = pr.header.cta; fix(null, 'href', h); }
    pr.pages.forEach(function (p) { if (!p.sections.length) { p.sections.push(AWC.newSection('richtext', pr.lang, { title: p.title, body: W(pr) ? 'محتوى هذه الصفحة قريبًا.' : 'Content for this page is coming soon.' })); n++; } });
    return n;
  };
  // ---- accessibility ----
  T.a11y = function (pr) {
    var issues = [], th = pr.theme;
    var onp = AWC.color.on(th.primary), c1 = AWC.color.contrast(th.primary, onp);
    if (c1 < 4.5) issues.push({ sev: 'error', id: 'btnContrast', msg: (W(pr) ? 'تباين نص الأزرار منخفض: ' : 'Low button text contrast: ') + c1.toFixed(2) + ':1', fix: true });
    var bg = th.mode === 'dark' ? '#0b1020' : '#ffffff', c2 = AWC.color.contrast(th.mode === 'dark' && AWC.color.lum(th.primary) < 0.12 ? AWC.color.mix(th.primary, '#ffffff', 0.35) : th.primary, bg);
    if (c2 < 3) issues.push({ sev: 'warn', id: 'linkContrast', msg: (W(pr) ? 'لون العناوين الأساسي ضعيف مقابل الخلفية: ' : 'Primary color is weak against the page background: ') + c2.toFixed(2) + ':1', fix: true });
    pagesHtml(pr).forEach(function (x) {
      var d = dom(x.html), t = x.page.title;
      if (d.querySelectorAll('h1').length !== 1) issues.push({ sev: 'warn', id: 'h1', page: x.page.id, msg: (W(pr) ? 'يجب أن يحتوي على عنوان رئيسي واحد (h1): ' : 'Needs exactly one h1: ') + t + ' (' + d.querySelectorAll('h1').length + ')', fix: true });
      d.querySelectorAll('img').forEach(function (im) { if (!im.hasAttribute('alt')) issues.push({ sev: 'error', id: 'alt', page: x.page.id, msg: (W(pr) ? 'صورة بدون نص بديل: ' : 'Image missing alt: ') + t }); });
      d.querySelectorAll('a').forEach(function (a) { if (!a.textContent.trim() && !a.getAttribute('aria-label')) issues.push({ sev: 'error', id: 'linkname', page: x.page.id, msg: (W(pr) ? 'رابط بدون نص: ' : 'Link without text: ') + t }); });
      d.querySelectorAll('input:not([type=hidden]),textarea').forEach(function (i) { if (!i.getAttribute('aria-label') && !i.closest('label')) issues.push({ sev: 'error', id: 'label', page: x.page.id, msg: (W(pr) ? 'حقل بدون تسمية: ' : 'Form field without label: ') + t }); });
      var last = 0; d.querySelectorAll('h1,h2,h3,h4').forEach(function (h) { var l = +h.tagName[1]; if (last && l > last + 1) issues.push({ sev: 'warn', id: 'hskip', page: x.page.id, msg: (W(pr) ? 'تخطي مستوى عنوان: ' : 'Heading level skipped: ') + t }); last = l; });
    });
    if (!pr.lang) issues.push({ sev: 'error', id: 'lang', msg: 'Missing lang' });
    return issues;
  };
  T.fixA11y = function (pr) {
    var n = 0, th = pr.theme;
    if (AWC.color.contrast(th.primary, AWC.color.on(th.primary)) < 4.5) { var c = th.primary, k = 0; while (AWC.color.contrast(c, AWC.color.on(c)) < 4.5 && k++ < 12) { c = AWC.color.mix(c, AWC.color.lum(c) > 0.4 ? '#000000' : '#ffffff', 0.12); } th.primary = c; n++; }
    pr.pages.forEach(function (p) { var h1 = p.sections.filter(function (s) { return s.type === 'hero'; }).length; if (!h1 && p.sections[0] && ['richtext', 'article'].indexOf(p.sections[0].type) < 0) { var s0 = p.sections[0]; if (s0.type !== 'html' && s0.props && !s0.props.__h1) { /* promote page title via richtext heading */ p.sections.unshift(AWC.newSection('richtext', pr.lang, { title: p.title, body: p.seo && p.seo.desc || pr.seo.desc || '' })); n++; } } });
    return n;
  };
  // ---- SEO ----
  T.seo = function (pr) {
    var issues = [];
    pr.pages.forEach(function (p) {
      var title = (p.seo && p.seo.title) || p.title + ' | ' + (pr.header.brand || pr.name), desc = (p.seo && p.seo.desc) || pr.seo.desc || '';
      if (title.length > 65) issues.push({ sev: 'warn', id: 'titlelong', page: p.id, msg: (W(pr) ? 'عنوان طويل: ' : 'Title too long: ') + title.length });
      if (!desc) issues.push({ sev: 'error', id: 'nodesc', page: p.id, msg: (W(pr) ? 'لا يوجد وصف: ' : 'No meta description: ') + p.title, fix: true });
      else if (desc.length < 50 || desc.length > 160) issues.push({ sev: 'warn', id: 'desclen', page: p.id, msg: (W(pr) ? 'طول الوصف غير مثالي (' : 'Description length not ideal (') + desc.length + ') ' + p.title, fix: true });
    });
    var slugs = pr.pages.filter(function (p) { return /^page-/.test(p.slug); }); if (slugs.length) issues.push({ sev: 'warn', id: 'slug', msg: W(pr) ? 'عناوين صفحات غير وصفية' : 'Non-descriptive page URLs' });
    return issues;
  };
  T.fixSeo = function (pr) {
    var n = 0;
    pr.pages.forEach(function (p) {
      p.seo = p.seo || {}; var best = '';
      p.sections.forEach(function (s) { if (!best) best = s.props.sub || s.props.text || s.props.body || s.props.excerpt || ''; });
      var d = p.seo.desc || pr.seo.desc || best || pr.name; d = String(d).replace(/\s+/g, ' ').trim();
      if (d.length < 50 && pr.seo.desc && pr.seo.desc.length > d.length) d = pr.seo.desc;
      if (d.length > 155) d = d.slice(0, 152).replace(/\s+\S*$/, '') + '…';
      if (d !== p.seo.desc) { p.seo.desc = d; n++; }
      if (!p.seo.title && (p.title + ' | ' + pr.header.brand).length > 62) { p.seo.title = p.title.slice(0, 40); n++; }
    });
    if (!pr.seo.desc) { pr.seo.desc = pr.pages[0].seo.desc; n++; }
    return n;
  };
  // ---- analysis / performance ----
  T.analyze = function (pr) {
    var out = { pages: [], total: 0, words: 0, images: 0, dataImgBytes: 0, nodes: 0, scripts: 0 };
    pagesHtml(pr).forEach(function (x) {
      var d = dom(x.html), bytes = new Blob([x.html]).size, nodes = d.querySelectorAll('*').length, imgs = d.querySelectorAll('img').length, words = (d.body.textContent || '').split(/\s+/).filter(Boolean).length;
      out.pages.push({ title: x.page.title, kb: +(bytes / 1024).toFixed(1), nodes: nodes, images: imgs, words: words }); out.total += bytes; out.nodes += nodes; out.images += imgs; out.words += words;
    });
    pr.pages.forEach(function (p) { p.sections.forEach(function (s) { JSON.stringify(s.props).replace(/data:image\/[a-z+]+;[a-z0-9]+,[^"]{2000,}/g, function (m) { out.dataImgBytes += m.length; return ''; }); }); });
    out.fontFamilies = (AWC.FONTS[pr.theme.font] || {}).q ? 1 : 0; out.sections = pr.pages.reduce(function (a, p) { return a + p.sections.length; }, 0);
    var score = 100; if (out.total / pr.pages.length > 120000) score -= 15; if (out.dataImgBytes > 300000) score -= 15; if (out.fontFamilies) score -= 5; if (out.nodes / pr.pages.length > 1500) score -= 10;
    out.score = Math.max(0, score); return out;
  };
  T.optimize = function (pr) {
    var log = [], before = T.analyze(pr).total;
    if (pr.customCss) { var m = pr.customCss.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{};:,>])\s*/g, '$1').trim(); if (m.length < pr.customCss.length) { pr.customCss = m; log.push(W(pr) ? 'تصغير CSS المخصص' : 'Minified custom CSS'); } }
    pr.pages.forEach(function (p) { p.sections.forEach(function (s) {
      var walk = function (o, k) { Object.keys(o || {}).forEach(function (key) { var v = o[key]; if (typeof v === 'string' && /^data:image\/(jpeg|png);/.test(v) && v.length > 220000) { o[key] = ''; log.push(W(pr) ? 'أُزيلت صورة ضخمة (' + Math.round(v.length / 1024) + ' KB)' : 'Removed oversized image (' + Math.round(v.length / 1024) + ' KB)'); } else if (v && typeof v === 'object') walk(v); }); };
      walk(s.props); }); });
    if (!pr.theme.font || (AWC.FONTS[pr.theme.font] || {}).q) { /* keep, but offer */ }
    return { log: log, saved: Math.max(0, before - T.analyze(pr).total) };
  };
  // ---- responsive check in a real 360px frame ----
  T.responsive = function (pr, width) {
    width = width || 360;
    return Promise.all(pr.pages.map(function (p) {
      return new Promise(function (res) {
        var f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-same-origin'); f.style.cssText = 'position:fixed;left:-9999px;top:0;width:' + width + 'px;height:800px;border:0;visibility:hidden';
        f.onload = function () { try { var d = f.contentDocument, over = d.documentElement.scrollWidth - width; var bad = []; d.querySelectorAll('body *').forEach(function (el) { var r = el.getBoundingClientRect(); if (r.right > width + 2 && bad.length < 3 && el.children.length < 4) bad.push(el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).split(' ')[0] : '')); }); res({ page: p.title, overflow: Math.max(0, over), culprits: bad }); } catch (e) { res({ page: p.title, overflow: 0, culprits: [], error: String(e) }); } f.remove(); };
        document.body.appendChild(f); f.srcdoc = AWC.renderPage(pr, p, {});
      });
    }));
  };
  T.fixResponsive = function (pr) { var css = 'html,body{overflow-x:hidden}img,video,iframe,table{max-width:100%}.grid{grid-template-columns:repeat(auto-fit,minmax(min(250px,100%),1fr))}.grid.c2{grid-template-columns:repeat(auto-fit,minmax(min(340px,100%),1fr))}'; if ((pr.customCss || '').indexOf('/*awc-responsive*/') < 0) { pr.customCss = (pr.customCss || '') + '\n/*awc-responsive*/' + css; return 1; } return 0; };
  // ---- logo creator (real SVG) ----
  T.logos = function (name, primary, accent) {
    var ini = (String(name || 'A').trim().split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2) || 'A').toUpperCase(), c = AWC.color, on = c.on(primary), out = [];
    var font = AWC.isAr(name) ? "Cairo,Tahoma,sans-serif" : "Poppins,Inter,Arial,sans-serif";
    function wrap(inner, w, label) { var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (w || 512) + ' 512" width="' + (w || 512) + '" height="512"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + primary + '"/><stop offset="1" stop-color="' + accent + '"/></linearGradient></defs>' + inner + '</svg>'; return { name: label, svg: svg }; }
    var tx = function (x, y, s, fill, wgt) { return '<text x="' + x + '" y="' + y + '" font-family="' + font + '" font-size="' + s + '" font-weight="' + (wgt || 800) + '" fill="' + fill + '" text-anchor="middle">' + AWC.esc(ini) + '</text>'; };
    out.push(wrap('<rect x="40" y="40" width="432" height="432" rx="110" fill="url(#g)"/>' + tx(256, 330, 230, on), 512, 'Rounded'));
    out.push(wrap('<circle cx="256" cy="256" r="216" fill="url(#g)"/>' + tx(256, 330, 220, on), 512, 'Circle'));
    out.push(wrap('<polygon points="256,30 462,148 462,364 256,482 50,364 50,148" fill="url(#g)"/>' + tx(256, 325, 200, on), 512, 'Hexagon'));
    out.push(wrap('<rect x="50" y="50" width="412" height="412" rx="40" fill="none" stroke="url(#g)" stroke-width="28"/>' + tx(256, 330, 220, primary), 512, 'Outline'));
    out.push(wrap('<path d="M256 40 L460 256 L256 472 L52 256 Z" fill="url(#g)"/><circle cx="256" cy="256" r="84" fill="' + on + '" opacity=".92"/>' + tx(256, 292, 100, primary), 512, 'Diamond'));
    var nm = AWC.esc(String(name || ini).slice(0, 18)), wlen = Math.max(380, 150 + nm.length * 46);
    out.push(wrap('<rect x="30" y="170" width="170" height="170" rx="46" fill="url(#g)"/>' + tx(115, 290, 100, on) + '<text x="225" y="288" font-family="' + font + '" font-size="92" font-weight="800" fill="' + primary + '">' + nm + '</text>', wlen + 220, 'Wordmark'));
    return out;
  };
  T.svgToPng = function (svg, size) { return new Promise(function (res, rej) { var im = new Image(); im.onload = function () { var cv = document.createElement('canvas'); cv.width = size || 512; cv.height = Math.round((size || 512) * im.height / im.width); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); cv.toBlob(function (b) { b ? res(b) : rej(new Error('png')); }, 'image/png'); }; im.onerror = function () { rej(new Error('svg')); }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }); };
  // ---- redesign (local, keeps all content) ----
  var PALS = [['#2563eb', '#06b6d4'], ['#7c3aed', '#ec4899'], ['#059669', '#84cc16'], ['#ea580c', '#f59e0b'], ['#0f172a', '#6366f1'], ['#db2777', '#f59e0b'], ['#0d9488', '#6366f1'], ['#dc2626', '#f97316']];
  T.palettes = PALS;
  T.redesign = function (pr) {
    var pick = PALS[Math.floor(Math.random() * PALS.length)], st = AWC.STYLES[Math.floor(Math.random() * AWC.STYLES.length)];
    pr.theme.primary = pick[0]; pr.theme.accent = pick[1]; pr.theme.style = st; pr.theme.radius = st === 'bold' ? 8 : st === 'elegant' ? 6 : 12 + Math.floor(Math.random() * 14);
    pr.pages.forEach(function (p) { p.sections.forEach(function (s) { if (s.type === 'hero') s.props.variant = Math.random() > 0.5 ? 'split' : 'center'; }); });
    return st;
  };
})();
/* Platform UI core: helpers, shell, router, landing, auth */
(function () {
  var U = AWC.ui = { routes: {} };
  U.lang = function () { return AWC.store.settings().ui; };
  window.L = function (ar, en) { return U.lang() === 'ar' ? ar : en; };
  var h = U.h = function (tag, props) {
    var el = document.createElement(tag), kids = Array.prototype.slice.call(arguments, 2);
    Object.keys(props || {}).forEach(function (k) {
      var v = props[k]; if (v == null || v === false) return;
      if (k === 'class') el.className = v; else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v); else if (k === 'html') el.innerHTML = v; else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v); else if (k === 'value') el.value = v; else if (v === true) el.setAttribute(k, ''); else el.setAttribute(k, v);
    });
    (function add(a) { a.forEach(function (c) { if (c == null || c === false) return; if (Array.isArray(c)) add(c); else el.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c))); }); })(kids);
    return el;
  };
  U.$ = function (s, r) { return (r || document).querySelector(s); };
  U.toast = function (msg, kind) {
    var box = U.$('#toasts') || document.body.appendChild(h('div', { id: 'toasts', 'aria-live': 'polite' }));
    var t = h('div', { class: 'toast ' + (kind || '') }, msg); box.appendChild(t); setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 300); }, kind === 'err' ? 6000 : 3200);
  };
  U.modal = function (title, body, opts) {
    opts = opts || {}; var close = function () { ov.remove(); if (opts.onclose) opts.onclose(); };
    var ov = h('div', { class: 'ov', onclick: function (e) { if (e.target === ov) close(); } }, h('div', { class: 'modal' + (opts.wide ? ' wide' : ''), role: 'dialog', 'aria-label': title }, h('div', { class: 'mh' }, h('h3', {}, title), h('button', { class: 'x', onclick: close, 'aria-label': 'close' }, '✕')), h('div', { class: 'mb' }, body)));
    document.body.appendChild(ov); var f = ov.querySelector('input,textarea,button.primary'); if (f && !opts.nofocus) setTimeout(function () { f.focus(); }, 30); return { close: close, el: ov };
  };
  U.confirm = function (msg, ok, danger) {
    var m = U.modal(L('تأكيد', 'Confirm'), h('div', {}, h('p', {}, msg), h('div', { class: 'row end' }, h('button', { class: 'btn', onclick: function () { m.close(); } }, L('إلغاء', 'Cancel')), h('button', { class: 'btn ' + (danger ? 'danger' : 'primary'), onclick: function () { m.close(); ok(); } }, L('تأكيد', 'Confirm')))), { nofocus: true });
  };
  U.fmtDate = function (t) { try { return new Date(t).toLocaleString(U.lang() === 'ar' ? 'ar-EG' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return ''; } };
  U.applyPrefs = function () { var s = AWC.store.settings(); document.documentElement.lang = s.ui; document.documentElement.dir = s.ui === 'ar' ? 'rtl' : 'ltr'; document.documentElement.classList.toggle('dark', !!s.dark); };
  U.errMsg = function (e) { var m = { bad_email: L('بريد إلكتروني غير صالح', 'Invalid email'), short_pw: L('كلمة المرور ٦ أحرف على الأقل', 'Password must be 6+ characters'), exists: L('هذا البريد مسجل بالفعل', 'Email already registered'), bad_login: L('بيانات الدخول غير صحيحة', 'Wrong email or password'), storage: L('مساحة التخزين في المتصفح ممتلئة. احذف مشاريع أو صورًا كبيرة.', 'Browser storage is full. Delete projects or large images.'), ai_failed: L('تعذّر الوصول لمزود الذكاء الاصطناعي الآن', 'Could not reach any AI provider right now') }; return m[e.message] || e.message; };
  // ---------- router ----------
  U.go = function (hash) { if (location.hash === hash) U.render(); else location.hash = hash; };
  U.render = function () {
    U.applyPrefs(); var path = (location.hash || '#/').replace(/^#/, '') || '/', parts = path.split('?')[0].split('/').filter(Boolean), name = parts[0] || 'home';
    var q = {}; (path.split('?')[1] || '').split('&').forEach(function (kv) { if (kv) { var p = kv.split('='); q[p[0]] = decodeURIComponent(p[1] || ''); } });
    var root = U.$('#app'); if (U.cleanup) { try { U.cleanup(); } catch (e) {} U.cleanup = null; }
    var protectedRoute = ['dashboard', 'editor', 'settings', 'tools', 'templates'].indexOf(name) >= 0;
    if (protectedRoute && !AWC.store.user()) { U.after = location.hash; return U.go('#/login'); }
    root.innerHTML = ''; var r = U.routes[name] || U.routes.home;
    document.body.className = 'page-' + name;
    try { r(root, parts.slice(1), q); } catch (e) { console.error(e); root.appendChild(h('div', { class: 'wrap pad' }, h('h2', {}, 'Error'), h('pre', {}, String(e && e.stack || e)))); }
    window.scrollTo(0, 0);
  };
  U.topbar = function (active) {
    var u = AWC.store.user(), s = AWC.store.settings();
    var link = function (id, ar, en, hash) { return h('a', { class: 'tl' + (active === id ? ' on' : ''), href: hash }, L(ar, en)); };
    var menu = h('nav', { class: 'tnav' }, link('home', 'الرئيسية', 'Home', '#/'), u ? link('dashboard', 'مشاريعي', 'My projects', '#/dashboard') : null, link('templates', 'القوالب', 'Templates', '#/templates'), link('tools', 'الأدوات', 'AI tools', '#/tools'), u ? link('settings', 'الإعدادات', 'Settings', '#/settings') : null);
    var bar = h('header', { class: 'topbar' }, h('div', { class: 'wrap tb' },
      h('a', { class: 'logo', href: '#/' }, h('span', { class: 'lgm' }, '✦'), h('b', {}, 'AI Web Creator')), h('button', { class: 'ib burger', 'aria-label': 'menu', onclick: function () { menu.classList.toggle('open'); } }, '☰'), menu,
      h('div', { class: 'tact' },
        h('button', { class: 'ib', title: L('English', 'العربية'), onclick: function () { s.ui = s.ui === 'ar' ? 'en' : 'ar'; AWC.store.saveSettings(s); U.render(); } }, s.ui === 'ar' ? 'EN' : 'ع'),
        h('button', { class: 'ib', title: L('الوضع الداكن', 'Dark mode'), onclick: function () { s.dark = !s.dark; AWC.store.saveSettings(s); U.render(); } }, s.dark ? '☀️' : '🌙'),
        u ? h('a', { class: 'btn sm', href: '#/dashboard' }, u.guest ? L('ضيف', 'Guest') : u.name) : h('a', { class: 'btn sm primary', href: '#/login' }, L('دخول', 'Log in')))));
    return bar;
  };
  U.footer = function () { return h('footer', { class: 'pf' }, h('div', { class: 'wrap' }, h('p', {}, L('AI Web Creator: منصة مجانية لإنشاء المواقع بالذكاء الاصطناعي. تُحفظ المشاريع في متصفحك.', 'AI Web Creator: a free AI website builder. Your projects are saved in your browser.')))); };

  // ---------- creating a project from a prompt ----------
  var EXAMPLES = [['🛍️', 'أريد متجرًا إلكترونيًا لبيع الملابس', 'An online clothing store'], ['🏠', 'موقع لشركة عقارات في القاهرة', 'A real estate agency website'], ['🍽️', 'موقع لمطعم إيطالي مع قائمة طعام', 'A website for an Italian restaurant with a menu'], ['🧑‍💻', 'موقع شخصي لمصمم جرافيك', 'A personal portfolio for a graphic designer'], ['🎓', 'منصة تعليمية لدورات البرمجة', 'An education platform for coding courses'], ['📰', 'موقع أخبار تقنية', 'A tech news website'], ['🧰', 'موقع لعرض خدمات الصيانة المنزلية', 'A home repair services website'], ['📈', 'لوحة تحكم لإدارة المبيعات مع تسجيل دخول', 'A sales dashboard with login'], ['💻', 'موقع لشركة تقنية ناشئة بألوان أزرق وأسود', 'A tech startup website in blue and black']];
  U.EXAMPLES = EXAMPLES;
  // Creates the project instantly (local skeleton) and opens the editor; AI fills the copy in the background.
  U.createFromPrompt = function (prompt, opts) {
    opts = opts || {}; prompt = String(prompt || '').trim(); if (prompt.length < 3) return U.toast(L('اكتب وصفًا للموقع أولًا', 'Describe your site first'), 'err');
    var spec = AWC.ai.localSpec(prompt, { kind: opts.kind, lang: opts.lang });
    var pr = AWC.buildSite(spec); pr.brief = prompt; pr.type = spec.kind;
    try { AWC.store.addProject(pr); } catch (e) { return U.toast(U.errMsg(e), 'err'); }
    U.pendingGen = { id: pr.id, prompt: prompt, spec: spec, kind: opts.kind };
    U.go('#/editor/' + pr.id);
  };
  U.newProjectModal = function (opts) {
    opts = opts || {};
    var ta = h('textarea', { rows: 4, placeholder: L('مثال: موقع لمطعم بيتزا في الإسكندرية بألوان حمراء', 'Example: a website for a pizza restaurant in Alexandria in red tones') });
    var m = U.modal(L('مشروع جديد', 'New project'), h('div', {},
      h('label', { class: 'fl' }, L('صف الموقع الذي تريده', 'Describe the site you want'), ta),
      h('div', { class: 'row end' }, h('button', { class: 'btn', onclick: function () { var pr = AWC.blankProject(L('موقعي', 'My site'), U.lang()); pr.pages = [{ id: AWC.uid('pg_'), title: L('الرئيسية', 'Home'), slug: 'index', home: true, nav: true, seo: { title: '', desc: '' }, sections: [AWC.newSection('hero', U.lang())] }]; AWC.store.addProject(pr); m.close(); U.go('#/editor/' + pr.id); } }, L('مشروع فارغ', 'Blank project')), h('button', { class: 'btn', onclick: function () { m.close(); U.go('#/templates'); } }, L('من قالب', 'From template')), h('button', { class: 'btn primary', onclick: function () { m.close(); U.createFromPrompt(ta.value, opts); } }, '✨ ' + L('أنشئ بالذكاء الاصطناعي', 'Create with AI')))));
  };
  // ---------- landing ----------
  U.routes.home = function (root) {
    var ta = h('textarea', { id: 'prompt', rows: 3, placeholder: L('صف موقعك… مثال: أريد موقعًا لشركة عقارات بألوان أزرق وذهبي', 'Describe your site… e.g. a real estate website in blue and gold'), onkeydown: function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) go.click(); } });
    var go = h('button', { class: 'btn primary lg', id: 'gen', onclick: function () { U.createFromPrompt(ta.value); } }, '✨ ' + L('أنشئ موقعي بالذكاء الاصطناعي', 'Create my site with AI'));
    var chips = h('div', { class: 'chips' }, EXAMPLES.map(function (e) { return h('button', { class: 'chip', onclick: function () { ta.value = L(e[1], e[2]); ta.focus(); } }, e[0] + ' ' + L(e[1], e[2])); }));
    var tpls = AWC.templates().filter(function (t, i) { return t.variant === 0; }).slice(0, 8);
    var feats = [['⚡', 'سريع جدًا', 'الهيكل يظهر فورًا والمحتوى يكتمل بالذكاء الاصطناعي خلال ثوانٍ.', 'Fast', 'The structure appears instantly and AI fills in the content in seconds.'], ['🧩', 'مشروع ويب حقيقي', 'صفحات HTML وCSS وJS فعلية قابلة للتعديل والتنزيل.', 'A real web project', 'Actual HTML, CSS and JS pages you can edit and download.'], ['💬', 'عدّل بالمحادثة', 'قل ما تريد وسيعدّل المساعد الموقع دون أن يحذف الأجزاء السليمة.', 'Edit by chatting', 'Say what you want; the assistant edits without deleting what works.'], ['🌍', 'عربي وإنجليزي', 'واجهة RTL كاملة، وترجمة الموقع بنقرة.', 'Arabic and English', 'Full RTL, with one-click site translation.'], ['🆓', 'مجاني فعلًا', 'بدون اشتراك أو دفع. تعمل على مزودين مجانيين وتقبل مفاتيحك.', 'Actually free', 'No subscription or payment. Free AI providers, or bring your own key.'], ['📱', 'يعمل على الهاتف', 'معاينة للهاتف والتابلت والكمبيوتر ومحرر مناسب للجوال.', 'Mobile ready', 'Phone, tablet and desktop preview, plus a mobile friendly editor.']];
    root.appendChild(h('div', {}, U.topbar('home'),
      h('section', { class: 'lhero' }, h('div', { class: 'wrap' }, h('span', { class: 'pill' }, '✦ ' + L('منصة مجانية لإنشاء المواقع', 'Free AI website builder')), h('h1', {}, L('اكتب فكرتك. احصل على موقع حقيقي.', 'Describe it. Get a real website.')), h('p', { class: 'lead' }, L('موقع كامل متعدد الصفحات، قابل للتعديل والنشر، من وصف بسيط بالعربية أو الإنجليزية. بدون برمجة.', 'A complete multi-page site you can edit and publish, from a short description in Arabic or English. No coding.')),
        h('div', { class: 'pbox' }, ta, h('div', { class: 'row end' }, go)), chips)),
      h('section', { class: 'sec' }, h('div', { class: 'wrap' }, h('h2', { class: 'ct' }, L('مميزات المنصة', 'Why AI Web Creator')), h('div', { class: 'grid3' }, feats.map(function (f) { return h('div', { class: 'card' }, h('div', { class: 'ico' }, f[0]), h('h3', {}, L(f[1], f[3])), h('p', {}, L(f[2], f[4]))); })))),
      h('section', { class: 'sec alt' }, h('div', { class: 'wrap' }, h('h2', { class: 'ct' }, L('نماذج للإلهام', 'Get inspired')), h('p', { class: 'ct mut' }, L(AWC.templates().length + ' قالبًا جاهزًا، كلها قابلة للتعديل الكامل.', AWC.templates().length + ' templates, every one fully editable.')), h('div', { class: 'tgrid' }, tpls.map(function (t) { return U.templateCard(t); })), h('div', { class: 'row center' }, h('a', { class: 'btn primary', href: '#/templates' }, L('كل القوالب', 'All templates')))),
        null), U.footer()));
    ta.focus();
  };
  // ---------- template card with a live thumbnail ----------
  U.thumb = function (pr, pageIdx) {
    var box = h('div', { class: 'thumb' }), done = false;
    var fill = function () { if (done) return; done = true; var f = h('iframe', { sandbox: '', tabindex: '-1', loading: 'lazy', title: 'preview' }); f.srcdoc = AWC.renderPage(pr, pr.pages[pageIdx || 0], {}).replace('</head>', '<style>.rv{opacity:1!important;transform:none!important}</style></head>'); box.appendChild(f); };
    if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); fill(); } }, { rootMargin: '300px' }); setTimeout(function () { io.observe(box); }, 0); } else fill();
    return box;
  };
  U.templateCard = function (t) {
    var pr = AWC.buildSite({ kind: t.kind, lang: U.lang(), variant: t.variant });
    return h('div', { class: 'tcard' }, U.thumb(pr), h('div', { class: 'tinfo' }, h('div', {}, h('b', {}, t.icon + ' ' + L(t.name.ar, t.name.en)), h('div', { class: 'mut sm' }, t.pal[2] + ' · ' + (t.pal[3] === 'dark' ? L('داكن', 'dark') : L('فاتح', 'light')))), h('button', { class: 'btn sm primary', onclick: function () { if (!AWC.store.user()) { U.after = '#/templates'; return U.go('#/login'); } U.useTemplate(t); } }, L('استخدم', 'Use'))));
  };
  U.useTemplate = function (t) {
    var nm = h('input', { value: '', placeholder: L('اسم موقعك (اختياري)', 'Your site name (optional)') }), lang = h('select', {}, h('option', { value: 'ar', selected: U.lang() === 'ar' }, 'العربية'), h('option', { value: 'en', selected: U.lang() === 'en' }, 'English')), brief = h('textarea', { rows: 3, placeholder: L('اختياري: صف نشاطك ليحوّل الذكاء الاصطناعي القالب إلى موقعك الخاص', 'Optional: describe your business and AI will turn the template into your own site') });
    var m = U.modal(L('استخدام القالب', 'Use template') + ': ' + L(t.name.ar, t.name.en), h('div', {}, h('label', { class: 'fl' }, L('اسم الموقع', 'Site name'), nm), h('label', { class: 'fl' }, L('لغة الموقع', 'Site language'), lang), h('label', { class: 'fl' }, L('خصّصه بالذكاء الاصطناعي', 'Personalize with AI'), brief),
      h('div', { class: 'row end' }, h('button', { class: 'btn primary', onclick: function () {
        var spec = { kind: t.kind, lang: lang.value, variant: t.variant, name: nm.value.trim() }; var pr = AWC.buildSite(spec); pr.brief = brief.value.trim() || nm.value.trim();
        try { AWC.store.addProject(pr); } catch (e) { return U.toast(U.errMsg(e), 'err'); } m.close();
        if (brief.value.trim()) U.pendingGen = { id: pr.id, prompt: brief.value.trim() + (nm.value.trim() ? ' (' + nm.value.trim() + ')' : ''), spec: spec, kind: t.kind, keepStyle: true };
        U.go('#/editor/' + pr.id); } }, L('ابدأ التحرير', 'Start editing')))));
  };
  // ---------- auth ----------
  U.routes.login = function (root) {
    var mode = 'login';
    var name = h('input', { autocomplete: 'name', placeholder: L('الاسم', 'Name') }), email = h('input', { type: 'email', autocomplete: 'email', placeholder: L('البريد الإلكتروني', 'Email') }), pw = h('input', { type: 'password', autocomplete: 'current-password', placeholder: L('كلمة المرور', 'Password') });
    var nameRow = h('label', { class: 'fl', hidden: true }, L('الاسم', 'Name'), name), msg = h('div', { class: 'err', role: 'alert' });
    var sub = h('button', { class: 'btn primary lg', type: 'submit' }, L('تسجيل الدخول', 'Log in'));
    var tabs = h('div', { class: 'tabsw' }); var paint = function () { tabs.innerHTML = ''; [['login', 'تسجيل الدخول', 'Log in'], ['register', 'إنشاء حساب', 'Create account']].forEach(function (x) { tabs.appendChild(h('button', { type: 'button', class: mode === x[0] ? 'on' : '', onclick: function () { mode = x[0]; paint(); } }, L(x[1], x[2]))); }); nameRow.hidden = mode !== 'register'; sub.textContent = mode === 'register' ? L('إنشاء حساب', 'Create account') : L('تسجيل الدخول', 'Log in'); pw.autocomplete = mode === 'register' ? 'new-password' : 'current-password'; msg.textContent = ''; }; paint();
    var form = h('form', { class: 'authc card', onsubmit: async function (e) { e.preventDefault(); msg.textContent = ''; sub.disabled = true; try { if (mode === 'register') await AWC.store.register(name.value, email.value, pw.value); else await AWC.store.login(email.value, pw.value); var to = U.after || '#/dashboard'; U.after = null; U.go(to); } catch (er) { msg.textContent = U.errMsg(er); } sub.disabled = false; } },
      h('h2', {}, L('أهلًا بك', 'Welcome')), tabs, nameRow, h('label', { class: 'fl' }, L('البريد الإلكتروني', 'Email'), email), h('label', { class: 'fl' }, L('كلمة المرور', 'Password'), pw), msg, sub,
      h('div', { class: 'or' }, L('أو', 'or')), h('button', { type: 'button', class: 'btn', onclick: function () { AWC.store.guest(); var to = U.after || '#/dashboard'; U.after = null; U.go(to); } }, L('المتابعة كضيف', 'Continue as guest')),
      h('p', { class: 'mut sm' }, L('الحسابات والمشاريع تُحفظ داخل هذا المتصفح فقط (بدون خادم). تسجيل الدخول بجوجل غير متاح لأنه يحتاج خادمًا للمصادقة.', 'Accounts and projects are stored in this browser only (no server). Google sign-in is not offered because it needs a server-side OAuth setup.')));
    root.appendChild(h('div', {}, U.topbar(''), h('div', { class: 'wrap pad center' }, form), U.footer()));
  };
})();
/* Dashboard, templates, tools, settings */
(function () {
  var U = AWC.ui, h = U.h, S = AWC.store;
  function pageWrap(root, active, kids) { root.appendChild(h('div', {}, U.topbar(active), h('div', { class: 'wrap pad' }, kids), U.footer())); }
  // ---------- dashboard ----------
  U.routes.dashboard = function (root) {
    var st = { q: '', sort: 'recent', filter: 'all' }, list = h('div', { class: 'pgrid' }), stats = h('div', { class: 'stats' });
    var inp = h('input', { type: 'search', placeholder: L('ابحث في المشاريع…', 'Search projects…'), oninput: function () { st.q = inp.value; paint(); } });
    var sort = h('select', { onchange: function () { st.sort = sort.value; paint(); } }, [['recent', 'الأحدث تعديلًا', 'Recently edited'], ['created', 'الأحدث إنشاءً', 'Newest'], ['name', 'الاسم', 'Name']].map(function (o) { return h('option', { value: o[0] }, L(o[1], o[2])); }));
    var tabs = h('div', { class: 'tabsw' });
    function paint() {
      var all = S.projects(), live = all.filter(function (p) { return !p.trashed; });
      stats.innerHTML = ''; [[live.length, 'كل المشاريع', 'Projects'], [live.filter(function (p) { return p.publish; }).length, 'منشورة', 'Published'], [live.filter(function (p) { return !p.publish; }).length, 'قيد الإنشاء', 'In progress'], [all.length - live.length, 'المحذوفة', 'Trash']].forEach(function (x) { stats.appendChild(h('div', { class: 'card kpi' }, h('b', {}, x[0]), h('span', { class: 'mut' }, L(x[1], x[2])))); });
      tabs.innerHTML = ''; [['all', 'الكل', 'All'], ['published', 'المنشورة', 'Published'], ['draft', 'قيد الإنشاء', 'Drafts'], ['trash', 'المحذوفات', 'Trash']].forEach(function (x) { tabs.appendChild(h('button', { class: st.filter === x[0] ? 'on' : '', onclick: function () { st.filter = x[0]; paint(); } }, L(x[1], x[2]))); });
      var rows = all.filter(function (p) { return st.filter === 'trash' ? p.trashed : !p.trashed && (st.filter === 'all' || (st.filter === 'published' ? p.publish : !p.publish)); }).filter(function (p) { return !st.q || (p.name + ' ' + (p.brief || '')).toLowerCase().indexOf(st.q.toLowerCase()) >= 0; });
      rows.sort(function (a, b) { return st.sort === 'name' ? a.name.localeCompare(b.name) : st.sort === 'created' ? (b.created || 0) - (a.created || 0) : (b.updated || 0) - (a.updated || 0); });
      list.innerHTML = '';
      if (!rows.length) list.appendChild(h('div', { class: 'empty card' }, h('div', { class: 'ico' }, '🗂️'), h('h3', {}, st.filter === 'trash' ? L('سلة المحذوفات فارغة', 'Trash is empty') : L('لا توجد مشاريع هنا', 'No projects here')), st.filter === 'trash' ? null : h('button', { class: 'btn primary', onclick: function () { U.newProjectModal(); } }, '＋ ' + L('أنشئ أول مشروع', 'Create your first project'))));
      rows.forEach(function (p) {
        var actions = p.trashed ? [h('button', { class: 'btn sm', onclick: function () { S.trash(p.id, false); paint(); } }, L('استعادة', 'Restore')), h('button', { class: 'btn sm danger', onclick: function () { U.confirm(L('حذف نهائي؟ لا يمكن التراجع.', 'Delete forever? This cannot be undone.'), function () { S.remove(p.id); paint(); }, true); } }, L('حذف نهائي', 'Delete forever'))] :
          [h('a', { class: 'btn sm primary', href: '#/editor/' + p.id }, L('فتح', 'Open')), h('button', { class: 'btn sm', title: L('نسخ', 'Duplicate'), onclick: function () { try { S.duplicate(p.id); paint(); U.toast(L('تم النسخ', 'Duplicated')); } catch (e) { U.toast(U.errMsg(e), 'err'); } } }, '⧉'), h('button', { class: 'btn sm', title: L('إعادة تسمية', 'Rename'), onclick: function () { var v = h('input', { value: p.name }); var m = U.modal(L('إعادة تسمية', 'Rename'), h('div', {}, v, h('div', { class: 'row end' }, h('button', { class: 'btn primary', onclick: function () { var q = S.project(p.id); q.name = v.value.trim() || q.name; q.header.brand = q.name; S.saveProject(q); m.close(); paint(); } }, L('حفظ', 'Save'))))); } }, '✎'), h('button', { class: 'btn sm danger', title: L('حذف', 'Delete'), onclick: function () { U.confirm(L('نقل المشروع إلى المحذوفات؟ يمكنك استعادته لاحقًا.', 'Move to trash? You can restore it later.'), function () { S.trash(p.id, true); paint(); }); } }, '🗑')];
        list.appendChild(h('div', { class: 'pcard card' }, U.thumb(p), h('div', { class: 'pinfo' }, h('b', {}, p.name), h('div', { class: 'row sm mut' }, h('span', {}, (p.publish ? '🟢 ' + L('منشور', 'Published') : '⚪ ' + L('مسودة', 'Draft'))), h('span', {}, p.pages.length + ' ' + L('صفحات', 'pages'))), h('div', { class: 'sm mut' }, L('آخر تعديل: ', 'Edited: ') + U.fmtDate(p.updated)), h('div', { class: 'row wrapr' }, actions))));
      });
    }
    var imp = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: function () { var f = imp.files[0]; if (!f) return; f.text().then(function (t) { var o = JSON.parse(t); if (!o.pages || !o.theme) throw new Error('not a project'); o.id = AWC.uid('p_'); o.publish = null; S.addProject(o); paint(); U.toast(L('تم الاستيراد', 'Imported')); }).catch(function (e) { U.toast(L('ملف غير صالح: ', 'Invalid file: ') + e.message, 'err'); }); } });
    var u = S.user(), used = S.usage();
    pageWrap(root, 'dashboard', [h('div', { class: 'row between wrapr' }, h('div', {}, h('h1', {}, L('مرحبًا ', 'Hello ') + (u.guest ? '' : u.name)), h('p', { class: 'mut' }, L('كل مشاريعك محفوظة تلقائيًا في هذا المتصفح.', 'All your projects are saved automatically in this browser.'))), h('div', { class: 'row' }, imp, h('button', { class: 'btn', onclick: function () { imp.click(); } }, '⬆ ' + L('استيراد مشروع', 'Import project')), h('button', { class: 'btn primary', onclick: function () { U.newProjectModal(); } }, '＋ ' + L('مشروع جديد', 'New project')))),
      stats, h('div', { class: 'row between wrapr toolbar' }, tabs, h('div', { class: 'row' }, inp, sort)), list, h('p', { class: 'mut sm' }, L('التخزين المستخدم: ', 'Storage used: ') + (used / 1048576).toFixed(2) + ' MB / ~5 MB')]);
    paint();
  };
  // ---------- templates ----------
  U.routes.templates = function (root) {
    var cat = 'all', grid = h('div', { class: 'tgrid' }), chips = h('div', { class: 'chips' });
    function paint() {
      chips.innerHTML = ''; chips.appendChild(h('button', { class: 'chip' + (cat === 'all' ? ' on' : ''), onclick: function () { cat = 'all'; paint(); } }, L('الكل', 'All') + ' (' + AWC.templates().length + ')'));
      Object.keys(AWC.packs).forEach(function (k) { chips.appendChild(h('button', { class: 'chip' + (cat === k ? ' on' : ''), onclick: function () { cat = k; paint(); } }, AWC.packs[k].icon + ' ' + L(AWC.packs[k].n.ar, AWC.packs[k].n.en))); });
      grid.innerHTML = ''; AWC.templates().filter(function (t) { return cat === 'all' || t.kind === cat; }).forEach(function (t) { grid.appendChild(U.templateCard(t)); });
    }
    pageWrap(root, 'templates', [h('h1', {}, L('مكتبة القوالب', 'Template library')), h('p', { class: 'mut' }, L('كل قالب موقع متعدد الصفحات قابل للتعديل الكامل، ويمكن تحويله لموقعك الخاص بالذكاء الاصطناعي.', 'Every template is a multi-page site, fully editable, and can be turned into your own with AI.')), chips, grid]); paint();
  };
  // ---------- tools ----------
  function projectPicker(onPick, kind) {
    var ps = S.projects().filter(function (p) { return !p.trashed; });
    if (!ps.length) { U.toast(L('أنشئ مشروعًا أولًا', 'Create a project first'), 'err'); return null; }
    var sel = h('select', {}, ps.map(function (p) { return h('option', { value: p.id }, p.name); }));
    return sel;
  }
  function runOnProject(title, work, opts) {
    var ps = S.projects().filter(function (p) { return !p.trashed; });
    if (!ps.length) return U.toast(L('أنشئ مشروعًا أولًا', 'Create a project first'), 'err');
    var sel = h('select', {}, ps.map(function (p) { return h('option', { value: p.id }, p.name); })), out = h('div', { class: 'tout' });
    var run = h('button', { class: 'btn primary', onclick: async function () { run.disabled = true; out.innerHTML = '<div class="spin"></div>'; try { var pr = S.project(sel.value); await work(pr, out, function () { S.snapshot(pr, title); S.saveProject(pr); }); } catch (e) { out.innerHTML = ''; out.appendChild(h('div', { class: 'err' }, U.errMsg(e))); } run.disabled = false; } }, L('تشغيل', 'Run'));
    U.modal(title, h('div', {}, h('label', { class: 'fl' }, L('المشروع', 'Project'), sel), h('div', { class: 'row end' }, run), out), { wide: true });
  }
  function issueList(pr, issues, fixLabel, fixFn, save, out, rerun) {
    out.innerHTML = '';
    if (!issues.length) return out.appendChild(h('div', { class: 'okbox' }, '✅ ' + L('لا توجد مشاكل', 'No issues found')));
    out.appendChild(h('ul', { class: 'issues' }, issues.map(function (i) { return h('li', { class: i.sev }, (i.sev === 'error' ? '⛔ ' : '⚠️ ') + i.msg); })));
    if (fixFn) out.appendChild(h('button', { class: 'btn primary', onclick: function () { var n = fixFn(pr); save(); U.toast(L('تم إصلاح ', 'Fixed ') + n); rerun(); } }, '🛠 ' + fixLabel));
  }
  var TOOLS = [
    ['🎨', 'AI Website Designer', 'مصمم المواقع', 'اكتب وصفًا وأنشئ موقعًا كاملًا.', 'Describe a site and generate it.', function () { U.newProjectModal(); }],
    ['🚀', 'AI Landing Page Builder', 'صفحة هبوط', 'صفحة هبوط تسويقية بصفحة واحدة.', 'A one page marketing landing page.', function () { promptTool(L('صفحة هبوط', 'Landing page'), 'marketing'); }],
    ['🧑‍💻', 'AI Portfolio Builder', 'معرض أعمال', 'موقع شخصي ومعرض أعمال.', 'A personal portfolio site.', function () { promptTool(L('معرض أعمال', 'Portfolio'), 'portfolio'); }],
    ['🛍️', 'AI Store Builder', 'متجر', 'متجر بسلة مشتريات حقيقية.', 'A store with a working cart.', function () { promptTool(L('متجر', 'Store'), 'store'); }],
    ['📝', 'AI Blog Builder', 'مدونة', 'مدونة بمقالات وصفحة مقال.', 'A blog with posts and an article page.', function () { promptTool(L('مدونة', 'Blog'), 'blog'); }],
    ['🖼️', 'AI Logo Creator', 'صانع الشعارات', 'شعارات SVG حقيقية قابلة للتنزيل.', 'Real SVG logos you can download.', logoTool],
    ['✍️', 'AI Content Writer', 'كاتب المحتوى', 'اكتب نصوصًا تسويقية احترافية.', 'Write professional marketing copy.', writerTool],
    ['🔎', 'AI SEO Optimizer', 'محسّن SEO', 'يفحص العناوين والأوصاف ويصلحها.', 'Checks titles and descriptions and fixes them.', function () { runOnProject('SEO', function (pr, out, save) { var go = function () { issueList(pr, AWC.tools.seo(pr), L('أصلح تلقائيًا', 'Auto fix'), AWC.tools.fixSeo, save, out, go); }; go(); }); }],
    ['🌐', 'AI Website Translator', 'مترجم المواقع', 'ترجم الموقع كاملًا مع قلب الاتجاه.', 'Translate the whole site and flip direction.', translateTool],
    ['💻', 'AI Code Assistant', 'مساعد الكود', 'اطلب تعديلات CSS وأقسام HTML من داخل المحرر.', 'Ask for CSS tweaks and HTML sections inside the editor.', function () { openEditorHint(); }],
    ['🐞', 'AI Bug Fixer', 'مصلح الأخطاء', 'يكتشف الروابط المكسورة والصفحات الفارغة ويصلحها.', 'Finds broken links and empty pages and fixes them.', function () { runOnProject(L('مصلح الأخطاء', 'Bug fixer'), function (pr, out, save) { var go = function () { issueList(pr, AWC.tools.bugs(pr), L('أصلح تلقائيًا', 'Auto fix'), AWC.tools.fixBugs, save, out, go); }; go(); }); }],
    ['📱', 'AI Responsive Designer', 'المصمم المتجاوب', 'يختبر عرض الهاتف فعليًا ويصلح الفيض الأفقي.', 'Tests a real phone width and fixes horizontal overflow.', function () { runOnProject(L('اختبار الاستجابة', 'Responsive check'), async function (pr, out, save) { var go = async function () { var r = await AWC.tools.responsive(pr, 360); out.innerHTML = ''; var bad = r.filter(function (x) { return x.overflow > 0; }); out.appendChild(h('ul', { class: 'issues' }, r.map(function (x) { return h('li', { class: x.overflow > 0 ? 'warn' : '' }, (x.overflow > 0 ? '⚠️ ' : '✅ ') + x.page + ': ' + (x.overflow > 0 ? L('فيض أفقي ', 'overflow ') + x.overflow + 'px ' + x.culprits.join(', ') : L('سليم عند ٣٦٠px', 'fits at 360px'))); }))); if (bad.length) out.appendChild(h('button', { class: 'btn primary', onclick: function () { AWC.tools.fixResponsive(pr); save(); U.toast(L('تم التطبيق', 'Applied')); go(); } }, '🛠 ' + L('أصلح', 'Fix'))); }; await go(); }); }],
    ['🖌️', 'AI Image Generator', 'مولّد الصور', 'صور بالذكاء الاصطناعي من مزود مجاني.', 'AI images from a free provider.', imageTool],
    ['📊', 'AI Website Analyzer', 'محلل المواقع', 'حجم الصفحات والعناصر والصور ودرجة الأداء.', 'Page weight, elements, images and a performance score.', function () { runOnProject(L('محلل المواقع', 'Website analyzer'), function (pr, out) { var a = AWC.tools.analyze(pr); out.innerHTML = ''; out.appendChild(h('div', { class: 'stats' }, [[a.score, 'درجة الأداء', 'Score'], [(a.total / 1024).toFixed(0) + 'KB', 'الحجم الكلي', 'Total size'], [a.nodes, 'عناصر', 'Elements'], [a.images, 'صور', 'Images']].map(function (x) { return h('div', { class: 'card kpi' }, h('b', {}, x[0]), h('span', { class: 'mut' }, L(x[1], x[2]))); }))); out.appendChild(h('table', { class: 'tbl' }, h('tr', {}, ['الصفحة|Page', 'KB|KB', 'عناصر|Elements', 'صور|Images', 'كلمات|Words'].map(function (x) { return h('th', {}, L(x.split('|')[0], x.split('|')[1])); })), a.pages.map(function (p) { return h('tr', {}, h('td', {}, p.title), h('td', {}, p.kb), h('td', {}, p.nodes), h('td', {}, p.images), h('td', {}, p.words)); }))); }); }],
    ['♿', 'AI Accessibility Checker', 'فاحص إمكانية الوصول', 'تباين الألوان والنصوص البديلة والعناوين والحقول.', 'Contrast, alt text, headings and form labels.', function () { runOnProject(L('فاحص إمكانية الوصول', 'Accessibility checker'), function (pr, out, save) { var go = function () { issueList(pr, AWC.tools.a11y(pr), L('أصلح ما يمكن تلقائيًا', 'Auto fix what is possible'), AWC.tools.fixA11y, save, out, go); }; go(); }); }],
    ['⚡', 'AI Performance Optimizer', 'محسّن الأداء', 'يصغّر CSS ويزيل الصور الضخمة ويعرض الوفر.', 'Minifies CSS, removes oversized images, shows savings.', function () { runOnProject(L('محسّن الأداء', 'Performance optimizer'), function (pr, out, save) { var r = AWC.tools.optimize(pr); save(); out.innerHTML = ''; out.appendChild(h('div', { class: 'okbox' }, '✅ ' + (r.log.length ? r.log.join(' · ') : L('لا يوجد ما يُحسَّن', 'Nothing to optimize')) + (r.saved ? ' · ' + L('وفر ', 'saved ') + (r.saved / 1024).toFixed(1) + ' KB' : ''))); }); }],
    ['♻️', 'AI Website Redesign', 'إعادة التصميم', 'تصميم جديد بدون حذف المحتوى (يمكنك التراجع).', 'A new look keeping all content (undoable).', function () { runOnProject(L('إعادة التصميم', 'Redesign'), function (pr, out, save) { var st = AWC.tools.redesign(pr); save(); out.innerHTML = ''; out.appendChild(h('div', { class: 'okbox' }, '✅ ' + L('تم تطبيق نمط ', 'Applied style ') + st + '. ' + L('افتح المشروع لرؤية النتيجة. النسخة السابقة محفوظة في سجل الإصدارات.', 'Open the project to see it. The previous version is in version history.'))); }); }]
  ];
  function openEditorHint() { var ps = S.projects().filter(function (p) { return !p.trashed; }); if (!ps.length) return U.toast(L('أنشئ مشروعًا أولًا', 'Create a project first'), 'err'); U.go('#/editor/' + ps[0].id); U.toast(L('استخدم المساعد في اللوحة اليمنى أو تبويب الكود', 'Use the assistant in the right panel or the Code tab')); }
  function promptTool(title, kind) {
    var ta = h('textarea', { rows: 3, placeholder: L('صف نشاطك واسمه وألوانك…', 'Describe your business, name and colors…') });
    var m = U.modal(title, h('div', {}, ta, h('div', { class: 'row end' }, h('button', { class: 'btn primary', onclick: function () { m.close(); U.createFromPrompt(ta.value, { kind: kind }); } }, '✨ ' + L('أنشئ', 'Generate')))));
  }
  function logoTool() {
    var nm = h('input', { placeholder: L('اسم العلامة', 'Brand name'), value: '' }), p = h('input', { type: 'color', value: '#6366f1' }), a = h('input', { type: 'color', value: '#06b6d4' }), grid = h('div', { class: 'logos' });
    var paint = function () { grid.innerHTML = ''; AWC.tools.logos(nm.value || 'AI', p.value, a.value).forEach(function (l) { var url = URL.createObjectURL(new Blob([l.svg], { type: 'image/svg+xml' })); grid.appendChild(h('div', { class: 'card logo-c' }, h('img', { src: url, alt: l.name }), h('div', { class: 'row center' }, h('a', { class: 'btn sm', href: url, download: (nm.value || 'logo') + '-' + l.name + '.svg' }, 'SVG'), h('button', { class: 'btn sm', onclick: async function () { var b = await AWC.tools.svgToPng(l.svg, 1024); var u = URL.createObjectURL(b); var x = h('a', { href: u, download: (nm.value || 'logo') + '-' + l.name + '.png' }); x.click(); } }, 'PNG')))); }); };
    [nm, p, a].forEach(function (e) { e.addEventListener('input', paint); }); paint();
    U.modal(L('صانع الشعارات', 'Logo creator'), h('div', {}, h('div', { class: 'row' }, nm, p, a), grid, h('p', { class: 'mut sm' }, L('الشعارات تُولَّد محليًا كملفات SVG حقيقية. في المحرر، تبويب التصميم يتيح استخدام الشعار في الهيدر.', 'Logos are generated locally as real SVG files. In the editor, the Design tab lets you use one in the header.'))), { wide: true });
  }
  function writerTool() {
    var task = h('textarea', { rows: 3, placeholder: L('مثال: اكتب وصفًا تسويقيًا لمتجر عسل طبيعي في ٦٠ كلمة', 'e.g. Write a 60 word product description for a natural honey shop') }), out = h('div', { class: 'tout' });
    var go = h('button', { class: 'btn primary', onclick: async function () { go.disabled = true; out.innerHTML = '<div class="spin"></div>'; try { var t = await AWC.ai.write(task.value, AWC.isAr(task.value) ? 'ar' : 'en'); out.innerHTML = ''; out.appendChild(h('pre', { class: 'wrapt' }, t)); out.appendChild(h('button', { class: 'btn sm', onclick: function () { navigator.clipboard.writeText(t).then(function () { U.toast(L('تم النسخ', 'Copied')); }); } }, L('نسخ', 'Copy'))); } catch (e) { out.innerHTML = ''; out.appendChild(h('div', { class: 'err' }, U.errMsg(e))); } go.disabled = false; } }, '✨ ' + L('اكتب', 'Write'));
    U.modal(L('كاتب المحتوى', 'Content writer'), h('div', {}, task, h('div', { class: 'row end' }, go), out), { wide: true });
  }
  function translateTool() {
    runOnProject(L('مترجم المواقع', 'Website translator'), async function (pr, out, save) {
      var to = pr.lang === 'ar' ? 'en' : 'ar'; var bar = h('div', { class: 'bar' }, h('i', { style: { width: '0%' } })); out.innerHTML = ''; out.appendChild(h('p', {}, L('الترجمة إلى ', 'Translating to ') + (to === 'ar' ? 'العربية' : 'English') + '…')); out.appendChild(bar);
      var res = await AWC.ai.translate(pr, to, function (f) { bar.firstChild.style.width = Math.round(f * 100) + '%'; });
      Object.keys(res).forEach(function (k) { pr[k] = res[k]; }); save(); out.innerHTML = ''; out.appendChild(h('div', { class: 'okbox' }, '✅ ' + L('تمت الترجمة. النسخة السابقة محفوظة في سجل الإصدارات.', 'Translated. The previous version is in version history.')));
    });
  }
  function imageTool() {
    var pr = h('textarea', { rows: 2, placeholder: L('صف الصورة…', 'Describe the image…') }), out = h('div', { class: 'tout' });
    var go = h('button', { class: 'btn primary', onclick: async function () { go.disabled = true; out.innerHTML = '<div class="spin"></div><p class="mut">' + L('قد يستغرق حتى دقيقة…', 'May take up to a minute…') + '</p>'; try { var d = await AWC.ai.genImage(pr.value, 1024, 768); out.innerHTML = ''; out.appendChild(h('img', { src: d, class: 'gen' })); out.appendChild(h('a', { class: 'btn sm', href: d, download: 'image.jpg' }, L('تنزيل', 'Download'))); } catch (e) { out.innerHTML = ''; out.appendChild(h('div', { class: 'err' }, L('تعذّر توليد الصورة الآن (المزود المجاني مزدحم أو محدود). حاول لاحقًا.', 'Image generation failed (the free provider is busy or limited). Try again later.') + ' ' + e.message)); } go.disabled = false; } }, '🖌 ' + L('ولّد', 'Generate'));
    U.modal(L('مولّد الصور', 'Image generator'), h('div', {}, pr, h('div', { class: 'row end' }, go), out, h('p', { class: 'mut sm' }, L('يستخدم Pollinations المجاني بلا مفتاح. الجودة والحدود تحددها الخدمة.', 'Uses the free keyless Pollinations service. Quality and limits are set by that service.'))), { wide: true });
  }
  U.routes.tools = function (root) {
    pageWrap(root, 'tools', [h('h1', {}, L('أدوات الذكاء الاصطناعي', 'AI tools')), h('p', { class: 'mut' }, L('كل أداة تعمل فعليًا على مشاريعك. الأدوات التي تحتاج ذكاءً اصطناعيًا تتوقف برسالة واضحة إذا لم يتوفر المزود.', 'Every tool really runs on your projects. Tools that need AI stop with a clear message if no provider is reachable.')),
      h('div', { class: 'grid3' }, TOOLS.map(function (t) { return h('button', { class: 'card toolc', onclick: t[5] }, h('div', { class: 'ico' }, t[0]), h('h3', {}, L(t[2], t[1])), h('p', {}, L(t[3], t[4]))); }))]);
  };
  // ---------- settings ----------
  U.routes.settings = function (root) {
    var u = S.user(), s = S.settings(), pv = s.providers;
    function field(label, el) { return h('label', { class: 'fl' }, label, el); }
    var name = h('input', { value: u.name || '' }), msg = h('div', { class: 'okmsg' });
    var acct = u.guest ? h('div', { class: 'card' }, h('h3', {}, L('حساب الضيف', 'Guest session')), h('p', { class: 'mut' }, L('مشاريع الضيف تُحفظ في هذا المتصفح. أنشئ حسابًا للاحتفاظ بها باسمك.', 'Guest projects live in this browser. Create an account to keep them under your name.')), h('a', { class: 'btn primary', href: '#/login', onclick: function () { S.logout(); } }, L('إنشاء حساب', 'Create account'))) :
      h('div', { class: 'card' }, h('h3', {}, L('الحساب', 'Account')), field(L('الاسم', 'Name'), name), field(L('البريد', 'Email'), h('input', { value: u.email, disabled: true })), h('div', { class: 'row' }, h('button', { class: 'btn primary', onclick: function () { S.updateProfile(name.value); U.toast(L('تم الحفظ', 'Saved')); } }, L('حفظ', 'Save')), h('button', { class: 'btn', onclick: function () { var o = h('input', { type: 'password', placeholder: L('الحالية', 'Current') }), n = h('input', { type: 'password', placeholder: L('الجديدة (٦+ أحرف)', 'New (6+ chars)') }), er = h('div', { class: 'err' }); var m = U.modal(L('تغيير كلمة المرور', 'Change password'), h('div', {}, o, n, er, h('div', { class: 'row end' }, h('button', { class: 'btn primary', onclick: async function () { try { await S.changePassword(o.value, n.value); m.close(); U.toast(L('تم التغيير', 'Changed')); } catch (e) { er.textContent = U.errMsg(e); } } }, L('تغيير', 'Change'))))); } }, L('تغيير كلمة المرور', 'Change password'))));
    var provs = [['groq', 'Groq', 'console.groq.com/keys', ['key', 'model']], ['gemini', 'Google Gemini', 'aistudio.google.com/apikey', ['key', 'model']], ['openrouter', 'OpenRouter', 'openrouter.ai/keys', ['key', 'model']], ['custom', L('متوافق مع OpenAI (مخصص)', 'OpenAI compatible (custom)'), '', ['url', 'key', 'model']]];
    var provBox = h('div', { class: 'card' }, h('h3', {}, L('مزودو الذكاء الاصطناعي', 'AI providers')), h('p', { class: 'mut' }, L('يعمل التطبيق افتراضيًا بمزود مجاني بلا مفتاح (Pollinations). لجودة وسرعة أعلى أضف مفتاحك المجاني. تُحفظ المفاتيح في هذا المتصفح فقط وتُرسل مباشرة للمزود، ولا تمر عبر أي خادم لنا. يُستخدم المزود ذو المفتاح أولًا، وعند فشله يُجرَّب التالي تلقائيًا.', 'By default the app uses a free keyless provider (Pollinations). For better quality and speed add your own free key. Keys stay in this browser and go straight to the provider, never through a server of ours. Keyed providers are tried first, then the next one automatically on failure.')));
    provs.forEach(function (p) {
      var inputs = {}, row = h('div', { class: 'prov' }, h('b', {}, p[1]), p[2] ? h('a', { class: 'sm', href: 'https://' + p[2], target: '_blank', rel: 'noopener' }, p[2]) : null);
      p[3].forEach(function (f) { inputs[f] = h('input', { type: f === 'key' ? 'password' : 'text', placeholder: f === 'key' ? 'API key' : f === 'url' ? 'https://…/v1' : 'model', value: (pv[p[0]] && pv[p[0]][f]) || '', oninput: function () { pv[p[0]][f] = inputs[f].value.trim(); S.saveSettings(s); } }); row.appendChild(inputs[f]); });
      row.appendChild(h('button', { class: 'btn sm', onclick: async function (ev) { var b = ev.target; b.disabled = true; try { var r = await AWC.ai.test(p[0]); U.toast(p[1] + ': OK (' + r.ms + 'ms)'); } catch (e) { U.toast(p[1] + ': ' + e.message, 'err'); } b.disabled = false; } }, L('اختبار', 'Test'))); provBox.appendChild(row);
    });
    var polRow = h('div', { class: 'prov' }, h('b', {}, 'Pollinations'), h('span', { class: 'mut sm' }, L('مجاني بلا مفتاح (الافتراضي)', 'Free, no key (default)')), h('button', { class: 'btn sm', onclick: async function (ev) { var b = ev.target; b.disabled = true; try { var r = await AWC.ai.test('pollinations'); U.toast('Pollinations: OK (' + r.ms + 'ms)'); } catch (e) { U.toast('Pollinations: ' + e.message, 'err'); } b.disabled = false; } }, L('اختبار', 'Test'))); provBox.appendChild(polRow);
    var data = h('div', { class: 'card' }, h('h3', {}, L('البيانات', 'Data')), h('div', { class: 'row wrapr' }, h('button', { class: 'btn', onclick: function () { var b = new Blob([JSON.stringify(S.projects(), null, 1)], { type: 'application/json' }); var a = h('a', { href: URL.createObjectURL(b), download: 'ai-web-creator-projects.json' }); a.click(); } }, L('تصدير كل المشاريع', 'Export all projects')), h('button', { class: 'btn danger', onclick: function () { U.confirm(L('حذف الحساب وكل مشاريعه من هذا المتصفح؟', 'Delete the account and all its projects from this browser?'), function () { S.deleteAccount(); U.go('#/'); }, true); } }, L('حذف الحساب والبيانات', 'Delete account and data'))), h('p', { class: 'mut sm' }, L('التخزين المستخدم: ', 'Storage used: ') + (S.usage() / 1048576).toFixed(2) + ' MB'));
    pageWrap(root, 'settings', [h('h1', {}, L('الإعدادات', 'Settings')), h('div', { class: 'cols2' }, h('div', {}, acct, data), provBox)]);
  };
})();
/* The editor: live preview, section/page/design/assets panels, property editor, AI assistant, code, publish */
(function () {
  var U = AWC.ui, h = U.h, S = AWC.store;
  U.routes.editor = function (root, parts) {
    var pr = S.project(parts[0]);
    if (!pr) { root.appendChild(h('div', { class: 'wrap pad center' }, h('h2', {}, L('المشروع غير موجود', 'Project not found')), h('a', { class: 'btn primary', href: '#/dashboard' }, L('مشاريعي', 'My projects')))); return; }
    var E = { pr: pr, pageId: pr.pages[0].id, sel: null, selKey: null, undo: [], redo: [], device: 'desktop', leftTab: 'sections', rightTab: 'props', code: false, codeTab: 'html', busy: false, chat: [], scrollY: 0, saveT: null, prevT: null, lastCo: '', lastCoAt: 0, mobile: 'preview', imgTarget: null };
    pr.assets = pr.assets || [];
    var page = function () { return AWC.pageById(E.pr, E.pageId); };
    var secById = function (id) { var p = page(); return p.sections.filter(function (s) { return s.id === id; })[0]; };
    // ---------- state ----------
    var stat = h('span', { class: 'sv mut sm' }, '');
    function save(now) {
      clearTimeout(E.saveT); stat.textContent = L('جارٍ الحفظ…', 'Saving…');
      var go = function () { try { S.saveProject(E.pr); stat.textContent = '✓ ' + L('تم الحفظ تلقائيًا', 'Autosaved') + ' ' + new Date().toLocaleTimeString(U.lang() === 'ar' ? 'ar-EG' : 'en-US', { hour: '2-digit', minute: '2-digit' }); } catch (e) { stat.textContent = '⚠ ' + U.errMsg(e); U.toast(U.errMsg(e), 'err'); } };
      if (now) go(); else E.saveT = setTimeout(go, 500);
    }
    function mutate(fn, o) {
      if (E.busy) return; o = o || {};
      var now = Date.now(), co = o.co && o.co === E.lastCo && now - E.lastCoAt < 1500; E.lastCoAt = now; E.lastCo = o.co || '';
      if (!co) { E.undo.push(JSON.stringify(E.pr)); if (E.undo.length > 60) E.undo.shift(); }
      E.redo = []; fn(E.pr); save(); refreshAll(o);
    }
    function restore(str) { var keep = E.pr.versions; E.pr = JSON.parse(str); E.pr.versions = keep; if (!AWC.pageById(E.pr, E.pageId) || AWC.pageById(E.pr, E.pageId).id !== E.pageId) E.pageId = E.pr.pages[0].id; save(); refreshAll({}); }
    function undo() { if (!E.undo.length) return; E.redo.push(JSON.stringify(E.pr)); restore(E.undo.pop()); }
    function redo() { if (!E.redo.length) return; E.undo.push(JSON.stringify(E.pr)); restore(E.redo.pop()); }
    function refreshAll(o) {
      o = o || {};
      if (!o.keepLeft) paintLeft(); if (!o.keepRight) paintRight(); paintTop();
      if (!o.noPreview) schedulePreview(); if (E.code) paintCode();
    }
    // ---------- preview ----------
    var frame = h('iframe', { class: 'pv', sandbox: 'allow-scripts allow-forms allow-popups', title: 'preview' });
    function schedulePreview() { clearTimeout(E.prevT); E.prevT = setTimeout(renderPreview, 120); }
    function renderPreview() { frame.srcdoc = AWC.renderPage(E.pr, page(), { edit: true }); }
    function post(m) { try { frame.contentWindow.postMessage(m, '*'); } catch (e) {} }
    function onMsg(e) {
      if (e.source !== frame.contentWindow) return; var d = e.data || {};
      if (d.awc === 'ready') { post({ awc: 'scrollto', y: E.scrollY }); if (E.sel) post({ awc: 'mark', sid: E.sel }); }
      else if (d.awc === 'scroll') E.scrollY = d.y;
      else if (d.awc === 'select') { E.sel = d.sid; E.selKey = d.key; if (E.mobile === 'preview' && window.innerWidth < 900) setM('props'); E.rightTab = 'props'; paintLeft(); paintRight(d.key); }
      else if (d.awc === 'edit') { applyEdit(d.sid, d.key, d.value); }
      else if (d.awc === 'img') { E.imgTarget = { sid: d.sid, key: d.key }; openImagePicker(); }
      else if (d.awc === 'nav') { var p = AWC.findPageByHref(E.pr, d.href); if (p) { E.pageId = p.id; E.sel = null; E.scrollY = 0; refreshAll({}); } else U.toast(L('الصفحة غير موجودة: ', 'Page not found: ') + d.href, 'err'); }
    }
    window.addEventListener('message', onMsg);
    function applyEdit(sid, key, value) {
      mutate(function (pr) {
        if (sid === '__header') { AWC.set(pr, key, value); if (key === 'header.brand') pr.name = value; }
        else if (sid === '__footer') AWC.set(pr, key, value);
        else { var s = page().sections.filter(function (x) { return x.id === sid; })[0]; if (s) { var cur = AWC.get(s.props, key); AWC.set(s.props, key, value); } }
      }, { noPreview: true });
    }
    // ---------- top bar ----------
    var top = h('div', { class: 'ed-top' });
    function paintTop() {
      top.innerHTML = '';
      var pg = h('select', { class: 'pgsel', onchange: function () { E.pageId = this.value; E.sel = null; E.scrollY = 0; refreshAll({}); } }, E.pr.pages.map(function (p) { return h('option', { value: p.id, selected: p.id === E.pageId }, p.title + ' (' + AWC.pageHref(E.pr, p) + ')'); }));
      var dev = h('div', { class: 'seg' }, [['desktop', '🖥'], ['tablet', '📟'], ['mobile', '📱']].map(function (d) { return h('button', { class: E.device === d[0] ? 'on' : '', title: d[0], onclick: function () { E.device = d[0]; applyDevice(); paintTop(); } }, d[1]); }));
      top.appendChild(h('a', { class: 'ib', href: '#/dashboard', title: L('مشاريعي', 'My projects') }, '←'));
      top.appendChild(h('input', { class: 'pname', value: E.pr.name, onchange: function () { var v = this.value.trim() || E.pr.name; mutate(function (p) { p.name = v; p.header.brand = v; }); } }));
      top.appendChild(pg); top.appendChild(dev);
      top.appendChild(h('div', { class: 'row tools' }, h('button', { class: 'ib', title: L('تراجع', 'Undo') + ' (Ctrl+Z)', disabled: !E.undo.length, onclick: undo }, '↶'), h('button', { class: 'ib', title: L('إعادة', 'Redo') + ' (Ctrl+Y)', disabled: !E.redo.length, onclick: redo }, '↷'),
        h('button', { class: 'btn sm' + (E.code ? ' on' : ''), onclick: function () { E.code = !E.code; applyCode(); paintTop(); } }, '</> ' + L('الكود', 'Code')),
        h('button', { class: 'btn sm', onclick: versionsModal }, '🕘'), stat,
        h('button', { class: 'btn sm', onclick: downloadZip }, '⬇ ZIP'), h('button', { class: 'btn sm primary', onclick: publishModal }, '🚀 ' + L('نشر', 'Publish'))));
    }
    // ---------- left panel ----------
    var left = h('aside', { class: 'ed-left' });
    function tabsBar(cur, items, on) { return h('div', { class: 'ptabs' }, items.map(function (t) { return h('button', { class: cur === t[0] ? 'on' : '', onclick: function () { on(t[0]); } }, L(t[1], t[2])); })); }
    function paintLeft() {
      left.innerHTML = ''; left.appendChild(tabsBar(E.leftTab, [['sections', 'الأقسام', 'Sections'], ['pages', 'الصفحات', 'Pages'], ['design', 'التصميم', 'Design'], ['assets', 'الصور', 'Files']], function (t) { E.leftTab = t; paintLeft(); }));
      var box = h('div', { class: 'pbody' }); left.appendChild(box);
      ({ sections: leftSections, pages: leftPages, design: leftDesign, assets: leftAssets })[E.leftTab](box);
    }
    function secLabel(s) { var b = AWC.blocks[s.type]; var t = s.props.title || s.props.name || (s.props.html ? '<html>' : ''); return { ic: b.icon, name: L(b.label.ar, b.label.en), sub: String(t).slice(0, 34) }; }
    function leftSections(box) {
      var p = page(), list = h('div', { class: 'slist' });
      p.sections.forEach(function (s, i) {
        var l = secLabel(s), row = h('div', { class: 'srow' + (E.sel === s.id ? ' on' : ''), draggable: 'true', 'data-id': s.id, onclick: function () { E.sel = s.id; E.selKey = null; post({ awc: 'mark', sid: s.id, scroll: true }); E.rightTab = 'props'; paintLeft(); paintRight(); if (window.innerWidth < 900) setM('props'); } },
          h('span', { class: 'gr' }, '⋮⋮'), h('span', { class: 'si' }, l.ic), h('span', { class: 'st' }, h('b', {}, l.name), h('small', {}, l.sub)),
          h('span', { class: 'sa' }, h('button', { title: L('أعلى', 'Up'), disabled: i === 0, onclick: function (e) { e.stopPropagation(); move(s.id, i - 1); } }, '▲'), h('button', { title: L('أسفل', 'Down'), disabled: i === p.sections.length - 1, onclick: function (e) { e.stopPropagation(); move(s.id, i + 1); } }, '▼'), h('button', { title: L('نسخ', 'Duplicate'), onclick: function (e) { e.stopPropagation(); mutate(function (pr) { var pg = AWC.pageById(pr, E.pageId), c = AWC.clone(s); c.id = AWC.uid('s_'); pg.sections.splice(i + 1, 0, c); E.sel = c.id; }); } }, '⧉'), h('button', { title: L('إعادة تصميم بالذكاء الاصطناعي', 'Redesign with AI'), onclick: function (e) { e.stopPropagation(); redesignSection(s); } }, '✨'), h('button', { title: L('حذف', 'Delete'), onclick: function (e) { e.stopPropagation(); mutate(function (pr) { var pg = AWC.pageById(pr, E.pageId); pg.sections = pg.sections.filter(function (x) { return x.id !== s.id; }); if (E.sel === s.id) E.sel = null; }); } }, '🗑')));
        row.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/plain', s.id); row.classList.add('drag'); }); row.addEventListener('dragend', function () { row.classList.remove('drag'); });
        row.addEventListener('dragover', function (e) { e.preventDefault(); row.classList.add('over'); }); row.addEventListener('dragleave', function () { row.classList.remove('over'); });
        row.addEventListener('drop', function (e) { e.preventDefault(); var id = e.dataTransfer.getData('text/plain'); if (id && id !== s.id) move(id, i); });
        list.appendChild(row);
      });
      box.appendChild(h('button', { class: 'btn primary block', onclick: addSectionModal }, '＋ ' + L('إضافة قسم', 'Add section')));
      box.appendChild(h('div', { class: 'hint sm mut' }, L('اضغط على أي عنصر في المعاينة لتحديده، واضغط مرتين على النص لتعديله مباشرة. اسحب الأقسام لإعادة الترتيب.', 'Click any element in the preview to select it, double click text to edit it in place. Drag sections to reorder.')));
      box.appendChild(list);
      var hf = h('div', { class: 'srow' + (E.sel === '__header' ? ' on' : ''), onclick: function () { E.sel = '__header'; E.leftTab = 'design'; paintLeft(); } }, h('span', { class: 'si' }, '🔝'), h('span', { class: 'st' }, h('b', {}, L('الهيدر والفوتر', 'Header and footer')), h('small', {}, L('يُعدَّلان من تبويب التصميم', 'Edit in the Design tab'))));
      box.appendChild(hf);
    }
    function move(id, idx) { mutate(function (pr) { var pg = AWC.pageById(pr, E.pageId), i = pg.sections.map(function (s) { return s.id; }).indexOf(id); if (i < 0) return; var s = pg.sections.splice(i, 1)[0]; pg.sections.splice(Math.max(0, Math.min(pg.sections.length, idx)), 0, s); }); }
    function addSectionModal() {
      var grid = h('div', { class: 'addgrid' }); var m;
      Object.keys(AWC.blocks).forEach(function (t) { var b = AWC.blocks[t]; grid.appendChild(h('button', { class: 'addc', onclick: function () { m.close(); mutate(function (pr) { var pg = AWC.pageById(pr, E.pageId), s = AWC.newSection(t, pr.lang), at = E.sel ? pg.sections.map(function (x) { return x.id; }).indexOf(E.sel) + 1 : pg.sections.length; if (at <= 0) at = pg.sections.length; if (t === 'products') s.props.items.forEach(function () {}); pg.sections.splice(at, 0, s); E.sel = s.id; }); post({ awc: 'mark', sid: E.sel, scroll: true }); } }, h('span', { class: 'big' }, b.icon), h('b', {}, L(b.label.ar, b.label.en)))); });
      m = U.modal(L('إضافة قسم', 'Add a section'), grid, { wide: true });
    }
    async function redesignSection(s) {
      var ins = h('input', { placeholder: L('اختياري: كيف تريد تغييره؟ (مثال: أكثر فخامة)', 'Optional: how should it change? (e.g. more premium)') });
      var m = U.modal(L('إعادة تصميم القسم بالذكاء الاصطناعي', 'Redesign section with AI'), h('div', {}, ins, h('div', { class: 'row end' }, h('button', { class: 'btn primary', onclick: async function () { var b = this; b.disabled = true; b.textContent = '…'; try { var props = await AWC.ai.rewriteSection(E.pr, s, ins.value); m.close(); mutate(function (pr) { var tg = AWC.pageById(pr, E.pageId).sections.filter(function (x) { return x.id === s.id; })[0]; if (tg) Object.keys(props).forEach(function (k) { tg.props[k] = props[k]; }); }); U.toast(L('تمت إعادة التصميم. يمكنك التراجع.', 'Redesigned. You can undo.')); } catch (e) { b.disabled = false; b.textContent = L('إعادة تصميم', 'Redesign'); U.toast(U.errMsg(e), 'err'); } } }, L('إعادة تصميم', 'Redesign')))));
    }
    var PRESET_PAGES = [['about', 'من نحن', 'About', ['about', 'stats', 'team']], ['contact', 'تواصل معنا', 'Contact', ['contact', 'faq']], ['pricing', 'الأسعار', 'Pricing', ['pricing', 'faq']], ['services', 'خدماتنا', 'Services', ['features', 'cta']], ['blog', 'المدونة', 'Blog', ['blog']], ['faq', 'أسئلة شائعة', 'FAQ', ['faq']], ['gallery', 'المعرض', 'Gallery', ['gallery']], ['shop', 'المتجر', 'Shop', [{ type: 'products', props: { cart: true } }]], ['login', 'تسجيل الدخول', 'Log in', ['login']], ['dashboard', 'لوحة التحكم', 'Dashboard', ['dashboard']], ['blank', 'صفحة فارغة', 'Blank page', []]];
    function addPageOp(slug, title, secs, nav) { mutate(function (pr) { AWC.ai.applyOps(pr, [{ op: 'addPage', title: title, slug: slug, sections: secs, nav: nav }]); var np = pr.pages[pr.pages.length - 1]; E.pageId = np.id; E.sel = null; E.scrollY = 0; }); }
    function leftPages(box) {
      E.pr.pages.forEach(function (p, i) {
        box.appendChild(h('div', { class: 'pgrow' + (p.id === E.pageId ? ' on' : '') }, h('div', { class: 'row' }, h('button', { class: 'lnk', onclick: function () { E.pageId = p.id; E.sel = null; refreshAll({}); } }, (i === 0 ? '🏠 ' : '📄 ') + p.title), h('code', { class: 'mut sm' }, AWC.pageHref(E.pr, p))),
          h('div', { class: 'row wrapr' }, h('input', { class: 'sm', value: p.title, onchange: function () { var v = this.value.trim(); if (v) mutate(function (pr) { AWC.pageById(pr, p.id).title = v; }); } }),
            h('label', { class: 'cb sm' }, h('input', { type: 'checkbox', checked: p.nav !== false, onchange: function () { var c = this.checked; mutate(function (pr) { AWC.pageById(pr, p.id).nav = c; }); } }), L('في القائمة', 'In menu')),
            i > 0 ? h('button', { class: 'btn sm', title: L('اجعلها الرئيسية', 'Make home'), onclick: function () { mutate(function (pr) { var idx = pr.pages.map(function (x) { return x.id; }).indexOf(p.id), pg = pr.pages.splice(idx, 1)[0]; pr.pages.forEach(function (x) { x.home = false; }); pg.home = true; pr.pages.unshift(pg); }); } }, L('رئيسية', 'Home')) : null,
            i > 0 ? h('button', { class: 'btn sm', onclick: function () { mutate(function (pr) { var x = pr.pages.splice(i, 1)[0]; pr.pages.splice(i - 1, 0, x); if (i - 1 === 0) { pr.pages.forEach(function (q) { q.home = false; }); x.home = true; } }); } }, '▲') : null,
            E.pr.pages.length > 1 ? h('button', { class: 'btn sm danger', onclick: function () { U.confirm(L('حذف الصفحة "' + p.title + '"؟', 'Delete page "' + p.title + '"?'), function () { mutate(function (pr) { pr.pages = pr.pages.filter(function (x) { return x.id !== p.id; }); pr.pages[0].home = true; E.pageId = pr.pages[0].id; E.sel = null; }); }, true); } }, '🗑') : null),
          h('input', { class: 'sm', placeholder: L('عنوان SEO (اختياري)', 'SEO title (optional)'), value: (p.seo && p.seo.title) || '', onchange: function () { var v = this.value; mutate(function (pr) { var q = AWC.pageById(pr, p.id); q.seo = q.seo || {}; q.seo.title = v; }, { noPreview: true }); } }),
          h('textarea', { class: 'sm', rows: 2, placeholder: L('وصف SEO للصفحة', 'SEO description'), onchange: function () { var v = this.value; mutate(function (pr) { var q = AWC.pageById(pr, p.id); q.seo = q.seo || {}; q.seo.desc = v; }, { noPreview: true }); } }, (p.seo && p.seo.desc) || '')));
      });
      box.appendChild(h('h4', {}, L('إضافة صفحة', 'Add a page')));
      box.appendChild(h('div', { class: 'chips' }, PRESET_PAGES.map(function (x) { return h('button', { class: 'chip', onclick: function () { if (x[0] === 'dashboard' || x[0] === 'login') { var hasL = E.pr.pages.some(function (p) { return p.slug === 'login'; }), hasD = E.pr.pages.some(function (p) { return p.slug === 'dashboard'; }); if (x[0] === 'login' && !hasD) { addPageOp('login', L('تسجيل الدخول', 'Log in'), ['login'], true); mutate(function (pr) { AWC.ai.applyOps(pr, [{ op: 'addPage', title: L('لوحة التحكم', 'Dashboard'), slug: 'dashboard', sections: ['dashboard'], nav: false }]); E.pageId = pr.pages[pr.pages.length - 2].id; }); return; } } var base = x[0] === 'blank' ? 'page' : x[0]; var slug = base, n = 1; while (E.pr.pages.some(function (p) { return p.slug === slug; })) slug = base + '-' + (++n); addPageOp(slug, L(x[1], x[2]), x[3], true); } }, L(x[1], x[2])); })));
      var ta = h('textarea', { rows: 2, placeholder: L('أو صف الصفحة: "صفحة فريق العمل بأربعة أعضاء وأسفلها دعوة للتواصل"', 'Or describe a page: "Team page with four members and a contact call to action"') });
      box.appendChild(ta); box.appendChild(h('button', { class: 'btn primary block', onclick: function () { if (ta.value.trim()) { E.rightTab = 'ai'; paintRight(); sendChat(L('أضف صفحة جديدة: ', 'Add a new page: ') + ta.value.trim()); ta.value = ''; } } }, '✨ ' + L('أنشئ الصفحة بالذكاء الاصطناعي', 'Create page with AI')));
    }
    function colorRow(label, val, on) { var t = h('input', { type: 'color', value: val, oninput: function () { on(this.value); } }), x = h('input', { class: 'hex', value: val, onchange: function () { if (/^#[0-9a-f]{6}$/i.test(this.value)) on(this.value); } }); return h('label', { class: 'fl row' }, h('span', { class: 'grow' }, label), t, x); }
    function leftDesign(box) {
      var th = E.pr.theme, set = function (k, v, co) { mutate(function (pr) { pr.theme[k] = v; }, { co: 'th' + k, keepLeft: true }); };
      box.appendChild(h('h4', {}, L('الألوان', 'Colors')));
      box.appendChild(h('div', { class: 'pals' }, AWC.tools.palettes.map(function (p) { return h('button', { class: 'pal', title: p.join(' / '), style: { background: 'linear-gradient(135deg,' + p[0] + ',' + p[1] + ')' }, onclick: function () { mutate(function (pr) { pr.theme.primary = p[0]; pr.theme.accent = p[1]; }); } }); })));
      box.appendChild(colorRow(L('اللون الأساسي', 'Primary'), th.primary, function (v) { set('primary', v); })); box.appendChild(colorRow(L('لون التمييز', 'Accent'), th.accent, function (v) { set('accent', v); }));
      box.appendChild(h('label', { class: 'fl' }, L('الوضع', 'Mode'), h('select', { onchange: function () { set('mode', this.value); } }, [['light', 'فاتح', 'Light'], ['dark', 'داكن', 'Dark'], ['auto', 'تلقائي', 'Auto']].map(function (o) { return h('option', { value: o[0], selected: th.mode === o[0] }, L(o[1], o[2])); }))));
      box.appendChild(h('label', { class: 'fl' }, L('النمط', 'Style'), h('select', { onchange: function () { set('style', this.value); } }, AWC.STYLES.map(function (s) { return h('option', { value: s, selected: th.style === s }, s); }))));
      box.appendChild(h('label', { class: 'fl' }, L('الخط', 'Font'), h('select', { onchange: function () { set('font', this.value); } }, Object.keys(AWC.FONTS).map(function (f) { return h('option', { value: f, selected: th.font === f }, AWC.FONTS[f].n); }))));
      box.appendChild(h('label', { class: 'fl' }, L('استدارة الزوايا: ', 'Corner radius: ') + th.radius, h('input', { type: 'range', min: 0, max: 36, value: th.radius, oninput: function () { set('radius', +this.value); this.parentNode.firstChild.textContent = L('استدارة الزوايا: ', 'Corner radius: ') + this.value; } })));
      box.appendChild(h('label', { class: 'fl' }, L('المسافات بين الأقسام', 'Section spacing'), h('input', { type: 'range', min: 0.6, max: 1.5, step: 0.05, value: th.space || 1, oninput: function () { set('space', +this.value); } })));
      box.appendChild(h('label', { class: 'fl' }, L('أقصى عرض للمحتوى (px)', 'Max content width (px)'), h('input', { type: 'range', min: 900, max: 1400, step: 20, value: th.maxw || 1160, oninput: function () { set('maxw', +this.value); } })));
      var hd = E.pr.header, ft = E.pr.footer, hs = function (fn) { return function () { var v = this.value; mutate(function (pr) { fn(pr, v); }, { co: 'hf', keepLeft: true }); }; };
      box.appendChild(h('h4', {}, L('الهيدر', 'Header')));
      box.appendChild(h('label', { class: 'fl' }, L('اسم الموقع', 'Brand'), h('input', { value: hd.brand, oninput: hs(function (pr, v) { pr.header.brand = v; }) })));
      box.appendChild(h('label', { class: 'fl' }, L('الشعار (إيموجي)', 'Logo (emoji)'), h('input', { value: hd.logo, maxlength: 4, oninput: hs(function (pr, v) { pr.header.logo = v; pr.header.logoImg = ''; }) })));
      box.appendChild(h('button', { class: 'btn sm block', onclick: logoPicker }, '🖼 ' + L('اختر شعارًا مولَّدًا (SVG)', 'Pick a generated logo (SVG)')));
      box.appendChild(h('label', { class: 'fl' }, L('نص زر الهيدر', 'Header button text'), h('input', { value: hd.cta.label, oninput: hs(function (pr, v) { pr.header.cta.label = v; }) })));
      box.appendChild(h('label', { class: 'fl' }, L('رابط الزر', 'Button link'), h('input', { value: hd.cta.href, list: 'pagelinks', oninput: hs(function (pr, v) { pr.header.cta.href = v; }) })));
      box.appendChild(h('h4', {}, L('الفوتر', 'Footer')));
      [['about', 'نبذة', 'About text'], ['email', 'البريد', 'Email'], ['phone', 'الهاتف', 'Phone'], ['copy', 'حقوق النشر', 'Copyright line']].forEach(function (f) { box.appendChild(h('label', { class: 'fl' }, L(f[1], f[2]), h('input', { value: ft[f[0]] || '', oninput: hs(function (pr, v) { pr.footer[f[0]] = v; }) }))); });
      box.appendChild(h('label', { class: 'fl' }, L('رمز العملة', 'Currency symbol'), h('input', { value: E.pr.currency || '', oninput: hs(function (pr, v) { pr.currency = v; }) })));
      box.appendChild(h('label', { class: 'fl' }, L('وصف الموقع (SEO)', 'Site description (SEO)'), h('textarea', { rows: 2, oninput: hs(function (pr, v) { pr.seo.desc = v; }) }, E.pr.seo.desc || '')));
      box.appendChild(h('h4', {}, L('أدوات سريعة', 'Quick tools')));
      var q = function (ar, en, fn) { return h('button', { class: 'btn sm block', onclick: fn }, L(ar, en)); };
      box.appendChild(q('♻️ إعادة تصميم (يحفظ المحتوى)', '♻️ Redesign (keeps content)', function () { mutate(function (pr) { AWC.tools.redesign(pr); }); }));
      box.appendChild(q('🌐 ترجمة الموقع للغة الأخرى', '🌐 Translate site to the other language', translateNow));
      box.appendChild(q('🔎 تحسين SEO تلقائيًا', '🔎 Auto SEO', function () { var n = 0; mutate(function (pr) { n = AWC.tools.fixSeo(pr); }); U.toast(L('تم تحديث ', 'Updated ') + n); }));
      box.appendChild(q('🐞 إصلاح الأخطاء (الروابط والصفحات)', '🐞 Fix bugs (links, pages)', function () { var n = 0; mutate(function (pr) { n = AWC.tools.fixBugs(pr); }); U.toast(L('تم إصلاح ', 'Fixed ') + n); }));
      box.appendChild(q('♿ فحص إمكانية الوصول', '♿ Accessibility check', function () { var is = AWC.tools.a11y(E.pr); var m = U.modal(L('إمكانية الوصول', 'Accessibility'), h('div', {}, is.length ? h('ul', { class: 'issues' }, is.map(function (i) { return h('li', { class: i.sev }, i.msg); })) : h('div', { class: 'okbox' }, '✅ ' + L('لا مشاكل', 'No issues')), is.length ? h('button', { class: 'btn primary', onclick: function () { var n = 0; mutate(function (pr) { n = AWC.tools.fixA11y(pr); }); m.close(); U.toast(L('تم إصلاح ', 'Fixed ') + n); } }, L('أصلح ما يمكن', 'Fix what I can')) : null), { wide: true }); }));
      box.appendChild(q('📱 اختبار عرض الهاتف', '📱 Phone width test', async function () { var r = await AWC.tools.responsive(E.pr, 360); var bad = r.filter(function (x) { return x.overflow > 0; }); U.toast(bad.length ? L('فيض أفقي في: ', 'Overflow on: ') + bad.map(function (x) { return x.page; }).join(', ') : '✅ ' + L('كل الصفحات تناسب الهاتف', 'All pages fit a phone'), bad.length ? 'err' : ''); if (bad.length) mutate(function (pr) { AWC.tools.fixResponsive(pr); }); }));
      box.appendChild(h('datalist', { id: 'pagelinks' }, E.pr.pages.map(function (p) { return h('option', { value: AWC.pageHref(E.pr, p) }); })));
    }
    async function translateNow() {
      var to = E.pr.lang === 'ar' ? 'en' : 'ar'; var m = U.modal(L('ترجمة الموقع', 'Translate site'), h('div', {}, h('p', {}, L('ستُترجم كل النصوص إلى ', 'All texts will be translated to ') + (to === 'ar' ? 'العربية' : 'English') + L('، وتُقلب الاتجاهات. يمكنك التراجع.', ' and the direction flips. You can undo.')), h('div', { class: 'bar' }, h('i', { id: 'trbar', style: { width: '2%' } })), h('div', { class: 'row end' }, h('button', { class: 'btn primary', onclick: async function () { this.disabled = true; try { E.busy = false; var res = await AWC.ai.translate(E.pr, to, function (f) { var b = U.$('#trbar'); if (b) b.style.width = Math.round(f * 100) + '%'; }); m.close(); mutate(function (pr) { Object.keys(res).forEach(function (k) { pr[k] = res[k]; }); }); U.toast(L('تمت الترجمة', 'Translated')); } catch (e) { this.disabled = false; U.toast(U.errMsg(e), 'err'); } } }, L('ترجم', 'Translate')))));
    }
    function logoPicker() {
      var th = E.pr.theme, grid = h('div', { class: 'logos' }), m;
      AWC.tools.logos(E.pr.header.brand || E.pr.name, th.primary, th.accent).forEach(function (l) { grid.appendChild(h('button', { class: 'card logo-c', onclick: function () { var uri = 'data:image/svg+xml;utf8,' + encodeURIComponent(l.svg); m.close(); mutate(function (pr) { pr.header.logoImg = uri; }); } }, h('img', { src: 'data:image/svg+xml;utf8,' + encodeURIComponent(l.svg), alt: l.name }), h('small', {}, l.name))); });
      m = U.modal(L('اختر شعارًا', 'Pick a logo'), grid, { wide: true });
    }
    // ---------- assets ----------
    function leftAssets(box) {
      var inp = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: async function () { var fs = Array.prototype.slice.call(inp.files); for (var i = 0; i < fs.length; i++) { try { var d = await S.fileToImage(fs[i], 1000); mutate(function (pr) { pr.assets.push({ id: AWC.uid('a_'), name: fs[i].name, data: d }); }, { keepRight: true }); } catch (e) { U.toast(L('تعذّر قراءة الصورة', 'Could not read image'), 'err'); } } } });
      box.appendChild(inp); box.appendChild(h('button', { class: 'btn primary block', onclick: function () { inp.click(); } }, '⬆ ' + L('رفع صور', 'Upload images')));
      var pr = h('input', { placeholder: L('صف صورة لتوليدها…', 'Describe an image to generate…') });
      box.appendChild(pr); box.appendChild(h('button', { class: 'btn block', onclick: async function (ev) { if (!pr.value.trim()) return; var b = ev.target; b.disabled = true; b.textContent = L('جارٍ التوليد (قد يستغرق دقيقة)…', 'Generating (up to a minute)…'); try { var d = await AWC.ai.genImage(pr.value, 1024, 768); mutate(function (p) { p.assets.push({ id: AWC.uid('a_'), name: pr.value.slice(0, 30), data: d }); }, { keepRight: true }); } catch (e) { U.toast(L('تعذّر توليد الصورة الآن. المزود المجاني مزدحم أو محدود.', 'Image generation failed. The free provider is busy or limited.'), 'err'); } b.disabled = false; b.textContent = '🖌 ' + L('ولّد صورة', 'Generate image'); } }, '🖌 ' + L('ولّد صورة', 'Generate image')));
      var g = h('div', { class: 'agrid' }); E.pr.assets.forEach(function (a) { g.appendChild(h('div', { class: 'asset' }, h('img', { src: a.data, alt: a.name, onclick: function () { useAsset(a); } }), h('button', { class: 'x', onclick: function () { mutate(function (p) { p.assets = p.assets.filter(function (x) { return x.id !== a.id; }); }, { keepRight: true }); } }, '✕'))); });
      box.appendChild(g); box.appendChild(h('p', { class: 'mut sm' }, L('اضغط على صورة لاستخدامها في الحقل المحدد. الصور تُصغَّر تلقائيًا لتوفير المساحة.', 'Click an image to use it in the selected image field. Images are downscaled to save space.')));
    }
    function useAsset(a) {
      if (!E.imgTarget) { U.toast(L('اضغط على صورة في المعاينة أو في حقل صورة أولًا', 'Click an image in the preview or an image field first'), 'err'); return; }
      var t = E.imgTarget; mutate(function (pr) { var s = AWC.pageById(pr, E.pageId).sections.filter(function (x) { return x.id === t.sid; })[0]; if (s) AWC.set(s.props, t.key, a.data); });
      U.toast(L('تم تعيين الصورة', 'Image set')); E.imgTarget = null;
    }
    function openImagePicker() {
      var grid = h('div', { class: 'agrid' }), m, url = h('input', { placeholder: L('أو الصق رابط صورة https://…', 'Or paste an image URL https://…') });
      var up = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async function () { if (!up.files[0]) return; try { var d = await S.fileToImage(up.files[0], 1000); m.close(); setImg(d, true); } catch (e) { U.toast(L('تعذّر قراءة الصورة', 'Could not read image'), 'err'); } } });
      function setImg(v, store) { var t = E.imgTarget; mutate(function (pr) { var s = AWC.pageById(pr, E.pageId).sections.filter(function (x) { return x.id === t.sid; })[0]; if (s) AWC.set(s.props, t.key, v); if (store) pr.assets.push({ id: AWC.uid('a_'), name: 'upload', data: v }); }); }
      E.pr.assets.forEach(function (a) { grid.appendChild(h('img', { class: 'pick', src: a.data, onclick: function () { m.close(); setImg(a.data); } })); });
      var art = h('input', { placeholder: L('أو اكتب كلمة لفن تلقائي (مثال: ocean)', 'Or a keyword for generated artwork (e.g. ocean)') });
      var gen = h('input', { placeholder: L('أو صف صورة ليولّدها الذكاء الاصطناعي', 'Or describe an image for AI to generate') });
      m = U.modal(L('اختيار صورة', 'Choose image'), h('div', {}, up, h('button', { class: 'btn primary block', onclick: function () { up.click(); } }, '⬆ ' + L('رفع من جهازك', 'Upload from device')), url, h('button', { class: 'btn block', onclick: function () { if (url.value.trim()) { m.close(); setImg(url.value.trim()); } } }, L('استخدم الرابط', 'Use URL')), art, h('button', { class: 'btn block', onclick: function () { m.close(); setImg('art:' + (art.value.trim() || 'x')); } }, L('فن تلقائي', 'Generated artwork')), gen, h('button', { class: 'btn block', onclick: async function () { var b = this; b.disabled = true; b.textContent = '…'; try { var d = await AWC.ai.genImage(gen.value, 1024, 768); m.close(); setImg(d, true); } catch (e) { b.disabled = false; b.textContent = L('ولّد', 'Generate'); U.toast(L('تعذّر توليد الصورة الآن.', 'Image generation failed.'), 'err'); } } }, '🖌 ' + L('ولّد بالذكاء الاصطناعي', 'Generate with AI')), grid.children.length ? h('div', {}, h('h4', {}, L('صوري', 'My images')), grid) : null), { wide: true });
    }
    // ---------- right panel: properties ----------
    var right = h('aside', { class: 'ed-right' });
    function paintRight(focusKey) {
      right.innerHTML = ''; right.appendChild(tabsBar(E.rightTab, [['props', 'الخصائص', 'Properties'], ['ai', 'المساعد', 'AI assistant']], function (t) { E.rightTab = t; paintRight(); }));
      var box = h('div', { class: 'pbody' + (E.rightTab === 'ai' ? ' chat' : '') }); right.appendChild(box);
      if (E.rightTab === 'ai') return paintChat(box);
      var s = E.sel && E.sel.indexOf('__') !== 0 ? secById(E.sel) : null;
      if (!s) { box.appendChild(h('div', { class: 'empty sm' }, h('div', { class: 'ico' }, '👆'), h('p', {}, L('اختر قسمًا من القائمة أو اضغط عليه في المعاينة لتعديل خصائصه.', 'Select a section from the list or click it in the preview to edit its properties.')))); return; }
      var b = AWC.blocks[s.type]; box.appendChild(h('h4', {}, b.icon + ' ' + L(b.label.ar, b.label.en)));
      b.fields.forEach(function (f) { box.appendChild(fieldEl(s, f, '', s.props)); });
      if (focusKey) setTimeout(function () { var el = box.querySelector('[data-path="' + focusKey + '"]'); if (el) { el.scrollIntoView({ block: 'center' }); el.focus(); } }, 30);
    }
    var FL = { eyebrow: ['شارة صغيرة', 'Eyebrow'], title: ['العنوان', 'Title'], sub: ['النص الفرعي', 'Subtitle'], text: ['النص', 'Text'], icon: ['أيقونة (إيموجي)', 'Icon (emoji)'], img: ['الصورة', 'Image'], variant: ['التخطيط', 'Layout'], bg: ['الخلفية', 'Background'], name: ['الاسم', 'Name'], price: ['السعر', 'Price'], desc: ['الوصف', 'Description'], role: ['الدور', 'Role'], label: ['النص', 'Label'], href: ['الرابط', 'Link'], q: ['السؤال', 'Question'], a: ['الجواب', 'Answer'], caption: ['التعليق', 'Caption'], value: ['القيمة', 'Value'], period: ['الفترة', 'Period'], features: ['المزايا (سطر لكل ميزة)', 'Features (one per line)'], highlight: ['مميّز', 'Highlighted'], cta: ['نص الزر', 'Button text'], email: ['البريد الذي تصله الرسائل', 'Email that receives messages'], phone: ['الهاتف', 'Phone'], address: ['العنوان', 'Address'], date: ['التاريخ', 'Date'], excerpt: ['المقتطف', 'Excerpt'], body: ['النص', 'Body'], items: ['العناصر', 'Items'], bullets: ['نقاط', 'Bullets'], cart: ['أزرار السلة', 'Cart buttons'], mode: ['الوضع', 'Mode'], redirect: ['بعد الدخول اذهب إلى', 'After login go to'], html: ['كود HTML', 'HTML code'], cards: ['البطاقات', 'Cards'], columns: ['الأعمدة', 'Columns'], rows: ['الصفوف (عمود | عمود)', 'Rows (col | col)'], delta: ['التغيّر', 'Change'], 'cta1.label': ['الزر الأول', 'Button 1'], 'cta1.href': ['رابط الأول', 'Link 1'], 'cta2.label': ['الزر الثاني', 'Button 2'], 'cta2.href': ['رابط الثاني', 'Link 2'], 'button.label': ['نص الزر', 'Button text'], 'button.href': ['رابط الزر', 'Button link'] };
    var OPT = { default: ['افتراضية', 'Default'], alt: ['فاتحة بديلة', 'Soft'], primary: ['لون أساسي', 'Primary'], center: ['وسط', 'Centered'], split: ['صورة جانبية', 'Split'], grid: ['شبكة', 'Grid'], list: ['قائمة', 'List'], login: ['دخول', 'Log in'], register: ['تسجيل', 'Register'] };
    function lab(f) { var x = FL[f.k] || FL[f.k.split('.').pop()]; return f.l ? f.l : x ? L(x[0], x[1]) : f.k; }
    function mut(s, path, v, co) { mutate(function (pr) { var tg = AWC.pageById(pr, E.pageId).sections.filter(function (x) { return x.id === s.id; })[0]; if (tg) AWC.set(tg.props, path, v); }, { co: s.id + path, keepRight: true }); }
    function fieldEl(s, f, prefix, obj) {
      var path = prefix + f.k, val = AWC.get(obj, f.k), L1 = lab(f), common = { 'data-path': path };
      if (f.t === 'text' || f.t === 'link') return h('label', { class: 'fl' }, L1, h('input', Object.assign({ value: val == null ? '' : val, list: f.t === 'link' ? 'pagelinks' : null, oninput: function () { mut(s, path, this.value, 1); } }, common)));
      if (f.t === 'area') return h('label', { class: 'fl' }, L1, h('textarea', Object.assign({ rows: 3, oninput: function () { mut(s, path, this.value, 1); } }, common), val == null ? '' : val));
      if (f.t === 'code') return h('label', { class: 'fl' }, L1, h('textarea', Object.assign({ rows: 10, class: 'mono', spellcheck: 'false', oninput: function () { mut(s, path, this.value, 1); } }, common), val == null ? '' : val));
      if (f.t === 'bool') return h('label', { class: 'cb' }, h('input', { type: 'checkbox', checked: !!val, onchange: function () { mut(s, path, this.checked); } }), L1);
      if (f.t === 'select') return h('label', { class: 'fl' }, L1, h('select', common, f.opts.map(function (o) { var lb = OPT[o]; return h('option', { value: o, selected: (val || f.opts[0]) === o, }, lb ? L(lb[0], lb[1]) : o); })), null) && (function () { var sel = h('select', { onchange: function () { mut(s, path, this.value); } }, f.opts.map(function (o) { var lb = OPT[o]; return h('option', { value: o, selected: (val || f.opts[0]) === o }, lb ? L(lb[0], lb[1]) : o); })); return h('label', { class: 'fl' }, L1, sel); })();
      if (f.t === 'strings') return h('label', { class: 'fl' }, L1 + ' ' + L('(سطر لكل عنصر)', '(one per line)'), h('textarea', Object.assign({ rows: 4, oninput: function () { mut(s, path, this.value.split('\n').filter(function (x) { return x.trim(); }), 1); } }, common), (val || []).join('\n')));
      if (f.t === 'rows') return h('label', { class: 'fl' }, L1, h('textarea', Object.assign({ rows: 5, oninput: function () { mut(s, path, this.value.split('\n').filter(function (x) { return x.trim(); }).map(function (r) { return r.split('|').map(function (c) { return c.trim(); }); }), 1); } }, common), (val || []).map(function (r) { return r.join(' | '); }).join('\n')));
      if (f.t === 'img') { var prev = val ? h('img', { class: 'ithumb', src: String(val).indexOf('art:') === 0 ? AWC.art(String(val).slice(4), E.pr.theme.primary, E.pr.theme.accent) : val }) : h('div', { class: 'ithumb none' }, '—'); return h('div', { class: 'fl' }, L1, h('div', { class: 'row' }, prev, h('button', { class: 'btn sm', onclick: function () { E.imgTarget = { sid: s.id, key: path }; openImagePicker(); } }, L('تغيير الصورة', 'Change image')), val ? h('button', { class: 'btn sm', onclick: function () { mut(s, path, ''); paintRight(); } }, L('إزالة', 'Remove')) : null)); }
      if (f.t === 'list') {
        var arr = Array.isArray(val) ? val : [], wrap = h('div', { class: 'ilist' });
        arr.forEach(function (it, i) {
          var head = h('div', { class: 'ihead' }, h('b', {}, '#' + (i + 1) + ' ' + String(it.title || it.name || it.q || it.label || it.caption || '').slice(0, 22)), h('span', {}, h('button', { disabled: i === 0, onclick: function () { listMove(s, path, i, i - 1); } }, '▲'), h('button', { disabled: i === arr.length - 1, onclick: function () { listMove(s, path, i, i + 1); } }, '▼'), h('button', { onclick: function () { listDup(s, path, i); } }, '⧉'), h('button', { onclick: function () { listDel(s, path, i); } }, '🗑')));
          var det = h('div', { class: 'ibody' }, f.f.map(function (sf) { return fieldEl(s, { k: sf.k, t: sf.t, opts: sf.opts, f: sf.f, l: sf.l }, path + '.' + i + '.', it); }));
          wrap.appendChild(h('div', { class: 'icard' }, head, det));
        });
        return h('div', { class: 'fl' }, h('b', {}, L1 + ' (' + arr.length + ')'), wrap, h('button', { class: 'btn sm block', onclick: function () { listAdd(s, path, f, arr); } }, '＋ ' + L('إضافة عنصر', 'Add item')));
      }
      return h('div', {});
    }
    function listMut(s, path, fn) { mutate(function (pr) { var tg = AWC.pageById(pr, E.pageId).sections.filter(function (x) { return x.id === s.id; })[0]; var a = AWC.get(tg.props, path); fn(a); }); }
    function listMove(s, path, i, j) { listMut(s, path, function (a) { var x = a.splice(i, 1)[0]; a.splice(j, 0, x); }); }
    function listDup(s, path, i) { listMut(s, path, function (a) { a.splice(i + 1, 0, AWC.clone(a[i])); }); }
    function listDel(s, path, i) { listMut(s, path, function (a) { a.splice(i, 1); }); }
    function listAdd(s, path, f, arr) { listMut(s, path, function (a) { var n = a.length ? AWC.clone(a[a.length - 1]) : {}; f.f.forEach(function (sf) { if (sf.t !== 'bool') n[sf.k] = sf.k === 'icon' ? '✨' : (sf.t === 'img' && n[sf.k] ? n[sf.k] : ''); }); if (f.f.some(function (x) { return x.k === 'title'; })) n.title = L('عنصر جديد', 'New item'); if (f.f.some(function (x) { return x.k === 'name'; })) n.name = L('جديد', 'New'); if (f.f.some(function (x) { return x.k === 'q'; })) n.q = L('سؤال جديد', 'New question'); if (f.f.some(function (x) { return x.k === 'caption'; })) n.caption = L('جديد', 'New'); n.highlight = false; a.push(n); }); }
    // ---------- AI assistant ----------
    var SUGGEST = [['اجعل الموقع أكثر احترافية', 'Make the site more professional'], ['غيّر الألوان إلى الأزرق والأسود', 'Change the colors to blue and black'], ['أضف صفحة تواصل معنا', 'Add a contact page'], ['أضف نظام تسجيل دخول', 'Add a login system'], ['أنشئ لوحة تحكم', 'Create a dashboard'], ['أضف متجرًا إلكترونيًا', 'Add an online store'], ['أضف تأثيرات وحركات', 'Add effects and animations'], ['حسّن SEO', 'Improve SEO'], ['أضف قسم أسئلة شائعة', 'Add an FAQ section'], ['أعد تصميم الموقع بالكامل دون حذف المحتوى', 'Redesign the whole site without deleting content']];
    var chatLog = h('div', { class: 'clog' }), chatIn = h('textarea', { rows: 2, placeholder: L('اكتب ما تريد تغييره…', 'Tell me what to change…'), onkeydown: function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); var v = chatIn.value; chatIn.value = ''; sendChat(v); } } });
    function paintChat(box) {
      box.appendChild(chatLog); chatLog.innerHTML = '';
      if (!E.chat.length) { chatLog.appendChild(h('div', { class: 'bub ai' }, L('أنا مساعدك داخل المحرر. أفهم مشروعك الحالي وأعدّل عليه دون حذف الأجزاء السليمة، ويمكنك التراجع بعد أي تعديل.', 'I am your assistant. I understand the current project and edit it without deleting what works, and you can undo any change.'))); chatLog.appendChild(h('div', { class: 'chips' }, SUGGEST.map(function (x) { return h('button', { class: 'chip', onclick: function () { sendChat(L(x[0], x[1])); } }, L(x[0], x[1])); }))); }
      E.chat.forEach(function (m) { chatLog.appendChild(h('div', { class: 'bub ' + m.role }, m.text, m.note ? h('div', { class: 'note sm' }, m.note) : null)); });
      box.appendChild(h('div', { class: 'cin' }, chatIn, h('button', { class: 'btn primary', onclick: function () { var v = chatIn.value; chatIn.value = ''; sendChat(v); } }, '➤'))); chatLog.scrollTop = chatLog.scrollHeight;
    }
    async function sendChat(text) {
      text = String(text || '').trim(); if (!text || E.busy) return;
      E.rightTab = 'ai'; E.chat.push({ role: 'user', text: text }); var pend = { role: 'ai', text: '…' }; E.chat.push(pend); paintRight(); if (window.innerWidth < 900) setM('ai');
      var res = null, note = '';
      try { res = await AWC.ai.assistant(E.pr, E.chat.slice(0, -2), text); note = L('عبر ', 'via ') + AWC.ai.lastProvider; }
      catch (e) { res = null; }
      if (!res || !res.ops.length) { var loc = AWC.ai.localAssist(E.pr, text); if (loc.ops.length) { res = loc; note = L('وضع التعديل المدمج (بدون ذكاء اصطناعي)', 'Built-in edit mode (no AI)'); } else if (!res) { pend.text = L('تعذّر الوصول لمزود الذكاء الاصطناعي ولم أفهم الطلب في الوضع المدمج. جرّب صياغة أبسط أو أضف مفتاح مزود في الإعدادات.', 'No AI provider is reachable and the built-in mode did not understand. Try simpler wording or add a provider key in Settings.'); paintRight(); return; } }
      var summary = null; E.undo.push(JSON.stringify(E.pr)); S.snapshot(E.pr, 'AI: ' + text.slice(0, 30)); var before = E.pr.pages.length, ids = {}; E.pr.pages.forEach(function (p) { p.sections.forEach(function (s) { ids[s.id] = 1; }); });
      var r = AWC.ai.applyOps(E.pr, res.ops); E.redo = [];
      if (!r.done.length) { E.undo.pop(); pend.text = (res.reply ? res.reply + '\n' : '') + L('لم أتمكن من تطبيق أي تعديل صالح. اذكر العنصر أو القسم المطلوب بوضوح.', 'I could not apply any valid change. Please name the section or element you want.'); paintRight(); return; }
      var np = E.pr.pages.length > before ? E.pr.pages[E.pr.pages.length - 1] : null; if (np && res.ops.some(function (o) { return o.op === 'addPage'; })) { E.pageId = res.ops.filter(function (o) { return o.op === 'addPage'; }).length === 1 ? np.id : E.pageId; }
      else { var found = null; AWC.pageById(E.pr, E.pageId).sections.forEach(function (s) { if (!ids[s.id]) found = s.id; }); if (found) E.sel = found; }
      pend.text = (res.reply || L('تم التعديل.', 'Done.')); pend.note = note + ' · ' + r.done.length + L(' تعديل', ' change(s)') + (r.skipped.length ? ' · ' + r.skipped.length + L(' تم تجاهله', ' skipped') : '') + ' · ' + L('يمكنك التراجع (Ctrl+Z)', 'Undo with Ctrl+Z');
      save(); refreshAll({});
    }
    // ---------- code mode ----------
    var codeBox = h('div', { class: 'codebox' });
    function paintCode() {
      codeBox.innerHTML = ''; var tabs = h('div', { class: 'ptabs' }, [['html', 'HTML'], ['css', 'CSS'], ['json', 'JSON']].map(function (t) { return h('button', { class: E.codeTab === t[0] ? 'on' : '', onclick: function () { E.codeTab = t[0]; paintCode(); } }, t[1]); })); codeBox.appendChild(tabs);
      var ta = h('textarea', { class: 'mono code', spellcheck: 'false', onkeydown: function (e) { if (e.key === 'Tab') { e.preventDefault(); var s = ta.selectionStart; ta.value = ta.value.slice(0, s) + '  ' + ta.value.slice(ta.selectionEnd); ta.selectionStart = ta.selectionEnd = s + 2; } } });
      var bar = h('div', { class: 'row' });
      if (E.codeTab === 'html') {
        var pg = page(); ta.value = pg.codeOverride || AWC.renderPage(E.pr, pg, {}); var warn = pg.codeOverride ? h('span', { class: 'warn sm' }, '⚠ ' + L('هذه الصفحة تستخدم كودًا يدويًا، تعديلات المحرر المرئي لا تؤثر عليها.', 'This page uses hand written code; visual edits do not affect it.')) : h('span', { class: 'mut sm' }, L('هذا الكود مُولَّد من التصميم. عند التطبيق تصبح الصفحة يدوية.', 'This code is generated from the design. Applying makes the page manual.'));
        bar.appendChild(h('button', { class: 'btn primary sm', onclick: function () { var v = ta.value; mutate(function (pr) { AWC.pageById(pr, E.pageId).codeOverride = v; }); U.toast(L('تم تطبيق الكود', 'Code applied')); } }, L('تطبيق', 'Apply'))); if (pg.codeOverride) bar.appendChild(h('button', { class: 'btn sm', onclick: function () { mutate(function (pr) { delete AWC.pageById(pr, E.pageId).codeOverride; }); } }, L('رجوع للتصميم المرئي', 'Reset to visual'))); bar.appendChild(warn);
      } else if (E.codeTab === 'css') {
        ta.value = E.pr.customCss || ''; ta.placeholder = '/* ' + L('CSS مخصص يُضاف لكل الصفحات', 'Custom CSS added to every page') + ' */'; ta.addEventListener('input', function () { var v = ta.value; mutate(function (pr) { pr.customCss = v; }, { co: 'css', keepRight: true, noCode: true }); }); bar.appendChild(h('span', { class: 'mut sm' }, L('يُطبّق مباشرة ويُحفظ تلقائيًا.', 'Applied live and autosaved.')));
      } else {
        ta.value = JSON.stringify(E.pr, null, 2); bar.appendChild(h('button', { class: 'btn primary sm', onclick: function () { try { var o = JSON.parse(ta.value); if (!Array.isArray(o.pages) || !o.pages.length || !o.theme || !o.header) throw new Error('pages/theme/header'); o.id = E.pr.id; o.versions = E.pr.versions; mutate(function (pr) { Object.keys(pr).forEach(function (k) { delete pr[k]; }); Object.assign(pr, o); if (!AWC.pageById(pr, E.pageId) || AWC.pageById(pr, E.pageId).id !== E.pageId) E.pageId = pr.pages[0].id; }); U.toast(L('تم التطبيق', 'Applied')); } catch (e) { U.toast(L('JSON غير صالح: ', 'Invalid JSON: ') + e.message, 'err'); } } }, L('تطبيق', 'Apply'))); bar.appendChild(h('span', { class: 'mut sm' }, L('المصدر الكامل للمشروع.', 'The full project source.')));
      }
      codeBox.appendChild(bar); codeBox.appendChild(ta);
    }
    // ---------- layout ----------
    var wrapEl = h('div', { class: 'pvwrap' }, frame);
    var center = h('main', { class: 'ed-center' }, wrapEl, codeBox);
    function applyDevice() { wrapEl.className = 'pvwrap ' + E.device; }
    function applyCode() { center.classList.toggle('codeon', E.code); if (E.code) paintCode(); }
    var layout = h('div', { class: 'ed', 'data-m': 'preview' });
    function setM(m) { E.mobile = m; layout.setAttribute('data-m', m); mbar.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-m') === m); }); if (m === 'ai') { E.rightTab = 'ai'; paintRight(); } if (m === 'props' && E.rightTab === 'ai' ) { E.rightTab = 'props'; paintRight(); } }
    var mbar = h('nav', { class: 'mbar' }, [['preview', '👁', 'معاينة', 'Preview'], ['sections', '☰', 'الأقسام', 'Sections'], ['props', '✎', 'تعديل', 'Edit'], ['ai', '✨', 'المساعد', 'AI']].map(function (x) { return h('button', { 'data-m': x[0], class: x[0] === 'preview' ? 'on' : '', onclick: function () { setM(x[0]); } }, h('span', {}, x[1]), L(x[2], x[3])); }));
    layout.appendChild(top); layout.appendChild(h('div', { class: 'ed-cols' }, left, center, right)); layout.appendChild(mbar);
    root.appendChild(layout);
    // ---------- actions ----------
    function download(name, blob) { var a = h('a', { href: URL.createObjectURL(blob), download: name }); document.body.appendChild(a); a.click(); a.remove(); }
    function downloadZip() { var files = AWC.exportFiles(E.pr); download((AWC.slugify(E.pr.name) || 'site') + '.zip', AWC.zip(files)); U.toast(L('تم تنزيل المشروع: ', 'Project downloaded: ') + Object.keys(files).length + ' ' + L('ملفًا', 'files')); }
    function versionsModal() {
      var vs = E.pr.versions || [], list = h('div', {}); if (!vs.length) list.appendChild(h('p', { class: 'mut' }, L('لا توجد نسخ محفوظة بعد. تُحفظ نسخة تلقائيًا قبل كل تعديل بالذكاء الاصطناعي.', 'No saved versions yet. A version is saved automatically before each AI change.')));
      var m; vs.forEach(function (v, i) { list.appendChild(h('div', { class: 'row between vrow' }, h('span', {}, U.fmtDate(v.at) + (v.label ? ' · ' + v.label : '')), h('button', { class: 'btn sm', onclick: function () { m.close(); E.undo.push(JSON.stringify(E.pr)); restore(JSON.stringify(v.data)); U.toast(L('تمت الاستعادة (يمكنك التراجع)', 'Restored (you can undo)')); } }, L('استعادة', 'Restore')))); });
      m = U.modal(L('سجل الإصدارات', 'Version history'), h('div', {}, h('button', { class: 'btn primary block', onclick: function () { S.snapshot(E.pr, L('حفظ يدوي', 'Manual save')); save(true); m.close(); U.toast(L('تم حفظ نسخة', 'Version saved')); } }, '💾 ' + L('احفظ نسخة الآن', 'Save a version now')), list));
    }
    function publishModal() {
      var out = h('div', { class: 'pub' });
      function base() { return location.href.split('#')[0].replace(/[^/]*$/, ''); }
      async function paint() {
        out.innerHTML = '<div class="spin"></div>';
        try {
          var pk = await AWC.packProject(E.pr), url = base() + 'view.html#d=' + pk, kb = (url.length / 1024).toFixed(1);
          out.innerHTML = ''; var pub = E.pr.publish;
          out.appendChild(h('p', {}, L('رابط النشر يحتوي على موقعك كاملًا ويعمل لأي شخص بدون حساب. لا يوجد خادم، لذلك لا توجد قيود على عدد الزيارات.', 'The share link contains your whole site and works for anyone, no account needed. There is no server, so there are no visit limits.')));
          var inp = h('input', { readonly: true, value: url, onclick: function () { this.select(); } });
          out.appendChild(h('div', { class: 'row' }, inp)); out.appendChild(h('div', { class: 'row wrapr' }, h('button', { class: 'btn primary', onclick: function () { navigator.clipboard.writeText(url).then(function () { U.toast(L('تم نسخ الرابط', 'Link copied')); }, function () { inp.select(); document.execCommand('copy'); U.toast(L('تم نسخ الرابط', 'Link copied')); }); } }, '📋 ' + L('نسخ الرابط', 'Copy link')), h('a', { class: 'btn', href: url, target: '_blank', rel: 'noopener' }, '↗ ' + L('فتح الموقع', 'Open site')), h('button', { class: 'btn', onclick: function () { E.pr.publish = { at: Date.now(), url: url, kb: +kb }; save(true); U.toast(pub ? L('تم تحديث النشر', 'Publication updated') : L('تم النشر', 'Published')); paintTop(); paint(); } }, pub ? '🔄 ' + L('تحديث النشر بآخر التعديلات', 'Update with latest edits') : '🚀 ' + L('تسجيل كمنشور', 'Mark as published')), pub ? h('button', { class: 'btn danger', onclick: function () { E.pr.publish = null; save(true); U.toast(L('أُلغي النشر من لوحتك', 'Unpublished from your dashboard')); paint(); } }, L('إلغاء النشر', 'Unpublish')) : null));
          out.appendChild(h('p', { class: 'mut sm' }, L('حجم الرابط: ', 'Link size: ') + kb + ' KB' + (kb > 200 ? L(' (كبير. صور مرفوعة كثيرة تكبّر الرابط؛ استخدم ZIP للمواقع الكبيرة)', ' (large. Many uploaded images make the link big; use the ZIP for big sites)') : '')));
          out.appendChild(h('p', { class: 'warn sm' }, L('ملاحظة صادقة: لأن الموقع مُخزَّن داخل الرابط نفسه، فإلغاء النشر يزيله من لوحتك فقط. الروابط التي شاركتها سابقًا تبقى تعمل، وتحديث النشر يُنتج رابطًا جديدًا. للحصول على دومين ثابت نزّل ZIP وارفعه على استضافة مجانية مثل GitHub Pages أو Netlify أو Cloudflare Pages.', 'Honest note: since the site lives inside the link, unpublishing only removes it from your dashboard. Links you already shared keep working, and updating creates a new link. For a stable domain download the ZIP and upload it to a free host such as GitHub Pages, Netlify or Cloudflare Pages.')));
          out.appendChild(h('div', { class: 'row wrapr' }, h('button', { class: 'btn', onclick: downloadZip }, '⬇ ' + L('تنزيل ZIP (موقع جاهز للرفع)', 'Download ZIP (ready to upload)')), h('button', { class: 'btn', onclick: function () { download((AWC.slugify(E.pr.name) || 'project') + '.json', new Blob([JSON.stringify(E.pr, null, 2)], { type: 'application/json' })); } }, '⬇ project.json')));
        } catch (e) { out.innerHTML = ''; out.appendChild(h('div', { class: 'err' }, L('تعذّر إنشاء الرابط: ', 'Could not build the link: ') + e.message)); }
      }
      U.modal(L('نشر الموقع', 'Publish site'), out, { wide: true }); paint();
    }
    document.addEventListener('keydown', onKey);
    function onKey(e) { if (!document.body.classList.contains('page-editor')) return; var tg = e.target && e.target.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT') return; if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); } else if ((e.key === 'Delete') && E.sel && E.sel.indexOf('__') !== 0) { mutate(function (pr) { var pg = AWC.pageById(pr, E.pageId); pg.sections = pg.sections.filter(function (x) { return x.id !== E.sel; }); E.sel = null; }); } }
    U.cleanup = function () { window.removeEventListener('message', onMsg); document.removeEventListener('keydown', onKey); clearTimeout(E.saveT); try { S.saveProject(E.pr); } catch (e) {} };
    U.editorState = E; U.editorApi = { mutate: mutate, sendChat: sendChat, undo: undo, redo: redo, save: save };
    applyDevice(); refreshAll({}); paintLeft();
    // ---------- first generation: skeleton is already on screen, AI fills in the real copy ----------
    var gen = U.pendingGen; if (gen && gen.id === E.pr.id) { U.pendingGen = null; runGeneration(gen); }
    async function runGeneration(gen) {
      E.busy = true; var t0 = Date.now(), steps = [[L('تحليل الطلب', 'Understanding your request'), 1], [L('اختيار النوع والتصميم', 'Choosing type and design'), 1], [L('بناء الهيكل والصفحات', 'Building structure and pages'), 1], [L('كتابة المحتوى بالذكاء الاصطناعي', 'Writing content with AI'), 0], [L('تطبيق التصميم والحفظ', 'Applying design and saving'), 0]];
      var ov = h('div', { class: 'genov' }), card = h('div', { class: 'card gen' }); ov.appendChild(card); layout.appendChild(ov);
      var tick = setInterval(draw, 500);
      function draw() { card.innerHTML = ''; card.appendChild(h('h3', {}, '✨ ' + L('جارٍ إنشاء موقعك', 'Creating your site'))); card.appendChild(h('p', { class: 'mut sm' }, '“' + gen.prompt.slice(0, 90) + '”')); steps.forEach(function (s) { card.appendChild(h('div', { class: 'step ' + (s[1] === 1 ? 'done' : s[1] === 2 ? 'run' : '') }, (s[1] === 1 ? '✅ ' : s[1] === 2 ? '⏳ ' : '○ ') + s[0])); }); card.appendChild(h('p', { class: 'mut sm' }, Math.round((Date.now() - t0) / 1000) + 's · ' + L('المعاينة الأولية جاهزة خلفك، يمكنك رؤيتها الآن.', 'The first preview is already behind this card.'))); card.appendChild(h('button', { class: 'btn sm', onclick: function () { skip = true; finish(); } }, L('تخطي الذكاء الاصطناعي واستخدام المحتوى المبدئي', 'Skip AI and keep the starter content'))); }
      var skip = false; steps[3][1] = 2; draw();
      function finish() { clearInterval(tick); ov.remove(); E.busy = false; refreshAll({}); }
      try {
        var spec = await AWC.ai.genSpec(gen.prompt, { kind: gen.kind, lang: gen.spec.lang }); if (skip) return;
        steps[3][1] = 1; steps[4][1] = 2; draw();
        var b = AWC.ai.specToBuild(spec, gen.prompt, { kind: gen.spec.kind, lang: gen.spec.lang, name: gen.spec.name, variant: 0 }); if (gen.kind) b.kind = gen.kind;
        if (gen.keepStyle) { b.palette = null; b.style = null; b.mode = null; b.variant = parseInt(String(S.project(E.pr.id) && E.pr.pages.length ? 0 : 0), 10); }
        var np = AWC.buildSite(b); var keep = { id: E.pr.id, created: E.pr.created, brief: E.pr.brief, assets: E.pr.assets, versions: E.pr.versions };
        if (gen.keepStyle) { np.theme = E.pr.theme; np.header.logo = E.pr.header.logo; }
        S.snapshot(E.pr, L('قبل التوليد', 'Before generation')); Object.keys(E.pr).forEach(function (k) { delete E.pr[k]; }); Object.assign(E.pr, np, keep);
        E.pageId = E.pr.pages[0].id; E.sel = null; save(true); steps[4][1] = 1; draw(); await new Promise(function (r) { setTimeout(r, 500); }); U.toast(L('تم إنشاء موقعك بواسطة ', 'Your site was written by ') + AWC.ai.lastProvider);
      } catch (e) { if (!skip) U.toast(L('الذكاء الاصطناعي غير متاح الآن، استخدمت محتوى مبدئيًا مناسبًا. اطلب التعديلات من المساعد.', 'AI is unavailable right now; I kept suitable starter content. Ask the assistant for changes.'), 'err'); }
      finish();
    }
  };
})();
(function(){ var U=AWC.ui;
 window.addEventListener('hashchange',function(){U.render();});
 window.addEventListener('error',function(e){var r=document.getElementById('app'); if(r&&!r.children.length)r.textContent='Error: '+e.message;});
 U.applyPrefs(); U.render();
})();
