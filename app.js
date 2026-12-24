/* PactPay : écrans. */
const $ = id => document.getElementById(id), KEY = 'pactpay.v2';
const native = window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins : null;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = n => n + ' €', WEEK = [[1, 'L', 'lundi'], [2, 'M', 'mardi'], [3, 'M', 'mercredi'], [4, 'J', 'jeudi'], [5, 'V', 'vendredi'], [6, 'S', 'samedi'], [0, 'D', 'dimanche']];
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
let pacts = read(KEY, null) || Pact.migrate(read('pactpay.v1', []), Date.now());

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(pacts)); }
  catch { // mémoire pleine : les photos les plus anciennes partent d'abord, jamais les validations
    pacts.flatMap(p => Object.values(p.checks)).filter(c => c.photo).sort((a, b) => a.at - b.at).slice(0, 10).forEach(c => delete c.photo);
    localStorage.setItem(KEY, JSON.stringify(pacts));
  }
  remind(); render();
}
const dayName = (d, now = Date.now()) => d === Pact.iso(new Date(now)) ? 'aujourd\'hui' : d === Pact.iso(new Date(now + 864e5)) ? 'demain'
  : new Date(d + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const left = ms => { const m = Math.max(1, Math.floor(ms / 6e4)); return m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${Math.floor(m / 1440)} j`; };

/* La tirelire : les pièces dedans sont en jeu, celles par terre sont perdues */
const PIG = 'M58 112c0-34 34-58 78-58 14 0 27 2 38 7 8-8 19-12 31-11-3 8-4 15-2 22 12 9 20 20 23 33h12c5 0 8 3 8 8v24c0 5-3 8-8 8h-15c-6 10-14 18-24 24l-3 22c-1 4-4 7-8 7h-18c-4 0-7-3-8-7l-1-10c-8 1-18 1-26 0l-1 10c-1 4-4 7-8 7h-18c-4 0-7-3-8-7l-4-24C73 160 58 139 58 112Z';
function piggy(s) {
  const unit = s.risk + s.owed + s.pending > 150 ? 10 : 5, inside = Math.min(24, Math.ceil(s.risk / unit)), out = Math.min(7, Math.ceil((s.owed + s.pending) / unit));
  const coin = (x, y, i, c = '') => `<g class="coin ${c}" style="--i:${i}"><ellipse cx="${x}" cy="${y + 3}" rx="15" ry="7"/><ellipse class="top" cx="${x}" cy="${y}" rx="15" ry="7"/></g>`;
  const pile = Array.from({ length: inside }, (_, i) => { const col = i % 5, row = Math.floor(i / 5); return coin(94 + col * 25 + (row % 2) * 8, 160 - row * 15, i); }).join('');
  return `<svg class="pig" viewBox="0 0 280 212" role="img" aria-label="Tirelire : ${eur(s.risk)} en jeu, ${eur(s.owed + s.pending)} perdus">
    <defs><clipPath id="belly"><path d="${PIG}"/></clipPath></defs>
    <path d="M60 104c-18 2-26-10-20-20 5-8 17-5 15 4" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
    <path d="${PIG}" fill="#fff" fill-opacity=".16"/><g clip-path="url(#belly)">${pile}</g>
    <path d="${PIG}" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>
    <path d="M118 66c10-3 24-3 34 0" stroke="#fff" stroke-width="7" stroke-linecap="round"/><circle cx="206" cy="98" r="5" fill="#fff"/>
    ${out ? '<path d="m84 84 14 12-6 12 15 9" fill="none" stroke="#fff" stroke-width="3.5" stroke-linejoin="round"/>' : ''}
    ${Array.from({ length: out }, (_, i) => coin(20 + (i % 4) * 22 + (i > 3 ? 8 : 0), 204 - (i > 3 ? 12 : 0), i, 'gone')).join('')}</svg>`;
}

let lastPig = '';
function render() {
  const now = Date.now(), s = Pact.sums(pacts, now), lost = s.owed + s.pending, run = Pact.streak(pacts, now);
  const live = pacts.filter(p => Pact.next(p, now) || Pact.dates(p).some(d => Pact.status(p, d, now) === 'missed'));
  const key = [s.risk, lost].join();
  if (key !== lastPig) { $('pig').innerHTML = piggy(s); lastPig = key; }   // les pièces ne retombent que si la somme change
  $('sums').innerHTML = pacts.length ? `<div class="sum">${eur(s.risk)}</div><p>en jeu</p><div class="score"><span><b>${eur(s.saved)}</b> sauvés</span><span><b>${eur(lost)}</b> perdus</span><span><b>${run}</b> d'affilée</span></div>`
    : `<div class="sum small">Mets de l'argent en jeu</div><p>Tu tiens parole, tu gardes tout. Tu lâches, tu paies.</p>`;
  const due = Pact.due(pacts, now);
  $('due').innerHTML = due.length ? `<h2>À prouver</h2>${due.map(({ p, d, st, end }) => {
    const open = st === 'open', hot = open && end - now < 72e5;
    return `<div class="task${hot ? ' hot' : ''}"><div><strong>${esc(p.title)}</strong><span>${open ? `reste ${left(end - now)}` : `${dayName(d)}, avant ${p.time}`}</span></div><b>${eur(p.stake)}</b>
      <button data-prove="${p.id}" data-date="${d}"${open ? '' : ' disabled'}>${open ? { photo: 'Photo', place: 'J\'y suis', time: 'Debout' }[p.proof] : p.proof === 'time' ? '1 h avant' : 'Demain'}</button></div>`;
  }).join('')}` : '';
  $('pacts').innerHTML = (pacts.length ? '<h2>Mes engagements</h2>' : '') + [...live, ...pacts.filter(p => !live.includes(p))].map(p => {
    const ds = Pact.dates(p), st = ds.map(d => Pact.status(p, d, now)), gone = st.filter(x => x === 'owed' || x === 'missed').length * p.stake;
    const shown = ds.length > 14 ? Math.max(0, Math.min(ds.length - 14, st.findIndex(x => x === 'open' || x === 'later') - 7)) : 0;
    return `<button class="pact" data-open="${p.id}"><strong>${esc(p.title)}</strong><b class="${gone ? 'lost' : ''}">${gone ? '−' + eur(gone) : eur(p.stake)}</b>
      <span>${st.filter(x => x === 'done').length} sur ${ds.length}</span><span class="dots">${st.slice(shown, shown + 14).map(x => `<i class="${x}"></i>`).join('')}</span></button>`;
  }).join('');
}

/* Modèles : un toucher remplit tout le formulaire */
const MODELS = [['Me lever', 'me lever', 'time', '07:00', [1, 2, 3, 4, 5]], ['Salle de sport', 'aller à la salle', 'photo', '20:00', [1, 3, 5]], ['Réviser', 'réviser une heure', 'photo', '21:00', [1, 2, 3, 4, 0]], ['Lire', 'lire dix pages', 'photo', '22:30', [0, 1, 2, 3, 4, 5, 6]], ['Aller en cours', 'être en cours', 'place', '08:15', [1, 2, 3, 4, 5]], ['Marcher', 'sortir marcher', 'photo', '19:00', [0, 1, 2, 3, 4, 5, 6]]];
$('models').innerHTML = MODELS.map(([l], i) => `<button type="button" data-model="${i}">${l}</button>`).join('');
function useModel([, title, proof, time, days]) {
  $('title').value = title; $('time').value = time;
  document.querySelector(`[name=proof][value=${proof}]`).checked = true;
  $('days').querySelectorAll('input').forEach(x => x.checked = days.includes(+x.value));
  preview();
}

/* Création */
$('days').innerHTML = WEEK.map(([v, l, n]) => `<label><input type="checkbox" value="${v}" checked aria-label="${n}"><span>${l}</span></label>`).join('');
const HELP = { photo: 'Une photo prise sur le moment, avec une consigne surprise.', place: 'Tu devras être à moins de 150 m d\'ici. Signe depuis le lieu.', time: 'Tu valides dans l\'heure qui précède, photo à l\'appui.' };
const val = n => document.querySelector(`[name=${n}]:checked`).value;
function draft() {
  return { id: Date.now(), title: $('title').value.trim(), stake: +val('stake'), proof: val('proof'), days: [...$('days').querySelectorAll(':checked')].map(x => +x.value),
    start: Pact.iso(new Date()), end: $('end').value, time: $('time').value, created: Date.now(), checks: {}, joker: null };
}
function preview() {
  $('proof-help').textContent = HELP[val('proof')];
  const p = draft(), n = p.end && p.time ? Pact.dates(p).length : 0;
  $('total').textContent = n ? `${n} fois, jusqu'à ${eur(n * p.stake)} en jeu. Un joker inclus, et des rappels avant l'heure.` : '';
}
$('new').onclick = () => { $('form').reset(); $('form-error').textContent = ''; const e = new Date(Date.now() + 7 * 864e5); $('end').value = Pact.iso(e); $('end').min = Pact.iso(new Date()); $('end').max = Pact.iso(new Date(Date.now() + 90 * 864e5)); preview(); $('create').showModal(); };
$('form').oninput = e => { if (e.target.name === 'proof') $('time').value = e.target.value === 'time' ? '07:00' : '20:00'; preview(); };
$('form').onsubmit = async e => {
  e.preventDefault();
  const p = draft(), err = t => $('form-error').textContent = t;
  if (!Pact.dates(p).length) return err('Aucun jour à venir avec ces réglages.');
  if (p.proof === 'place') {
    err('Recherche de ta position…');
    try { const pos = await where(); if (pos.accuracy > 200) return err('Position trop imprécise, réessaie dehors.'); p.place = { lat: pos.lat, lng: pos.lng }; }
    catch { return err('Autorise la position pour utiliser cette preuve.'); }
  }
  const card = await Pay.saveCard();
  if (!card.ok) return err('Carte refusée.');
  pacts.unshift(p); $('create').close(); save();
};

/* Preuve */
async function where() {
  if (native?.Geolocation) { const { coords: c } = await native.Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000 }); return { lat: c.latitude, lng: c.longitude, accuracy: c.accuracy }; }
  return new Promise((ok, ko) => navigator.geolocation.getCurrentPosition(({ coords: c }) => ok({ lat: c.latitude, lng: c.longitude, accuracy: c.accuracy }), ko, { enableHighAccuracy: true, timeout: 15000 }));
}
async function shoot() {
  // Appareil photo uniquement : la galerie n'est jamais proposée dans l'application
  let src;
  if (native?.Camera) src = (await native.Camera.getPhoto({ source: 'CAMERA', resultType: 'dataUrl', quality: 60, width: 900 })).dataUrl;
  else src = await new Promise((ok, ko) => { const c = $('camera'); c.value = ''; c.oncancel = ko; c.onchange = () => c.files[0] ? ok(URL.createObjectURL(c.files[0])) : ko(); c.click(); });
  const img = new Image(); img.src = src; await img.decode();
  const k = Math.min(1, 640 / Math.max(img.width, img.height)), cv = Object.assign(document.createElement('canvas'), { width: img.width * k, height: img.height * k });
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  return cv.toDataURL('image/jpeg', .6);
}
const head = t => `<header><h2>${esc(t)}</h2><button class="x" data-close aria-label="Fermer">✕</button></header>`;
function prove(p, date) {
  const box = $('proof-body'), done = extra => {
    if (Pact.status(p, date, Date.now()) !== 'open') { box.innerHTML = head('Trop tard') + '<p>L\'heure est passée.</p>'; return; }
    p.checks[date] = { at: Date.now(), ...extra }; save(); $('proof').close();
  };
  if (p.proof === 'place') {
    box.innerHTML = head(p.title) + '<p>Vérification de ta position…</p>';
    where().then(pos => { const r = Pact.placeOk(p.place, pos); if (r.ok) done({ m: r.m }); else box.innerHTML = head(p.title) + `<p role="alert">${r.why}</p><button class="main" data-prove="${p.id}" data-date="${date}">Réessayer</button>`; })
      .catch(() => box.innerHTML = head(p.title) + `<p role="alert">Position indisponible. Vérifie l'autorisation dans Réglages.</p><button class="main" data-prove="${p.id}" data-date="${date}">Réessayer</button>`);
  } else {
    const dare = Pact.dare();
    box.innerHTML = head(p.title) + `<p>Prends-toi en photo avec</p><p class="dare">${dare}</p><button class="main" id="shoot">Prendre la photo</button>`;
    $('shoot').onclick = async () => {
      try {
        const photo = await shoot();
        box.innerHTML = head(p.title) + `<img alt="Ta preuve" src="${photo}"><p>On voit bien ${dare} ?</p><button class="main" id="ok">Envoyer</button><button class="plain" id="again">Reprendre</button>`;
        $('ok').onclick = () => done({ photo, dare }); $('again').onclick = () => prove(p, date);
      } catch { /* photo annulée */ }
    };
  }
  if (!$('proof').open) $('proof').showModal();
}

