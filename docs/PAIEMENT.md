# Paiement et vérification

État : les règles, les preuves et le calcul des sommes dues fonctionnent dans l'application. Le paiement est simulé (`pay.js`).

## Choix proposé : ne jamais garder l'argent, débiter seulement l'échec

1. À la signature, Stripe enregistre la carte sans rien débiter (`SetupIntent`, `usage: off_session`). La banque peut demander une validation à ce moment-là.
2. Un oubli reste contestable 24 h (joker, problème technique).
3. Ensuite, le serveur débite la mise (`PaymentIntent`, `off_session: true`). Si la banque exige une nouvelle validation, l'utilisateur reçoit un lien, et aucun nouveau pacte n'est possible avant paiement.

Pourquoi pas un dépôt rendu en cas de réussite : garder puis rendre l'argent de clients peut relever des services de paiement réglementés. Pourquoi pas une cagnotte partagée entre gagnants : cela se rapproche d'un pari.

## Faire payer pour de vrai, par étapes

1. **Mode test Stripe** : le vrai écran de carte, avec des cartes fictives. On vérifie tout le parcours sans argent.
2. **Cercle privé** : 10 à 20 proches, mises de 5 €, plafond de 50 € par mois et par personne, remboursement à la main en cas de litige.
3. **Ouverture** : après l'avis du juriste et l'accord d'Apple et de Google.

Ce qui rend le paiement acceptable pour l'utilisateur : la somme maximale affichée avant de signer (déjà fait), un joker (déjà fait), 24 h pour contester (déjà fait), des rappels avant l'heure (déjà fait), et un reçu à chaque débit.

## Il faut un serveur

Le téléphone ne doit jamais décider d'un débit : il peut être éteint, désinstallé ou modifié.

| Élément | Rôle |
|---|---|
| Table `pacts` | copie signée des conditions, non modifiable après signature |
| Table `checks` | preuve, heure **du serveur**, résultat |
| Tâche toutes les 5 min | repère les échéances passées sans preuve, puis débite 24 h après |
| Webhook Stripe | paiement réussi, refusé, contesté |

Clé unique par `pacte + date` sur chaque débit : une même échéance ne peut pas être débitée deux fois.

## Vérifier « plus ou moins » l'engagement

| Preuve | Contre la triche | Limite |
|---|---|---|
| Photo | appareil photo uniquement, consigne tirée au sort | une photo d'écran reste possible |
| Lieu | à moins de 150 m, refus si le GPS est imprécis | position falsifiable sur téléphone modifié |
| Lever | validation dans l'heure qui précède, avec photo | on peut se recoucher |
| Témoin | un proche reçoit le bilan et la dernière photo | complaisance |

Étapes suivantes : analyse automatique de la photo par une IA (objet demandé présent ou non), avis humain seulement en cas de doute ou de contestation ; puis pas, sport et sommeil via Santé.
En cas de doute, ne pas débiter : un débit injuste coûte plus cher qu'un tricheur.

## Où va l'argent, et le modèle économique

- **Pénalités gardées par l'application** : simple, mais l'application gagne quand l'utilisateur échoue. À afficher clairement.
- **Pénalités reversées à une association** (modèle annoncé par Forfeit et StickK) : plus sain ; il faut une convention avec l'association.
- **Recommandation** : une part à une association, une part pour les frais, et un abonnement pour l'analyse des photos et les pactes à plusieurs.

## À faire valider avant d'encaisser un euro

- Un juriste : qualification de la pénalité, droit de rétractation, mineurs, plafond par mois (50 € conseillé au début).
- Les règles d'Apple et de Google sur ce type de paiement hors achat intégré.
- Des conditions générales affichées avant la signature, et une preuve d'acceptation enregistrée.

## Décisions à prendre

1. Destination des pénalités : association, application, ou les deux ?
2. Plafond mensuel par personne ?
3. Structure juridique qui signe avec Stripe ?

Sources : [Stripe, Setup Intents](https://docs.stripe.com/payments/setup-intents), [Forfeit sur l'App Store](https://apps.apple.com/us/app/-/id1633125787), [StickK](https://en.wikipedia.org/wiki/StickK)
