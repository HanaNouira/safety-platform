# Cahier des Charges

## Conception et Développement d'une Plateforme Web Intelligente pour la Gestion de l'Intégrité des Barrières de Sécurité selon la Méthodologie Bowtie

---

**Entreprise d'accueil :** Amilcar Petroleum Operations (APO)
**Année universitaire :** 2025–2026
**Domaine :** Sécurité industrielle (HSSE) — Oil & Gas

---

## 1. Présentation de l'organisme d'accueil

Amilcar Petroleum Operations est un opérateur pétrolier et gazier exploitant cinq installations industrielles en Tunisie :

| Site | Type |
|------|------|
| MISKAR PLATFORM | Plateforme offshore — Production de gaz |
| HASDRUBAL PLATFORM | Plateforme offshore — Production gaz & condensat |
| HASDRUBAL TERMINAL | Terminal onshore — Traitement et export de gaz |
| HANNIBAL TERMINAL | Terminal gazier — Installation principale de traitement |
| GABES LPG STORAGE | Stockage de GPL — Gaz de pétrole liquéfié |

L'entreprise applique les normes IOGP (International Association of Oil & Gas Producers) pour la gestion de la sécurité de ses procédés, notamment la méthodologie Bowtie pour l'analyse des risques majeurs.

---

## 2. Problématique

La gestion actuelle de l'intégrité des barrières de sécurité chez APO présente les lacunes suivantes :

- **Absence de centralisation :** les données des barrières sont dispersées dans des fichiers Excel indépendants par site, sans vision consolidée
- **Pas de visualisation Bowtie :** aucun outil ne propose une représentation interactive du diagramme Bowtie centré sur l'événement top LOPC (Loss of Primary Containment)
- **Évaluation manuelle du risque :** le calcul du risque cumulatif selon le modèle Swiss Cheese est effectué manuellement, exposant à des erreurs et à des retards
- **Absence de support décisionnel intelligent :** pas d'analyse automatisée des dégradations, pas de recommandations basées sur les normes
- **Dépendance à des outils commerciaux coûteux :** les solutions existantes (BowTieXP, etc.) sont peu adaptées au contexte opérationnel et aux contraintes budgétaires de l'entreprise
- **Aucune souveraineté des données :** les données de sécurité confidentielles ne doivent pas transiter par des services cloud externes

---

## 3. Objectifs du projet

### 3.1 Objectif principal

Concevoir et développer une plateforme web intelligente, déployée sur le serveur interne d'APO, permettant de gérer l'intégrité des 27 barrières de sécurité standard sur les 5 sites industriels, avec un support d'analyse de risque par intelligence artificielle locale.

### 3.2 Objectifs spécifiques

1. Implémenter une visualisation interactive du diagramme Bowtie centré sur l'événement top **LOPC** (Loss of Primary Containment), avec les barrières classées en **PREVENTIVE** (côté gauche) et **MITIGATION** (côté droit)

2. Automatiser le calcul du **risque cumulatif** par barrière et par site selon le modèle Swiss Cheese, à partir des checklists terrain remplies par les responsables

3. Développer un **moteur d'analyse de risque par IA** capable de produire un diagnostic structuré en 8 sections pour chaque barrière, avec état (HEALTHY / DEGRADED / FAILED), pourcentage de risque, et recommandations basées sur les normes IEC 61511, API RP 14C, et CCPS

4. Développer un **chatbot HSSE multilingue** (anglais, français, arabe) alimenté par la documentation interne de l'entreprise via un pipeline RAG (Retrieval-Augmented Generation)

5. Garantir une **souveraineté complète des données** par l'utilisation exclusive d'un modèle de langage local (Ollama / llama3.2) sans aucun appel API externe

6. Mettre en place un système d'**authentification renforcée** à deux facteurs (OTP par email) avec contrôle d'accès par rôle et par site

---

## 4. Périmètre fonctionnel

### 4.1 Module Authentification et Gestion des Utilisateurs

| Ref | Fonctionnalité | Détail |
|-----|---------------|--------|
| AUTH-01 | Inscription sécurisée | Formulaire avec validation par un administrateur avant activation |
| AUTH-02 | Authentification 2FA | Mot de passe (BCrypt) + code OTP à 6 chiffres envoyé par email |
| AUTH-03 | Verrouillage automatique | Blocage du compte après 5 tentatives échouées consécutives |
| AUTH-04 | Session unique | Un seul token JWT actif par utilisateur à tout moment |
| AUTH-05 | Gestion des rôles | 4 rôles hiérarchiques : VIEWER, RESPONSIBLE, ADMIN, SUPER_ADMIN |
| AUTH-06 | Permissions par site | Chaque utilisateur est affecté à un site spécifique (sauf Super Admin : tous les sites) |
| AUTH-07 | Niveaux de permission | DENY / READ_ONLY / READ_WRITE par rôle |

### 4.2 Module Bowtie et Barrières de Sécurité

