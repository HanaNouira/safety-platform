# Deployment Guide — HSSE Safety Platform

This guide is intended for the IT team at Amilcar Petroleum Operations to deploy the platform on the company's internal Windows server.

---

## 1. Software Prerequisites

Install the following software in order. Ensure each is added to the system PATH during installation.

| Software | Version | Download Link | Verification Command |
|----------|---------|---------------|---------------------|
| Java JDK | 21.0.11 (Eclipse Temurin) | https://adoptium.net/temurin/releases/ | `java --version` |
| MySQL | 8.0.46 | https://dev.mysql.com/downloads/installer/ | `mysql --version` |
| Python | 3.11.9 | https://www.python.org/downloads/release/python-3119/ | `python --version` |
| Node.js | 24.16.0 LTS | https://nodejs.org/en/download | `node --version` |
| Ollama | 0.24.0 | https://ollama.com/download | `ollama --version` |

After installing Ollama, download the LLM model:
```
ollama pull llama3.2
```

---

## 2. Project Files

Copy the entire `safetyproject` folder to `C:\safetyproject` on the server.

The folder structure must contain:
```
C:\safetyproject\
├── ai-service\          (Python AI service)
├── frontend\dist\       (pre-built React static files)
├── src\                 (Spring Boot source)
├── mvnw.cmd             (Maven wrapper)
├── pom.xml
└── Dump.sql             (database export)
```

---

## 3. Database Setup

### 3.1 Create and import the database

Open CMD and run:
```
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS pfe_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p pfe_db < C:\safetyproject\Dump.sql
```

### 3.2 Verify the import

```
mysql -u root -p pfe_db -e "SHOW TABLES;"
```

### 3.3 Export the database (for backup or migration)

To export the current database state:
```
mysqldump -u root -p pfe_db > C:\safetyproject\Dump_YYYYMMDD.sql
```

This creates a complete dump file that can be imported on another server using the same import command above.

---

## 4. Install Python Dependencies

```
cd /d C:\safetyproject\ai-service
pip install -r requirements.txt
pip install openai==1.40.0 httpx==0.27.0
```

---

## 5. Start the Platform

Open **three separate CMD windows** and run the following commands in order:

### Terminal 1 — AI Service (port 8000)
```
cd /d C:\safetyproject\ai-service
python main.py
```

### Terminal 2 — Backend (port 9095)
```
cd /d C:\safetyproject
mvnw spring-boot:run
```

### Terminal 3 — Frontend (port 3000)
```
cd /d C:\safetyproject\frontend
npx serve dist -l 3000 --single
```

> **Note:** Ollama (port 11434) and MySQL (port 3306) run as Windows services automatically after installation.

---

## 6. Verify the Platform

Open a browser and navigate to: `http://localhost:3000`

Verification checklist:
- [ ] Landing page is displayed
- [ ] Login with Super Admin credentials works
- [ ] OTP is received by email
- [ ] Dashboard and site selector are functional
- [ ] Bowtie barrier visualization loads correctly
- [ ] AI Chatbot responds to questions
- [ ] Risk analysis returns results

---

## 7. Service Ports Summary

| Service | Port | Auto-start |
|---------|------|------------|
| Frontend | 3000 | No (manual) |
| Backend | 9095 | No (manual) |
| AI Service | 8000 | No (manual) |
| Ollama | 11434 | Yes (Windows service) |
| MySQL | 3306 | Yes (Windows service) |

---

## 8. Common Issues

| Problem | Cause | Solution |
|---------|-------|----------|
| `mysql` not recognized | MySQL not in PATH | `setx PATH "%PATH%;C:\Program Files\MySQL\MySQL Server 8.0\bin"` then reopen CMD |
| `cd` does not change drive | CMD limitation | Use `cd /d C:\path` or type the drive letter first (e.g., `C:`) |
| CORS error in browser | Frontend/backend port mismatch | Already handled by `CorsConfig.java` — no action needed |
| 404 on page refresh | SPA routing | The `--single` flag in the serve command handles this |
| AI analysis fails | Ollama not running | Run `ollama serve` or check Windows services |
| Python httpx conflict | Version mismatch | Run `pip install openai==1.40.0 httpx==0.27.0` |

---

## 9. Maintenance

### Database backup
```
mysqldump -u root -p pfe_db > C:\safetyproject\backup\Dump_YYYYMMDD.sql
```

### ChromaDB backup
Copy the folder `C:\safetyproject\ai-service\chroma_db\` to the backup location.

### Updating the platform
1. Replace the project files in `C:\safetyproject\` with the new version
2. Re-import the database if the schema changed: drop + create + import
3. Reinstall Python dependencies if `requirements.txt` changed
4. Restart all three services

---

*Platform: HSSE Safety Platform — Amilcar Petroleum Operations*
*Last updated: June 2026*
