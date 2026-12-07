# family-drive

Transforme une vieille tablette en cadre photo, alimenté par un dossier Google Drive partagé.

- `apps-script/Code.gs` : web app Google Apps Script qui liste les images d'un dossier Drive (JSON).
- `public/index.html` : page plein écran qui fait défiler les photos (ES5, compatible vieux Android).
- `.github/workflows/pages.yml` : publie `public/` sur GitHub Pages à chaque push sur `main`.

> **Confidentialité** : ce dépôt est public. Ne jamais y commiter l'ID du dossier Drive
> ni l'URL `/exec` du script — l'un comme l'autre donne accès aux photos.
> L'ID vit seulement dans Apps Script, l'URL seulement dans le lien de la tablette.

## Mise en route

1. Partager le dossier Drive en lecture « Tous les utilisateurs disposant du lien ».
2. script.google.com > Nouveau projet > coller `apps-script/Code.gs`, remplir `DOSSIERS` (dans Apps Script uniquement).
3. Déployer > Application Web (Exécuter en tant que : Moi ; Accès : Tout le monde). Copier l'URL `/exec`.
4. Settings > Pages > Source : GitHub Actions. Chaque push publie la page sur
   https://vincentleray.github.io/family-drive/
5. Sur la tablette, ouvrir le lien avec l'URL du script et l'ajouter à l'écran d'accueil.

## Paramètres d'URL

`api` (obligatoire), `dossier`, `duree` (s), `max` (photos récentes en rotation, défaut 50, 0 = toutes),
`recentes` (photos du double tap, défaut 30), `maj` (min), `horloge=1`, `fond=0`.

## Utilisation

- Tap : plein écran, puis photo suivante.
- Double tap : les 30 dernières photos dans l'ordre, puis retour à l'aléatoire.
- Les photos récentes reviennent plus souvent ; une photo ajoutée au dossier passe en premier.

Ex. : `https://vincentleray.github.io/family-drive/?api=https://script.google.com/macros/s/XXX/exec&dossier=famille&duree=8&horloge=1`