| Ref | Fonctionnalité | Détail |
|-----|---------------|--------|
| BOW-01 | Diagramme Bowtie interactif | Visualisation centrée sur le Top Event LOPC avec barrières Preventive (gauche) et Mitigation (droite) |
| BOW-02 | 27 barrières standard par site | Catalogue fixe de 27 barrières (20 preventive + 7 mitigation) dupliqué sur chaque site |
| BOW-03 | État des barrières | Trois états : EFFECTIVE (vert), DEGRADED (orange), FAILED (rouge) |
| BOW-04 | Indicateur de risque | Pourcentage de risque (0–100%) et code couleur GREEN / AMBER / RED par barrière |
| BOW-05 | Filtrage par site | Sélecteur de site permettant de basculer entre les 5 installations |
| BOW-06 | Risque cumulatif global | Agrégation du risque de toutes les barrières pour un indice global par site |

#### Les 27 barrières standard :

**Preventive (20) :** Alarm and Operator Intervention, Trip Systems, Seals On Rotating Equipment, CUI External Corrosion, Inspection Internal Corrosion, Management Of Change (Mechanical), Isolation Of Equipment, Permit To Work, Panel Monitoring & Intervention, Inerting Equipment, Preventive Maintenance, Maintenance triggered by inspection, Control Loops, Use Of Procedure, Pipe Fitting, CR alarm-Operating Window design, Leak testing at start-up, Relief Valves, Control of Ignition Sources, Earthing Of Equipment

**Mitigation (7) :** Emergency Response, Operator round for leak detection, Fire & Gas Detection, Shutdown Systems, Fire Fighting, Civil Structure, Facility Siting

### 4.3 Module Checklists

| Ref | Fonctionnalité | Détail |
|-----|---------------|--------|
| CHK-01 | Création de checklists | Checklists de vérification liées à chaque barrière (items cochables) |
| CHK-02 | Remplissage terrain | Les RESPONSIBLE remplissent les checklists lors des inspections |
| CHK-03 | Calcul automatique du score | Pourcentage de non-conformité = items non cochés / total × 100 |
| CHK-04 | Mise à jour du risque | Le score de la checklist alimente directement le pourcentage de risque de la barrière |

### 4.4 Module Intelligence Artificielle

