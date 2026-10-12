# ModelLab

ModelLab is an AI-powered ML experiment management platform.

The goal is to provide a centralized platform for managing:
- Projects
- Datasets
- Experiments
- Runs
- Parameters
- Metrics
- Model Version
- AI-assisted experiment analysis

## Tech Stack
- Backend: FastAPI
- API: RESTful API
- Database: PostgreSQL
- ORM: SQLAlchemy
- Migrations: Alembic
- Authentication: JWT
- Background Jobs: Redis + Celery
- ML : Python/ Scikit-Learn
- AI: LLM + Tool Calling
- Frontend: React/Next.js


## Daily Progress
### Day1 - Project Foundation
- Python virtual environment
-  FastAPI setup
- First API endpoint
- Uvicorn development server
- Initial backend architecture
- APIs - GET "/"


## Project Structure


modelLab/
├── backend/
│   └── app/
│       ├── api/          REST API routes
│       ├── models/       SQLAlchemy database models
│       ├── schemas/      request/response validation
│       ├── services/     business logic
│       ├── database/     PostgreSQL connection/config
│       ├── workers/      Celery/background jobs later
│       └── ai/           LLM/AI functionality later
├── frontend/
├── README.md
└── .gitignore




