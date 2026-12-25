# Désamorce ou explose !!!

Jeu de désamorçage de bombe à 2 joueurs : **le joueur VR** a la bombe (casque Quest ou navigateur), l'autre lit le manuel.
Tout le jeu tient dans un seul fichier : `index.html`. Three.js est inclus, donc il marche **sans internet**.

## Jouer
En ligne : https://kevbeud-gif.github.io/D-samorce-ou-explose-/ (ou ouvre `index.html`).

1. Accueil sur fond noir : dossier **TOP SECRET** (le manuel, à lire sur téléphone) ou bombe **VR** (casque). Le jeu se joue uniquement en VR.
2. Choix de la **bombe adulte** (le bunker) ou de la **bombe enfant** (la chambre, bombe en plastique façon jouet).
3. Réglages dans la pièce, puis on joue.

- **3 difficultés** : Recrue, Agent, Expert. **4 modules sont réservés à l'Expert** : Binaire, Portes logiques, Couleurs, Chrono.
- **Pack enfant** dans une chambre d'enfant, avec son propre manuel.
- Un **réveil** sur la table sonne de temps en temps : frappe la bonne cloche.

## Mode développeur
L'adresse `…/?dev` réaffiche l'entrée « Jouer sur l'écran », cachée pour les joueurs. Elle sert aux mises à jour et aux captures.

## Tests
```
npm i playwright   # si besoin
node tests/test_jeu.js
```
Les tests résolvent automatiquement chaque module des centaines de fois, jouent des parties complètes dans chaque difficulté, vérifient le manuel et le mode hors ligne.
Ils se terminent par le verdict **JEU TERMINÉ : OUI / NON**.

## Icônes
Le dossier `icones/` contient le logo (`logo.png`, 1024×1024, affiché sur l’accueil) et 5 icônes en 512×512 : style réaliste et sombre : charge explosive, réveil, fil coupé, Expert (crâne au pochoir), manuel confidentiel.
