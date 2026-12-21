# FARKOUCHA

## Local development

Requirements: Node.js/npm and a reachable MongoDB instance.

1. Configure the backend environment:

   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```

   Set `MONGO_URI` to your MongoDB connection string and replace the client JWT
   secrets with long, unique values. Set `JWT_ADMIN_ACCESS_SECRET` and
   `JWT_ADMIN_REFRESH_SECRET` to separate, long, unique values for administrator
   sessions. Optional Cloudinary and SMTP settings can remain blank for local
   development.

   To create an admin account for the real API, set `ADMIN_EMAIL` and
   `ADMIN_PASSWORD` in `backend\.env`, then run this once from `backend`:

   ```powershell
   npm run create-admin
   ```

   The command refuses to create a second administrator. Remove
   `ADMIN_PASSWORD` from the environment file after it succeeds.

2. In one terminal, install and start the backend:

   ```powershell
   cd backend
   npm install
   npm run dev
   ```

3. In a second terminal, install and start the frontend:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

Open `http://localhost:5173`. Client sign-in is at `/connexion`; the separate
administrator sign-in is at `/admin/login` and uses `/api/admin/auth/login`
with its own access token and refresh cookie. The Vite development server proxies `/api` and
`/uploads` to the Express server at `http://localhost:5000`. The frontend uses
the real API by default; set `VITE_USE_MOCK=true` in `frontend\.env` to switch
back to the local demo data. Restart Vite after changing frontend environment
variables.

Check `http://localhost:5000/api/health` to verify the API is running.
