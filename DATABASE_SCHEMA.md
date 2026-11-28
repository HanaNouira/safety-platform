# APO — Database Schema Documentation

## Database: `pfe_db` (MySQL 8)

All tables are created automatically by Hibernate on first startup.

---

## Tables Overview

| Table | Description |
|-------|-------------|
| `user` | Platform users (admins, responsibles, viewers) |
| `role` | User roles (SUPER_ADMIN, ADMIN, RESPONSIBLE, VIEWER) |
| `permission` | Permissions (DENY, READ_ONLY, READ_WRITE) |
| `role_permissions` | Many-to-many: role ↔ permission |
| `site` | Operational sites (5 sites) |
| `barrier` | Safety barriers (27 per site) |
| `checklist_item` | Checklist items for each barrier |
| `risk_assessment` | AI analysis results per barrier |
| `top_event` | Top event (LOPC) |
| `cumulative_risk_record` | Swiss Cheese Model imported data |
| `audit_log` | Activity log of all platform actions |

---

## Table: `user`

| Column | Type | Description |
|--------|------|-------------|
| user_id | INT (PK, AUTO) | Primary key |
| name | VARCHAR(100) | Full name |
| email | VARCHAR(150) UNIQUE | Email address (login) |
| password | VARCHAR(255) | BCrypt hashed password |
| status | VARCHAR(20) | ACTIVE / PENDING |
| locked | BOOLEAN | Account locked after 3 failed attempts |
| failed_login_attempts | INT | Counter for failed logins |
| role_id | INT (FK → role) | User's role |
| site_id | INT (FK → site) | User's assigned site |
| reset_token | VARCHAR(255) | Password reset token |
| reset_token_expiry | DATETIME | Token expiration |
| otp_code | VARCHAR(6) | 2FA OTP code |
| otp_expiry | DATETIME | OTP expiration |
| active_session_token | VARCHAR(255) | Single session enforcement |

---

## Table: `role`

| Column | Type | Description |
|--------|------|-------------|
| role_id | INT (PK, AUTO) | Primary key |
| role_name | VARCHAR(50) UNIQUE | SUPER_ADMIN / ADMIN / RESPONSIBLE / VIEWER |

**Default data:** SUPER_ADMIN, ADMIN, RESPONSIBLE, VIEWER

---

## Table: `permission`

| Column | Type | Description |
|--------|------|-------------|
| permission_id | INT (PK, AUTO) | Primary key |
| permission_name | VARCHAR(50) UNIQUE | DENY / READ_ONLY / READ_WRITE |

---

## Table: `role_permissions` (join table)

| Column | Type | Description |
|--------|------|-------------|
| role_id | INT (FK → role) | Role |
| permission_id | INT (FK → permission) | Permission |

---

## Table: `site`

| Column | Type | Description |
|--------|------|-------------|
| site_id | INT (PK, AUTO) | Primary key |
| name | VARCHAR(100) UNIQUE | Site name |
| description | VARCHAR(500) | Site description |

**Default data:** HANNIBAL TERMINAL, HASDRUBAL PLATFORM, HASDRUBAL TERMINAL, GABES LPG STORAGE, MISKAR PLATFORM

---

## Table: `barrier`

| Column | Type | Description |
|--------|------|-------------|
| barrier_id | INT (PK, AUTO) | Primary key |
| name | VARCHAR(200) | Barrier name |
| type | VARCHAR(20) | PREVENTIVE / MITIGATION |
| status | VARCHAR(30) | EFFECTIVE / PARTIALLY FUNCTIONAL / DEFECTIVE |
| risk_percentage | FLOAT | AI-calculated risk (0-100) |
| color_code | VARCHAR(10) | GREEN / AMBER / RED |
| site_id | INT (FK → site) | Assigned site |

**Default data:** 27 barriers per site (135 total)

---

## Table: `checklist_item`

| Column | Type | Description |
|--------|------|-------------|
| item_id | INT (PK, AUTO) | Primary key |
| description_c | TEXT | Checklist question text |
| checked | BOOLEAN | Verified or not |
| barrier_id | INT (FK → barrier) | Parent barrier |

---

## Table: `risk_assessment`

