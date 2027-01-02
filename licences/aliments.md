# Aliments
Contient de l'information visée par la Licence du gouvernement ouvert, Canada.
Source : Fichier canadien sur les éléments nutritifs, Santé Canada, 2026. https://ouvert.canada.ca/data/fr/dataset/1b6139bd-ed7e-4043-bc28-ff00e10f3109

Le site officiel était bloqué pendant la fabrication. `data/foods.json` vient d'une conversion JSON du même fichier, trouvée dans le dépôt Musclog. Ce fichier déclare des valeurs officielles non modifiées, sous la licence du gouvernement. Ergol ne change aucune valeur pour 100 g. Des poids de portions manifestement faux sont corrigés par calcul ou retirés : la liste et chaque calcul sont dans `tools/corrections.mjs`, `data/sources.json` et la page « Sources » de l'app. Aucun code de Musclog (GPL-3.0) n'est repris. Les noms courts de `data/courants.json` sont à nous.

Produits emballés : © les contributeurs d'Open Food Facts, https://world.openfoodfacts.org. Base de données sous licence ODbL 1.0, https://opendatacommons.org/licenses/odbl/1-0/, contenus sous licence DbCL 1.0, https://opendatacommons.org/licenses/dbcl/1-0/. Rien n'est inclus dans l'app; chaque fiche est lue à la demande et gardée sur le téléphone.
