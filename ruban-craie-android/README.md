# Faty Habilleur — application de l'atelier (Android)

Version 2.2 : l'application d'aide au tailleur décrite dans `../docs/cahier-des-charges.md` (V1 du cahier).
Une seule personne l'utilise : le tailleur, sur sa tablette en paysage. Le client regarde l'écran pendant le choix.
Tout est embarqué dans l'APK (pages, photos, étoffes, polices) et fonctionne sans connexion.
Les données (clients, mesures, stock, commandes) restent sur la tablette (IndexedDB de la WebView).

- APK de test : `dist/FatyHabilleur-2.2-test.apk` (signé avec une clé de test : voir « Recompiler » pour la clé de l'atelier)
- L'application : `app/src/main/assets/www/` (index.html, css/, js/, vendor/)

## Parcours

L'accueil a une seule grande action, « Nouvelle commande » : on choisit ou on crée le client, et le magazine s'ouvre.
En dessous, la liste « À faire » donne pour chaque commande la prochaine action (prendre les mesures, choisir le tissu,
imprimer le patron…). Dans une commande, le bouton de l'étape suivante est toujours en bas à droite.

1. **Magazine** (client devant la tablette) : pages photo plein écran, filtres type / occasion / coupe, fiche modèle avec options.
2. **Mesures** : une mesure par écran, schéma, pavé numérique au demi-centimètre, contrôles de cohérence. Seules les mesures utiles au modèle sont demandées. Chaque prise est datée et gardée (historique) ; une nouvelle commande reprend la dernière.
3. **Tissu** : seuls les tissus dont un rouleau suffit sont proposés, les autres sont grisés « stock insuffisant ». Aperçu du tissu sur la photo du modèle.
4. **Validation** : prix indicatif (métrage × prix au mètre + façon), le métrage est **réservé** sur un rouleau.
   **Métrage et plan de coupe** (lien depuis la validation) : placement automatique des pièces sur la laize, mètres linéaires arrondis aux 10 cm, surface, chute, correction manuelle (calculé et retenu sont gardés), plan de coupe imprimable.
5. **Patron 1:1** : PDF pour le traceur (une feuille à la largeur du rouleau), feuilles A0, ou pages A4/A3 à assembler. Mode tracé pas à pas conservé.
6. **Coupe** : le tissu est **sorti du stock** ; puis essayage, terminé, livré.

Bouton **« Montrer au client »** (en haut) : seuls le magazine, les tissus et le récapitulatif restent visibles, sans stock chiffré ni prix d'achat ni autres clients. On en sort avec le code PIN.

## Organisation du code

| Fichier | Rôle | Dépend de l'affichage ? |
| --- | --- | --- |
| `www/vendor/patron.js` | Gabarit du pantalon (`Patron.version` = `pantalon-1`), SVG, PDF A4/A3/A0, PDF traceur, PDF plan de coupe | Non |
| `www/js/metrage.js` | Moteur de métrage : placement des pièces sur la laize | Non |
| `www/js/store.js` | Données de l'atelier, stock (réservation, sortie, inventaire), photos, export/import | Non |
| `www/js/catalogue.js` | Mesures, options, contrôles de cohérence, estimations, données d'exemple | Non |
| `www/js/commande.js` | Calculs d'une commande : patron, métrage, prix | Non |
| `www/js/dessin.js` | Croquis des modèles dans le tissu choisi (SVG) | Non |
| `www/js/app.js`, `www/css/app.css` | Écrans E1 à E11 | Oui |

Ces fichiers servent tels quels à la version web (dossier `web/` à la racine du dépôt, voir plus bas). Chaque fiche porte l'identifiant
d'atelier (`atelier-1`), et l'export complet (Réglages → Sauvegarde) sert aussi à migrer vers le web.

### Moteur de métrage

Les pièces (lignes de coupe, coutures comprises) sont posées droit-fil parallèle à la lisière, sur une épaisseur :
les pièces en paire sont posées une fois à l'endroit et une fois retournées. Rotation de 180° permise seulement si le tissu
est « sans sens ». Raccord de motif : la position des pièces dans la longueur est calée sur le raccord.
Placement « en bas à gauche » sur une grille de 0,5 cm ; plusieurs ordres de pose sont essayés (recherche à 1 cm, puis
calcul fin des meilleurs), le plus court est retenu. Résultat + marge de sécurité, arrondi aux 10 cm supérieurs.
Exemple (taille 86, bassin 102) : 1,2 m sur 150 cm sans sens, 1,5 m avec sens.
Veste et gilet n'ont pas encore de gabarit : leur métrage vient du tableau d'estimation (`Catalogue.estimation`).

### Sauvegarde

Sur la tablette, une sauvegarde complète (clients, mesures, commandes, stock, photos) est écrite chaque jour, à la première
ouverture, dans `Téléchargements/FatyAtelier/`. Réglages → « Exporter » / « Importer » pour le faire à la main.

## Installer sur un téléphone
Copier l'APK sur le téléphone, l'ouvrir, et autoriser « installer des applications inconnues » si Android le demande.

## Recompiler
Prérequis : JDK 17+, SDK Android (platform 35, build-tools 35).

```
echo "sdk.dir=/chemin/vers/android-sdk" > local.properties
./gradlew assembleRelease
```

Pour signer la version release, créer `keystore.properties` (non versionné) :

```
storeFile=/chemin/vers/rubancraie-release.jks
storePassword=...
keyAlias=rubancraie
keyPassword=...
```

Garder ce fichier de clé : il faut la même clé pour publier des mises à jour de l'application.

## Croquis des modèles

Chaque modèle est dessiné à partir de ses caractéristiques (`www/js/dessin.js`) : croquis réaliste de face,
sur un mannequin de couture, avec le vrai revers (cranté, en pointe, châle), le nombre de boutons (ou croisé 6×2),
les poches (à rabat, passepoilées, plaquées), le gilet, les pinces, les pattes de serrage, le revers du bas,
le galon du smoking. Le dessin est rempli avec la photo du tissu choisi (couleur et motif réels), éclairé
d'en haut avec ombres et plis.

Il apparaît dans le magazine (premier tissu conseillé), la fiche modèle (suit les options choisies),
l'écran « Tissu » (« Sur le modèle » : se met à jour à chaque tissu touché ; « Tissu de près » : la photo
de l'étoffe) et le récapitulatif. Les photos ajoutées à un modèle restent visibles après le dessin.
Un modèle créé par le tailleur est dessiné de la même façon, sans rien à préparer.

(L'ancien moteur photo `vendor/atelierphoto.js` et le dossier `scenes/` ne sont plus utilisés par les écrans.)

## Patron de pantalon

L'étape « Patron » d'une commande trace un patron sur mesure : devant, dos et ceinture, valeurs de couture comprises.
Chaque pièce porte le nom du client et le numéro de commande. Chaque patron généré est enregistré avec la version du
gabarit et ses réglages.

- Mesures : tour de taille, tour de bassin, longueur de pantalon, entrejambe ; le tour de cuisse
  sert de contrôle (la fourche est élargie si l'aisance de cuisse est trop faible).
- Options : pinces (0, 1, 2), revers, tour du bas, hauteur de ceinture, valeurs de couture.
- Contrôles affichés : aisances au bassin et à la cuisse, longueurs des coutures de côté et d'entrejambe.
- Traceur : PDF d'une seule feuille, à la largeur du rouleau réglée dans Réglages (91 cm par défaut), carré de 10 cm
  en tête. Enregistré dans `Téléchargements/FatyAtelier/`, ou envoyé (e-mail, WhatsApp…) vers l'ordinateur relié au traceur.
- Feuilles A0 ou pages A4/A3 à assembler (page de garde avec carré de contrôle de 10 cm et plan d'assemblage).
  Les pages A4/A3 partent dans la fenêtre d'impression Android.

Deux modes :
- **Tracé pas à pas** : pour tracer à la main sur papier patron. Chaque pièce (devant, dos, ceinture)
  est découpée en étapes ; chaque étape a son schéma et ses cotes nommées par des lettres (a, b, c…),
  calculées pour le client. Un récapitulatif donne toutes les cotes, et une « fiche de cotes »
  (une page A4 par pièce) s'imprime pour la table de coupe.
- **Patron à imprimer** : le patron complet à l'échelle 1:1, décrit ci-dessus.

Code : `app/src/main/assets/www/vendor/patron.js`. Construction classique de tailleur, à valider
par une toile avant la coupe.

## Photos des collections

`app/src/main/assets/www/photos/` contient de vraies photos libres de droits (CC0, voir `PHOTOS.md`).
Pour les remplacer par de vraies photos, remplacer ces fichiers (800×1000, JPEG)
ou les ajouter depuis Réglages → Modèles du magazine.

## Couverture du cahier des charges (V1)

| Exigence | État |
| --- | --- |
| EF-01 à EF-06 Magazine, filtres, fiche, options, administration des modèles et photos, lien au gabarit | Fait. Gabarit par pièce : pantalon seulement (veste et gilet en V2) |
| EF-10 à EF-15 Fiche client, guide pas à pas, mesures, cohérence, historique, aisances | Fait. Aisances taille et bassin, par modèle et par client |
| EF-20 à EF-26 Tissus, rouleaux, disponibilité, conseillés, réservation/sortie, entrées et inventaire, alertes, aperçu | Fait |
| EF-30 à EF-32, EF-35, EF-36 Métrage par placement, m², chute, correction, prix | Fait pour le pantalon ; veste/gilet par estimation |
| EF-33 Doublure et toile | Non fait (V2, avec la veste) |
| EF-34 Estimation rapide par tableau | Fait (utilisé pour veste et gilet) |
| EF-40 à EF-45 Patron, marquages, PDF 1:1 traceur et pages, plan de coupe, pas à pas | Fait pour le pantalon |
| EF-46 DXF | Non fait (V2) |
| ENF-03 Hors ligne, ENF-07 PIN et consentement, ENF-08 sauvegarde | Fait |
| ENF-06 Arabe | Sens droite à gauche prêt (Réglages), textes en français seulement |
| ENF-09 Pouces | Non fait (hypothèse à confirmer) |


## Version web (plusieurs tailleurs, identifiant et mot de passe)

Le même code d'atelier est servi en ligne par `web/server.js` (Node 22 + PostgreSQL). Chaque tailleur a son
compte (e-mail + mot de passe) et ses données à part : clients, mesures, commandes, stock, photos. Rien n'est
stocké sur l'appareil : le tailleur se connecte depuis n'importe quelle tablette ou ordinateur.

- `/connexion` : connexion du tailleur (ou de l'administrateur).
- `/app/` : l'application de l'atelier (identique à la tablette ; « Quitter » déconnecte ; Réglages → Mon compte
  pour changer le mot de passe). Le code à 4 chiffres ne sert plus qu'à reprendre la tablette quand le client a fini
  de regarder le magazine.
- `/admin` : vous, le vendeur. Créer un compte tailleur (mot de passe provisoire généré), essai gratuit de N jours,
  activer l'abonnement, prolonger l'essai, suspendre, redonner un mot de passe, supprimer un atelier.
  Quand l'essai est fini ou le compte suspendu, le tailleur voit un message et ne peut plus travailler ;
  ses données sont gardées.

Sécurité : mots de passe chiffrés (scrypt), session par cookie HttpOnly de 30 jours, 8 essais de connexion
par quart d'heure et par adresse, écritures refusées sans l'en-tête `X-Faty` (protection contre les autres sites),
données toujours filtrées par atelier côté serveur. Si deux appareils modifient le même compte en même temps,
le second est prévenu et recharge (rien n'est écrasé en silence).

Variables : `DATABASE_URL` (obligatoire), `ADMIN_EMAIL` et `ADMIN_PASSWORD` (compte administrateur créé au premier
démarrage s'il n'existe pas), `ESSAI_JOURS` (14 par défaut), `PORT`.

Lancer en local :

```
cd web && npm install
DATABASE_URL=postgresql://postgres@localhost:5432/faty ADMIN_EMAIL=vous@exemple.fr ADMIN_PASSWORD=... node server.js
```

Hébergement : le `Dockerfile` à la racine du dépôt (Render : service web Docker + base PostgreSQL).
Le paiement en ligne de l'abonnement n'est pas encore branché : l'activation se fait à la main dans `/admin`.
