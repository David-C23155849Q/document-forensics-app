# DocuSphere

**An AI-assisted document-production forensics and academic-integrity investigation platform.**

DocuSphere is an academic-integrity platform designed to help lecturers understand how Microsoft Word assignments develop over time. It combines a Microsoft Word add-in, a Django REST API, a forensic analysis engine, machine-learning-assisted anomaly detection, and a React lecturer dashboard.

Unlike conventional AI-content detectors that focus primarily on the final submitted text, DocuSphere focuses on the document-production process: recorded writing activity, editing patterns, insertions, deletions, document snapshots, and submission history.

The platform also includes **TRACE AI**, an AI-powered forensic assistant that helps lecturers investigate recorded evidence, understand unusual activity, and ask questions about individual submissions.

> **Important:** DocuSphere does not determine whether a student cheated or conclusively identify AI-generated writing. It presents recorded evidence, calculated statistics, and analytical indicators to support informed human investigation.

---

## 1. What's Implemented

### Backend
- Django REST API with JWT authentication and role-based access.
- Assignment and submission management.
- Writing sessions and document snapshots.
- Forensic event recording and synchronization.
- Document diff and reconstruction engine.
- Timeline and analytics endpoints.
- Machine-learning anomaly detection using Isolation Forest.
- JSON and CSV reporting.
- Audit logging.
- TRACE AI backend integration.

### Lecturer Dashboard
- React and TypeScript lecturer interface.
- Assignment list and assignment management.
- Submission management and investigation.
- Three-column forensic investigation interface.
- Forensic timeline and document viewer.
- Event details and highlighting.
- Word-count trajectory visualization.
- Machine-learning indicators.
- TRACE AI conversational investigation interface.

### Microsoft Word Add-in
- Student authentication.
- Assignment selection.
- Monitoring consent screen.
- Document monitoring through Office.js and `Word.run`.
- Writing activity and document-change tracking.
- IndexedDB offline event queue.
- Periodic synchronization with the backend.

### Machine Learning
The analysis engine identifies unusual patterns in recorded document activity, including:
- Large insertions.
- Extended inactivity.
- Insertion-dominant writing patterns.
- Writing-pattern scores.
- Insertion-pattern scores.
- Editing-pattern scores.
- Authorship-consistency indicators.

These are analytical indicators, not probabilities of misconduct or proof of AI-generated content.

---

## 2. TRACE AI — Intelligent Forensic Assistant

TRACE AI is DocuSphere's AI-powered investigation assistant.

It allows lecturers to ask natural-language questions about a student's recorded document-production activity.

Its intended capabilities include:
- Explaining forensic events.
- Investigating large insertions and deletions.
- Interpreting writing and editing patterns.
- Explaining machine-learning indicators.
- Identifying supporting evidence.
- Answering questions about submission development.
- Maintaining conversational context.
- Providing evidence-based forensic explanations.

### AI Architecture

TRACE AI uses a hybrid AI architecture with cloud and locally hosted language-model support.

**Cloud AI — Groq**
- Provider: Groq.
- API: OpenAI-compatible Chat Completions API.
- Configured model: `openai/gpt-oss-20b`.
- Endpoint: `https://api.groq.com/openai/v1/chat/completions`.

**Local AI — Ollama**
- Model: `qwen3:8b`.
- Endpoint: `http://127.0.0.1:11434/api/chat`.

The active provider is controlled through backend environment configuration.

The current development configuration defaults to Groq. Ollama remains available as an alternative provider.

### AI Privacy and Data Protection

TRACE AI includes measures intended to minimize the amount of student information transmitted to cloud AI services.

These include:
- Excluding student and assignment identifiers from the compact submission context.
- Excluding document filenames from the document summary.
- Restricting event metadata to approved fields.
- Restricting machine-learning data to approved fields.
- Validating numerical statistics.
- Redacting common email addresses, URLs, and phone-number patterns from selected text inputs.
- Disabling document text excerpts by default.

Default setting:

`TRACE_AI_SEND_TEXT_EXCERPTS=false`

These safeguards reduce unnecessary exposure but do not guarantee complete anonymization. Names and other contextual identifiers may still appear in lecturer questions or other text.

Cloud AI usage with real student data must comply with applicable institutional data-protection requirements and provider data-handling terms.

---

## 3. Technology Stack

| Component | Technology |
|---|---|
| Backend | Python, Django 5, Django REST Framework |
| Authentication | JWT / SimpleJWT |
| Database | SQLite (development) |
| Lecturer Dashboard | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Word Integration | Microsoft Office.js |
| Offline Storage | IndexedDB |
| Machine Learning | Python, scikit-learn, Isolation Forest |
| Cloud AI | Groq |
| Local AI | Ollama |
| API Communication | REST / JSON |
| Version Control | Git / GitHub |

