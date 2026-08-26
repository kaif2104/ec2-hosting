-- Run as the postgres superuser (e.g. `sudo -u postgres psql -f init-db.sql`)

CREATE DATABASE productdb;
CREATE USER productapp WITH ENCRYPTED PASSWORD 'CHANGE_ME';
GRANT ALL PRIVILEGES ON DATABASE productdb TO productapp;

-- Connect to productdb and grant schema rights (PG15+ requires this explicitly)
\c productdb
GRANT ALL ON SCHEMA public TO productapp;

-- Table itself is created automatically by `dotnet ef database update`
-- (see Program.cs -> db.Database.Migrate() which runs this on API startup).
