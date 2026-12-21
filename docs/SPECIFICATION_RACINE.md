# Racine — Spécification produit

*Racine est un produit de Sentinelle Services. Document de référence du produit : à tenir à jour à chaque évolution de la charte, des parcours ou de l'architecture.*

Version 1.0 · 21 décembre 2026

---

## 1. Objectif

Racine trie automatiquement les réclamations clients des banques et des établissements de microfinance de la zone CEMAC. Pour chaque réclamation, il établit la **cause racine** (le nom du produit vient de là), détecte les retards au regard du règlement **COBAC R-2020/06** et produit le **rapport de conformité** attendu par le superviseur.

Ce qu'il apporte :

- **Gain de temps** : une réclamation lue et classée en quelques secondes, au lieu d'un tri manuel ligne par ligne.
- **Conformité** : les réclamations restées plus de 45 jours sans réponse finale sont signalées dès l'import, avant qu'elles ne deviennent une non-conformité constatée.
- **Pilotage** : les pics de volume par cause (fraude, double débit, panne Mobile Money…) apparaissent comme points d'attention, et non au détour d'un audit.
- **Souveraineté** : le classement peut tourner dans le cloud (Gemini) ou sur les serveurs de l'établissement (Ollama), sans changer d'interface.

Non-objectifs de la version actuelle : répondre au client final, remplacer l'outil de gestion des réclamations de l'établissement, traiter d'autres règlements que la COBAC.

## 2. Utilisateurs

| Profil | Qui | Ce qu'il fait dans Racine | Ce qu'il attend de l'interface |
|---|---|---|---|
| **Agent de traitement** | Chargé de clientèle, agent du service réclamations | Importe l'export du jour, lance le classement, consulte les réclamations d'une cause | Rapidité, une action évidente à chaque étape, messages clairs en cas d'échec |
| **Superviseur** | Responsable réclamations, responsable conformité, contrôle interne | Suit les retards, lit les points d'attention, génère et télécharge le rapport COBAC | Indicateurs lisibles d'un coup d'œil, fiabilité du classement affichée, rapport citable |
| **Administrateur de l'organisation** | Propriétaire ou administrateur du compte de l'établissement | Crée l'organisation, invite les collègues | Gestion simple des accès, sans support technique |

Contexte d'usage : postes de bureau en agence ou au siège, écrans de 13 à 24 pouces, parfois tablettes, connexion réseau variable. Utilisateurs francophones, pas nécessairement à l'aise avec l'informatique. L'interface doit inspirer **confiance et sérieux** : c'est un outil de conformité bancaire.

## 3. Fonctionnalités

### 3.1 Comptes et organisations
- Connexion par e-mail et mot de passe, ou par Google ou Microsoft quand ils sont activés.
- Mot de passe oublié : envoi d'un lien, puis choix d'un nouveau mot de passe.
- Création d'une organisation (nom de l'établissement, pays CEMAC facultatif).
- Invitation de collègues par e-mail (rôles : propriétaire, administrateur, membre) ; l'invité rejoint l'organisation à la création de son compte.
- Les données appartiennent à l'organisation, pas au compte : rien n'est perdu au départ d'un collaborateur.

### 3.2 Import des réclamations
- Fichiers CSV, Excel (.xlsx, choix de la feuille) ou JSON, lus **dans le navigateur** : le fichier n'est jamais téléversé tel quel.
- Correspondance des colonnes devinée à partir des en-têtes, puis vérifiable et corrigible ; seule la colonne de texte est obligatoire.
- Aperçu des quatre premières réclamations et décompte des lignes ignorées avant validation.
- Échantillon de démonstration de 150 réclamations pour découvrir le produit.

