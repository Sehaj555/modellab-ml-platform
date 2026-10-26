# modellab frontend

React 18 + Vite. Run:

    npm install
    npm run dev        # http://localhost:5173

Backend: FastAPI at http://127.0.0.1:8000/api/v1 (override with VITE_API_URL).
"Open the demo" on the login screen uses built-in sample data and makes no network calls.

## Structure
- src/api         axios client + one module per resource (demo fallback when using the demo token)
- src/context     AuthContext, ToastContext
- src/layouts     AppLayout (top navigation)
- src/pages       Dashboard (workspace home), Projects, ProjectWorkspace, Datasets, Experiments, Runs, Model versions, Compare, Login
- src/components  common/ (Modal, EmptyState, skeletons, Scene3D ...) and charts/
- src/index.css   all colour tokens (paper / ink / muted slate) and shared classes
