# 🛡️ ScamShield AI

ScamShield AI is an intelligent internship and job scam detection platform. Built with the MERN stack and powered by Google Gemini, it analyzes job offer texts, screenshots, or PDFs to identify red flags and provide a detailed risk report, helping users avoid fraudulent opportunities and protect their careers.

## Features

- **Text & Document Analysis**: Paste job descriptions or upload screenshots/PDFs.
- **AI-Powered Detection**: Uses Google Gemini API to analyze content for financial demands, informal communication, and scam tactics.
- **Detailed Risk Report**: Get a risk score (0-100) and a verdict (SAFE, SUSPICIOUS, HIGH RISK SCAM).
- **Actionable Insights**: View red flags, green flags, and recommended verification steps.
- **Modern UI**: Clean and responsive dashboard built with React and Tailwind CSS.

## Tech Stack

- **Frontend**: React, Tailwind CSS, Vite, Axios, Lucide React
- **Backend**: Express.js, Node.js, Mongoose, Google GenAI API, express-fileupload
- **Database**: MongoDB

## Getting Started

### Prerequisites

- Node.js (v18 or higher recommended)
- MongoDB
- Google Gemini API Key

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/scamshield.git
   cd scamshield
   ```

2. **Setup Backend**
   ```bash
   cd Backend
   npm install
   ```
   Create a `.env` file in the `Backend` directory based on `.env.example`:
   ```env
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/scamshield
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

3. **Setup Frontend**
   ```bash
   cd ../Frontend
   npm install
   ```
   Create a `.env` file in the `Frontend` directory if needed.

### Running the Application

1. **Start MongoDB** (if running locally).
2. **Run Backend Server**:
   ```bash
   cd Backend
   npm run dev
   ```
3. **Run Frontend Development Server**:
   ```bash
   cd Frontend
   npm run dev
   ```
4. Open `http://localhost:5173` in your browser.

## Contributing

Contributions are welcome! Please open an issue or submit a pull request.

## License

This project is open-source and available under the MIT License.