| Ref | Fonctionnalité | Détail |
|-----|---------------|--------|
| AI-01 | Analyse de risque par barrière | Diagnostic structuré en 8 sections : état, criticité, gaps identifiés, pathways de défaillance, impact sur le Bowtie, recommandations, priorité, tendance de dégradation |
| AI-02 | Classification automatique | Détermination de l'état HEALTHY / DEGRADED / FAILED et du code couleur associé |
| AI-03 | Recommandations normatives | Suggestions basées sur IEC 61511, API RP 14C, CCPS (citées dans l'analyse) |
| AI-04 | Analyse RAG-augmentée | Récupération de passages pertinents des documents internes avant analyse |
| AI-05 | Chatbot HSSE | Assistant conversationnel spécialisé sécurité industrielle |
| AI-06 | Détection automatique de langue | Le chatbot répond dans la langue du message (EN, FR, AR) |
| AI-07 | Citations documentaires | Référencement exact (document + numéro de page) dans les réponses |
| AI-08 | SafetyContext | Le chatbot a accès aux données opérationnelles réelles (barrières, checklists, risque) du site actif |
| AI-09 | Indexation de documents PDF | Upload et vectorisation de documents de sécurité dans ChromaDB |
| AI-10 | LLM local exclusif | Ollama + llama3.2 (3B paramètres) — aucune donnée ne quitte le serveur |

### 4.5 Module Administration et Audit

| Ref | Fonctionnalité | Détail |
|-----|---------------|--------|
| ADM-01 | Validation des inscriptions | L'admin approuve ou refuse les demandes de compte |
| ADM-02 | Journal d'audit | Enregistrement de toutes les actions sensibles (login, modifications, suppressions) |
| ADM-03 | Notifications temps réel | WebSocket pour notifications instantanées (nouvelle inscription, analyse terminée) |
| ADM-04 | Tableau de bord | Vue synthétique : nombre de barrières par état, risque moyen, dernières activités |

---

## 5. Besoins non fonctionnels

| Ref | Exigence | Spécification |
|-----|----------|---------------|
| NF-01 | Hébergement | Serveur interne Windows de l'entreprise — aucun cloud |
| NF-02 | Souveraineté IA | Modèle LLM local (Ollama), Vector Store local (ChromaDB), aucun appel API externe |
| NF-03 | Sécurité transport | HTTPS via IIS reverse proxy avec certificat TLS |
| NF-04 | Sécurité authentification | JWT stateless (durée limitée) + OTP obligatoire + BCrypt + verrouillage de compte |
| NF-05 | Performance | Temps de réponse API < 2 secondes ; analyse IA < 30 secondes |
| NF-06 | Compatibilité | Chrome, Edge, Firefox (versions récentes) |
| NF-07 | Multi-site | 5 sites gérés indépendamment avec permissions isolées |
| NF-08 | Maintenabilité | Architecture modulaire 3-tiers, code documenté, guide de déploiement fourni |
| NF-09 | Disponibilité | Plateforme accessible 24/7 sur le réseau local de l'entreprise |
| NF-10 | Sauvegarde | Procédure de backup MySQL + ChromaDB documentée |

---

## 6. Architecture technique imposée

| Composant | Technologie | Justification |
|-----------|------------|---------------|
| Frontend | React 18 + Vite | SPA interactive, performance, écosystème riche |
| Backend | Spring Boot 3 / Java 21 | Robustesse, sécurité enterprise, JPA/Hibernate |
| Service IA | FastAPI / Python 3.11 | Écosystème ML/NLP, intégration Ollama native |
| Base relationnelle | MySQL 8.0 | Fiabilité, support enterprise, schéma structuré |
| LLM | Ollama + llama3.2 | Inférence locale, souveraineté des données |
| Vector Store | ChromaDB + Sentence-Transformers | Recherche sémantique pour le RAG |
| Reverse Proxy | IIS | Standard Windows Server, TLS termination |
| Communication | REST + WebSocket | API synchrone + notifications temps réel |

---

## 7. Acteurs et droits d'accès

| Rôle | Droits |
|------|--------|
| **VIEWER** | Consultation du Bowtie, des barrières, et du chatbot (READ_ONLY) |
| **RESPONSIBLE** | VIEWER + remplissage des checklists + consultation du risque cumulatif (READ_WRITE sur son site) |
| **ADMIN** | RESPONSIBLE + gestion des utilisateurs et barrières de son site + validation des inscriptions |
| **SUPER_ADMIN** | Accès total à tous les sites + journal d'audit + gestion globale |

---

## 8. Contraintes du projet

| Contrainte | Impact |
|------------|--------|
| Données confidentielles (sécurité oil & gas) | Aucune externalisation, hébergement interne obligatoire |
| Pas d'accès internet en production | L'IA doit fonctionner 100% offline après installation initiale |
| Budget limité | Pas de licence commerciale (Bowtie XP, etc.) — solution open-source |
| Ressources matérielles limitées | Modèle IA 3B paramètres maximum (pas de GPU dédié) |
| 5 sites avec données isolées | Architecture multi-tenant par site |

---

## 9. Livrables attendus

| # | Livrable | Format |
|---|----------|--------|
| 1 | Code source complet | Repository Git (frontend + backend + ai-service) |
| 2 | Base de données | Script SQL de création + dump des données de référence (27 barrières × 5 sites) |
| 3 | Guide de déploiement | Document technique pas-à-pas pour l'équipe IT |
| 4 | Tests automatisés | JUnit (backend) + pytest (service IA) |
| 5 | Rapport PFE | Documentation complète (analyse, conception, réalisation, déploiement) |
| 6 | Documentation RAG | Documents PDF de sécurité indexés dans ChromaDB |

---

## 10. Planning prévisionnel

| Phase | Activité | Durée |
|-------|----------|-------|
| Sprint 1 | Analyse des besoins, étude de l'existant, choix technologiques | 2 semaines |
| Sprint 2 | Conception UML (use case, séquence, classe), architecture 3-tiers | 2 semaines |
| Sprint 3 | Backend : auth 2FA, gestion utilisateurs, modèle de données | 3 semaines |
| Sprint 4 | Backend : barrières, checklists, calcul risque cumulatif | 2 semaines |
| Sprint 5 | Frontend : interfaces (login, dashboard, Bowtie, checklists) | 3 semaines |
| Sprint 6 | Service IA : moteur d'analyse de risque + chatbot RAG | 3 semaines |
| Sprint 7 | Intégration, tests, correction | 2 semaines |
| Sprint 8 | Déploiement VM, validation, rédaction du rapport | 2 semaines |
| **Total** | | **~19 semaines** |

---

## 11. Critères de validation

La plateforme sera considérée comme livrée et fonctionnelle si :

1. Un utilisateur peut se connecter avec authentification 2FA sur les 5 sites
2. Le diagramme Bowtie affiche les 27 barrières avec leur état colorimétrique par site
3. Le remplissage d'une checklist met à jour automatiquement le pourcentage de risque de la barrière concernée
4. L'analyse IA produit un diagnostic structuré avec état, pourcentage, et recommandations en moins de 30 secondes
5. Le chatbot répond en se basant sur les documents uploadés avec citations vérifiables
6. Aucune donnée ne quitte le serveur (vérifiable par inspection réseau)
7. Le journal d'audit trace toutes les actions sensibles
8. La plateforme fonctionne intégralement sur la VM de test reproduisant le serveur interne

---

*Validé par :*
- _Encadrant académique :_ ____________________
- _Encadrant entreprise :_ ____________________
- _Étudiante :_ ____________________

*Date :* ___/___/2026
