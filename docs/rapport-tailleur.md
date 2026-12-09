# Triza : essai en atelier, vu par un maître tailleur

*Essai réel dans Chromium (Playwright) sur tablette paysage 1280×800 et téléphone 390×844, le 9 décembre 2026. Version testée : `ruban-craie-android/app/src/main/assets/www`. Pendant l'essai, une autre équipe retravaillait le style (css, et en partie `app.js`, dont le tableau de bord). Les remarques sur l'apparence visent donc l'état observé ce jour-là.*

## Résumé

- **Note globale : 6,5/10.** Pour la vente, l'outil est très convaincant ; comme outil d'atelier, il est encore incomplet.
- **Points forts.** Le configurateur avec croquis dans le tissu choisi. La saisie des mesures au pavé (demi-centimètre, clavier physique, contrôles de cohérence). La réservation du métrage dans le stock, le patron de pantalon (traceur, A4, A0, tracé pas à pas) et le mode « Montrer au client ». Aucune erreur JavaScript pendant les parcours normaux.
- **Problème 1.** Une commande peut être validée **sans les mesures de la veste**. Il suffit de changer le modèle (pantalon → costume) après la prise de mesures : l'étape « Mesures » reste cochée.
- **Problème 2.** L'atelier ne trouve pas sa gestion habituelle : **aucun acompte ou solde, aucune date de livraison, aucun bon de commande imprimable, aucune fiche d'essayage ou de retouches**. Le prix reste « indicatif » et ne peut pas être fixé.
- **Problème 3.** La prise de mesures n'est pas assez fiable. Une silhouette fictive (175 cm, 75 kg) est enregistrée même si le profil a été sauté. On ne garde pas la trace des mesures estimées. Les incohérences graves n'empêchent pas l'enregistrement. Tout est perdu si l'application se recharge en cours de prise.

---

## 1. Bugs constatés

