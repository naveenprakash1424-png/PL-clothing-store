# PL Studio Django Backend

## Setup

Windows:

```powershell
cd backend
.\venv\Scripts\activate
python manage.py migrate
python manage.py runserver
```

Open `http://127.0.0.1:8000/` to use the combined Django backend and PL Studio frontend.

Project structure:

- `frontend/views.py` — renders frontend templates
- `frontend/urls.py` — named frontend page routes
- `frontend/templates/frontend/` — HTML templates
- `frontend/templates/frontend/partials/` — shared nav, footer, and card templates
- `frontend/static/frontend/` — CSS, JavaScript, and images
- `store/views.py` — REST API endpoints
- `store/models.py` — SQLite database models

API endpoints:

- `GET /api/products/`
- `GET /api/products/?category=tshirts`
- `GET /api/products/?search=tee`
- `GET /api/categories/`
- `POST /api/newsletter/`
- `POST /api/contact/`
