/* AI Web Creator - core utilities (shared by the platform and the published-site viewer) */
var AWC = (typeof window !== 'undefined' ? (window.AWC = window.AWC || {}) : {});
AWC.esc = function (s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
};
AWC.uid = function (p) { return (p || 'id') + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3); };
AWC.clone = function (o) { return JSON.parse(JSON.stringify(o)); };
AWC.get = function (o, path) { return String(path).split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, o); };
AWC.set = function (o, path, v) {
  var ks = String(path).split('.'), c = o;
  for (var i = 0; i < ks.length - 1; i++) { if (c[ks[i]] == null) c[ks[i]] = {}; c = c[ks[i]]; }
  c[ks[ks.length - 1]] = v;
};
AWC.slugify = function (s) {
  s = String(s || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return s || 'page-' + Math.random().toString(36).slice(2, 5);
};
AWC.isAr = function (s) { return /[\u0600-\u06ff]/.test(s || ''); };
// Strings that appear inside generated sites (not the platform UI)
AWC.SS = {
  en: { home: 'Home', menu: 'Menu', cart: 'Cart', add: 'Add to cart', empty: 'Your cart is empty', total: 'Total', send: 'Send message', name: 'Your name', email: 'Email', phone: 'Phone', msg: 'Message', search: 'Search…', login: 'Log in', register: 'Create account', pass: 'Password', logout: 'Log out', rights: 'All rights reserved.', read: 'Read more', sub: 'Subscribe', yourEmail: 'Your email', welcome: 'Welcome', theme: 'Toggle theme', best: 'Most popular', sent: 'Thanks! Your message was sent.', needEmail: 'No receiving email is set for this form yet.', bad: 'Wrong email or password', exists: 'This email is already registered', checkout: 'Checkout', cleared: 'Order noted. Thank you!' },
  ar: { home: 'الرئيسية', menu: 'القائمة', cart: 'السلة', add: 'أضف للسلة', empty: 'سلتك فارغة', total: 'الإجمالي', send: 'إرسال الرسالة', name: 'اسمك', email: 'البريد الإلكتروني', phone: 'رقم الهاتف', msg: 'رسالتك', search: 'ابحث…', login: 'تسجيل الدخول', register: 'إنشاء حساب', pass: 'كلمة المرور', logout: 'تسجيل الخروج', rights: 'جميع الحقوق محفوظة.', read: 'اقرأ المزيد', sub: 'اشترك', yourEmail: 'بريدك الإلكتروني', welcome: 'مرحبًا', theme: 'تبديل المظهر', best: 'الأكثر طلبًا', sent: 'شكرًا! تم إرسال رسالتك.', needEmail: 'لم يتم تحديد بريد استقبال لهذا النموذج بعد.', bad: 'البريد أو كلمة المرور غير صحيحة', exists: 'هذا البريد مسجل بالفعل', checkout: 'إتمام الطلب', cleared: 'تم تسجيل الطلب. شكرًا لك!' }
};
/* Theme -> CSS, and the small runtime script every generated site ships with */
AWC.FONTS = {
  cairo: { n: 'Cairo', q: 'Cairo:wght@400;600;700;800', f: "'Cairo',system-ui,sans-serif" },
  tajawal: { n: 'Tajawal', q: 'Tajawal:wght@400;500;700;800', f: "'Tajawal',system-ui,sans-serif" },
  almarai: { n: 'Almarai', q: 'Almarai:wght@400;700;800', f: "'Almarai',system-ui,sans-serif" },
  inter: { n: 'Inter', q: 'Inter:wght@400;500;600;700;800', f: "'Inter',system-ui,sans-serif" },
  poppins: { n: 'Poppins', q: 'Poppins:wght@400;500;600;700;800', f: "'Poppins',system-ui,sans-serif" },
  playfair: { n: 'Playfair Display', q: 'Playfair+Display:wght@500;700;800', f: "'Playfair Display',Georgia,serif" },
  system: { n: 'System', q: '', f: "system-ui,-apple-system,'Segoe UI',Roboto,sans-serif" }
};
AWC.STYLES = ['modern', 'glass', 'bold', 'elegant', 'minimal'];
AWC.color = {
  parse: function (h) {
    h = String(h || '#000').replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h, 16);
    if (isNaN(n)) n = 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  },
  hex: function (r) { return '#' + r.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); },
  mix: function (a, b, t) { var A = AWC.color.parse(a), B = AWC.color.parse(b); return AWC.color.hex(A.map(function (v, i) { return v + (B[i] - v) * t; })); },
  rgba: function (a, al) { var A = AWC.color.parse(a); return 'rgba(' + A[0] + ',' + A[1] + ',' + A[2] + ',' + al + ')'; },
  lum: function (a) {
    var c = AWC.color.parse(a).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  },
  contrast: function (a, b) { var l1 = AWC.color.lum(a), l2 = AWC.color.lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); },
  on: function (a) { return AWC.color.lum(a) > 0.45 ? '#0f172a' : '#ffffff'; }
};
AWC.fontLink = function (theme) {
  var f = AWC.FONTS[theme.font] || AWC.FONTS.cairo;
  if (!f.q) return '';
  return '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=' + f.q + '&display=swap" rel="stylesheet">';
};
AWC.themeVars = function (th, dark) {
  var C = AWC.color, p = th.primary || '#6366f1', a = th.accent || '#06b6d4';
  var bg = dark ? '#0b1020' : '#ffffff', fg = dark ? '#e8ecf6' : '#0f172a';
  if (th.style === 'elegant') bg = dark ? '#12100e' : '#fbf8f3';
  var alt = dark ? C.mix(bg, '#ffffff', 0.05) : C.mix(bg, p, 0.05);
  var card = dark ? C.mix(bg, '#ffffff', 0.08) : '#ffffff';
  var bd = dark ? C.rgba('#ffffff', 0.12) : C.rgba('#0f172a', 0.10);
  var pc = dark && C.lum(p) < 0.12 ? C.mix(p, '#ffffff', 0.35) : p;
  return '--p:' + pc + ';--a:' + a + ';--on-p:' + C.on(pc) + ';--bg:' + bg + ';--fg:' + fg + ';--alt:' + alt + ';--card:' + card + ';--bd:' + bd +
    ';--mut:' + (dark ? '#a3acc2' : '#5b6478') + ';--sh:' + (dark ? '0 10px 30px rgba(0,0,0,.45)' : '0 10px 30px rgba(15,23,42,.08)') + ';--pg:linear-gradient(135deg,' + pc + ',' + a + ')';
};
AWC.siteCss = function (th) {
  th = th || {};
  var F = AWC.FONTS[th.font] || AWC.FONTS.cairo, r = th.radius == null ? 16 : th.radius, st = th.style || 'modern';
  var css = ':root{' + AWC.themeVars(th, false) + ';--r:' + r + 'px;--w:' + (th.maxw || 1160) + 'px;--sp:' + (th.space || 1) + ';--f:' + F.f + '}' +
    'html.dark{' + AWC.themeVars(th, true) + '}' +
    '*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;font-family:var(--f);background:var(--bg);color:var(--fg);line-height:1.7;-webkit-font-smoothing:antialiased;transition:background .3s,color .3s}' +
    'img{max-width:100%;display:block}a{color:inherit;text-decoration:none}h1,h2,h3,h4{line-height:1.2;margin:0 0 .5em;font-weight:800;letter-spacing:-.02em}p{margin:0 0 1em}' +
    '.wrap{width:100%;max-width:var(--w);margin:0 auto;padding:0 24px}' +
    '.sec{padding:calc(88px * var(--sp)) 0}.sec.bg-alt{background:var(--alt)}.sec.bg-primary{background:var(--pg);color:var(--on-p)}.sec.bg-primary .mut,.sec.bg-primary p{color:inherit;opacity:.92}' +
    '.sec-h{max-width:720px;margin:0 auto 48px;text-align:center}.sec-h h2{font-size:clamp(28px,4vw,42px)}.mut{color:var(--mut)}.eyebrow{display:inline-block;padding:6px 14px;border-radius:99px;background:' + 'color-mix(in srgb,var(--p) 14%,transparent)' + ';color:var(--p);font-weight:700;font-size:13px;margin-bottom:18px}' +
    '.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:13px 26px;border-radius:calc(var(--r) * .8);font:inherit;font-weight:700;border:2px solid transparent;cursor:pointer;transition:transform .2s,box-shadow .2s,background .2s;background:var(--pg);color:var(--on-p);box-shadow:0 8px 22px color-mix(in srgb,var(--p) 35%,transparent)}' +
    '.btn:hover{transform:translateY(-2px)}.btn.ghost{background:transparent;color:var(--fg);border-color:var(--bd);box-shadow:none}.btn.ghost:hover{border-color:var(--p);color:var(--p)}.btn.sm{padding:8px 16px;font-size:14px}' +
    '.hdr{position:sticky;top:0;z-index:50;background:color-mix(in srgb,var(--bg) 82%,transparent);backdrop-filter:blur(14px);border-bottom:1px solid var(--bd)}' +
    '.hdr .wrap{display:flex;align-items:center;gap:20px;height:70px}.brand{display:flex;align-items:center;gap:10px;font-weight:800;font-size:20px}.brand .lg{width:36px;height:36px;border-radius:calc(var(--r) * .6);display:grid;place-items:center;background:var(--pg);color:var(--on-p);font-size:18px}' +
    '.nav{display:flex;gap:6px;margin-inline-start:auto;align-items:center}.nav a.l{padding:8px 14px;border-radius:99px;font-weight:600;color:var(--mut);transition:.2s}.nav a.l:hover,.nav a.l.on{color:var(--p);background:color-mix(in srgb,var(--p) 10%,transparent)}' +
    '.ib{width:40px;height:40px;border-radius:50%;border:1px solid var(--bd);background:var(--card);color:var(--fg);cursor:pointer;font-size:16px;display:grid;place-items:center;position:relative}.ib .n{position:absolute;top:-4px;inset-inline-end:-4px;min-width:18px;height:18px;border-radius:9px;background:var(--p);color:var(--on-p);font-size:11px;display:grid;place-items:center;padding:0 4px}' +
    '.burger{display:none}@media(max-width:820px){.burger{display:grid;margin-inline-start:auto}.nav{position:absolute;top:70px;inset-inline:0;background:var(--bg);flex-direction:column;align-items:stretch;padding:14px 24px 20px;border-bottom:1px solid var(--bd);display:none;margin:0}.nav.open{display:flex}.hdr .wrap{position:relative}.nav .btn{width:100%}}' +
    '.hero{position:relative;overflow:hidden;padding:calc(110px * var(--sp)) 0 calc(96px * var(--sp))}.hero:before{content:"";position:absolute;inset:0;background:radial-gradient(60% 60% at 80% 0%,color-mix(in srgb,var(--p) 28%,transparent),transparent 70%),radial-gradient(50% 50% at 0% 100%,color-mix(in srgb,var(--a) 24%,transparent),transparent 70%);z-index:0}' +
    '.hero .wrap{position:relative;z-index:1}.hero h1{font-size:clamp(36px,6vw,68px);margin-bottom:.4em}.hero .lead{font-size:clamp(17px,2vw,21px);color:var(--mut);max-width:620px}.hero.center{text-align:center}.hero.center .lead{margin-inline:auto}.hero .acts{display:flex;gap:12px;flex-wrap:wrap;margin-top:28px}.hero.center .acts{justify-content:center}' +
    '.hero.split .wrap{display:grid;grid-template-columns:1.1fr .9fr;gap:48px;align-items:center}@media(max-width:860px){.hero.split .wrap{grid-template-columns:1fr}}.hero .art{border-radius:calc(var(--r) * 1.6);overflow:hidden;box-shadow:var(--sh);border:1px solid var(--bd);aspect-ratio:4/3;background:var(--alt)}.hero .art img{width:100%;height:100%;object-fit:cover}' +
    '.grid{display:grid;gap:22px;grid-template-columns:repeat(auto-fit,minmax(250px,1fr))}.grid.c2{grid-template-columns:repeat(auto-fit,minmax(340px,1fr))}.grid.c4{grid-template-columns:repeat(auto-fit,minmax(210px,1fr))}' +
    '.card{background:var(--card);border:1px solid var(--bd);border-radius:var(--r);padding:28px;box-shadow:0 1px 0 var(--bd);transition:transform .25s,box-shadow .25s,border-color .25s}.card:hover{transform:translateY(-4px);box-shadow:var(--sh);border-color:color-mix(in srgb,var(--p) 40%,var(--bd))}' +
    '.ico{width:52px;height:52px;border-radius:calc(var(--r) * .7);display:grid;place-items:center;font-size:26px;background:color-mix(in srgb,var(--p) 13%,transparent);margin-bottom:16px}.card h3{font-size:20px}.card p{color:var(--mut);margin:0}' +
    '.split2{display:grid;grid-template-columns:1fr 1fr;gap:56px;align-items:center}@media(max-width:860px){.split2{grid-template-columns:1fr;gap:32px}}.pic{border-radius:calc(var(--r) * 1.5);overflow:hidden;box-shadow:var(--sh);aspect-ratio:5/4;background:var(--alt)}.pic img{width:100%;height:100%;object-fit:cover}' +
    '.ul{list-style:none;padding:0;margin:18px 0 0;display:grid;gap:10px}.ul li{display:flex;gap:10px;align-items:flex-start}.ul li:before{content:"✓";display:grid;place-items:center;flex:none;width:22px;height:22px;border-radius:50%;background:var(--p);color:var(--on-p);font-size:12px;margin-top:3px}' +
    '.stat{text-align:center}.stat b{display:block;font-size:clamp(34px,5vw,52px);background:var(--pg);-webkit-background-clip:text;background-clip:text;color:transparent;line-height:1.1}.bg-primary .stat b{background:none;color:inherit}' +
    '.prod{padding:0;overflow:hidden;display:flex;flex-direction:column}.prod .th{aspect-ratio:4/3;display:grid;place-items:center;font-size:64px;background:linear-gradient(135deg,color-mix(in srgb,var(--p) 16%,var(--alt)),color-mix(in srgb,var(--a) 16%,var(--alt)))}.prod .th img{width:100%;height:100%;object-fit:cover}.prod .bd{padding:20px;display:flex;flex-direction:column;gap:6px;flex:1}.prod .pr{font-weight:800;font-size:20px;color:var(--p)}.prod .bd p{font-size:14px}.prod .bd .btn{margin-top:auto}' +
    '.lst{display:grid;gap:4px;max-width:820px;margin:0 auto}.lst .row{display:flex;gap:16px;align-items:baseline;padding:16px 4px;border-bottom:1px dashed var(--bd)}.lst .row .nm{font-weight:700}.lst .row .dots{flex:1}.lst .row .pr{font-weight:800;color:var(--p)}.lst .row p{grid-column:1/-1;margin:0;font-size:14px}' +
    '.price{position:relative;text-align:center}.price .amt{font-size:46px;font-weight:800;margin:6px 0}.price .amt small{font-size:15px;color:var(--mut);font-weight:500}.price.hl{border-color:var(--p);box-shadow:0 20px 50px color-mix(in srgb,var(--p) 25%,transparent);transform:scale(1.03)}.price .tag{position:absolute;top:-13px;inset-inline:0;margin:auto;width:max-content;background:var(--pg);color:var(--on-p);padding:3px 14px;border-radius:99px;font-size:12px;font-weight:700}.price .ul{text-align:start;margin:18px 0 24px}' +
    '.quote{font-size:17px}.who{display:flex;gap:12px;align-items:center;margin-top:18px}.av{width:44px;height:44px;border-radius:50%;background:var(--pg);color:var(--on-p);display:grid;place-items:center;font-weight:800}.who small{display:block;color:var(--mut)}' +
    '.gal{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}.gal figure{margin:0;border-radius:var(--r);overflow:hidden;position:relative;aspect-ratio:1;background:var(--alt)}.gal img{width:100%;height:100%;object-fit:cover;transition:transform .5s}.gal figure:hover img{transform:scale(1.07)}.gal figcaption{position:absolute;inset-inline:0;bottom:0;padding:14px;color:#fff;background:linear-gradient(transparent,rgba(0,0,0,.7));font-weight:600}' +
    '.team{text-align:center}.team .av{width:88px;height:88px;font-size:38px;margin:0 auto 14px}' +
    'details.faq{background:var(--card);border:1px solid var(--bd);border-radius:var(--r);padding:18px 22px;margin:0 auto 12px;max-width:820px}details.faq summary{cursor:pointer;font-weight:700;list-style:none;display:flex;justify-content:space-between;gap:12px}details.faq summary::after{content:"+";font-size:22px;color:var(--p);line-height:1}details.faq[open] summary::after{content:"−"}details.faq p{margin:12px 0 0;color:var(--mut)}' +
    '.ctab{text-align:center;max-width:720px;margin:0 auto}.ctab h2{font-size:clamp(28px,4vw,44px)}.ctab .btn{margin-top:14px;background:var(--bg);color:var(--fg);box-shadow:0 10px 26px rgba(0,0,0,.2)}.sec:not(.bg-primary) .ctab .btn{background:var(--pg);color:var(--on-p)}' +
    '.contact{display:grid;grid-template-columns:1fr 1.2fr;gap:40px}@media(max-width:860px){.contact{grid-template-columns:1fr}}.ci{display:flex;gap:14px;align-items:center;margin-bottom:18px}.ci .ico{margin:0;flex:none}.ci b{display:block}.ci span{color:var(--mut);direction:ltr;unicode-bidi:plaintext}' +
    'form.f{display:grid;gap:14px}.f label{font-weight:600;font-size:14px;display:grid;gap:6px}.f input,.f textarea,.f select{font:inherit;color:var(--fg);background:var(--bg);border:1px solid var(--bd);border-radius:calc(var(--r) * .7);padding:12px 14px;width:100%}.f input:focus,.f textarea:focus{outline:2px solid color-mix(in srgb,var(--p) 55%,transparent);border-color:var(--p)}.f textarea{min-height:130px;resize:vertical}.msg{padding:12px 14px;border-radius:calc(var(--r) * .7);background:color-mix(in srgb,var(--p) 12%,transparent);font-weight:600;display:none}.msg.show{display:block}' +
    '.post{display:flex;flex-direction:column;gap:6px}.post time{font-size:13px;color:var(--p);font-weight:700}.post a.more{color:var(--p);font-weight:700;margin-top:6px}.article{max-width:760px;margin:0 auto}.article h1{font-size:clamp(30px,5vw,48px)}.article time{color:var(--p);font-weight:700}.article p{font-size:18px}' +
    '.authbox{max-width:440px;margin:0 auto}.authbox h2{text-align:center}.tabsw{display:flex;gap:6px;background:var(--alt);padding:5px;border-radius:99px;margin-bottom:20px}.tabsw button{flex:1;border:0;background:none;font:inherit;font-weight:700;padding:9px;border-radius:99px;cursor:pointer;color:var(--mut)}.tabsw button.on{background:var(--card);color:var(--fg);box-shadow:var(--sh)}' +
    '.dash .kpi{display:grid;gap:4px}.dash .kpi b{font-size:30px}.dash .up{color:#16a34a;font-weight:700;font-size:13px}.dash .down{color:#dc2626;font-weight:700;font-size:13px}.tw{overflow:auto;border:1px solid var(--bd);border-radius:var(--r);background:var(--card);margin-top:22px}table{border-collapse:collapse;width:100%;min-width:520px}th,td{padding:14px 18px;text-align:start;border-bottom:1px solid var(--bd)}th{font-size:13px;color:var(--mut);cursor:pointer;user-select:none}tr:last-child td{border:0}.tb{display:flex;gap:10px;margin-top:22px}.tb input{flex:1;font:inherit;color:var(--fg);background:var(--card);border:1px solid var(--bd);border-radius:99px;padding:11px 18px}.bar{height:8px;border-radius:4px;background:var(--alt);overflow:hidden}.bar i{display:block;height:100%;background:var(--pg)}' +
    '.news{max-width:640px;margin:0 auto;text-align:center}.news form{display:flex;gap:10px;margin-top:20px}.news input{flex:1;font:inherit;border-radius:99px;border:1px solid var(--bd);padding:12px 18px;background:var(--bg);color:var(--fg)}@media(max-width:520px){.news form{flex-direction:column}}' +
    '.ftr{background:var(--alt);border-top:1px solid var(--bd);padding:56px 0 28px}.ftr .cols{display:grid;grid-template-columns:2fr 1fr 1fr;gap:32px}@media(max-width:700px){.ftr .cols{grid-template-columns:1fr}}.ftr h4{font-size:15px}.ftr a{display:block;color:var(--mut);margin-bottom:8px}.ftr a:hover{color:var(--p)}.ftr .cp{margin-top:34px;padding-top:20px;border-top:1px solid var(--bd);color:var(--mut);font-size:14px;text-align:center}' +
    '.drawer{position:fixed;top:0;bottom:0;inset-inline-end:0;width:min(400px,100%);background:var(--bg);border-inline-start:1px solid var(--bd);z-index:99;padding:24px;transform:translateX(110%);transition:transform .3s;display:flex;flex-direction:column;box-shadow:var(--sh)}[dir=rtl] .drawer{transform:translateX(-110%)}.drawer.open{transform:none!important}.drawer .items{flex:1;overflow:auto}.drawer .it{display:flex;justify-content:space-between;gap:10px;padding:12px 0;border-bottom:1px solid var(--bd);align-items:center}.drawer .it button{border:0;background:none;color:#dc2626;cursor:pointer;font-size:18px}' +
    '.js .rv{opacity:0;transform:translateY(22px);transition:opacity .7s,transform .7s}.js .rv.in{opacity:1;transform:none}@media(prefers-reduced-motion:reduce){.js .rv{opacity:1;transform:none;transition:none}html{scroll-behavior:auto}}' +
    'body.st-glass .card{background:color-mix(in srgb,var(--card) 60%,transparent);backdrop-filter:blur(14px)}body.st-glass .hero:before{background:radial-gradient(50% 60% at 85% 10%,color-mix(in srgb,var(--p) 45%,transparent),transparent 70%),radial-gradient(50% 60% at 10% 90%,color-mix(in srgb,var(--a) 40%,transparent),transparent 70%)}' +
    'body.st-bold h1,body.st-bold h2{text-transform:none;font-weight:800;letter-spacing:-.03em}body.st-bold .card{border-width:2px;box-shadow:6px 6px 0 var(--fg)}body.st-bold .card:hover{box-shadow:9px 9px 0 var(--p)}body.st-bold .btn{border:2px solid var(--fg);box-shadow:4px 4px 0 var(--fg)}body.st-bold .hdr{background:var(--bg)}' +
    'body.st-elegant h1,body.st-elegant h2,body.st-elegant h3{font-family:' + "'Playfair Display',Georgia,serif" + ';font-weight:700;letter-spacing:0}body.st-elegant .card{box-shadow:none}body.st-elegant .btn{border-radius:2px;text-transform:uppercase;letter-spacing:.06em;font-size:14px}' +
    'body.st-minimal .card{border:0;background:var(--alt);box-shadow:none}body.st-minimal .hero:before{display:none}body.st-minimal .sec{padding:calc(72px * var(--sp)) 0}' +
    '[hidden]{display:none!important}.ed-empty{padding:40px;text-align:center;color:var(--mut);border:2px dashed var(--bd);border-radius:var(--r);margin:24px}';
  return css;
};

