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

| Paramètre | Rôle | Défaut |
|---|---|---|
| `api` | URL `/exec` du script Apps Script (obligatoire) | — |
| `dossier` | nom du dossier dans `DOSSIERS` | le premier |
| `duree` | secondes par photo | 10 |
| `max` | photos les plus récentes gardées en rotation (0 = toutes) | 50 |
| `recentes` | photos montrées par un double tap | 30 |
| `maj` | minutes entre deux rafraîchissements de la liste | 15 |
| `horloge` | `1` pour afficher l'heure | 0 |
| `date` | `0` pour masquer la date des photos | 1 |
| `kenburns` | `0` pour désactiver le zoom lent | 1 |
| `nuit` | plage du mode nuit (`22-7`), `0` pour désactiver | 22-7 |
| `meteo` | `latitude,longitude` pour afficher la météo (Open-Meteo) | — |
| `ville` | nom affiché au-dessus de la météo | — |
| `fond` | `0` pour désactiver le fond flouté | 1 |

Gestes : tap = plein écran puis photo suivante ; double tap = dernières photos ;
la nuit, un tap réveille les photos 10 minutes.

La date affichée est la date de prise de vue (EXIF) si le service avancé
« Drive API » est activé dans Apps Script, sinon la date d'ajout au dossier.

Ex. : `https://vincentleray.github.io/family-drive/?api=https://script.google.com/macros/s/XXX/exec&horloge=1&meteo=LAT,LON&ville=NOM`
