// Messages vocaux de clients et avis. Réglages : config.json → voices (posés par outils/poser-vocal.mjs), rangés par id dans les vues [data-ma]. Un vocal retiré (on: false) ou sans fichier disparaît, avec sa ligne.
const $ = (s, r = document) => r.querySelector(s);
const TIKTOK = document.body.classList.contains('pub') && (/[?&]tiktok=1(&|$)/.test(location.search) || /BytedanceWebview|musical_ly|trill_|TikTok/i.test(navigator.userAgent) || matchMedia('(hover: none) and (pointer: coarse)').matches);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'fr');
const pick = v => { if (!v || typeof v !== 'object' || Array.isArray(v)) return v; const x = v[lang()]; return x == null || (Array.isArray(x) && !x.length) ? v.fr : x; };
const MOTS = {
  fr: { tag: 'Message vocal', dur: 'Vocal', cuts: ' · extraits', play: 'Écouter le message de', pause: 'Mettre en pause', pos: 'Position dans le message', film: 'Voir sa pub', tous: 'Voir tous les avis', court: 'Tous les avis', ext: 'extrait', exts: 'extraits', vocal: 'avis vocal', extv: 'extrait', err: 'Le message ne se charge pas. Réessayez dans un instant.' },
  en: { tag: 'Voice message in French', dur: 'Voice', cuts: ' · excerpts', play: 'Listen to the message from', pause: 'Pause', pos: 'Position in the message', film: 'Watch the ad', tous: 'See all reviews', court: 'All reviews', ext: 'excerpt', exts: 'excerpts', vocal: 'voice review', extv: 'excerpt', err: 'The message isn’t loading. Please try again in a moment.' },
};
let conf = null, audios = [];
const taire = sauf => { for (const x of audios) if (x !== sauf && !x.paused) x.pause(); };

// ---------- Ce que mes clients m'ont dit : un seul lecteur. L'avis choisi en grand, les quatre phrases toujours visibles ----------
const sec = document.getElementById('avis'), $$ = (q, r = sec) => (r ? [...r.querySelectorAll(q)] : []);
const vues = Object.fromEntries($$('.ma-vue').map(v => [v.dataset.ma, v])), lignes = $$('.ma-ligne'), CALME = matchMedia('(prefers-reduced-motion: reduce)');
const riche = t => esc(t).replace(/\*([^*]+)\*/g, '<em>$1</em>');
let choisi = null, enVue = false;

function avis() {
  if (!sec || !conf) return;
  taire(); audios = [];
  for (const l of lignes) { const id = l.dataset.va, v = vues[id], d = conf.voices?.find(x => x.id === id); if (!v.classList.contains('ma-vue-voix')) continue;
    const ok = !!d?.src && d.on !== false; l.parentNode.hidden = v.hidden = !ok; v.son = v.bascule = null; if (ok) lecteur(v, d, l); }
  if (!choisi || vues[choisi].hidden) choisir(lignes.find(l => !l.parentNode.hidden).dataset.va);
  enHaut((conf.voices || []).map(d => vues[d.id]));
}

function lire(v, on) { const b = $('[data-lire]', v); if (!b) return; v.classList.toggle('texte', on); $('.ma-tout', v).hidden = !on; b.setAttribute('aria-expanded', on); }

function choisir(id) {
  choisi = id;
  for (const [k, v] of Object.entries(vues)) { const la = k === id; v.classList.toggle('la', la); v.inert = !la; if (!la) { v.son?.pause(); lire(v, false); } }
  for (const l of lignes) l.dataset.va === id ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current');
  for (const h of $$('.ma-halo i')) h.classList.toggle('la', h.dataset.de === id);
  films();
}

// la pub du client tourne, muette, à côté de son avis : seulement quand on la voit
function films() {
  for (const f of $$('.ma-pub video')) { const on = enVue && !TIKTOK && !CALME.matches && f.closest('.ma-vue').dataset.ma === choisi;
    if (on) { if (!f.src) f.src = f.dataset.src; f.play().then(() => f.classList.add('va')).catch(() => {}); } else f.pause(); }
}

