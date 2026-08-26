# Deployment Runbook — React + ASP.NET Core Web API + PostgreSQL on EC2/IIS

This walks through turning the code in `backend/` and `frontend/` into a live
deployment on a Windows EC2 instance, and collecting the deliverables the
assignment asks for (public URLs, Swagger, screenshots).

You'll need an AWS account with permission to launch EC2 instances and edit
security groups — I can't provision or log into your AWS account for you, so
this is written as a runbook you execute yourself.

---

## 1. Launch the EC2 instance

1. EC2 → Launch Instance.
2. AMI: **Windows Server 2022 Base**.
3. Instance type: `t3.medium` or larger (t2.micro will struggle with IIS + Postgres + builds).
4. Key pair: create/download a `.pem`/`.ppk` for RDP access.
5. **Security Group** — add inbound rules:
   | Type   | Port | Source        | Purpose                    |
   |--------|------|----------------|-----------------------------|
   | RDP    | 3389 | Your IP only   | Remote desktop admin        |
   | HTTP   | 80   | 0.0.0.0/0      | React frontend (IIS)        |
   | Custom TCP | 5000 | 0.0.0.0/0  | .NET Web API + Swagger       |
   | PostgreSQL | 5432 | Your IP / SG only | Only if connecting remotely; keep closed to 0.0.0.0/0 |
6. Launch, then note the **Public IPv4 address** — this is your EC2 public IP deliverable.
7. Allocate an Elastic IP if you want the address to survive reboots.

Connect via RDP using "Get Windows password" + your `.pem`.

---

## 2. Install prerequisites on the instance

Inside the RDP session:

- **IIS**: Server Manager → Add Roles and Features → Web Server (IIS) role,
  include "Static Content", "Default Document", "Application Request Routing"
  is not needed for this setup (Kestrel is proxied through the ASP.NET Core Module instead).
- **URL Rewrite Module** for IIS: download from
  `https://www.iis.net/downloads/microsoft/url-rewrite` (needed for React SPA routing).
- **.NET 8 Hosting Bundle** (includes ASP.NET Core Module V2 for IIS):
  `https://dotnet.microsoft.com/download/dotnet/8.0` → "Hosting Bundle". Restart IIS after install (`iisreset`).
