# Cahier des charges – Application d'aide au tailleur

7 décembre 2026 · Fares · Version 0.1 (brouillon)

> **Pour Claude Code** : le code de départ est l'app Android « Faty Habilleur » v1.7, dans le dépôt `bhouryf-ctrl/Convert`, branche `ccr-21f5d3ac-rclv9r`, dossier `ruban-craie-android/`. Le site embarqué est `app/src/main/assets/www/index.html` et le tracé du patron de pantalon est dans `app/src/main/assets/www/vendor/patron.js`.

## Contexte et objectifs

L'application aide un tailleur à passer du choix du client à la coupe du tissu, sans recalcul à la main. Elle couvre cinq étapes : choix du modèle dans un catalogue, prise des mesures, choix du tissu en stock, calcul du métrage, puis impression d'un patron à taille réelle.

Objectifs :

- **Gagner du temps** : un patron prêt à imprimer quelques minutes après la prise de mesures.
- **Réduire les erreurs** : mesures enregistrées une fois, réutilisées pour toutes les commandes du client.
- **Mieux gérer le tissu** : proposer seulement les tissus disponibles et réserver le métrage nécessaire.
- **Rassurer le client** : il voit le modèle et le tissu choisis avant la coupe.

Point de départ : un portail tailleur existe déjà dans le dépôt Convert, avec un tracé pas à pas de patron de pantalon (v1.7). La V1 modifie cette app. À terme, l'objectif est une application web vendue par abonnement à plusieurs tailleurs, construite à partir de l'app Android.

## Acteurs et rôles

L'application a **un seul utilisateur : le tailleur**, sur sa tablette. Le client n'a ni compte ni appareil : il regarde l'écran du tailleur et choisit avec lui.

| Personne | Rôle | Utilise l'application ? |
| --- | --- | --- |
| Tailleur | Gère le catalogue, les tissus, le stock et les clients. Prend les mesures, valide le métrage, imprime le patron. | Oui, seul utilisateur |
| Client | Feuillette le magazine et choisit modèle, options et tissu sur la tablette du tailleur. | Non, il regarde l'écran |

Conséquences : pas de comptes ni de gestion des droits, pas d'espace client en ligne. Un code PIN protège l'accès à la tablette.

Pendant le choix, un mode « présentation » masque les prix d'achat, le stock chiffré et les autres clients, pour que le client ne voie que le magazine et les tissus.

## Parcours principal

Six étapes, toutes sur la tablette du tailleur :

1. **Magazine** : choix du modèle. *(client devant la tablette)*
2. **Mesures** : guide pas à pas. *(client présent)*
3. **Tissu en stock** : seuls les tissus disponibles sont proposés. *(client devant la tablette)*
4. **Métrage** : calcul et réservation du tissu. *(tailleur seul)*
5. **Patron 1:1** : impression sur traceur, ou pages A4 en secours. *(tailleur seul)*
6. **Coupe** : le tissu est sorti du stock. *(tailleur seul)*

Les étapes 1 à 3 se font avec le client devant la tablette. Les étapes 4 à 6 se font par le tailleur seul. Le métrage est réservé dès la validation (étape 4) et sorti du stock à la coupe (étape 6).

## Exigences fonctionnelles

Cinq modules, dans l'ordre du parcours. Chaque exigence a un code (EF-xx) pour la suivre.

### 1. Catalogue de modèles (le « magazine »)

- **EF-01** Afficher les modèles sous forme de magazine : grandes photos de personnes portant le costume, feuilletables page par page.
- **EF-02** Filtrer par type (costume 2 pièces, 3 pièces, veste seule, pantalon seul, gilet), par occasion (mariage, travail, cérémonie) et par coupe (droite, cintrée, croisée).
- **EF-03** Fiche modèle : photos, description, pièces qui le composent, options possibles (revers, nombre de boutons, poches, pinces, fentes).
- **EF-04** Le client marque un modèle comme choisi ; il est attaché à sa commande.
- **EF-05** Le tailleur ajoute, modifie et retire des modèles, et téléverse ses propres photos.
- **EF-06** Chaque modèle est relié à un **gabarit de patron** (règles de tracé par pièce). Un modèle sans gabarit ne peut pas aller jusqu'à l'impression.

### 2. Prise et enregistrement des mesures

