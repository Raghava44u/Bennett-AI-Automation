# SoAI Dashboard — Full Stack Setup Guide
## Bennett University | School of Artificial Intelligence

---

## Project Structure

```
soai-dashboard/
├── index.html          ← Frontend (unchanged)
├── styles.css          ← Frontend styles (unchanged)
├── script.js           ← ⬅ REPLACE with the new script.js from this package
└── server/
    ├── server.js               ← Express entry point
    ├── package.json
    ├── .env                    ← ⬅ Add your real keys here
    ├── config/
    │   └── db.js               ← MySQL pool
    ├── controllers/
    │   ├── postsController.js  ← CRUD logic
    │   └── generateController.js ← AI + image generation
    ├── services/
    │   ├── aiService.js        ← Gemini → OpenAI → Grok fallback
    │   └── imageService.js     ← Stability AI / DALL-E
    ├── routes/
    │   ├── posts.js
    │   └── generate.js
    ├── middleware/
    │   └── errorHandler.js
    └── db/
        ├── migrate.js          ← Creates posts table
        └── seed.js             ← Inserts sample data
```

---

## Step 1 — Connect Railway MySQL

1. Go to [railway.app](https://railway.app) → New Project → Add MySQL
2. Click the MySQL service → **Connect** tab
3. Copy these values into `server/.env`:

```
DB_HOST=<MySQL Host from Railway>
DB_PORT=3306
DB_USER=<MySQL User>
DB_PASSWORD=<MySQL Password>
DB_NAME=railway
```

Railway also gives you a `DATABASE_URL` — you can use that instead if you prefer a URL-based setup.

---

## Step 2 — Add API Keys to .env

Open `server/.env` and fill in your real keys:

```env
PORT=3001
NODE_ENV=development

# Railway MySQL
DB_HOST=containers-us-west-xxx.railway.app
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=railway

# AI (at least one required)
GEMINI_API_KEY=AIza...
OPENAI_API_KEY=sk-...
GROK_API_KEY=xai-...

# Image generation
IMAGE_PROVIDER=stability       # or: openai-dalle
IMAGE_API_KEY=sk-...

# CORS (add your frontend URL)
ALLOWED_ORIGINS=http://127.0.0.1:5500,http://localhost:5500
```

**Getting API Keys:**
- Gemini: https://aistudio.google.com/app/apikey
- OpenAI: https://platform.openai.com/api-keys
- Grok: https://console.x.ai
- Stability AI: https://platform.stability.ai/account/keys

---

## Step 3 — Install & Run Backend

```bash
cd server
npm install
node db/migrate.js   # creates the posts table
node db/seed.js      # (optional) inserts 6 sample posts
npm start            # starts on http://localhost:3001
```

For development with auto-restart:
```bash
npm run dev
```

---

## Step 4 — Run Frontend

Open `index.html` with Live Server (VS Code extension) or any static server:

```bash
# Option A: VS Code Live Server → right-click index.html → Open with Live Server
# Option B: Python
python3 -m http.server 5500
# Option C: Node
npx serve . -p 5500
```

Then open: http://localhost:5500

The frontend connects to the backend at `http://localhost:3001/api` automatically.

---

## SQL: Create Table Manually

If you prefer to run the SQL directly in Railway's query runner:

```sql
CREATE TABLE IF NOT EXISTS posts (
  id                INT          AUTO_INCREMENT PRIMARY KEY,
  title             TEXT         NOT NULL,
  platform          VARCHAR(50)  NOT NULL DEFAULT 'Instagram',
  pillar            VARCHAR(100) NOT NULL DEFAULT 'Education',
  status            VARCHAR(50)  NOT NULL DEFAULT 'Draft',
  date              DATE,
  instagram_caption TEXT,
  linkedin_caption  TEXT,
  hashtags          TEXT,
  cta               TEXT,
  image_url         TEXT,
  tone              VARCHAR(50)  DEFAULT 'Professional',
  created_at        TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_status   (status),
  INDEX idx_platform (platform),
  INDEX idx_pillar   (pillar),
  INDEX idx_date     (date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## API Reference

| Method | Endpoint               | Description                  |
|--------|------------------------|------------------------------|
| GET    | /health                | Server health check          |
| GET    | /api/posts             | Get all posts (with filters) |
| GET    | /api/posts/stats       | Dashboard stats              |
| GET    | /api/posts/:id         | Single post                  |
| POST   | /api/posts             | Create post                  |
| PUT    | /api/posts/:id         | Update post / status         |
| DELETE | /api/posts/:id         | Delete post                  |
| POST   | /api/generate          | AI caption generation        |
| POST   | /api/generate-image    | AI image generation          |

**Filter posts:** `GET /api/posts?platform=Instagram&pillar=Education&status=Ready`

**Generate captions:**
```json
POST /api/generate
{
  "topic": "AI in healthcare",
  "platform": "Both",
  "pillar": "Education",
  "tone": "Professional"
}
```

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| `Cannot reach backend` | Check that `npm start` is running on port 3001 |
| `MySQL connection failed` | Verify DB_* vars in .env match Railway credentials |
| `All AI providers failed` | Add at least one real API key to .env |
| CORS error in browser | Add your frontend URL to `ALLOWED_ORIGINS` in .env |
| Posts not saving | Run `node db/migrate.js` to create the table |