// Runtime for generated sites. Everything is wrapped in try/catch: preview/viewer frames are sandboxed and have no storage.
AWC.runtimeJs = function (o) {
  var ss = AWC.SS[o.lang] || AWC.SS.en;
  return '(function(){var S=' + JSON.stringify(ss).replace(/</g, '\\u003c') + ';var mem={};function st(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){if(v===undefined)return mem[k]||null;mem[k]=v}}' +
    'var K="awc_"+(' + JSON.stringify(o.sid || 'site') + ');' +
    'var mode=' + JSON.stringify(o.mode || 'light') + ',pref=st(K+"_theme");if(pref)mode=pref;if(mode==="auto")mode=(window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light";document.documentElement.classList.toggle("dark",mode==="dark");' +
    'var tb=document.querySelector("[data-act=theme]");if(tb)tb.addEventListener("click",function(){var d=!document.documentElement.classList.contains("dark");document.documentElement.classList.toggle("dark",d);st(K+"_theme",d?"dark":"light")});' +
    'var bg=document.querySelector("[data-act=burger]"),nv=document.querySelector(".nav");if(bg&&nv)bg.addEventListener("click",function(){nv.classList.toggle("open")});' +
    'try{var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}})},{threshold:.12});document.querySelectorAll(".rv").forEach(function(e){io.observe(e)})}catch(e){document.querySelectorAll(".rv").forEach(function(e){e.classList.add("in")})}' +
    // cart
    'var cart=[];try{cart=JSON.parse(st(K+"_cart")||"[]")}catch(e){}var dr=document.querySelector(".drawer");function money(n){return(Math.round(n*100)/100).toLocaleString(' + JSON.stringify(o.lang === 'ar' ? 'ar-EG' : 'en-US') + ')}' +
    'function draw(){var c=cart.reduce(function(a,b){return a+b.q},0);document.querySelectorAll("[data-cartn]").forEach(function(n){n.textContent=c;n.style.display=c?"grid":"none"});if(!dr)return;var h="",t=0;cart.forEach(function(x,i){t+=x.p*x.q;h+="<div class=it><div><b>"+x.n.replace(/</g,"&lt;")+"</b><br><small>"+x.q+" × "+money(x.p)+"</small></div><button data-rm="+i+" aria-label=remove>✕</button></div>"});dr.querySelector(".items").innerHTML=h||"<p class=mut>"+S.empty+"</p>";dr.querySelector("[data-tot]").textContent=money(t);st(K+"_cart",JSON.stringify(cart))}' +
    'document.addEventListener("click",function(e){var b=e.target.closest("[data-add]");if(b){var n=b.getAttribute("data-n"),p=parseFloat(b.getAttribute("data-p"))||0,f=cart.filter(function(x){return x.n===n})[0];if(f)f.q++;else cart.push({n:n,p:p,q:1});draw();if(dr)dr.classList.add("open");return}' +
    'if(e.target.closest("[data-cart]")){if(dr)dr.classList.toggle("open")}if(e.target.closest("[data-closecart]")&&dr)dr.classList.remove("open");var r=e.target.closest("[data-rm]");if(r){cart.splice(+r.getAttribute("data-rm"),1);draw()}' +
    'if(e.target.closest("[data-checkout]")){if(cart.length){cart=[];draw();dr.querySelector(".items").innerHTML="<p>"+S.cleared+"</p>"}}});draw();' +
    // contact forms
    'document.querySelectorAll("form[data-contact]").forEach(function(f){f.addEventListener("submit",function(e){var to=f.getAttribute("data-to"),m=f.querySelector(".msg");if(!to){e.preventDefault();m.textContent=S.needEmail;m.classList.add("show");return}var fd=new FormData(f);if(location.protocol==="file:"||f.hasAttribute("data-mailto")){e.preventDefault();location.href="mailto:"+to+"?subject="+encodeURIComponent("Website message from "+(fd.get("name")||""))+"&body="+encodeURIComponent(fd.get("message")||"");return}' +
    'e.preventDefault();fetch("https://formsubmit.co/ajax/"+encodeURIComponent(to),{method:"POST",headers:{Accept:"application/json"},body:fd}).then(function(r){return r.json()}).then(function(){m.textContent=S.sent;m.classList.add("show");f.reset()}).catch(function(){f.setAttribute("data-mailto","1");f.requestSubmit?f.requestSubmit():f.submit()})})});' +
    'document.querySelectorAll("form[data-news]").forEach(function(f){f.addEventListener("submit",function(e){e.preventDefault();var m=f.nextElementSibling;var to=f.getAttribute("data-to");if(to){fetch("https://formsubmit.co/ajax/"+encodeURIComponent(to),{method:"POST",headers:{Accept:"application/json"},body:new FormData(f)}).catch(function(){})}m.textContent=S.sent;m.classList.add("show");f.reset()})});' +
    // auth demo
    'var ab=document.querySelector("[data-auth]");if(ab){var users=[];try{users=JSON.parse(st(K+"_users")||"[]")}catch(e){}var cur=st(K+"_cur");var go=ab.getAttribute("data-go");var mode2=ab.getAttribute("data-mode")||"login";function paint(){ab.querySelectorAll(".tabsw button").forEach(function(b){b.classList.toggle("on",b.getAttribute("data-m")===mode2)});ab.querySelectorAll("[data-reg]").forEach(function(x){x.hidden=mode2!=="register"});ab.querySelector("[data-sub]").textContent=mode2==="register"?S.register:S.login}paint();' +
    'ab.querySelectorAll(".tabsw button").forEach(function(b){b.addEventListener("click",function(){mode2=b.getAttribute("data-m");paint()})});' +
    'var af=ab.querySelector("form");af.addEventListener("submit",function(e){e.preventDefault();var fd=new FormData(af),em=String(fd.get("email")).toLowerCase(),pw=String(fd.get("pass")),m=ab.querySelector(".msg");' +
    'function h(s){var x=5381;for(var i=0;i<s.length;i++)x=((x<<5)+x+s.charCodeAt(i))|0;return String(x)}' +
    'if(mode2==="register"){if(users.some(function(u){return u.e===em})){m.textContent=S.exists;m.classList.add("show");return}users.push({e:em,n:String(fd.get("name")||em),h:h(pw)});st(K+"_users",JSON.stringify(users))}else{if(!users.some(function(u){return u.e===em&&u.h===h(pw)})){m.textContent=S.bad;m.classList.add("show");return}}' +
    'st(K+"_cur",em);if(go)location.href=go;else{m.textContent=S.welcome+" "+em;m.classList.add("show")}})}' +
    'var wl=document.querySelector("[data-welcome]");if(wl){var c2=st(K+"_cur");if(c2)wl.textContent=S.welcome+", "+c2;var lo=document.querySelector("[data-logout]");if(lo)lo.addEventListener("click",function(){st(K+"_cur","");location.href=lo.getAttribute("data-go")||"index.html"})}' +
    // dashboard table
    'document.querySelectorAll("[data-table]").forEach(function(t){var inp=t.parentNode.querySelector("input");var tb=t.querySelector("tbody");if(inp)inp.addEventListener("input",function(){var q=inp.value.toLowerCase();tb.querySelectorAll("tr").forEach(function(r){r.hidden=r.textContent.toLowerCase().indexOf(q)<0})});t.querySelectorAll("th").forEach(function(th,i){var asc=1;th.addEventListener("click",function(){var rs=[].slice.call(tb.querySelectorAll("tr"));rs.sort(function(a,b){var x=a.children[i].textContent,y=b.children[i].textContent,nx=parseFloat(x.replace(/[^0-9.\\-]/g,"")),ny=parseFloat(y.replace(/[^0-9.\\-]/g,""));return(isNaN(nx)||isNaN(ny)?x.localeCompare(y):nx-ny)*asc});asc=-asc;rs.forEach(function(r){tb.appendChild(r)})})})});' +
    // multipage navigation inside the preview / published viewer frames
    'if(window.parent!==window){document.addEventListener("click",function(e){var a=e.target.closest("a[href]");if(!a)return;var h=a.getAttribute("href");if(/^(https?:|mailto:|tel:|#|javascript:)/i.test(h)){if(/^https?:/i.test(h))a.target="_blank";return}e.preventDefault();window.parent.postMessage({awc:"nav",href:h},"*")})}' +
    '})();';
};
/* Section library. Every section = {type, props}. Each has defaults, a field schema (drives the property panel) and a renderer. */
(function () {
  var esc = AWC.esc;
  function L(c, ar, en) { return c.lang === 'ar' ? ar : en; }
  function K(c, path) { return c.edit ? ' data-k="' + path + '"' : ''; }
  function T(c, tag, cls, path, val, extra) {
    if (val == null || val === '') return c.edit ? '<' + tag + (cls ? ' class="' + cls + '"' : '') + K(c, path) + (extra || '') + '></' + tag + '>' : '';
    return '<' + tag + (cls ? ' class="' + cls + '"' : '') + K(c, path) + (extra || '') + '>' + esc(val).replace(/\n/g, '<br>') + '</' + tag + '>';
  }
  AWC.art = function (seed, p, a) {
    seed = String(seed || 'x'); var h = 0; for (var i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0; h = Math.abs(h);
    p = p || '#6366f1'; a = a || '#06b6d4';
    var x1 = 20 + h % 50, y1 = 15 + (h >> 3) % 50, x2 = 55 + (h >> 5) % 40, y2 = 45 + (h >> 7) % 45, r1 = 22 + h % 20, r2 = 18 + (h >> 4) % 22;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + p + '"/><stop offset="1" stop-color="' + a + '"/></linearGradient><filter id="b"><feGaussianBlur stdDeviation="14"/></filter></defs><rect width="400" height="300" fill="url(#g)"/><g filter="url(#b)" opacity=".55"><circle cx="' + x1 * 4 + '" cy="' + y1 * 3 + '" r="' + r1 * 3 + '" fill="#fff"/><circle cx="' + x2 * 4 + '" cy="' + y2 * 3 + '" r="' + r2 * 3 + '" fill="' + a + '"/></g><g fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"><circle cx="' + (60 + h % 280) + '" cy="' + (50 + (h >> 2) % 200) + '" r="' + (40 + h % 60) + '"/><rect x="' + (20 + (h >> 6) % 200) + '" y="' + (30 + (h >> 8) % 140) + '" width="120" height="80" rx="18" transform="rotate(' + (h % 30 - 15) + ' 200 150)"/></g></svg>';
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  };
  function src(c, v, seed) {
    if (!v) return '';
    if (String(v).indexOf('art:') === 0) { var t = c.project.theme || {}; return AWC.art(v.slice(4) + (seed || ''), t.primary, t.accent); }
    return v;
  }
  function IMG(c, v, alt, path, seed) {
    var s = src(c, v, seed);
    if (!s) return '';
    return '<img src="' + esc(s) + '" alt="' + esc(alt || '') + '" loading="lazy"' + (c.edit ? ' data-img="' + path + '"' : '') + '>';
  }
  function href(c, h) {
    h = String(h || '#');
    return esc(h);
  }
  function BTN(c, o, path, cls) {
    if (!o || (!o.label && !c.edit)) return '';
    return '<a class="btn ' + (cls || '') + '" href="' + href(c, o.href) + '"' + K(c, path + '.label') + '>' + esc(o.label || '') + '</a>';
  }
  function head(c, p, eyebrowToo) {
    if (!p.title && !p.sub && !c.edit) return '';
    return '<div class="sec-h rv">' + (p.eyebrow ? T(c, 'span', 'eyebrow', 'eyebrow', p.eyebrow) : '') + T(c, 'h2', '', 'title', p.title) + T(c, 'p', 'mut', 'sub', p.sub) + '</div>';
  }
  function itemsOf(p) { return Array.isArray(p.items) ? p.items : []; }
  function money(v) { return v == null ? '' : String(v); }

  var B = AWC.blocks = {};
  var bgSel = { k: 'bg', t: 'select', opts: ['default', 'alt', 'primary'] };

  B.hero = {
    label: { en: 'Hero', ar: 'الواجهة الرئيسية' }, icon: '🚀',
    fields: [{ k: 'eyebrow', t: 'text' }, { k: 'title', t: 'text' }, { k: 'sub', t: 'area' }, { k: 'cta1.label', t: 'text', l: 'Button 1' }, { k: 'cta1.href', t: 'link' }, { k: 'cta2.label', t: 'text', l: 'Button 2' }, { k: 'cta2.href', t: 'link' }, { k: 'img', t: 'img' }, { k: 'variant', t: 'select', opts: ['center', 'split'] }],
    def: function (l) { return { eyebrow: l === 'ar' ? 'جديد' : 'New', title: l === 'ar' ? 'عنوان قوي يجذب زوارك' : 'A bold headline that wins visitors', sub: l === 'ar' ? 'اشرح قيمتك في جملتين واضحتين.' : 'Explain your value in two clear sentences.', cta1: { label: l === 'ar' ? 'ابدأ الآن' : 'Get started', href: '#contact' }, cta2: { label: l === 'ar' ? 'اعرف أكثر' : 'Learn more', href: '#features' }, img: 'art:hero', variant: 'split' }; },
    render: function (p, c) {
      var v = p.variant === 'center' ? 'center' : 'split';
      var txt = (p.eyebrow ? T(c, 'span', 'eyebrow', 'eyebrow', p.eyebrow) : '') + T(c, 'h1', '', 'title', p.title) + T(c, 'p', 'lead', 'sub', p.sub) + '<div class="acts">' + BTN(c, p.cta1, 'cta1') + BTN(c, p.cta2, 'cta2', 'ghost') + '</div>';
      return '<div class="hero ' + v + '"><div class="wrap"><div class="rv">' + txt + '</div>' + (v === 'split' && p.img ? '<div class="art rv">' + IMG(c, p.img, p.title, 'img', 'hero') + '</div>' : '') + '</div></div>';
    }
  };
  B.features = {
    label: { en: 'Features', ar: 'المميزات' }, icon: '✨', wrap: true,
    fields: [{ k: 'eyebrow', t: 'text' }, { k: 'title', t: 'text' }, { k: 'sub', t: 'area' }, { k: 'items', t: 'list', f: [{ k: 'icon', t: 'text' }, { k: 'title', t: 'text' }, { k: 'text', t: 'area' }] }, bgSel],
    def: function (l) { return { title: l === 'ar' ? 'لماذا نحن؟' : 'Why choose us', sub: '', items: [{ icon: '⚡', title: l === 'ar' ? 'سريع' : 'Fast', text: l === 'ar' ? 'أداء ممتاز.' : 'Excellent performance.' }, { icon: '🛡️', title: l === 'ar' ? 'موثوق' : 'Reliable', text: l === 'ar' ? 'جودة تعتمد عليها.' : 'Quality you can trust.' }, { icon: '🎯', title: l === 'ar' ? 'دقيق' : 'Precise', text: l === 'ar' ? 'نصل لهدفك مباشرة.' : 'We hit your goal.' }] }; },
    render: function (p, c) {
      return head(c, p) + '<div class="grid">' + itemsOf(p).map(function (it, i) { return '<div class="card rv"><div class="ico"' + K(c, 'items.' + i + '.icon') + '>' + esc(it.icon || '✨') + '</div>' + T(c, 'h3', '', 'items.' + i + '.title', it.title) + T(c, 'p', '', 'items.' + i + '.text', it.text) + '</div>'; }).join('') + '</div>';
    }
  };
  B.about = {
    label: { en: 'About', ar: 'من نحن' }, icon: '📖', wrap: true,
    fields: [{ k: 'eyebrow', t: 'text' }, { k: 'title', t: 'text' }, { k: 'text', t: 'area' }, { k: 'bullets', t: 'strings' }, { k: 'img', t: 'img' }, bgSel],
    def: function (l) { return { title: l === 'ar' ? 'قصتنا' : 'Our story', text: l === 'ar' ? 'نبدأ من فكرة بسيطة ونحولها إلى تجربة مميزة.' : 'We start from a simple idea and turn it into something great.', bullets: [l === 'ar' ? 'خبرة حقيقية' : 'Real experience', l === 'ar' ? 'فريق متفاني' : 'Dedicated team'], img: 'art:about' }; },
    render: function (p, c) {
      return '<div class="split2"><div class="rv">' + (p.eyebrow ? T(c, 'span', 'eyebrow', 'eyebrow', p.eyebrow) : '') + T(c, 'h2', '', 'title', p.title) + T(c, 'p', 'mut', 'text', p.text) + (p.bullets && p.bullets.length ? '<ul class="ul">' + p.bullets.map(function (b, i) { return '<li' + K(c, 'bullets.' + i) + '>' + esc(b) + '</li>'; }).join('') + '</ul>' : '') + '</div><div class="pic rv">' + IMG(c, p.img, p.title, 'img', 'about') + '</div></div>';
    }
  };
  B.stats = {
    label: { en: 'Stats', ar: 'أرقام' }, icon: '📊', wrap: true,
    fields: [{ k: 'title', t: 'text' }, { k: 'items', t: 'list', f: [{ k: 'value', t: 'text' }, { k: 'label', t: 'text' }] }, bgSel],
    def: function (l) { return { items: [{ value: '10K+', label: l === 'ar' ? 'عميل سعيد' : 'Happy clients' }, { value: '99%', label: l === 'ar' ? 'رضا' : 'Satisfaction' }, { value: '24/7', label: l === 'ar' ? 'دعم' : 'Support' }, { value: '12', label: l === 'ar' ? 'سنة خبرة' : 'Years' }], bg: 'primary' }; },
    render: function (p, c) {
      return head(c, p) + '<div class="grid c4">' + itemsOf(p).map(function (it, i) { return '<div class="stat rv">' + T(c, 'b', '', 'items.' + i + '.value', it.value) + T(c, 'span', 'mut', 'items.' + i + '.label', it.label) + '</div>'; }).join('') + '</div>';
    }
  };
  B.products = {
    label: { en: 'Products / Menu', ar: 'منتجات / قائمة' }, icon: '🛍️', wrap: true,
    fields: [{ k: 'eyebrow', t: 'text' }, { k: 'title', t: 'text' }, { k: 'sub', t: 'area' }, { k: 'variant', t: 'select', opts: ['grid', 'list'] }, { k: 'cart', t: 'bool', l: 'Cart buttons' }, { k: 'items', t: 'list', f: [{ k: 'icon', t: 'text' }, { k: 'img', t: 'img' }, { k: 'name', t: 'text' }, { k: 'price', t: 'text' }, { k: 'desc', t: 'area' }] }, bgSel],
    def: function (l) { return { title: l === 'ar' ? 'منتجاتنا' : 'Our products', variant: 'grid', cart: true, items: [{ icon: '🎁', name: l === 'ar' ? 'منتج ١' : 'Product 1', price: '29', desc: l === 'ar' ? 'وصف قصير للمنتج.' : 'Short product description.' }, { icon: '🛒', name: l === 'ar' ? 'منتج ٢' : 'Product 2', price: '49', desc: l === 'ar' ? 'وصف قصير للمنتج.' : 'Short product description.' }, { icon: '⭐', name: l === 'ar' ? 'منتج ٣' : 'Product 3', price: '79', desc: l === 'ar' ? 'وصف قصير للمنتج.' : 'Short product description.' }] }; },
    render: function (p, c) {
      var items = itemsOf(p), cur = (c.project.currency || '');
      if (p.variant === 'list') return head(c, p) + '<div class="lst">' + items.map(function (it, i) { return '<div class="row rv"><span class="nm"' + K(c, 'items.' + i + '.name') + '>' + esc(it.name) + '</span><span class="dots"></span><span class="pr"' + K(c, 'items.' + i + '.price') + '>' + esc(money(it.price)) + '</span></div>' + (it.desc ? '<div class="row" style="border:0;padding-top:0"><p class="mut"' + K(c, 'items.' + i + '.desc') + '>' + esc(it.desc) + '</p></div>' : ''); }).join('') + '</div>';
      return head(c, p) + '<div class="grid">' + items.map(function (it, i) {
        var im = it.img ? IMG(c, it.img, it.name, 'items.' + i + '.img', 'p' + i) : '';
        var prNum = parseFloat(String(it.price).replace(/[^0-9.]/g, '')) || 0;
        return '<div class="card prod rv"><div class="th">' + (im || '<span' + K(c, 'items.' + i + '.icon') + '>' + esc(it.icon || '🛍️') + '</span>') + '</div><div class="bd">' + T(c, 'h3', '', 'items.' + i + '.name', it.name) + T(c, 'p', 'mut', 'items.' + i + '.desc', it.desc) + '<div class="pr"' + K(c, 'items.' + i + '.price') + '>' + esc(money(it.price)) + '</div>' + (p.cart ? '<button class="btn sm" data-add data-n="' + esc(it.name) + '" data-p="' + prNum + '">' + esc(L(c, AWC.SS.ar.add, AWC.SS.en.add)) + '</button>' : '') + '</div></div>';
      }).join('') + '</div>';
    }
  };
  B.pricing = {
    label: { en: 'Pricing', ar: 'الأسعار' }, icon: '💳', wrap: true,
    fields: [{ k: 'title', t: 'text' }, { k: 'sub', t: 'area' }, { k: 'items', t: 'list', f: [{ k: 'name', t: 'text' }, { k: 'price', t: 'text' }, { k: 'period', t: 'text' }, { k: 'features', t: 'area', l: 'Features (one per line)' }, { k: 'highlight', t: 'bool' }, { k: 'cta', t: 'text' }] }, bgSel],
    def: function (l) { return { title: l === 'ar' ? 'خطط الأسعار' : 'Pricing', items: [{ name: l === 'ar' ? 'أساسي' : 'Basic', price: '$0', period: l === 'ar' ? '/شهر' : '/mo', features: l === 'ar' ? 'ميزة ١\nميزة ٢' : 'Feature one\nFeature two', cta: l === 'ar' ? 'ابدأ' : 'Start' }, { name: l === 'ar' ? 'احترافي' : 'Pro', price: '$19', period: l === 'ar' ? '/شهر' : '/mo', features: l === 'ar' ? 'كل الأساسي\nميزة ٣\nميزة ٤' : 'Everything in Basic\nFeature three\nFeature four', highlight: true, cta: l === 'ar' ? 'اشترك' : 'Subscribe' }, { name: l === 'ar' ? 'شركات' : 'Business', price: '$49', period: l === 'ar' ? '/شهر' : '/mo', features: l === 'ar' ? 'كل الاحترافي\nدعم مخصص' : 'Everything in Pro\nPriority support', cta: l === 'ar' ? 'تواصل' : 'Contact' }] }; },
    render: function (p, c) {
      return head(c, p) + '<div class="grid">' + itemsOf(p).map(function (it, i) {
        var fs = String(it.features || '').split('\n').filter(Boolean);
        return '<div class="card price rv' + (it.highlight ? ' hl' : '') + '">' + (it.highlight ? '<span class="tag">' + esc(L(c, AWC.SS.ar.best, AWC.SS.en.best)) + '</span>' : '') + T(c, 'h3', '', 'items.' + i + '.name', it.name) + '<div class="amt"><span' + K(c, 'items.' + i + '.price') + '>' + esc(it.price) + '</span><small' + K(c, 'items.' + i + '.period') + '>' + esc(it.period || '') + '</small></div><ul class="ul">' + fs.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul><a class="btn' + (it.highlight ? '' : ' ghost') + '" href="' + href(c, it.href || '#contact') + '"' + K(c, 'items.' + i + '.cta') + '>' + esc(it.cta || L(c, 'ابدأ', 'Start')) + '</a></div>';
      }).join('') + '</div>';
    }
  };
  B.testimonials = {
    label: { en: 'Testimonials', ar: 'آراء العملاء' }, icon: '💬', wrap: true,
    fields: [{ k: 'title', t: 'text' }, { k: 'items', t: 'list', f: [{ k: 'text', t: 'area' }, { k: 'name', t: 'text' }, { k: 'role', t: 'text' }] }, bgSel],
    def: function (l) { return { title: l === 'ar' ? 'ماذا يقول عملاؤنا' : 'What clients say', bg: 'alt', items: [{ text: l === 'ar' ? 'تجربة رائعة وخدمة ممتازة.' : 'A great experience and excellent service.', name: l === 'ar' ? 'سارة أحمد' : 'Sara Ahmed', role: l === 'ar' ? 'عميلة' : 'Client' }, { text: l === 'ar' ? 'أنصح بهم بشدة.' : 'Highly recommended.', name: l === 'ar' ? 'محمد علي' : 'Mohamed Ali', role: l === 'ar' ? 'عميل' : 'Client' }] }; },
    render: function (p, c) {
      return head(c, p) + '<div class="grid">' + itemsOf(p).map(function (it, i) { return '<div class="card rv"><p class="quote"' + K(c, 'items.' + i + '.text') + '>“' + esc(it.text) + '”</p><div class="who"><div class="av">' + esc(String(it.name || '?').trim().charAt(0)) + '</div><div>' + T(c, 'b', '', 'items.' + i + '.name', it.name) + T(c, 'small', '', 'items.' + i + '.role', it.role) + '</div></div></div>'; }).join('') + '</div>';
    }
  };
  B.gallery = {
    label: { en: 'Gallery', ar: 'معرض' }, icon: '🖼️', wrap: true,
    fields: [{ k: 'title', t: 'text' }, { k: 'sub', t: 'area' }, { k: 'items', t: 'list', f: [{ k: 'img', t: 'img' }, { k: 'caption', t: 'text' }] }, bgSel],
    def: function (l) { return { title: l === 'ar' ? 'معرض الأعمال' : 'Gallery', items: [1, 2, 3, 4, 5, 6].map(function (n) { return { img: 'art:g' + n, caption: (l === 'ar' ? 'عمل ' : 'Work ') + n }; }) }; },
    render: function (p, c) { return head(c, p) + '<div class="gal">' + itemsOf(p).map(function (it, i) { return '<figure class="rv">' + IMG(c, it.img, it.caption, 'items.' + i + '.img', 'g' + i) + '<figcaption' + K(c, 'items.' + i + '.caption') + '>' + esc(it.caption || '') + '</figcaption></figure>'; }).join('') + '</div>'; }
  };
  B.team = {
    label: { en: 'Team', ar: 'الفريق' }, icon: '👥', wrap: true,
    fields: [{ k: 'title', t: 'text' }, { k: 'items', t: 'list', f: [{ k: 'icon', t: 'text' }, { k: 'name', t: 'text' }, { k: 'role', t: 'text' }] }, bgSel],
    def: function (l) { return { title: l === 'ar' ? 'فريقنا' : 'Our team', items: [{ icon: '👩‍💼', name: l === 'ar' ? 'منى' : 'Mona', role: l === 'ar' ? 'المدير' : 'CEO' }, { icon: '👨‍💻', name: l === 'ar' ? 'كريم' : 'Karim', role: l === 'ar' ? 'مطور' : 'Developer' }, { icon: '👩‍🎨', name: l === 'ar' ? 'ليلى' : 'Laila', role: l === 'ar' ? 'مصممة' : 'Designer' }] }; },
    render: function (p, c) { return head(c, p) + '<div class="grid c4">' + itemsOf(p).map(function (it, i) { return '<div class="card team rv"><div class="av"' + K(c, 'items.' + i + '.icon') + '>' + esc(it.icon || '🙂') + '</div>' + T(c, 'h3', '', 'items.' + i + '.name', it.name) + T(c, 'p', '', 'items.' + i + '.role', it.role) + '</div>'; }).join('') + '</div>'; }
  };
  B.faq = {
    label: { en: 'FAQ', ar: 'أسئلة شائعة' }, icon: '❓', wrap: true,
    fields: [{ k: 'title', t: 'text' }, { k: 'items', t: 'list', f: [{ k: 'q', t: 'text' }, { k: 'a', t: 'area' }] }, bgSel],
    def: function (l) { return { title: l === 'ar' ? 'أسئلة شائعة' : 'FAQ', items: [{ q: l === 'ar' ? 'كيف أبدأ؟' : 'How do I start?', a: l === 'ar' ? 'تواصل معنا وسنرشدك.' : 'Contact us and we will guide you.' }, { q: l === 'ar' ? 'ما طرق الدفع؟' : 'Which payments do you accept?', a: l === 'ar' ? 'نقبل الدفع عند الاستلام والتحويل.' : 'Cash and bank transfer.' }] }; },
    render: function (p, c) { return head(c, p) + itemsOf(p).map(function (it, i) { return '<details class="faq rv"' + (i === 0 ? ' open' : '') + '><summary' + K(c, 'items.' + i + '.q') + '>' + esc(it.q) + '</summary>' + T(c, 'p', '', 'items.' + i + '.a', it.a) + '</details>'; }).join(''); }
  };
  B.cta = {
    label: { en: 'Call to action', ar: 'دعوة للإجراء' }, icon: '📣', wrap: true,
    fields: [{ k: 'title', t: 'text' }, { k: 'sub', t: 'area' }, { k: 'button.label', t: 'text', l: 'Button' }, { k: 'button.href', t: 'link' }, bgSel],
    def: function (l) { return { title: l === 'ar' ? 'جاهز للبدء؟' : 'Ready to start?', sub: l === 'ar' ? 'انضم إلينا اليوم.' : 'Join us today.', button: { label: l === 'ar' ? 'تواصل معنا' : 'Contact us', href: 'contact.html' }, bg: 'primary' }; },
    render: function (p, c) { return '<div class="ctab rv">' + T(c, 'h2', '', 'title', p.title) + T(c, 'p', '', 'sub', p.sub) + BTN(c, p.button, 'button') + '</div>'; }
  };
  B.contact = {
    label: { en: 'Contact', ar: 'تواصل معنا' }, icon: '✉️', wrap: true,
    fields: [{ k: 'title', t: 'text' }, { k: 'sub', t: 'area' }, { k: 'email', t: 'text', l: 'Receiving email (form delivery)' }, { k: 'phone', t: 'text' }, { k: 'address', t: 'text' }, bgSel],
    def: function (l) { return { title: l === 'ar' ? 'تواصل معنا' : 'Get in touch', sub: l === 'ar' ? 'يسعدنا سماعك.' : 'We would love to hear from you.', email: '', phone: '+20 100 000 0000', address: l === 'ar' ? 'القاهرة، مصر' : 'Cairo, Egypt' }; },
    render: function (p, c) {
      var S = AWC.SS[c.lang] || AWC.SS.en;
      return '<div class="contact"><div class="rv">' + T(c, 'h2', '', 'title', p.title) + T(c, 'p', 'mut', 'sub', p.sub) +
        (p.email ? '<div class="ci"><div class="ico">✉️</div><div><b>' + S.email + '</b><span' + K(c, 'email') + '>' + esc(p.email) + '</span></div></div>' : '') +
        (p.phone ? '<div class="ci"><div class="ico">📞</div><div><b>' + S.phone + '</b><span' + K(c, 'phone') + '>' + esc(p.phone) + '</span></div></div>' : '') +
        (p.address ? '<div class="ci"><div class="ico">📍</div><div><b>' + L(c, 'العنوان', 'Address') + '</b><span' + K(c, 'address') + '>' + esc(p.address) + '</span></div></div>' : '') +
        '</div><div class="card rv"><form class="f" data-contact data-to="' + esc(p.email || '') + '" action="#"><label>' + S.name + '<input name="name" required></label><label>' + S.email + '<input type="email" name="email" required></label><label>' + S.msg + '<textarea name="message" required></textarea></label><button class="btn" type="submit">' + S.send + '</button><div class="msg" role="status"></div></form></div></div>';
    }
  };
  B.blog = {
    label: { en: 'Blog list', ar: 'قائمة مقالات' }, icon: '📝', wrap: true,
    fields: [{ k: 'title', t: 'text' }, { k: 'sub', t: 'area' }, { k: 'items', t: 'list', f: [{ k: 'img', t: 'img' }, { k: 'date', t: 'text' }, { k: 'title', t: 'text' }, { k: 'excerpt', t: 'area' }, { k: 'href', t: 'link' }] }, bgSel],
    def: function (l) { return { title: l === 'ar' ? 'أحدث المقالات' : 'Latest posts', items: [{ img: 'art:b1', date: '2026-11-01', title: l === 'ar' ? 'عنوان مقال' : 'Post title', excerpt: l === 'ar' ? 'مقتطف قصير عن المقال.' : 'A short excerpt of the article.', href: 'post.html' }, { img: 'art:b2', date: '2026-10-20', title: l === 'ar' ? 'مقال آخر' : 'Another post', excerpt: l === 'ar' ? 'مقتطف قصير عن المقال.' : 'A short excerpt of the article.', href: 'post.html' }] }; },
    render: function (p, c) {
      return head(c, p) + '<div class="grid">' + itemsOf(p).map(function (it, i) { return '<article class="card prod post rv"><div class="th">' + IMG(c, it.img, it.title, 'items.' + i + '.img', 'b' + i) + '</div><div class="bd">' + T(c, 'time', '', 'items.' + i + '.date', it.date) + T(c, 'h3', '', 'items.' + i + '.title', it.title) + T(c, 'p', 'mut', 'items.' + i + '.excerpt', it.excerpt) + '<a class="more" href="' + href(c, it.href || 'post.html') + '">' + esc(L(c, AWC.SS.ar.read, AWC.SS.en.read)) + ' →</a></div></article>'; }).join('') + '</div>';
    }
  };
  B.article = {
    label: { en: 'Article', ar: 'مقال' }, icon: '📰', wrap: true,
    fields: [{ k: 'date', t: 'text' }, { k: 'title', t: 'text' }, { k: 'img', t: 'img' }, { k: 'body', t: 'area' }, bgSel],
    def: function (l) { return { date: '2026-11-01', title: l === 'ar' ? 'عنوان المقال' : 'Article title', img: 'art:art', body: l === 'ar' ? 'الفقرة الأولى من المقال.\n\nالفقرة الثانية من المقال.' : 'First paragraph of the article.\n\nSecond paragraph of the article.' }; },
    render: function (p, c) { return '<div class="article rv">' + T(c, 'time', '', 'date', p.date) + T(c, 'h1', '', 'title', p.title) + (p.img ? '<div class="pic" style="margin:20px 0 28px;aspect-ratio:16/9">' + IMG(c, p.img, p.title, 'img', 'art') + '</div>' : '') + '<div' + K(c, 'body') + '>' + String(p.body || '').split(/\n\n+/).map(function (x) { return '<p>' + esc(x).replace(/\n/g, '<br>') + '</p>'; }).join('') + '</div></div>'; }
  };
  B.login = {
    label: { en: 'Login / Register', ar: 'تسجيل الدخول' }, icon: '🔐', wrap: true,
    fields: [{ k: 'title', t: 'text' }, { k: 'mode', t: 'select', opts: ['login', 'register'] }, { k: 'redirect', t: 'link', l: 'After login go to' }, bgSel],
    def: function (l) { return { title: l === 'ar' ? 'أهلاً بك' : 'Welcome', mode: 'login', redirect: 'dashboard.html' }; },
    render: function (p, c) {
      var S = AWC.SS[c.lang] || AWC.SS.en;
      return '<div class="authbox card rv" data-auth data-mode="' + esc(p.mode || 'login') + '" data-go="' + esc(p.redirect || '') + '">' + T(c, 'h2', '', 'title', p.title) + '<div class="tabsw"><button type="button" data-m="login">' + S.login + '</button><button type="button" data-m="register">' + S.register + '</button></div><form class="f"><label data-reg hidden>' + S.name + '<input name="name"></label><label>' + S.email + '<input type="email" name="email" required></label><label>' + S.pass + '<input type="password" name="pass" required minlength="4"></label><button class="btn" type="submit" data-sub>' + S.login + '</button><div class="msg" role="status"></div></form></div>';
    }
  };
  B.dashboard = {
    label: { en: 'Dashboard', ar: 'لوحة تحكم' }, icon: '📈', wrap: true,
    fields: [{ k: 'title', t: 'text' }, { k: 'cards', t: 'list', f: [{ k: 'label', t: 'text' }, { k: 'value', t: 'text' }, { k: 'delta', t: 'text' }] }, { k: 'columns', t: 'strings' }, { k: 'rows', t: 'rows' }, bgSel],
    def: function (l) { return { title: l === 'ar' ? 'لوحة التحكم' : 'Dashboard', cards: [{ label: l === 'ar' ? 'الإيرادات' : 'Revenue', value: '$12,400', delta: '+12%' }, { label: l === 'ar' ? 'الطلبات' : 'Orders', value: '328', delta: '+5%' }, { label: l === 'ar' ? 'العملاء' : 'Customers', value: '1,204', delta: '-2%' }, { label: l === 'ar' ? 'التقييم' : 'Rating', value: '4.8', delta: '+0.1' }], columns: l === 'ar' ? ['الطلب', 'العميل', 'المبلغ', 'الحالة'] : ['Order', 'Customer', 'Amount', 'Status'], rows: [['#1001', l === 'ar' ? 'أحمد' : 'Ahmed', '120', l === 'ar' ? 'مكتمل' : 'Done'], ['#1002', l === 'ar' ? 'منى' : 'Mona', '75', l === 'ar' ? 'قيد التنفيذ' : 'Pending'], ['#1003', l === 'ar' ? 'يوسف' : 'Youssef', '240', l === 'ar' ? 'مكتمل' : 'Done']] }; },
    render: function (p, c) {
      var S = AWC.SS[c.lang] || AWC.SS.en;
      return '<div class="dash rv"><div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap">' + T(c, 'h2', '', 'title', p.title) + '<span class="mut" data-welcome></span><button class="btn ghost sm" data-logout data-go="login.html">' + S.logout + '</button></div><div class="grid c4">' + (p.cards || []).map(function (k, i) { var d = String(k.delta || ''); return '<div class="card kpi"><span class="mut"' + K(c, 'cards.' + i + '.label') + '>' + esc(k.label) + '</span><b' + K(c, 'cards.' + i + '.value') + '>' + esc(k.value) + '</b><span class="' + (d.trim().charAt(0) === '-' ? 'down' : 'up') + '"' + K(c, 'cards.' + i + '.delta') + '>' + esc(d) + '</span></div>'; }).join('') + '</div><div class="tb"><input type="search" placeholder="' + esc(S.search) + '" aria-label="search"></div><div class="tw"><table data-table><thead><tr>' + (p.columns || []).map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + (p.rows || []).map(function (r) { return '<tr>' + r.map(function (x) { return '<td>' + esc(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></div>';
    }
  };
  B.newsletter = {
    label: { en: 'Newsletter', ar: 'نشرة بريدية' }, icon: '📬', wrap: true,
    fields: [{ k: 'title', t: 'text' }, { k: 'sub', t: 'area' }, { k: 'email', t: 'text', l: 'Receiving email' }, bgSel],
    def: function (l) { return { title: l === 'ar' ? 'اشترك في نشرتنا' : 'Join our newsletter', sub: l === 'ar' ? 'أخبار وعروض مباشرة إلى بريدك.' : 'News and offers straight to your inbox.', email: '', bg: 'alt' }; },
    render: function (p, c) { var S = AWC.SS[c.lang] || AWC.SS.en; return '<div class="news rv">' + T(c, 'h2', '', 'title', p.title) + T(c, 'p', 'mut', 'sub', p.sub) + '<form data-news data-to="' + esc(p.email || '') + '"><input type="email" name="email" required placeholder="' + esc(S.yourEmail) + '" aria-label="email"><button class="btn" type="submit">' + S.sub + '</button></form><div class="msg" role="status"></div></div>'; }
  };
  B.richtext = {
    label: { en: 'Text', ar: 'نص' }, icon: '🔤', wrap: true,
    fields: [{ k: 'title', t: 'text' }, { k: 'body', t: 'area' }, bgSel],
    def: function (l) { return { title: l === 'ar' ? 'عنوان' : 'Heading', body: l === 'ar' ? 'اكتب نصك هنا.' : 'Write your text here.' }; },
    render: function (p, c) { return '<div class="article rv">' + T(c, 'h2', '', 'title', p.title) + '<div' + K(c, 'body') + '>' + String(p.body || '').split(/\n\n+/).map(function (x) { return '<p>' + esc(x).replace(/\n/g, '<br>') + '</p>'; }).join('') + '</div></div>'; }
  };
  B.html = {
    label: { en: 'Custom HTML', ar: 'كود مخصص' }, icon: '🧩', wrap: true,
    fields: [{ k: 'html', t: 'code' }, bgSel],
    def: function (l) { return { html: '<div class="card"><h3>' + (l === 'ar' ? 'قسم مخصص' : 'Custom section') + '</h3><p>' + (l === 'ar' ? 'عدّل الكود كما تشاء.' : 'Edit the code freely.') + '</p></div>' }; },
    render: function (p, c) { return '<div class="rv in">' + String(p.html || '') + '</div>'; }
  };

  // Header / footer are not sections: they come from project.header / project.footer
  AWC.pageHref = function (project, pg) { return pg.home || project.pages[0] === pg ? 'index.html' : (pg.slug || 'page') + '.html'; };
  AWC.renderHeader = function (project, page, c) {
    var S = AWC.SS[c.lang] || AWC.SS.en, h = project.header || {};
    var links = project.pages.filter(function (p) { return p.nav !== false; }).map(function (p) {
      return '<a class="l' + (p.id === page.id ? ' on' : '') + '" href="' + AWC.pageHref(project, p) + '">' + esc(p.title) + '</a>';
    }).join('');
    var hasCart = project.pages.some(function (p) { return p.sections.some(function (s) { return s.type === 'products' && s.props.cart; }); });
    return '<header class="hdr"><div class="wrap"><a class="brand" href="index.html"><span class="lg"' + K(c, 'header.logo') + '>' + (h.logoImg ? '<img src="' + esc(h.logoImg) + '" alt="" style="width:100%;height:100%;object-fit:contain;border-radius:inherit">' : esc(h.logo || '✦')) + '</span><span' + K(c, 'header.brand') + '>' + esc(h.brand || project.name) + '</span></a>' +
      '<button class="ib burger" data-act="burger" aria-label="menu">☰</button><nav class="nav">' + links + (h.cta && h.cta.label ? '<a class="btn sm" href="' + esc(h.cta.href || '#') + '"' + K(c, 'header.cta.label') + '>' + esc(h.cta.label) + '</a>' : '') +
      (hasCart ? '<button class="ib" data-cart aria-label="' + S.cart + '">🛒<span class="n" data-cartn style="display:none">0</span></button>' : '') +
      '<button class="ib" data-act="theme" aria-label="' + S.theme + '">◐</button></nav></div></header>';
  };
  AWC.renderFooter = function (project, page, c) {
    var S = AWC.SS[c.lang] || AWC.SS.en, f = project.footer || {}, h = project.header || {};
    var links = project.pages.filter(function (p) { return p.nav !== false; }).map(function (p) { return '<a href="' + AWC.pageHref(project, p) + '">' + esc(p.title) + '</a>'; }).join('');
    var hasCart = project.pages.some(function (p) { return p.sections.some(function (s) { return s.type === 'products' && s.props.cart; }); });
    return '<footer class="ftr"><div class="wrap"><div class="cols"><div><div class="brand"><span class="lg">' + esc(h.logo || '✦') + '</span><span>' + esc(h.brand || project.name) + '</span></div><p class="mut" style="margin-top:12px;max-width:340px"' + K(c, 'footer.about') + '>' + esc(f.about || '') + '</p></div><div><h4>' + esc(L(c, 'روابط', 'Links')) + '</h4>' + links + '</div><div><h4>' + esc(L(c, 'تواصل', 'Contact')) + '</h4>' + (f.email ? '<a href="mailto:' + esc(f.email) + '"' + K(c, 'footer.email') + '>' + esc(f.email) + '</a>' : '') + (f.phone ? '<a href="tel:' + esc(f.phone) + '"' + K(c, 'footer.phone') + '>' + esc(f.phone) + '</a>' : '') + '</div></div><div class="cp"' + K(c, 'footer.copy') + '>' + esc(f.copy || ('© ' + new Date().getFullYear() + ' ' + (h.brand || project.name) + '. ' + S.rights)) + '</div></div></footer>' +
      (hasCart ? '<aside class="drawer" aria-label="cart"><div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0">' + S.cart + '</h3><button class="ib" data-closecart aria-label="close">✕</button></div><div class="items"></div><div style="display:flex;justify-content:space-between;font-weight:800;font-size:18px;padding:14px 0"><span>' + S.total + '</span><span data-tot>0</span></div><button class="btn" data-checkout>' + S.checkout + '</button></aside>' : '');
  };
})();
/* Project -> HTML pages, export files, zip, share links */
(function () {
  var esc = AWC.esc;
  AWC.blankProject = function (name, lang) {
    return { v: 1, id: AWC.uid('p_'), name: name || 'My site', lang: lang || 'en', currency: '', theme: { primary: '#6366f1', accent: '#06b6d4', font: lang === 'ar' ? 'cairo' : 'inter', radius: 16, mode: 'light', style: 'modern', maxw: 1160, space: 1 }, header: { brand: name || 'My site', logo: '✦', cta: { label: '', href: 'contact.html' } }, footer: { about: '', email: '', phone: '', copy: '' }, customCss: '', seo: { desc: '' }, pages: [], type: 'custom' };
  };
  AWC.newSection = function (type, lang, props) {
    var b = AWC.blocks[type]; if (!b) return null;
    var d = b.def(lang || 'en'); if (props) Object.keys(props).forEach(function (k) { d[k] = props[k]; });
    return { id: AWC.uid('s_'), type: type, props: d };
  };
  AWC.pageById = function (pr, id) { return pr.pages.filter(function (p) { return p.id === id; })[0] || pr.pages[0]; };
  AWC.findPageByHref = function (pr, href) {
    href = String(href || '').split('#')[0].split('?')[0].replace(/^\.?\//, '') || 'index.html';
    for (var i = 0; i < pr.pages.length; i++) if (AWC.pageHref(pr, pr.pages[i]) === href) return pr.pages[i];
    return null;
  };
  AWC.renderBody = function (pr, page, c) {
    var hdr = '<div data-sid="__header">' + AWC.renderHeader(pr, page, c) + '</div>';
    var main = page.sections.map(function (s) {
      var b = AWC.blocks[s.type]; if (!b) return '';
      var bg = s.props.bg && s.props.bg !== 'default' ? ' bg-' + s.props.bg : '';
      if (s.type === 'hero') return '<section id="' + esc(s.id) + '" class="hero-wrap' + bg + '" data-sid="' + esc(s.id) + '" data-type="hero">' + b.render(s.props, c) + '</section>';
      var anchor = s.type === 'features' ? ' id="features"' : s.type === 'contact' ? ' id="contact"' : ' id="' + esc(s.id) + '"';
      return '<section' + anchor + ' class="sec' + bg + '" data-sid="' + esc(s.id) + '" data-type="' + s.type + '"><div class="wrap">' + b.render(s.props, c) + '</div></section>';
    }).join('');
    if (!page.sections.length && c.edit) main = '<div class="ed-empty">' + (c.lang === 'ar' ? 'الصفحة فارغة. أضف قسمًا من القائمة اليمنى.' : 'This page is empty. Add a section from the panel.') + '</div>';
    var ftr = '<div data-sid="__footer">' + AWC.renderFooter(pr, page, c) + '</div>';
    return hdr + '<main>' + main + '</main>' + ftr;
  };
  AWC.editScript = function () {
    return '(function(){var cur=null,P=window.parent;function post(m){m.awc=m.awc||"x";P.postMessage(m,"*")}' +
      'var st=document.createElement("style");st.textContent="[data-sid]{position:relative}[data-sid].awc-h{outline:2px dashed rgba(99,102,241,.7);outline-offset:-2px}[data-sid].awc-s{outline:3px solid #6366f1;outline-offset:-3px}[data-k]:hover{outline:1px dashed #6366f1;cursor:text}[data-k][contenteditable=true]{outline:2px solid #22c55e!important;background:rgba(34,197,94,.08)}[data-img]{cursor:pointer}[data-img]:hover{outline:3px solid #6366f1;outline-offset:-3px}.rv{opacity:1!important;transform:none!important}";document.head.appendChild(st);' +
      'function sec(t){return t.closest("[data-sid]")}' +
      'document.addEventListener("mouseover",function(e){document.querySelectorAll(".awc-h").forEach(function(x){x.classList.remove("awc-h")});var s=sec(e.target);if(s)s.classList.add("awc-h")});' +
      'document.addEventListener("click",function(e){if(e.target.closest("[contenteditable=true]"))return;e.preventDefault();e.stopImmediatePropagation();var s=sec(e.target);document.querySelectorAll(".awc-s").forEach(function(x){x.classList.remove("awc-s")});if(!s)return;s.classList.add("awc-s");var k=e.target.closest("[data-k]"),im=e.target.closest("[data-img]");post({awc:"select",sid:s.getAttribute("data-sid"),key:k?k.getAttribute("data-k"):null});if(im)post({awc:"img",sid:s.getAttribute("data-sid"),key:im.getAttribute("data-img")})},true);' +
      'document.addEventListener("dblclick",function(e){var k=e.target.closest("[data-k]");if(!k)return;var s=sec(k);k.setAttribute("contenteditable","true");k.focus();var old=k.innerText;k.addEventListener("keydown",function h(ev){if(ev.key==="Escape"){k.innerText=old;k.blur()}if(ev.key==="Enter"&&!ev.shiftKey&&k.tagName.match(/^H|SPAN|B|LI|SMALL|A|TIME|SUMMARY/)){ev.preventDefault();k.blur()}});k.addEventListener("blur",function b(){k.removeAttribute("contenteditable");var v=k.innerText.replace(/\\u00a0/g," ");if(v!==old)post({awc:"edit",sid:s.getAttribute("data-sid"),key:k.getAttribute("data-k"),value:v})},{once:true})});' +
      'window.addEventListener("message",function(e){var d=e.data||{};if(d.awc==="mark"){document.querySelectorAll(".awc-s").forEach(function(x){x.classList.remove("awc-s")});var s=document.querySelector("[data-sid=\\""+d.sid+"\\"]");if(s){s.classList.add("awc-s");if(d.scroll)s.scrollIntoView({behavior:"smooth",block:"center"})}}});' +
      'window.addEventListener("message",function(e){var d=e.data||{};if(d.awc==="scrollto")window.scrollTo(0,d.y||0)});var tt;window.addEventListener("scroll",function(){clearTimeout(tt);tt=setTimeout(function(){post({awc:"scroll",y:window.scrollY})},120)});post({awc:"ready"})})();';
  };
  // opts: edit (instrumented), external (css/js as files), forExport
  AWC.renderPage = function (pr, page, opts) {
    opts = opts || {};
    if (page.codeOverride && !opts.edit) return page.codeOverride;
    if (page.codeOverride && opts.edit) return page.codeOverride;
    var th = pr.theme, lang = pr.lang === 'ar' ? 'ar' : 'en', c = { edit: !!opts.edit, lang: lang, project: pr, page: page };
    var title = (page.seo && page.seo.title) || (page.title + ' | ' + ((pr.header && pr.header.brand) || pr.name));
    var desc = (page.seo && page.seo.desc) || pr.seo.desc || '';
    var css = AWC.siteCss(th) + (pr.customCss || '');
    var js = AWC.runtimeJs({ lang: lang, mode: th.mode, sid: pr.id });
    var head = '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(title) + '</title>' + (desc ? '<meta name="description" content="' + esc(desc) + '">' : '') +
      '<meta property="og:title" content="' + esc(title) + '">' + (desc ? '<meta property="og:description" content="' + esc(desc) + '">' : '') + '<meta property="og:type" content="website"><meta name="theme-color" content="' + esc(th.primary) + '">' + AWC.fontLink(th) + '<script>document.documentElement.className+=" js"</script>' +
      (opts.external ? '<link rel="stylesheet" href="style.css">' : '<style>' + css + '</style>');
    var body = AWC.renderBody(pr, page, c);
    var html = '<!DOCTYPE html>\n<html lang="' + lang + '" dir="' + (lang === 'ar' ? 'rtl' : 'ltr') + '"' + (th.mode === 'dark' ? ' class="dark"' : '') + '><head>' + head + '</head><body class="st-' + esc(th.style || 'modern') + '">' + body +
      (opts.external ? '<script src="script.js"></script>' : '<script>' + js.replace(/<\/script/gi, '<\\/script') + '</script>') + (opts.edit ? '<script>' + AWC.editScript() + '</script>' : '') + '</body></html>';
    return html;
  };
  AWC.exportFiles = function (pr) {
    var files = {}, th = pr.theme;
    pr.pages.forEach(function (p) { files[AWC.pageHref(pr, p)] = AWC.renderPage(pr, p, { external: true }); });
    files['style.css'] = AWC.siteCss(th) + (pr.customCss || '');
    files['script.js'] = AWC.runtimeJs({ lang: pr.lang === 'ar' ? 'ar' : 'en', mode: th.mode, sid: pr.id });
    files['project.json'] = JSON.stringify(pr, null, 2);
    var base = 'https://example.com/';
    files['sitemap.xml'] = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + pr.pages.map(function (p) { return '<url><loc>' + base + AWC.pageHref(pr, p) + '</loc></url>'; }).join('') + '</urlset>\n';
    files['robots.txt'] = 'User-agent: *\nAllow: /\n';
    files['README.md'] = '# ' + pr.name + '\n\nGenerated with AI Web Creator. Static site: upload this folder to any static host (GitHub Pages, Netlify, Cloudflare Pages).\n\n- `*.html`, `style.css`, `script.js`: the site\n- `project.json`: the editable source. Import it back into AI Web Creator.\n- Replace `https://example.com/` in `sitemap.xml` with your real domain.\n';
    return files;
  };
  // ---- zip (store, no compression) ----
  var crcT = null;
  function crc32(u8) {
    if (!crcT) { crcT = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; } }
    var crc = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) crc = crcT[(crc ^ u8[i]) & 255] ^ (crc >>> 8); return (crc ^ 0xFFFFFFFF) >>> 0;
  }
  AWC.zip = function (files) {
    var enc = new TextEncoder(), parts = [], cd = [], off = 0, names = Object.keys(files);
    function u16(v) { return [v & 255, (v >> 8) & 255]; } function u32(v) { return [v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255]; }
    names.forEach(function (nm) {
      var data = typeof files[nm] === 'string' ? enc.encode(files[nm]) : files[nm], nb = enc.encode(nm), crc = crc32(data);
      var lh = new Uint8Array([0x50, 0x4b, 3, 4].concat(u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(nb.length), u16(0)));
      parts.push(lh, nb, data);
      cd.push(new Uint8Array([0x50, 0x4b, 1, 2].concat(u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(nb.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), nb);
      off += lh.length + nb.length + data.length;
    });
    var cdSize = cd.reduce(function (a, b) { return a + b.length; }, 0);
    var end = new Uint8Array([0x50, 0x4b, 5, 6].concat(u16(0), u16(0), u16(names.length), u16(names.length), u32(cdSize), u32(off), u16(0)));
    return new Blob(parts.concat(cd, [end]), { type: 'application/zip' });
  };
  // ---- share links: whole project compressed into the URL fragment ----
  function b64u(buf) { var s = ''; var u = new Uint8Array(buf); for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64u(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  AWC.packProject = async function (pr) {
    var slim = AWC.clone(pr); slim.pages.forEach(function (p) { delete p.history; });
    var bytes = new TextEncoder().encode(JSON.stringify(slim));
    var cs = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    return b64u(await new Response(cs).arrayBuffer());
  };
  AWC.unpackProject = async function (s) {
    var ds = new Blob([unb64u(s)]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return JSON.parse(new TextDecoder().decode(await new Response(ds).arrayBuffer()));
  };
})();
/* Industry packs (bilingual starter content) + the site builder that turns a spec into a real multi-page project */
(function () {
  var P = AWC.packs = {};
  function pack(k, o) { o.k = k; P[k] = o; }
  var KW = {}; // keyword -> kind, filled below
  pack('store', { icon: '🛍️', n: { en: 'Online store', ar: 'متجر إلكتروني' }, pal: [['#7c3aed', '#ec4899', 'modern', 'light'], ['#0f172a', '#f59e0b', 'bold', 'dark'], ['#059669', '#84cc16', 'minimal', 'light']], cur: { en: '$', ar: 'ج.م' },
    en: { name: 'Nova Store', h: 'Fashion you will love, delivered fast', sub: 'Discover curated styles, fair prices and free returns.', cta: 'Shop now', feat: [['🚚', 'Fast delivery', 'Orders arrive in 2 to 4 days.'], ['↩️', 'Easy returns', '14 days, no questions.'], ['🔒', 'Secure checkout', 'Your data stays protected.'], ['🎁', 'Gift ready', 'Free gift wrapping.']], prods: [['👕', 'Classic tee', '25', 'Soft cotton, relaxed fit.'], ['👖', 'Slim jeans', '55', 'Stretch denim, all day comfort.'], ['🧥', 'Light jacket', '89', 'Water resistant shell.'], ['👟', 'City sneakers', '70', 'Lightweight and durable.'], ['👜', 'Everyday bag', '48', 'Roomy with inner pockets.'], ['🧢', 'Cotton cap', '18', 'Adjustable, six colors.']], about: 'We started with one goal: make good style easy and affordable for everyone.', faq: [['How long is delivery?', 'Usually 2 to 4 working days.'], ['Can I return an item?', 'Yes, within 14 days if unused.'], ['Which payments are accepted?', 'Cards and cash on delivery.']], blog: [['Spring style guide', 'Five easy outfits for the new season.'], ['How to pick the right size', 'A short guide to fit.'], ['Care tips', 'Make your clothes last longer.']] },
    ar: { name: 'متجر نوفا', h: 'أزياء تحبها، وتوصلك بسرعة', sub: 'تشكيلة مختارة بعناية، أسعار عادلة، وإرجاع مجاني.', cta: 'تسوق الآن', feat: [['🚚', 'توصيل سريع', 'طلبك يصلك خلال ٢ إلى ٤ أيام.'], ['↩️', 'إرجاع سهل', '١٤ يومًا بدون أسئلة.'], ['🔒', 'دفع آمن', 'بياناتك محمية.'], ['🎁', 'جاهز للهدايا', 'تغليف هدايا مجاني.']], prods: [['👕', 'تيشيرت كلاسيك', '250', 'قطن ناعم بقصة مريحة.'], ['👖', 'جينز سليم', '550', 'قماش مرن ومريح طوال اليوم.'], ['🧥', 'جاكيت خفيف', '890', 'خامة مقاومة للماء.'], ['👟', 'حذاء رياضي', '700', 'خفيف ومتين.'], ['👜', 'حقيبة يومية', '480', 'واسعة بجيوب داخلية.'], ['🧢', 'كاب قطن', '180', 'مقاس قابل للتعديل.']], about: 'بدأنا بهدف واحد: أن يكون الأسلوب الجيد سهلاً وبسعر مناسب للجميع.', faq: [['كم يستغرق التوصيل؟', 'عادة من ٢ إلى ٤ أيام عمل.'], ['هل يمكنني إرجاع المنتج؟', 'نعم خلال ١٤ يومًا إذا لم يُستخدم.'], ['ما طرق الدفع؟', 'البطاقات والدفع عند الاستلام.']], blog: [['دليل أزياء الربيع', 'خمس إطلالات سهلة للموسم الجديد.'], ['كيف تختار المقاس', 'دليل مختصر للمقاسات.'], ['نصائح العناية', 'اجعل ملابسك تدوم أطول.']] },
    kw: 'متجر store shop ecommerce e-commerce ملابس بيع منتجات سلة boutique clothing fashion أزياء' });
  pack('company', { icon: '🏢', n: { en: 'Company', ar: 'شركة' }, pal: [['#2563eb', '#0ea5e9', 'modern', 'light'], ['#111827', '#22d3ee', 'glass', 'dark'], ['#0f766e', '#f59e0b', 'elegant', 'light']],
    en: { name: 'Apex Group', h: 'Solutions that move your business forward', sub: 'We help companies plan, build and grow with confidence.', cta: 'Talk to us', feat: [['📈', 'Strategy', 'Clear plans tied to results.'], ['🛠️', 'Delivery', 'On time, on budget.'], ['🤝', 'Partnership', 'We work as your team.'], ['🌍', 'Reach', 'Clients across the region.']], prods: [['🏗️', 'Consulting', '', 'Advisory for growth.'], ['⚙️', 'Operations', '', 'Process improvement.'], ['💡', 'Innovation', '', 'New product design.']], about: 'Founded by practitioners, Apex Group has delivered hundreds of projects for companies of every size.', faq: [['What sectors do you serve?', 'Retail, logistics, finance and services.'], ['How do projects start?', 'With a free discovery call.'], ['Do you offer support?', 'Yes, ongoing support plans.']], blog: [['Planning your year', 'A simple framework.'], ['Cut costs, not quality', 'Practical ideas.'], ['Hiring well', 'What matters most.']] },
    ar: { name: 'مجموعة القمة', h: 'حلول تدفع أعمالك إلى الأمام', sub: 'نساعد الشركات على التخطيط والبناء والنمو بثقة.', cta: 'تحدث معنا', feat: [['📈', 'الاستراتيجية', 'خطط واضحة مرتبطة بالنتائج.'], ['🛠️', 'التنفيذ', 'في الوقت وضمن الميزانية.'], ['🤝', 'الشراكة', 'نعمل كفريقك الداخلي.'], ['🌍', 'الانتشار', 'عملاء في أنحاء المنطقة.']], prods: [['🏗️', 'الاستشارات', '', 'استشارات للنمو.'], ['⚙️', 'العمليات', '', 'تحسين الإجراءات.'], ['💡', 'الابتكار', '', 'تصميم منتجات جديدة.']], about: 'أسسها ممارسون، وأنجزت مجموعة القمة مئات المشاريع لشركات من كل الأحجام.', faq: [['ما القطاعات التي تخدمونها؟', 'التجزئة واللوجستيات والمالية والخدمات.'], ['كيف يبدأ المشروع؟', 'بمكالمة استكشافية مجانية.'], ['هل تقدمون دعمًا؟', 'نعم، خطط دعم مستمرة.']], blog: [['خطط لعامك', 'إطار بسيط للتخطيط.'], ['خفّض التكلفة لا الجودة', 'أفكار عملية.'], ['التوظيف الجيد', 'ما الأهم؟']] },
    kw: 'شركة company business corporate مؤسسة أعمال consulting استشارات agency وكالة' });
  pack('restaurant', { icon: '🍽️', n: { en: 'Restaurant', ar: 'مطعم' }, pal: [['#dc2626', '#f59e0b', 'bold', 'light'], ['#b45309', '#fbbf24', 'elegant', 'dark'], ['#15803d', '#facc15', 'modern', 'light']], cur: { en: '$', ar: 'ج.م' },
    en: { name: 'Olive & Fire', h: 'Fresh food, cooked with fire', sub: 'Family recipes, local produce and a table waiting for you.', cta: 'Book a table', feat: [['🔥', 'Wood fired', 'Real flavor from the oven.'], ['🥗', 'Fresh daily', 'Local ingredients.'], ['👨‍🍳', 'Chef made', 'Recipes with heart.'], ['🛵', 'Delivery', 'Hot to your door.']], prods: [['🍕', 'Margherita', '9', 'Tomato, mozzarella, basil.'], ['🥙', 'Chicken wrap', '7', 'Grilled chicken, garlic sauce.'], ['🍝', 'Creamy pasta', '10', 'Parmesan cream, herbs.'], ['🥗', 'Garden salad', '6', 'Seasonal vegetables.'], ['🍔', 'House burger', '11', 'Beef, cheddar, pickles.'], ['🍰', 'Cheesecake', '5', 'Baked daily.']], about: 'We opened with one oven and a big table. Today we still cook the same way: simple, fresh, shared.', faq: [['Do you take reservations?', 'Yes, use the contact form or call us.'], ['Do you deliver?', 'Yes, within 8 km.'], ['Vegetarian options?', 'Several, marked on the menu.']], blog: [['Our new seasonal menu', 'What is fresh now.'], ['Meet the chef', 'The story behind the dishes.'], ['Weekend brunch', 'Every Friday.']] },
    ar: { name: 'زيتون ونار', h: 'أكل طازج، مطبوخ على النار', sub: 'وصفات عائلية ومنتجات محلية وطاولة في انتظارك.', cta: 'احجز طاولة', feat: [['🔥', 'على الحطب', 'نكهة حقيقية من الفرن.'], ['🥗', 'طازج يوميًا', 'مكونات محلية.'], ['👨‍🍳', 'من الشيف', 'وصفات بحب.'], ['🛵', 'توصيل', 'ساخن إلى بابك.']], prods: [['🍕', 'بيتزا مارجريتا', '90', 'طماطم وموزاريلا وريحان.'], ['🥙', 'راب دجاج', '70', 'دجاج مشوي وصوص ثوم.'], ['🍝', 'باستا كريمي', '100', 'كريمة بارميزان وأعشاب.'], ['🥗', 'سلطة الحديقة', '60', 'خضار الموسم.'], ['🍔', 'برجر البيت', '110', 'لحم وتشيدر ومخلل.'], ['🍰', 'تشيز كيك', '50', 'يُخبز يوميًا.']], about: 'بدأنا بفرن واحد وطاولة كبيرة. واليوم ما زلنا نطبخ بنفس الطريقة: بسيط وطازج ومشترك.', faq: [['هل تقبلون الحجز؟', 'نعم، عبر نموذج التواصل أو الاتصال.'], ['هل يوجد توصيل؟', 'نعم، حتى ٨ كم.'], ['خيارات نباتية؟', 'عدة أطباق موضحة في القائمة.']], blog: [['قائمتنا الموسمية الجديدة', 'ما هو طازج الآن.'], ['تعرف على الشيف', 'قصة الأطباق.'], ['فطور نهاية الأسبوع', 'كل جمعة.']] },
    kw: 'مطعم restaurant cafe كافيه قهوة food طعام أكل مأكولات مخبز bakery منيو menu' });
  pack('realestate', { icon: '🏠', n: { en: 'Real estate', ar: 'عقارات' }, pal: [['#0f766e', '#38bdf8', 'modern', 'light'], ['#1e3a8a', '#fbbf24', 'elegant', 'light'], ['#7c2d12', '#fb923c', 'glass', 'dark']], cur: { en: '$', ar: 'ج.م' },
    en: { name: 'Haven Estates', h: 'Find the home that fits your life', sub: 'Verified listings, honest advice and help from first visit to keys.', cta: 'Browse listings', feat: [['🔎', 'Verified listings', 'Every property checked.'], ['📑', 'Legal support', 'Contracts handled right.'], ['💬', 'Honest advice', 'No pressure.'], ['🔑', 'Fast handover', 'Keys without delay.']], prods: [['🏡', 'Garden villa, 4 bed', '420,000', 'Quiet street, large garden.'], ['🏢', 'City apartment, 2 bed', '135,000', 'Close to metro, balcony.'], ['🏘️', 'Townhouse, 3 bed', '260,000', 'Gated community.'], ['🌆', 'Penthouse, 3 bed', '510,000', 'Skyline view terrace.'], ['🏠', 'Family home, 5 bed', '380,000', 'Garage and study.'], ['🏬', 'Shop, ground floor', '210,000', 'Busy high street.']], about: 'Haven Estates has helped over a thousand families buy, sell and rent with confidence.', faq: [['Do you charge buyers?', 'No fees for buyers.'], ['Can I book a viewing?', 'Yes, any day of the week.'], ['Do you help with mortgages?', 'We connect you with trusted lenders.']], blog: [['First time buyer checklist', 'What to check.'], ['Market update', 'Prices this quarter.'], ['Staging your home', 'Sell faster.']] },
    ar: { name: 'عقارات الملاذ', h: 'اعثر على البيت الذي يناسب حياتك', sub: 'عقارات موثقة ونصيحة صادقة ومساعدة من أول زيارة حتى تسلم المفتاح.', cta: 'تصفح العقارات', feat: [['🔎', 'عقارات موثقة', 'كل عقار تم فحصه.'], ['📑', 'دعم قانوني', 'العقود بشكل صحيح.'], ['💬', 'نصيحة صادقة', 'بدون ضغط.'], ['🔑', 'تسليم سريع', 'المفتاح دون تأخير.']], prods: [['🏡', 'فيلا بحديقة، ٤ غرف', '٤,٢٠٠,٠٠٠', 'شارع هادئ وحديقة كبيرة.'], ['🏢', 'شقة بالمدينة، غرفتان', '١,٣٥٠,٠٠٠', 'قريبة من المترو، شرفة.'], ['🏘️', 'تاون هاوس، ٣ غرف', '٢,٦٠٠,٠٠٠', 'داخل كمبوند.'], ['🌆', 'بنتهاوس، ٣ غرف', '٥,١٠٠,٠٠٠', 'تراس بإطلالة بانورامية.'], ['🏠', 'بيت عائلي، ٥ غرف', '٣,٨٠٠,٠٠٠', 'جراج وغرفة مكتب.'], ['🏬', 'محل بالدور الأرضي', '٢,١٠٠,٠٠٠', 'شارع تجاري نشط.']], about: 'ساعدت عقارات الملاذ أكثر من ألف عائلة على الشراء والبيع والإيجار بثقة.', faq: [['هل تتقاضون رسومًا من المشتري؟', 'لا رسوم على المشتري.'], ['هل يمكنني حجز معاينة؟', 'نعم في أي يوم.'], ['هل تساعدون في التمويل؟', 'نربطك بجهات تمويل موثوقة.']], blog: [['قائمة المشتري الجديد', 'ما الذي تفحصه.'], ['تحديث السوق', 'الأسعار هذا الربع.'], ['تجهيز البيت للبيع', 'بِع أسرع.']] },
    kw: 'عقار عقارات real estate property properties شقق شقة فيلا وسيط broker' });
  pack('education', { icon: '🎓', n: { en: 'Education', ar: 'تعليم' }, pal: [['#4f46e5', '#22d3ee', 'modern', 'light'], ['#0369a1', '#a3e635', 'minimal', 'light'], ['#9333ea', '#f472b6', 'glass', 'dark']], cur: { en: '$', ar: 'ج.م' },
    en: { name: 'BrightPath Academy', h: 'Learn skills that open doors', sub: 'Practical courses taught by working experts, at your own pace.', cta: 'Explore courses', feat: [['🎥', 'Video lessons', 'Short, clear and replayable.'], ['🧪', 'Hands-on projects', 'Build real things.'], ['🏅', 'Certificates', 'Show your progress.'], ['💬', 'Community', 'Ask and get answers.']], prods: [['💻', 'Web development', '49', '12 weeks, projects included.'], ['📊', 'Data analysis', '59', 'Spreadsheets to dashboards.'], ['🎨', 'UI design', '39', 'Design clean interfaces.'], ['📣', 'Digital marketing', '45', 'Grow an audience.'], ['🗣️', 'English for work', '29', 'Speak with confidence.'], ['🧮', 'Math foundations', '25', 'Build a solid base.']], about: 'We believe good teaching is practical, patient and honest. Our instructors work in the field they teach.', faq: [['Are courses self paced?', 'Yes, learn on your schedule.'], ['Do I get a certificate?', 'Yes, after finishing the course.'], ['Can I get a refund?', 'Within 14 days if you are unsatisfied.']], blog: [['How to study effectively', 'Methods that work.'], ['Choosing your first language', 'A short guide.'], ['Student story', 'From beginner to developer.']] },
    ar: { name: 'أكاديمية الدرب المشرق', h: 'تعلّم مهارات تفتح لك الأبواب', sub: 'دورات عملية يقدمها خبراء يعملون في المجال، وبالسرعة التي تناسبك.', cta: 'استكشف الدورات', feat: [['🎥', 'دروس فيديو', 'قصيرة وواضحة وقابلة للإعادة.'], ['🧪', 'مشاريع عملية', 'ابنِ أشياء حقيقية.'], ['🏅', 'شهادات', 'أظهر تقدمك.'], ['💬', 'مجتمع', 'اسأل واحصل على إجابات.']], prods: [['💻', 'تطوير الويب', '490', '١٢ أسبوعًا مع مشاريع.'], ['📊', 'تحليل البيانات', '590', 'من الجداول إلى لوحات المعلومات.'], ['🎨', 'تصميم الواجهات', '390', 'صمم واجهات نظيفة.'], ['📣', 'التسويق الرقمي', '450', 'نمِّ جمهورك.'], ['🗣️', 'إنجليزي للعمل', '290', 'تحدث بثقة.'], ['🧮', 'أساسيات الرياضيات', '250', 'ابنِ أساسًا متينًا.']], about: 'نؤمن بأن التعليم الجيد عملي وصبور وصادق. مدربونا يعملون في المجال الذي يدرّسونه.', faq: [['هل الدورات ذاتية؟', 'نعم، تعلّم في الوقت الذي يناسبك.'], ['هل أحصل على شهادة؟', 'نعم بعد إنهاء الدورة.'], ['هل يمكن استرداد المبلغ؟', 'خلال ١٤ يومًا إذا لم تكن راضيًا.']], blog: [['كيف تذاكر بفعالية', 'طرق مجربة.'], ['اختيار لغتك الأولى', 'دليل مختصر.'], ['قصة طالب', 'من مبتدئ إلى مطور.']] },
    kw: 'تعليم education تعليمية منصة دورات course courses أكاديمية academy school مدرسة تعلم learning تدريب training' });
  pack('portfolio', { icon: '🧑‍💻', n: { en: 'Personal / portfolio', ar: 'موقع شخصي' }, pal: [['#111827', '#6366f1', 'minimal', 'light'], ['#e11d48', '#f97316', 'bold', 'light'], ['#6366f1', '#14b8a6', 'glass', 'dark']],
    en: { name: 'Sam Carter', h: "Hi, I'm Sam. I design and build digital products.", sub: 'Product designer and front end developer with 8 years of experience.', cta: 'See my work', feat: [['🎨', 'Design', 'Interfaces people enjoy.'], ['💻', 'Development', 'Clean, fast code.'], ['🧭', 'Strategy', 'From idea to launch.'], ['📱', 'Mobile', 'Great on every screen.']], prods: [['🛒', 'Shop redesign', '', 'Checkout up 24%.'], ['📱', 'Fitness app', '', 'Launched on both stores.'], ['📊', 'Analytics dashboard', '', 'Used daily by 300 teams.']], about: 'I help small teams ship polished products. I care about clarity, speed and the details nobody notices until they are missing.', faq: [['Are you available?', 'Yes, from next month.'], ['What do you charge?', 'Project based, contact me.'], ['Where are you based?', 'Remote friendly.']], blog: [['How I design a landing page', 'My process.'], ['Why speed matters', 'Performance basics.'], ['Tools I use', 'My daily stack.']] },
    ar: { name: 'سامر خالد', h: 'أهلاً، أنا سامر. أصمم وأبني منتجات رقمية.', sub: 'مصمم منتجات ومطور واجهات بخبرة ٨ سنوات.', cta: 'شاهد أعمالي', feat: [['🎨', 'التصميم', 'واجهات يحبها الناس.'], ['💻', 'البرمجة', 'كود نظيف وسريع.'], ['🧭', 'الاستراتيجية', 'من الفكرة إلى الإطلاق.'], ['📱', 'الموبايل', 'ممتاز على كل شاشة.']], prods: [['🛒', 'إعادة تصميم متجر', '', 'ارتفاع الطلبات ٢٤٪.'], ['📱', 'تطبيق لياقة', '', 'أُطلق على المتجرين.'], ['📊', 'لوحة تحليلات', '', 'يستخدمها ٣٠٠ فريق يوميًا.']], about: 'أساعد الفرق الصغيرة على إطلاق منتجات متقنة. أهتم بالوضوح والسرعة وبالتفاصيل التي لا يلاحظها أحد إلا إذا غابت.', faq: [['هل أنت متاح؟', 'نعم من الشهر القادم.'], ['كم تتقاضى؟', 'حسب المشروع، تواصل معي.'], ['أين تقيم؟', 'أعمل عن بعد.']], blog: [['كيف أصمم صفحة هبوط', 'طريقتي.'], ['لماذا السرعة مهمة', 'أساسيات الأداء.'], ['أدواتي', 'ما أستخدمه يوميًا.']] },
    kw: 'شخصي personal portfolio سيرة cv resume معرض أعمال مصمم designer developer مبرمج freelancer' });
  pack('blog', { icon: '📝', n: { en: 'Blog', ar: 'مدونة' }, pal: [['#0ea5e9', '#6366f1', 'minimal', 'light'], ['#be185d', '#f59e0b', 'elegant', 'light'], ['#16a34a', '#06b6d4', 'modern', 'dark']],
    en: { name: 'The Daily Note', h: 'Stories, ideas and honest thinking', sub: 'A blog about work, learning and living well. New posts every week.', cta: 'Read the latest', feat: [['✍️', 'Weekly posts', 'Fresh writing every week.'], ['🧠', 'Deep dives', 'Ideas explained well.'], ['📚', 'Reading lists', 'Books worth your time.'], ['📬', 'Newsletter', 'Straight to your inbox.']], prods: [], about: 'I write to think clearly and share what I learn. No ads in the way, just words.', faq: [['How often do you post?', 'Every Sunday.'], ['Can I contribute?', 'Yes, send a pitch.'], ['Do you have a newsletter?', 'Yes, subscribe below.']], blog: [['Start before you are ready', 'Why waiting rarely helps.'], ['A calmer way to work', 'Small habits, big change.'], ['What I read this month', 'Five picks.'], ['Writing in public', 'What I learned.']] },
    ar: { name: 'مدونة الملاحظة', h: 'قصص وأفكار وتفكير صادق', sub: 'مدونة عن العمل والتعلّم والحياة الجيدة. مقالات جديدة كل أسبوع.', cta: 'اقرأ الأحدث', feat: [['✍️', 'مقالات أسبوعية', 'كتابة جديدة كل أسبوع.'], ['🧠', 'تحليل عميق', 'أفكار تُشرح جيدًا.'], ['📚', 'قوائم قراءة', 'كتب تستحق وقتك.'], ['📬', 'نشرة بريدية', 'مباشرة إلى بريدك.']], prods: [], about: 'أكتب لأفكر بوضوح وأشارك ما أتعلمه. بلا إعلانات في الطريق، كلمات فقط.', faq: [['كم مرة تنشر؟', 'كل أحد.'], ['هل يمكنني المشاركة؟', 'نعم، أرسل فكرتك.'], ['هل توجد نشرة؟', 'نعم، اشترك بالأسفل.']], blog: [['ابدأ قبل أن تكون جاهزًا', 'لماذا الانتظار لا يفيد.'], ['طريقة أهدأ للعمل', 'عادات صغيرة وتغيير كبير.'], ['ما قرأته هذا الشهر', 'خمسة اختيارات.'], ['الكتابة علنًا', 'ما تعلمته.']] },
    kw: 'مدونة blog مقالات articles blogger كتابة writing' });
  pack('tech', { icon: '💻', n: { en: 'Tech company', ar: 'شركة تقنية' }, pal: [['#6366f1', '#22d3ee', 'glass', 'dark'], ['#0891b2', '#a78bfa', 'modern', 'light'], ['#16a34a', '#38bdf8', 'bold', 'dark']], cur: { en: '$', ar: '$' },
    en: { name: 'Quantix', h: 'Software that scales with you', sub: 'Cloud, AI and automation for teams that want to move faster.', cta: 'Start free trial', feat: [['☁️', 'Cloud native', 'Deploy in minutes.'], ['🤖', 'AI inside', 'Automate the boring parts.'], ['🔐', 'Secure by default', 'Encryption and audit logs.'], ['📡', 'API first', 'Integrate with anything.']], prods: [['🧩', 'Platform', '', 'Core product for teams.'], ['🔌', 'Integrations', '', '100+ connectors.'], ['📈', 'Analytics', '', 'Know what works.']], about: 'Quantix builds developer friendly tools that remove busywork. Our team is spread over four countries and ships weekly.', faq: [['Is there a free plan?', 'Yes, forever for small teams.'], ['Is my data safe?', 'Encrypted at rest and in transit.'], ['Can I self host?', 'Enterprise plans can.']], blog: [['Shipping weekly', 'How we release.'], ['Our API changelog', 'What is new.'], ['Security update', 'Hardening in Q4.']] },
    ar: { name: 'كوانتيكس', h: 'برمجيات تكبر معك', sub: 'سحابة وذكاء اصطناعي وأتمتة للفرق التي تريد التحرك أسرع.', cta: 'ابدأ تجربة مجانية', feat: [['☁️', 'سحابي بالكامل', 'انشر خلال دقائق.'], ['🤖', 'ذكاء اصطناعي', 'أتمت الأعمال المملة.'], ['🔐', 'آمن افتراضيًا', 'تشفير وسجلات تدقيق.'], ['📡', 'API أولاً', 'اربط مع أي شيء.']], prods: [['🧩', 'المنصة', '', 'المنتج الأساسي للفرق.'], ['🔌', 'التكاملات', '', 'أكثر من ١٠٠ موصل.'], ['📈', 'التحليلات', '', 'اعرف ما ينجح.']], about: 'تبني كوانتيكس أدوات صديقة للمطورين تزيل الأعمال الروتينية. فريقنا موزع على أربع دول ويصدر تحديثات أسبوعيًا.', faq: [['هل توجد خطة مجانية؟', 'نعم، مجانية دائمًا للفرق الصغيرة.'], ['هل بياناتي آمنة؟', 'مشفرة أثناء التخزين والنقل.'], ['هل يمكن الاستضافة الذاتية؟', 'خطط الشركات تتيح ذلك.']], blog: [['إصدار أسبوعي', 'كيف نطلق التحديثات.'], ['سجل تغييرات API', 'ما الجديد.'], ['تحديث أمني', 'تعزيزات الربع الرابع.']] },
    kw: 'تقنية tech technology saas software برمجيات startup ستارتب ai ذكاء اصطناعي سحابة cloud' });
  pack('services', { icon: '🧰', n: { en: 'Services', ar: 'خدمات' }, pal: [['#ea580c', '#0ea5e9', 'modern', 'light'], ['#0d9488', '#6366f1', 'minimal', 'light'], ['#334155', '#f59e0b', 'bold', 'light']],
    en: { name: 'FixIt Pro', h: 'Reliable home services, booked in minutes', sub: 'Licensed professionals, clear prices and a satisfaction guarantee.', cta: 'Request a quote', feat: [['⏱️', 'On time', 'We arrive when we say.'], ['✅', 'Guaranteed', '30 day work guarantee.'], ['💲', 'Clear prices', 'No hidden fees.'], ['🧑‍🔧', 'Vetted pros', 'Background checked.']], prods: [['🔧', 'Plumbing', '40', 'Leaks, pipes, heaters.'], ['💡', 'Electrical', '45', 'Wiring and lighting.'], ['🧹', 'Cleaning', '35', 'Homes and offices.'], ['🎨', 'Painting', '60', 'Rooms and exteriors.'], ['❄️', 'AC repair', '50', 'Service and install.'], ['🪑', 'Furniture assembly', '30', 'Fast and tidy.']], about: 'We built FixIt Pro to make home care simple: call once, get a trusted professional, pay fairly.', faq: [['How fast can you come?', 'Same day for urgent jobs.'], ['Do you give quotes?', 'Yes, free.'], ['Are you insured?', 'Fully insured.']], blog: [['Prevent leaks', 'Simple checks.'], ['Save on cooling', 'Maintenance tips.'], ['Safe wiring', 'Warning signs.']] },
    ar: { name: 'فيكس إت برو', h: 'خدمات منزلية موثوقة، تُحجز في دقائق', sub: 'فنيون مرخصون وأسعار واضحة وضمان رضا.', cta: 'اطلب عرض سعر', feat: [['⏱️', 'في الموعد', 'نصل عندما نعدك.'], ['✅', 'مضمون', 'ضمان ٣٠ يومًا على العمل.'], ['💲', 'أسعار واضحة', 'بدون رسوم خفية.'], ['🧑‍🔧', 'فنيون موثوقون', 'تم التحقق من خلفيتهم.']], prods: [['🔧', 'سباكة', '400', 'تسريبات وأنابيب وسخانات.'], ['💡', 'كهرباء', '450', 'أسلاك وإضاءة.'], ['🧹', 'تنظيف', '350', 'منازل ومكاتب.'], ['🎨', 'دهان', '600', 'غرف وواجهات.'], ['❄️', 'صيانة تكييف', '500', 'صيانة وتركيب.'], ['🪑', 'تركيب أثاث', '300', 'سريع ومرتب.']], about: 'أنشأنا فيكس إت برو لتبسيط العناية بالمنزل: اتصل مرة واحدة، واحصل على فني موثوق، وادفع بإنصاف.', faq: [['متى يمكنكم الحضور؟', 'في نفس اليوم للأعمال العاجلة.'], ['هل تقدمون عروض أسعار؟', 'نعم، مجانًا.'], ['هل أنتم مؤمّنون؟', 'تأمين كامل.']], blog: [['امنع التسريبات', 'فحوصات بسيطة.'], ['وفّر في التبريد', 'نصائح صيانة.'], ['أسلاك آمنة', 'علامات تحذير.']] },
    kw: 'خدمات services صيانة repair cleaning تنظيف سباكة plumber كهرباء handyman خدمة منزلية' });
  pack('marketing', { icon: '📣', n: { en: 'Marketing landing', ar: 'تسويق' }, pal: [['#f97316', '#ec4899', 'bold', 'light'], ['#2563eb', '#8b5cf6', 'modern', 'light'], ['#10b981', '#3b82f6', 'glass', 'dark']], cur: { en: '$', ar: '$' },
    en: { name: 'Growly', h: 'Turn visitors into customers', sub: 'Landing pages, email and ads that work together to grow your business.', cta: 'Get a free audit', feat: [['🎯', 'Targeted ads', 'Reach the right people.'], ['✉️', 'Email flows', 'Automations that sell.'], ['🧪', 'A/B testing', 'Improve every week.'], ['📊', 'Clear reports', 'Know your numbers.']], prods: [], about: 'Growly is a small team of marketers who believe in clear offers, honest numbers and steady growth.', faq: [['How fast will I see results?', 'Most clients see lift in 30 days.'], ['Do you lock me into a contract?', 'No, monthly.'], ['What do you need from me?', 'Access and a kickoff call.']], blog: [['Write a headline that sells', 'Five formulas.'], ['Email subject lines', 'What gets opened.'], ['Ad budgets', 'Where to start.']] },
    ar: { name: 'جروولي', h: 'حوّل الزوار إلى عملاء', sub: 'صفحات هبوط وبريد وإعلانات تعمل معًا لتنمية أعمالك.', cta: 'احصل على تدقيق مجاني', feat: [['🎯', 'إعلانات مستهدفة', 'صل للأشخاص المناسبين.'], ['✉️', 'رسائل بريد آلية', 'أتمتة تبيع.'], ['🧪', 'اختبار A/B', 'تحسن كل أسبوع.'], ['📊', 'تقارير واضحة', 'اعرف أرقامك.']], prods: [], about: 'جروولي فريق صغير من المسوقين يؤمن بالعروض الواضحة والأرقام الصادقة والنمو المستمر.', faq: [['متى أرى النتائج؟', 'معظم العملاء يرون تحسنًا خلال ٣٠ يومًا.'], ['هل هناك عقد ملزم؟', 'لا، شهريًا.'], ['ماذا تحتاجون مني؟', 'صلاحيات ومكالمة بداية.']], blog: [['اكتب عنوانًا يبيع', 'خمس صيغ.'], ['عناوين البريد', 'ما الذي يُفتح.'], ['ميزانية الإعلانات', 'من أين تبدأ.']] },
    kw: 'تسويق marketing landing هبوط حملة campaign seo إعلانات ads دعاية' });
  pack('games', { icon: '🎮', n: { en: 'Gaming', ar: 'ألعاب' }, pal: [['#8b5cf6', '#22d3ee', 'glass', 'dark'], ['#ef4444', '#facc15', 'bold', 'dark'], ['#22c55e', '#06b6d4', 'modern', 'dark']],
    en: { name: 'PixelRush', h: 'Play together. Win together.', sub: 'Fast, friendly games and a community that never sleeps.', cta: 'Play now', feat: [['🕹️', 'Instant play', 'No downloads needed.'], ['🏆', 'Leaderboards', 'Climb the ranks.'], ['👥', 'Co-op', 'Team up with friends.'], ['🎁', 'Daily rewards', 'Log in and win.']], prods: [['🚀', 'Star Dash', 'Free', 'Dodge, dash, survive.'], ['🧩', 'Block Quest', 'Free', 'Puzzle adventures.'], ['⚔️', 'Realm Arena', 'Free', 'Real time battles.'], ['🏎️', 'Turbo Lap', 'Free', 'Arcade racing.']], about: 'We are a small indie studio making games that are easy to start and hard to put down.', faq: [['Is it free?', 'Yes, all games are free.'], ['Which devices?', 'Phone, tablet and desktop.'], ['How do I report a bug?', 'Use the contact form.']], blog: [['Patch notes', 'What changed.'], ['Dev diary', 'Behind the scenes.'], ['Tournament winners', 'Congrats!']] },
    ar: { name: 'بيكسل رش', h: 'العب معًا. افز معًا.', sub: 'ألعاب سريعة وودودة ومجتمع لا ينام.', cta: 'العب الآن', feat: [['🕹️', 'لعب فوري', 'بدون تحميل.'], ['🏆', 'لوحات المتصدرين', 'اصعد في الترتيب.'], ['👥', 'لعب جماعي', 'كوّن فريقًا مع أصدقائك.'], ['🎁', 'مكافآت يومية', 'سجل الدخول واربح.']], prods: [['🚀', 'ستار داش', 'مجاني', 'تفادَ وانطلق وابقَ حيًا.'], ['🧩', 'بلوك كويست', 'مجاني', 'مغامرات ألغاز.'], ['⚔️', 'ريلم أرينا', 'مجاني', 'معارك مباشرة.'], ['🏎️', 'تيربو لاب', 'مجاني', 'سباقات أركيد.']], about: 'نحن استوديو مستقل صغير نصنع ألعابًا سهلة البدء وصعبة التوقف.', faq: [['هل هي مجانية؟', 'نعم، كل الألعاب مجانية.'], ['على أي أجهزة؟', 'الهاتف واللوحي والكمبيوتر.'], ['كيف أبلغ عن خطأ؟', 'استخدم نموذج التواصل.']], blog: [['ملاحظات التحديث', 'ما الذي تغيّر.'], ['يوميات التطوير', 'خلف الكواليس.'], ['فائزو البطولة', 'مبروك!']] },
    kw: 'ألعاب games game gaming لعبة esports جيمنج' });
  pack('app', { icon: '📱', n: { en: 'App showcase', ar: 'تطبيق' }, pal: [['#06b6d4', '#8b5cf6', 'glass', 'light'], ['#f43f5e', '#f59e0b', 'modern', 'light'], ['#4f46e5', '#10b981', 'minimal', 'dark']], cur: { en: '$', ar: '$' },
    en: { name: 'Taskly', h: 'Your day, finally organized', sub: 'A simple app to plan tasks, build habits and get more done.', cta: 'Download the app', feat: [['✅', 'Smart lists', 'Organize without effort.'], ['⏰', 'Reminders', 'Never miss a thing.'], ['🔄', 'Sync everywhere', 'Phone, tablet and web.'], ['🌙', 'Dark mode', 'Easy on the eyes.']], prods: [], about: 'Taskly was built by two friends who wanted a calm to do app. It is fast, private and beautifully simple.', faq: [['Is Taskly free?', 'The core app is free.'], ['Does it work offline?', 'Yes, it syncs later.'], ['Is my data private?', 'Yes, end to end encrypted.']], blog: [['Version 2.0', 'What is new.'], ['Build a morning routine', 'Tips.'], ['Roadmap', 'What is next.']] },
    ar: { name: 'تاسكلي', h: 'يومك، منظم أخيرًا', sub: 'تطبيق بسيط لتخطيط المهام وبناء العادات وإنجاز المزيد.', cta: 'حمّل التطبيق', feat: [['✅', 'قوائم ذكية', 'نظّم دون عناء.'], ['⏰', 'تذكيرات', 'لا يفوتك شيء.'], ['🔄', 'مزامنة في كل مكان', 'الهاتف واللوحي والويب.'], ['🌙', 'الوضع الداكن', 'مريح للعين.']], prods: [], about: 'بنى تاسكلي صديقان أرادا تطبيق مهام هادئ. سريع وخاص وبسيط بشكل جميل.', faq: [['هل تاسكلي مجاني؟', 'التطبيق الأساسي مجاني.'], ['هل يعمل بدون إنترنت؟', 'نعم ويزامن لاحقًا.'], ['هل بياناتي خاصة؟', 'نعم، تشفير من طرف لطرف.']], blog: [['الإصدار ٢٫٠', 'ما الجديد.'], ['ابنِ روتينًا صباحيًا', 'نصائح.'], ['خارطة الطريق', 'ما التالي.']] },
    kw: 'تطبيق app application mobile موبايل ios android' });
  pack('news', { icon: '📰', n: { en: 'News', ar: 'أخبار' }, pal: [['#dc2626', '#1d4ed8', 'bold', 'light'], ['#111827', '#ef4444', 'minimal', 'light'], ['#0369a1', '#f59e0b', 'modern', 'dark']],
    en: { name: 'Daily Pulse', h: 'The news that matters, without the noise', sub: 'Reporting on business, technology and culture, updated all day.', cta: 'Read top stories', feat: [['🌍', 'World', 'What is happening now.'], ['💼', 'Business', 'Markets and companies.'], ['🔬', 'Science', 'Discoveries explained.'], ['⚽', 'Sport', 'Scores and stories.']], prods: [], about: 'Daily Pulse is an independent newsroom. We check facts twice and publish corrections openly.', faq: [['How do I send a tip?', 'Use the contact page.'], ['Do you have an app?', 'Not yet.'], ['How do I advertise?', 'Contact our sales team.']], blog: [['Markets open higher', 'Stocks rise on strong earnings.'], ['New science center opens', 'A hub for local research.'], ['City unveils transit plan', 'Three new lines proposed.'], ['Local team wins final', 'A thrilling night.']] },
    ar: { name: 'نبض اليوم', h: 'الأخبار المهمة، بلا ضجيج', sub: 'تقارير عن الأعمال والتقنية والثقافة، تُحدّث طوال اليوم.', cta: 'اقرأ أهم الأخبار', feat: [['🌍', 'العالم', 'ما يحدث الآن.'], ['💼', 'الأعمال', 'الأسواق والشركات.'], ['🔬', 'العلوم', 'اكتشافات مبسطة.'], ['⚽', 'الرياضة', 'نتائج وقصص.']], prods: [], about: 'نبض اليوم غرفة أخبار مستقلة. نتحقق من المعلومات مرتين وننشر التصحيحات علنًا.', faq: [['كيف أرسل خبرًا؟', 'استخدم صفحة التواصل.'], ['هل لديكم تطبيق؟', 'ليس بعد.'], ['كيف أعلن لديكم؟', 'تواصل مع فريق المبيعات.']], blog: [['الأسواق تفتح مرتفعة', 'الأسهم ترتفع بعد أرباح قوية.'], ['افتتاح مركز علمي جديد', 'مركز للبحث المحلي.'], ['المدينة تكشف خطة النقل', 'اقتراح ثلاثة خطوط جديدة.'], ['الفريق المحلي يفوز بالنهائي', 'ليلة مثيرة.']] },
    kw: 'أخبار news صحيفة newspaper magazine مجلة إعلام media' });
  pack('creative', { icon: '🎨', n: { en: 'Creative studio', ar: 'استوديو إبداعي' }, pal: [['#db2777', '#f59e0b', 'bold', 'light'], ['#0f172a', '#a78bfa', 'glass', 'dark'], ['#14b8a6', '#f43f5e', 'elegant', 'light']],
    en: { name: 'Studio Lumen', h: 'We make brands people remember', sub: 'A creative studio for identity, photography and motion.', cta: 'View our work', feat: [['🖌️', 'Branding', 'Identity systems.'], ['📷', 'Photography', 'Products and people.'], ['🎬', 'Motion', 'Short films and ads.'], ['🌐', 'Web', 'Sites with character.']], prods: [['🌈', 'Aurora rebrand', '', 'Identity for a coffee roaster.'], ['📸', 'Lookbook 26', '', 'Fashion campaign.'], ['🎞️', 'City in motion', '', 'Brand film.']], about: 'Studio Lumen is a team of designers, photographers and directors who love turning ideas into images.', faq: [['How do we begin?', 'A call, then a proposal.'], ['Do you work remotely?', 'Yes, worldwide.'], ['Timeline?', 'Most projects take 4 to 8 weeks.']], blog: [['Color in branding', 'How to choose.'], ['Behind the shoot', 'A day on set.'], ['Typography tips', 'Pairing fonts.']] },
    ar: { name: 'استوديو لومن', h: 'نصنع علامات تجارية لا تُنسى', sub: 'استوديو إبداعي للهوية والتصوير والموشن.', cta: 'شاهد أعمالنا', feat: [['🖌️', 'العلامات التجارية', 'أنظمة هوية.'], ['📷', 'التصوير', 'منتجات وأشخاص.'], ['🎬', 'الموشن', 'أفلام قصيرة وإعلانات.'], ['🌐', 'الويب', 'مواقع بشخصية.']], prods: [['🌈', 'هوية أورورا', '', 'هوية لمحمصة قهوة.'], ['📸', 'لوك بوك ٢٦', '', 'حملة أزياء.'], ['🎞️', 'المدينة تتحرك', '', 'فيلم علامة تجارية.']], about: 'استوديو لومن فريق من المصممين والمصورين والمخرجين يحبون تحويل الأفكار إلى صور.', faq: [['كيف نبدأ؟', 'مكالمة ثم عرض.'], ['هل تعملون عن بعد؟', 'نعم، حول العالم.'], ['الجدول الزمني؟', 'معظم المشاريع ٤ إلى ٨ أسابيع.']], blog: [['اللون في الهوية', 'كيف تختار.'], ['خلف التصوير', 'يوم في الموقع.'], ['نصائح الخطوط', 'الجمع بين الخطوط.']] },
    kw: 'إبداعي creative studio استوديو تصميم design photography تصوير فن art' });
  pack('dashboard', { icon: '📈', n: { en: 'Dashboard / admin', ar: 'لوحة تحكم' }, pal: [['#4f46e5', '#06b6d4', 'modern', 'light'], ['#0ea5e9', '#22c55e', 'glass', 'dark'], ['#16a34a', '#eab308', 'minimal', 'light']], cur: { en: '$', ar: '$' },
    en: { name: 'Pulse Admin', h: 'Everything about your business, in one place', sub: 'Track sales, orders and customers with a clean, fast dashboard.', cta: 'Open dashboard', feat: [['📊', 'Live metrics', 'Numbers that update.'], ['🔍', 'Search and sort', 'Find anything fast.'], ['🔔', 'Alerts', 'Know when it matters.'], ['👥', 'Team access', 'Share with your team.']], prods: [], about: 'Pulse Admin is a simple back office for small teams.', faq: [['Can I add users?', 'Yes, from the login page.'], ['Is the data real?', 'Sample data until you connect yours.'], ['Can I export?', 'Download the project and extend it.']], blog: [] },
    ar: { name: 'لوحة نبض', h: 'كل ما يخص عملك في مكان واحد', sub: 'تابع المبيعات والطلبات والعملاء بلوحة نظيفة وسريعة.', cta: 'افتح اللوحة', feat: [['📊', 'مؤشرات مباشرة', 'أرقام تتحدث.'], ['🔍', 'بحث وترتيب', 'اعثر على أي شيء بسرعة.'], ['🔔', 'تنبيهات', 'اعرف عندما يهم.'], ['👥', 'وصول للفريق', 'شارك مع فريقك.']], prods: [], about: 'لوحة نبض مكتب خلفي بسيط للفرق الصغيرة.', faq: [['هل يمكنني إضافة مستخدمين؟', 'نعم، من صفحة الدخول.'], ['هل البيانات حقيقية؟', 'بيانات تجريبية حتى تربط بياناتك.'], ['هل يمكن التصدير؟', 'نزّل المشروع وطوّره.']], blog: [] },
    kw: 'لوحة تحكم dashboard admin إدارة panel analytics تحليلات crm' });
  Object.keys(P).forEach(function (k) { P[k].kw.toLowerCase().split(/\s+/).forEach(function (w) { if (w) KW[w] = KW[w] || k; }); });

  AWC.detectKind = function (text) {
    text = String(text || '').toLowerCase();
    var score = {}, best = null, bs = 0;
    Object.keys(KW).forEach(function (w) { if (text.indexOf(w) >= 0) { var k = KW[w]; score[k] = (score[k] || 0) + w.length; if (score[k] > bs) { bs = score[k]; best = k; } } });
    return best || 'company';
  };
  var COLORS = [['أزرق', 'blue', '#2563eb', '#0ea5e9'], ['أحمر', 'red', '#dc2626', '#f97316'], ['أخضر', 'green', '#16a34a', '#84cc16'], ['بنفسجي', 'purple', '#7c3aed', '#ec4899'], ['برتقالي', 'orange', '#ea580c', '#f59e0b'], ['وردي', 'pink', '#db2777', '#f472b6'], ['أصفر', 'yellow', '#ca8a04', '#f59e0b'], ['ذهبي', 'gold', '#b45309', '#fbbf24'], ['أسود', 'black', '#111827', '#6366f1'], ['رمادي', 'gray', '#475569', '#94a3b8'], ['تركواز', 'teal', '#0d9488', '#38bdf8'], ['سماوي', 'cyan', '#0891b2', '#22d3ee']];
  AWC.detectColors = function (text) {
    text = String(text || '').toLowerCase(); var found = [];
    COLORS.forEach(function (c) { var i = Math.min.apply(null, [text.indexOf(c[0]), text.indexOf(c[1])].map(function (v) { return v < 0 ? 1e9 : v; })); if (i < 1e9) found.push({ i: i, c: c }); });
    found.sort(function (a, b) { return a.i - b.i; });
    if (!found.length) return null;
    var p = found[0].c[2], a = found[1] ? found[1].c[2] : found[0].c[3];
    if (found[0].c[1] === 'black' && found[1]) { p = found[1].c[2]; a = '#111827'; }
    return { primary: p, accent: a, dark: /black|dark|أسود|داكن/.test(text) && !found[1] };
  };
  AWC.detectName = function (text) {
    var m = String(text || '').match(/["“«]([^"”»]{2,40})["”»]/) || String(text || '').match(/(?:اسمه|اسمها|اسم الموقع|باسم|named|called)\s+([^\s,.،]+(?:\s[^\s,.،]+)?)/i);
    return m ? m[1].trim() : '';
  };
  var VARIANT_NAMES = [{ en: 'Aurora', ar: 'أورورا' }, { en: 'Midnight', ar: 'منتصف الليل' }, { en: 'Horizon', ar: 'الأفق' }];

  function sec(type, lang, props) { return AWC.newSection(type, lang, props); }
  function featItems(a) { return a.map(function (x) { return { icon: x[0], title: x[1], text: x[2] }; }); }
  function prodItems(a, imgSeed) { return a.map(function (x, i) { return { icon: x[0], name: x[1], price: x[2], desc: x[3] }; }); }
  AWC.legacyDefaults = null;
  // spec: {kind, lang, name, variant(0..2), palette:{primary,accent}, style, font, mode, over:{...copy overrides}}
  AWC.buildSite = function (spec) {
    var kind = spec.kind && P[spec.kind] ? spec.kind : 'company', pk = P[kind], lang = spec.lang === 'ar' ? 'ar' : 'en', d = pk[lang], o = spec.over || {};
    var v = pk.pal[(spec.variant || 0) % pk.pal.length];
    var name = spec.name || o.name || d.name;
    var pr = AWC.blankProject(name, lang); pr.type = kind;
    pr.theme.primary = (spec.palette && spec.palette.primary) || v[0]; pr.theme.accent = (spec.palette && spec.palette.accent) || v[1];
    pr.theme.style = spec.style || v[2]; pr.theme.mode = spec.mode || v[3];
    if (spec.font && AWC.FONTS[spec.font]) pr.theme.font = spec.font; else pr.theme.font = lang === 'ar' ? (pr.theme.style === 'elegant' ? 'almarai' : 'cairo') : (pr.theme.style === 'elegant' ? 'playfair' : (pr.theme.style === 'bold' ? 'poppins' : 'inter'));
    if (pr.theme.style === 'elegant' && lang === 'en') pr.theme.font = 'inter';
    pr.theme.radius = pr.theme.style === 'bold' ? 8 : pr.theme.style === 'elegant' ? 6 : pr.theme.style === 'minimal' ? 12 : 18;
    if (pk.cur) pr.currency = pk.cur[lang];
    var W = lang === 'ar';
    var hero = o.hero || {}, feat = (o.features && o.features.length ? o.features : null), prods = (o.products && o.products.length ? o.products : null), isStore = kind === 'store';
    var heroSec = function (variant) { return sec('hero', lang, { eyebrow: hero.eyebrow || '', title: hero.title || d.h, sub: hero.sub || d.sub, cta1: { label: hero.cta || d.cta, href: hasProducts ? 'products.html' : 'contact.html' }, cta2: { label: W ? 'تواصل معنا' : 'Contact us', href: 'contact.html' }, img: 'art:' + kind, variant: variant || (pr.theme.style === 'minimal' ? 'center' : 'split') }); };
    var prodList = prods ? prods.map(function (x) { return { icon: x.icon || '✨', name: x.name || x.title, price: x.price == null ? '' : String(x.price), desc: x.desc || x.text || '' }; }) : prodItems(d.prods);
    var hasProducts = prodList.length > 0;
    var featList = feat ? feat.map(function (x) { return { icon: x.icon || '✨', title: x.title || x.name, text: x.text || x.desc || '' }; }) : featItems(d.feat);
    var aboutText = o.about || d.about;
    var testi = (o.testimonials && o.testimonials.length ? o.testimonials : null) || [{ name: W ? 'سارة أحمد' : 'Sara Ahmed', role: W ? 'عميلة' : 'Client', text: W ? 'تجربة رائعة من البداية للنهاية. أنصح بهم.' : 'A great experience from start to finish. Highly recommended.' }, { name: W ? 'محمد علي' : 'Mohamed Ali', role: W ? 'عميل' : 'Client', text: W ? 'احترافية وسرعة وجودة عالية.' : 'Professional, fast and high quality.' }, { name: W ? 'ليلى حسن' : 'Laila Hassan', role: W ? 'عميلة' : 'Client', text: W ? 'تجاوزوا توقعاتي بكل المقاييس.' : 'They exceeded my expectations.' }];
    var faqList = (o.faq && o.faq.length ? o.faq : d.faq).map(function (x) { return { q: x.q || x[0], a: x.a || x[1] }; });
    var blogList = (o.blog && o.blog.length ? o.blog : d.blog).map(function (x, i) { return { img: 'art:blog' + i, date: '2026-11-' + (20 - i * 4 > 9 ? 20 - i * 4 : '0' + Math.max(1, 20 - i * 4)), title: x.title || x[0], excerpt: x.excerpt || x[1], href: 'post.html' }; });
    var phone = o.phone || '+20 100 000 0000', email = o.email || '';
    var pg = function (title, slug, sections, home) { return { id: AWC.uid('pg_'), title: title, slug: slug, home: !!home, nav: true, seo: { title: '', desc: '' }, sections: sections.filter(Boolean) }; };
    var contactSec = function () { return sec('contact', lang, { title: W ? 'تواصل معنا' : 'Get in touch', sub: o.contactSub || (W ? 'اكتب لنا وسنرد عليك في أقرب وقت.' : 'Write to us and we will reply soon.'), email: email, phone: phone, address: o.address || (W ? 'القاهرة، مصر' : 'Cairo, Egypt') }); };
    var featSec = function (bg) { return sec('features', lang, { title: W ? 'لماذا نحن؟' : 'Why choose us', sub: '', items: featList, bg: bg || 'default' }); };
    var aboutSec = function (bg) { return sec('about', lang, { title: W ? 'من نحن' : 'About us', text: aboutText, bullets: featList.slice(0, 3).map(function (x) { return x.title; }), img: 'art:about' + kind, bg: bg || 'default' }); };
    var testiSec = function () { return sec('testimonials', lang, { title: W ? 'آراء العملاء' : 'What clients say', items: testi.slice(0, 3), bg: 'alt' }); };
    var faqSec = function () { return sec('faq', lang, { title: W ? 'أسئلة شائعة' : 'Frequently asked questions', items: faqList }); };
    var ctaSec = function () { return sec('cta', lang, { title: o.ctaTitle || (W ? 'جاهز للبدء؟' : 'Ready to get started?'), sub: o.ctaSub || (W ? 'تواصل معنا اليوم ودعنا نساعدك.' : 'Reach out today and let us help.'), button: { label: hero.cta || d.cta, href: 'contact.html' }, bg: 'primary' }); };
    var statsSec = function () { return sec('stats', lang, { items: o.stats || [{ value: '10K+', label: W ? 'عميل' : 'Clients' }, { value: '99%', label: W ? 'رضا' : 'Satisfaction' }, { value: '24/7', label: W ? 'دعم' : 'Support' }, { value: '12', label: W ? 'سنة خبرة' : 'Years' }], bg: 'primary' }); };
    var teamSec = function () { return sec('team', lang, { title: W ? 'فريقنا' : 'Meet the team', items: o.team || [{ icon: '👩‍💼', name: W ? 'منى سالم' : 'Mona Salem', role: W ? 'المدير التنفيذي' : 'CEO' }, { icon: '👨‍💻', name: W ? 'كريم عادل' : 'Karim Adel', role: W ? 'مدير التقنية' : 'CTO' }, { icon: '👩‍🎨', name: W ? 'ليلى نبيل' : 'Laila Nabil', role: W ? 'مديرة التصميم' : 'Design lead' }, { icon: '🧑‍🔧', name: W ? 'يوسف مراد' : 'Youssef Murad', role: W ? 'العمليات' : 'Operations' }] }); };
    var priceSec = function () { var cu = pk.cur ? pk.cur[lang] : '$'; return sec('pricing', lang, { title: W ? 'الأسعار' : 'Pricing', sub: W ? 'خطط بسيطة وواضحة.' : 'Simple, clear plans.', items: o.pricing || [{ name: W ? 'أساسي' : 'Starter', price: cu + '0', period: W ? '/شهر' : '/mo', features: W ? 'ميزة أساسية\nدعم عبر البريد' : 'Core features\nEmail support', cta: W ? 'ابدأ مجانًا' : 'Start free' }, { name: W ? 'احترافي' : 'Pro', price: cu + '19', period: W ? '/شهر' : '/mo', features: W ? 'كل الأساسي\nتقارير متقدمة\nدعم أولوية' : 'Everything in Starter\nAdvanced reports\nPriority support', highlight: true, cta: W ? 'اشترك' : 'Subscribe' }, { name: W ? 'شركات' : 'Business', price: cu + '49', period: W ? '/شهر' : '/mo', features: W ? 'كل الاحترافي\nمستخدمون غير محدودين\nمدير حساب' : 'Everything in Pro\nUnlimited users\nAccount manager', cta: W ? 'تواصل' : 'Contact us' }] }); };
    var prodSec = function (title, cart, variant, limit) { return sec('products', lang, { title: title, sub: '', variant: variant || 'grid', cart: !!cart, items: limit ? prodList.slice(0, limit) : prodList }); };
    var blogSec = function (title, limit) { return sec('blog', lang, { title: title, items: limit ? blogList.slice(0, limit) : blogList }); };
    var news = function () { return sec('newsletter', lang, { email: email }); };
    var pages = [];
    var pTitle = { home: W ? 'الرئيسية' : 'Home', about: W ? 'من نحن' : 'About', contact: W ? 'تواصل معنا' : 'Contact', services: W ? 'خدماتنا' : 'Services', products: W ? 'المنتجات' : 'Products', blog: W ? 'المدونة' : 'Blog', login: W ? 'تسجيل الدخول' : 'Log in', dash: W ? 'لوحة التحكم' : 'Dashboard', menu: W ? 'القائمة' : 'Menu', gallery: W ? 'المعرض' : 'Gallery', pricing: W ? 'الأسعار' : 'Pricing', faq: W ? 'الأسئلة' : 'FAQ', work: W ? 'أعمالي' : 'Work', courses: W ? 'الدورات' : 'Courses', listings: W ? 'العقارات' : 'Listings', games: W ? 'الألعاب' : 'Games', features: W ? 'المميزات' : 'Features', post: W ? 'مقال' : 'Post' };
    var aboutP = function () { return pg(pTitle.about, 'about', [sec('about', lang, { title: W ? 'قصتنا' : 'Our story', text: aboutText, bullets: featList.map(function (x) { return x.title; }), img: 'art:story' + kind }), statsSec(), teamSec(), ctaSec()]); };
    var contactP = function () { return pg(pTitle.contact, 'contact', [contactSec(), faqSec()]); };
    var loginP = function () { return pg(pTitle.login, 'login', [sec('login', lang, { title: W ? 'أهلاً بك' : 'Welcome back', mode: 'login', redirect: 'dashboard.html' })]); };
    var dashP = function () { return pg(pTitle.dash, 'dashboard', [sec('dashboard', lang, {})]); };
    var postP = function () { var b = blogList[0] || { title: d.name, excerpt: aboutText }; return pg(pTitle.post, 'post', [sec('article', lang, { date: '2026-11-20', title: b.title, img: 'art:post', body: (b.excerpt || '') + '\n\n' + aboutText + '\n\n' + (featList[0] ? featList[0].title + ': ' + featList[0].text : '') })]); };
    switch (kind) {
      case 'store': pages = [pg(pTitle.home, 'index', [heroSec(), featSec('alt'), prodSec(W ? 'الأكثر مبيعًا' : 'Best sellers', true, 'grid', 3), testiSec(), news()], true), pg(pTitle.products, 'products', [prodSec(W ? 'كل المنتجات' : 'All products', true)]), aboutP(), contactP(), loginP(), dashP()]; break;
      case 'company': pages = [pg(pTitle.home, 'index', [heroSec(), featSec('alt'), statsSec(), testiSec(), ctaSec()], true), aboutP(), pg(pTitle.services, 'services', [prodSec(W ? 'خدماتنا' : 'What we do', false, 'grid'), priceSec(), faqSec()]), contactP()]; break;
      case 'restaurant': pages = [pg(pTitle.home, 'index', [heroSec(), featSec('alt'), prodSec(W ? 'أطباق مميزة' : 'Signature dishes', false, 'grid', 3), testiSec(), ctaSec()], true), pg(pTitle.menu, 'menu', [prodSec(W ? 'قائمة الطعام' : 'Our menu', false, 'list')]), pg(pTitle.gallery, 'gallery', [sec('gallery', lang, { title: pTitle.gallery })]), contactP()]; break;
      case 'realestate': pages = [pg(pTitle.home, 'index', [heroSec(), featSec('alt'), prodSec(W ? 'عقارات مميزة' : 'Featured listings', false, 'grid', 3), statsSec(), ctaSec()], true), pg(pTitle.listings, 'listings', [prodSec(W ? 'كل العقارات' : 'All listings', false)]), aboutP(), contactP()]; break;
      case 'education': pages = [pg(pTitle.home, 'index', [heroSec(), featSec('alt'), prodSec(W ? 'الدورات الأكثر طلبًا' : 'Popular courses', false, 'grid', 3), statsSec(), testiSec(), ctaSec()], true), pg(pTitle.courses, 'courses', [prodSec(W ? 'كل الدورات' : 'All courses', false), priceSec()]), pg(pTitle.faq, 'faq', [faqSec()]), contactP(), loginP(), dashP()]; break;
      case 'portfolio': pages = [pg(pTitle.home, 'index', [heroSec('center'), prodSec(W ? 'أعمال مختارة' : 'Selected work', false, 'grid'), featSec('alt'), testiSec(), ctaSec()], true), pg(pTitle.work, 'work', [sec('gallery', lang, { title: pTitle.work, items: [1, 2, 3, 4, 5, 6].map(function (n) { return { img: 'art:work' + n, caption: (prodList[n - 1] && prodList[n - 1].name) || (W ? 'مشروع ' : 'Project ') + n }; }) })]), pg(pTitle.about, 'about', [aboutSec(), statsSec()]), contactP()]; break;
      case 'blog': pages = [pg(pTitle.home, 'index', [heroSec('center'), blogSec(W ? 'أحدث المقالات' : 'Latest posts'), news()], true), pg(pTitle.blog, 'blog', [blogSec(W ? 'كل المقالات' : 'All posts')]), postP(), pg(pTitle.about, 'about', [aboutSec()]), contactP()]; break;
      case 'tech': pages = [pg(pTitle.home, 'index', [heroSec(), featSec('alt'), statsSec(), testiSec(), ctaSec()], true), pg(pTitle.features, 'features', [featSec(), prodSec(W ? 'المنتجات' : 'Products', false)]), pg(pTitle.pricing, 'pricing', [priceSec(), faqSec()]), blogSec && pg(pTitle.blog, 'blog', [blogSec(W ? 'المدونة' : 'Blog')]), contactP()]; break;
      case 'services': pages = [pg(pTitle.home, 'index', [heroSec(), featSec('alt'), prodSec(W ? 'خدماتنا' : 'Our services', false, 'grid', 3), testiSec(), ctaSec()], true), pg(pTitle.services, 'services', [prodSec(W ? 'كل الخدمات' : 'All services', false), priceSec(), faqSec()]), aboutP(), contactP()]; break;
      case 'marketing': pages = [pg(pTitle.home, 'index', [heroSec(), featSec('alt'), statsSec(), testiSec(), priceSec(), faqSec(), ctaSec(), contactSec()], true)]; break;
      case 'games': pages = [pg(pTitle.home, 'index', [heroSec(), featSec('alt'), prodSec(W ? 'ألعابنا' : 'Our games', false, 'grid'), statsSec(), ctaSec()], true), pg(pTitle.games, 'games', [prodSec(W ? 'كل الألعاب' : 'All games', false)]), pg(pTitle.about, 'about', [aboutSec(), teamSec()]), contactP()]; break;
      case 'app': pages = [pg(pTitle.home, 'index', [heroSec(), featSec('alt'), statsSec(), testiSec(), priceSec(), ctaSec()], true), pg(pTitle.features, 'features', [featSec(), faqSec()]), pg(pTitle.pricing, 'pricing', [priceSec()]), contactP()]; break;
      case 'news': pages = [pg(pTitle.home, 'index', [heroSec('center'), blogSec(W ? 'أحدث الأخبار' : 'Top stories'), featSec('alt'), news()], true), pg(pTitle.blog, 'blog', [blogSec(W ? 'كل الأخبار' : 'All stories')]), postP(), pg(pTitle.about, 'about', [aboutSec()]), contactP()]; break;
      case 'creative': pages = [pg(pTitle.home, 'index', [heroSec(), prodSec(W ? 'أعمال مختارة' : 'Selected work', false, 'grid'), featSec('alt'), testiSec(), ctaSec()], true), pg(pTitle.work, 'work', [sec('gallery', lang, { title: pTitle.work })]), pg(pTitle.about, 'about', [aboutSec(), teamSec()]), contactP()]; break;
      case 'dashboard': pages = [pg(pTitle.home, 'index', [heroSec(), featSec('alt'), ctaSec()], true), loginP(), dashP(), contactP()]; break;
    }
    pages = pages.filter(Boolean);
    pr.pages = pages;
    var tgt = ['products', 'menu', 'listings', 'courses', 'services', 'games', 'work', 'blog', 'features'].map(function (sl) { return pages.filter(function (p) { return p.slug === sl; })[0]; }).filter(Boolean)[0];
    pages.forEach(function (p) { p.sections.forEach(function (s) { if (s.type === 'hero' && s.props.cta1) s.props.cta1.href = tgt ? AWC.pageHref(pr, tgt) : '#features'; }); });
    pr.header.cta = { label: kind === 'dashboard' ? pTitle.login : (W ? 'تواصل' : 'Contact'), href: kind === 'dashboard' ? 'login.html' : 'contact.html' };
    pr.header.logo = o.logo || pk.icon;
    pr.footer = { about: o.footerAbout || (W ? d.sub : d.sub), email: email, phone: phone, copy: '' };
    pr.seo.desc = (o.seoDesc || d.sub).slice(0, 155);
    pr.pages.forEach(function (p) { p.seo.desc = pr.seo.desc; });
    return pr;
  };
  // Template library: every industry x 3 style variants
  AWC.templates = function () {
    var out = [];
    Object.keys(P).forEach(function (k) { for (var v = 0; v < 3; v++) out.push({ id: k + '-' + v, kind: k, variant: v, name: { en: VARIANT_NAMES[v].en + ' ' + P[k].n.en, ar: P[k].n.ar + ' ' + VARIANT_NAMES[v].ar }, icon: P[k].icon, pal: P[k].pal[v] }); });
    return out;
  };
})();