- **EF-10** Fiche client : nom, téléphone, adresse e-mail facultative, notes de morphologie (épaules tombantes, cambrure, ventre…).
- **EF-11** Guide de prise de mesures pas à pas, avec un schéma par mesure. L'application ne demande que les mesures utiles au modèle choisi.
- **EF-12** Mesures de base *(liste à valider par le tailleur)* : tour de cou, carrure dos, carrure devant, largeur d'épaule, tour de poitrine, tour de taille, tour de bassin, longueur de bras, tour de bras, tour de poignet, longueur de veste, tour de cuisse, longueur de pantalon, entrejambe, tour du bas, hauteur de taille.
- **EF-13** Contrôles de cohérence : alerte si une valeur sort des bornes habituelles ou contredit une autre (ex. entrejambe plus grand que la longueur de pantalon).
- **EF-14** Historique : chaque prise de mesures est datée et garde l'auteur. Une nouvelle commande reprend les dernières mesures, modifiables.
- **EF-15** Aisances : le tailleur règle l'aisance par modèle (valeurs par défaut) et peut la retoucher pour un client.

### 3. Choix du tissu et lien avec le stock

- **EF-20** Catalogue de tissus : référence, nom, photo, composition, poids (g/m²), laize (largeur du rouleau, en cm), motif (uni, rayé, carreaux) avec la taille du raccord, prix au mètre.
- **EF-21** Chaque référence est liée à un ou plusieurs rouleaux réellement présents chez le tailleur, avec le métrage restant.
- **EF-22** Le client ne voit que les tissus disponibles en quantité suffisante pour son modèle et ses mesures. Les autres apparaissent grisés avec la mention « stock insuffisant ».
- **EF-23** Pour chaque modèle, l'application propose une sélection de tissus conseillés ; le client choisit librement parmi le stock.
- **EF-24** À la validation de la commande, le métrage est **réservé** sur le rouleau. Il est **sorti du stock** à la coupe.
- **EF-25** Le tailleur saisit les entrées de stock (nouveau rouleau, réception) et corrige les écarts (inventaire). Alerte sous un seuil.
- **EF-26** Aperçu du tissu sur le modèle, quand une photo préparée existe (comme le configurateur actuel).

### 4. Moteur de calcul du métrage

- **EF-30** Entrées : pièces du patron calculées pour le client, laize du tissu, sens du tissu (avec ou sans sens), raccord du motif, valeurs de couture, marge de sécurité.
- **EF-31** Méthode : placer les pièces sur une bande de la largeur de la laize (placement automatique), puis mesurer la longueur utilisée. Résultat en **mètres linéaires** de rouleau, arrondi aux 10 cm supérieurs.
- **EF-32** Afficher aussi la surface en m² et le taux de chute (part du tissu perdue).
- **EF-33** Calcul séparé pour la doublure et la toile thermocollante *(hypothèse : utile dès la V1 pour la veste)*.
- **EF-34** Avant d'avoir le patron complet, donner une **estimation rapide** par tableau (modèle × taille × laize) pour présenter un prix au client.
- **EF-35** Le tailleur peut corriger le métrage proposé ; l'application garde les deux valeurs (calculée et retenue).
- **EF-36** Prix indicatif : métrage × prix au mètre + façon du modèle.

### 5. Patron grand format à imprimer

- **EF-40** Générer les pièces du patron à partir du gabarit du modèle et des mesures : veste (devant, dos, côté, manches, col, parementure, poches), pantalon (devant, dos, ceinture), gilet.
- **EF-41** Chaque pièce porte : nom, nom du client, numéro de commande, droit-fil, crans de montage, lignes de couture et de coupe, nombre de pièces à couper.
- **EF-42** Sortie **PDF vectoriel à l'échelle 1:1** en deux formats : grand format pour traceur (rouleau 91 cm ou A0) et pages A4 ou A3 à assembler.
- **EF-43** En mode pages : repères d'assemblage, plan des pages et carré de contrôle de 10 cm sur la page de garde.
- **EF-44** **Plan de coupe** : une vue du placement des pièces sur la laize, issue du moteur de métrage, pour poser le patron sur le tissu.
- **EF-45** Mode « tracé pas à pas » pour tracer à la main sur papier, avec fiche de cotes (déjà fait pour le pantalon dans la v1.7).
- **EF-46** Export DXF pour un logiciel de CAO ou une table de coupe *(option, V2)*.

## Exigences non fonctionnelles

