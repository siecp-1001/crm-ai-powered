# Django + React: login and home page

Token-based login for any number of users, plus one protected home page.

## 1. Backend (Django REST Framework)

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_users     # demo users: alice, bob, carol (password: pass12345)
python manage.py createsuperuser  # optional: admin to add more users at /admin/
python manage.py runserver      # http://127.0.0.1:8000
```

## 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev                     # http://localhost:5173
```

Open http://localhost:5173 and sign in. Vite proxies `/api` to Django.

## API

| Method | URL                | Description                          |
|--------|--------------------|--------------------------------------|
| POST   | /api/auth/login/   | `{username, password}` -> `{token, user}` |
| POST   | /api/auth/logout/  | Deletes the token (auth required)    |
| GET    | /api/auth/me/      | Current user (auth required)         |

Add more users any time in the Django admin (/admin/) or with `python manage.py createsuperuser`.
