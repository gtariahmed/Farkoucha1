# FARKOUCHA — Frontend (React + Vite + Tailwind CSS)

## Lancer le projet

```bash
cd frontend
npm install
npm run dev
npm run build
```

L'API Express doit aussi être lancée sur le port `5000`. Consultez le
[guide à la racine du projet](../README.md) pour configurer et démarrer les deux.

## Mode simulé / mode API

`.env` :

```
VITE_USE_MOCK=false   # false utilise l'API Express, true utilise localStorage
VITE_API_URL=/api     # proxy Vite -> http://localhost:5000
```

Client sign-in is available at `/connexion`. Administrator sign-in is separate
at `/admin/login` and uses the administrator-only API session.

## Comptes de démonstration (mode simulé uniquement)

| Rôle   | Email                 | Mot de passe |
|--------|-----------------------|--------------|
| Admin  | admin@farkoucha.com   | admin123     |
| Client | ahmed@farkoucha.com   | user1234     |

## Structure

```
src/
  components/   Navbar, Footer, ProductCard, ProductImage (SVG), Modal, Icons…
  layouts/      MainLayout, AccountLayout, AdminLayout
  pages/        Home, Shop, ProductDetail, Cart, Checkout, Login, Register,
                ForgotPassword, Reviews, Contact, InfoPage, AdminLogin
    account/    AccountHome, Orders, OrderDetail, Addresses
    admin/      Dashboard, Products (CRUD), AdminOrders, Customers,
                Categories, SizesColors, Stock, Settings
  context/      Auth, Cart (+ favoris), Toast
  services/     api.js (Axios) + un service par ressource (mock / réel)
  hooks/        useFetch
  utils/        format.js (prix, dates, validations)
  styles/       index.css (Tailwind + quelques composants @apply)
```

## Contrat API attendu par le frontend (étape backend)

- `POST /auth/login`, `POST /auth/register`, `GET /auth/me`, `POST /auth/forgot-password`
- `POST /admin/auth/login`, `POST /admin/auth/refresh`, `POST /admin/auth/logout`, `GET /admin/auth/me`
- `PUT /users/me`, `POST /users/me/addresses`, `DELETE /users/me/addresses/:id`
- `GET /products?category&size&color&maxPrice&sort&search&page&limit` → `{ items, total, pages, page }`
- `GET|POST /products`, `GET|PUT|DELETE /products/:id`
- `POST /orders`, `GET /orders/mine`, `GET /orders/:id`, `GET /orders` (admin), `PUT /orders/:id/status`
- `GET /reviews?sort&page` → `{ items, total, average, count, hasMore }`, `POST /reviews`
- `POST /contact`
- `GET /admin/stats`, `GET /admin/customers`, `GET /meta`, `PUT /admin/meta`, `GET /admin/messages`
