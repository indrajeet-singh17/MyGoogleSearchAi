# MoogleSearchEngine 🔍⚡

A fast, clean, stateless AI-powered search engine built with Express, TypeScript, React, Vite, Tailwind CSS, Tavily Search, and OpenRouter AI models.

## Architecture

- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, Lucide Icons, TanStack Query.
- **Backend**: Express.js, TypeScript, Zod, Express Rate Limit.
- **External Services**:
  - [Tavily API](https://tavily.com/) for real-time web search grounding.
  - [OpenRouter API](https://openrouter.ai/) for multi-model AI generation.

## Project Structure

```
MoogleSearchEngine/
├── frontend/   # Vite + React + TypeScript App
└── backend/    # Express + TypeScript API Server
```

## Setup Instructions

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Fill in TAVILY_API_KEY and OPENROUTER_API_KEY in .env
npm run dev
```

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173` in your browser.
