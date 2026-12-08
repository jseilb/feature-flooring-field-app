# Feature Flooring Field App

Mobile-first PWA for Feature Flooring field ops (sample data for phone trial).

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

## Roles

- **Operations (Brandy)** — schedules Projects onto the job board, Brandy checklist on Project, approves customer messages. Does not oversee estimating.
- **Crew** — install path: tonight checklist, active status, inventory, photos, field log, closeout.
- **Estimator** — site-visit appointments; measure writes map to Deal `bid_*` properties.

## Visual model

Industrial shop-floor UI inspired by the MIT-licensed [DECKPLATE](https://deckplate.netlify.app/) design system (principles only — original CSS, Feature Flooring maroon brand). See Project store `docs/ui-visual-model.md`.

## HubSpot model (mock client)

HubSpot is the system of record. The browser client stays mock (no tokens).

| Lane | Object | Writes |
|------|--------|--------|
| Ops / crew | **Project** (`0-970`) | `hs_pipeline_stage`, `checklist_*`, notes, photos, customer email queue |
| Estimating | **Deal** | `bid_*`, appointment measure, takeoffs |

Jobs carry both `hubspotProjectId` and `hubspotDealId` so field/ops can read estimate context from the linked Deal while writing install state to the Project.

See Project store doc `hubspot-crm-map.md` for live portal stage IDs and property names.

## Flows

- Ops board (all projects, needs-board / comms approval)
- Crew calendar + tonight path
- Pre-job planning gate → En Route
- Active status, inventory, pack/vehicle, photos, field log, closeout
- Offline IndexedDB outbox → HubSpot-shaped mock flush

Install from the browser (Add to Home Screen) for a phone trial.
