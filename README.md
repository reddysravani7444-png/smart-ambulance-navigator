# Smart Ambulance Navigator

An academic demonstration project with the existing web dashboard and a Node.js,
Express, and MongoDB REST API. The frontend keeps the original map and dashboard
workflow and now signs in to protected management and dispatch actions.

> This is a classroom prototype. It does not contact emergency services and does
> not provide verified live GPS, traffic, or hospital-bed information. Do not use
> it to request real medical assistance.

## 1. Requirements

- Node.js 20.19 through 26
- MongoDB Community Server running locally, or a MongoDB connection string
- Internet access for the Leaflet map and OpenStreetMap tiles

## 2. Configure and run

1. Open the `Smart_Ambulance_Navigator` folder in VS Code.
2. In a terminal, install the project dependencies:

   ```powershell
   npm install
   ```

3. Copy `backend/.env.example` to `backend/.env`.
4. Edit `backend/.env` and set `MONGODB_URI` to your MongoDB connection string.
   For a local MongoDB installation, the example URI is ready to use.
5. Replace `JWT_SECRET` with a private random value that is at least 32
   characters long. Never share or commit your `.env` file.
6. To create the first administrator, set `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
   The password should be strong. The configured administrator is created or
   updated when the server starts. Remove these values after setup if you do not
   want startup to reset that account's password.
7. Start the server:

   ```powershell
   npm start
   ```

8. Open `http://localhost:3000`. Do not use Live Server; Express serves the
   frontend and API on the same origin.

For development with automatic restarts, run `npm run dev`.

On the first database connection, each empty hospital or ambulance collection
is seeded from `backend/data/db.json`. MongoDB then becomes the live data store;
changing the JSON file later does not overwrite existing database records.

## 2.1 Open from another mobile device

The Express server listens on all network interfaces. Connect the phone and
computer to the same Wi-Fi network, then open:

```text
http://10.205.204.91:3000
```

Your local IP may change after reconnecting. Check it with:

```powershell
ipconfig
```

## 3. Deploy to Render

The root `render.yaml` defines a free Node.js web service with `/api/health` as
its health check. Render provides `PORT`; the service uses `npm ci` to install
the lockfile dependencies and `npm start` to launch Express. The frontend and
API are served from the same origin.

1. Put the contents of this folder in a GitHub repository, with `render.yaml`
   and `package.json` at the repository root, and push the branch to deploy.
2. In Render, create a **Blueprint** from that repository and apply the
   `smart-ambulance-navigator` service.
3. When prompted, enter `MONGODB_URI` in Render's environment settings. Use a
   dedicated database name in the connection string and allow the Render
   service to connect through your database provider's network controls.
   Never commit the URI or paste it into source code.
4. Render generates `JWT_SECRET` automatically. Confirm the deploy succeeds,
   then check `https://<your-service>.onrender.com/api/health`.

The app seeds the demo hospitals and ambulances if those collections are empty.
Do not point it at a database containing records you do not want mixed with
this app's data. The free web service can sleep when idle and may take time to
wake. This remains an academic prototype, not a production emergency service.

## 4. Accounts and access

- Use **Sign in / Register** in the page header to create an ambulance-operator
  account or sign in. Public registration cannot create administrator accounts.
- An administrator can manage hospitals and ambulances, dispatch requests, and
  view/complete trips.
- An ambulance operator can manage ambulances, dispatch requests, and
  view/complete trips. Hospital changes are administrator-only.
- Tokens are JWTs stored in this browser's local storage. **Log out** removes
  the token from this browser. Since JWTs are stateless, logging out does not
  revoke an already issued token; use a short `JWT_EXPIRES_IN` for shared
  computers.
- Dashboard counts and map locations are public; patient trip details are only
  included in the dashboard response when signed in.

## 5. REST API

All request and response bodies use JSON. Protected endpoints require:

```http
Authorization: Bearer <token>
```

