# Sentinelle

![Sentinelle](assets/social-preview.png)

[![CI](https://github.com/GAUSS-TPAC/Sentinelle/actions/workflows/ci.yml/badge.svg)](https://github.com/GAUSS-TPAC/Sentinelle/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/GAUSS-TPAC/Sentinelle)](https://github.com/GAUSS-TPAC/Sentinelle/releases)
![TypeScript](https://img.shields.io/badge/TypeScript-React%2019%20%2B%20Express-3178c6)
![AI](https://img.shields.io/badge/AI-Gemini%20%7C%20Ollama-5b7c99)
![Self-hosted](https://img.shields.io/badge/data-can%20stay%20on--premise-2ea44f)

🇫🇷 [Version française complète](README.fr.md)

**Sentinelle** reads customer complaints from banks and microfinance institutions in the CEMAC zone (informal French, mobile money jargon), finds the **root cause** of each one, detects **emerging incident patterns**, and generates the compliance report required by **COBAC regulation R-2020/06**.

## Example

A raw complaint goes in:

> « On m'a prélevé 91000 FCFA DEUX FOIS pour le même paiement de facture ce matin à Bafoussam. Je veux le remboursement du deuxième débit svp. »

Sentinelle classifies it into its causal taxonomy (expected labels from `public/sample-tickets.csv`):

| Field | Value |
|---|---|
| Root cause | Double débit / débit erroné |
| Sub-category | double prélèvement |

Each classified complaint then feeds the incident pattern detection and the COBAC R-2020/06 compliance report.

## Features

- **Import** CSV (separator auto-detected, French Excel exports work), `.xlsx` and JSON, with a column-mapping step that guesses French, English and banking headers. Files are parsed **in the browser**, never uploaded.
- **AI root-cause classification** with a fallback to keyword rules when the model fails.
- **Pattern detection** and a **COBAC R-2020/06 compliance report**.
- **Two AI modes, same business code**: Gemini in the cloud, or **Ollama + Gemma on-premise** for banks that cannot let complaint data leave.
- **Model benchmark**: compares models on the same labelled sample and reports accuracy *and* calibration gap, so you know whether a model's confidence can be trusted.
- **Multi-tenant**: Supabase persistence, OAuth, organisations and invitations. Runs in **demo mode without accounts** when no Supabase key is set.

## Quick start

```bash
git clone https://github.com/GAUSS-TPAC/Sentinelle.git && cd Sentinelle
npm install
cp .env.example .env   # set GEMINI_API_KEY, or AI_PROVIDER=selfhosted with `ollama serve`
npm run dev
```

Open http://localhost:5173 and import `public/sample-tickets.csv` or `data/reclamations-2026.csv`.

| Service | URL |
|---|---|
| App (Vite) | http://localhost:5173 |
| API (Express) | http://localhost:3001 |

## Measured, not assumed

On an i7-4600U laptop without a GPU, on a spread sample of 10 labelled complaints:

| Model | Accuracy | Median latency | Self-reported confidence | Calibration gap |
|---|---|---|---|---|
| `gemini-3.5-flash-lite` | 60 % | 1.6 s | 0.96 | +36 pts |
| `gemma3:1b` (local) | 20 % | 36 s | 0.89 | +64 pts |

Both models are over-confident, so Sentinelle does **not** use model confidence to decide which files a human should review. Details and caveats in the [French README](README.fr.md#choix-du-modèle-et-comparaison).

## Documentation

- [Authentication and organisations](AUTH.md)
- [Deployment](DEPLOY.md)
- [Early-warning vision review](docs/evaluation-vision-early-warning.md)

## Development

```bash
npm run typecheck   # browser (src/) and server (server/, tests/)
npm test            # unit tests: patterns, model benchmark, import, AI parsing
npm run build       # typecheck + Vite build
```

## Contributing

Feedback from compliance officers, banks and fintechs in Central and West Africa is especially welcome. Open an [issue](https://github.com/GAUSS-TPAC/Sentinelle/issues) to suggest categories, regulations (BCEAO, BEAC) or data formats. A ⭐ helps others find the project.