/* Détail : historique, joker, témoin */
function detail(p) {
  const now = Date.now(), T = { done: 'Tenu', joker: 'Joker', missed: 'Raté', owed: 'Perdu', open: 'À prouver', later: 'À venir' };
  const past = Pact.dates(p).filter(d => Pact.status(p, d, now) !== 'later').reverse();
  $('detail-body').innerHTML = head(p.title) + `<p>${eur(p.stake)} par oubli, avant ${p.time}.</p><div>${past.map(d => {
    const st = Pact.status(p, d, now), c = p.checks[d];
    return `<div class="day"><span class="${st === 'missed' || st === 'owed' ? 'lost' : ''}">${T[st]}, ${dayName(d)}</span>${c?.photo ? `<img alt="Preuve" src="${c.photo}">` : ''}${st === 'missed' && !p.joker ? `<button data-joker="${p.id}" data-date="${d}">Joker</button>` : ''}</div>`;
  }).join('') || 'Rien encore.'}</div><button class="main" data-witness="${p.id}">Envoyer à mon témoin</button>${Pact.dates(p).every(d => Pact.status(p, d, now) !== 'open' && Pact.status(p, d, now) !== 'later') ? `<button class="plain" data-delete="${p.id}">Effacer</button>` : ''}`;
  if (!$('detail').open) $('detail').showModal();
}
async function witness(p) {
  const now = Date.now(), st = Pact.dates(p).map(d => Pact.status(p, d, now)), n = k => st.filter(x => k.includes(x)).length;
  const text = `${p.title} : tenu ${n(['done'])} fois, raté ${n(['missed', 'owed'])} fois sur ${st.length}. ${eur(p.stake)} par oubli. Tu confirmes ?`;
  const last = Object.values(p.checks).filter(c => c.photo).sort((a, b) => b.at - a.at)[0];
  try {
    if (native?.Share) {
      if (last) { const { uri } = await native.Filesystem.writeFile({ path: 'preuve.jpg', data: last.photo.split(',')[1], directory: 'CACHE' }); return await native.Share.share({ text, files: [uri] }); }
      return await native.Share.share({ text });
    }
    if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); alert('Message copié.'); }
  } catch { /* partage annulé */ }
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const g = k => pacts.find(p => p.id === +b.dataset[k]);
  if (b.dataset.model) useModel(MODELS[b.dataset.model]);
  else if ('close' in b.dataset) b.closest('dialog').close();
  else if (b.dataset.prove) prove(g('prove'), b.dataset.date);
  else if (b.dataset.open) detail(g('open'));
  else if (b.dataset.joker) { const p = g('joker'); p.joker = b.dataset.date; save(); detail(p); }
  else if (b.dataset.witness) witness(g('witness'));
  else if (b.dataset.delete && confirm('Effacer cet engagement et ses preuves ?')) { pacts = pacts.filter(p => p.id !== +b.dataset.delete); $('detail').close(); save(); }
});

/* Rappels du téléphone. Toucher un rappel ouvre directement la preuve. */
async function remind() {
  const N = native?.LocalNotifications; if (!N) return;
  const { display } = await N.requestPermissions(); if (display !== 'granted') return;
  const old = await N.getPending(); if (old.notifications.length) await N.cancel({ notifications: old.notifications.map(({ id }) => ({ id })) });
  const all = Pact.reminders(pacts, Date.now());
  if (all.length) await N.schedule({ notifications: all.map((x, i) => ({ id: i + 1, title: x.title, body: x.body, schedule: { at: new Date(x.at), allowWhileIdle: true }, extra: { pact: x.pact, date: x.date } })) });
}
native?.LocalNotifications?.addListener('localNotificationActionPerformed', ({ notification: { extra } }) => {
  const p = pacts.find(x => x.id === extra?.pact); if (!p) return;
  if (Pact.status(p, extra.date, Date.now()) === 'open') prove(p, extra.date); else detail(p);
});
if (pacts.length) remind();   // seules les 60 prochaines alertes tiennent : on recharge à chaque ouverture
render(); setInterval(render, 30000);
document.addEventListener('visibilitychange', () => document.hidden || render());