---

## 4. Project Structure

```text
docusphere/
│
├── backend/
│   ├── apps/
│   │   ├── accounts/
│   │   ├── assignments/
│   │   ├── submissions/
│   │   ├── sessions/
│   │   ├── snapshots/
│   │   ├── events/
│   │   ├── forensic/
│   │   ├── ml_analysis/
│   │   ├── trace_ai/
│   │   └── reports/
│   │
│   ├── config/
│   │   └── settings/
│   │
│   ├── manage.py
│   ├── requirements.txt
│   └── .env.example
│
├── lecturer-dashboard/
│   ├── src/
│   ├── package.json
│   └── .env.example
│
├── word-addin/
│   ├── src/
│   ├── manifest.xml
│   ├── package.json
│   └── .env.example
│
├── docs/
│   ├── forensic-methodology.md
│   ├── architecture.md
│   └── ...
│
├── docker-compose.yml
└── README.md
```

---

## 5. Installation and Setup

### Prerequisites

- Python 3.12 or compatible version.
- Node.js and npm.
- Git.
- Microsoft Word for actual add-in testing.
- Internet connection for Groq cloud inference.

For local AI inference, install Ollama and download the configured model.

### 5.1 Backend Setup

Open PowerShell in the project directory:

```powershell
cd backend

python -m venv venv

.\venv\Scripts\Activate.ps1

pip install -r requirements.txt
```

Create the environment file:

```powershell
Copy-Item .env.example .env
```

Configure the required environment variables in `backend/.env`.

Example:

```env
DEBUG=True

SECRET_KEY=replace-with-a-strong-random-secret

ALLOWED_HOSTS=localhost,127.0.0.1

# TRACE AI
TRACE_AI_PROVIDER=groq
GROQ_API_KEY=your-groq-api-key

# Privacy
TRACE_AI_SEND_TEXT_EXCERPTS=false
```

Never commit `.env`, API keys, passwords, or other secrets to GitHub.

Run database migrations:

```powershell
python manage.py migrate
```

If model changes require new migrations:

```powershell
python manage.py makemigrations
python manage.py migrate
```

Create an administrator account if required:

```powershell
python manage.py createsuperuser
```

Start the backend:

```powershell
python manage.py runserver
```

Backend:

`http://127.0.0.1:8000/`

API root:

`http://127.0.0.1:8000/api/v1/`

### 5.2 Lecturer Dashboard Setup

Open another terminal:

```powershell
cd lecturer-dashboard

npm install

Copy-Item .env.example .env

npm run dev
```

Dashboard:

`http://localhost:5173`

Log in using an existing lecturer account.

### 5.3 Word Add-in Setup

Open another terminal:

```powershell
cd word-addin

npm install

Copy-Item .env.example .env

npm run dev
```

Development address:

`http://localhost:3000`

To side-load the add-in into Microsoft Word, configure Office development certificates:

```powershell
npm install -g office-addin-dev-certs

npx office-addin-dev-certs install
```

Configure `vite.config.ts` to use the generated HTTPS certificate.

In Microsoft Word:

1. Open the Insert tab.
2. Select My Add-ins.
3. Upload the add-in manifest.
4. Select `manifest.xml`.
5. Open the DocuSphere task pane.
6. Log in using an existing student account.

The add-in can also be opened in a normal browser for interface development. However, actual Word document monitoring requires the Office.js environment.

---

## 6. TRACE AI Configuration

TRACE AI configuration is located in:

`backend/config/settings/dev.py`

Current development configuration:

```python
TRACE_AI_PROVIDER = os.getenv("TRACE_AI_PROVIDER", "groq")

TRACE_AI_GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
TRACE_AI_GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
TRACE_AI_GROQ_MODEL = "openai/gpt-oss-20b"
TRACE_AI_GROQ_TIMEOUT = 120

TRACE_AI_OLLAMA_URL = "http://127.0.0.1:11434/api/chat"
TRACE_AI_OLLAMA_MODEL = "qwen3:8b"
TRACE_AI_OLLAMA_TIMEOUT = 300

TRACE_AI_MAX_HISTORY_MESSAGES = 10
TRACE_AI_MAX_QUESTION_LENGTH = 4000

TRACE_AI_SEND_TEXT_EXCERPTS = (
    os.getenv("TRACE_AI_SEND_TEXT_EXCERPTS", "false").lower()
    == "true"
)
```

### Using Groq

Set the following in `backend/.env`:

```env
TRACE_AI_PROVIDER=groq
GROQ_API_KEY=your-groq-api-key
```

Restart Django after changing the configuration.

### Using Ollama

