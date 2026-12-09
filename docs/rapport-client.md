# Triza vu par le client : rapport d'essai du mode « Montrer au client »

*Point de vue : homme d'environ 40 ans, costume sur mesure pour un mariage, pas technicien, habitué à Hockerty et SuitSupply. Essai fait le 09/12/2026 sur tablette (1280×800) et téléphone (390×844), en mode « Montrer au client » : catalogue, configurateur, choix du tissu et récapitulatif. Le profil corporel a été vu en mode tailleur, parce que le mode client ne l'ouvre pas. Aucune erreur JavaScript relevée (`pageerror` et `console.error` vides).*

## 1. Résumé

**Note : 6,5 / 10.**

L'ensemble est propre, sobre et inspire confiance. Le dessin du costume change vraiment quand je change de tissu ou de détail, et c'est agréable. En revanche, je n'ai jamais eu l'impression d'acheter un costume à 1 000 €. On me montre un modèle et un prix, mais pas les informations qui me décident : quand il sera prêt, combien je paie aujourd'hui, combien d'essayages, ce que je repars avec. Le parcours s'arrête aussi brutalement quand je touche « Choisir ».

**Points forts**
1. **Visuel net et sans bruit.** Chaque modèle a une grande page et une description claire. Rien de technique ni de prix d'achat n'apparaît dans le catalogue.
2. **Le dessin suit mes choix.** Le tissu, le revers (cranté, en pointe, châle), les boutons et les poches plaquées se voient tout de suite sur le mannequin. Les échantillons de tissu ressemblent à de vraies étoffes, et la vue « Tissu de près » est une bonne idée.
3. **Le récapitulatif est transparent.** Il montre le prix, le détail « tissu 180 € + façon 820 € » et la liste de toutes mes options. C'est rassurant.

