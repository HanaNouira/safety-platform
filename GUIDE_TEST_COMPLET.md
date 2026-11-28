# GUIDE COMPLET — Tester l'application APO étape par étape

Ce guide explique TOUT : Ollama offline, lancer l'application, tester chaque service, et résoudre les problèmes.

---

# PARTIE 1 — OLLAMA EN MODE OFFLINE

## Comprendre le principe
Ollama a besoin d'internet UNE SEULE FOIS : pour télécharger le modèle `llama3.2`.
Une fois le modèle téléchargé, il est stocké sur le disque et fonctionne **sans internet pour toujours**.

## Étape 1.1 — Télécharger le modèle (besoin d'internet)
Ouvre **cmd** et tape :
```
ollama pull llama3.2
```
Attends 100% (~2 GB).

## Étape 1.2 — Vérifier que le modèle est là
```
ollama list
```
Tu dois voir une ligne avec `llama3.2`. Si oui → le modèle est sauvegardé localement.

## Étape 1.3 — Tester Ollama en local
```
ollama run llama3.2 "Hello, are you working?"
```
S'il répond → Ollama marche. Tape `/bye` pour sortir.

## Étape 1.4 — Vérifier le mode offline (IMPORTANT)
Une fois le modèle téléchargé :
- Tu peux **couper internet** complètement
- Ollama continuera à fonctionner car le modèle est sur le disque dans :
  ```
  C:\Users\<ton-user>\.ollama\models
  ```
- L'application n'a JAMAIS besoin d'internet pour l'IA. Tout est local.

> CONCLUSION : télécharge le modèle une fois avec internet, après tu peux travailler 100% offline.

---

# PARTIE 2 — PRÉPARER LE PROJET

## Étape 2.1 — Copier le projet dans la VM
Le dossier `safetyproject` doit être dans la VM, par exemple :
```
C:\safetyproject
```
(via dossier partagé VirtualBox ou clé USB — voir guide précédent)

## Étape 2.2 — Vérifier les logiciels installés
Ouvre **cmd** et teste chaque commande. Tu dois voir une version pour chaque :
```
java -version
```
→ doit montrer `21.0.x`
```
python --version
```
→ doit montrer `3.11.x`
```
node --version
```
→ doit montrer `v20.x` ou `v24.x`
```
ollama --version
```
→ doit montrer `0.x.x`
```
mysql --version
```
→ si "non reconnu", c'est normal, MySQL marche quand même comme service.

---

# PARTIE 3 — CRÉER LA BASE DE DONNÉES