if (sec) {
  // un vocal se lance dès qu'on touche sa ligne ; un second appui le met en pause
  for (const l of lignes) l.addEventListener('click', () => { const v = vues[l.dataset.va]; choisir(l.dataset.va); v.bascule?.(); });
  for (const b of $$('[data-lire]')) b.addEventListener('click', () => { const v = b.closest('.ma-vue'); lire(v, !v.classList.contains('texte')); });
  if (TIKTOK) for (const a of $$('.ma-pub')) { a.removeAttribute('data-play'); a.removeAttribute('role'); } // dans TikTok, le lien mène à la carte de la vidéo
  new IntersectionObserver(E => { enVue = E.at(-1).isIntersecting; sec.classList.toggle('en-vue', enVue); films(); }, { threshold: .15 }).observe($('.ma-lecteur', sec));
  // le message d'origine en grand, la phrase surlignée
  const boite = $('.ma-boite', sec), cadre = $('.ma-boite-c', sec);
  for (const b of $$('[data-voir]')) b.addEventListener('click', () => {
    const id = b.dataset.voir; taire();
    cadre.replaceChildren($('.ma-piece .ma-cap', vues[id]).cloneNode(true)); $('img', cadre).alt = $('.ma-q', vues[id]).textContent.trim();
    for (const t of $$('[data-pour]')) t.hidden = t.dataset.pour !== id;
    boite.showModal(); boite.scrollTop = 0;
  });
  $('.ma-boite-x', sec).addEventListener('click', () => boite.close());
  boite.addEventListener('click', e => { if (e.target === boite) boite.close(); });
}
// une pub qu'on ouvre coupe le vocal
{ const lect = document.getElementById('player'); if (lect) new MutationObserver(() => { if (!lect.hidden) taire(); }).observe(lect, { attributes: true, attributeFilter: ['hidden'] }); }

// 28 déc. — un vocal s'écoute dès le haut de la page : config.json → voixEnHaut (txm ; s'il est retiré, l'autre prend sa place). Même son que dans les avis, donc jamais deux lectures en même temps. La phrase dite s'affiche.
function enHaut(L) {
  const box = $('[data-hv]'), ok = b => b && !b.hidden && b.son, k0 = conf.voices.findIndex(v => v.id === conf.voixEnHaut), i = ok(L[k0]) ? k0 : L.findIndex(ok); if (!box) return;
  box.hidden = i < 0; if (i < 0) { box.innerHTML = ''; return; }
  const v = conf.voices[i], H = v.haut?.src ? v.haut : null, a = H ? new Audio() : L[i].son, M = MOTS[lang()], nom = esc(pick(v.name)), t0 = `<span class="hv-long">${esc(pick(v.hook) || '')}</span><span class="hv-court">${esc(pick(v.hookCourt) || pick(v.hook) || '')}</span>`, marks = v.haut?.marks || v.marks, dites = [].concat(pick(v.haut?.text) || pick(v.text) || []).map(t => esc(t).replace(/\*/g, '')), P = H?.peaks || (v.peaks || []).filter((_, k) => k % 2 === 0), duree = H?.seconds || v.seconds || 0;
  // version courte du message (config.json → voices[].haut) : elle a son propre lecteur
  if (H) { a.preload = 'none'; a.src = H.src; audios.push(a); }
  box.innerHTML = `<button class="hv-play" type="button" aria-label="${M.play} ${nom}"><svg class="p" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg><svg class="s" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13M16 5.5v13"/></svg></button>
    <p class="hv-q">${t0}</p>
    <p class="hv-n"><b>${nom}</b><span class="hv-r">${esc(pick(v.role))}${H ? ', ' + (H.cuts ? M.exts : M.ext) : ''}</span><span class="hv-c">${H ? (H.entreprise ? esc(H.entreprise) + ', ' : '') + (H.cuts ? M.exts : M.extv) : esc(pick(v.role)).split(',')[0] + ', ' + M.vocal}</span></p>
    <span class="hv-o" aria-hidden="true">${P.map(p => `<i style="--h:${p}"></i>`).join('')}</span><span class="hv-t">${mmss(duree)}</span>
    <a class="hv-go" href="#avis"><span>${M.court}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5.5l6.5 6.5L9 18.5"/></svg></a>
    <a class="hv-all" href="#avis"><span>${M.tous}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg></a>`;
  const b = $('.hv-play', box), q = $('.hv-q', box), t = $('.hv-t', box), bars = [...$('.hv-o', box).children]; let ici = -1;
  const peindre = () => { const d = (isFinite(a.duration) && a.duration) || duree || 1, k = a.currentTime / d, n = a.paused || !marks ? -1 : marks.findLastIndex(m => a.currentTime >= m);
    box.style.setProperty('--k', k.toFixed(4)); bars.forEach((e, j) => e.classList.toggle('lu', (j + .5) / bars.length <= k)); t.textContent = mmss(a.currentTime > .05 ? a.currentTime : Math.round(d));
    if (n !== ici) { ici = n; q.textContent = ''; q.insertAdjacentHTML('beforeend', n < 0 || !dites[n] ? t0 : dites[n]); q.classList.toggle('dit', n >= 0); } };
  b.addEventListener('click', () => { if (!H) { L[i].bascule(); return; } if (!a.paused) { a.pause(); return; } if (a.error) a.load(); a.play().catch(() => {}); });
  if (H) { a.addEventListener('play', () => { taire(a); for (const f of document.querySelectorAll('video')) if (!f.muted && !f.paused) f.pause(); }); a.addEventListener('ended', () => { a.currentTime = 0; peindre(); }); }
  for (const e of ['play', 'pause', 'ended', 'seeked', 'timeupdate']) a.addEventListener(e, () => { box.classList.toggle('lit', !a.paused); b.setAttribute('aria-label', a.paused ? `${M.play} ${nom}` : M.pause); peindre(); });
}

