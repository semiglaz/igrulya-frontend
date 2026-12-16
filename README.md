# ИГРУЛЯ — Frontend

Web application for the ИГРУЛЯ online store, including the customer-facing storefront and administration interface.

[Backend repository](https://github.com/semiglaz/igrulya-backend) · [GitHub profile](https://github.com/semiglaz)

## Overview

The frontend is built with **Next.js 15**, **React 19** and **TypeScript**.

The application contains customer-facing routes for the store and a separate administration area. Host-based routing in the Next.js middleware maps the configured admin hostname to the admin interface while allowing API and Next.js asset routes to pass through.

The repository includes UI and API client modules for the storefront and administration workflows.

## Tech stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 15 |
| UI | React 19 |
| Language | TypeScript |
| Linting | ESLint 9 |
| Package manager | npm |
| Containerization | Docker |
| Deployment configuration | Amvera |

## Application areas

The current source tree includes customer-facing pages and components for:

- Product catalog and product details
- Shopping cart and checkout
- Customer account
- Product reviews
- Pickup point maps

The administration interface includes components for managing catalog, orders, customers, staff, stock, finance, loyalty, promo codes, refunds and reviews.

## Project structure

```text
.
├── app/
│   ├── (store)/         # Customer-facing storefront routes
│   ├── admin/           # Administration routes
│   ├── api/             # Next.js route handlers
│   └── layout.tsx       # Root layout and metadata
├── components/          # Storefront and admin UI components
├── lib/
│   ├── api.ts           # Storefront API client
│   ├── admin-api.ts     # Admin API client
│   ├── runtime-config.ts
│   └── types.ts
├── public/              # Static assets
├── middleware.ts        # Host-based admin routing
├── Dockerfile
├── amvera.yaml
└── package.json
```

## Local development

Requirements: Node.js 20+ and npm.

1. Clone the repository:

   ```bash
   git clone https://github.com/semiglaz/igrulya-frontend.git
   cd igrulya-frontend
   ```

2. Install dependencies:

   ```bash
   npm ci
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000).

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server on port 3000 |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server on port 3000 |
| `npm run lint` | Run ESLint |

## Docker

Build and run the production container:

```bash
docker build -t igrulya-frontend .
docker run --rm -p 3000:3000 igrulya-frontend
```

The Docker build installs locked dependencies with `npm ci`, creates a production build and starts Next.js on port `3000`.

## Runtime configuration

The application loads public store settings from the `/api/store-config` endpoint. The runtime configuration includes store contact details, social links, map configuration and API availability.

The admin hostname is configurable through `ADMIN_HOST`; the current middleware default is `admin.igrulyashop.ru`.

Do not commit private credentials, API tokens or production environment files.

## Development notes

- Keep dependency changes reflected in both `package.json` and `package-lock.json`.
- Run `npm run lint` and `npm run build` before merging.
- Keep API contracts aligned with the [backend repository](https://github.com/semiglaz/igrulya-backend).
- Avoid putting secrets in client-side runtime configuration.

---

Maintained as part of the ИГРУЛЯ project.
