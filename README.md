# CareerTrack

CareerTrack is a full-stack job application tracker for students and early-career professionals. It helps users organize applications, track interview stages, schedule reminders, maintain a profile and resume, and understand progress through live analytics.

**Live demo:** Add your deployed application URL here  
**GitHub repository:** https://github.com/24ad074-afk/careertrack

## Features

- Register and sign in with email and password
- One-click demo account with populated sample data
- Create, view, edit and delete job applications
- Track application stages: Wishlist, Applied, Assessment, Interview, Offer and Rejected
- Add, update and delete interviews linked to applications
- Create interviews with dates, times, rounds, interviewer names and preparation notes
- Create and complete interview, follow-up, deadline and general reminders
- View dashboard KPIs, status distributions and monthly application activity
- View interview and offer conversion analytics
- Update profile details and target role
- Upload, download and delete a resume (PDF or image; 2 MB maximum)
- Protected routes and JWT-authenticated APIs
- Responsive React interface with loading, empty and error states

## Technologies Used

### MERN stack

- **MongoDB** - Optional primary database, accessed through Mongoose
- **Express.js** - REST API framework
- **React 19** - Frontend application
- **Node.js** - Server runtime

### Additional tools

- TypeScript
- Vite
- React Router
- Axios
- Tailwind CSS
- Recharts
- JSON Web Tokens
- bcryptjs
- express-validator
- Multer
- Lucide React and React Icons

## Application Architecture

```text
careertrack/
├── src/                    # React frontend
│   ├── components/         # Shared UI and protected-route components
│   ├── context/            # Authentication and toast state
│   ├── layouts/            # Application shell
│   ├── pages/              # Landing, auth and feature pages
│   ├── services/           # Axios API client
│   ├── types/              # Shared frontend types
│   └── utils/              # Formatting helpers
├── server/
│   ├── config/             # MongoDB connection and storage selection
│   ├── controllers/        # Request workflow and response logic
│   ├── middleware/         # JWT authentication and error handling
│   ├── models/             # Mongoose schemas
│   ├── routes/             # Express API route definitions
│   ├── services/           # MongoDB/local JSON data access
│   └── utils/              # Shared validation helpers
├── data/                   # Local JSON fallback data
└── server.ts               # Express and Vite server entry point
```

The frontend sends requests to `/api`. Protected endpoints require a bearer JWT returned during registration, login or demo login. The backend uses Mongoose when `MONGODB_URI` is configured and available. If MongoDB is not configured or cannot be reached, CareerTrack uses a persistent local JSON store at `data/careertrack.json`, allowing the application to run for local development and demonstration.

## Prerequisites

- Node.js 18 or later
- npm
- MongoDB Atlas or a local MongoDB instance (recommended for the required MERN setup)
- Code0 VS Code Extension: https://marketplace.visualstudio.com/items?itemName=frigga.code0

## Setup and Installation

1. Clone the repository:

   ```bash
   git clone <YOUR_REPOSITORY_URL>
   cd careertrack
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a local environment file:

   ```bash
   cp .env.example .env
   ```

   On Windows Command Prompt, use:

   ```bat
   copy .env.example .env
   ```

4. Configure `.env`:

   ```env
   MONGODB_URI=mongodb://127.0.0.1:27017/careertrack
   JWT_SECRET=replace_with_a_long_random_secret
   PORT=3000
   ```

   `MONGODB_URI` is optional for local fallback mode. `JWT_SECRET` should be set to a stable, private value in deployed environments.

## Run the Application

Start the development server:

```bash
npm run dev
```

Open `http://localhost:3000`.

Use **Try Demo** on the landing page for a populated sample account, or create a normal account through the registration page.

For a production build:

```bash
npm run build
npm start
```

Set `NODE_ENV=production` when starting the server on a host that does not set it automatically.

## API Overview

