# ShopSphere

ShopSphere is a full-stack e-commerce web application built with **React + Vite + Tailwind CSS** on the frontend and **Django + Django REST Framework + SimpleJWT + SQLite3** on the backend.

> **Status:** Initial project architecture and configuration complete. Domain features (models, serializers, views, and UI pages) will be implemented incrementally.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite 8 |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) |
| HTTP Client | Axios |
| Routing | React Router DOM v7 |
| Backend | Python 3.13, Django 6.1 |
| REST API | Django REST Framework 3.18 |
| Authentication | JWT via `djangorestframework-simplejwt` |
| CORS | `django-cors-headers` |
| Database | SQLite3 (development) |
| Image Handling | Pillow |

---

## Project Structure

```text
E-Commerce/
├── backend/
│   ├── config/                # Django project configuration (settings, urls, wsgi, asgi)
│   ├── accounts/              # User accounts, registration, and profile management
│   ├── products/              # Product catalog, categories, search, and media
│   ├── cart/                  # Shopping cart and cart item operations
│   ├── orders/                # Checkout flow, order creation, and order history
│   ├── payments/              # Payment processing and transaction records
│   ├── reviews/               # Product ratings and customer reviews
│   ├── venv/                  # Local Python virtual environment (gitignored)
│   ├── .env.example           # Example environment variables for Django
│   ├── db.sqlite3             # Local SQLite3 database (gitignored)
│   ├── manage.py              # Django CLI utility
│   └── requirements.txt       # Pinned Python dependencies
├── frontend/
│   ├── public/                # Static public assets
│   ├── src/
│   │   ├── api/
│   │   │   └── axios.js       # Pre-configured Axios client with JWT interceptor
│   │   ├── assets/            # Bundled static assets
│   │   ├── pages/
│   │   │   ├── HomePage.jsx   # Initial landing & backend health check page
│   │   │   └── NotFoundPage.jsx # Fallback 404 page
│   │   ├── App.jsx            # React Router route configuration
│   │   ├── index.css          # Tailwind CSS v4 entry point
│   │   └── main.jsx           # React application entry point
│   ├── .env.example           # Example environment variables for Vite
│   ├── index.html             # HTML entry document
│   ├── package.json           # Node dependencies and scripts
│   └── vite.config.js         # Vite & Tailwind CSS plugin configuration
├── .gitignore                 # Shared ignore rules for Python and Node
└── README.md                  # Project overview and setup instructions
```

---

## Getting Started

### Prerequisites

- **Python** 3.11+ (tested with 3.13.1)
- **Node.js** 20+ and **npm** (tested with Node 22.23.5 / npm 10.9.9)

### 1. Backend Setup (Django)

Open a terminal inside `backend/`:

```powershell
cd backend

# Create virtual environment (if not already created)
python -m venv venv

# Activate virtual environment (Windows PowerShell)
.\venv\Scripts\Activate.ps1

# Install Python dependencies
pip install -r requirements.txt

# (Optional) Create your local .env file from the template
Copy-Item .env.example .env

# Apply database migrations
python manage.py migrate

# (Optional) Create an admin superuser
python manage.py createsuperuser

# Start the Django development server
python manage.py runserver
```

The backend API will be available at `http://127.0.0.1:8000/`.

### 2. Frontend Setup (React + Vite)

Open a second terminal inside `frontend/`:

```powershell
cd frontend

# Install Node dependencies
npm install

# (Optional) Create your local .env file from the template
Copy-Item .env.example .env

# Start the Vite development server
npm run dev
```

The frontend app will be available at `http://localhost:5173/`.

---

## Initial API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health/` | Lightweight health check for frontend/CORS verification |
| `POST` | `/api/auth/token/` | Obtain JWT access & refresh token pair |
| `POST` | `/api/auth/token/refresh/` | Rotate/refresh an access token |
| `POST` | `/api/auth/token/verify/` | Verify a JWT token |
| `GET` | `/admin/` | Django admin interface |
| `*` | `/api/accounts/` | Reserved for `accounts` app routes |
| `*` | `/api/products/` | Reserved for `products` app routes |
| `*` | `/api/cart/` | Reserved for `cart` app routes |
| `*` | `/api/orders/` | Reserved for `orders` app routes |
| `*` | `/api/payments/` | Reserved for `payments` app routes |
| `*` | `/api/reviews/` | Reserved for `reviews` app routes |

---

## Environment Variables

### `backend/.env`