**Irritants**
1. **« Choisir › » me bloque.** Dans le catalogue et le configurateur, ce bouton ouvre l'écran du code PIN avec « La suite se fait sans le client ». J'ai l'impression d'avoir cassé quelque chose (capture 6).
2. **Le prix est flou et change.** « À partir de 1 023 € » s'affiche alors que le lin coûte 968 €. Le même costume en laine marine coûte 978 € dans le configurateur puis 1 000 € au récapitulatif, sans explication. Il n'y a aucun prix dans le catalogue.
3. **Il manque ce qui me décide.** Rien sur le délai de livraison (je dois savoir si c'est prêt pour le mariage), l'acompte, les essayages, les retouches, ni sur un récapitulatif à recevoir par SMS ou e-mail.

## 2. Parcours écran par écran

### Catalogue (`#/magazine`) : capture 1
- **Première impression :** c'est élégant, comme un magazine, une page par modèle. Le logo Triza (calligraphie bordeaux) est joli sur l'écran du PIN et sur téléphone.
- **Sur tablette, l'en-tête n'a pas de logo.** Il affiche seulement « Modèles », « Écran du client » et « Reprendre ». Je ne sais pas chez quel tailleur je suis : le nom de l'atelier n'apparaît nulle part.
- **Je trouve un costume de mariage, mais pas tout de suite.** Le filtre « Mariage » est caché derrière « Plus de filtres ». Une fois activé, 6 modèles sur 10 restent, et « Le Trois-pièces de cérémonie… pour le marié ou le témoin » me parle tout de suite.
- **Les filtres sont lisibles,** mais les deux rangées « Tous » placées côte à côte (occasion et coupe) n'ont pas de titre : je ne sais pas à quoi chacune se rapporte.
- **On navigue page par page** avec les flèches ‹ › et le repère « 2 / 6 ». Je n'ai pas de vue d'ensemble en vignettes pour comparer les modèles.
- **Aucun prix dans le catalogue.** Sur SuitSupply, je vois « à partir de » dès la liste.
- **Certaines descriptions parlent au tailleur, pas à moi :** « Patron sur mesure imprimé à taille réelle », « pattes de serrage », « passepoilées ».
- **« Détails » et « Choisir » se ressemblent trop :** je ne comprends pas la différence entre les deux boutons.

### Configurateur (`#/modele/<id>`) : captures 2 et 3
- **La mise en page tablette est claire :** options à gauche, onglets Tissu / Style / Extras au milieu, mannequin au centre, prix et bouton à droite.
- **Le dessin est flatteur et réaliste pour le tissu** (prince de Galles, velours bordeaux, lin). La silhouette reste toutefois très carrée et large : la coupe « cintrée » ne se voit pas, et le mannequin n'a pas de visage ni de pieds. C'est correct, sans plus.
- **Ce qui se voit bien :** le tissu, le revers, le nombre de boutons, le croisé et les poches plaquées. Les petites vignettes « croquis » sont parlantes pour le revers et les boutons.
- **Ce qui ne se voit pas :** les fentes (elles sont dans le dos et il n'y a pas de vue de dos, donc les vignettes « Deux fentes / Une fente / Sans fente » sont identiques), les pinces et la ceinture du pantalon (cachées sous la veste), le dos du gilet et le revers du bas de pantalon. Je choisis à l'aveugle.
- **Vocabulaire.** « Passepoilées à rabat », « Pinces », « Pattes de serrage », « Croisé 6×2 » et « Doublure satinée » n'ont aucune explication. Le nom « Extras » et son icône pinceau ne disent pas que ce sont les poches et les fentes.
- **La description à droite ne suit pas mes choix.** Elle dit encore « revers en pointe » après que j'ai choisi « Châle ».
- **Le prix n'est pas assez précis.** Il ne bouge que quand je choisis un tissu, ce qui est logique. Mais la liste des tissus en mode client ne donne aucun prix et aucun écart (« +60 € »), donc je découvre le prix tissu par tissu. Le modèle a un tissu dessiné par défaut (prince de Galles) alors que le lien « Choisir le tissu » laisse entendre qu'aucun n'est choisi.
- **Sur téléphone, c'est le gros problème.** Le mannequin est en haut et les tissus sont en dessous. Quand je touche un tissu en bas, je ne vois plus le costume : le prix et le bouton passent sous l'en-tête à moitié transparent (capture 3). Je dois remonter à chaque essai. La page Style fait plus de 2 000 px de haut.

### « Choisir › » en mode client : capture 6
- **Le parcours s'arrête net.** Toucher le bouton principal ouvre directement le clavier PIN avec « Code du tailleur pour continuer ». Il n'y a ni transition ni « Bon choix ! Votre tailleur va prendre vos mesures ». J'ai rendu la tablette sans savoir ce qui se passait.

### Profil corporel (vu en mode tailleur) : capture 4
- **Les curseurs taille / poids / âge sont simples et le résultat tombe tout de suite.** Pour moi (182 cm, 88 kg, 41 ans) : poitrine 103,5 cm, ventre 92,5 cm, et la carte se met à jour quand je choisis « Ventre : Rond ». Les petits dessins de silhouette (épaules, ventre, dos) sont parlants et sans jugement.
- **Ce n'est pas pensé pour moi.** Le texte parle « du client » à la troisième personne (« parlez-nous un peu du client »). Surtout, l'écran n'est accessible qu'en mode tailleur : le menu latéral (Clients, Stock, Tableau de bord) reste visible pendant que je regarde.
- **La silhouette pointillée ne change pas avec le poids :** elle reste la même pour 60 ou 120 kg.
- **Des termes déroutants.** « Largeur d'épaule 16 cm » me paraît faux, alors que c'est une mesure technique. Les cartes disent « Ventre » et la liste dit « Tour de taille » pour la même mesure.
- **Ce qui rassure :** la mention « ESTIMÉE » en rouge. Il manque une phrase comme « Votre tailleur vérifiera chaque mesure au ruban ».

### Choix du tissu et récapitulatif de commande (`#/cmd/<id>/tissu`, `/recap`) : capture 5
- **La grille de tissus est belle :** étiquette « Conseillé », grammage, prix au mètre, « Disponible ». Le bouton « Tissu de près » donne un vrai zoom de l'étoffe.
- **Le mode client montre quand même « Stock insuffisant ».** Les tissus concernés (velours, rayure tennis) sont grisés alors que le configurateur me laissait choisir le velours. Je me sens frustré : on me l'a proposé, puis retiré.
- **Le récapitulatif est le meilleur écran** (prix, détail tissu + façon, toutes les options). Mais :
  - le prix (1 000 €) n'est pas celui du configurateur (978 €) et rien n'explique l'écart ;
  - sur téléphone, le prix est sous le pli, caché par la barre du bas ;
  - c'est moi, le client, qui peux toucher « Valider la commande » sans le tailleur. Le message « Commande validée. Merci ! » s'affiche, avec « Le tissu est réservé » et « En validant, le tissu est mis de côté dans le stock », un vocabulaire interne ;
  - après validation, je n'ai ni date de livraison, ni acompte, ni date de rendez-vous, ni moyen de recevoir le récapitulatif.

## 3. Suggestions priorisées

### P1 : avant de montrer l'application à un vrai client
1. **Remplacer le PIN brutal par un écran de transition.** Après « Choisir », afficher un écran client (« Excellent choix. Rendez la tablette à votre tailleur pour la prise de mesures ») avec un bouton « Rendre au tailleur ». Le PIN ne vient qu'ensuite.
2. **Ajouter délai, acompte et étapes** au configurateur et au récapitulatif, par exemple : « Prêt en 4 à 6 semaines · 2 essayages · acompte 30 % (300 €) · retouches incluses ». Un champ « Date de l'événement » permettrait d'afficher « prêt pour le mariage du 14 juin ».
3. **Rendre le prix fiable et cohérent.** « À partir de » doit être le vrai minimum (968 €). Afficher l'écart de prix sur chaque tissu (« +45 € ») et expliquer au récapitulatif que le prix est ajusté au métrage réel, ou garder le même calcul aux deux endroits. Montrer un « à partir de » dans le catalogue.
4. **Sur téléphone, garder le costume et le prix visibles** pendant le choix des options : dessin collant en haut ou miniature flottante, puis prix et bouton dans une barre fixe en bas.
5. **Ne pas laisser le client valider seul.** « Valider la commande » doit demander le code du tailleur en mode client, ou devenir « Je confirme mes choix ».

### P2 : confiance et compréhension
6. **Afficher l'identité de l'atelier** (nom, logo) dans l'en-tête du mode client, aussi sur tablette.
7. **Expliquer les termes** avec un « ? » ou une phrase sous chaque option : passepoilée, pince, pattes de serrage, fente, croisé 6×2. Renommer « Extras » en « Poches et finitions ».
8. **Ajouter une vue de dos** et une vue de détail pour les fentes, le pantalon (pinces, ceinture, revers) et le dos du gilet, ou bien retirer les vignettes identiques.
9. **Envoyer le récapitulatif** par SMS, e-mail ou PDF : dessin, options, tissu, prix, acompte, date du prochain rendez-vous.
10. **Mettre à jour la description** du modèle quand une option change, ou la remplacer par la liste des choix en cours.
11. **Cohérence du stock.** En mode client, ne pas proposer dans le configurateur un tissu indisponible, et remplacer « Stock insuffisant » par « Sur commande, +2 semaines ».
12. **Prévoir un profil corporel visible par le client.** Si le tailleur veut le montrer, il faut un mode qui cache le menu, s'adresse au client à la deuxième personne (« Votre taille ») et dit « Votre tailleur vérifiera au ruban ».

### P3 : envie et finition
13. **Ajouter une vue d'ensemble en vignettes** dans le catalogue, en plus du feuilletage page par page. Donner un titre aux rangées de filtres (« Occasion », « Coupe ») et mettre « Mariage » en avant (raccourci ou premier filtre).
14. **Silhouette plus flatteuse :** une taille cintrée visible, des épaules moins carrées, des pieds et des chaussures, un fond plus chaleureux, éventuellement des photos réelles de costumes déjà réalisés par l'atelier.
15. **Faire varier la silhouette pointillée** avec le poids et les choix de morphologie, et harmoniser « Ventre » / « Tour de taille ».
16. **Proposer des accessoires** pour un mariage (pochette, cravate ou nœud, boutons, doublure couleur) avec leur prix.
17. **Clarifier les boutons :** différencier « Détails » et « Choisir », ou garder un seul bouton « Personnaliser ».

## Captures

| # | Fichier | Ce qu'elle montre |
|---|---|---|
| 1 | [client-01-catalogue-mariage.png](rapport-captures/client-01-catalogue-mariage.png) | Catalogue filtré « Mariage » sur tablette : élégant, mais sans prix ni logo. |
| 2 | [client-02-configurateur.png](rapport-captures/client-02-configurateur.png) | Configurateur, onglet Extras : les poches plaquées se voient, les fentes non (vignettes identiques). |
| 3 | [client-03-telephone-tissu-sans-apercu.png](rapport-captures/client-03-telephone-tissu-sans-apercu.png) | Téléphone : en choisissant un tissu, le costume et le prix sortent de l'écran. |
| 4 | [client-04-profil-corporel.png](rapport-captures/client-04-profil-corporel.png) | Mensurations estimées : clair, mais menu du tailleur visible et texte au « client ». |
| 5 | [client-05-recapitulatif.png](rapport-captures/client-05-recapitulatif.png) | Récapitulatif : prix détaillé, mais rien sur le délai ou l'acompte, et le client peut valider seul. |
| 6 | [client-06-choisir-bloque-par-pin.png](rapport-captures/client-06-choisir-bloque-par-pin.png) | « Choisir » en mode client : le PIN s'ouvre sans transition. |
