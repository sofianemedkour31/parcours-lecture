import assert from 'node:assert/strict';
import test from 'node:test';
import { decouperCaracteres, mesurerLettres, positionLecture } from '../src/lib/lecture-effacement.js';

const rect = (left, top, width = 12) => ({ left, right: left + width, top, bottom: top + 30 });
const origine = { left: 100, top: 200 };
const mesures = mesurerLettres([rect(150, 220), rect(165, 220), rect(150, 275), rect(180, 275)], origine);

test('les accents combinés et les sauts de ligne sont conservés', () => {
  assert.deepEqual(decouperCaracteres('e\u0301 !\r\nÀ'), ['e\u0301', ' ', '!', '\n', 'À']);
  assert.deepEqual(decouperCaracteres(null), []);
});

test('tout le texte est visible au départ et le bord avant précède la première lettre', () => {
  const depart = positionLecture(mesures, 0);
  assert.equal(depart.effacees, 0);
  assert.equal(depart.x, 50);
  assert.equal(depart.y, 35);
  assert.equal(depart.ligne, 0);
  assert.equal(positionLecture([], 0), null);
});

test('seules les lettres franchies disparaissent et le texte restant reste dégagé', () => {
  for (let progression = 0; progression < mesures.length; progression += 0.025) {
    const position = positionLecture(mesures, progression);
    assert.equal(position.effacees, Math.ceil(progression));
    for (const visible of mesures.slice(position.effacees)) {
      if (visible.ligne === position.ligne) assert.ok(position.x <= visible.gauche);
    }
  }
});

test('le passage à la ligne saute immédiatement devant la première lettre suivante', () => {
  const avant = positionLecture(mesures, 1.999);
  const apres = positionLecture(mesures, 2);
  assert.equal(avant.ligne, 0);
  assert.equal(apres.ligne, 1);
  assert.equal(apres.x, 50);
  assert.equal(apres.y, 90);
  assert.equal(apres.effacees, 2);
});

test('un changement de largeur ou de police conserve les caractères déjà franchis', () => {
  const nouvelles = mesurerLettres([rect(130, 210, 20), rect(130, 280, 20), rect(155, 280, 20), rect(130, 350, 20)], origine);
  const avant = positionLecture(mesures, 1.4);
  const apres = positionLecture(nouvelles, 1.4);
  assert.equal(apres.effacees, avant.effacees);
  assert.equal(apres.ligne, 1);
  assert.equal(apres.x, 40);
  assert.equal(apres.y, 95);
});

test('la dernière lettre disparaît et le personnage reste en fin de dernière ligne', () => {
  const fin = positionLecture(mesures, 1000);
  assert.equal(fin.effacees, mesures.length);
  assert.equal(fin.x, 92);
  assert.equal(fin.ligne, 1);
});