```env
DJANGO_SECRET_KEY=replace-with-a-secure-random-secret-key
DJANGO_DEBUG=True
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

### `frontend/.env`

```env
VITE_API_BASE_URL=http://127.0.0.1:8000/api
```

---

## Verification Scripts

- **Backend check:** `python manage.py check`
- **Frontend lint:** `npm run lint`
- **Frontend build:** `npm run build`

---

## Roadmap

1. Custom user model, registration, login/logout, and profile endpoints in `accounts`
2. Categories, products, images, filtering, search, and pagination in `products`
3. Cart state and API endpoints in `cart`
4. Checkout, orders, and status tracking in `orders`
5. Payment gateway integration in `payments`
6. Verified product reviews and average ratings in `reviews`
7. React UI pages, auth context, protected routes, and state management

---

## Demo Credentials

> **Local Development Only:** These are dedicated local demo accounts verified against `backend/db.sqlite3`. Never reuse demo passwords or expose real personal/production credentials.

| Account Type | Role | Username | Email | Password |
| --- | --- | --- | --- | --- |
| Demo Customer Account | Customer (`is_staff=False`) | `demo_customer` | `customer@shopsphere.demo` | `DemoUser@2026` |
| Demo Administrator Account | Administrator (`is_staff=True`, `is_superuser=False`) | `demo_admin` | `admin@shopsphere.demo` | `Admin@1234` |

### Verified API Checks
- `demo_customer`: `POST /api/accounts/login/` → `200`, `GET /api/accounts/profile/` → `200`, `GET /api/admin/dashboard/` → **`403 Forbidden`**
- `demo_admin`: `POST /api/accounts/login/` → `200`, `GET /api/accounts/profile/` → `200`, `GET /api/admin/dashboard/` → **`200 OK`**

### Access & What You Can Test

#### 1. Demo Customer Account (`role: customer`)
Standard storefront account with **no access** to `/admin` or admin-only API endpoints (`403 Forbidden`). Use this account to test:
- Browsing, searching, filtering, sorting, and viewing product details (`/`, `/products`, `/category/:slug`, `/products/:id`)
- Managing profile details and changing password (`/profile`)
- Adding, updating, and removing items in the persistent shopping cart
- Saving and removing wishlist items
- Managing shipping addresses, completing checkout (Razorpay test mode or Cash on Delivery), viewing order history, tracking orders, and cancelling eligible orders (`/checkout`, `/orders`, `/orders/:id`)
- Submitting verified-purchase product reviews

#### 2. Demo Administrator Account (`role: admin`)
Staff account granted access to the **Admin Dashboard** (`/admin`) and Django Admin (`/admin/` on the backend port). For dedicated demo use, prefer assigning `role='admin'` (staff access) rather than unrestricted superuser privileges where possible. Use this account to test:
- Viewing dashboard analytics KPIs, 6-month revenue chart, best-selling products, recent orders, and low-stock alerts (`/admin`)
- Creating, editing, deleting, and uploading gallery images for products (`/admin/products`, `/admin/products/new`)
- Managing categories (`/admin/categories`)
- Updating stock quantities and listing availability (`/admin/inventory`)
- Searching, filtering, and updating order statuses through valid lifecycle transitions (`/admin/orders`)
- Monitoring payments (`/admin/payments`), moderating reviews (`/admin/reviews`), and managing customer account status (`/admin/customers`)

### How to Create These Demo Accounts Locally

Activate your backend virtual environment inside `backend/`:

```powershell
cd backend
.\venv\Scripts\Activate.ps1
```

1. **Create the Demo Customer Account** (via the storefront UI at `http://localhost:5173/register`, or via API/shell):

   ```powershell
   # Using the React UI: open http://localhost:5173/register and submit your chosen demo customer details.
   # Or via Django shell:
   python manage.py shell
   ```

   ```python
   from accounts.models import User

   User.objects.create_user(
       username="[DEMO_CUSTOMER_USERNAME]",
       email="[DEMO_CUSTOMER_EMAIL]",
       password="[DEMO_CUSTOMER_PASSWORD]",
       first_name="Demo",
       last_name="Customer",
       role=User.Role.CUSTOMER,
   )
   ```

2. **Create the Demo Administrator Account** (via Django CLI or shell):

   ```powershell
   # Option A — Django interactive prompt (creates a full superuser):
   python manage.py createsuperuser

   # Option B — Django shell (creates a dedicated staff administrator without superuser flag):
   python manage.py shell
   ```

   ```python
   from accounts.models import User

   User.objects.create_user(
       username="[DEMO_ADMIN_USERNAME]",
       email="[DEMO_ADMIN_EMAIL]",
       password="[DEMO_ADMIN_PASSWORD]",
       first_name="Demo",
       last_name="Admin",
       role=User.Role.ADMIN,
       is_staff=True,
   )
   ```

3. **Verify Login** before sharing or testing:
   - Start both servers (`python manage.py runserver` and `npm run dev`).
   - Sign in at `http://localhost:5173/login` with the Customer account and verify `/profile` shows **Customer** and `/admin` shows **Access Restricted**.
   - Sign out, then sign in with the Administrator account and verify `/admin` loads the **Dashboard Overview**.
