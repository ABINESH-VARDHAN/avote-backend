# AVote Backend

**Node.js · Express · MongoDB · JWT**

---

## Project Structure

```
avote-backend/
├── server.js              ← Entry point
├── .env.example           ← Copy to .env and fill in values
├── config/
│   └── db.js              ← MongoDB connection
├── models/
│   ├── User.js            ← User schema (bcrypt password hashing)
│   └── Note.js            ← Note schema (text index for search)
├── routes/
│   ├── auth.js            ← POST /register, POST /login, GET /me
│   └── notes.js           ← Full CRUD + pin toggle
├── middleware/
│   ├── auth.js            ← JWT protect middleware
│   └── errorHandler.js    ← Central error + 404 handler
└── api.js                 ← Drop into React src/ — frontend API client
```

---

## Quick Start

### 1 · Prerequisites
- Node.js 18+
- MongoDB running locally **or** a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

### 2 · Install
```bash
cd avote-backend
npm install
```

### 3 · Configure environment
```bash
cp .env.example .env
```
Edit `.env`:
```env
MONGO_URI=mongodb://localhost:27017/avote   # or your Atlas URI
JWT_SECRET=your_super_secret_random_string
CLIENT_URL=http://localhost:5173            # your React dev server
```

Generate a strong JWT secret:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 4 · Run
```bash
# Development (auto-restart)
npm run dev

# Production
npm start
```

Server starts on **http://localhost:5000**

---

## API Reference

### Auth

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | ✗ | Create account |
| POST | `/api/auth/login` | ✗ | Sign in |
| GET | `/api/auth/me` | ✓ | Get current user |

**Register / Login request body:**
```json
{ "name": "Ada", "email": "ada@example.com", "password": "secret123" }
```

**Response:**
```json
{
  "token": "eyJhbGci...",
  "user": { "id": "...", "name": "Ada", "email": "ada@example.com" }
}
```

All protected requests need the header:
```
Authorization: Bearer <token>
```

---

### Notes

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/notes` | Get all notes (pinned first) |
| GET | `/api/notes?search=term` | Full-text search |
| GET | `/api/notes?pinned=true` | Pinned notes only |
| GET | `/api/notes/:id` | Get single note |
| POST | `/api/notes` | Create note |
| PUT | `/api/notes/:id` | Update note |
| PATCH | `/api/notes/:id/pin` | Toggle pin |
| DELETE | `/api/notes/:id` | Delete note |
| DELETE | `/api/notes` | Delete ALL notes |

**Note object:**
```json
{
  "_id": "664abc...",
  "title": "My Note",
  "body": "**Bold** and *italic* content",
  "pinned": false,
  "color": null,
  "createdAt": "2025-01-01T10:00:00.000Z",
  "updatedAt": "2025-01-01T10:05:00.000Z"
}
```

---

## Connecting the React Frontend

1. Copy `api.js` into your React project's `src/` folder.
2. Add to your `.env` (Vite project):
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```
3. Replace `localStorage` calls with API calls:

```js
import api from './api';

// Register
const { token, user } = await api.auth.register({ name, email, password });

// Login
const { token, user } = await api.auth.login({ email, password });

// Get all notes
const { notes } = await api.notes.getAll();

// Search
const { notes } = await api.notes.getAll({ search: "biology" });

// Create
const { note } = await api.notes.create({ title: "My Note", body: "Hello!" });

// Update
const { note } = await api.notes.update(id, { title: "Updated" });

// Pin / unpin
const { note } = await api.notes.togglePin(id);

// Delete
await api.notes.delete(id);

// Logout
api.auth.logout();
```

---

## Security Features

- ✅ Passwords hashed with **bcrypt** (cost factor 12)
- ✅ JWT tokens expire in **7 days**
- ✅ All note routes verify **ownership** — users can only see/edit their own notes
- ✅ **Rate limiting** — 20 auth requests / 15 min, 100 API requests / min
- ✅ Input validation with **express-validator**
- ✅ Central error handler — no stack traces leaked in production
- ✅ Password field excluded from all DB queries by default