function lecteur(v, d, ligne) {
  const M = MOTS[lang()], nom = esc(pick(d.name)), onb = d.peaks.map(p => `<i style="--h:${p}"></i>`).join(''), fil = $('.ma-fil', v), tout = $('.ma-tout', v), dit = [].concat(pick(d.text) || []), marks = d.marks || [];
  v.classList.remove('en-cours', 'lit'); ligne.classList.remove('joue'); lire(v, false);
  $('[data-nom]', v).textContent = pick(d.name); $('[data-role]', v).textContent = pick(d.role); $('[data-duree]', ligne).textContent = `${M.dur} ${mmss(d.seconds)}`;
  $('[data-genre]', v).innerHTML = `${M.tag}${d.cuts ? `<span class="ma-plus">${M.cuts}</span>` : ''}`; $('.ma-pub', v).setAttribute('aria-label', `${M.film} : ${pick(d.name)}`);
  $('.ma-lect', v).innerHTML = `<button class="ma-play" type="button" aria-label="${M.play} ${nom}"><svg class="l plein" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg><svg class="s" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13M16 5.5v13"/></svg></button>
    <div class="ma-onde" role="slider" tabindex="0" aria-label="${M.pos}" aria-valuemin="0" aria-valuemax="${d.seconds}" aria-valuenow="0" aria-valuetext="0:00"><span class="ma-barres">${onb}</span><span class="ma-barres lu">${onb}</span></div>
    <span class="ma-temps">${mmss(d.seconds)}</span>`;
  const b = $('.ma-play', v), onde = $('.ma-onde', v), temps = $('.ma-temps', v), rangs = $$('.ma-barres', v).map(r => [...r.children]);
  tout.innerHTML = dit.map(t => `<span>${riche(t)}</span>`).join(' '); const spans = [...tout.children]; let ici = -1, raf = 0, touche = [];
  const a = new Audio(); a.preload = 'none'; a.src = d.src; audios.push(a); v.son = a;
  const duree = () => (isFinite(a.duration) && a.duration) || d.seconds || 1;
  // les barres se soulèvent autour de la voix, et le bouton bat avec elle
  const vague = k => { for (const i of touche) for (const r of rangs) r[i].style.transform = ''; touche = []; if (a.paused || CALME.matches) { b.style.removeProperty('--v'); return; }
    const n = d.peaks.length, c = k * n; for (let i = Math.max(0, Math.floor(c - 5)); i < Math.min(n, c + 5); i++) { const z = 1 + .75 * Math.exp(-(((i + .5 - c) / 2) ** 2)); for (const r of rangs) r[i].style.transform = `scaleY(${z.toFixed(3)})`; touche.push(i); }
    b.style.setProperty('--v', (d.peaks[Math.min(n - 1, Math.floor(c))] || 0).toFixed(2)); };
  const peindre = () => { const t = a.currentTime, on = v.classList.contains('en-cours'), k = t / duree(), n = on ? marks.findLastIndex(m => t >= m) : -1;
    onde.style.setProperty('--k', k.toFixed(4)); temps.textContent = mmss(on ? t : d.seconds); onde.setAttribute('aria-valuenow', Math.round(t)); onde.setAttribute('aria-valuetext', mmss(t)); vague(k);
    if (n === ici) return; ici = n; if (n >= 0) { fil.innerHTML = riche(dit[n]); fil.style.animation = 'none'; void fil.offsetWidth; fil.style.animation = ''; } spans.forEach((x, i) => x.classList.toggle('dite', i === n)); };
  const boucle = () => { peindre(); raf = a.paused ? 0 : requestAnimationFrame(boucle); };
  const etat = on => { v.classList.toggle('lit', on); ligne.classList.toggle('joue', on); b.setAttribute('aria-label', on ? M.pause : `${M.play} ${nom}`); if (on && !raf) boucle(); };
  const rate = () => { a.pause(); etat(false); if (!$('.ma-err', v)) temps.insertAdjacentHTML('afterend', `<p class="ma-err" role="status">${M.err}</p>`); };
  v.bascule = () => { if (!a.paused) { a.pause(); return; } $('.ma-err', v)?.remove(); if (a.error) a.load(); a.play().catch(e => { if (e?.name !== 'AbortError') rate(); }); };
  b.addEventListener('click', v.bascule);
  // jamais deux sons à la fois : un vocal coupe l'autre et une pub qui a le son, et l'inverse
  a.addEventListener('play', () => { taire(a); for (const f of document.querySelectorAll('video')) if (!f.muted && !f.paused) f.pause(); v.classList.add('en-cours'); etat(true); });
  a.addEventListener('pause', () => { etat(false); peindre(); });
  a.addEventListener('timeupdate', () => { if (document.hidden) peindre(); });
  a.addEventListener('ended', () => { a.currentTime = 0; v.classList.remove('en-cours'); etat(false); peindre(); });
  // se déplacer dans le message : au doigt, à la souris ou au clavier
  const aller = k => { const x = Math.max(0, Math.min(.995, k)) * duree(), pose = () => { a.currentTime = x; v.classList.add('en-cours'); peindre(); }; if (a.readyState) pose(); else { a.addEventListener('loadedmetadata', pose, { once: true }); if (a.paused) a.load(); } };
  const viser = e => { const r = onde.getBoundingClientRect(); aller((e.clientX - r.left) / r.width); };
  onde.addEventListener('pointerdown', e => { if (e.button) return; onde.setPointerCapture(e.pointerId); viser(e); });
  onde.addEventListener('pointermove', e => { if (onde.hasPointerCapture(e.pointerId)) viser(e); });
  onde.addEventListener('keydown', e => { const pas = { ArrowRight: 3, ArrowUp: 3, ArrowLeft: -3, ArrowDown: -3 }[e.key]; if (pas) { e.preventDefault(); aller((a.currentTime + pas) / duree()); } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); v.bascule(); } });
}

