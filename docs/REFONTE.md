# Casholoco Solo et Direct · parcours de vérification

## Jouer localement

La branche `source` de Predira/casholoco-open contient les deux éditions. `main` et `multiplayer` sont des exports. Cette évolution s’appuie sur la source `d91f837`. Les fichiers publiés sont indépendants des fichiers reconstruits ici.

Depuis la racine, installer les dépendances avec `npm ci`, puis lancer les commandes suivantes.

```sh
npm run typecheck
npm test
npm run sim
npm run build
npm run export:lob7
npm run validate:lob7
npm run build:peer
npm run export:peer
npm run validate:peer
```

Pour essayer les deux exports, servir chaque dossier dans son propre terminal.

```sh
python -m http.server 5290 --bind 127.0.0.1 --directory dist
python -m http.server 5291 --bind 127.0.0.1 --directory dist-peer
```

Ouvrir [Solo](http://127.0.0.1:5290/) ou [Direct](http://127.0.0.1:5291/). Utiliser deux fenêtres pour tester Direct sur un ordinateur. Les codes contiennent des données de connexion. Les échanger uniquement entre participants. L’hôte doit conserver son onglet. La recette de la plateforme et les tests sur deux réseaux physiques restent distincts des précontrôles locaux.

## Ce qui a changé

- L’accueil donne un aperçu des trois cartes. La partie guidée dure huit trimestres, dont les deux premiers accompagnés. La partie libre propose la table habituelle, un tirage de rivaux et un niveau mixte. Un nouveau départ remplace l’unique emplacement Solo après confirmation.
- La carte Classique indique la population sur la carte et la répartition des clients du secteur dans la fiche. Changez de produit pour vérifier que les parts suivent le secteur. La comparaison des coûts indique le supplément ou l’économie par lot en B par rapport à A.
- Sur le plateau hexagonal, « Paysage » révèle le relief et les cultures. Les villes, les usines et les gisements ont leurs propres dessins. Les deux plateformes en mer restent des nœuds du réseau, sans case supplémentaire. Le survol ou le focus au clavier indique le fret et la demande de la destination. Survoler le lac ferme cet aperçu.
- Les deux plateaux à parcelles séparent la marge trimestrielle théorique d’une implantation et le fret d’une livraison. Les propositions de site restent facultatives. Dans l’île, Début rejoint la capitale, Fin rejoint l’usine. La liste des parcelles permet aussi de se déplacer sans WebGL.
- L’Atelier décline les cinq secteurs. Une réserve, une rupture estimée et un agrandissement ont des représentations différentes. Les réglages conservent leurs effets habituels. Les outils de carte et d’atelier disposent de commandes de mouvement.
- Le carnet personnel suit les prévisions, les ordres exécutés et les offres. Les deux défis sont facultatifs. Les rumeurs ne reçoivent une confirmation publique que si le journal en publie effectivement la suite. Les renseignements achetés restent privés.
- Le devis affiche besoin, surplus, coût, réserve et recours éventuel aux achats d’urgence. La confirmation envoie une suite d’achats immédiats. Si une ligne est devenue obsolète, les achats déjà exécutés sont conservés et les autres restent à revoir.
- Le bilan explique le passage du résultat de l’entreprise à la variation de fortune du PDG. Le montant de clôture est figé. Les chiffres du bandeau peuvent déjà refléter des mouvements du trimestre suivant.
- Sur le podium Solo, les parties lancées avec cette version proposent le même départ ou une revanche à deux rivaux. L’ancienne sauvegarde reste lisible même si elle ne contient ni distribution initiale ni carnet. L’état initial peut être reproduit, les décisions suivantes restent libres.
- Direct conserve les codes manuels et les connexions entre navigateurs, sans relais. Le départ d’un invité libère sa place avant le lancement. Après la perte définitive de l’hôte, les données reçues restent consultables en lecture seule.

## Scénarios de non-régression

1. **Lecture et reprise.** En guidé, choisir « À la une », ouvrir l’aide pendant la lecture, puis la fermer. Laisser le gros titre visible trois secondes. Vérifier la progression, retourner à l’accueil et exporter. Importer à T2 dans un profil anglais. L’interface reste anglaise et la partie conserve sa devise, les coches et la prévision de T1.
2. **Concurrence.** Reprendre la même partie dans deux onglets. Dans A, acheter des titres ou clôturer. Dans B, ouvrir « Sauvegarde », copier et revenir à l’accueil. La nouvelle copie de A doit rester intacte. Tester aussi deux acquisitions rapprochées et rapprocher la somme des deux reçus du solde personnel.
3. **Industrie.** Sur l’île avec les yaourts, relever « Le dernier pot », comparer T1 et T2 puis céder ses titres. Les mesures déjà observées restent dans le carnet. Le défi ne change pas la fortune. Vérifier l’Atelier sur les cinq secteurs, en mouvement réduit et en mode normal.
4. **Carte.** À 390 × 844, ouvrir la carte sans défilement préalable, inspecter un site, épingler A et choisir B. Examiner l’écart de marge, revenir à l’usine sans enchérir. Refaire le trajet à partir de B13 au clavier. Vérifier à 320 px la navigation via Plus et le retour au journal.
5. **Direct.** Laisser deux noms vides. Corriger un code incomplet. Remplir la table, libérer une place et réinviter. Envoyer une offre de titres, la renégocier, puis valider des deux côtés. Vérifier aussi qu’une modification du cours par l’hôte invalide le devis de l’invité. Après huit trimestres, comparer les podiums, y compris si un des navigateurs utilise l’anglais.
6. **Fin de partie.** Ouvrir les trois souvenirs et relancer exactement le même départ. Comparer les états initiaux du moteur, indépendamment de l’identifiant de sauvegarde et du record conservé par le client.

## Repères techniques

Le moteur conserve les paramètres des secteurs et le générateur pseudo-aléatoire. La géographie fixe et les calculs redondants d’une même décision sont réutilisés. Aucun prix de marché ni aucune décision adverse ne doit être réutilisé après mutation. Le test de référence économique écarte le lien d’affichage `followsRumor` tout en conservant les textes, les clés cachées et les signatures économiques de référence.

Les métadonnées Solo `setup`, `notebook` et `tutorial` sont facultatives et extérieures à `GameState`. Le carnet Direct demeure en mémoire sur l’appareil qui le tient. Le montant signé `cashChange` du reçu appartient à la réponse individuelle de l’ordre. Le contrôle `expectedPrice` et `expectedCash` est appliqué au moment même de l’achat de matière. L’export texte ne réécrit pas le stockage. La protection interonglets combine comparaison de l’état sauvegardé et verrou Web lorsque le navigateur le fournit.

Les validations automatisées ne mesurent ni le plaisir ni la compréhension réelle. Lors d’un essai avec de nouveaux joueurs, demander avant la clôture quelle caisse finance l’achat, puis après la clôture ce qui explique le score. Observer si le joueur arrive à comparer deux emplacements et souhaite rejouer sans consigne.
