# Abnormal File Hub

A full-stack file management application built with React and Django, featuring **content deduplication**, **search and filters**, **storage stats**, **upload validation**, **pagination**, **rate limiting**, and **accessibility**.

---

## Features

### Core
- **Upload files** with size/type validation and safe filenames
- **Content deduplication** – same file content stored once; duplicate uploads increment `reference_count`
- **Search & filter** by filename, type, size range, date range, duplicates only
- **Storage summary** – total files, unique files, space saved by deduplication
- **Download** files by ID; **delete** with confirmation

### Improvements
- **Upload progress** – progress bar and percentage during upload
- **Drag-and-drop** – drop zone for file upload
- **Delete confirmation** – modal with Cancel / Delete and Escape to close
- **Pagination** – file list paginated (configurable page size); Previous/Next; auto-navigate back when deleting the last item on a page
- **Rate limiting** – API throttled by IP (e.g. 60/min reads, 10/min writes)
- **Health check** – `GET /health/` for liveness (no auth)
- **Accessibility** – WCAG-oriented design, skip link, landmarks, live regions, **full keyboard navigation**, modal focus trap and Escape
- **Error boundary** – React error boundary with fallback UI and “Try again”
- **Loading UX** – minimum delay on file list load so the loading state isn’t abrupt

---

## Screenshots

| Description | Screenshot |
|-------------|------------|
| Main content – zero state (no files) | ![Main content zero state](docs/screenshots/Main-Content-Zero-State.png) |
| List with loading state | ![List with loader](docs/screenshots/List-With-Loader.png) |
| List with pagination | ![List with pagination](docs/screenshots/List-With-Pagination.png) |
| List with filters | ![List with filters](docs/screenshots/List-With-Filters.png) |
| List with duplicate filter | ![List with duplicate filter](docs/screenshots/List-With-Duplicate-Filter.png) |
| Upload success | ![Upload success](docs/screenshots/Upload-Success.png) |
| Duplicate detected (no extra storage) | ![Duplicate success](docs/screenshots/Duplicate-Success.png) |
| Upload failed (validation) | ![Upload failed](docs/screenshots/Upload-Failed.png) |
| Delete confirmation modal | ![Delete confirmation modal](docs/screenshots/Delete-Confirmation-Modal.png) |

---

## Accessibility (WCAG)

This app is built with **WCAG 2.1** in mind, targeting **Level AA** where applicable:

- **Keyboard navigation** – The entire app can be used with the keyboard: Tab/Shift+Tab through interactive elements, Enter/Space to activate buttons and links, Escape to close the delete confirmation modal. No mouse required.
- **Skip link** – “Skip to main content” appears on focus and moves focus to the main content area.
- **Landmarks** – Semantic `<main>`, header, and footer with an identifiable main content region.
- **Focus management** – Delete confirmation modal traps focus (Tab cycles between Cancel and Delete) and restores focus on close; Escape closes the modal.
- **Live regions** – Toasts use `aria-live="polite"` and `role="status"` so screen readers announce success and error messages.
- **Labels and descriptions** – Buttons and the file input have accessible names; the delete dialog has `aria-labelledby` and `aria-describedby`.

---

## Technology Stack

### Backend
- Django 5.x (Python web framework)
- Django REST Framework (API, pagination, throttling)
- SQLite (development database)
- Gunicorn (WSGI HTTP server)
- WhiteNoise (static file serving)

### Frontend
- React 18 with TypeScript
- TanStack Query (React Query) for data fetching
- Axios for API communication
- Tailwind CSS for styling
- Heroicons for UI elements

### Infrastructure
- Docker and Docker Compose
- Local file storage with volume mounting

---

## Prerequisites

- Docker (20.10+) and Docker Compose (2.x+) **or**
- Node.js (18+) and Python (3.9+) for local development

---

## Installation & Setup

### Using Docker (recommended)

```bash
docker-compose up --build
```

### Local development

#### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
mkdir -p media staticfiles data
python manage.py migrate
python manage.py runserver
```

#### Frontend
```bash
cd frontend
npm install
# Optional: cp .env.example .env.local (default REACT_APP_API_URL=http://localhost:8000/api)
npm start
```

---

## Accessing the application

- **Frontend:** http://localhost:3000  
- **Backend API:** http://localhost:8000/api  
- **Health check:** http://localhost:8000/health/

---

## API documentation

### Health
- **GET** `/health/`  
- Returns `{"status": "ok"}`. No auth. For load balancers and monitoring.

### File list (paginated)
- **GET** `/api/files/`  
- **Response:** `{ "count": N, "next": url|null, "previous": url|null, "results": [ ... ] }`  
- **Query parameters (all optional):**
  - `search` – filename substring (case-insensitive)
  - `file_type` – MIME type substring
  - `min_size`, `max_size` – size in bytes
  - `date_after`, `date_before` – YYYY-MM-DD
  - `duplicates_only` – `true` for files with duplicate uploads
  - `page` – page number (default 1)
  - `page_size` – items per page (default 10, max 100)

### Upload
- **POST** `/api/files/`  
- Multipart form with `file`. Validated (size, type, filename). Deduplicated by content.  
- Returns file metadata plus `is_duplicate` and `message`.  
- **Rate limited** (e.g. 10 writes/min per IP).

### Other file endpoints
- **GET** `/api/files/<id>/` – file details  
- **DELETE** `/api/files/<id>/` – delete (204 on success); rate limited  
- **GET** `/api/files/<id>/download/` – download as attachment  

### Storage stats
- **GET** `/api/files/stats/`  
- Returns `total_files`, `unique_files`, `duplicate_entries`, `total_size_bytes`, `total_size_mb`, `space_saved_bytes`, `space_saved_mb`.

---

## Project structure

```
abnormal-file-hub/
├── backend/
│   ├── files/
│   │   ├── models.py       # File model (content_hash, reference_count)
│   │   ├── views.py        # Health, FileViewSet (list, create, stats, download, delete)
│   │   ├── urls.py         # API routes
│   │   ├── serializers.py  # File serialization
│   │   ├── storage.py      # Deduplication (hash, save)
│   │   ├── validators.py   # Upload validation
│   │   ├── throttles.py    # WriteRateThrottle (write ops)
│   │   ├── pagination.py   # FileListPagination (page_size param)
│   │   └── tests/          # API and throttle tests
│   ├── core/
│   │   ├── settings.py     # DRF pagination, throttle, CORS
│   │   └── urls.py         # health/, api/
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── FileList.tsx        # List + renderHeader, renderList, renderPagination
│   │   │   ├── FileUpload.tsx      # Upload with progress and drag-and-drop
│   │   │   ├── DeleteFileModal.tsx # Delete confirmation (uses useFocusTrap)
│   │   │   ├── DocumentFilters.tsx
│   │   │   ├── StorageSummary.tsx
│   │   │   └── ErrorBoundary.tsx   # Fallback UI on render errors
│   │   ├── contexts/       # ToastContext (aria-live toasts)
│   │   ├── hooks/          # useFocusTrap (modal focus + Escape)
│   │   ├── services/       # fileService (getFiles paginated, upload progress)
│   │   └── types/          # File, PaginatedFileList, FileListParams, etc.
│   └── package.json
├── docs/
│   └── screenshots/       # Add app screenshots here
└── docker-compose.yml
```

---

## Development & testing

- **Backend tests:** `cd backend && python manage.py test files`  
- **Frontend tests:** `cd frontend && npm test`  
- React Query DevTools and hot reload are available in development.

---

## Troubleshooting

- **Ports in use:** run frontend on another port (e.g. `npm start -- --port 3001`) or backend on 8001.  
- **Upload errors:** check `FILE_UPLOAD_MAX_SIZE_BYTES` and `ALLOWED_UPLOAD_EXTENSIONS` in `backend/core/settings.py`; ensure `media` exists and is writable.  
- **429 Too Many Requests:** rate limits apply (e.g. 10 uploads/delete per minute per IP); wait or adjust throttle rates in settings.  
- **Database reset:** `rm backend/data/db.sqlite3 && python manage.py migrate`

---

## Project submission

1. **Finalize:** Ensure all features work, tests pass, and there are no debug logs or temporary code you don’t want in the submission.
2. **Create the ZIP** (script uses `.gitignore`; output is `username_YYYYMMDD.zip`):
   ```bash
   cd backend && source venv/bin/activate && cd ..
   python create_submission_zip.py
   ```
   _(On Windows: `backend\venv\Scripts\activate`)_  
   The script requires the backend venv so that the `pathspec` dependency is available.
3. **Verify:** Unzip the file elsewhere, install deps, and run the app to confirm everything is included and under 50MB.
4. **Submit:** Upload the ZIP via the link provided and add your video link (and any notes) in the Notes field.