// ---------- Comment ça se passe : l'écran d'atelier joue les trois étapes, l'une après l'autre ; un appui sur une étape y va ----------
const at = $('[data-atelier]');
if (at) {
  const S = $$('.at-s', at), B = $$('[data-etape]', at), film = $('video', at), D = [7000, 7000, 5600], F = 1, T = D.reduce((x, y) => x + y);
  let n = 0, t = 0, attente = 0, avant = 0, vu = false, stop = CALME.matches, raf = 0;
  const poser = () => { at.style.setProperty('--q', (t / D[n]).toFixed(4)); at.style.setProperty('--p', ((D.slice(0, n).reduce((x, y) => x + y, 0) + t) / T).toFixed(4)); };
  const marche = () => vu && !stop && !document.hidden;
  if (TIKTOK) S[F].classList.add('fixe'); // dans TikTok, aucune vidéo ne part seule (sinon elle s'ouvre en grand) : l'image « avant / après » la remplace
  const charger = () => { if (!film.src && !TIKTOK && !CALME.matches) { film.src = film.dataset.src; film.preload = 'auto'; film.load(); } }; // la vidéo se charge pendant l'étape 1, jamais avant que l'écran soit visible
  const jouer = () => { if (n === F && marche() && !TIKTOK) film.play().then(() => film.classList.add('va')).catch(e => { if (e?.name !== 'AbortError') S[F].classList.add('fixe'); }); else film.pause(); }; // lecture refusée (téléphone en économie d'énergie) : l'image « avant / après » remplace la vidéo
  const aller = i => { n = i; t = 0; at.dataset.n = i;
    S.forEach((s, k) => s.classList.toggle('la', k === i)); B.forEach((b, k) => { k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); b.classList.toggle('fait', k < i); });
    if (i === F) { charger(); S[F].classList.remove('fini', 'tout'); if (film.readyState) film.currentTime = 0; }
    jouer(); poser(); };
  const tic = now => { if (!marche()) { raf = 0; return; } const pas = Math.min(80, now - avant); avant = now;
    // étape 2 : c'est le film qui donne l'heure, pour que les mots tombent toujours juste, même si la vidéo tarde un peu
    if (n === F && !S[F].classList.contains('fixe') && !film.ended && (film.readyState > 1 || (attente += pas) < 4000)) { t = film.currentTime * 1000; S[F].classList.toggle('fini', t > 2700); S[F].classList.toggle('tout', t > 3260); } else { t += pas; if (n !== F) attente = 0; }
    if (t >= D[n]) aller((n + 1) % S.length); else poser(); raf = requestAnimationFrame(tic); };
  const etat = () => { at.classList.toggle('marche', marche()); at.classList.toggle('stop', stop); jouer(); if (marche() && !raf) { avant = performance.now(); raf = requestAnimationFrame(tic); } };
  B.forEach((b, i) => b.addEventListener('click', () => { if (!CALME.matches) stop = false; aller(i); etat(); }));
  $('.at-pause', at).addEventListener('click', () => { stop = !stop; etat(); });
  document.addEventListener('visibilitychange', etat);
  new IntersectionObserver(E => { vu = E.at(-1).isIntersecting; if (vu) charger(); etat(); }, { threshold: .35 }).observe($('.at-ecran', at));
  aller(CALME.matches ? F : 0); etat();
}

