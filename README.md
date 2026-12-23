# EvalAI — Universal AI Quality Evaluation Platform

EvalAI is an AI-powered evaluation platform designed to assess, measure, and compare the quality of AI-generated responses. It provides a centralized workspace for evaluating model outputs and tracking evaluation performance.

## Overview

As AI applications become increasingly common, measuring the quality and reliability of their responses is essential.

EvalAI aims to make AI response evaluation more structured through automated scoring, evaluation history, analytics, and model comparisons.

## Features

- **AI Response Evaluation** — Evaluate AI-generated responses using an AI-powered evaluation engine.
- **Evaluation History** — Store and review previous evaluations.
- **Evaluation Details** — Inspect individual evaluation results and scores.
- **Model Comparison** — Compare completed evaluations to understand differences in model performance.
- **Analytics Dashboard** — View evaluation statistics and performance insights.
- **Reports** — Review evaluation summaries, filter records, and export reports as CSV.
- **Persistent Storage** — Store evaluation records and results using SQLite.

## Tech Stack

| Component | Technology |
|---|---|
| Frontend | React.js, Vite |
| Backend | Python, FastAPI |
| Database | SQLite, SQLAlchemy |
| AI Integration | Google Gemini API |
| API Communication | REST API |
| Styling | CSS |

## Project Structure

```text
EvalAI/
├── backend/
│   └── app/
│       ├── models/
│       ├── routes/
│       ├── database.py
│       ├── gemini_client.py
│       └── main.py
├── frontend/
│   └── src/
│       ├── App.jsx
│       ├── App.css
│       └── main.jsx
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Python
- Node.js and npm
- Google Gemini API key

### 1. Clone the repository

```bash
git clone https://github.com/kavinaya-rg/EvalAI.git
cd EvalAI
```

### 2. Backend Setup

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment.

**Windows (Git Bash):**

```bash
source .venv/Scripts/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file in the backend directory:

```env
GEMINI_API_KEY=your_gemini_api_key
```

Start the backend:

```bash
uvicorn app.main:app --reload
```

Backend API:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL provided by Vite.

## Environment Variables

| Variable | Description |
|---|---|
| `GEMINI_API_KEY` | API key used for Google Gemini integration |

Keep API keys private. Never commit your `.env` file.

## Future Improvements

- Advanced evaluation metrics
- More AI model integrations
- Custom evaluation criteria
- Improved analytics and visualizations
- Advanced benchmarking capabilities

## Author

**Kavinaya R G**

B.Tech — Information Technology

---

*EvalAI — Making AI quality measurable.*

## Application Screenshots

### Dashboard
![EvalAI Dashboard](screenshots/dashboard.png)

### Evaluation
![Evaluation](screenshots/evaluate.png)

### Evaluation History
![History](screenshots/history.png)

### Model Comparison
![Compare Models](screenshots/compare-models.png)

### Analytics
![Analytics](screenshots/analytics.png)

### Reports
![Reports](screenshots/reports.png)

### Backend API Documentation
![API Documentation](screenshots/api-docs.png)