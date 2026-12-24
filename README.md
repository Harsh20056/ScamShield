# 🛡️ ScamShield AI

ScamShield AI checks job offers, messages, links, screenshots and PDFs for the warning signs of a scam. It gives a verdict, quotes the words that caused it and suggests what to do next.

Built with the MERN stack and Google Gemini.

**Live demo:** https://vexite-hack-innovate-scam-shield.vercel.app/

## Features

- **Text, links and files**: paste a message or link, or upload a PDF, PNG, JPG or WEBP (up to 10 MB).
- **Two separate checks**: Gemini reads the content, and fixed rules in the code look for known scam patterns.
- **Clear reasons**: each result explains the verdict and quotes the warning signs found.
- **Honest answers**: it says "Not enough information" when it cannot tell.
- **Scan history**: your last 30 scans, saved only in your browser, with search, filter and CSV export.
- **Scam guide**: common recruitment scams and how to spot them.

## How the verdict is decided

1. Gemini lists the warning signs and positive signs it sees, each with a quote.
2. Fixed rules check the same text for things like fees, OTP requests and lookalike links. Text read from screenshots and PDFs goes through the same rules.
3. The code, not the AI, combines both into a verdict.

| Verdict | Score | When |
|---|---|---|
| Scam / High risk | 51-100 | A strong warning sign with proof in the text, or several signs together |
| Suspicious | 21-50 | Any other warning sign, even just one |
| No warning signs | 0-20 | No warning signs, and at least two positive signs found in the text |
| Not enough information | None | No warning signs, but too little to confirm it is genuine |

Reassuring text never cancels a warning sign. If Gemini is unavailable, no verdict is given.

### Limits

- No tool catches every scam. Always confirm an offer through the company's official website.
- Links are checked as text only. The site does not open them or look up the domain's age.
- The fixed rules mostly understand English. Other languages rely on Gemini.

## Tech stack

- **Frontend**: React 19, Vite, Tailwind CSS 4, Axios, Lucide React
- **Backend**: Node.js, Express 4, Mongoose, Google GenAI SDK, Helmet, express-rate-limit, express-fileupload
- **Database**: MongoDB
- **Hosting**: Vercel (frontend) and Render (backend)

## Getting started

### You need

- Node.js 20.19 or newer
- MongoDB (local or Atlas)
- A Google Gemini API key

### Install

```bash
git clone https://github.com/Harsh20056/VEXITE-HACK-INNOVATE-ScamShield.git
cd VEXITE-HACK-INNOVATE-ScamShield
```

**Backend**

```bash
cd Backend
npm install
```

Create `Backend/.env`:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/scamshield
GEMINI_API_KEY=your_gemini_api_key_here
```

**Frontend**

```bash
cd ../Frontend
npm install
```

Create `Frontend/.env`:

```env
VITE_BACKEND_URL=http://localhost:5000
```

### Run

Start MongoDB if it is local, then run each of these in its own terminal:

```bash
cd Backend
npm run dev
```

```bash
cd Frontend
npm run dev
```

Open http://localhost:5173.

## Backend settings

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `MONGO_URI` | Yes | | MongoDB connection string |
| `GEMINI_API_KEY` | Yes | | Google Gemini API key |
| `PORT` | No | `5000` | Server port |
| `ALLOWED_ORIGINS` | No | Live site and `http://localhost:5173` | Comma-separated sites allowed to call the API |
| `TRUST_PROXY_HOPS` | No | `1` | Number of proxies in front of the server |
| `SCANS_PER_15_MIN` | No | `10` | Scans per visitor every 15 minutes |
| `SCANS_PER_VISITOR_PER_DAY` | No | `30` | Scans per visitor per day |
| `SCANS_PER_DAY` | No | `500` | Total scans per day |

Your Gemini plan has its own daily limit, which may be lower than these. When it runs out, scans show an "unavailable" message until it resets.

## API

`POST /api/verify` takes `multipart/form-data`:

| Field | Purpose |
|---|---|
| `textContent` | Text or link to check (up to 25,000 characters) |
| `document` | PDF, PNG, JPG or WEBP (up to 10 MB) |
| `recruiterDomain` | Optional sender domain or email address |

Send `textContent`, `document` or both. `GET /api/health` shows whether the server is running.

## Tests

In `Backend`:

```bash
npm test
```

This does not use Gemini. To measure accuracy with the real model:

```bash
npm run eval
```

This sends 45 labelled messages to Gemini and uses your API quota. If the daily limit runs out, progress is saved and the next run continues from there.

**Results so far:** 28 of the 45 messages checked with real Gemini, all judged correctly (14 scams, 14 genuine). These messages were written for this project, so expect lower accuracy on real ones.

In `Frontend`, `npm run lint` checks the code and `npm run build` builds the site.

## Project structure

```
Backend/
  app.js          Express app, security headers and CORS
  server.js       Connects to MongoDB and starts the server
  controllers/    Checks each request and returns the report
  middleware/     Scan limits and uploads
  services/       Gemini, fixed rules and verdict
  utils/          Link, text and file type checks
  models/         Report saved in MongoDB
  scripts/        Accuracy test
  test/           Automated tests and sample messages
Frontend/
  src/pages/      Home, Scanner, History and Guide
  src/components/ Form, results, navbar and footer
  src/services/   API calls and scan history
render.yaml       Render settings for the backend
```

## Deployment

1. **Render (backend):** use `render.yaml`, then set `MONGO_URI` and `GEMINI_API_KEY` in the dashboard. Set `ALLOWED_ORIGINS` to your frontend address.
2. **Vercel (frontend):** set the root directory to `Frontend` and `VITE_BACKEND_URL` to your Render address, starting with `https://`.

Deploy both together, because the frontend depends on the backend's response format.

## Privacy

- Text and files are sent to Google Gemini as submitted, so remove ID, bank and contact details first.
- The original text and files are not stored. The report, which can include short quotes, is deleted from the database after 30 days.
- Never commit `.env` files.

## Contributing

Contributions are welcome. Please open an issue or submit a pull request.

## License

This project is open-source and available under the MIT License.
