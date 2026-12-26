# Velora — Dynamic E-Commerce & Restaurant Ordering Platform

A complete, zero-setup full-stack marketplace combining **Product Shopping** and **Restaurant Food Ordering**, built with **React.js (Vite)**, **Node.js + Express.js**, and a **persistent server-side JSON file database (`backend/data/database.json`)**.

No MySQL, MongoDB, Python, Django, or Firebase required — run both servers immediately!

---

## Quick Start (2 Terminals)

**Terminal 1 — Backend (Express API on port `5000`):**
```powershell
cd backend
npm install
npm run dev
```

**Terminal 2 — Frontend (React + Vite on port `5173`):**
```powershell
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser!
*(Admin portal: **`http://localhost:5173/admin/login`**)*

---

## Authentication & Admin Access

| Role | Login Page | Auth Method |
| --- | --- | --- |
| **Admin** | `/admin/login` | Local Express JWT + `bcryptjs` hash from `backend/.env` (`ADMIN_EMAIL` / `ADMIN_PASSWORD`) |
| **Customer** | `/login` | Local Express JWT + `database.json` (demo: `maya@example.com` / `Customer@123`) |

### Backend Admin Configuration (`backend/.env`)
```env
PORT=5000
JWT_SECRET=GENERATE_A_LONG_RANDOM_SECRET
ADMIN_EMAIL=your-admin@example.com
ADMIN_PASSWORD=YOUR_STRONG_PASSWORD
```
The backend hashes `ADMIN_PASSWORD` with `bcrypt` before verifying credentials (or you can supply `ADMIN_PASSWORD_HASH` directly) and never exposes these variables to the React frontend. Admin logout revokes the JWT `jti` on the server.

---

## Project Structure

```text
ecommerce/
├── frontend/                  # React.js + Vite (port 5173, purple & blue light theme)
│   ├── src/
│   │   ├── components/        # Navbar, Footer, Cards, Badges, Modals, Skeletons
│   │   ├── pages/             # Home, Products, Product Details, Restaurants, Menu, Cart, Checkout, Orders, Profile, Auth
│   │   ├── admin/             # Admin Dashboard, Products, Restaurants, Food Menu, Orders, Users
│   │   ├── layouts/           # MainLayout, AdminLayout
│   │   ├── context/           # AuthContext, CartContext, ToastContext
│   │   ├── services/          # Axios client (JWT interceptor)
│   │   ├── hooks/             # useDebounce
│   │   ├── routes/            # AppRoutes.jsx
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
├── backend/                   # Node.js + Express.js REST API (port 5000)
│   ├── routes/                # auth, products, restaurants, food, cart, orders, admin
│   ├── controllers/           # All business logic & validation
│   ├── middleware/            # JWT auth, admin role guard, Multer uploads, error handler
│   ├── models/                # Response formatters
│   ├── services/              # Cart calculator
│   ├── data/
│   │   ├── db.js              # Atomic fs JSON storage with write lock
│   │   ├── seedData.js        # Auto-seeds on first startup
│   │   └── database.json      # Persistent server-side database
│   ├── uploads/               # Multer uploaded + 47 preloaded catalog images
│   ├── app.js
│   ├── server.js
│   └── package.json
└── README.md
```

---

## REST API Overview

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET/PATCH /api/auth/profile`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `POST /api/auth/change-password`, `GET/POST/DELETE /api/auth/addresses`
- **Storefront**: `GET /api/health`, `GET /api/home`, `GET /api/search?q=`
- **Products**: `GET/POST/DELETE /api/products/categories`, `GET /api/products`, `GET /api/products/:id`, `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id`
- **Restaurants**: `GET /api/restaurants`, `GET /api/restaurants/:id`, `GET /api/restaurants/:id/menu`, `POST /api/restaurants`, `PUT /api/restaurants/:id`, `DELETE /api/restaurants/:id`
- **Food**: `GET/POST/DELETE /api/food/categories`, `GET /api/food`, `GET /api/food/:id`, `POST /api/food`, `PUT /api/food/:id`, `DELETE /api/food/:id`
- **Cart**: `GET /api/cart`, `POST /api/cart/add`, `PUT /api/cart/update`, `PUT /api/cart/update/:id`, `DELETE /api/cart/remove/:id`, `DELETE /api/cart/clear`
- **Orders (COD)**: `POST /api/orders`, `GET /api/orders`, `GET /api/orders/:id`, `POST /api/orders/:id/cancel`
- **Admin**: `GET /api/admin/dashboard`, `GET /api/admin/users`, `GET/PUT /api/admin/users/:id`, `GET /api/admin/orders`, `PUT /api/admin/orders/:id/status`

---

## Key Features

- **Server-side JSON database** (`database.json`) with sequential write queue + atomic temp-file rename (`fs.renameSync`) to prevent corruption.
- **Secure auth**: `bcryptjs` password hashing, JWT authentication, logout token revocation, protected user & admin routes.
- **Smart cart**: Supports both retail products and food items, while strictly preventing food items from different restaurants from being mixed in one order (`DIFFERENT_RESTAURANT` conflict modal).
- **Cash on Delivery orders**: Server-side price/delivery recalculation, atomic stock deduction, unique order IDs (`VLR-YYYYMMDD-XXXXXX`), order history, tracking timeline, and stock restoration on cancellation.
- **Full Admin Panel**: Live dashboard stats, Product/Category/Restaurant/Food CRUD with Multer image uploads, Order status management & filtering, and User account activation/deactivation.
