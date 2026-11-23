import assert from 'node:assert/strict';
import test from 'node:test';
import { bornesGroupes, ciblesMaze, erreursMaze, erreursMazePhrases, motsLecture } from '../src/lib/activites-lecture.js';
import { erreursTexte } from '../src/lib/validation.js';
import { nettoyer } from '../api/_lib/generation.js';

const texte = 'Le matin, Pilou dort sur le lit. Puis le petit chat regarde les oiseaux dans le jardin.';

test('les groupes de souffle couvrent chaque mot une seule fois', () => {
  const groupes = ['Le matin,', 'Pilou dort', 'sur le lit.', 'Puis le petit chat', 'regarde les oiseaux', 'dans le jardin.'];
  const bornes = bornesGroupes(texte, groupes);
  assert.equal(bornes.length, groupes.length);
  assert.equal(bornes[0].debut, 0);
  assert.equal(bornes.at(-1).fin, motsLecture(texte).length - 1);
  assert.equal(bornesGroupes(texte, groupes.slice(0, -1)), null);
  assert.equal(bornesGroupes(texte, [...groupes, 'jardin']), null);
});

test('un groupe Albert trop long est découpé sans perdre de mots', () => {
  const proposition = [
    'Le matin, Pilou dort sur le lit. Puis le petit chat regarde',
    'les oiseaux dans le jardin.',
  ];
  const resultat = nettoyer({ groupesSouffle: proposition }, { texte, reglages: {} });
  const groupes = resultat.activites.lecture.groupes;
  assert.ok(bornesGroupes(texte, groupes));
  assert.ok(groupes.every((g) => motsLecture(g).length <= 8));
  assert.ok(resultat.alertes.some((a) => a.includes('Groupes de souffle : découpage ajusté')));
});

test('un découpage Albert incomplet donne des groupes à relire', () => {
  const resultat = nettoyer({ groupesSouffle: ['Le matin,', 'Pilou dort'] }, { texte, reglages: {} });
  assert.ok(bornesGroupes(texte, resultat.activites.lecture.groupes));
  assert.ok(resultat.alertes.some((a) => a.includes('Groupes de souffle : découpage ajusté')));
});

test('MAZE choisit environ un mot sur sept et exige deux distracteurs distincts', () => {
  const cibles = ciblesMaze(texte);
  assert.ok(cibles.length >= 2);
  const trous = cibles.map(({ index, mot }) => ({ index, choix: [mot, 'dragon', 'bateau'], bonne: 0 }));
  assert.deepEqual(erreursMaze(texte, trous), []);
  trous[0].choix[2] = 'dragon';
  assert.ok(erreursMaze(texte, trous).length);
});

test('les phrases à trou demandent une seule case et le bon mot du support', () => {
  const support = 'loup roue jupe fourmi journal';
  const phrases = [
    { phrase: 'Le ___ hurle dans la forêt.', choix: ['loup', 'roue', 'jupe'], bonne: 0 },
    { phrase: 'La ___ tourne sur le vélo.', choix: ['roue', 'fourmi', 'journal'], bonne: 0 },
  ];
  assert.deepEqual(erreursMazePhrases(support, phrases), []);
  phrases[0].phrase = 'Le ___ ___ hurle.';
  assert.ok(erreursMazePhrases(support, phrases).length);
  phrases[0].phrase = 'Le ___ hurle dans la forêt.';
  phrases[0].choix[0] = 'dragon';
  assert.ok(erreursMazePhrases(support, phrases).length);
});

test('un ancien texte validé sans MAZE reste publiable', () => {
  const ancien = { titre: 'Ancien texte', texte, activites: {
    lecture: { actif: true }, dictee: { actif: false }, comprehension: { actif: false }, motsMeles: { actif: false },
  } };
  assert.deepEqual(erreursTexte(ancien, {}), []);
});

test('les anciens groupes ne bloquent plus l’effacement, les choix MAZE restent validés', () => {
  const groupes = ['Le matin,', 'Pilou dort', 'sur le lit.', 'Puis le petit chat', 'regarde les oiseaux', 'dans le jardin.'];
  const trous = ciblesMaze(texte).map(({ index, mot }) => ({ index, choix: [mot, 'dragon', 'bateau'], bonne: 0 }));
  const t = { titre: 'Pilou', texte, activites: {
    lecture: { actif: true, groupes: [], groupesDemandes: true },
    dictee: { actif: false }, comprehension: { actif: false }, motsMeles: { actif: false },
    maze: { actif: true, trous },
  } };
  assert.deepEqual(erreursTexte(t, {}), []);
  t.activites.lecture.groupes = groupes;
  assert.deepEqual(erreursTexte(t, {}), []);
  t.activites.maze.trous[0].choix[1] = '';
  assert.match(erreursTexte(t, {}).join(' '), /MAZE/);
});