| Column | Type | Description |
|--------|------|-------------|
| assessment_id | INT (PK, AUTO) | Primary key |
| global_risk | FLOAT | Risk percentage from AI |
| recommendation | TEXT | AI-generated recommendations |
| barrier_id | INT (FK → barrier) | Assessed barrier |
| event_id | INT (FK → top_event) | Related top event |

---

## Table: `top_event`

| Column | Type | Description |
|--------|------|-------------|
| event_id | INT (PK, AUTO) | Primary key |
| name | VARCHAR(100) | Event name (LOPC) |
| description | VARCHAR(500) | Description |

**Default data:** LOPC (Loss of Primary Containment)

---

## Table: `cumulative_risk_record`

| Column | Type | Description |
|--------|------|-------------|
| id | BIGINT (PK, AUTO) | Primary key |
| lead_craft | VARCHAR(100) | Lead craft |
| wo_number | VARCHAR(50) | Work order number |
| wo_description | TEXT | Work order description |
| location | VARCHAR(100) | Location code |
| location_description | VARCHAR(200) | Location description |
| system | VARCHAR(100) | System name |
| node | VARCHAR(10) | Node code (HF/DF/PS/OP) |
| barrier_code | VARCHAR(10) | Barrier code (SI/PC/IC/DS/PS/SS/ER/LS) |
| initial_risk | INT | Initial risk value |
| residual_risk | INT | Residual risk value |
| status | VARCHAR(50) | Record status |
| type | VARCHAR(50) | Record type |
| est_dur | INT | Estimated duration |
| cfw | VARCHAR(50) | CFW value |
| site_id | VARCHAR(10) | Site ID (string) |
| fnlt_date | DATE | Final date |
| import_batch | VARCHAR(20) | Import batch ID |
| imported_at | DATETIME | Import timestamp |

---

## Table: `audit_log`

| Column | Type | Description |
|--------|------|-------------|
| log_id | BIGINT (PK, AUTO) | Primary key |
| user_name | VARCHAR(100) | Who performed the action |
| user_email | VARCHAR(150) | User's email |
| user_role | VARCHAR(50) | User's role at time of action |
| action_type | VARCHAR(50) | CREATE / UPDATE / DELETE / LOGIN / etc. |
| entity_type | VARCHAR(50) | Barrier / Checklist / User / Session / etc. |
| description | TEXT | What happened |
| performed_at | DATETIME | When it happened |
| site_id | INT | Site where action was performed |

---

## Relationships Diagram

```
┌──────────┐       ┌──────────┐       ┌──────────────┐
│   ROLE   │──1:N──│   USER   │──N:1──│     SITE     │
└──────────┘       └──────────┘       └──────────────┘
     │                                       │
     │ M:N                                   │ 1:N
     ▼                                       ▼
┌──────────────┐                      ┌──────────────┐
│  PERMISSION  │                      │   BARRIER    │
└──────────────┘                      └──────────────┘
                                           │    │
                                      1:N  │    │ 1:1
                                           ▼    ▼
                                  ┌────────────┐ ┌─────────────────┐
                                  │ CHECKLIST  │ │ RISK_ASSESSMENT │
                                  │   ITEM     │ └─────────────────┘
                                  └────────────┘         │
                                                         │ N:1
                                                         ▼
                                                  ┌──────────────┐
                                                  │  TOP_EVENT   │
                                                  └──────────────┘
```

---

## Key Relationships

| From | To | Type | Description |
|------|----|------|-------------|
| User → Role | Many-to-One | Each user has one role |
| User → Site | Many-to-One | Each user belongs to one site |
| Role → Permission | Many-to-Many | Roles have multiple permissions |
| Barrier → Site | Many-to-One | Each barrier belongs to one site |
| ChecklistItem → Barrier | Many-to-One | Each item belongs to one barrier |
| RiskAssessment → Barrier | One-to-One | Each barrier has one assessment |
| RiskAssessment → TopEvent | Many-to-One | Assessments reference the top event |

---

## Auto-Generated Data on First Startup

The `DataInitializer` creates:
- 3 permissions (DENY, READ_ONLY, READ_WRITE)
- 4 roles (SUPER_ADMIN, ADMIN, RESPONSIBLE, VIEWER)
- 1 top event (LOPC)
- 5 sites
- 27 barriers per site (135 total)
- 1 SUPER_ADMIN account (email and password configured via environment variables)