### 3.3 Classement par cause
- Classement par IA dans une taxonomie fixe de causes (Mobile Money échouée, double débit, frais non justifiés, erreur de destinataire, fraude, etc.), avec niveau de confiance.
- Deux hébergements au choix : **Cloud** (Gemini) ou **Sur site** (Ollama, sur les serveurs de l'établissement) ; choix du modèle dans chaque hébergement.
- Bilan de fiabilité après chaque classement : réclamations classées par l'IA, réclamations classées par mots-clés faute de réponse de l'IA, échecs d'appel ; chaque cas propose de relancer.
- Précision mesurée par rapport à une catégorie de référence quand le fichier importé en contient une.

### 3.4 Suivi et points d'attention
- Indicateurs : nombre de réclamations, nombre classées, nombre **en retard**, précision par rapport à la référence.
- Une réclamation est **en retard** si son statut l'indique ou si elle est restée plus de 45 jours sans réponse finale (`estEnRetard`, `src/lib/patternDetection.ts`).
- Points d'attention calculés sans IA (rapides et reproductibles) : pics de volume par cause sur 14 jours glissants, et non-conformités COBAC (retards).
- Liste des réclamations filtrable par cause, paginée par 50.

### 3.5 Rapport de conformité COBAC
- Génération du rapport (règlement R-2020/06), aperçu à l'écran et téléchargement en Markdown.

### 3.6 Comparaison de modèles (usage avancé)
- Sur les réclamations dotées d'une catégorie de référence : exactitude, replis, latence, temps estimé pour 600 réclamations, calibration de la confiance ; export Markdown.

## 4. Parcours

### 4.1 Premier accès
1. **Connexion** ou **création de compte** (écran centré, une seule action principale : « Se connecter » ou « Créer le compte »).
2. **Organisation** : si une invitation attend l'utilisateur, l'action principale est « Rejoindre » ; sinon, « Créer l'organisation ».
3. Arrivée sur l'écran **Réclamations**, vide : l'état vide explique ce que fait Racine et propose « Importer un fichier » (action principale) ou « Essayer avec l'échantillon ».

### 4.2 Traitement courant (agent)
L'action principale de l'écran Réclamations suit l'avancement du dossier, et c'est toujours le seul bouton plein de l'écran :

| État du portefeuille | Action principale |
|---|---|
| Aucune réclamation | Importer un fichier (dans l'état vide) |
| Réclamations non classées | Classer les réclamations |
| Toutes classées, pas de rapport | Générer le rapport COBAC |
| Rapport généré | Télécharger le rapport |

Les actions secondaires restent visibles (« Importer ») ou sont rangées dans le menu « Plus d'actions » : classer à nouveau, régénérer le rapport, comparer les modèles, charger l'échantillon, vider l'écran (avec confirmation, sans suppression des données enregistrées).

### 4.3 Supervision
1. Lecture des indicateurs, en particulier **En retard**.
2. Lecture des **Points d'attention** (retards COBAC signalés en ambre, pics de volume en neutre).
3. Filtre par cause pour examiner une famille de réclamations.
4. Génération puis téléchargement du rapport de conformité.

### 4.4 Cas d'erreur
| Situation | Ce que voit l'utilisateur |
|---|---|
| Fichier illisible | Message rouge dans la boîte d'import : ce qui a échoué et quoi vérifier (format, ligne d'en-têtes) |
| Colonne de texte non choisie | Message dans la boîte d'import, bouton « Importer » désactivé |
| Appel au serveur d'analyse en échec | Message rouge avec le nombre de réclamations touchées et un bouton « Relancer » |
| IA indisponible, classement par mots-clés | Message neutre (pas rouge : ce n'est pas une erreur) avec « Reclasser » |
| Organisation illisible | Écran dédié : « Réessayer » ou « Se déconnecter », jamais l'écran de création d'organisation |
| Service d'authentification injoignable | Message d'erreur sur l'écran de connexion invitant à vérifier le réseau |

## 5. Charte graphique

### 5.1 Couleurs

| Rôle | Valeur | Token CSS | Usage |
|---|---|---|---|
| Bleu canard (principal) | `#0F5C63` | `accent` | Bouton principal, lien, onglet actif, logo, focus |
| Canard foncé | `#0A3F44` | `heading`, `accent-hover` | Titres, survol du bouton principal |
| Blanc | `#FFFFFF` | `surface` | Cartes, en-tête, dialogues |
| Gris fond | `#F2F4F5` | `base`, `elevated` | Fond de page, survols discrets |
| Gris texte | `#3F4A52` | `ink` | Texte courant |
| Bordures | `#D5DADD` | `line` | Bordures de cartes, séparateurs |
| **Ambre (seule couleur d'alerte)** | `#C98A12` | `late` | **Uniquement** les réclamations en retard |
| Rouge (erreur) | `#B42318` | `danger` | **Uniquement** les vraies erreurs (échec d'appel, fichier illisible, saisie invalide) |

Teintes dérivées, obtenues par mélange avec le blanc et donc sans nouvelle couleur : `line-soft` (séparateurs de lignes de tableau), `accent-soft`, `late-soft`, `danger-soft` (fonds de messages et de pastilles).

Règles :
- **Pas de vert.** Une réussite s'affiche en bleu canard, avec une icône de validation.
- **Pas de rouge hors erreur.** Un classement approximatif, une sévérité « élevée » ou un modèle peu fiable ne sont pas des erreurs : ils s'écrivent en texte, en neutre.
- **L'ambre ne porte jamais de texte** (contraste 2,95:1 sur blanc, sous le seuil AA). Il marque une pastille, un filet à gauche d'une ligne, une icône horloge, toujours accompagnés du mot « En retard ».
- **Catégories causales en neutre** : pastille blanche bordée de gris, sans couleur par catégorie.

### 5.2 Contrastes vérifiés (WCAG 2.1, calcul sRGB)

| Paire | Ratio | Niveau |
|---|---|---|
| Blanc sur `#0F5C63` (bouton principal) | 7,69 | AAA |
| `#0A3F44` sur `#F2F4F5` (titres) | 10,53 | AAA |
| `#3F4A52` sur `#F2F4F5` (texte) | 8,23 | AAA |
| `#5B6770` sur `#F2F4F5` (texte secondaire, `ink-soft`) | 5,26 | AA |
| `#B42318` sur blanc (erreur) | 6,57 | AA |
| `#7B868E` sur blanc (bord des champs, `line-strong`) | 3,72 | Composant d'interface, 3:1 requis |

### 5.3 Logo

- Un **R** d'un seul trait, une seule couleur (`currentColor`) : `src/components/RacineLogo.tsx`. Tracé de référence (viewBox 200 × 200) :
  `polyline 68,166 68,34 132,34 154,70 132,106 88,106` et `line 108,106 → 152,166`, épaisseur 14, extrémités droites, angles vifs.
- Dans l'interface, le R est en bleu canard, suivi du mot « Racine » en canard foncé. Quand le mot est écrit à côté, le logo est décoratif pour les lecteurs d'écran.
- **Favicon et icône d'appli** : disque plein `#0F5C63`, R blanc. Pour rester lisible à 16 px, le R y est réduit à 74 % et son trait épaissi à 26 (`public/favicon.svg`). Déclinaisons PNG : `favicon-32.png`, `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png`, déclarées dans `site.webmanifest`.

### 5.4 Typographie

Police commune à tous les produits Sentinelle Services, embarquée dans le projet (`public/fonts`, déclarations `@font-face` dans `src/index.css`, format woff2, licences jointes) :

| Rôle | Police | Poids | Usage | Repli |
|---|---|---|---|---|
| **Primaire** | **Inter** (SIL OFL 1.1) | 400, 500, 600, 700 | Tout le texte : titres, paragraphes, boutons, menus, libellés, chiffres courants (avec chiffres tabulaires) | `system-ui, sans-serif` |
| **Secondaire** | **DejaVu Sans Mono** (licence Bitstream Vera, ajouts DejaVu dans le domaine public) | 400, 700 | **Uniquement** numéros de dossier, montants, dates techniques (ex. `2026-06-23`) et code | `ui-monospace, monospace` |
| Secours impression | **Liberation Sans** (SIL OFL 1.1) | 400, 700 | Documents imprimés seulement, si Inter n'est pas disponible | `Arial, sans-serif` |

Échelle : titre de page 30 px (600), titre de section 16–24 px (600), texte 14 px (400), texte secondaire 12,5–13 px, chiffres clés 28 px (600). Les fichiers sont convertis en woff2 sans sous-ensemble ni retouche : « Liberation » est un nom réservé par l'OFL, qu'une version modifiée ne pourrait plus porter.

### 5.5 Style

Moderne et épuré : beaucoup d'espace blanc, cartes blanches aux coins arrondis (16 px) sur fond gris clair, bordures fines plutôt qu'ombres, une ombre légère réservée aux menus et dialogues, icônes au trait (Lucide), pas de majuscules décoratives. Ton des textes : vouvoiement, phrases courtes, vocabulaire métier (réclamation, cause, délai COBAC).

## 6. Règles d'IHM

Elles sont portées par les composants communs (`src/components/ui.tsx`) pour qu'aucun écran n'ait à les réappliquer.

1. **Hiérarchie claire** : un seul titre de niveau 1 par écran ; titre, puis indicateurs, puis contenu ; le texte secondaire est plus petit et plus clair, jamais moins lisible que le niveau AA.
2. **Espace** : marges de page de 24 à 40 px, 32 px entre blocs, contenu limité à 1 280 px de large.
3. **Une action principale par écran** : un seul bouton plein (`variant="primary"`). Les autres actions sont secondaires (bordées), discrètes (sans bordure) ou rangées dans « Plus d'actions ».
4. **Contrastes WCAG AA** : tous les textes ≥ 4,5:1, bords de champs et éléments d'interface ≥ 3:1 (voir 5.2). La couleur ne porte jamais seule une information.
5. **États vides utiles** : dire ce qui manque, à quoi sert l'écran et proposer l'action qui le remplit.
6. **Messages d'erreur utiles** : ce qui s'est passé, ce que cela implique, quoi faire, avec un bouton d'action quand c'est possible (« Relancer », « Réessayer »). Les erreurs sont annoncées aux lecteurs d'écran (`role="alert"`), les autres messages poliment (`role="status"`).
7. **Navigation au clavier** : lien « Aller au contenu » en tête de page, anneau de focus unique et visible (2 px bleu canard), onglets de catégories au clavier (flèches, Début, Fin), menus fermés par Échap avec retour du focus, dialogue d'import modal (focus piégé, Échap, retour du focus).
8. **Cibles tactiles ≥ 44 px** : boutons, champs, onglets, éléments de menu, cases à cocher du comparatif.
9. **Cohérence des composants** : un seul composant par usage (`Button`, `Alert`, `Card`, `Tag`, `FIELD_CLASS`) et un seul jeu de libellés (statuts : Nouvelle, En cours, Résolue, En retard).
10. **Mouvement réduit** : animations et transitions coupées quand le système le demande (`prefers-reduced-motion`).
11. **Formulaires** : libellé visible au-dessus de chaque champ, aide liée au champ (`aria-describedby`), champs facultatifs signalés comme tels, saisie conservée en cas d'erreur.

## 7. Architecture technique

```
Navigateur (React 19 + Vite + Tailwind v4)
  ├─ Supabase Auth (session, organisations, invitations)  ← client supabase-js
  └─ /api/*  ──proxy Vite en dev──►  Serveur Express (Node, tsx)
                                        ├─ Supabase (Postgres + RLS) : tickets, patterns
                                        ├─ Gemini (cloud)            ┐ classement
                                        └─ Ollama (sur site)         ┘ par cause
```

| Couche | Emplacement | Rôle |
|---|---|---|
| Interface | `src/App.tsx`, `src/components/` | Écrans, composants communs (`ui.tsx`), logo (`RacineLogo.tsx`), liste (`TicketList.tsx`), menu (`MoreMenu.tsx`) |
| État de l'espace de travail | `src/hooks/useTicketWorkspace.ts` | Import, classement par lots, rapport, comparaison de modèles |
| Authentification | `src/auth/AuthProvider.tsx`, `src/lib/supabaseBrowser.ts` | Session, organisation, invitations |
| Domaine partagé client/serveur | `src/lib/` | Taxonomie, détection de patterns et règle de retard, rapport COBAC, correspondance de colonnes |
| API | `server/index.ts` | `/api/health`, `/api/models`, `/api/classify-ticket`, `/api/tickets`, `/api/patterns`, `/api/generate-report` ; les routes IA exigent une session |
| Données | `supabase/*.sql` | Schéma, organisations, fonctions atomiques de création et d'invitation, RLS par organisation |
| Charte | `src/index.css`, `public/fonts`, `public/favicon.svg`, `public/icon-*.png`, `public/site.webmanifest` | Tokens de couleur, polices, icônes |

Déploiement : un seul service Node (Railway ou Render) qui sert le build Vite (`dist/`) et l'API ; voir `DEPLOY.md`. Les identifiants techniques hérités (`sentinelle` dans `package.json`, nom du dépôt, message de démarrage du serveur) restent inchangés tant qu'une décision n'est pas prise (voir points ouverts).

Qualité : `npm run typecheck`, `npm test` (tests du domaine : correspondance de colonnes, détection de patterns, classement, comparaison de modèles).

## 8. Points ouverts

1. **Bord des champs de saisie** : la bordure de charte `#D5DADD` n'atteint que 1,41:1 sur blanc, sous le seuil de 3:1 exigé pour un champ (WCAG 1.4.11). Les champs utilisent donc un gris dérivé `#7B868E` (3,72:1). À valider ou à remplacer par une teinte officielle.
2. **Texte secondaire** : la charte ne fixe qu'un gris de texte. Un gris secondaire dérivé `#5B6770` (5,26:1 sur le fond) sert aux mentions secondaires. À valider.
3. **Rouge d'erreur** : `#B42318` a été choisi faute de valeur dans la charte. À valider.
4. **Ambre et accessibilité** : `#C98A12` n'atteint pas 3:1 sur blanc. Il reste décoratif, doublé du mot « En retard ». Une variante plus sombre (par ex. `#7A520A`, 6,9:1) permettrait de l'employer en texte si besoin.
5. **Identifiants techniques hérités** : nom du paquet `sentinelle`, dépôt `GAUSS-TPAC/Sentinelle`, message de démarrage du serveur cité dans `DEPLOY.md`. À renommer ou non, en coordination avec le déploiement.
6. **Ancien logo** : `public/sentinelle_logo_v4.svg` et `.png` (double S) ne sont plus utilisés par Racine. À conserver s'ils deviennent le logo de Sentinelle Services, sinon à supprimer.
7. **Mention de l'éditeur** : « Racine, par Sentinelle Services » apparaît au pied des écrans de connexion et d'organisation. Mentions légales complètes à rédiger.
8. **Numéros de dossier** : les réclamations n'ont qu'un identifiant technique (UUID). Afficher le numéro de dossier de l'outil source demanderait une colonne dédiée à l'import.
9. **Mode sombre** : non prévu par la charte actuelle.
10. **Rapport** : export Markdown seulement ; un export PDF (avec Liberation Sans en secours d'impression) reste à faire.
