export const GIF_LECTURE_DEFAUT = '/personnages/street-fighter-ryu.gif';

/** Un accent combiné reste attaché à sa lettre. Repli pour les anciens Android. */
export function decouperCaracteres(texte) {
  const source = String(texte ?? '').replace(/\r\n?/g, '\n');
  if (typeof Intl.Segmenter === 'function') {
    return Array.from(new Intl.Segmenter('fr', { granularity: 'grapheme' }).segment(source), (item) => item.segment);
  }
  return source.match(/\P{M}\p{M}*|\p{M}+/gu) || [];
}

/** Les lignes viennent exclusivement des rectangles rendus par le navigateur. */
export function mesurerLettres(rectangles, origine) {
  let ligne = -1;
  let haut = -Infinity;
  return rectangles.map((r) => {
    if (Math.abs(r.top - haut) > 2) { ligne++; haut = r.top; }
    return { gauche: r.left - origine.left, droite: r.right - origine.left,
      y: (r.top + r.bottom) / 2 - origine.top, hauteur: r.bottom - r.top, ligne };
  });
}

/** La progression est attachée aux caractères, jamais aux anciens pixels. */
export function positionLecture(mesures, progression) {
  if (!mesures.length) return null;
  const avance = Math.max(0, Math.min(mesures.length, progression));
  const index = Math.min(mesures.length - 1, Math.floor(avance));
  const lettre = mesures[index];
  const suivante = mesures[index + 1];
  const fraction = avance >= mesures.length ? 1 : avance - index;
  // Le retour à la ligne est un saut direct, sans trajet diagonal ni retour animé.
  const fin = suivante?.ligne === lettre.ligne ? suivante.gauche : lettre.droite;
  return { x: lettre.gauche + (fin - lettre.gauche) * fraction,
    y: lettre.y, hauteur: lettre.hauteur, ligne: lettre.ligne,
    // Le personnage reste à gauche de la prochaine lettre encore visible.
    effacees: Math.ceil(avance) };
}
