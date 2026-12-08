# PulseWorks AI

## Requirements
- Node.js (LTS)
- MongoDB Community Server running locally, or a MongoDB Atlas connection string

## 1. Start MongoDB
For local MongoDB, make sure the MongoDB service is running. The backend connects by default to:

`mongodb://127.0.0.1:27017/pulseworks`

The database and collections are created automatically when the first records are saved.

For MongoDB Atlas, set `MONGO_URI` in your terminal before starting the backend. Do not commit your Atlas password or connection string to Git.

## 2. Start the backend
Open a terminal:

```bash
cd backend
npm install
npm run dev
```

Set `MONGO_URL` and `JWT_SECRET` in `backend/.env` before starting the server.
Socket.IO accepts the Vite development origin `http://localhost:5173` by default;
set `FRONTEND_URL` in `backend/.env` if the frontend uses a different origin.
You should see `MongoDB connected to database: pulseworks` and the API at `http://localhost:3000`.

## 3. Start the frontend
Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite.

## API routes
- `GET/POST /api/tasks`
- `GET/PUT/DELETE /api/tasks/:id`
- `POST /api/uploads/image` (authenticated, multipart image upload)
- `POST /api/ai/analyse/:taskId` (authenticated, summarizes the task description; requires `GEMINI_API_KEY` in `backend/.env`)
- `GET/POST /api/users`
- `GET/PUT/DELETE /api/users/:id`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/health`

## Database collections
- `users`: user profiles and hashed login passwords
- `tasks`: task records, including optional Cloudinary image metadata

## Cloudinary setup
The backend `.env` file uses these Cloudinary variables:

```text
CLOUDINARY_CLOUD_NAME=<your-cloudinary-cloud-name>
CLOUDINARY_API_KEY=<your-cloudinary-api-key>
CLOUDINARY_API_SECRET=<your-cloudinary-api-secret>
```

Keep `CLOUDINARY_API_SECRET` only in `backend/.env`; never add it to frontend environment variables or source files.

The code uses Promise `.then()` and `.catch()` for asynchronous operations. No `async`, `await`, or `.finally()` is used in the updated database and authentication flows.
