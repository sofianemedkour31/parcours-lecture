// Un seul requestAnimationFrame pilote le repère, l'effacement et le chronomètre.
import { el, ajouter, formaterDuree } from '../ui.js';
import { compterMots } from '../lib/texte.js';
import { decouperCaracteres, mesurerLettres, positionLecture, GIF_LECTURE_DEFAUT } from '../lib/lecture-effacement.js';
import { jouer } from '../sons.js';
import { dire, taire } from '../voix.js';

const TAILLES = [24, 28, 32, 38, 44];

export function monterLecture(zone, { texte, parcours, finir }) {
  const conseil = Number(texte.activites?.lecture?.vitesse || parcours.reglages?.vitesse || 60);
  let vitesse = Math.max(10, Math.min(300, Number.isFinite(conseil) ? conseil : 60));
  let taille = 1;
  let progression = 0;
  let effacees = 0;
  let cumul = 0;
  let enCours = false;
  let termine = false;
  let detruit = false;
  let animation = null;
  let precedent = null;
  let mesuresSales = true;
  let mesures = [];
  let ligneAffichee = -1;
  const nbMots = compterMots(texte.texte);
  const lettres = [];
  const passage = el('div', { class: 'effacement-texte', 'aria-hidden': 'true' });
  for (const caractere of decouperCaracteres(texte.texte)) {
    if (/\s/u.test(caractere)) passage.append(document.createTextNode(caractere));
    else {
      const lettre = el('span', { class: 'effacement-lettre' }, caractere);
      lettres.push(lettre);
      passage.append(lettre);
    }
  }
  const messageGif = el('p', { class: 'effacement-message', role: 'status' });
  const personnage = el('img', {
    class: 'effacement-personnage', src: texte.activites?.lecture?.gif || GIF_LECTURE_DEFAUT,
    alt: '', 'aria-hidden': 'true', draggable: 'false', hidden: true,
    onerror: () => {
      if (personnage.getAttribute('src') !== GIF_LECTURE_DEFAUT) {
        personnage.src = GIF_LECTURE_DEFAUT;
        messageGif.textContent = 'Le GIF choisi est indisponible. Le personnage par défaut est utilisé.';
      } else {
        personnage.style.visibility = 'hidden';
        messageGif.textContent = 'Le personnage est indisponible. Recharge la page pour le retrouver.';
      }
    },
  });
  const scene = el('div', { class: 'effacement-scene' }, passage, personnage);
  const papier = el('div', {
    class: 'papier lecture-effacement', style: { '--taille': `${TAILLES[taille]}px` },
    role: 'region', 'aria-label': 'Texte de lecture', tabindex: '0',
  }, el('span', { class: 'lecture-accessible' }, texte.texte), scene);
  const chrono = el('span', { class: 'chrono', 'aria-label': 'Temps de lecture', 'aria-live': 'off' }, '0:00');
  const statut = el('p', { class: 'effacement-statut', role: 'status' }, 'Tout le texte est visible. Prêt à lire ?');
  const boutonLire = el('button', { class: 'btn-px btn-principal', onclick: () => enCours ? pause() : lancer() }, 'Démarrer');
  const entreeVitesse = el('input', {
    class: 'effacement-vitesse', type: 'range', min: 10, max: 300, step: 1,
    value: vitesse, 'aria-label': 'Vitesse en mots par minute',
    oninput: (e) => { vitesse = Number(e.target.value); majVitesse(); },
  });
  const valeurVitesse = el('output', { class: 'vitesse' });
  const autreActivite = el('button', { class: 'btn-px', hidden: true, onclick: finir }, 'Autre activité');
  const boutonPetit = el('button', { class: 'btn-px btn-carre', 'aria-label': 'Texte plus petit', onclick: () => changerTaille(-1) }, 'a');
  const boutonGrand = el('button', { class: 'btn-px btn-carre grand', 'aria-label': 'Texte plus grand', onclick: () => changerTaille(1) }, 'A');
  ajouter(zone,
    el('div', { class: 'activite-entete' }, el('h2', {}, texte.titre),
      el('p', { class: 'consigne' }, 'Lecture avec effacement'),
      el('p', { class: 'consigne-dir' }, 'Lis avant le passage du personnage : les lettres disparaissent derrière son bord avant.')),
    el('div', { class: 'commandes' }, boutonLire,
      el('button', { class: 'btn-px', onclick: reafficher }, 'Tout réafficher'),
      el('label', { class: 'groupe-vitesse effacement-reglage' }, 'Vitesse', entreeVitesse, valeurVitesse),
      el('div', { class: 'groupe-vitesse', role: 'group', 'aria-label': 'Taille du texte' }, boutonPetit, boutonGrand),
      el('button', { class: 'btn-px', onclick: () => { pause(); dire(texte.texte, { vitesse: 0.85 }); } }, 'Écouter'), chrono),
    papier, statut, messageGif, autreActivite,
    el('p', { class: 'effacement-source' }, 'Personnage par défaut : ',
      el('a', { href: 'https://tenor.com/view/street-fighter-ryu-gif-21021314', target: '_blank', rel: 'noopener noreferrer' }, 'Street Fighter · Tenor')));
  majVitesse();

  function majVitesse() {
    valeurVitesse.textContent = `${vitesse} mots/min`;
    entreeVitesse.setAttribute('aria-valuetext', `${vitesse} mots par minute`);
  }

  function programmer() {
    if (!detruit && animation === null) animation = requestAnimationFrame(animer);
  }

  function invalider() { mesuresSales = true; programmer(); }

  function animer(maintenant) {
    animation = null;
    if (detruit) return;
    if (mesuresSales) {
      // Coordonnées dans la scène : elles restent valables pendant le défilement.
      const origine = scene.getBoundingClientRect();
      mesures = mesurerLettres(lettres.map((lettre) => lettre.getBoundingClientRect()), origine);
      mesuresSales = false;
      ligneAffichee = -1;
    }
    if (enCours && precedent !== null) {
      const ecoule = Math.max(0, maintenant - precedent);
      cumul += ecoule;
      // La durée totale vaut nbMots / vitesse, quelle que soit la mise en page.
      progression = Math.min(lettres.length, progression + ecoule * vitesse * lettres.length / (60000 * Math.max(1, nbMots)));
    }
    precedent = enCours ? maintenant : null;
    dessiner();
    if (enCours && progression >= lettres.length) {
      enCours = false;
      termine = true;
      precedent = null;
      boutonLire.textContent = 'Démarrer';
      autreActivite.hidden = false;
      statut.textContent = `Texte terminé ! Tu as lu ${nbMots} mots en ${formaterDuree(cumul)}.`;
      jouer('victoire');
    }
    if (enCours) programmer();
  }

  function dessiner() {
    const position = positionLecture(mesures, progression);
    if (!position) { boutonLire.disabled = true; return; }
    boutonLire.disabled = false;
    // Aucun retrait du DOM : les lettres gardent toutes leur place.
    while (effacees < position.effacees) lettres[effacees++].style.visibility = 'hidden';
    personnage.hidden = false;
    personnage.style.left = `${position.x}px`;
    personnage.style.top = `${position.y}px`;
    personnage.style.height = `${position.hauteur}px`;
    chrono.textContent = formaterDuree(cumul);
    if (ligneAffichee !== position.ligne) {
      ligneAffichee = position.ligne;
      const haut = position.y - position.hauteur / 2;
      const bas = position.y + position.hauteur / 2;
      if (haut < papier.scrollTop || bas > papier.scrollTop + papier.clientHeight) {
        papier.scrollTop = Math.max(0, haut - papier.clientHeight * 0.25);
      }
      // Sur petit écran, le papier peut lui-même être coupé par la vue défilante.
      // Le repère doit rester visible dans tous ses conteneurs, y compris celui-ci.
      personnage.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'auto' });
    }
  }

  function lancer() {
    taire();
    if (!lettres.length) return;
    if (termine) reafficher();
    enCours = true;
    precedent = performance.now();
    boutonLire.textContent = 'Pause';
    statut.textContent = 'Lecture en cours. Lis le texte avant qu’il ne s’efface.';
    programmer();
  }

  function pause() {
    if (!enCours) return;
    enCours = false;
    precedent = null;
    if (animation !== null) cancelAnimationFrame(animation);
    animation = null;
    boutonLire.textContent = 'Reprendre';
    statut.textContent = 'Lecture en pause.';
  }

  function reafficher() {
    pause();
    taire();
    progression = 0;
    effacees = 0;
    cumul = 0;
    termine = false;
    for (const lettre of lettres) lettre.style.visibility = '';
    boutonLire.textContent = 'Démarrer';
    chrono.textContent = '0:00';
    autreActivite.hidden = true;
    statut.textContent = 'Tout le texte est visible. Prêt à lire ?';
    papier.scrollTop = 0;
    ligneAffichee = -1;
    invalider();
  }

  function changerTaille(delta) {
    taille = Math.max(0, Math.min(TAILLES.length - 1, taille + delta));
    papier.style.setProperty('--taille', `${TAILLES[taille]}px`);
    boutonPetit.disabled = taille === 0;
    boutonGrand.disabled = taille === TAILLES.length - 1;
    invalider();
  }

  const surVisibilite = () => { if (document.hidden) pause(); };
  const observateur = typeof ResizeObserver === 'function' ? new ResizeObserver(invalider) : null;
  observateur?.observe(passage);
  window.addEventListener('resize', invalider);
  document.addEventListener('visibilitychange', surVisibilite);
  document.fonts?.addEventListener?.('loadingdone', invalider);
  document.fonts?.ready.then(() => { if (!detruit) invalider(); });
  programmer();
  return () => {
    detruit = true;
    if (animation !== null) cancelAnimationFrame(animation);
    observateur?.disconnect();
    window.removeEventListener('resize', invalider);
    document.removeEventListener('visibilitychange', surVisibilite);
    document.fonts?.removeEventListener?.('loadingdone', invalider);
    taire();
  };
}