### Health and dashboard

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Health check |
| GET | `/api/dashboard` | Public | Counts, hospital/ambulance data, recent trips |

### Authentication

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create an ambulance-operator account (`name`, `email`, `password`) |
| POST | `/api/auth/login` | Public | Sign in (`email`, `password`); returns a JWT |
| GET | `/api/auth/me` | Signed in | Read the current user |
| POST | `/api/auth/logout` | Signed in | Return client-side logout instructions |

Passwords must be at least eight characters and are hashed with bcrypt before
being stored.

### Hospitals

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/api/hospitals` | Public | List hospitals |
| GET | `/api/hospitals/:id` | Public | Read one hospital |
| GET | `/api/hospitals/nearest?latitude=...&longitude=...&specialty=...` | Public | Find the nearest active hospital with beds for a specialty (or General) |
| POST | `/api/hospitals` | Admin | Add a hospital |
| PUT | `/api/hospitals/:id` | Admin | Replace hospital information |
| PATCH | `/api/hospitals/:id/beds` | Admin | Set `availableBeds` |
| DELETE | `/api/hospitals/:id` | Admin | Delete a hospital |

Hospital fields: `name`, `address`, `latitude`, `longitude`, `availableBeds`,
`specialties` (an array), `contactNumber`, and `status` (`active` or `inactive`).

### Ambulances

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/api/ambulances` | Public | List ambulances |
| POST | `/api/ambulances` | Admin/operator | Add an ambulance |
| PUT | `/api/ambulances/:id` | Admin/operator | Update ambulance information |
| PATCH | `/api/ambulances/:id/availability` | Admin/operator | Set status to `available` or `maintenance` |
| DELETE | `/api/ambulances/:id` | Admin/operator | Delete an ambulance not on a trip |

Ambulance fields: `ambulanceNumber`, `driverName`, `phoneNumber`, `latitude`,
`longitude`, and `status` (`available`, `on_trip`, or `maintenance`). Dispatch
and trip completion manage `on_trip`; clients may set `available` or
`maintenance` only. The API also accepts older frontend field names such as
`vehicleNo`, `driver`, `lat` and `lng`.

### Emergency requests and dispatch

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/api/emergencies` | Public | Register an emergency request |
| GET | `/api/emergencies` | Admin/operator | List requests |
| GET | `/api/emergencies/:id` | Admin/operator | Read one request |
| GET | `/api/emergencies/suitable-hospitals?latitude=...&longitude=...&specialty=...` | Public | List suitable hospitals nearest-first |
| POST | `/api/emergencies/:id/dispatch` | Admin/operator | Assign the nearest available ambulance and suitable hospital |
| POST | `/api/dispatch` | Admin/operator | Legacy frontend endpoint; creates and dispatches a request in one call |

Emergency fields: `patientName`, `contactNumber`, `patientCondition`,
`requiredSpecialty`, `priority` (`critical`, `high`, `medium`, `low`),
`pickupLocation`, `latitude`, and `longitude`. API validation errors use HTTP
400, missing records use 404, permission failures use 403, and conflicts such
as no available ambulance use 409.

### Trips

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/api/trips` | Admin/operator | List trip records |
| PATCH | `/api/trips/:id/complete` | Admin/operator | Complete a trip and mark its ambulance available |

Dispatch distance and ETA are estimates based on straight-line distance; they
are not live road or traffic estimates.

## 6. Configuration

`backend/.env.example` documents the supported environment variables:

- `PORT`: web server port (default `3000`)
- `MONGODB_URI`: MongoDB connection string
- `JWT_SECRET`: private signing secret, at least 32 characters
- `JWT_EXPIRES_IN`: token lifetime (default `1d`)
- `CORS_ORIGIN`: comma-separated allowed origins
- `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`: optional administrator setup

The API uses Express Validator for request validation and centralized error
handling. `backend/.env` is ignored by Git.
