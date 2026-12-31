/* PactPay : écrans, i18n FR/EN, preuves photo/GPS, carte témoin et monétisation Pro. */
const $ = id => document.getElementById(id), KEY = 'pactpay.v2', LANG_KEY = 'pactpay.lang';
const native = window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins : null;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = n => n + ' €';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
let pacts = read(KEY, null) || Pact.migrate(read('pactpay.v1', []), Date.now());
let lang = localStorage.getItem(LANG_KEY) || (navigator.language?.toLowerCase().startsWith('en') ? 'en' : 'fr');
let selectedPlan = 'yearly';

const STR = {
  fr: {
    langFlag: '🇫🇷',
    proPill: '✨ Pro',
    proActive: 'PRO ✓',
    heroPotLabel: 'en cagnotte virtuelle',
    heroEmptyTitle: 'Engage-toi. Tiens parole.',
    heroEmptySub: 'Cagnotte virtuelle en jeu, preuves photo ou GPS et carte vérifiée pour ton témoin.',
    saved: 'sauvés',
    missed: 'manqués',
    streak: 'd\'affilée',
    dueTitle: 'À prouver',
    pactsTitle: 'Mes engagements',
    newBtn: 'Nouvel engagement',
    potNoteFree: 'Cagnotte virtuelle & pacte témoin — aucun débit bancaire. Gratuit : 2 pactes actifs (Pro : illimité).',
    potNotePro: 'PactPay Pro actif · Pactes illimités, sans pub & cartes de preuve vérifiées.',
    adText: 'Publicité · Garde PactPay gratuit',
    adRemove: 'Passer Pro',
    footerLegal: 'Confidentialité & Conditions',
    footerPro: 'PactPay Pro',
    footerRestore: 'Restaurer achats',
    left: s => `reste ${s}`,
    beforeTime: (d, t) => `${d}, avant ${t}`,
    proofBtn: { photo: 'Photo', place: 'J\'y suis', time: 'Debout' },
    hourBefore: '1 h avant',
    tomorrow: 'Demain',
    today: 'aujourd\'hui',
    tomorrowLower: 'demain',
    ofTotal: (done, total) => `${done} sur ${total}`,
    createTitle: 'Je m\'engage à',
    titlePlaceholder: 'aller à la salle',
    lblProof: 'Preuve',
    optPhoto: 'Photo',
    optPlace: 'Lieu',
    optTime: 'Lever',
    lblDays: 'Jours',
    lblBefore: 'Avant',
    lblUntil: 'Jusqu\'au',
    lblStake: 'Cagnotte virtuelle par oubli',
    lblWitness: 'Témoin (facultatif)',
    witnessPlaceholder: 'Ex : Alex (ami, coach…)',
    btnSign: 'Signer mon pacte',
    help: {
      photo: 'Une photo prise en direct avec une consigne surprise.',
      place: 'Tu devras être à moins de 150 m d\'ici. Signe depuis le lieu.',
      time: 'Tu valides dans l\'heure qui précède, photo à l\'appui.'
    },
    preview: (n, total) => `${n} séances, jusqu'à ${total} dans ta cagnotte virtuelle. 1 joker inclus + rappels.`,
    errNoDates: 'Aucun jour à venir avec ces réglages.',
    errLocating: 'Recherche de ta position…',
    errGpsWeak: 'Position trop imprécise, réessaie dehors.',
    errGpsDenied: 'Autorise la position pour utiliser cette preuve.',
    tooLate: 'Trop tard',
    tooLateBody: 'L\'heure est passée.',
    checkingLoc: 'Vérification de ta position…',
    retry: 'Réessayer',
    locUnavailable: 'Position indisponible. Vérifie l\'autorisation dans Réglages.',
    snapIntro: 'Prends-toi en photo avec',
    takePhoto: 'Prendre la photo',
    confirmDare: dare => `On voit bien ${dare} ?`,
    send: 'Valider la preuve',
    retake: 'Reprendre',
    statusLabels: { done: 'Tenu', joker: 'Joker', missed: 'Raté', owed: 'Manqué', open: 'À prouver', later: 'À venir' },
    detailSub: (stake, time, w) => `${stake} de cagnotte virtuelle par oubli, avant ${time}.${w ? ` Témoin : ${w}.` : ''}`,
    nothingYet: 'Rien encore.',
    useJoker: 'Joker',
    bonusJokerAd: '🎬 Joker bonus (pub)',
    bonusJokerDone: 'Joker bonus activé pour ce mois !',
    bonusJokerErr: 'Pub indisponible ou joker bonus déjà utilisé ce mois-ci.',
    shareWitness: 'Envoyer le bilan au témoin',
    shareCardPro: '✨ Carte de preuve vérifiée (Pro)',
    shareCardFree: '✨ Carte de preuve vérifiée',
    deletePact: 'Effacer ce pacte',
    confirmDelete: 'Effacer cet engagement et ses preuves ?',
    copied: 'Message copié.',
    witnessMsg: (p, done, miss, total) => `${p.title}${p.witness ? ` (témoin : ${p.witness})` : ''} — tenu ${done}/${total}, manqué ${miss}. Cagnotte virtuelle : ${eur(p.stake)} par oubli. Tu confirmes ?`,
    models: [
      ['Me lever', 'me lever', 'time', '07:00', [1, 2, 3, 4, 5]],
      ['Salle de sport', 'aller à la salle', 'photo', '20:00', [1, 3, 5]],
      ['Réviser', 'réviser une heure', 'photo', '21:00', [1, 2, 3, 4, 0]],
      ['Lire', 'lire dix pages', 'photo', '22:30', [0, 1, 2, 3, 4, 5, 6]],
      ['Aller en cours', 'être en cours', 'place', '08:15', [1, 2, 3, 4, 5]],
      ['Marcher', 'sortir marcher', 'photo', '19:00', [0, 1, 2, 3, 4, 5, 6]]
    ],
    week: [[1, 'L', 'lundi'], [2, 'M', 'mardi'], [3, 'M', 'mercredi'], [4, 'J', 'jeudi'], [5, 'V', 'vendredi'], [6, 'S', 'samedi'], [0, 'D', 'dimanche']],
    analyticsTitle: 'Statistiques & séries',
    statRate: 'Taux de réussite',
    statBest: 'Meilleure série',
    statSaved: 'Cagnotte sauvée',
    statDone: 'Preuves validées',
    breakdownTitle: 'Détail par pacte',
    analyticsLock: 'Débloque le taux de réussite, la meilleure série historique et le détail complet par habitude avec PactPay Pro.',
    unlockProBtn: 'Découvrir PactPay Pro',
    proTitle: 'PactPay Pro',
    proSubtitle: 'Passe à la vitesse supérieure sur ta discipline quotidienne.',
    proLimitHint: 'Tu as atteint la limite gratuite de 2 pactes actifs. Passe Pro pour des pactes illimités !',
    proPerks: [
      '♾️ Pactes actifs illimités (2 en gratuit)',
      '🪪 Cartes de preuve vérifiées à partager au témoin',
      '📊 Statistiques complètes de réussite & meilleure série',
      '🚫 100 % sans publicité + jokers bonus'
    ],
    planYearly: 'Annuel',
    planYearlyPrice: '24,99 €/an',
    planYearlySub: '2,08 €/mois · 3 jours gratuits',
    planYearlyBadge: '−48 %',
    planMonthly: 'Mensuel',
    planMonthlyPrice: '3,99 €/mois',
    planMonthlySub: '3 jours d\'essai gratuit',
    startTrial: 'Essayer 3 jours gratuits',
    proActiveBanner: 'Abonnement PactPay Pro actif. Merci pour ton soutien !',
    restoreBtn: 'Restaurer les achats',
    restoreOk: 'Abonnement PactPay Pro restauré !',
    restoreNone: 'Aucun abonnement actif trouvé sur ce compte.',
    subscribeOk: 'Bienvenue sur PactPay Pro ! Essai de 3 jours activé.',
    appleTerms: 'L\'abonnement PactPay Pro (3,99 €/mois ou 24,99 €/an après 3 jours d\'essai gratuit) est facturé via ton compte Apple App Store ou Google Play à la confirmation de l\'achat. Il se renouvelle automatiquement sauf résiliation au moins 24 h avant la fin de la période en cours. Tu peux gérer ou résilier ton abonnement à tout moment dans les réglages de ton compte Store. Toute portion inutilisée de l\'essai gratuit est perdue lors de la souscription.',
    privacyLink: 'Politique de confidentialité',
    termsLink: 'Conditions d\'utilisation',
    legalTitle: 'Confidentialité & Conditions',
    legalSections: [
      ['1. Données 100 % locales', 'Aucun compte requis. Tes pactes, photos de preuve et séries sont enregistrés uniquement sur ton appareil. Nous ne vendons ni ne collectons aucune donnée personnelle.'],
      ['2. Cagnotte virtuelle & témoin', 'PactPay est une app de suivi d\'habitudes utilisant une cagnotte virtuelle et un engagement moral avec un proche témoin. Aucun prélèvement bancaire réel n\'est effectué en cas d\'oubli.'],
      ['3. Autorisations', 'Appareil photo : uniquement pour prendre une photo de preuve en direct (ta galerie n\'est jamais lue). Position (en cours d\'utilisation) : uniquement pour vérifier un pacte de lieu à 150 m, jamais en arrière-plan. Notifications : rappels locaux sur ton téléphone.'],
      ['4. Abonnement Pro & Publicité', 'La version gratuite affiche un bandeau non personnalisé (sans suivi inter-apps) et un joker bonus par pub récompensée. PactPay Pro est géré par Apple App Store / Google Play avec renouvellement automatique résiliable 24 h avant échéance.'],
      ['5. Contact & Suppression', 'Contact : privacy@pactpay.app. Tu peux effacer toutes tes données locales à tout moment ci-dessous.']
    ],
    wipeBtn: 'Effacer toutes mes données locales',
    wipeConfirm: 'Supprimer définitivement tous tes pactes et preuves locales ?'
  },
  en: {
    langFlag: '🇬🇧',
    proPill: '✨ Pro',
    proActive: 'PRO ✓',
    heroPotLabel: 'in virtual stakes pot',
    heroEmptyTitle: 'Make a pact. Keep your word.',
    heroEmptySub: 'Virtual stakes pot, live photo or GPS proof, and verified cards for your witness.',
    saved: 'saved',
    missed: 'missed',
    streak: 'streak',
    dueTitle: 'Due now',
    pactsTitle: 'My habit pacts',
    newBtn: 'New habit pact',
    potNoteFree: 'Virtual stakes & friend-witness pledge — no bank charges. Free: 2 active pacts (Pro: unlimited).',
    potNotePro: 'PactPay Pro active · Unlimited pacts, ad-free & verified proof cards.',
    adText: 'Sponsored · Keeps PactPay free',
    adRemove: 'Go Pro',
    footerLegal: 'Privacy & Terms',
    footerPro: 'PactPay Pro',
    footerRestore: 'Restore Purchases',
    left: s => `${s} left`,
    beforeTime: (d, t) => `${d}, before ${t}`,
    proofBtn: { photo: 'Photo', place: 'Check in', time: 'I\'m up' },
    hourBefore: '1h before',
    tomorrow: 'Tomorrow',
    today: 'today',
    tomorrowLower: 'tomorrow',
    ofTotal: (done, total) => `${done} of ${total}`,
    createTitle: 'I commit to',
    titlePlaceholder: 'hit the gym',
    lblProof: 'Proof mode',
    optPhoto: 'Photo',
    optPlace: 'GPS Spot',
    optTime: 'Wake-up',
    lblDays: 'Days',
    lblBefore: 'Before',
    lblUntil: 'Until',
    lblStake: 'Virtual stake per miss',
    lblWitness: 'Accountability witness (optional)',
    witnessPlaceholder: 'e.g. Alex (friend, coach…)',
    btnSign: 'Sign my pact',
    help: {
      photo: 'A live camera photo with a random anti-cheat gesture or item.',
      place: 'Check in within 150 m of this spot. Sign while you are there.',
      time: 'Validate within 1 hour before deadline with a live photo.'
    },
    preview: (n, total) => `${n} check-ins, up to ${total} in your virtual stakes pot. 1 Joker + smart reminders included.`,
    errNoDates: 'No upcoming dates match these settings.',
    errLocating: 'Finding your location…',
    errGpsWeak: 'GPS signal too imprecise, try outdoors.',
    errGpsDenied: 'Allow location access to use GPS proof.',
    tooLate: 'Too late',
    tooLateBody: 'The deadline has passed.',
    checkingLoc: 'Verifying your location…',
    retry: 'Try again',
    locUnavailable: 'Location unavailable. Check permissions in Settings.',
    snapIntro: 'Snap a live photo showing',
    takePhoto: 'Take photo',
    confirmDare: dare => `Can we clearly see ${dare}?`,
    send: 'Submit proof',
    retake: 'Retake',
    statusLabels: { done: 'Kept', joker: 'Joker', missed: 'Missed', owed: 'Forfeited', open: 'Due now', later: 'Upcoming' },
    detailSub: (stake, time, w) => `${stake} virtual stake per miss, before ${time}.${w ? ` Witness: ${w}.` : ''}`,
    nothingYet: 'No check-ins yet.',
    useJoker: 'Use Joker',
    bonusJokerAd: '🎬 Bonus Joker (ad)',
    bonusJokerDone: 'Monthly bonus Joker unlocked & applied!',
    bonusJokerErr: 'Ad unavailable or monthly bonus Joker already used.',
    shareWitness: 'Share summary with witness',
    shareCardPro: '✨ Verified Proof Card (Pro)',
    shareCardFree: '✨ Verified Proof Card',
    deletePact: 'Delete this pact',
    confirmDelete: 'Delete this pact and its proofs?',
    copied: 'Summary copied to clipboard.',
    witnessMsg: (p, done, miss, total) => `${p.title}${p.witness ? ` (witness: ${p.witness})` : ''} — kept ${done}/${total}, missed ${miss}. Virtual stake: ${eur(p.stake)} per miss. Confirmed?`,
    models: [
      ['Wake up', 'wake up early', 'time', '07:00', [1, 2, 3, 4, 5]],
      ['Gym', 'go to the gym', 'photo', '20:00', [1, 3, 5]],
      ['Study', 'study for 1 hour', 'photo', '21:00', [1, 2, 3, 4, 0]],
      ['Read', 'read 10 pages', 'photo', '22:30', [0, 1, 2, 3, 4, 5, 6]],
      ['Class', 'attend class', 'place', '08:15', [1, 2, 3, 4, 5]],
      ['Walk', 'go for a walk', 'photo', '19:00', [0, 1, 2, 3, 4, 5, 6]]
    ],
    week: [[1, 'M', 'Monday'], [2, 'T', 'Tuesday'], [3, 'W', 'Wednesday'], [4, 'T', 'Thursday'], [5, 'F', 'Friday'], [6, 'S', 'Saturday'], [0, 'S', 'Sunday']],
    analyticsTitle: 'Streak Analytics',
    statRate: 'Completion rate',
    statBest: 'Best streak',
    statSaved: 'Virtual pot saved',
    statDone: 'Verified proofs',
    breakdownTitle: 'Habit breakdown',
    analyticsLock: 'Unlock completion rate, all-time best streak, and full per-habit analytics with PactPay Pro.',
    unlockProBtn: 'Explore PactPay Pro',
    proTitle: 'PactPay Pro',
    proSubtitle: 'Level up your daily accountability & proof sharing.',
    proLimitHint: 'You reached the Free limit of 2 active pacts. Upgrade to Pro for unlimited pacts!',
    proPerks: [
      '♾️ Unlimited active habit pacts (Free: 2)',
      '🪪 Custom shareable Verified Proof Cards',
      '📊 Full completion rate & best streak analytics',
      '🚫 100% ad-free + bonus Jokers'
    ],
    planYearly: 'Annual',
    planYearlyPrice: '€24.99/yr',
    planYearlySub: '€2.08/mo · 3-day free trial',
    planYearlyBadge: 'SAVE 48%',
    planMonthly: 'Monthly',
    planMonthlyPrice: '€3.99/mo',
    planMonthlySub: '3-day free trial',
    startTrial: 'Start 3-Day Free Trial',
    proActiveBanner: 'PactPay Pro is active. Thank you for your support!',
    restoreBtn: 'Restore Purchases',
    restoreOk: 'PactPay Pro subscription restored!',
    restoreNone: 'No active subscription found for this account.',
    subscribeOk: 'Welcome to PactPay Pro! Your 3-day free trial is active.',
    appleTerms: 'PactPay Pro (€3.99/month or €24.99/year after a 3-day free trial) is charged to your Apple App Store or Google Play account at confirmation of purchase. Subscriptions automatically renew unless canceled at least 24 hours before the end of the current period. Manage or cancel anytime in your App Store / Google Play Account Settings. Any unused portion of a free trial is forfeited upon subscription purchase.',
    privacyLink: 'Privacy Policy',
    termsLink: 'Terms of Use',
    legalTitle: 'Privacy Policy & Terms',
    legalSections: [
      ['1. 100% Local-First Privacy', 'No account required. Your habit pacts, check-ins, and verification photos stay locally on your device. We do not collect or sell personal data.'],
      ['2. Virtual Stakes & Friend Witness', 'PactPay is a habit accountability tracker using a virtual stakes pot and friend-witness pledges. No real money is ever charged or held for habit outcomes.'],
      ['3. Device Permissions', 'Camera: used strictly for live proof capture (photo library is never accessed). Location When In Use: used only for 150 m GPS check-ins, never in the background. Local Notifications: scheduled on-device reminders only.'],
      ['4. Pro Subscription & Ads', 'The free tier shows a non-personalized banner ad (no cross-app tracking) and an optional rewarded ad for a monthly bonus Joker. PactPay Pro is billed via Apple App Store / Google Play with auto-renewal cancelable 24h before renewal.'],
      ['5. Contact & Data Deletion', 'Contact: privacy@pactpay.app. You can erase all local app data anytime below.']
    ],
    wipeBtn: 'Delete all local data',
    wipeConfirm: 'Permanently delete all your local pacts and proofs?'
  }
};

