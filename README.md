# E-commerce User API

`POST /users` registers a new user (PostgreSQL + Express).

## Run tests locally
1. Start PostgreSQL and create a database: `createdb ecommerce_test`
2. Set `DATABASE_URL` (see `.env.example`)
3. `npm install && npm test`

CI: `.github/workflows/test.yml` runs on every push with a Postgres service container.
