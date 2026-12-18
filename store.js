/* Pump · capa de datos: guarda en la hoja de Google a través de Apps Script.
   Imita la API mínima que usa app.js (doc / collection / where / orderBy / limit / onSnapshot / set / delete),
   trabaja con copia local (funciona sin cobertura) y sincroniza cada pocos segundos. */
(function(){
  const API = window.PUMP_API;
  const LS = 'pump.';
  const load = (k, d) => { try { const v = localStorage.getItem(LS + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) {} };

  let session = load('session', null);           // {uid, pin, name}
  let docs = load('docs', {});                    // ruta -> datos
  let since = load('since', 0);
  let queue = load('queue', []);                  // [{op, path, data}]
  let users = load('users', []);                  // [{uid, name}]
  const listeners = new Set();
  let loaded = Object.keys(docs).length > 0, loadedWait = [];
  const persist = () => { save('docs', docs); save('since', since); save('queue', queue); };
  const notify = () => { for (const l of [...listeners]) { try { l(); } catch (e) { console.error(e); } } };
  const markLoaded = () => { if (loaded) return; loaded = true; loadedWait.splice(0).forEach(f => f()); };
  const whenLoaded = () => loaded ? Promise.resolve() : new Promise(r => loadedWait.push(r));

  async function apiGet(params){
    const u = new URL(API); for (const k in params) u.searchParams.set(k, params[k]);
    const r = await fetch(u.toString(), {redirect: 'follow'}); return r.json();
  }
  async function apiPost(body){
    const r = await fetch(API, {method: 'POST', redirect: 'follow', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify(body)});
    return r.json();
  }

  /* ---------- sincronización ---------- */
  let pulling = null;
  async function pull(){
    if (!session) return; if (pulling) return pulling;
    pulling = (async () => {
      try {
        const r = await apiGet({a: 'all', uid: session.uid, pin: session.pin, since});
        if (!r.ok) { if (r.error === 'pin' || r.error === 'usuario') logout(true); return; }
        let ch = false;
        const pend = new Set(queue.map(q => q.path));
        for (const d of r.docs) {
          if (pend.has(d.p)) continue;                // tengo un cambio local más nuevo
          if (d.x) { if (d.p in docs) { delete docs[d.p]; ch = true; } }
          else if (JSON.stringify(docs[d.p]) !== JSON.stringify(d.d)) { docs[d.p] = d.d; ch = true; }
        }
        since = Math.max(0, r.now - 3000); persist(); markLoaded();
        if (ch) notify();
      } catch (e) { markLoaded(); }
      finally { pulling = null; }
    })();
    return pulling;
  }
  let pushing = false, pushTimer = null;
  async function push(){
    if (!session || pushing || !queue.length) return; pushing = true;
    const batch = queue.slice(0, 40);
    try {
      const r = await apiPost({uid: session.uid, pin: session.pin, ops: batch});
      if (r.ok) { queue = queue.slice(batch.length); persist(); }
      else throw new Error(r.error);
    } catch (e) { clearTimeout(pushTimer); pushTimer = setTimeout(push, 5000); }
    finally { pushing = false; if (queue.length) { clearTimeout(pushTimer); pushTimer = setTimeout(push, 300); } }
  }
  function write(op, path, data){
    queue = queue.filter(q => q.path !== path);
    queue.push(op === 'delete' ? {op, path} : {op, path, data});
    if (op === 'delete') delete docs[path]; else docs[path] = data;
    persist(); notify(); clearTimeout(pushTimer); pushTimer = setTimeout(push, 250);
    return Promise.resolve();
  }
  setInterval(() => { if (document.visibilityState === 'visible') { pull(); push(); } }, 15000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { pull(); push(); } });
  window.addEventListener('online', () => { push(); pull(); });

  /* ---------- API tipo Firestore ---------- */
  const clone = v => v == null ? v : JSON.parse(JSON.stringify(v));
  const snapDoc = path => ({id: path.split('/').pop(), exists: path in docs, data: () => clone(docs[path])});
  function membersDocs(){ return users.map(u => ({id: u.uid, exists: true, data: () => ({name: u.name})})); }
  function docRef(path){
    return {
      id: path.split('/').pop(), path,
      get: async () => { await whenLoaded(); return snapDoc(path); },
      set: (data) => write('set', path, clone(data)),
      delete: () => write('delete', path),
      onSnapshot(cb){ let last; const f = () => { const s = JSON.stringify(docs[path] ?? null); if (s === last) return; last = s; cb(snapDoc(path)); };
        listeners.add(f); whenLoaded().then(f); return () => listeners.delete(f); }
    };
  }
  function query(coll, filters = [], order = null, lim = 0){
    const run = () => {
      if (coll === 'members') return membersDocs();
      const pre = coll + '/'; let list = [];
      for (const p in docs) if (p.startsWith(pre) && p.indexOf('/', pre.length) < 0) list.push({p, d: docs[p]});
      for (const [f, op, v] of filters) list = list.filter(x => op === '==' ? x.d?.[f] === v : op === '!=' ? x.d?.[f] !== v : true);
      if (order) list.sort((a, b) => { const x = a.d?.[order.f], y = b.d?.[order.f]; return (x > y ? 1 : x < y ? -1 : 0) * (order.dir === 'desc' ? -1 : 1); });
      if (lim) list = list.slice(0, lim);
      return list.map(x => ({id: x.p.slice(pre.length), exists: true, data: () => clone(x.d)}));
    };
    return {
      where: (f, op, v) => query(coll, [...filters, [f, op, v]], order, lim),
      orderBy: (f, dir = 'asc') => query(coll, filters, {f, dir}, lim),
      limit: n => query(coll, filters, order, n),
      get: async () => { await whenLoaded(); const d = run(); return {docs: d, size: d.length, empty: !d.length}; },
      onSnapshot(cb){ let last; const f = () => { const d = run(); const s = JSON.stringify(d.map(x => [x.id, x.data()])); if (s === last) return; last = s; cb({docs: d, size: d.length, empty: !d.length}); };
        listeners.add(f); whenLoaded().then(f); return () => listeners.delete(f); }
    };
  }
  const db = {doc: docRef, collection: c => query(c)};

  /* ---------- entrar (elegir persona + PIN) ---------- */
  function logout(silent){
    if (!silent && !confirm('¿Salir de Pump en este móvil? Tus datos se quedan guardados.')) return;
    try { Object.keys(localStorage).filter(k => k.startsWith(LS) && k !== LS + 'users').forEach(k => localStorage.removeItem(k)); } catch (e) {}
    location.reload();
  }
  window.pumpLogout = () => logout(false);
  window.pumpSession = () => session;

  function loginScreen(){
    return new Promise(resolve => {
      const el = document.createElement('div'); el.id = 'login';
      el.innerHTML = `<div class="login-in"><div class="logo big"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#0E0F12" stroke-width="2.6" stroke-linecap="round"><path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12"/></svg></div>
        <h1>Pump</h1><p class="mut" id="lg-msg">¿Quién eres?</p><div id="lg-body" class="stack"><p class="mut small">Cargando…</p></div></div>`;
      document.body.appendChild(el);
      const body = el.querySelector('#lg-body'), msg = el.querySelector('#lg-msg');
      const showUsers = () => {
        msg.textContent = '¿Quién eres?';
        body.innerHTML = users.map(u => `<button class="btn sec big-user" data-uid="${u.uid}">${u.name}</button>`).join('') || '<p class="mut small">No hay usuarios en la hoja.</p>';
        body.querySelectorAll('[data-uid]').forEach(b => b.onclick = () => askPin(users.find(u => u.uid === b.dataset.uid)));
      };
      const askPin = (u) => {
        msg.textContent = u.hasPin ? `Hola, ${u.name}. Tu PIN:` : `Hola, ${u.name}. Crea un PIN de 4 cifras (lo usarás para entrar):`;
        body.innerHTML = `<input id="lg-pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off" placeholder="PIN" style="text-align:center;font-size:24px;letter-spacing:8px">
          <button class="btn" id="lg-go">Entrar</button><button class="btn sec" id="lg-back">Atrás</button><p class="small" id="lg-err" style="color:var(--red);min-height:20px"></p>`;
        const pin = body.querySelector('#lg-pin'), err = body.querySelector('#lg-err'); pin.focus();
        body.querySelector('#lg-back').onclick = showUsers;
        const go = async () => {
          const p = pin.value.trim(); if (!/^\d{4,8}$/.test(p)) { err.textContent = 'Pon 4 cifras (o más).'; return; }
          err.textContent = 'Entrando…';
          try {
            const r = await apiGet({a: 'all', uid: u.uid, pin: p, since: 0});
            if (!r.ok) { err.textContent = r.error === 'pin' ? 'PIN incorrecto.' : 'No se pudo entrar: ' + r.error; return; }
            session = {uid: u.uid, pin: p, name: u.name}; save('session', session);
            docs = {}; for (const d of r.docs) if (!d.x) docs[d.p] = d.d;
            since = Math.max(0, r.now - 3000); queue = []; persist(); markLoaded();
            el.remove(); resolve(session);
          } catch (e) { err.textContent = 'Sin conexión. Inténtalo otra vez.'; }
        };
        body.querySelector('#lg-go').onclick = go; pin.onkeydown = e => { if (e.key === 'Enter') go(); };
      };
      if (users.length) showUsers();
      apiGet({a: 'users'}).then(r => { if (r.ok) { users = r.users; save('users', users); showUsers(); } })
        .catch(() => { if (!users.length) body.innerHTML = '<p class="mut small">Sin conexión. Abre Pump con internet la primera vez.</p>'; });
    });
  }

  async function ensureSession(){
    if (session) {
      apiGet({a: 'users'}).then(r => { if (r.ok) { users = r.users; save('users', users); notify(); } }).catch(() => {});
      pull(); push(); return session;
    }
    return loginScreen();
  }
  let sessionP = null;
  const userApi = {
    id: async () => { await (sessionP ||= ensureSession()); return session.uid; },
    profiles: async (ids) => { const o = {}; for (const i of ids) { const u = users.find(x => x.uid === i); if (u) o[i] = {name: u.name}; } return o; }
  };
  window.claude = {use: async (what) => {
    if (what !== 'db' && what !== 'user') return null; // sin Claude: dictado y Claude no existen aquí
    if (!API) throw new Error('Falta la dirección del servidor (config.js)');
    if (what === 'db') { await (sessionP ||= ensureSession()); return db; }
    if (what === 'user') { await (sessionP ||= ensureSession()); return userApi; }
  }};
})();
