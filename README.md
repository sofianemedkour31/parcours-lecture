# Parcours lecture

Application de lecture au look de console rétro. Elle propose 5 parcours et 5 activités par texte :

| Activité | Ce que fait l'élève |
|---|---|
| **Lire** | Lecture avec effacement : tout le texte est visible au départ, puis un personnage en GIF transparent avance et efface les lettres derrière son bord avant. Vitesse réglable de 10 à 300 mots/min, taille du texte, pause/reprise, réaffichage, modèle lu à voix haute et chronomètre. |
| **Dictée** | Il écoute un mot (normalement, lentement ou dans une phrase), puis l'écrit. Au 1er essai faux, il voit les lettres bien placées. Au 2e, le mot est montré et il le recopie. |
| **Comprendre** | Questions à 3 choix, lues à voix haute sur demande. Après une erreur, il reçoit un indice et peut relire le texte avec le passage utile surligné. |
| **Mots mêlés** | Grille générée à partir des mots choisis. Il glisse le doigt sur un mot, ou touche la première puis la dernière lettre. Un mode agrandi permet de zoomer, avec la liste des mots toujours affichée. |
| **Labyrinthe de lecture (MAZE)** | Dans les parcours 1 à 4, environ un mot sur sept est remplacé par trois choix. Dans le parcours NMD, l'élève complète de petites phrases à trou avec le bon mot parmi trois. |

Navigation : parcours → texte → activité. Le bouton **Retour**, la touche Échap et le bouton retour d'Android remontent d'un niveau.
Aucune donnée élève n'est enregistrée.

### Lecture avec effacement

**Démarrer**, **Pause** et **Reprendre** pilotent la lecture. **Tout réafficher** arrête la lecture, restaure toutes les lettres et remet le personnage et le chronomètre au départ. Changer la vitesse prend effet pendant la lecture. Changer la taille du texte ou la largeur de l'écran conserve la progression.

Chaque caractère est mesuré à l'écran. Le personnage suit les lignes réellement affichées et saute directement au début de la suivante. Son bord droit franchit chaque lettre avant de la masquer par `visibility: hidden`, sans modifier la mise en page. Son image reste derrière le texte encore visible. Une seule boucle `requestAnimationFrame` déplace le personnage, masque les lettres et met à jour le chronomètre. La vitesse en mots/min règle la durée totale du passage, avec une progression régulière en caractères. La lecture se met en pause si l'onglet est masqué.