| Resource | Main endpoints |
|---|---|
| Authentication | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/demo`, `GET /api/auth/me` |
| Applications | `GET/POST /api/applications`, `GET/PUT/DELETE /api/applications/:id` |
| Interviews | `GET/POST /api/interviews`, `PUT/DELETE /api/interviews/:id` |
| Reminders | `GET/POST /api/reminders`, `PUT/DELETE /api/reminders/:id` |
| Analytics | `GET /api/analytics/dashboard`, `GET /api/analytics/applications` |
| Profile | `GET/PUT /api/profile`, resume and password routes |

The API health check is available at `GET /api/health`.

## Validation and Error Handling

- Express-validator validates authentication and CRUD request fields
- Mongoose schemas enforce required values, enums and field limits
- bcryptjs hashes passwords before storage
- Protected endpoints verify JWTs and confirm the user exists
- The frontend displays API errors, loading states and retry controls
- Ownership checks prevent users from reading or modifying another user's records
- Application deletion removes linked interviews
- Resume uploads are limited to 2 MB

## Testing

Before submission, verify the major workflows:

1. **Authentication**
   - Register with valid and invalid data
   - Log in and log out
   - Open protected pages only after authentication

2. **Applications**
   - Create an application
   - Verify it appears on Applications and Dashboard
   - Edit its status and details
   - Delete it and confirm linked interviews are removed

3. **Interviews**
   - Schedule an interview for an existing application
   - Change interview status
   - Delete the interview

4. **Reminders**
   - Create, complete and delete reminders

5. **Analytics and profile**
   - Confirm dashboard and analytics totals reflect application data
   - Update profile fields
   - Upload, download and delete a resume

Run the available static code check:

```bash
npm run lint
npm run build
```

Validate the health endpoint while the server is running:

```bash
curl http://localhost:3000/api/health
```

## Screenshots

### Landing Page

![CareerTrack landing page](screenshots/landing.png)

### Dashboard

![CareerTrack dashboard with pipeline metrics and recent applications](screenshots/dashboard.png)

### Application Analytics

![CareerTrack application conversion and trend analytics](screenshots/analytics.png)

## AI Development Experience - Code0

Code0 was used as a VS Code development assistant for project understanding, implementation and verification across the CareerTrack codebase.

### 3-5 documented development activities

1. **Application structure and feature understanding**
   - Used Code0 to identify the React page structure, Express routes and shared data models.
   - Independently verified imports and route declarations against `src/App.tsx` and `server.ts`.
   - Final outcome: a clear separation of frontend pages, API routes, controllers and Mongoose/local JSON data access.

2. **MongoDB and fallback data integration**
   - Used Code0 to review Mongoose configuration and storage abstraction options.
   - Independently tested MongoDB connection behavior and confirmed the JSON fallback in `data/careertrack.json`.
   - Final outcome: the application can run with MongoDB or persist locally when MongoDB is unavailable.

3. **API and validation development**
   - Used Code0 to inspect Express controllers, validation middleware and authentication requirements.
   - Independently checked route methods, JWT bearer handling, ownership checks and HTTP responses.
   - Final outcome: protected CRUD APIs with request validation and centralized error responses.

4. **Frontend workflow implementation**
   - Used Code0 to locate relevant React pages and API service usage.
   - Independently verified navigation, form submissions and loading/error states in the browser.
   - Final outcome: user workflows for applications, interviews, reminders, analytics and profile are connected to the backend.

5. **README and submission documentation**
   - Used Code0 to summarize the implemented technologies and project structure.
   - Independently confirmed setup commands, environment variables and feature claims against the source code.
   - Final outcome: this README documents the implementation, setup, testing and known limitations.

Code0 suggested or helped organize development tasks; all final code, configuration, behavior and documentation claims were reviewed and validated independently.

## Known Limitations

- MongoDB integration is optional in the current runtime; if `MONGODB_URI` is missing or the database is unreachable, the app automatically uses JSON file storage.
- JWT secrets are generated at runtime when `JWT_SECRET` is not set, so sessions expire after a server restart. Set `JWT_SECRET` for stable multi-server deployments.
- The local JSON store is not intended for concurrent production traffic.
- Resume metadata is stored by the backend; production resume storage should use object storage or another durable file service.
- No automated test suite is included in the current repository.
- Email notifications and calendar integrations are not implemented.
- Demo data is generated dynamically and may not look identical across dates.

## Deployment Notes

1. Set `MONGODB_URI` to an accessible MongoDB database.
2. Set a strong, persistent `JWT_SECRET`.
3. Set `PORT` if the hosting platform requires one.
4. Run `npm run build`.
5. Start the application with `npm start` or `npx tsx server.ts`.
6. Keep the Express server and React build on the same origin.
