# 🛡️ HSSE Safety Platform — APO

A web-based Health, Safety, Security & Environment (HSSE) platform built for petroleum operations. It digitizes safety barrier management using the **Bowtie methodology**, integrates AI-powered risk analysis, and provides real-time monitoring across multiple operational sites.

---

## 🌟 Features

- **Multi-site Management** — Monitor 5 operational sites with role-based access per site
- **Bowtie Diagram** — Visual representation of 27 safety barriers (preventive & mitigation) around the top event LOPC
- **Barrier Checklist** — Checklist-based barrier assessment with status tracking (Effective / Partially Functional / Defective)
- **AI Risk Analysis** — LLM-powered risk assessment using Ollama (llama3.2) — runs fully offline
- **AI Chatbot** — Conversational assistant for HSSE questions with RAG (ChromaDB + sentence transformers)
- **Cumulative Risk (Swiss Cheese)** — Import Excel data, visualize systemic risk per site and system
- **User Management** — Full RBAC with 4 roles: Super Admin, Admin, Responsible, Viewer
- **Account Requests** — Approval workflow for new user registrations
- **2FA OTP Authentication** — Email-based one-time password on login
- **Password Reset** — Token-based password reset by email
- **Audit Log** — Full traceability of all platform actions
- **Notifications** — Real-time in-app notification bell
- **Email Notifications** — Account approval/rejection, OTP, password reset via Gmail SMTP

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| Backend | Java 21 · Spring Boot 3 · Spring Security · JWT |
| Frontend | React 18 · Vite · React Router |
| AI Service | Python · FastAPI · Ollama (llama3.2) · ChromaDB · Sentence Transformers |
| Database | MySQL 8 · Hibernate / JPA |
| Email | Gmail SMTP (Spring Mail) |
| Build | Maven (mvnw) · Node.js 24 |

---

## 📁 Project Structure

```
safetyproject/
├── src/                        # Spring Boot backend (Java)
│   └── main/java/.../
│       ├── config/             # Security, CORS, DataInitializer
│       ├── controller/         # REST API controllers
│       ├── service/            # Business logic
│       ├── entity/             # JPA entities
│       ├── repository/         # Spring Data repositories
│       └── dto/                # Data Transfer Objects
├── frontend/                   # React frontend (Vite)
│   └── src/
│       ├── pages/              # Login, Dashboard, Bowtie, Checklist, ...
│       ├── components/         # Reusable UI components
│       ├── context/            # Auth & Notification context
│       └── services/           # Axios API client
├── ai-service/                 # Python AI microservice (FastAPI)
│   ├── main.py                 # FastAPI entry point
│   ├── chatbot.py              # RAG chatbot
│   ├── risk_engine.py          # AI risk analysis
│   ├── rag.py                  # ChromaDB + embeddings
│   └── requirements.txt
├── screenshots/                # App screenshots by category
├── pom.xml                     # Maven config
└── .env.example                # Environment variables template
```

---

## 🚀 Getting Started

### Prerequisites

| Software | Version |
|----------|---------|
| Java JDK | 21 |
| MySQL | 8.0 |
| Python | 3.11 |
| Node.js | 20+ |
| Ollama | latest |

### 1. Database

```bash
mysql -u root -p -e "CREATE DATABASE pfe_db CHARACTER SET utf8mb4;"
```

Tables are created automatically by Hibernate on first startup.

### 2. Environment Variables

Copy `.env.example` and set your values:

```bash
DB_USERNAME=root
DB_PASSWORD=your_mysql_password
JWT_SECRET=your_jwt_secret_key_min_32_chars
MAIL_USERNAME=your_email@gmail.com
MAIL_PASSWORD=your_gmail_app_password
SUPER_ADMIN_EMAIL=admin@yourcompany.com
SUPER_ADMIN_PASSWORD=YourAdminPassword@123
```

### 3. AI Service

```bash
# Pull the LLM model (one time)
ollama pull llama3.2

# Start AI service
cd ai-service
pip install -r requirements.txt
python main.py
```

### 4. Backend

```bash
mvnw spring-boot:run
```

### 5. Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs at `http://localhost:3000`

---

## 🔐 Roles & Permissions

| Role | Access |
|------|--------|
| Super Admin | All sites — full access |
| Admin | Assigned site — full access |
| Responsible | Assigned site — read/write barriers & checklists |
| Viewer | Assigned site — read only |

---

## 📸 Screenshots

### Authentication
| Login | Register | OTP Verification |
|-------|----------|-----------------|
| ![](screenshots/auth/login-page.png) | ![](screenshots/auth/register-page.png) | ![](screenshots/auth/otp-verification.png) |

### Dashboard & Navigation
| Site Selector | Dashboard | Admin View |
|---------------|-----------|------------|
| ![](screenshots/dashboard/site-selector.png) | ![](screenshots/dashboard/dashboard-viewer.png) | ![](screenshots/dashboard/admin-single-site.png) |

| Super Admin View | Profile | Notifications |
|-----------------|---------|---------------|
| ![](screenshots/dashboard/super-admin-all-sites.png) | ![](screenshots/dashboard/profile-page.png) | ![](screenshots/dashboard/notification-bell.png) |

### Barriers & Bowtie
| Bowtie Diagram | Barriers List | Checklist |
|----------------|---------------|-----------|
| ![](screenshots/barriers/bowtie-diagram.png) | ![](screenshots/barriers/barriers-list.png) | ![](screenshots/barriers/checklist-page.png) |

| Cumulative Risk |
|----------------|
| ![](screenshots/barriers/cumulative-risk-page.png) |

### AI Features
| AI Analysis | Chatbot |
|-------------|---------|
| ![](screenshots/ai/ai-analysis-result-1.png) | ![](screenshots/ai/chatbot-conversation.png) |

### User Management
| Account Requests | Audit Log |
|-----------------|-----------|
| ![](screenshots/users/account-requests.png) | ![](screenshots/users/audit-log.png) |

### Email Notifications
| OTP Email | Account Approved | Account Rejected | Password Reset |
|-----------|-----------------|-----------------|----------------|
| ![](screenshots/email/email-otp.png) | ![](screenshots/email/email-account-approved.png) | ![](screenshots/email/email-account-rejected.png) | ![](screenshots/email/email-password-reset.png) |

### Tests
| Build | JUnit | PyTest |
|-------|-------|--------|
| ![](screenshots/tests/tests-build.png) | ![](screenshots/tests/tests-junit.png) | ![](screenshots/tests/tests-pytest.png) |

---

## 👩‍💻 Author

**Hana Nouira** — Final Year Engineering Project (PFE)
