# Contexte du Projet
Je souhaite développer une application web standalone de **Gestion de Cuisine**. L'objectif principal de la première phase de ce projet est la gestion des recettes de cuisine. L'application devra permettre de stocker, structurer et centraliser des recettes provenant de trois sources distinctes :
1. L'encodage manuel via un formulaire.
2. Le scan/import d'une image ou d'un PDF (recette papier) avec extraction des données.
3. Le scan/parsing d'une URL (site internet de cuisine) pour en générer une fiche recette propre.

# Pile Technique (Stack)
* **Architecture :** Application Web Standalone (idéalement Single Page Application ou architecture légère fullstack).
* **Base de données :** MongoDB.
* **Déploiement / Environnement :** L'application et la base de données MongoDB doivent être conteneurisées à l'aide de Docker (idéalement un fichier `docker-compose.yml` pour orchestrer le tout).
* **Langages/Frameworks :** Propose-moi l'architecture la plus moderne, robuste et légère (par exemple : Node.js/Express ou Python/FastAPI pour le backend, et une interface frontend propre et épurée sans framework lourd, ou du React/Vue très léger). *[Note : Tu peux remplacer cette phrase par tes technos préférées si tu as une idée précise, ex: Python/FastAPI + HTML/Tailwind CSS]*.

# Fonctionnalités Attendues (Phase 1)

## 1. Gestion et Encodage des Recettes
* Un modèle de données (Schema MongoDB) structuré pour une recette contenant au minimum : Titre, Portions (Nb de personnes), Temps de préparation, Temps de cuisson, Liste des ingrédients (avec quantités et unités), Étapes de préparation (liste ordonnée), Catégories/Tags, et une Note personnelle.
* Un formulaire d'encodage manuel fluide et ergonomique.

## 2. Module de "Scan" et Extraction (IA / Parsing)
L'application doit intégrer des points d'entrée (endpoints) capables de traiter :
* **Option A (Image/PDF) :** Téléversement d'une photo de recette. Le système doit extraire le texte (via OCR ou intégration d'une API de LLM de vision) et le structurer automatiquement selon le schéma MongoDB.
* **Option B (URL Web) :** Saisie d'un lien vers un site de cuisine. Le système doit scraper/parser la page (via des sélecteurs ou une IA) pour extraire proprement la recette sans la publicité ni les textes superflus, et générer la fiche recette.

## 3. Interface Utilisateur (UI)
* Une page d'accueil avec la liste des recettes (recherche par titre ou par ingrédient, filtres par tags).
* Une vue détaillée pour chaque fiche recette (propre, lisible, adaptée pour être lue facilement sur un écran dans une cuisine).
* Un bouton d'action pour ajouter une recette (Manuel / Upload de fichier / Lien URL).

# Ce que je te demande de générer :
Pour lancer ce projet sur de bonnes bases, fournis-moi :
1. **L'architecture des dossiers** recommandée pour le projet.
2. **Le schéma de données MongoDB (Mongoose ou document type JSON)** pour la collection des recettes.
3. Le fichier **`docker-compose.yml`** initialisant l'application et l'instance MongoDB.
4. Une proposition de stratégie ou de code d'exemple (Backend) pour la partie parsing d'URL et extraction de texte à partir d'une image.
5. Les premières étapes de configuration pour lancer le projet en local.