| Code | Thème | Exigence |
| --- | --- | --- |
| ENF-01 | Précision | Le patron imprimé respecte l'échelle à ±1 mm sur le carré de 10 cm. Les mesures sont saisies au demi-centimètre près. |
| ENF-02 | Appareils | Une tablette Android à l'atelier, en paysage. Ordinateur seulement pour envoyer le patron au traceur, si besoin. Même base que l'app Android actuelle (v1.7). |
| ENF-03 | Hors ligne | Prise de mesures, catalogue et génération du patron fonctionnent sans Internet. Les données vivent sur la tablette, avec sauvegarde externe (voir ENF-08). |
| ENF-04 | Rapidité | Calcul du métrage en moins de 5 secondes, PDF du patron en moins de 15 secondes sur une tablette moyenne. |
| ENF-05 | Simplicité | Grandes zones tactiles, peu de texte, utilisable par un tailleur peu habitué à l'informatique. |
| ENF-06 | Langues | Français d'abord. Arabe à prévoir *(à confirmer)* : l'interface doit accepter l'écriture de droite à gauche. |
| ENF-07 | Données personnelles | Les mesures et coordonnées sont des données personnelles : consentement du client, droit de suppression, tablette protégée par code PIN. |
| ENF-08 | Sauvegarde | Sauvegarde automatique quotidienne, export complet (clients, mesures, stock) en un fichier. |
| ENF-09 | Unités | Centimètres et mètres par défaut. Pouces en option *(hypothèse)*. |
| ENF-10 | Évolutivité | Ajouter un modèle ou un tissu ne demande pas de développeur, seulement l'écran d'administration. Un nouveau gabarit de patron, lui, demande du code. |

## Modèle de données

Neuf objets principaux. Une commande relie un client, un modèle, une prise de mesures et un rouleau de tissu.

| Objet | Champs principaux | Lié à |
| --- | --- | --- |
| Client | id, nom, téléphone, e-mail, notes de morphologie, consentement (date) | Mesures, Commandes |
| Prise de mesures | id, client, date, auteur, valeurs (cm) par code de mesure, commentaires | Client, Commande |
| Modèle | id, nom, type, coupe, photos, options possibles, aisances par défaut, prix de façon | Gabarit, Tissus conseillés |
| Gabarit de patron | id, version, pièces, mesures requises, règles de tracé | Modèle |
| Tissu (référence) | référence, nom, photo, composition, poids, laize, sens, motif, raccord, prix au mètre | Rouleaux |
| Rouleau | id, référence tissu, métrage initial, métrage restant, métrage réservé, emplacement | Tissu, Mouvements |
| Mouvement de stock | id, rouleau, type (entrée, réservation, sortie, correction), quantité (m), date, commande | Rouleau, Commande |
| Commande | id, client, modèle, options choisies, prise de mesures, tissu, rouleau, métrage calculé, métrage retenu, prix, statut | Tout le reste |
| Patron généré | id, commande, version du gabarit, date, fichiers PDF (1:1, pages, plan de coupe) | Commande |

Le patron garde la version du gabarit utilisée : une commande ancienne se réimprime à l'identique même après une mise à jour.

Statuts d'une commande : brouillon, mesures prises, tissu réservé, patron imprimé, coupé, essayage, terminé, livré.

## Liste des écrans

| N° | Écran | Montré au client ? | Contenu principal |
| --- | --- | --- | --- |
| E1 | Accueil atelier | Non | Commandes du jour par statut, alertes de stock, bouton « Nouveau client » |
| E2 | Magazine des modèles | Oui (mode présentation) | Pages photo plein écran, filtres, bouton « Je choisis ce modèle » |
| E3 | Fiche modèle | Oui (mode présentation) | Photos, pièces, options (revers, boutons, poches), tissus conseillés |
| E4 | Fiche client | Non | Coordonnées, morphologie, historique des mesures et des commandes |
| E5 | Prise de mesures | Non | Une mesure par écran avec son schéma, saisie au clavier numérique, alertes de cohérence |
| E6 | Choix du tissu | Oui (mode présentation) | Grille de tissus en stock, filtres (couleur, motif, prix), aperçu sur le modèle |
| E7 | Récapitulatif de commande | Oui | Modèle, options, tissu, prix indicatif, validation et réservation du tissu |
| E8 | Métrage et plan de coupe | Non | Placement des pièces sur la laize, longueur en mètres, chute, correction manuelle |
| E9 | Patron | Non | Aperçu des pièces, contrôles (aisances, longueurs de coutures), impression traceur ou pages, mode pas à pas |
| E10 | Stock de tissus | Non | Rouleaux, métrage restant et réservé, entrées, inventaire, seuils |
| E11 | Réglages | Non | Modèles, photos, aisances par défaut, prix de façon, code PIN, sauvegarde |

## Hypothèses

Ces points ne viennent pas de la demande. Ce sont des choix par défaut, à confirmer ou corriger.