fetch('/config.json', { cache: 'no-store' }).then(r => r.json()).then(c => { conf = c; avis(); }).catch(() => {});
new MutationObserver(avis).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

// /pub au téléphone (lecteur de x2.js) : canette et montre finissent sur d'anciens écrans de prix, on s'arrête juste avant, comme app.js.
const COUPES = { canette: 20.4, montre: 16.8 };
document.addEventListener('timeupdate', e => {
  const v = e.target; if (!v.classList?.contains('xpv')) return;
  const cle = (v.currentSrc || v.src).split('/').pop().split('.')[0], fin = COUPES[cle];
  if (fin && v.currentTime >= fin) v.dispatchEvent(new Event('ended')); // x2.js referme alors la vidéo, même en plein écran
}, true);

// Le message WhatsApp déjà écrit suit la langue de la page.
function liensWa() {
  const m = lang() === 'en' ? 'Hello, I have a question about my ad.' : 'Bonjour, j’ai une question pour ma pub.';
  for (const a of document.querySelectorAll('a[href*="wa.me/"][href*="text="]:not([data-dev])')) a.href = a.href.split('?')[0] + '?text=' + encodeURIComponent(m);
}
liensWa();
new MutationObserver(liensWa).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

// Une pub lancée avec le son coupe le vocal, où qu'elle joue (lecteur du site ou carte de /pub).
document.addEventListener('play', e => { if (!e.target.muted) taire(e.target); }, true);

// Au clavier : Entrée ou Espace ouvre une pub sélectionnée.
document.addEventListener('keydown', e => {
  const c = e.target.closest?.('[data-play][role="button"]'); if (!c || c !== e.target || e.defaultPrevented || c.closest('.xsafe')) return;
  if (e.key === ' ' || (e.key === 'Enter' && c.tagName !== 'A')) { e.preventDefault(); c.click(); }
});

// Descriptions des vidéos pour les lecteurs d'écran, dans la langue de la page.
const FILMS = { restaurant: 'restaurant, client project', taxis: 'taxi app, client project', rénovation: 'home renovation, client project', agence: 'agency, client project', trading: 'trading, client project', caillou: '“The stone”, studio film', 'En face': '“Next door”, studio film' };
function descriptions() {
  for (const c of document.querySelectorAll('.x2 .vcard[aria-label]')) {
    c.dataset.fr ||= c.getAttribute('aria-label');
    const k = Object.keys(FILMS).find(m => c.dataset.fr.includes(m));
    c.setAttribute('aria-label', lang() === 'en' && k ? `Watch with sound: ${FILMS[k]}` : c.dataset.fr);
  }
}
descriptions();
new MutationObserver(descriptions).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