| # | Gravité | Écran (taille) | Étapes pour reproduire | Constat |
|---|---|---|---|---|
| B1 | **Haute** | Commande → Modèle (les deux) | Nouvelle commande « Pantalon de costume », mesures du pantalon, enregistrer, choisir un tissu. Revenir à l'étape « Modèle », choisir « Le Classique » (2 pièces), Suivant. | On passe directement à Tissu, avec « Mesures ✓ ». La commande se valide (2,8 m réservés), sans carrure, poitrine, longueur de bras ni longueur de veste. Le métrage de la veste est « estimé » sur rien. |
| B2 | **Haute** | Fiche client → Supprimer (les deux) | Client avec une commande validée (tissu réservé) → « supprimer ce client ». | La commande devient « Client supprimé ». Sur l'accueil, son bouton « Prendre les mesures » mène à « Client introuvable » : la commande est bloquée, et les 2,8 m restent réservés. Il faut connaître l'URL `/coupe` pour l'annuler. Aucun avertissement n'est donné avant la suppression. Capture 08. |
| B3 | **Haute** | Mesures (les deux) | Ouvrir l'étape Mesures et toucher « Passer et mesurer directement au ruban » (ou recharger l'application en cours de prise). | Le profil enregistre « Silhouette : 175 cm · 75 kg » (les valeurs par défaut des curseurs), comme si le client avait été pesé. À la commande suivante, l'écran affiche « Mensurations estimées de … » alors que tout a été pris au ruban. Captures 02 et 03. |
| B4 | Moyenne | Mesures (les deux) | Commencer une prise de mesures, puis recharger la page ou laisser Android tuer l'application. | Toutes les valeurs saisies sont perdues : la prise n'est gardée qu'en mémoire jusqu'à « Enregistrer ». |
| B5 | Moyenne | Mesures → Récapitulatif (les deux) | Saisir une entrejambe de 110 cm pour une longueur de pantalon de 106 cm. | L'alerte rouge s'affiche, mais « Enregistrer la prise de mesures » reste actif : une prise incohérente est enregistrée. Le patron sera refusé plus tard, sans lien clair avec la cause. |
| B6 | Moyenne | Mesures | Estimer avec le profil, corriger deux mesures, enregistrer. | Le statut « estimée » ou « au ruban » de chaque mesure n'est pas gardé. Dans l'historique, rien ne distingue une valeur devinée d'une valeur prise. Un patron peut être imprimé à partir de mesures entièrement estimées. |
| B7 | Moyenne | « Pour qui ? » (Nouvelle commande) | Taper « kar » dans « Rechercher un nom… ». | La liste ne se filtre pas à l'écran : l'attribut `hidden` est écrasé par `display:flex`. Avec 200 clients, la recherche ne sert à rien. Capture 01. |
| B8 | Moyenne | Stock → fiche tissu | Rouleau R002 : 3,2 m, dont 2,8 m réservés. Inventaire « compté » = 1 → Corriger. | Accepté sans alerte. Le disponible du rouleau devient −1,8 m, ce qui fausse le total (10,7 m au lieu de 12,5 m), et la commande croit toujours avoir 2,8 m. |
| B9 | Moyenne | Coupe | Réservé 3,4 m ; saisir 3,6 (ou 10) dans « Métrage réellement coupé ». | Accepté. Si la coupe dépasse le restant, le rouleau passe à 0 sans message. |
| B10 | Moyenne | Configurateur → onglet Tissu | Choisir « Velours bordeaux » (0,9 m en stock) pour un trois-pièces. | Rien n'est signalé au client. Le refus n'arrive qu'à « Valider » (« Stock insuffisant pour 4,9 m »), devant le client. |
| B11 | Moyenne | Prix | Configurateur : Prince de Galles « 812 € », puis récapitulatif « 847 € » (trois-pièces velours : 1 093 € puis 1 163 €). | Le client voit deux prix différents à quelques secondes d'intervalle. |
| B12 | Basse | Mode « Montrer au client » | En mode client, aller sur une page interdite (par exemple #/stock). Le code est demandé ; toucher « Annuler ». | On revient sur la bonne page, mais l'écran de code reste affiché : « Annuler » ne marche pas. |
| B13 | Basse | Réglages → Changer le code PIN | Toucher « Changer le code ». | L'ancien code n'est pas demandé, et ni le premier code ni le nouveau ne sont saisis deux fois. Une faute de frappe verrouille l'atelier, et il n'y a aucune récupération : toutes les données deviennent inaccessibles. |
| B14 | Basse | Nouveau client (fenêtre) | « Créer la fiche » avec le nom vide. | Rien ne se passe (le curseur revient seul dans le champ), sans message. Dans « Pour qui ? », un message apparaît bien : le comportement n'est pas cohérent. |
| B15 | Basse | Commandes | Ouvrir une nouvelle commande, puis l'abandonner au magazine. | Le brouillon reste dans « En cours » (C-2026-0002) et occupe un numéro. Rien ne permet de le supprimer depuis l'accueil. |
| B16 | Basse | Agenda | Créer un rendez-vous le 01/01/2020, ou deux rendez-vous qui se chevauchent. | Le rendez-vous passé est accepté sans remarque. Pour le chevauchement, seul un message temporaire apparaît, et l'enregistrement se fait quand même. L'en-tête du jour n'affiche pas l'année (« Mercredi 1 janvier »). |
| B17 | Basse | Recherche de clients | Chercher « 0611 » pour « 06 11 22 33 44 », ou « Duránd ». | Aucun résultat : les espaces des numéros et les accents ne sont pas normalisés. |
| B18 | Info | URL d'une commande invalide | Ouvrir `#/magazine/xyz` puis « Choisir ». | Erreur JS : `Cannot read properties of null (reading 'modele')`. C'est la seule erreur JS relevée, et elle ne se produit pas en usage normal. Un plantage du navigateur (« Page crashed ») a été vu une fois en mode client, sans pouvoir être reproduit. |

---

## 2. Ergonomie, écran par écran

**Code PIN / verrouillage.** Le pavé est grand et le clavier physique fonctionne. Les remarques :
- Il faut une saisie de confirmation à la création du code.
- Il faut un moyen de récupération (code de secours, ou export chiffré).

**Tableau de bord** (en cours de refonte par l'autre équipe) :
- Les tuiles sont claires.
- Dans « 7 prochains jours » sur tablette, les boutons SMS et ✓ recouvrent le nom et le type du rendez-vous (« Mesu… », « Bena(exe »).
- Les brouillons abandonnés gonflent le compteur « En cours ».

**Agenda :**
- La semaine est lisible. Le rendez-vous fait est barré.
- Le bouton SMS est un `sms:` bien rempli. Mais le texte dit « Bonjour Karim Benali (exemple) », avec le nom complet : il faudrait proposer « M. Benali », rappeler l'adresse de l'atelier, et laisser le texte modifiable dans les Réglages.
- Un nouveau rendez-vous est de type « Essayage » par défaut, même pour un client qui n'a encore aucune commande. « Mesures » serait plus logique.
- Il manque une vue « journée » avec les heures : on ne voit pas les trous dans le planning.

**Clients / fiche client :**
- Tablette : la fiche est correcte.
- Téléphone (capture 05) : la carte de rendez-vous écrase le nom sur trois lignes (« Jean- / Philippe / Durand »). La mention « (depuis le 09/12/2026) » du consentement part dans une colonne à part.
- Le tableau d'historique des mesures est coupé, avec plusieurs colonnes identiques datées du même jour, sans heure ni lien avec la commande. Il faudrait la date et l'heure, le numéro de commande, le commentaire, et surligner les valeurs qui ont changé.
- Le commentaire de prise (« épaule droite plus basse… ») n'apparaît nulle part sur la fiche.

**« Pour qui ? » :**
- Bon principe : client récent en tête, création rapide.
- La recherche ne filtre pas (B7).
- Le consentement est une case à part, facile à oublier. On le redemande ensuite à l'étape Mesures, ce qui fait un clic de plus.

**Magazine :**
- Très bel effet de vente : feuilletage, filtres simples, « Détails » / « Choisir ».
- Sur téléphone, la flèche « › » recouvre le croquis, et le texte du modèle se trouve sous la ligne de flottaison.

**Configurateur :**
- Les vignettes sont parlantes, mais la différence entre « Cranté » et « En pointe » se voit à peine à cette taille. Il faudrait un zoom sur le revers.
- Le classement Style / Extras manque de logique pour un tailleur : « Ceinture : passants / pattes de serrage » est dans Style, alors que « Bas du pantalon » est dans Extras.
- Le stock n'apparaît pas sur les tissus (B10).

**Profil corporel / mensurations estimées** (capture 03) :
- Utile pour une vente à distance, mais dangereux en atelier. Le bouton principal est « Estimer les mensurations », et la prise au ruban n'est qu'un petit lien. Pour un tailleur, il faudrait l'inverse.
- La carte « Ventre » renvoie au **tour de taille** : ce sont deux mesures différentes pour un pantalon.
- Les choix « Épaules tombantes » ou « Dos voûté » ne modifient aucune valeur et ne sont repris ni sur le patron ni dans les mesures.

**Saisie d'une mesure :**
- Excellent sur tablette : grand afficheur, ½, ⌫, la touche Entrée passe à la mesure suivante, un chiffre tapé remplace la valeur, alerte rouge immédiate.
- Sur téléphone (capture 06) :
  - « Suivante » est à 950 px, sous le bas de l'écran de 844 px : il faut faire défiler à chaque mesure.
  - La silhouette avec le repère disparaît.
  - Le bandeau horizontal des mesures ne se cale pas sur la mesure en cours.
- La liste ne signale pas les valeurs estimées : il faudrait la même pastille que sur les cartes.

**Choix du tissu :**
- Bonnes cartes (« Besoin ≈ 1,2 m · 15,7 m dispo », « Conseillé »).
- Sur téléphone (capture 07), l'aperçu est en premier et la grille de tissus commence à 899 px, sous la ligne de flottaison : on lit « Touchez un tissu » sans voir aucun tissu.

**Récapitulatif / Valider** (capture 04) :
- Clair, et le double clic sur « Valider » ne réserve qu'une fois.
- En revanche, aucun champ pour le prix convenu, la remise, l'acompte, la date de livraison ou la date du premier essayage.
- Le lien « plan de coupe et correction » est discret alors qu'il sert à chaque commande.

**Patron :**
- Très bon : choix de sortie, carré de contrôle, cotes et tracé à la main.
- Le patron n'existe que pour le **pantalon**. Pour un costume, seul « veste : patron pas encore disponible (V2) » s'affiche, alors que la veste est la pièce maîtresse.

**Métrage et plan de coupe :**
- Lisible, avec la chute en pourcentage.
- La liste des rouleaux affiche « 4,4 m dispo » en comptant le tissu réservé pour la commande elle-même, ce qui prête à confusion.

**Coupe / suivi :**
- Le suivi se limite à un bouton « Passer à : essayage → terminé → livré », sans date d'essayage, notes ni retouches.
- « Annuler la commande » n'est accessible que depuis la coupe.

**Stock :**
- Le tableau est lisible et le stock bas est bien signalé (⚠ rouge). Sur téléphone, la vue simplifiée (tissu / disponible) est bien pensée.
- Pour un nouveau tissu, l'enregistrement d'une fiche vide est bloqué par les champs obligatoires du navigateur (correct).
- La saisie d'un rouleau se fait en une ligne, mais sans fournisseur, date d'achat, prix du lot ni référence de pièce.
- Sur téléphone, le tableau des rouleaux dépasse la largeur de l'écran.

**Mode « Montrer au client » :**
- Le principe est très bon : les prix d'achat, le stock et les autres clients sont masqués, et le code est demandé pour sortir.
- Défaut : « Annuler » (B12).

**Réglages :**
- Simples.
- Ils mélangent identité de l'atelier, paramètres de coupe et sécurité.
- Une marge négative est remise à 0 sans message.
- Il manque : l'adresse et le téléphone de l'atelier (pour les SMS et le bon de commande), la TVA, le texte des rappels, les conditions d'acompte.

---

## 3. Métier : le regard du tailleur

**Mesures demandées pour un costume.** La base est juste, et l'ordre suit à peu près le haut puis le bas du corps. À corriger ou compléter :

- **Manquent, et sont indispensables :**
  - tour de ventre, distinct du tour de taille du pantalon ;
  - tour de genou ;
  - longueur de manche prise sur la veste (avec la position du bouton de manchette) ;
  - longueur taille devant et longueur taille dos ;
  - hauteur de fourche (montant) mesurée, et pas seulement calculée.
- **Manquent pour l'aplomb :** pente d'épaule gauche et droite (en cm ou en degrés), cambrure, position (droit, cambré, voûté), épaule basse d'un côté, bras en avant. Ces informations existent en partie dans « Morphologie », mais en texte libre ou en pictogrammes sans effet.
- Le **tour de cou** n'est demandé que pour le gilet : il faut l'ajouter à la veste (col) et le rendre obligatoire pour une chemise.
- L'ordre de prise conseillé pour une veste : carrure dos, longueur taille dos, longueur de veste, épaule, longueur de manche, poitrine, ventre, bassin, carrure devant. Pour le pantalon : ceinture, bassin, montant, longueur côté, entrejambe, cuisse, genou, bas.
- Il faut aussi indiquer **le côté mesuré** et noter le **porté** souhaité : aisé, ajusté, près du corps. Une seule « aisance » à la taille et au bassin ne suffit pas.

**Options du configurateur.** Il manque :
- l'entoilage (thermocollé, demi-entoilé, entoilé) ;
- la doublure (couleur, complète ou demi) ;
- les boutonnières de manche fonctionnelles (et leur nombre) ;
- la poche ticket, la poche poitrine ;
- les surpiqûres (piqûre sellier) ;
- la largeur du revers et la boutonnière de revers ;
- le monogramme ;
- les boutons (corne, métal) ;
- les poches arrière du pantalon et la hauteur de taille.

Ces options devraient aussi **modifier le prix** (supplément) : aujourd'hui, aucune ne le change.

**Gestion d'atelier absente, alors qu'elle est indispensable :**
1. **Acompte et solde** : montant, mode de paiement, reste dû, reçu. Le prix est seulement « indicatif » et ne peut pas être fixé ni remisé.
2. **Date de livraison promise et date de l'événement** (mariage), avec alerte de retard sur l'accueil.
3. **Bon de commande imprimable ou en PDF**, signé par le client : modèle, options, tissu, prix, acompte, dates, conditions. C'est aussi la **fiche de travail** pour l'atelier ou le façonnier.
4. **Essayages** : premier essayage (toile ou bâti), deuxième essayage, chacun avec sa date, ses corrections (« raccourcir manche G de 1 cm ») et ses photos. Les corrections devraient alimenter la prise de mesures suivante.
5. **Retouches** : commande légère sans patron ni tissu (ourlet, reprise de taille), avec prix et délai. Le type de rendez-vous « Retouche » existe, mais aucune commande ne lui correspond.
6. **Plusieurs pièces dans une même commande** : deux pantalons pour un costume, ou costume plus gilet.
7. **Fournitures** (doublure, toile, boutons, fil) dans le stock, et coupon fourni par le client (« tissu client »).
8. Pour les tissus à carreaux et à rayures, le plan de coupe devrait gérer le **raccord** et interdire la rotation de 180° pour un Prince de Galles non symétrique.
9. **Statistiques simples** : chiffre du mois, acomptes à encaisser, commandes en retard.

---

## 4. Suggestions priorisées

**P1 : indispensable**
1. Bloquer la validation tant que les mesures obligatoires de **toutes les pièces du modèle actuel** manquent. Recalculer l'état de l'étape Mesures quand on change de modèle (B1).
2. Ajouter à la commande : prix convenu (modifiable), remise, **acompte et solde** avec historique des paiements, **date de livraison** et date de l'événement.
3. Générer un **bon de commande et une fiche de travail en PDF** (client, mesures, options, tissu, prix, acompte, dates, signature).
4. Créer une **fiche d'essayage** par commande (essayage 1, 2…), avec date, corrections, photos et rendez-vous liés. Ajouter un type de commande « Retouche ».
5. Fiabiliser la prise de mesures :
   - ne pas enregistrer de silhouette par défaut (B3) ;
   - garder le marqueur « estimée » ou « au ruban » (B6) ;
   - interdire l'enregistrement et le patron tant qu'une alerte grave ou une mesure estimée subsiste, sauf confirmation explicite (B5) ;
   - sauvegarder automatiquement la prise en cours (B4).
6. Empêcher la suppression d'un client qui a une commande active (ou libérer le tissu et annuler la commande), et rendre « Annuler la commande » accessible depuis chaque étape (B2).
7. Code PIN : confirmer à la création et au changement, demander l'ancien code, et prévoir un moyen de récupération (B13).
8. Ajouter les mesures manquantes : tour de ventre, genou, longueur taille devant et dos, montant, pentes d'épaule. Placer la prise au ruban comme action principale, et l'estimation comme option.

**P2 : utile**
9. Corriger la recherche du choix client (B7). Normaliser les accents et les espaces des numéros dans toutes les recherches (B17).
10. Stock :
    - refuser un inventaire ou une coupe incohérents par rapport au réservé et au restant (B8, B9) ;
    - afficher la disponibilité dans l'onglet Tissu du configurateur (B10) ;
    - gérer le « tissu client » et les fournitures.
11. Afficher un seul prix cohérent entre configurateur et récapitulatif, avec la mention « à partir de » ou un montant exact (B11). Faire compter les options dans le prix.
12. Téléphone :
    - garder « Suivante » visible (barre fixe en bas de l'écran de mesure) ;
    - mettre la grille de tissus avant l'aperçu ;
    - mettre les cartes de rendez-vous sur une ligne pleine ;
    - rendre le tableau d'historique lisible (mesure en ligne, prises en colonnes défilantes avec la colonne mesure figée).
13. Historique des mesures : date et heure, commande liée, commentaire visible, valeurs modifiées surlignées. Ajouter un bouton « Appliquer à la commande en cours ».
14. Supprimer ou classer les brouillons abandonnés, avec une purge proposée après 30 jours (B15).
15. Agenda : vue journée avec les heures, alerte bloquante en cas de chevauchement, refus des dates passées, année affichée (B16). SMS personnalisable (civilité, adresse).
16. Mode client : faire fonctionner « Annuler » sur l'écran de code (B12).
17. Patron de veste et de gilet (V2), en priorité la veste.

**P3 : confort**
18. Réorganiser Style / Extras selon la logique du tailleur (veste, gilet, pantalon) et ajouter un zoom sur le revers.
19. Ajouter aux options du configurateur : entoilage, doublure, boutonnières fonctionnelles, poche ticket, surpiqûres, monogramme, boutons.
20. Mettre « Mesures » comme type de rendez-vous par défaut pour un client sans commande. Afficher un message quand le nom du nouveau client est vide (B14).
21. Réglages : ajouter l'adresse, le téléphone, la TVA, les conditions d'acompte et le texte des rappels. Signaler qu'une valeur saisie a été corrigée (marge négative).
22. Tableau de bord : chiffre du mois, acomptes à encaisser, commandes en retard. Éviter que les boutons des rendez-vous recouvrent les noms.

---

## Captures

| Fichier | Ce qu'elle montre |
|---|---|
| [01 – Recherche inactive dans « Pour qui ? »](rapport-captures/01-pour-qui-filtre-inactif.png) | « kar » est saisi, Jean-Philippe reste affiché (B7). |
| [02 – Récapitulatif des mesures incohérentes](rapport-captures/02-recap-mesures-incoherentes.png) | Alerte grave, mais enregistrement possible, et silhouette « 175 cm · 75 kg » jamais saisie (B3, B5). |
| [03 – Mensurations estimées](rapport-captures/03-mensurations-estimees.png) | L'estimation est l'action principale, et la carte « Ventre » correspond au tour de taille. |
| [04 – Récapitulatif de commande](rapport-captures/04-recap-commande-sans-acompte.png) | Prix « indicatif », ni acompte, ni livraison, ni bon de commande. |
| [05 – Fiche client sur téléphone](rapport-captures/05-tel-fiche-client.png) | Carte de rendez-vous écrasée, tableau d'historique coupé. |
| [06 – Saisie d'une mesure sur téléphone](rapport-captures/06-tel-saisie-mesure.png) | « Suivante » sous la ligne de flottaison (écran de 844 px). |
| [07 – Choix du tissu sur téléphone](rapport-captures/07-tel-choix-tissu.png) | La grille de tissus commence sous l'aperçu, hors de l'écran. |
| [08 – Accueil après suppression d'un client](rapport-captures/08-accueil-commande-orpheline.png) | La commande « Client supprimé » renvoie vers une étape bloquée (B2). |