Install Ollama and download the model:

```powershell
ollama pull qwen3:8b
```

Start Ollama and change the backend `.env`:

```env
TRACE_AI_PROVIDER=ollama
```

Restart Django.

---

## 7. Running Forensic Analysis

Machine-learning analysis can be processed using the Django management command:

```powershell
python manage.py process_forensic_analysis
```

This command processes forensic submissions and generates analytical indicators for lecturer review.

The lecturer dashboard retrieves available submission evidence, analytics, and machine-learning results through the backend API.

---

## 8. Typical System Workflow

1. A lecturer creates an assignment through the dashboard.
2. A student opens the Word add-in and authenticates.
3. The student selects the relevant assignment.
4. The student reviews and accepts the monitoring consent screen.
5. The add-in monitors supported document-writing activity.
6. Events and snapshots are recorded locally and synchronized with the backend.
7. The backend stores and processes forensic evidence.
8. Machine-learning analysis identifies unusual activity patterns.
9. The lecturer opens the student's forensic investigation.
10. The lecturer reviews the timeline, document development, analytics, and machine-learning indicators.
11. TRACE AI assists with interpreting available evidence.
12. The lecturer makes the final academic judgment.

---

## 9. API and Authentication

The backend exposes REST endpoints under:

`/api/v1/`

Authentication uses JWT access and refresh tokens.

The current development configuration uses:

- Access-token lifetime: 8 hours.
- Refresh-token lifetime: 7 days.
- Role-aware authentication for lecturers and students.

Protected endpoints require a valid access token.

If the dashboard returns `401 Unauthorized`:

1. Check that the backend is running.
2. Log out and authenticate again.
3. Check whether the dashboard has a valid access token.
4. Check the browser console and Django terminal for authentication errors.
5. Confirm that the backend and dashboard use compatible API configurations.

---

## 10. Database

SQLite is currently used for local development.

The application uses Django ORM models for database operations.

The planned migration path to PostgreSQL is:

1. Install the PostgreSQL driver.
2. Configure the Django database settings.
3. Create the PostgreSQL database.
4. Run Django migrations.
5. Verify application functionality against the new database.

Database migrations should be committed alongside model changes.

---

## 11. Docker

Docker-related configuration is included in the project.

Local development can currently be performed without Docker using the installation instructions above.

Docker deployment and production configuration should be verified separately before use.

---

## 12. Development Status

DocuSphere is an actively developed academic software engineering project.

The core backend, authentication, assignment and submission management, forensic event recording, document snapshots, analytics, Word add-in monitoring workflow, and lecturer dashboard investigation features have been implemented.

TRACE AI has configured Groq cloud and Ollama local providers. Its integration, conversational experience, privacy safeguards, and response performance continue to be tested and improved.

Further development includes:
- Improving forensic investigation accuracy and evidence presentation.
- Improving large-insertion highlighting and document reconstruction.
- Enhancing TRACE AI response quality and conversational interaction.
- Testing cloud AI response speed through the lecturer dashboard.
- Expanding automated testing.
- Production deployment hardening.

Not every planned feature should be considered production-ready merely because its underlying module or endpoint exists.

---

## 13. Methodological Limitations

DocuSphere records activity captured through its supported Microsoft Word add-in and backend.

It does not:

- Record every action performed on a student's computer.
- Capture system-wide keystrokes.
- Guarantee that every document edit is captured.
- Prove who authored a particular passage.
- Reliably determine whether text was generated by AI.
- Establish misconduct from a large insertion or inactivity period alone.

Missing activity is not proof that an activity did not occur.

Machine-learning indicators and AI-generated interpretations must remain distinguishable from directly recorded evidence.

For the full methodology, consult:

`docs/forensic-methodology.md`

---

## 14. Contribution Guidelines

This project is maintained under controlled development.

**Please do not push changes directly into the project repository without consulting the project maintainer first.**

Before contributing:

1. Discuss the proposed change.
2. Obtain approval before implementing major changes.
3. Work on a separate branch.
4. Keep commits small and understandable.
5. Use descriptive commit messages.
6. Test changes before submitting them.
7. Never commit `.env`, API keys, passwords, database files, or other sensitive information.
8. Submit changes for review before merging.

Examples of good commit messages:

```text
feat: add assignment total marks field

fix: correct submission authentication

feat: improve TRACE AI evidence references

fix: resolve large insertion highlighting

docs: update DocuSphere README
```

Do not push unapproved changes directly to the main project branch.

---

## 15. Project Notice

DocuSphere is an academic software engineering project currently under active development.

Its purpose is to improve transparency in academic document production and provide lecturers with evidence-based tools for reviewing assignment development.

**DocuSphere supports investigation, not automatic accusations.**