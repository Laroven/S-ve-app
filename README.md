# Verdure — prototype d'application (iPhone)

Prototype interactif de l'application du potager connecté Verdure : 19 écrans reliés,
transitions, interactions et données simulées.

- **Sur ordinateur** : l'application s'affiche dans un cadre d'iPhone 15, avec la liste des écrans à gauche.
- **Sur iPhone** : l'application s'ouvre en plein écran, sans cadre.

## Mettre en ligne avec GitHub Pages

1. Sur github.com, crée un dépôt (par ex. `seve-app`), en **Public**.
2. Dans le dépôt : **Add file → Upload files**, puis glisse **tout le contenu** du dossier
   `Seve-app` (index.html, app.js, screens.js, images.js, manifest.webmanifest et les dossiers
   assets, icons, screens). `index.html` doit être à la racine du dépôt. Clique sur **Commit changes**.
3. **Settings → Pages** : dans *Build and deployment*, choisis *Deploy from a branch*,
   branche `main`, dossier `/ (root)`, puis **Save**.
4. Après 1 à 2 minutes, l'adresse s'affiche en haut de la page Pages :
   `https://<ton-identifiant>.github.io/seve-app/`

## Ouvrir sur l'iPhone 15 comme une vraie app

1. Ouvre l'adresse dans **Safari**.
2. Touche **Partager** (carré avec flèche), puis **Sur l'écran d'accueil**, puis **Ajouter**.
3. Lance **Verdure** depuis l'écran d'accueil : l'app s'ouvre en plein écran, sans la barre de Safari.

## Remplacer les images par de vraies photos

1. Dépose tes photos dans le dossier `assets/` (JPG ou PNG).
2. Dans `images.js`, change le chemin correspondant, par ex.
   `basilic: 'assets/basilic.jpg',`
3. Renvoie les fichiers modifiés sur GitHub (Upload files) : le site se met à jour tout seul.

Cadrages conseillés : plantes en vertical (environ 3:4), plats en carré, feuillages en vertical.

## Modifier un écran

Les écrans sont dans `screens/*.dc.html` (même format que le canevas de design).
Après une modification, relance `python3 build.py` dans ce dossier pour régénérer `screens.js`.

## Contenu

| Fichier | Rôle |
|---|---|
| `index.html` | Page d'entrée, cadre iPhone et menu des écrans |
| `app.js` | Moteur du prototype (rendu, état, navigation, transitions) |
| `screens.js` | Les 19 écrans + la barre de navigation (généré) |
| `images.js` | Correspondance des images, à modifier pour mettre tes photos |
| `assets/` | Visuels actuels (rendus provisoires) |
| `icons/`, `manifest.webmanifest` | Icône et réglages pour l'écran d'accueil de l'iPhone |
