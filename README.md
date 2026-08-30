# Full-Stack Product Manager — React + ASP.NET Core Web API + PostgreSQL

A CRUD reference app scaffolded for deployment on AWS EC2 behind IIS:

```
User → React Frontend (IIS, port 80) → .NET Web API (IIS, port 5000) → PostgreSQL
```

## Structure

<img width="817" height="494" alt="Screenshot 2026-08-30 at 3 58 48 PM" src="https://github.com/user-attachments/assets/02921a0c-e307-4e89-aec1-d1028e0f4b54" />


```
backend/ProductApi/       ASP.NET Core 8 Web API (EF Core + Npgsql + Swagger)
frontend/product-ui/      React app (CRA) with an axios API layer
deployment/init-db.sql    PostgreSQL bootstrap script
DEPLOYMENT.md             Step-by-step EC2/IIS deployment runbook
```

## Run locally first

**Backend**
```bash
cd backend/ProductApi
dotnet restore
dotnet ef database update   # applies migrations to your local Postgres
dotnet run                  # http://localhost:5000, Swagger at /swagger
```

**Frontend**
```bash
cd frontend/product-ui
npm install
npm start                   # http://localhost:3000
```

Set a local PostgreSQL connection string in
`backend/ProductApi/appsettings.json` before running.

## Deploying to EC2

Follow `DEPLOYMENT.md` — it covers launching the instance, security group
rules, installing IIS/the .NET Hosting Bundle/PostgreSQL, publishing both
apps, and wiring up IIS bindings so the app is reachable on the EC2 public IP.

## API endpoints (Products)

| Method | Route                          | Description        |
|--------|---------------------------------|---------------------|
| GET    | `/api/products`                | List all            |
| GET    | `/api/products/{id}`           | Get one             |
| POST   | `/api/products`                | Create              |
| PUT    | `/api/products/{id}`           | Full update         |
| PATCH  | `/api/products/{id}/quantity`  | Update quantity only|
| DELETE | `/api/products/{id}`           | Delete              |
