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

function render() {
  const now = Date.now(), s = Pact.sums(pacts, now), live = pacts.filter(p => Pact.next(p, now) || Pact.dates(p).some(d => Pact.status(p, d, now) === 'missed'));
  const up = pacts.map(p => ({ p, d: Pact.next(p, now) })).filter(x => x.d).sort((a, b) => Pact.at(a.d, a.p.time) - Pact.at(b.d, b.p.time))[0];
  if (up) {
    const open = Pact.status(up.p, up.d, now) === 'open', end = Pact.at(up.d, up.p.time);
    $('hero').innerHTML = `<p>${esc(up.p.title)}</p><div class="sum">${eur(up.p.stake)}</div><p>en jeu, ${dayName(up.d)} avant ${up.p.time}</p>
      <button class="main" data-prove="${up.p.id}" data-date="${up.d}"${open ? '' : ' disabled'}>${open ? `Prouver, reste ${left(end - now)}` : up.p.proof === 'time' ? 'Ouvre 1 h avant' : 'Ouvre ce jour-là'}</button>`;
  } else $('hero').innerHTML = `<div class="sum">${eur(s.owed + s.pending)}</div><p>${s.done + s.missed ? `perdus. ${s.done} promesse${s.done > 1 ? 's' : ''} tenue${s.done > 1 ? 's' : ''}.` : 'Engage-toi. Si tu lâches, tu paies.'}</p>`;
  $('pacts').innerHTML = [...live, ...pacts.filter(p => !live.includes(p))].map(p => {
    const ds = Pact.dates(p), st = ds.map(d => Pact.status(p, d, now)), lost = st.filter(x => x === 'owed' || x === 'missed').length * p.stake;
    const shown = ds.length > 14 ? Math.max(0, Math.min(ds.length - 14, st.findIndex(x => x === 'open' || x === 'later') - 7)) : 0;
    return `<button class="pact" data-open="${p.id}"><strong>${esc(p.title)}</strong><b class="${lost ? 'lost' : ''}">${lost ? '−' + eur(lost) : eur(p.stake)}</b>
      <span>${st.filter(x => x === 'done').length} sur ${ds.length}</span><span class="dots">${st.slice(shown, shown + 14).map(x => `<i class="${x}"></i>`).join('')}</span></button>`;
  }).join('');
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
  $('total').textContent = n ? `${n} fois, jusqu'à ${eur(n * p.stake)} en jeu. Un joker inclus.` : '';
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
  if ('close' in b.dataset) b.closest('dialog').close();
  else if (b.dataset.prove) prove(g('prove'), b.dataset.date);
  else if (b.dataset.open) detail(g('open'));
  else if (b.dataset.joker) { const p = g('joker'); p.joker = b.dataset.date; save(); detail(p); }
  else if (b.dataset.witness) witness(g('witness'));
  else if (b.dataset.delete && confirm('Effacer cet engagement et ses preuves ?')) { pacts = pacts.filter(p => p.id !== +b.dataset.delete); $('detail').close(); save(); }
});

/* Rappel une heure avant chaque échéance (30 min pour un lever) */
async function remind() {
  const N = native?.LocalNotifications; if (!N) return;
  const { display } = await N.requestPermissions(); if (display !== 'granted') return;
  const old = await N.getPending(); if (old.notifications.length) await N.cancel(old);
  const now = Date.now(), all = pacts.flatMap(p => Pact.dates(p).filter(d => !p.checks[d]).map(d => ({ p, at: Pact.at(d, p.time) - (p.proof === 'time' ? 30 : 60) * 6e4 }))).filter(x => x.at > now).sort((a, b) => a.at - b.at).slice(0, 50);
  if (all.length) await N.schedule({ notifications: all.map((x, i) => ({ id: i + 1, title: x.p.title, body: `${eur(x.p.stake)} en jeu. Envoie ta preuve.`, schedule: { at: new Date(x.at) } })) });
}
render(); setInterval(render, 30000);
document.addEventListener('visibilitychange', () => document.hidden || render());
