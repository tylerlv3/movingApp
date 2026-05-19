# AI-Powered Moving Inventory App

A mobile-first, deeply intelligent inventory management application designed to make moving completely frictionless. Built with Next.js, SQLite, and powered by Google Gemini AI, this app allows you to pack your boxes, snap a photo, and let AI do the heavy lifting of categorizing and logging every single item.

## Key Features

- **AI "Tag Box" Workflow:** Simply take a picture of your box contents. The integrated Gemini AI (`gemini-3.5-flash`) automatically analyzes the photo, suggests a title, and itemizes every object it sees into an editable checklist.
- **Continuous AI Tagging:** Upload subsequent photos to an existing box, and the AI will use the current inventory as context to *only* append new items it discovers, preventing duplicates.
- **Semantic Search:** A highly intelligent search engine that understands concepts. Searching for "Airpods" will effortlessly return "wireless earbuds case" or "headphones."
- **Label Printing:** Generate and print clean, professional labels for your boxes equipped with QR codes for easy lookup.
- **Mobile-First UI:** A beautiful, responsive glassmorphism design that feels like a native app on your phone while you're moving around the house.

## Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Database:** `better-sqlite3` (Local SQLite with WAL mode for high concurrency)
- **AI Integration:** `@google/genai` 
- **Styling:** Vanilla CSS with modern glassmorphism design principles
- **Icons:** `lucide-react`

## Quickstart Guide

### Prerequisites
- Node.js 18.x or higher
- A free Google AI Studio API key (for Gemini features)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/movingApp.git
   cd movingApp
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   Create a `.env` file in the root directory and add your Google Gemini API key.
   ```bash
   GEMINI_API_KEY=your_api_key_here
   ```

4. **Run the Development Server:**
   ```bash
   npm run dev
   ```
   *The SQLite database (`inventory.db`) will automatically initialize on the first run.*

5. **Open the App:**
   Navigate to [http://localhost:3000](http://localhost:3000) in your browser.

## Production Deployment

This app is designed to be easily hosted on a local home server (like a Raspberry Pi or a Linux Server) using PM2 or `systemd`. 

To build and run in production:
```bash
npm run build
npm start
```

*Note: For security, it is highly recommended to place this app behind a Zero Trust proxy (like Cloudflare Access) or a reverse proxy with basic authentication if exposing it to the internet.*