## Étape 3.1 — Ouvrir MySQL
Menu Démarrer → cherche **"MySQL 8.0 Command Line Client"** → ouvre-le.
Il demande le mot de passe : tape le mot de passe root MySQL (défini lors de l'installation) puis Entrée.

## Étape 3.2 — Créer la base
Tape exactement :
```
CREATE DATABASE IF NOT EXISTS pfe_db;
```
Puis :
```
SHOW DATABASES;
```
Tu dois voir `pfe_db` dans la liste. Ensuite :
```
EXIT;
```

> Les tables se créent TOUTES SEULES au premier démarrage du backend. Pas besoin de les créer à la main.

---

# PARTIE 4 — INSTALLER LES DÉPENDANCES PYTHON

## Étape 4.1 — Aller dans le dossier ai-service
```
cd C:\safetyproject\ai-service
```

## Étape 4.2 — Installer les packages
```
pip install -r requirements.txt
```
Attends que tout s'installe. `chromadb` et `sentence-transformers` prennent du temps (plusieurs minutes).

## Étape 4.3 — Vérifier
```
pip list
```
Tu dois voir fastapi, uvicorn, chromadb, sentence-transformers, etc.

---

# PARTIE 5 — LANCER LES 4 SERVICES

Tu ouvres **4 fenêtres cmd séparées** et tu les laisses TOUTES ouvertes.

## Fenêtre 1 — Ollama
```
ollama serve
```
- Si tu vois des lignes de log → OK, laisse ouvert.
- Si erreur "address already in use" → Ollama tourne déjà en arrière-plan. C'est BON, ferme cette fenêtre.

## Fenêtre 2 — Service IA (Python)
```
cd C:\safetyproject\ai-service
python main.py
```
Attends le message :
```
Uvicorn running on http://0.0.0.0:8000
```
→ Le service IA est prêt. Laisse ouvert.

## Fenêtre 3 — Backend (Spring Boot)
```
cd C:\safetyproject
mvnw spring-boot:run
```
Première fois : ça télécharge les dépendances Maven (besoin d'internet la 1ère fois), crée les tables, les 5 sites, les 27 barrières par site, et le compte SUPER_ADMIN.
Attends le message :
```
Started SafetyprojectApplication in X seconds
```
→ Le backend est prêt. Laisse ouvert.

## Fenêtre 4 — Frontend
```
cd C:\safetyproject\frontend
npx serve dist -l 3000
```
Attends le message :
```
Accepting connections at http://localhost:3000
```
→ Le frontend est prêt. Laisse ouvert.

---

# PARTIE 6 — TESTER L'APPLICATION

## Test 6.1 — Vérifier chaque service séparément

Ouvre Edge dans la VM et teste ces adresses une par une :

| Adresse | Résultat attendu |
|---------|------------------|
| `http://localhost:8000` | `{"status":"APO AI Service is running"...}` |
| `http://localhost:8000/health` | `{"status":"healthy"}` |
| `http://localhost:9095` | une réponse du backend (page blanche ou erreur JSON = normal) |
| `http://localhost:3000` | la page de login de l'application |

Si les 4 répondent → tout fonctionne.

## Test 6.2 — Se connecter
Va sur `http://localhost:3000`
- Email : (l'email Super Admin configuré dans `DataInitializer.java`)
- Mot de passe : (le mot de passe défini dans `DataInitializer.java`)
- Clique Login → un code OTP est envoyé par email → entre le code

> ⚠️ Le 2FA OTP a besoin d'internet pour envoyer l'email (Gmail). Si tu es offline, tu ne recevras pas le code. Voir PARTIE 8 pour désactiver le 2FA en mode offline.

## Test 6.3 — Tester les fonctionnalités principales
Une fois connecté, teste dans cet ordre :

1. **Sites** : tu arrives sur la page de sélection des 5 sites. Clique sur un site.
2. **Dashboard** : vérifie les KPI (barrières, risque global).
3. **Bowtie Diagram** : vérifie que les 27 barrières s'affichent autour du LOPC.
4. **Barriers** : clique sur une barrière → ouvre la checklist.
5. **Checklist** : coche/décoche des items, clique **"Analyze with AI"** → l'IA donne un risque %, couleur, recommandations.
6. **Chatbot** : ouvre l'assistant IA (en bas à droite), pose une question.
7. **Cumulative Risk** : importe un fichier Excel, vérifie le Swiss Cheese (site + system).
8. **Users / Account Requests / Audit Log** : vérifie la gestion.

## Test 6.4 — Tester l'IA spécifiquement
C'est le test le plus important pour vérifier qu'Ollama est bien connecté :
1. Va dans une barrière → Checklist
2. Décoche quelques items
3. Clique **"Analyze with AI"**
4. Attends 30s à 2min (selon la RAM)
5. Si tu obtiens une analyse détaillée avec un % de risque → **Ollama + IA fonctionnent parfaitement**

---

# PARTIE 7 — ACCÈS DEPUIS D'AUTRES PCs (réseau)

## Étape 7.1 — Trouver l'IP de la VM
Dans cmd de la VM :
```
ipconfig
```
Note l'adresse **IPv4** (ex: `192.168.1.50`).

## Étape 7.2 — Configurer le réseau VirtualBox en Bridged
Pour que d'autres PCs voient la VM, le réseau doit être en **Accès par pont (Bridged)** :
- VirtualBox → Périphériques → Réseau → Bridged Adapter → choisis ta carte réseau

## Étape 7.3 — Ouvrir le pare-feu
Dans la VM, autorise les ports 3000 et 9095 dans le pare-feu Windows.

## Étape 7.4 — Accéder depuis un autre PC
Sur un PC du même réseau, ouvre :
```
http://192.168.1.50:3000
```
(remplace par l'IP de ta VM)

---

# PARTIE 8 — PROBLÈMES FRÉQUENTS ET SOLUTIONS

| Problème | Cause | Solution |
|----------|-------|----------|
| "AI analysis failed" | Ollama pas démarré | Vérifie `ollama list`, relance `ollama serve` |
| Login ne reçoit pas l'OTP | Pas d'internet (Gmail) | Voir ci-dessous "désactiver 2FA offline" |
| "Cannot connect to database" | MySQL arrêté ou mauvais mot de passe | Vérifie service MySQL et le mot de passe root |
| Page blanche sur :3000 | dist manquant | Refais `npx vite build` dans frontend |
| "Port already in use" | Service déjà lancé | Ferme l'ancien ou change le port |
| Backend ne démarre pas | Java manquant | `java -version` doit montrer 21 |
| mvnw télécharge à l'infini | 1ère fois besoin d'internet | Laisse finir avec internet |

## Désactiver le 2FA OTP en mode offline (optionnel)
Si tu veux tester SANS internet (pas d'email), il faut modifier le code backend pour bypasser l'OTP.
Dis-moi si tu veux que je te prépare cette modification — c'est une option pour la démo offline.

---

# RÉSUMÉ RAPIDE (memo)

```
1. ollama pull llama3.2          (1 fois, avec internet)
2. CREATE DATABASE pfe_db;       (dans MySQL)
3. cd ai-service && pip install -r requirements.txt
4. Lancer 4 fenêtres :
   - ollama serve
   - python main.py             (dans ai-service)
   - mvnw spring-boot:run       (dans safetyproject)
   - npx serve dist -l 3000     (dans frontend)
5. Ouvrir http://localhost:3000
6. Login : (email et mot de passe Super Admin définis dans DataInitializer.java)
```
