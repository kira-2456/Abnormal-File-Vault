# Abnormal File Vault

A full-stack file management application built with React and Django, with **content deduplication**, **search and filters**, **storage stats**, and **upload validation** (size, type, safe filename).

## 🚀 Technology Stack

### Backend
- Django 4.x (Python web framework)
- Django REST Framework (API development)
- SQLite (Development database)
- Gunicorn (WSGI HTTP Server)
- WhiteNoise (Static file serving)

### Frontend
- React 18 with TypeScript
- TanStack Query (React Query) for data fetching
- Axios for API communication
- Tailwind CSS for styling
- Heroicons for UI elements

### Infrastructure
- Docker and Docker Compose
- Local file storage with volume mounting

## 📋 Prerequisites

Before you begin, ensure you have installed:
- Docker (20.10.x or higher) and Docker Compose (2.x or higher)
- Node.js (18.x or higher) - for local development
- Python (3.9 or higher) - for local development

## 🛠️ Installation & Setup

### Using Docker (Recommended)

```bash
docker-compose up --build
```

### Local Development Setup

#### Backend Setup
1. **Create and activate virtual environment**
   ```bash
   cd backend
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

2. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

3. **Create necessary directories**
   ```bash
   mkdir -p media staticfiles data
   ```

4. **Run migrations**
   ```bash
   python manage.py migrate
   ```

5. **Start the development server**
   ```bash
   python manage.py runserver
   ```

#### Frontend Setup
1. **Install dependencies**
   ```bash
   cd frontend
   npm install
   ```

2. **Create environment file**
   Copy the example and edit if needed:
   ```bash
   cp .env.example .env.local
   ```
   Default `.env.local`:
   ```
   REACT_APP_API_URL=http://localhost:8000/api
   ```

3. **Start development server**
   ```bash
   npm start
   ```

## 🌐 Accessing the Application

- Frontend Application: http://localhost:3000
- Backend API: http://localhost:8000/api

## 📝 API Documentation

### File Management Endpoints

#### List Files (with search and filters)
- **GET** `/api/files/`
- Returns a list of uploaded files (one row per unique content; duplicates increment `reference_count`).
- **Query parameters (all optional):**
  - `search` – filter by filename (substring, case-insensitive)
  - `file_type` – filter by MIME type (substring)
  - `min_size`, `max_size` – size range in bytes
  - `date_after`, `date_before` – upload date range (YYYY-MM-DD)
  - `duplicates_only` – set to `true` to list only files with duplicate uploads
- Response: array of file objects (id, original_filename, file_type, size, uploaded_at, file URL, content_hash, reference_count).

#### Upload File
- **POST** `/api/files/`
- Request: multipart form data with `file` field.
- **Validation:** max size (default 10MB), allowed extensions (see backend settings), safe filename.
- **Deduplication:** same content reuses storage; `reference_count` is incremented.
- Returns: file metadata plus `is_duplicate` and `message` (e.g. "Duplicate detected; no extra storage used.").

#### Get File Details
- **GET** `/api/files/<file_id>/`
- Returns full metadata for one file.

#### Delete File
- **DELETE** `/api/files/<file_id>/`
- Removes the file record (and physical file when it has no more references).
- Returns: 204 No Content on success.

#### Download File by ID
- **GET** `/api/files/<file_id>/download/`
- Returns the file as an attachment (same content for all references to that file).

#### Storage Stats
- **GET** `/api/files/stats/`
- Returns: `total_files`, `unique_files`, `duplicate_entries`, `total_size_bytes`, `total_size_mb`, `space_saved_bytes`, `space_saved_mb`.

## 🗄️ Project Structure

```
file-hub/
├── backend/                # Django backend
│   ├── files/             # Main application
│   │   ├── models.py      # Data models (incl. content_hash, reference_count)
│   │   ├── views.py       # API views (list, create, stats, download)
│   │   ├── urls.py        # URL routing
│   │   ├── serializers.py # Data serialization
│   │   ├── storage.py    # Deduplication (hash, save)
│   │   └── validators.py # Upload validation (size, type, filename)
│   ├── core/              # Project settings
│   └── requirements.txt   # Python dependencies
├── frontend/              # React frontend
│   ├── src/
│   │   ├── components/    # FileUpload, FileList, StorageSummary, DocumentFilters
│   │   ├── services/      # fileService (API client)
│   │   └── types/         # File, UploadResponse, StorageStats, FileListParams
│   └── package.json      # Node.js dependencies
└── docker-compose.yml    # Docker composition
```

## 🔧 Development Features

- Hot reloading for both frontend and backend
- React Query DevTools for debugging data fetching
- TypeScript for better development experience
- Tailwind CSS for rapid UI development

## 🐛 Troubleshooting

1. **Port Conflicts**
   ```bash
   # If ports 3000 or 8000 are in use, modify docker-compose.yml or use:
   # Frontend: npm start -- --port 3001
   # Backend: python manage.py runserver 8001
   ```

2. **File Upload Issues**
   - Max file size and allowed types are set in backend `core/settings.py` (and optionally `FILE_UPLOAD_MAX_SIZE_BYTES` in env).
   - Ensure `media` directory exists and is writable.
   - Check network tab for validation errors (e.g. "File type not allowed").

3. **Database Issues**
   ```bash
   # Reset database
   rm backend/data/db.sqlite3
   python manage.py migrate
   ```

# Project Submission Instructions

## Preparing Your Submission

1. Before creating your submission zip file, ensure:
   - All features are implemented and working as expected
   - All tests are passing
   - The application runs successfully locally
   - Remove any unnecessary files or dependencies
   - Clean up any debug/console logs

2. Create the submission zip file:
   ```bash
   # Activate your backend virtual environment first
   cd backend
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   
   # Run the submission script from the project root
   cd ..
   python create_submission_zip.py
   ```

   The script will:
   - Create a zip file named `username_YYYYMMDD.zip` (e.g., `johndoe_20240224.zip`)
   - Respect .gitignore rules to exclude unnecessary files
   - Preserve file timestamps
   - Show you a list of included files and total size
   - Warn you if the zip is unusually large

3. Verify your submission zip file:
   - Extract the zip file to a new directory
   - Ensure all necessary files are included
   - Verify that no unnecessary files (like node_modules, __pycache__, etc.) are included
   - Test the application from the extracted files to ensure everything works

Once you have prepared the project for submission follow the instructions in the email to submit the project along with the video. 

