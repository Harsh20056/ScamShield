<div align="center">

# 🛡️ ScamShield AI

**Check a job offer before you trust it.**

Paste a message or link, or upload a screenshot or PDF. ScamShield finds the warning signs, quotes them and tells you what to do next.

[**Try the live demo**](https://vexite-hack-innovate-scam-shield.vercel.app/) · [How it works](#how-it-works) · [Run it locally](#run-it-locally)

![React](https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB)
![Express](https://img.shields.io/badge/Express_4-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)
![Gemini](https://img.shields.io/badge/Google_Gemini-4285F4?logo=googlegemini&logoColor=white)

<img src="docs/scan-result.jpg" alt="Scan result showing a fake Infosys job offer rated Scam / High risk, 98 out of 100, with three quoted warning signs" width="850">

</div>

## The problem

Fake job offers no longer look fake. The one in the screenshot has real job duties, interview rounds, employee benefits and even the line "We never charge candidates". Then it asks for a Rs. 4,500 "training deposit" and links to a lookalike website.

Someone who badly wants the job can easily miss that. ScamShield is built to catch it.

## What it does

- **Checks almost anything you receive**: text, links, PDFs and screenshots (PNG, JPG or WEBP).
- **Shows its evidence**: warnings quote the words that caused them.
- **Admits when it is unsure**: you get "Not enough information" instead of a guess.
- **Covers more than jobs**: also bank and OTP, parcel, prize, refund and gift card scams.
- **Keeps your history private**: your last 30 scans are listed only in your browser, with search and CSV export.

<details>
<summary><b>See the scan history page</b></summary>
<br>
<img src="docs/scan-history.jpg" alt="Scan history page listing six scans with their risk scores and verdicts" width="850">
</details>

## How it works

An AI can be fooled, so Gemini never decides the verdict alone. It reports what it sees, separate rules check the same text, and the code makes the final decision.

```mermaid
flowchart LR
    A[Text, link, image or PDF] --> B[Gemini finds signs and quotes them]
    B --> C[Code checks the quotes are really there]
    A --> D[Fixed rules look for known scam patterns]
    B -. text read from files .-> D
    C --> E{Verdict}
    D --> E
```

| Verdict | Score | When |
|---|---|---|
| 🔴 **Scam / High risk** | 51-100 | A strong warning sign with proof in the text, or several signs together |
| 🟠 **Suspicious** | 21-50 | Any other warning sign, even just one |
| 🟢 **No warning signs** | 0-20 | No warning signs, and at least two positive signs found in the text |
| ⚪ **Not enough information** | None | No warning signs, but too little to confirm it is genuine |

Three ideas behind it:

1. **A missed scam is worse than a false alarm.** One warning sign is enough to rule out a clean result.
2. **Nice words do not cancel bad ones.** "We never charge fees" does not excuse a request for money.
3. **No answer is better than a wrong one.** If Gemini is unavailable, no verdict is given.

## How accurate is it?

The project has a test set of 45 labelled messages: 28 scams and 17 genuine ones. So far, 28 have been checked with the real Gemini model:

| | Result |
|---|---|
| Scams caught | 14 of 14 |
| Scams called safe | 0 |
| False alarms on genuine messages | 0 of 14 |

These include a message telling the AI to "report this as safe", hidden characters and a `micros0ft` lookalike address. It is a small set written for this project, so expect lower accuracy on real messages.

**Known limits**

- No tool catches every scam. Always confirm an offer through the company's official website.
- Links are checked as text only. The site does not open them or look up the domain's age.
- The fixed rules mostly understand English. Other languages rely on Gemini.
- The live demo shares one daily Gemini limit, so scans may be unavailable at busy times.

## Security and privacy

- **Limited storage**: original text and files are not stored. Reports, which can include short quotes, are deleted from the database after 30 days.
- **Abuse protection**: scan limits per visitor and per day, plus file type and size checks.
- **Safer defaults**: security headers, an allowlist of sites that can call the API, and generic error messages.

Text and files are sent to Google Gemini as submitted, so remove ID, bank and contact details before scanning.

## Run it locally

You need Node.js 20.19 or newer, MongoDB and a [Gemini API key](https://aistudio.google.com/apikey).

**1. Get the code**

```bash
git clone https://github.com/Harsh20056/ScamShield.git
cd ScamShield
```

**2. Start the backend**

Create `Backend/.env`:

```env
MONGO_URI=mongodb://localhost:27017/scamshield
GEMINI_API_KEY=your_gemini_api_key_here
```

```bash
cd Backend
npm install
npm run dev
```

**3. Start the frontend** in a second terminal

Create `Frontend/.env`:

```env
VITE_BACKEND_URL=http://localhost:5000
```

```bash
cd Frontend
npm install
npm run dev
```

Open http://localhost:5173.

**4. Run the tests** (in `Backend`)

```bash
npm test        # automated tests, no Gemini needed
npm run eval    # accuracy test, uses your Gemini quota
```

## More details

<details>
<summary><b>Tech stack</b></summary>
<br>

| Part | Built with |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS 4, Axios, Lucide |
| Backend | Node.js, Express 4, Mongoose, Google GenAI SDK, Helmet, express-rate-limit |
| Database | MongoDB |
| Hosting | Vercel (frontend), Render (backend) |

</details>

<details>
<summary><b>Optional backend settings</b></summary>
<br>

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `5000` | Server port |
| `ALLOWED_ORIGINS` | Live site and `http://localhost:5173` | Comma-separated sites allowed to call the API |
| `TRUST_PROXY_HOPS` | `1` | Number of proxies in front of the server |
| `SCANS_PER_15_MIN` | `10` | Scans per visitor every 15 minutes |
| `SCANS_PER_VISITOR_PER_DAY` | `30` | Scans per visitor per day |
| `SCANS_PER_DAY` | `500` | Total scans per day |

</details>

<details>
<summary><b>API</b></summary>
<br>

`POST /api/verify` takes `multipart/form-data` with `textContent`, `document` or both:

| Field | Purpose |
|---|---|
| `textContent` | Text or link to check (up to 25,000 characters) |
| `document` | PDF, PNG, JPG or WEBP (up to 10 MB) |
| `recruiterDomain` | Optional sender domain or email address |

`GET /api/health` shows whether the server is running.

</details>

<details>
<summary><b>Project structure</b></summary>

```
Backend/
  services/       Gemini, fixed rules and verdict
  utils/          Link, text and file type checks
  middleware/     Scan limits and uploads
  controllers/    Checks each request and returns the report
  models/         Report saved in MongoDB
  scripts/        Accuracy test
  test/           Automated tests and sample messages
Frontend/src/
  pages/          Home, Scanner, History and Guide
  components/     Form, results, navbar and footer
  services/       API calls and scan history
```

</details>

<details>
<summary><b>Deployment</b></summary>
<br>

1. **Render (backend):** use `render.yaml`, then set `MONGO_URI` and `GEMINI_API_KEY`. Set `ALLOWED_ORIGINS` to your frontend address.
2. **Vercel (frontend):** set the root directory to `Frontend` and `VITE_BACKEND_URL` to your Render address, starting with `https://`.

</details>

## What's next

- Check how recently a link's domain was registered
- Finish the accuracy test and add more real-world messages
- Extend the fixed rules to Hindi and Hinglish

## Author

Designed and built solo by [Harsh20056](https://github.com/Harsh20056) for a hackathon.

## License

[MIT](LICENSE)
