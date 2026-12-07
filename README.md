# Feature Flooring Field App

Mobile-first PWA for Feature Flooring crew field reports (mock data for phone trial).

## Run

```bash
npm install
npm run dev
```

Preview production build:

```bash
npm run build
npm run preview
```

## Demo login

| PIN  | Crew          | Role      |
|------|---------------|-----------|
| 1234 | Mike Torres   | Foreman   |
| 2345 | Jose Ramirez  | Installer |
| 3456 | Ana Patel     | Installer |
| 4567 | Devon Clark   | Installer |

## Flows

- Today’s Jobs (crew-filtered board)
- Pre-job brief (contacts, timing, maps/call)
- Active job status rail (En Route → On Site → In Progress → Completed)
- Roles & crew on-site toggles
- Inventory ordered / returned / used / damaged + net
- Pack list, vehicle pre-trip, photos + checklist, closeout
- Offline IndexedDB outbox + HubSpot client stub (`src/lib/hubspot.ts`)

Install from the browser (Add to Home Screen) for a phone trial.