const t = () => STR[lang] || STR.fr;

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(pacts)); }
  catch {
    pacts.flatMap(p => Object.values(p.checks)).filter(c => c.photo).sort((a, b) => a.at - b.at).slice(0, 10).forEach(c => delete c.photo);
    localStorage.setItem(KEY, JSON.stringify(pacts));
  }
  remind(); render();
}

const dayName = (d, now = Date.now()) => d === Pact.iso(new Date(now)) ? t().today
  : d === Pact.iso(new Date(now + 864e5)) ? t().tomorrowLower
  : new Date(d + 'T12:00').toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

const left = ms => {
  const m = Math.max(1, Math.floor(ms / 6e4));
  if (m < 60) return `${m} min`;
  if (m < 1440) return lang === 'en' ? `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
  return lang === 'en' ? `${Math.floor(m / 1440)}d` : `${Math.floor(m / 1440)} j`;
};

/* Tirelire : les pièces dedans sont dans la cagnotte virtuelle en jeu, celles par terre sont manquées */
const PIG = 'M58 112c0-34 34-58 78-58 14 0 27 2 38 7 8-8 19-12 31-11-3 8-4 15-2 22 12 9 20 20 23 33h12c5 0 8 3 8 8v24c0 5-3 8-8 8h-15c-6 10-14 18-24 24l-3 22c-1 4-4 7-8 7h-18c-4 0-7-3-8-7l-1-10c-8 1-18 1-26 0l-1 10c-1 4-4 7-8 7h-18c-4 0-7-3-8-7l-4-24C73 160 58 139 58 112Z';
function piggy(s) {
  const unit = s.risk + s.owed + s.pending > 150 ? 10 : 5, inside = Math.min(24, Math.ceil(s.risk / unit)), out = Math.min(7, Math.ceil((s.owed + s.pending) / unit));
  const coin = (x, y, i, c = '') => `<g class="coin ${c}" style="--i:${i}"><ellipse cx="${x}" cy="${y + 3}" rx="15" ry="7"/><ellipse class="top" cx="${x}" cy="${y}" rx="15" ry="7"/></g>`;
  const pile = Array.from({ length: inside }, (_, i) => { const col = i % 5, row = Math.floor(i / 5); return coin(94 + col * 25 + (row % 2) * 8, 160 - row * 15, i); }).join('');
  return `<svg class="pig" viewBox="0 0 280 212" role="img" aria-label="PactPay: ${eur(s.risk)}, ${eur(s.owed + s.pending)}">
    <defs><clipPath id="belly"><path d="${PIG}"/></clipPath></defs>
    <path d="M60 104c-18 2-26-10-20-20 5-8 17-5 15 4" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
    <path d="${PIG}" fill="#fff" fill-opacity=".16"/><g clip-path="url(#belly)">${pile}</g>
    <path d="${PIG}" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>
    <path d="M118 66c10-3 24-3 34 0" stroke="#fff" stroke-width="7" stroke-linecap="round"/><circle cx="206" cy="98" r="5" fill="#fff"/>
    ${out ? '<path d="m84 84 14 12-6 12 15 9" fill="none" stroke="#fff" stroke-width="3.5" stroke-linejoin="round"/>' : ''}
    ${Array.from({ length: out }, (_, i) => coin(20 + (i % 4) * 22 + (i > 3 ? 8 : 0), 204 - (i > 3 ? 12 : 0), i, 'gone')).join('')}</svg>`;
}

function applyStaticLabels() {
  const tr = t();
  document.documentElement.lang = lang;
  $('btn-lang').textContent = tr.langFlag;
  const isPro = Monetization.isPro();
  $('pro-pill').textContent = isPro ? tr.proActive : tr.proPill;
  $('pro-pill').classList.toggle('active', isPro);
  $('new').textContent = tr.newBtn;
  $('pot-note').textContent = isPro ? tr.potNotePro : tr.potNoteFree;
  $('ad-banner-text').textContent = tr.adText;
  $('ad-remove-btn').textContent = tr.adRemove;
  $('ad-banner').hidden = isPro;
  $('footer-legal').textContent = tr.footerLegal;
  $('footer-pro').textContent = tr.footerPro;
  $('footer-restore').textContent = tr.footerRestore;

  $('create-title').textContent = tr.createTitle;
  $('title').placeholder = tr.titlePlaceholder;
  $('lbl-proof').textContent = tr.lblProof;
  $('opt-photo').textContent = tr.optPhoto;
  $('opt-place').textContent = tr.optPlace;
  $('opt-time').textContent = tr.optTime;
  $('lbl-days').textContent = tr.lblDays;
  $('lbl-before').textContent = tr.lblBefore;
  $('lbl-until').textContent = tr.lblUntil;
  $('lbl-stake').textContent = tr.lblStake;
  $('lbl-witness').textContent = tr.lblWitness;
  $('witness-name').placeholder = tr.witnessPlaceholder;
  $('btn-sign').textContent = tr.btnSign;

  $('models').innerHTML = tr.models.map(([l], i) => `<button type="button" data-model="${i}">${esc(l)}</button>`).join('');
  const checkedDays = new Set([...$('days').querySelectorAll(':checked')].map(x => +x.value));
  $('days').innerHTML = tr.week.map(([v, l, n]) => `<label><input type="checkbox" value="${v}"${(!checkedDays.size || checkedDays.has(v)) ? ' checked' : ''} aria-label="${esc(n)}"><span>${esc(l)}</span></label>`).join('');
}

let lastPig = '';
function render() {
  applyStaticLabels();
  const tr = t();
  const now = Date.now(), s = Pact.sums(pacts, now), lost = s.owed + s.pending, run = Pact.streak(pacts, now);
  const live = pacts.filter(p => Pact.next(p, now) || Pact.dates(p).some(d => Pact.status(p, d, now) === 'missed'));
  const key = [s.risk, lost].join();
  if (key !== lastPig) { $('pig').innerHTML = piggy(s); lastPig = key; }
  $('sums').innerHTML = pacts.length
    ? `<div class="sum">${eur(s.risk)}</div><p>${esc(tr.heroPotLabel)}</p><div class="score"><span><b>${eur(s.saved)}</b> ${esc(tr.saved)}</span><span><b>${eur(lost)}</b> ${esc(tr.missed)}</span><span><b>${run}</b> ${esc(tr.streak)}</span></div>`
    : `<div class="sum small">${esc(tr.heroEmptyTitle)}</div><p>${esc(tr.heroEmptySub)}</p>`;

  const due = Pact.due(pacts, now);
  $('due').innerHTML = due.length ? `<h2>${esc(tr.dueTitle)}</h2>${due.map(({ p, d, st, end }) => {
    const open = st === 'open', hot = open && end - now < 72e5;
    return `<div class="task${hot ? ' hot' : ''}"><div><strong>${esc(p.title)}</strong><span>${open ? tr.left(left(end - now)) : tr.beforeTime(dayName(d), p.time)}</span></div><b>${eur(p.stake)}</b>
      <button data-prove="${p.id}" data-date="${d}"${open ? '' : ' disabled'}>${open ? tr.proofBtn[p.proof] : p.proof === 'time' ? tr.hourBefore : tr.tomorrow}</button></div>`;
  }).join('')}` : '';

  $('pacts').innerHTML = (pacts.length ? `<h2>${esc(tr.pactsTitle)}</h2>` : '') + [...live, ...pacts.filter(p => !live.includes(p))].map(p => {
    const ds = Pact.dates(p), st = ds.map(d => Pact.status(p, d, now)), gone = st.filter(x => x === 'owed' || x === 'missed').length * p.stake;
    const shown = ds.length > 14 ? Math.max(0, Math.min(ds.length - 14, st.findIndex(x => x === 'open' || x === 'later') - 7)) : 0;
    return `<button class="pact" data-open="${p.id}"><strong>${esc(p.title)}</strong><b class="${gone ? 'lost' : ''}">${gone ? '−' + eur(gone) : eur(p.stake)}</b>
      <span>${esc(tr.ofTotal(st.filter(x => x === 'done').length, ds.length))}${p.witness ? ` · ${esc(p.witness)}` : ''}</span><span class="dots">${st.slice(shown, shown + 14).map(x => `<i class="${x}"></i>`).join('')}</span></button>`;
  }).join('');

  if (Monetization.isPro()) Monetization.hideBannerAd();
  else Monetization.showBannerAd();
}

/* Modèles */
function useModel([, title, proof, time, days]) {
  $('title').value = title; $('time').value = time;
  document.querySelector(`[name=proof][value=${proof}]`).checked = true;
  $('days').querySelectorAll('input').forEach(x => x.checked = days.includes(+x.value));
  preview();
}

/* Création */
const val = n => document.querySelector(`[name=${n}]:checked`).value;
function draft() {
  return {
    id: Date.now(),
    title: $('title').value.trim(),
    stake: +val('stake'),
    proof: val('proof'),
    days: [...$('days').querySelectorAll(':checked')].map(x => +x.value),
    start: Pact.iso(new Date()),
    end: $('end').value,
    time: $('time').value,
    witness: $('witness-name').value.trim(),
    created: Date.now(),
    checks: {},
    joker: null,
    jokers: []
  };
}
function preview() {
  const tr = t();
  $('proof-help').textContent = tr.help[val('proof')];
  const p = draft(), n = p.end && p.time ? Pact.dates(p).length : 0;
  $('total').textContent = n ? tr.preview(n, eur(n * p.stake)) : '';
}

$('new').onclick = () => {
  const gate = Monetization.canCreatePact(Pact.activeCount(pacts, Date.now()));
  if (!gate.allowed) { openPro(t().proLimitHint); return; }
  $('form').reset();
  $('form-error').textContent = '';
  const e = new Date(Date.now() + 7 * 864e5);
  $('end').value = Pact.iso(e);
  $('end').min = Pact.iso(new Date());
  $('end').max = Pact.iso(new Date(Date.now() + 90 * 864e5));
  preview();
  $('create').showModal();
};

$('form').oninput = e => { if (e.target.name === 'proof') $('time').value = e.target.value === 'time' ? '07:00' : '20:00'; preview(); };
$('form').onsubmit = async e => {
  e.preventDefault();
  const tr = t(), p = draft(), err = msg => $('form-error').textContent = msg;
  if (!Pact.dates(p).length) return err(tr.errNoDates);
  if (p.proof === 'place') {
    err(tr.errLocating);
    try { const pos = await where(); if (pos.accuracy > 200) return err(tr.errGpsWeak); p.place = { lat: pos.lat, lng: pos.lng }; }
    catch { return err(tr.errGpsDenied); }
  }
  await Pay.confirmPledge();
  pacts.unshift(p);
  $('create').close();
  save();
};

/* Preuve */
async function where() {
  if (native?.Geolocation) { const { coords: c } = await native.Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000 }); return { lat: c.latitude, lng: c.longitude, accuracy: c.accuracy }; }
  return new Promise((ok, ko) => navigator.geolocation.getCurrentPosition(({ coords: c }) => ok({ lat: c.latitude, lng: c.longitude, accuracy: c.accuracy }), ko, { enableHighAccuracy: true, timeout: 15000 }));
}
async function shoot() {
  let src;
  if (native?.Camera) src = (await native.Camera.getPhoto({ source: 'CAMERA', resultType: 'dataUrl', quality: 60, width: 900 })).dataUrl;
  else src = await new Promise((ok, ko) => { const c = $('camera'); c.value = ''; c.oncancel = ko; c.onchange = () => c.files[0] ? ok(URL.createObjectURL(c.files[0])) : ko(); c.click(); });
  const img = new Image(); img.src = src; await img.decode();
  const k = Math.min(1, 640 / Math.max(img.width, img.height)), cv = Object.assign(document.createElement('canvas'), { width: img.width * k, height: img.height * k });
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  return cv.toDataURL('image/jpeg', .6);
}
const head = title => `<header><h2>${esc(title)}</h2><button class="x" data-close aria-label="Close">✕</button></header>`;

function prove(p, date) {
  const tr = t(), box = $('proof-body'), done = extra => {
    if (Pact.status(p, date, Date.now()) !== 'open') { box.innerHTML = head(tr.tooLate) + `<p>${esc(tr.tooLateBody)}</p>`; return; }
    p.checks[date] = { at: Date.now(), ...extra }; save(); $('proof').close();
  };
  if (p.proof === 'place') {
    box.innerHTML = head(p.title) + `<p>${esc(tr.checkingLoc)}</p>`;
    where().then(pos => {
      const r = Pact.placeOk(p.place, pos, lang);
      if (r.ok) done({ m: r.m });
      else box.innerHTML = head(p.title) + `<p role="alert">${esc(r.why)}</p><button class="main" data-prove="${p.id}" data-date="${date}">${esc(tr.retry)}</button>`;
    }).catch(() => {
      box.innerHTML = head(p.title) + `<p role="alert">${esc(tr.locUnavailable)}</p><button class="main" data-prove="${p.id}" data-date="${date}">${esc(tr.retry)}</button>`;
    });
  } else {
    const dare = Pact.dare(Math.random, lang);
    box.innerHTML = head(p.title) + `<p>${esc(tr.snapIntro)}</p><p class="dare">${esc(dare)}</p><button class="main" id="shoot">${esc(tr.takePhoto)}</button>`;
    $('shoot').onclick = async () => {
      try {
        const photo = await shoot();
        box.innerHTML = head(p.title) + `<img alt="Proof" src="${photo}"><p>${esc(tr.confirmDare(dare))}</p><button class="main" id="ok">${esc(tr.send)}</button><button class="plain" id="again">${esc(tr.retake)}</button>`;
        $('ok').onclick = () => done({ photo, dare });
        $('again').onclick = () => prove(p, date);
      } catch { /* cancelled */ }
    };
  }
  if (!$('proof').open) $('proof').showModal();
}

/* Détail : historique, joker + joker bonus pub récompensée, bilan & carte vérifiée Pro */
function detail(p, notice = '') {
  const tr = t(), now = Date.now(), T = tr.statusLabels;
  const past = Pact.dates(p).filter(d => Pact.status(p, d, now) !== 'later').reverse();
  const canBonus = Monetization.canClaimRewardedJoker(now);
  const canDelete = Pact.dates(p).every(d => Pact.status(p, d, now) !== 'open' && Pact.status(p, d, now) !== 'later');
  $('detail-body').innerHTML = head(p.title)
    + `<p>${esc(tr.detailSub(eur(p.stake), p.time, p.witness))}</p>`
    + (notice ? `<p class="toast">${esc(notice)}</p>` : '')
    + `<div>${past.map(d => {
      const st = Pact.status(p, d, now), c = p.checks[d];
      let jokerBtn = '';
      if (st === 'missed') {
        if (!p.joker) jokerBtn = `<button data-joker="${p.id}" data-date="${d}">${esc(tr.useJoker)}</button>`;
        else if (canBonus) jokerBtn = `<button class="ad-joker" data-ad-joker="${p.id}" data-date="${d}">${esc(tr.bonusJokerAd)}</button>`;
      }
      return `<div class="day"><span class="${st === 'missed' || st === 'owed' ? 'lost' : st === 'done' ? 'ok' : ''}">${esc(T[st])}, ${esc(dayName(d))}</span>${c?.photo ? `<img alt="Proof" src="${c.photo}">` : ''}${jokerBtn}</div>`;
    }).join('') || `<p class="note">${esc(tr.nothingYet)}</p>`}</div>`
    + `<button class="main" data-witness="${p.id}">${esc(tr.shareWitness)}</button>`
    + `<button class="secondary" data-card="${p.id}">${esc(Monetization.isPro() ? tr.shareCardFree : tr.shareCardPro)}</button>`
    + (canDelete ? `<button class="danger" data-delete="${p.id}">${esc(tr.deletePact)}</button>` : '');
  if (!$('detail').open) $('detail').showModal();
}

async function witness(p) {
  const tr = t(), now = Date.now(), st = Pact.dates(p).map(d => Pact.status(p, d, now)), n = k => st.filter(x => k.includes(x)).length;
  const text = tr.witnessMsg(p, n(['done']), n(['missed', 'owed']), st.length);
  const last = Object.values(p.checks).filter(c => c.photo).sort((a, b) => b.at - a.at)[0];
  try {
    if (native?.Share) {
      if (last) {
        const { uri } = await native.Filesystem.writeFile({ path: 'proof.jpg', data: last.photo.split(',')[1], directory: 'CACHE' });
        return await native.Share.share({ text, files: [uri] });
      }
      return await native.Share.share({ text });
    }
    if (navigator.share) await navigator.share({ text });
    else { await navigator.clipboard.writeText(text); alert(tr.copied); }
  } catch { /* cancelled */ }
}

/* Custom Verified Proof Card (PactPay Pro) */
async function shareProofCard(p) {
  if (!Monetization.isPro()) { openPro(); return; }
  const now = Date.now(), ds = Pact.dates(p), st = ds.map(d => Pact.status(p, d, now));
  const doneCount = st.filter(x => x === 'done').length;
  const savedEur = doneCount * p.stake;
  const run = Pact.streak([p], now);
  const cv = Object.assign(document.createElement('canvas'), { width: 1080, height: 1350 });
  const ctx = cv.getContext('2d');

  // Background
  ctx.fillStyle = '#0b3bff';
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(64, 210, 952, 1030, 44);
  ctx.fill();

  // Header
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 54px -apple-system, system-ui, sans-serif';
  ctx.fillText('PactPay', 72, 118);
  ctx.fillStyle = '#ffd02e';
  ctx.font = '700 32px -apple-system, system-ui, sans-serif';
  ctx.fillText(lang === 'en' ? 'VERIFIED PROOF CARD ✓' : 'CARTE DE PREUVE VÉRIFIÉE ✓', 72, 168);

  // Habit title
  ctx.fillStyle = '#0c0f1d';
  ctx.font = '800 56px -apple-system, system-ui, sans-serif';
  ctx.fillText(p.title.slice(0, 28), 110, 315);
  ctx.fillStyle = '#5b6072';
  ctx.font = '600 32px -apple-system, system-ui, sans-serif';
  const sub = p.witness
    ? (lang === 'en' ? `Witness: ${p.witness}` : `Témoin : ${p.witness}`)
    : (lang === 'en' ? 'Accountability Habit Pact' : 'Pacte d\'habitude vérifié');
  ctx.fillText(sub, 110, 368);

  // Stats row
  const boxes = [
    [lang === 'en' ? 'SAVED POT' : 'CAGNOTTE SAUVÉE', eur(savedEur)],
    [lang === 'en' ? 'STREAK' : 'SÉRIE', String(run)],
    [lang === 'en' ? 'KEPT' : 'TENUS', `${doneCount}/${ds.length}`]
  ];
  boxes.forEach(([label, valStr], i) => {
    const x = 110 + i * 295;
    ctx.fillStyle = '#eef1ff';
    ctx.beginPath();
    ctx.roundRect(x, 415, 270, 150, 24);
    ctx.fill();
    ctx.fillStyle = '#5b6072';
    ctx.font = '700 24px -apple-system, system-ui, sans-serif';
    ctx.fillText(label, x + 24, 466);
    ctx.fillStyle = '#0b3bff';
    ctx.font = '800 52px -apple-system, system-ui, sans-serif';
    ctx.fillText(valStr, x + 24, 532);
  });

  // Latest photo if available
  const last = Object.values(p.checks).filter(c => c.photo).sort((a, b) => b.at - a.at)[0];
  if (last) {
    const img = new Image();
    img.src = last.photo;
    await img.decode();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(110, 605, 860, 520, 28);
    ctx.clip();
    const scale = Math.max(860 / img.width, 520 / img.height);
    const w = img.width * scale, h = img.height * scale;
    ctx.drawImage(img, 110 + (860 - w) / 2, 605 + (520 - h) / 2, w, h);
    ctx.restore();
  } else {
    ctx.fillStyle = '#f5f6fa';
    ctx.beginPath();
    ctx.roundRect(110, 605, 860, 520, 28);
    ctx.fill();
    ctx.fillStyle = '#0b3bff';
    ctx.font = '800 44px -apple-system, system-ui, sans-serif';
    ctx.fillText(lang === 'en' ? 'GPS / Check-in Verified ✓' : 'Validation GPS / Check-in ✓', 230, 880);
  }

  // Footer timestamp
  ctx.fillStyle = '#5b6072';
  ctx.font = '600 26px -apple-system, system-ui, sans-serif';
  ctx.fillText(new Date(now).toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { dateStyle: 'full' }), 110, 1192);

  const dataUrl = cv.toDataURL('image/png');
  const text = t().witnessMsg(p, doneCount, st.filter(x => x === 'missed' || x === 'owed').length, ds.length);
  try {
    if (native?.Share && native?.Filesystem) {
      const { uri } = await native.Filesystem.writeFile({ path: 'pactpay-proof-card.png', data: dataUrl.split(',')[1], directory: 'CACHE' });
      return await native.Share.share({ text, files: [uri] });
    }
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'pactpay-proof-card.png';
    a.click();
  } catch { /* cancelled */ }
}

/* Analytics modal */
function openAnalytics() {
  const tr = t(), now = Date.now(), s = Pact.sums(pacts, now);
  const totalSettled = s.done + s.missed;
  const rate = totalSettled ? Math.round((s.done / totalSettled) * 100) : 100;
  const best = Pact.bestStreak(pacts, now);
  const isPro = Monetization.isPro();

  const breakdown = pacts.map(p => {
    const ds = Pact.dates(p), st = ds.map(d => Pact.status(p, d, now));
    const dCount = st.filter(x => x === 'done').length;
    const settled = dCount + st.filter(x => x === 'missed' || x === 'owed').length;
    const pct = settled ? Math.round((dCount / settled) * 100) : 0;
    return `<div class="bar-row"><div style="display:flex;justify-content:space-between"><strong>${esc(p.title)}</strong><span>${pct}% (${dCount}/${ds.length})</span></div><div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div></div>`;
  }).join('');

  $('analytics-body').innerHTML = head(tr.analyticsTitle)
    + `<div class="stat-grid">
        <div class="stat-card"><span>${esc(tr.statSaved)}</span><b>${eur(s.saved)}</b></div>
        <div class="stat-card"><span>${esc(tr.statDone)}</span><b>${s.done}</b></div>
        ${isPro ? `<div class="stat-card"><span>${esc(tr.statRate)}</span><b>${rate}%</b></div>
        <div class="stat-card"><span>${esc(tr.statBest)}</span><b>${best}</b></div>` : ''}
      </div>`
    + (isPro
      ? (pacts.length ? `<h3>${esc(tr.breakdownTitle)}</h3>${breakdown}` : `<p class="note">${esc(tr.nothingYet)}</p>`)
      : `<div class="pro-lock-box"><p>${esc(tr.analyticsLock)}</p><button class="main" data-open-pro>${esc(tr.unlockProBtn)}</button></div>`);
  $('analytics').showModal();
}

/* PactPay Pro Subscription Modal (Apple Guideline 3.1.2 compliant) */
function openPro(bannerMsg = '') {
  const tr = t(), isPro = Monetization.isPro();
  $('pro-body').innerHTML = head(tr.proTitle)
    + `<p>${esc(tr.proSubtitle)}</p>`
    + (bannerMsg ? `<p role="alert">${esc(bannerMsg)}</p>` : '')
    + (isPro ? `<p class="toast">${esc(tr.proActiveBanner)}</p>` : '')
    + `<ul class="perk-list">${tr.proPerks.map(item => `<li>${esc(item)}</li>`).join('')}</ul>`
    + `<div class="plan-grid">
        <button type="button" class="plan-card${selectedPlan === 'yearly' ? ' selected' : ''}" data-plan="yearly">
          <span class="plan-badge">${esc(tr.planYearlyBadge)}</span>
          <strong>${esc(tr.planYearly)}</strong>
          <span class="price">${esc(tr.planYearlyPrice)}</span>
          <small>${esc(tr.planYearlySub)}</small>
        </button>
        <button type="button" class="plan-card${selectedPlan === 'monthly' ? ' selected' : ''}" data-plan="monthly">
          <strong>${esc(tr.planMonthly)}</strong>
          <span class="price">${esc(tr.planMonthlyPrice)}</span>
          <small>${esc(tr.planMonthlySub)}</small>
        </button>
      </div>`
    + (!isPro ? `<button type="button" class="main" id="btn-subscribe">${esc(tr.startTrial)}</button>` : '')
    + `<button type="button" class="plain" id="btn-restore">${esc(tr.restoreBtn)}</button>`
    + `<p id="pro-status" class="toast"></p>`
    + `<p class="legal-fine">${esc(tr.appleTerms)}</p>`
    + `<div class="legal-links"><button type="button" data-open-legal>${esc(tr.privacyLink)}</button><button type="button" data-open-legal>${esc(tr.termsLink)}</button></div>`;
  if (!$('pro').open) $('pro').showModal();
}

/* Privacy Policy & Terms Modal */
function openLegal() {
  const tr = t();
  $('legal-body').innerHTML = head(tr.legalTitle)
    + tr.legalSections.map(([h, p]) => `<section class="legal-section"><h3>${esc(h)}</h3><p>${esc(p)}</p></section>`).join('')
    + `<button type="button" class="danger" id="btn-wipe-all">${esc(tr.wipeBtn)}</button>`;
  if (!$('legal').open) $('legal').showModal();
}

/* Topbar & Footer listeners */
$('btn-lang').onclick = () => {
  lang = lang === 'fr' ? 'en' : 'fr';
  localStorage.setItem(LANG_KEY, lang);
  render();
  remind();
};
$('pro-pill').onclick = () => openPro();
$('ad-remove-btn').onclick = () => openPro();
$('footer-pro').onclick = () => openPro();
$('btn-analytics').onclick = () => openAnalytics();
$('btn-legal').onclick = () => openLegal();
$('footer-legal').onclick = () => openLegal();
$('footer-restore').onclick = async () => {
  const res = await Monetization.restorePurchases();
  render();
  alert(res.restored ? t().restoreOk : t().restoreNone);
};

document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const g = k => pacts.find(p => p.id === +b.dataset[k]);
  if (b.dataset.model) useModel(t().models[b.dataset.model]);
  else if ('close' in b.dataset) b.closest('dialog').close();
  else if (b.dataset.prove) prove(g('prove'), b.dataset.date);
  else if (b.dataset.open) detail(g('open'));
  else if (b.dataset.joker) { const p = g('joker'); p.joker = b.dataset.date; save(); detail(p); }
  else if (b.dataset.adJoker) {
    const p = g('adJoker'), d = b.dataset.date;
    const res = await Monetization.watchRewardedAdForJoker();
    if (res.ok) {
      p.jokers = Array.isArray(p.jokers) ? [...p.jokers, d] : [d];
      save();
      detail(p, t().bonusJokerDone);
    } else {
      detail(p, t().bonusJokerErr);
    }
  }
  else if (b.dataset.witness) witness(g('witness'));
  else if (b.dataset.card) shareProofCard(g('card'));
  else if (b.dataset.delete && confirm(t().confirmDelete)) { pacts = pacts.filter(p => p.id !== +b.dataset.delete); $('detail').close(); save(); }
  else if (b.dataset.plan) { selectedPlan = b.dataset.plan; openPro(); }
  else if ('openPro' in b.dataset) { if ($('analytics').open) $('analytics').close(); openPro(); }
  else if ('openLegal' in b.dataset) { if ($('pro').open) $('pro').close(); openLegal(); }
  else if (b.id === 'btn-subscribe') {
    const res = await Monetization.subscribe(selectedPlan);
    if (res.ok) { render(); openPro(); $('pro-status').textContent = t().subscribeOk; }
  }
  else if (b.id === 'btn-restore') {
    const res = await Monetization.restorePurchases();
    render();
    $('pro-status').textContent = res.restored ? t().restoreOk : t().restoreNone;
  }
  else if (b.id === 'btn-wipe-all' && confirm(t().wipeConfirm)) {
    pacts = [];
    localStorage.removeItem(KEY);
    $('legal').close();
    save();
  }
});

/* Rappels du téléphone. Toucher un rappel ouvre directement la preuve. */
async function remind() {
  const N = native?.LocalNotifications; if (!N) return;
  const { display } = await N.requestPermissions(); if (display !== 'granted') return;
  const old = await N.getPending(); if (old.notifications.length) await N.cancel({ notifications: old.notifications.map(({ id }) => ({ id })) });
  const all = Pact.reminders(pacts, Date.now(), 60, lang);
  if (all.length) await N.schedule({ notifications: all.map((x, i) => ({ id: i + 1, title: x.title, body: x.body, schedule: { at: new Date(x.at), allowWhileIdle: true }, extra: { pact: x.pact, date: x.date } })) });
}
native?.LocalNotifications?.addListener('localNotificationActionPerformed', ({ notification: { extra } }) => {
  const p = pacts.find(x => x.id === extra?.pact); if (!p) return;
  if (Pact.status(p, extra.date, Date.now()) === 'open') prove(p, extra.date); else detail(p);
});
if (pacts.length) remind();
render(); setInterval(render, 30000);
document.addEventListener('visibilitychange', () => document.hidden || render());