Le texte se remplace dans le champ **Texte** du studio. La carte **Lecture avec effacement** permet de choisir la vitesse et de remplacer le personnage par l'adresse directe d'un GIF transparent (pas un code d'intégration Tenor). Un champ vide utilise le [GIF Street Fighter fourni](https://tenor.com/view/street-fighter-ryu-gif-21021314), inclus localement dans `public/personnages/street-fighter-ryu.gif`. Pour ajouter un autre fichier au projet, le placer dans `public/personnages/` et saisir son chemin, par exemple `/personnages/mon-personnage.gif`. Le choix est conservé lors d'une nouvelle préparation avec Albert et dans le contenu exporté ou publié.

## Studio enseignant : `/#/studio`

1. Entrez le **code studio** (variable `STUDIO_CODE`).
2. Choisissez un parcours et un texte déjà présent. Le titre et le passage sont prêts ; vous pouvez aussi ajouter vos propres textes avec **+ Texte**.
3. Cliquez sur **Préparer les activités avec Albert**. Mistral Small choisit les mots de dictée, les mots mêlés et la vitesse ; Gemma rédige les questions de compréhension et les distracteurs MAZE. Les deux appels sont effectués en parallèle, puis l'application vérifie et réunit leurs réponses. Un mot absent du texte est retiré et signalé.
4. Relisez et corrigez dans les cartes. Vous pouvez aussi désactiver une activité.
5. Cliquez sur **Valider ce texte**. Le studio vérifie les réponses et la grille ; toute modification ultérieure du texte ou de ses activités le repasse en brouillon.
6. Cliquez sur **Publier pour les élèves**. Seuls les textes validés deviennent visibles dans le mode élève. Si la publication n'est pas configurée, utilisez **Exporter le fichier** (voir plus bas).

Les réglages de chaque parcours (niveau, nombre de mots et de questions, sens de la grille, vitesse) servent à Albert. Le bouton « Préparer avec Albert les N textes sans activités » traite tout un parcours d'un coup.
Les 60 textes des quatre livrets cycle 3 sont enregistrés dans le studio, avec les textes du parcours NMD issus du livret cycle 2. Le travail en cours est gardé dans le navigateur de l'ordinateur enseignant. Une publication conserve aussi les textes sans activités dans le fichier de contenu ; le mode élève n'affiche que les textes validés. Si un ancien brouillon local existe, les nouveaux textes y sont ajoutés sans écraser les modifications précédentes.

## Mise en ligne sur Vercel

1. Créez un dépôt GitHub avec ce dossier, puis importez-le dans Vercel. Le préréglage **Vite** est détecté automatiquement.
2. Dans **Settings → Environment Variables**, ajoutez :

| Variable | Rôle |
|---|---|
| `ALBERT_API_KEY` | Votre clé Albert (DINUM). Elle reste côté serveur. |
| `STUDIO_CODE` | Le code à saisir pour utiliser le studio. Il protège votre quota Albert. |
| `ALBERT_MODEL` | Modèle principal pour la dictée, les mots mêlés et la vitesse. Recommandé : `mistral-small-3-2-24b-instruct-2506`. Si vide, un modèle de génération disponible est choisi. |
| `ALBERT_COMPREHENSION_MODEL` | Modèle pour les questions de compréhension et les distracteurs MAZE. Recommandé : `gemma-4-31b-it`. Si vide, le modèle principal est utilisé. |
| `GITHUB_TOKEN`, `GITHUB_REPO`, `GITHUB_BRANCH` | Facultatif : active le bouton **Publier**. |

3. Redéployez.

**Bouton Publier.** Créez un jeton GitHub *fine-grained* limité à ce dépôt, avec le droit *Contents : Read and write*. Indiquez `GITHUB_REPO` sous la forme `proprietaire/nom`. Le bouton écrit alors `public/contenu/parcours.json` dans le dépôt, et Vercel redéploie seul en 1 à 2 minutes.

**Sans bouton Publier.** Cliquez sur **Exporter le fichier**, remplacez `public/contenu/parcours.json` dans le dépôt par le fichier téléchargé, puis poussez la modification.

## Tester sur votre ordinateur

Il suffit d'avoir Node.js 18 ou plus récent :

```bash
node scripts/serveur-local.mjs
```

Ouvrez ensuite http://localhost:5174. Créez un fichier `.env` sur le modèle de `.env.example`. Avec `ALBERT_MOCK=1`, Albert est simulé, ce qui permet de tester le studio sans clé.
Ce serveur écoute uniquement sur votre ordinateur et ne sert ni `.env`, ni les scripts, ni les fonctions API comme fichiers statiques.
`npm run dev` (Vite) affiche l'application, mais pas les fonctions `/api`. Pour avoir les deux, utilisez `vercel dev` ou le serveur ci-dessus.

Pour ouvrir directement le bon mode avec Python (sans dépendance Python supplémentaire) :

```bash
python lancer.py studio
python lancer.py eleve
```

Le mode studio est choisi par défaut avec `python lancer.py`. Le script ouvre le navigateur et garde le serveur actif jusqu'à `Ctrl+C`. Si le serveur est déjà lancé, il ouvre simplement la page choisie.

## Structure

```
api/albert.js            relais vers Albert (clé côté serveur, contrôle du code studio)
api/_lib/generation.js   prompt envoyé à Albert + vérification de sa réponse
api/publier.js           écriture de parcours.json dans GitHub
api/statut.js            vérification du code studio
public/contenu/parcours.json   tout le contenu (parcours, textes, activités)
src/main.js              navigation élève
src/activites/           lecture, dictée, compréhension, mots mêlés
src/studio/              studio enseignant
src/lib/                 traitement du texte, génération de la grille
```

## Format du contenu

```json
{
  "parcours": [{
    "id": 1, "nom": "Parcours 1", "couleur": "vert",
    "reglages": { "niveau": "CP", "nbMotsDictee": 6, "nbQuestions": 4, "nbMotsMeles": 6, "directions": "simple", "vitesse": 45 },
    "textes": [{
      "id": "…", "titre": "…", "texte": "…", "valide": true,
      "activites": {
        "lecture": { "actif": true, "vitesse": 45, "gif": "/personnages/street-fighter-ryu.gif" },
        "dictee": { "actif": true, "mots": [{ "mot": "chat", "phrase": "Léo a un petit chat gris." }] },
        "comprehension": { "actif": true, "questions": [{ "question": "…", "choix": ["juste", "faux", "faux"], "bonne": 0, "indice": "…", "extrait": "…" }] },
        "motsMeles": { "actif": true, "mots": ["chat", "pelote"], "directions": "simple" },
        "maze": { "actif": true, "trous": [{ "index": 6, "choix": ["dort", "court", "chante"], "bonne": 0 }] }
      }
    }]
  }]
}
```

Les 67 textes sont publiés et disposent chacun des cinq activités. Les parcours 1 à 4 contiennent chacun les 15 textes de leur livret cycle 3. Le parcours NMD contient les sept supports du livret cycle 2. Les supports 1 et 2 conservent leurs listes de syllabes et de mots ; la compréhension y prend la forme de petites définitions. Les supports 3 à 7 reprennent les phrases et récits du livret avec des questions sur leur contenu. MAZE propose des phrases à trou dans les sept supports. Tous sont validés avec leurs cinq activités.

Pour les phrases à trou, `maze` utilise `mode: "phrases"` et un tableau `phrases` d'objets `{ "phrase": "La ___ tourne.", "choix": ["roue", "lune", "jupe"], "bonne": 0 }`. Les trois choix doivent figurer dans le support ; le premier est la bonne réponse avant le mélange affiché à l'élève.