| N° | Hypothèse | Pourquoi |
| --- | --- | --- |
| H1 | Décidé : on part de l'app Android « Faty Habilleur » v1.7 (espace tailleur, configurateur, patron de pantalon) et on la modifie. | Réponse de Fares, 7 décembre. Le tracé du pantalon, l'impression 1:1 et l'aperçu du tissu existent déjà. |
| H2 | Décidé : costume homme seulement pour la V1 et la démo (veste, pantalon, gilet). La femme viendra plus tard, en ajoutant des modèles, des mesures et des gabarits. | Le client visé est un homme (réponse de Fares, 7 décembre). |
| H3 | Le tissu se vend et se compte en mètres linéaires de rouleau, pas en m². Les m² sont affichés en information. | C'est l'usage chez les drapiers : la laize est fixe, seule la longueur varie. |
| H4 | Un « format grand angle » veut dire un patron à taille réelle, imprimé sur traceur ou en pages à assembler. | Interprétation de la demande. |
| H5 | Décidé : le tailleur a un traceur grand format. C'est la sortie principale ; les pages A4/A3 restent en secours. | Réponse de Fares, 7 décembre. Largeur du rouleau du traceur à confirmer. |
| H6 | Les gabarits de patron (veste, gilet) sont écrits dans le code à partir d'une méthode de coupe classique, puis validés par une toile. | Comme pour le pantalon actuel. |
| H7 | Les photos du magazine sont fournies par le tailleur ou libres de droits. | Les photos de catalogues de marques ne peuvent pas être reprises sans accord. |
| H8 | Pas de paiement en ligne ni de facturation dans l'application en V1. | Non demandé. |

## Questions ouvertes

Q1 à Q3 sont réglées. Les autres précisent la V1 sans en changer le périmètre.

- [x] **Q1** Réglée : homme seulement pour la V1 et la démo, femme ensuite (voir H2).
- [x] **Q2** Réglée : il a un traceur grand format. Reste à savoir sa largeur de rouleau (91 cm, 107 cm, A0…) et sa marque.
- [x] **Q3** Réglée : on part de l'app v1.7, puis une application web par abonnement (voir Découpage en versions).
- [ ] **Q4** Quelle méthode de coupe le tailleur utilise-t-il (Lefebvre, Darroux, maison) ? Les gabarits doivent suivre la sienne.
- [ ] **Q5** Combien de références de tissu et de rouleaux en stock aujourd'hui ? Y a-t-il déjà une liste (cahier, Excel) à importer ?
- [ ] **Q6** Les tissus sont-ils tous de la même laize (souvent 150 cm), ou plusieurs largeurs ?
- [ ] **Q7** Le prix montré au client : seulement le tissu, ou tissu + façon ?
- [ ] **Q8** Langue de l'interface : français seul, ou aussi arabe ?
- [ ] **Q9** Faut-il envoyer un récapitulatif au client (SMS, WhatsApp, PDF) après le choix ?
- [ ] **Q10** Le tailleur a-t-il des photos pour le magazine, ou faut-il en trouver ?

## Découpage en versions

La V1 livre le parcours complet pour le pantalon, déjà tracé dans l'app actuelle. La veste, plus longue à mettre au point, arrive en V2.

| Version | Contenu | Dépend de |
| --- | --- | --- |
| V1 | Magazine, fiche client, mesures, stock de tissus avec réservation, métrage du pantalon, patron pantalon 1:1 sur traceur (pages A4/A3 en secours), plan de coupe | Réponses à Q2, Q3, Q5, Q6 |
| V2 | Veste et gilet (gabarits, métrage, patron), doublure et toile, estimation rapide par tableau | Q4, toiles d'essai du tailleur |
| V3 | Export DXF, envoi du récapitulatif au client, vêtements femme | Q9 |

**V4 – Application web par abonnement.** Chaque tailleur a son compte et ses propres données (clients, modèles, stock), avec un abonnement mensuel. Le passage est facilité par la structure actuelle : l'app v1.7 est déjà un site web emballé dans Android.

Pour ne pas tout refaire en V4, la V1 doit déjà :

- rattacher chaque donnée à un atelier (un identifiant d'atelier, même s'il n'y en a qu'un) ;
- garder le calcul du métrage et du patron séparé de l'affichage, pour le réutiliser sur le web ;
- prévoir l'export et l'import complets des données, pour migrer la tablette vers le compte web.

Questions pour la V4, à traiter plus tard : prix et formules d'abonnement, essai gratuit, mode hors ligne sur le web, hébergement des données.
