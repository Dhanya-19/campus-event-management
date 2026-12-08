# Contributing to CampusConnect

Thank you for contributing to **CampusConnect**! Please follow the guidelines below to keep development, testing, and deployments smooth across the team.

---

## Branching & Workflow

1. **Sync with upstream** before starting work:
   ```bash
   git checkout main
   git pull origin main
   ```
2. **Create a descriptive branch** from `main` (or `dev`):
   - `feature/<short-description>` — new features
   - `fix/<short-description>` — bug fixes
   - `docs/<short-description>` — documentation updates
   - `test/<short-description>` — test additions or improvements
3. **Keep PRs focused** on a single change or feature so reviews and CI checks stay fast and clear.

---

## Pre-PR Verification Checklist

Every Pull Request targeting `main` or `dev` triggers `.github/workflows/ci-tests.yml`. Before opening a PR, run the relevant checks locally:

### Backend (`backend/`)
```bash
cd backend
python -m pytest -v
```

### Frontend (`frontend/`)
```bash
cd frontend
npm test
npm run lint
npm run build
```

### Full-Stack E2E Tests (`frontend/`)
```bash
cd frontend
npm run test:e2e
```

---

## Deployment Notes

- Changes under `backend/**` merged into `main` or `dev` trigger `.github/workflows/deploy-backend.yml` (AWS Lambda).
- Changes under `frontend/**` merged into `main` or `dev` trigger `.github/workflows/deploy-frontend.yml` (AWS Amplify).
- Never commit `.env` files, API keys, or database credentials. Use environment variables or GitHub Secrets instead.
