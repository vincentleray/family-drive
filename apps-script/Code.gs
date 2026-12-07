/**
 * family-drive — liste les images d'un dossier Google Drive et les renvoie en JSON.
 *
 * Déploiement :
 *   1. script.google.com > Nouveau projet > coller ce fichier
 *   2. Remplir DOSSIERS ci-dessous (nom court -> ID du dossier Drive)
 *      Ne JAMAIS commiter le vrai ID : il donne accès aux photos.
 *   3. (Recommandé) Services (+) > Drive API > Ajouter
 *      -> permet de lire la date de prise de vue des photos (EXIF).
 *      Sans ce service, la date affichée est la date d'ajout au dossier.
 *   4. Déployer > Nouveau déploiement > Application Web
 *        Exécuter en tant que : Moi
 *        Accès : Tout le monde
 *      Pour une mise à jour : Déployer > Gérer les déploiements > crayon >
 *      Version : Nouvelle version (l'URL /exec reste la même).
 *   5. Copier l'URL /exec dans le paramètre `api` du lien de la tablette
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
var DOSSIER_MIME = 'application/vnd.google-apps.folder';

function doGet(e) {
  var nom = (e && e.parameter && e.parameter.dossier) || Object.keys(DOSSIERS)[0];
  var id = DOSSIERS[nom];
  if (!id) return json_({ erreur: 'Dossier inconnu : ' + nom });

  var cache = CacheService.getScriptCache();
  var cle = 'v2_dossier_' + nom;
  var enCache = cache.get(cle);
  if (enCache) return ContentService.createTextOutput(enCache)
    .setMimeType(ContentService.MimeType.JSON);

  var photos = [];
  if (typeof Drive !== 'undefined') listerAvecApi_(id, photos);
  else listerAvecDriveApp_(DriveApp.getFolderById(id), photos);
  photos.sort(function (a, b) { return a.date < b.date ? 1 : -1; }); // ajoutées récemment d'abord

  var corps = JSON.stringify({ dossier: nom, total: photos.length, photos: photos });
  if (corps.length < 100000) cache.put(cle, corps, DUREE_CACHE_S);
  return ContentService.createTextOutput(corps).setMimeType(ContentService.MimeType.JSON);
}

// Avec le service avancé Drive API : on récupère aussi la date de prise de vue.
function listerAvecApi_(idDossier, sortie) {
  var jeton = null;
  do {
    var r = Drive.Files.list({
      q: "'" + idDossier + "' in parents and trashed = false",
      fields: 'nextPageToken, files(id, name, mimeType, createdTime, imageMediaMetadata(time))',
      pageSize: 1000,
      pageToken: jeton
    });
    var fichiers = r.files || [];
    for (var i = 0; i < fichiers.length; i++) {
      var f = fichiers[i];
      if (f.mimeType === DOSSIER_MIME) { listerAvecApi_(f.id, sortie); continue; }
      if (f.mimeType.indexOf('image/') !== 0) continue;
      sortie.push({
        id: f.id,
        nom: f.name,
        date: new Date(f.createdTime).toISOString(),
        prise: dateExif_(f.imageMediaMetadata && f.imageMediaMetadata.time)
      });
    }
    jeton = r.nextPageToken;
  } while (jeton);
}

// Sans le service avancé : date d'ajout seulement.
function listerAvecDriveApp_(dossier, sortie) {
  var fichiers = dossier.getFiles();
  while (fichiers.hasNext()) {
    var f = fichiers.next();
    if (f.getMimeType().indexOf('image/') !== 0) continue;
    sortie.push({ id: f.getId(), nom: f.getName(), date: f.getDateCreated().toISOString(), prise: null });
  }
  var sousDossiers = dossier.getFolders();
  while (sousDossiers.hasNext()) listerAvecDriveApp_(sousDossiers.next(), sortie);
}

// "2025:12:24 18:03:12" -> "2025-12-24T18:03:12" (heure locale de l'appareil photo).
function dateExif_(t) {
  var m = /^(\d{4})[:\-](\d{2})[:\-](\d{2})[ T](\d{2}):(\d{2})/.exec(t || '');
  if (!m || m[1] === '0000') return null;
  return m[1] + '-' + m[2] + '-' + m[3] + 'T' + m[4] + ':' + m[5] + ':00';
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
