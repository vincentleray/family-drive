/**
 * family-drive — liste les images d'un dossier Google Drive et les renvoie en JSON.
 *
 * Déploiement :
 *   1. script.google.com > Nouveau projet > coller ce fichier
 *   2. Remplir DOSSIERS ci-dessous (nom court -> ID du dossier Drive)
 *      Ne JAMAIS commiter le vrai ID : il donne accès aux photos.
 *   3. Rien à activer : la date de prise de vue (EXIF) est lue via l'API REST
 *      de Drive avec le jeton du script. Google demandera deux autorisations
 *      (lire Drive, se connecter à un service externe).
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
  var cle = 'v4_dossier_' + nom;
  var enCache = cache.get(cle);
  if (enCache) return ContentService.createTextOutput(enCache)
    .setMimeType(ContentService.MimeType.JSON);

  var photos = [], exif = true;
  try {
    // Avec date de prise de vue (EXIF) : service avancé Drive s'il est activé,
    // sinon API REST (demande l'autorisation « service externe »).
    if (typeof Drive !== 'undefined') listerAvecService_(id, photos);
    else listerAvecRest_(id, photos);
  } catch (err) {
    photos = []; exif = String(err);       // secours : date d'ajout seulement
    listerAvecDriveApp_(DriveApp.getFolderById(id), photos);
  }
  photos.sort(function (a, b) { return a.date < b.date ? 1 : -1; }); // ajoutées récemment d'abord

  var corps = JSON.stringify({ dossier: nom, total: photos.length, exif: exif, photos: photos });
  if (corps.length < 100000) cache.put(cle, corps, DUREE_CACHE_S);
  return ContentService.createTextOutput(corps).setMimeType(ContentService.MimeType.JSON);
}

// Service avancé Drive (v3), déclaré dans appsscript.json.
function listerAvecService_(idDossier, sortie) {
  var jeton = null;
  do {
    var r = Drive.Files.list({
      q: "'" + idDossier + "' in parents and trashed = false",
      fields: 'nextPageToken, files(id, name, mimeType, createdTime, imageMediaMetadata(time))',
      pageSize: 1000,
      pageToken: jeton
    });
    ajouterFichiers_(r.files || [], sortie, listerAvecService_);
    jeton = r.nextPageToken;
  } while (jeton);
}

// API REST Drive v3, appelée avec le jeton du script : donne la date de prise
// de vue (EXIF) sans avoir à activer le service avancé « Drive API ».
function listerAvecRest_(idDossier, sortie) {
  var jeton = null;
  do {
    var url = 'https://www.googleapis.com/drive/v3/files' +
      '?q=' + encodeURIComponent("'" + idDossier + "' in parents and trashed = false") +
      '&fields=' + encodeURIComponent('nextPageToken, files(id, name, mimeType, createdTime, imageMediaMetadata(time))') +
      '&pageSize=1000' + (jeton ? '&pageToken=' + encodeURIComponent(jeton) : '');
    var rep = UrlFetchApp.fetch(url, {
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
      muteHttpExceptions: true
    });
    if (rep.getResponseCode() !== 200) throw new Error('Drive API ' + rep.getResponseCode() + ' : ' + rep.getContentText());
    var r = JSON.parse(rep.getContentText());
    ajouterFichiers_(r.files || [], sortie, listerAvecRest_);
    jeton = r.nextPageToken;
  } while (jeton);
}

// Ajoute les images d'une page de résultats ; descend dans les sous-dossiers.
function ajouterFichiers_(fichiers, sortie, lister) {
  for (var i = 0; i < fichiers.length; i++) {
    var f = fichiers[i];
    if (f.mimeType === DOSSIER_MIME) { lister(f.id, sortie); continue; }
    if (f.mimeType.indexOf('image/') !== 0) continue;
    sortie.push({
      id: f.id,
      nom: f.name,
      date: new Date(f.createdTime).toISOString(),
      prise: dateExif_(f.imageMediaMetadata && f.imageMediaMetadata.time)
    });
  }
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