- **.NET 8 SDK** (if you'll build on the box) or build locally and just copy the publish output.
- **PostgreSQL 15/16**: download the Windows installer from postgresql.org, install with a superuser password you'll remember.
- **Node.js LTS** (only needed if building the React app on the instance; otherwise build locally and upload the `build/` folder).
- **Git** (to clone your repo onto the instance).

---

## 3. Set up PostgreSQL

Open **SQL Shell (psql)** or pgAdmin and run `deployment/init-db.sql`
(edit the password first):

```sql
CREATE DATABASE productdb;
CREATE USER productapp WITH ENCRYPTED PASSWORD 'CHANGE_ME';
GRANT ALL PRIVILEGES ON DATABASE productdb TO productapp;
\c productdb
GRANT ALL ON SCHEMA public TO productapp;
```

Keep PostgreSQL listening on `localhost` only (default) unless you specifically
need remote DB access — the API and DB live on the same box, so no need to
expose 5432 publicly. That's your **database configuration** deliverable:
Host=localhost, Port=5432, Database=productdb, User=productapp.

---

## 4. Publish and deploy the backend (.NET Web API)

On your dev machine (or on the instance if SDK installed):

```bash
cd backend/ProductApi
dotnet publish -c Release -o ./publish
```

Edit `publish/appsettings.Production.json` (or set as environment variables
on the instance — Server → System Properties → Environment Variables — which
is safer than committing real secrets):

```
ConnectionStrings__DefaultConnection = Host=localhost;Port=5432;Database=productdb;Username=productapp;Password=CHANGE_ME
AllowedOrigins__0 = http://YOUR_EC2_PUBLIC_IP
```

Copy the whole `publish/` folder to the instance, e.g. `C:\inetpub\ProductApi`.

In **IIS Manager**:
1. Right-click "Sites" → Add Website.
   - Site name: `ProductApi`
   - Physical path: `C:\inetpub\ProductApi`
   - Binding: Type `http`, Port `5000`, IP "All Unassigned"
2. Application pool: set **.NET CLR version = No Managed Code** (Kestrel handles the runtime; IIS just proxies via the ASP.NET Core Module).
3. Start the site. Visit `http://YOUR_EC2_PUBLIC_IP:5000/health` — should return `{"status":"healthy",...}`.
4. **Swagger URL**: `http://YOUR_EC2_PUBLIC_IP:5000/swagger` — this is your Swagger deliverable.

EF Core migrations run automatically on startup (`db.Database.Migrate()` in
`Program.cs`), so the `products` table is created the first time the API boots
against a fresh database. If you haven't generated migrations yet, run this
once locally before publishing:

```bash
dotnet tool install --global dotnet-ef
dotnet ef migrations add InitialCreate
```

Then re-publish so the `Migrations` folder is included in the output.

---

## 5. Build and deploy the frontend (React)

On your dev machine, set the real API URL first:

```
# frontend/product-ui/.env.production
REACT_APP_API_URL=http://YOUR_EC2_PUBLIC_IP:5000/api
```

Then build:

```bash
cd frontend/product-ui
npm install
npm run build
```

Copy `web.config` (already provided) into the `build/` folder, then copy the
whole `build/` folder to the instance, e.g. `C:\inetpub\wwwroot\product-ui`.

In IIS Manager, either reuse the **Default Web Site** (binding port 80,
physical path → `C:\inetpub\wwwroot\product-ui`) or add a new site bound to
port 80. Start/restart it.

Visit `http://YOUR_EC2_PUBLIC_IP` — this is your **live frontend URL**
deliverable. Navigate between routes to confirm React Router's client-side
routing works (the `web.config` rewrite rule handles refreshes on deep links).

---

## 6. Verify the full chain

1. Open `http://YOUR_EC2_PUBLIC_IP/health`-equivalent check: load the frontend, add a product through the form.
2. Confirm it appears in the table (GET), edit it (PUT), delete it (DELETE).
3. In `http://YOUR_EC2_PUBLIC_IP:5000/swagger`, expand each endpoint and use
   "Try it out" for GET `/api/products`, POST, PUT `/api/products/{id}`, PATCH
   `/api/products/{id}/quantity`, and DELETE — confirm status codes 200/201/204/404.
4. On the instance, open pgAdmin or `psql -U productapp -d productdb -c "select * from products;"`
   to confirm rows are actually landing in PostgreSQL.

---

## 7. Screenshots to capture (for your submission)

- React app in a browser hitting the public IP, with a few products listed.
- IIS Manager showing both sites (ProductApi on 5000, product-ui on 80) in "Started" state, plus the bindings dialog.
- Swagger UI at `/swagger` with an expanded, successfully executed request (response body + 200 status visible).
- psql or pgAdmin showing the `products` table with rows.
- EC2 console showing the instance "running" with its public IP visible.

---

## 8. Push to GitHub

```bash
cd fullstack-aws-deploy
git init
git add .
git commit -m "Full-stack React + .NET + PostgreSQL app for EC2/IIS deployment"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

Make sure `appsettings.Production.json` and `.env.production` in the repo
contain placeholders, not your real DB password — set the real values as
Windows environment variables or edit them only on the instance, not in git.

---

## Notes / production hardening (optional but worth mentioning in your submission)

- Put a real domain + TLS (via IIS + a certificate, or an ALB in front of EC2) instead of raw HTTP on a public IP.
- Gate `/swagger` behind auth or disable it in production once grading is done.
- Move secrets to AWS Secrets Manager or Parameter Store instead of appsettings files.
- Restrict the RDP and Postgres security group rules to your IP only, not 0.0.0.0/0.
