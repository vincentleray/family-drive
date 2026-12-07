/**
 * Diaporama — liste les images d'un dossier Google Drive et les renvoie en JSON.
 *
 * Déploiement :
 *   1. script.google.com > Nouveau projet > coller ce fichier
 *   2. Remplir DOSSIERS ci-dessous (nom court -> ID du dossier Drive)
 *      Ne JAMAIS commiter le vrai ID : il donne accès aux photos.
 *   3. Déployer > Nouveau déploiement > Application Web
 *        Exécuter en tant que : Moi
 *        Accès : Tout le monde
 *   4. Copier l'URL /exec dans le paramètre `api` du lien de la tablette
 *
 * Les dossiers doivent être partagés « Tous les utilisateurs disposant du lien »
 * en lecture, sinon la tablette ne pourra pas afficher les images.
 *
 * Sécurité : le script s'exécute avec TON compte. On n'accepte donc QUE les
 * dossiers listés ici — impossible de lister un autre dossier en devinant un ID.
 */
var DOSSIERS = {
  famille: 'REMPLACER_PAR_ID_DU_DOSSIER'
  // vacances: 'AUTRE_ID'
};

var DUREE_CACHE_S = 300; // 5 min

function doGet(e) {
  var nom = (e && e.parameter && e.parameter.dossier) || Object.keys(DOSSIERS)[0];
  var id = DOSSIERS[nom];
  if (!id) return json_({ erreur: 'Dossier inconnu : ' + nom });

  var cache = CacheService.getScriptCache();
  var cle = 'dossier_' + nom;
  var enCache = cache.get(cle);
  if (enCache) return ContentService.createTextOutput(enCache)
    .setMimeType(ContentService.MimeType.JSON);

  var photos = [];
  listerImages_(DriveApp.getFolderById(id), photos);
  photos.sort(function (a, b) { return a.date < b.date ? 1 : -1; }); // récentes d'abord

  var corps = JSON.stringify({ dossier: nom, total: photos.length, photos: photos });
  if (corps.length < 100000) cache.put(cle, corps, DUREE_CACHE_S);
  return ContentService.createTextOutput(corps).setMimeType(ContentService.MimeType.JSON);
}

// Parcourt le dossier et ses sous-dossiers.
function listerImages_(dossier, sortie) {
  var fichiers = dossier.getFiles();
  while (fichiers.hasNext()) {
    var f = fichiers.next();
    if (f.getMimeType().indexOf('image/') !== 0) continue;
    sortie.push({
      id: f.getId(),
      nom: f.getName(),
      date: f.getDateCreated().toISOString()
    });
  }
  var sousDossiers = dossier.getFolders();
  while (sousDossiers.hasNext()) listerImages_(sousDossiers.next(), sortie);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
