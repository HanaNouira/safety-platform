# SafeGuard — Industrial Risk Management Frontend

## Setup Instructions

1. **Install dependencies:**
   ```bash
   cd frontend
   npm install
   ```

2. **Start development server:**
   ```bash
   npm run dev
   ```

3. **Access the app:**
   Open `http://localhost:3000`

## Project Structure

```
frontend/
├── src/
│   ├── components/
│   │   ├── Layout/          # Sidebar, TopBar, Layout
│   │   ├── ChatBot/         # AI chatbot interface
│   │   ├── Cards/           # Reusable card components
│   │   └── Forms/           # Form components
│   ├── pages/
│   │   ├── LoginPage.jsx
│   │   ├── DashboardPage.jsx
│   │   ├── BarriersPage.jsx
│   │   ├── ChecklistPage.jsx
│   │   ├── DeviationsPage.jsx
│   │   ├── UsersPage.jsx
│   │   └── BowtiePage.jsx
│   ├── services/
│   │   └── api.js           # Axios API calls
│   ├── context/
│   │   └── AuthContext.jsx  # Auth state management
│   ├── styles/
│   │   └── globals.css      # Global styles + CSS variables
│   ├── App.jsx
│   └── main.jsx
├── index.html
├── vite.config.js
└── package.json
```

## Design System

### Colors
- **Background:** Deep charcoal/navy (`#0a0e1a`, `#0f1628`)
- **Accent Red:** `#ff2d2d` (danger/risk)
- **Accent Orange:** `#ff8c00` (warning)
- **Accent Green:** `#00e676` (safe)
- **Accent Blue:** `#00b4d8` (info/primary)

### Typography
- **Display:** Rajdhani (headings, nav)
- **Mono:** Share Tech Mono (labels, codes)
- **Body:** Exo 2 (content)

### Components
- Cards with depth + glow effects
- Status badges with color coding
- Smooth transitions + hover states
- Industrial control room aesthetic

## API Integration

All API calls go through `/api` proxy to `http://localhost:9095`.

Authentication uses JWT stored in `localStorage`.

## Next Steps

I've scaffolded the core structure. You need to:

1. Run `npm install` in the `frontend/` folder
2. Complete the remaining page components (I created the structure)
3. Build the Bowtie diagram visualization using React Flow
4. Integrate the AI chatbot (placeholder created)

The design system, routing, auth context, and API service layer are complete.
