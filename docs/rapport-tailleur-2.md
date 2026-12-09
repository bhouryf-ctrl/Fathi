# Triza : deuxième essai en atelier, vu par un maître tailleur

*Essai réel dans Chromium (Playwright), le 9 décembre 2026, sur tablette 1280×800 et téléphone 390×844. Version testée : `ruban-craie-android/app/src/main/assets/www` (commit 42db59b, avec `dessin.js` modifié pendant l'essai). Premier rapport : [rapport-tailleur.md](rapport-tailleur.md), note 6,5/10.*

## Résumé

- **Note : 7,5/10, contre 6,5 la première fois (+1).** L'application est devenue un vrai outil de prise de commande. Elle a maintenant un acompte, un solde, une date de livraison, une date d'événement, un bon de commande et une fiche de travail en PDF, des essayages et des retouches. Les mesures sont gardées si l'application se recharge, et une incohérence grave bloque l'enregistrement.
- **Ce qui manque encore pour un 8 ou un 9 :**
  - Des mesures fiables de bout en bout : une valeur corrigée au ruban reste marquée « estimée », et une commande entièrement estimée se valide et donne un patron.
  - Un bon de commande sans erreur de mise en page.
  - La correction de plusieurs petits bugs de l'ancien rapport : recherche, stock, agenda, mode client.
- **Bugs de l'ancien rapport :**
  - **corrigés (6)** : B3, B4, B5, B11 en partie, B13 et l'essentiel de B1 et B2 ;
  - **encore présents (11)** : B7, B8, B9, B10, B12, B14, B15, B16, B17, B18, et une partie de B6.
- **Erreurs JavaScript :** aucune pendant les parcours normaux. Une erreur « Unexpected string » est apparue une fois : `dessin.js` était en cours d'écriture par une autre équipe, et tous les croquis étaient vides. Le nouvel essai est propre.

## 1. Les nouveautés, vérifiées

| Nouveauté | Verdict |
|---|---|
| **Code PIN saisi deux fois** | ✓ Le code est confirmé, et si les deux saisies diffèrent l'application affiche « Les deux codes sont différents ». |
| **Changement de PIN** | ✓ L'ancien code est demandé, puis le nouveau deux fois, avec « Annuler » qui restaure l'ancien. Un défaut : pendant le changement, le code est effacé du stockage (`pin: null`). Si l'application est tuée à ce moment, l'atelier s'ouvre sans code. |
| **Menu à gauche, tiroir ☰ sur téléphone** | ✓ Clair, groupé (Atelier / Catalogue / Compte), avec « Verrouiller » en bas. Le tiroir se ferme après la navigation. |
| **Tableau de bord** (capture 01) | ✓ Six tuiles, un panneau Atelier par étape, « 7 prochains jours », les clients récents, les retouches et le stock bas. **Manquent :** l'alerte « livraison après l'événement », les acomptes à encaisser et les commandes en retard. La tuile « Commandes validées » compte le prix calculé, pas le prix convenu, et ignore les retouches. L'accueil dit « Bonjour, Le tailleur » tant que le nom n'est pas réglé. |
| **Configurateur à 4 onglets, Face / Dos** (capture 02) | ✓ Très bon pour la vente. Les suppléments s'affichent (+40 € pour les boutonnières fonctionnelles, +20 € pour le métal doré, +30 € pour le Paisley, +15 € pour le monogramme) et le prix suit. Les aides « ? » sont justes. Les fentes basculent seules en vue de dos, et le champ « Initiales » apparaît. **Mais :** les vignettes montrent toute la silhouette, sans zoom sur la pièce concernée. La poche ticket, la boutonnière de revers et les surpiqûres y sont donc invisibles. La doublure Paisley apparaît comme une bande violette sous le bouton fermé, ce qui ne se voit pas en réalité. Le stock n'est toujours pas indiqué dans l'onglet Tissu (B10). |
| **Profil corporel** | ✓ Les curseurs donnent des mensurations plausibles (182 cm et 90 kg donnent 104 de poitrine et 45,5 de carrure dos). Si l'on passe le profil, aucune silhouette fictive n'est plus enregistrée (B3 corrigé). **Mais :** l'estimation reste le premier écran. La carte « Ventre » affiche toujours le **tour de taille** (81 alors que le ventre est à 85). Une valeur corrigée au ruban reste marquée « ESTIMÉE » (capture 03). |
| **Nouvelles mesures** : ventre, longueur taille devant, genou | ✓ Elles sont présentes, mais toutes **facultatives**. Le tour de cou n'est toujours demandé que pour le gilet. |
| **Incohérences graves bloquantes** | ✓ Avec une entrejambe de 110 pour un pantalon de 104, « Enregistrer » est grisé et un message en rouge explique pourquoi (B5 corrigé). |
| **Reprise après rechargement** | ✓ La prise reprend à la bonne mesure, avec le message « Prise de mesures en cours reprise » (B4 corrigé). Un seul brouillon est gardé pour toute la tablette. |
| **Mesures « estimées » marquées** | ◐ Elles sont marquées dans l'historique de la fiche client. Elles ne sont pas marquées dans la liste de saisie ni sur la fiche de travail, et la marque n'est pas retirée après une correction au ruban. |
| **Récapitulatif** | ✓ Livraison, acompte, solde, date d'événement avec alerte rouge, prix convenu modifiable. La validation est bloquée si les mesures du modèle manquent, avec renvoi à l'écran Mesures (B1 corrigé pour l'essentiel). **Mais :** le configurateur annonçait 941 €, et le récapitulatif affiche 929 € (le métrage est recalculé après la prise de mesures). L'écart reste visible par le client (B11 en partie). |
| **PDF Bon de commande et Fiche de travail** (capture 04) | ✓ Mise en page sobre et professionnelle : client, dates, options, montants, conditions, cadres de signature. La fiche donne les mesures, la note de prise et les cadres d'essayage. **Défauts :** voir B21 et B22. |
| **Essayages** | ✓ Ajout, date, notes, case « fait », compteur « 1 / 2 faits ». Les notes saisies ne sont pas reprises sur la fiche de travail, et ne remontent pas aux mesures. |
| **Retouches** | ✓ Elles se créent depuis l'accueil ou la fiche client et passent par « à faire », « faite », « livrée ». Une fois livrée, la retouche disparaît du tableau de bord. Il n'y a ni ticket ni PDF, et son prix n'entre pas dans le chiffre. |
| **Réglages** | ✓ Adresse, téléphone, délai, acompte en %, nombre d'essayages. Aucune valeur n'est contrôlée : voir B24. |
| **Suppression d'un client** | ◐ Elle est bloquée si une commande est en cours, avec un message clair. Elle reste possible avec un **brouillon**, qui devient « Client supprimé · Choisir le modèle » sur l'accueil. |
| **Mode « Montrer au client »** | ✓ L'écran « Excellent choix / Rendre la tablette au tailleur » est très réussi. Après le code, la tablette revient sur « Pour qui ? » ou sur le récapitulatif. Le premier « Annuler » reste sans effet (B12). Le client voit « tissu 73 € + façon 190 € » au récapitulatif. |
| **Téléphone** | ✓ « Suivante » est visible (à 742 px de haut, sur 844) et les mesures défilent en bandeau. **Restent :** la grille de tissus commence à 868 px, sous l'aperçu. Les cartes de rendez-vous écrasent toujours les noms (capture 06). Au récapitulatif, l'image passe avant le prix. |

## 2. Bugs encore présents ou nouveaux

| # | Gravité | Étapes pour reproduire | Constat |
|---|---|---|---|
| **B6+** | **Haute** | Profil, puis « Estimer », puis toucher la carte Poitrine et saisir 111 au pavé. Revenir au profil. | La carte affiche « Poitrine ESTIMÉE 111 cm » et la prise enregistre `poitrine` dans `estimees`. **Une mesure prise au ruban reste « estimée ».** À l'inverse, une commande dont toutes les mesures sont estimées se valide et donne un patron imprimable. |
| B7 | Moyenne | Nouvelle commande → « Pour qui ? » → taper « zzz ». | Karim reste affiché : la recherche ne filtre toujours pas. |
| B10 | Moyenne | Configurateur du trois-pièces → onglet Tissu. | Le velours (0,9 m en stock) apparaît sans aucune mention de stock. |
| B11 | Moyenne | Classique, Prince de Galles, options, puis mesures. | Le configurateur annonce 941 € (« Prix indicatif »), puis le récapitulatif 929 €. |
| B8 | Moyenne | Fiche tissu marine, R002 avec 2,8 m réservés : inventaire à 1 → Corriger. | La correction est acceptée et le disponible du rouleau devient négatif (−1,8 m). |
| B9 | Moyenne | Coupe d'une commande qui a 1,2 m réservé : saisir 20. | La coupe est acceptée et le rouleau R001 (12,5 m) passe à 0, sans message. |
| B12 | Basse | Mode client → aller sur `#/accueil` → code demandé → « Annuler ». | L'écran de code reste affiché (capture 05). Il faut toucher « Annuler » une deuxième fois. |
| B14 | Basse | Clients → Nouveau client → « Créer la fiche » avec le nom vide. | Aucun message. « Pour qui ? » affiche bien « Indiquez le nom du client ». |
| B15 | Basse | Ouvrir une commande, puis l'abandonner. | Le brouillon reste « En cours » et ne peut pas être supprimé, sauf depuis la Coupe en tapant l'adresse. |
| B16 | Basse | Agenda → rendez-vous le 01/01/2020, puis deux rendez-vous à 10:00 et 10:15. | Le rendez-vous passé est accepté. Le chevauchement donne seulement un message temporaire. Le type par défaut est « Essayage ». L'année n'est pas affichée (« JEUDI 10 DÉCEMBRE »). |
| B17 | Basse | Clients → chercher « 0612 » ou « Bénali ». | Aucun résultat. Seul « 06 12 », tapé avec l'espace, trouve le client. |
| B18 | Info | Ouvrir `#/magazine/xyz` puis « Choisir ». | Erreur JS : `Cannot read properties of null (reading 'modele')`. |
| B2+ | Basse | Client avec une commande au brouillon → supprimer. | La suppression est acceptée. Sur l'accueil reste « Client supprimé · Choisir le modèle », qui ouvre le magazine pour personne. Les rendez-vous et les retouches du client sont effacés sans avertissement. |
| **B20** (nouveau) | Moyenne | Récapitulatif : événement le 20/12, livraison prévue le 06/01 → Valider. | L'alerte rouge s'affiche, mais la commande se valide sans confirmation. |
| **B21** (nouveau) | Moyenne | Bon de commande ou fiche avec « 4 boutonnières fonctionnelles » et le monogramme. | Les textes se chevauchent : « fonctionnelles » recouvre « Boutons », et « Monogramme (initiales dans la doublure) » recouvre « Avec » (capture 04). |
| **B22** (nouveau) | Moyenne | Bon de commande. | Les dates n'ont pas d'année (« Mercredi 6 janvier » pour 2027). Le détail des suppléments n'est pas donné : ils sont noyés dans « façon 755 € ». L'acompte « versé » est simplement la valeur proposée, même si rien n'a été encaissé. Le monogramme « Avec » est accepté sans initiales. |
| **B23** (nouveau) | Basse | Fiche de travail. | Les mesures estimées ne sont pas signalées. Les notes d'essayage saisies dans l'application ne figurent pas sur la fiche. Les options ne sont pas groupées par pièce (veste / pantalon). |
| **B24** (nouveau) | Basse | Réglages : délai −3, acompte 150 %. | Le délai est ramené à 0 sans message, puis l'application affiche 4 semaines. L'acompte de 150 % est accepté, et le solde devient 0. |
| **B25** (nouveau) | Basse | Changer le PIN, puis fermer l'application après la saisie de l'ancien code. | Le PIN stocké est vide : au redémarrage, n'importe qui peut choisir un nouveau code. |

## 3. Ergonomie

- **Gros progrès :**
  - la navigation par menu latéral ;
  - un parcours de commande en 4 étapes, avec une barre fixe « Retour / Suivant » ;
  - le tableau de bord, qu'on lit d'un coup d'œil ;
  - le pavé de saisie, toujours excellent, et désormais utilisable sur téléphone.
- **Configurateur :**
  - il faut des vignettes recadrées sur la pièce concernée ;
  - le panneau « Vos choix » serait plus utile avec le prix de chaque supplément.
- **Récapitulatif :**
  - la liste de 21 options à plat est longue ;
  - il faudrait la grouper par Veste / Pantalon / Gilet et replier les valeurs par défaut.
- **Téléphone :**
  - la grille de tissus doit passer avant l'aperçu ;
  - les cartes de rendez-vous doivent avoir le nom sur une ligne entière ;
  - au récapitulatif, le prix doit passer avant l'image.

## 4. Métier

- **Mesures :** le ventre, le genou et la longueur taille devant devraient être obligatoires pour un costume. Le tour de cou doit être demandé pour la veste. Il manque toujours la longueur taille dos, le montant mesuré et les pentes d'épaule G / D. Les choix « Épaules tombantes » et « Dos voûté » ne modifient toujours aucune cote et ne sont repris ni dans le patron ni sur la fiche.
- **Options :** la liste couvre maintenant l'essentiel. Il manque l'**entoilage** (thermocollé, demi, entoilé), qui est pourtant la première question d'un vrai sur-mesure, et la hauteur de taille du pantalon.
- **Gestion :**
  - les acomptes n'ont ni historique ni mode de paiement, et l'application ne distingue pas un acompte demandé d'un acompte encaissé ;
  - les retouches n'ont pas de ticket ;
  - les corrections d'essayage n'alimentent pas la prise suivante ;
  - le patron de veste n'existe toujours pas (V2).

## 5. Liste priorisée

**P1 : indispensable**
1. Retirer la marque « estimée » dès qu'une valeur est saisie au pavé. Interdire la validation et le patron si des mesures obligatoires sont encore estimées, sauf confirmation explicite (B6+).
2. Corriger la mise en page des PDF (B21). Ajouter l'année aux dates, le détail des suppléments, et distinguer l'acompte demandé de l'acompte encaissé, avec sa date et son mode de paiement (B22).
3. Demander une confirmation avant de valider une commande dont la livraison tombe après l'événement (B20). Afficher ces commandes en alerte sur le tableau de bord.
4. Stock : refuser un inventaire inférieur au réservé et une coupe supérieure au restant (B8, B9). Afficher le stock dans l'onglet Tissu du configurateur (B10).

**P2 : utile**
5. Faire marcher la recherche de « Pour qui ? » (B7). Ignorer les accents et les espaces des numéros (B17).
6. Un seul prix, du configurateur au récapitulatif, ou la mention « estimé avant mesures » (B11).
7. Faire marcher « Annuler » du mode client au premier toucher (B12).
8. Rendre obligatoires le ventre, le genou et le cou (veste). Placer la prise au ruban comme action principale, et faire afficher le tour de ventre par la carte « Ventre ».
9. Brouillons : les supprimer depuis l'accueil, et les supprimer avec le client (B15, B2+).
10. Agenda : refuser les dates passées, bloquer les chevauchements, mettre « Mesures » comme type par défaut et afficher l'année (B16).
11. Téléphone : tissus avant l'aperçu, cartes de rendez-vous sur une ligne pleine, prix en haut du récapitulatif.
12. Fiche de travail : mesures estimées signalées, notes d'essayage reprises, options groupées par pièce (B23).

**P3 : confort**
13. Vignettes recadrées sur la pièce, et doublure non visible veste fermée.
14. Contrôler les réglages (B24). Ne pas effacer le PIN pendant son changement (B25). Message pour un nom vide (B14). Corriger l'erreur B18.
15. Ajouter l'entoilage aux options. Ajouter un ticket et un chiffre pour les retouches. Ajouter les acomptes à encaisser au tableau de bord. Patron de veste.

## Captures

| Fichier | Ce qu'elle montre |
|---|---|
| [t2-01 – Tableau de bord](rapport-captures/t2-01-tableau-de-bord.png) | Nouveau menu, tuiles, panneau Atelier, 7 prochains jours. |
| [t2-02 – Configurateur, onglet Détails](rapport-captures/t2-02-configurateur-details.png) | Suppléments (+20 €), aide « ? », prix qui suit, vignettes sans zoom sur la pièce. |
| [t2-03 – Mesure au ruban marquée « estimée »](rapport-captures/t2-03-mesure-ruban-marquee-estimee.png) | Poitrine saisie à 111 au pavé, toujours « ESTIMÉE ». La carte « Ventre » affiche le tour de taille. |
| [t2-04 – Bon de commande PDF](rapport-captures/t2-04-bon-de-commande-pdf.png) | Document propre, mais textes qui se chevauchent et dates sans année. |
| [t2-05 – Mode client, « Annuler » sans effet](rapport-captures/t2-05-mode-client-annuler-sans-effet.png) | L'écran de code revient après le premier « Annuler » (B12). |
| [t2-06 – Rendez-vous sur téléphone](rapport-captures/t2-06-tel-rendez-vous-ecrases.png) | « Jean- / Philippe / Durand » sur trois lignes, « Karim Benali (exempl » coupé. |
