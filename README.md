# Deep Research

A web-based deep research tool powered by any OpenAI-compatible LLM API. An orchestrator agent decomposes your research question and delegates to specialist agents (web search, document analysis, code analysis, synthesis) that work in parallel to produce a comprehensive report.

Works out of the box with **LM Studio**, **Ollama**, **vLLM**, **OpenRouter**, **Together AI**, **OpenAI**, or any other provider that exposes the `/v1/chat/completions` endpoint.

## Prerequisites

- **Node.js** v18 or later
- An LLM server running with a model loaded that supports function/tool calling

## Installation

```bash
# Clone the repo and cd into it
cd deep-research

# Install all dependencies (root, shared, server, client)
npm install

# Copy the example env file and edit it
cp .env.example .env
```

## Configuration

Edit `.env` in the project root:

### LLM Provider

| Variable | Default | Description |
|---|---|---|
| `LLM_API_URL` | `http://localhost:1234` | OpenAI-compatible API endpoint |
| `LLM_API_KEY` | — | API key (optional for local servers, required for cloud providers) |
| `LM_STUDIO_URL` | `http://localhost:1234` | Legacy alias for `LLM_API_URL` (still works) |
| `LLM_TIMEOUT` | `300000` | LLM response timeout in ms (default 5 min) |

**Example configurations:**

```bash
# LM Studio (default — no key needed)
LLM_API_URL=http://localhost:1234

# Ollama
LLM_API_URL=http://localhost:11434

# OpenRouter
LLM_API_URL=https://openrouter.ai/api
LLM_API_KEY=sk-or-...

# Together AI
LLM_API_URL=https://api.together.xyz
LLM_API_KEY=...

# OpenAI
LLM_API_URL=https://api.openai.com
LLM_API_KEY=sk-...
```

### Server & Search

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3001` | Backend server port |
| `SEARCH_PROVIDER` | `brave` | Search backend: `brave`, `tavily`, or `searxng` |
| `BRAVE_API_KEY` | — | API key for Brave Search |
| `TAVILY_API_KEY` | — | API key for Tavily Search |
| `SEARXNG_URL` | `http://localhost:8080` | SearXNG instance URL (if using SearXNG) |
| `AGENT_CONCURRENCY` | `2` | Max specialist agents running in parallel |
| `MAX_ITERATIONS` | `20` | Max LLM call loops per agent |

You need at least one search provider configured:
- **Brave Search** — get an API key at [brave.com/search/api](https://brave.com/search/api/)
- **Tavily** — get an API key at [tavily.com](https://tavily.com/)
- **SearXNG** — self-hosted, no API key needed. Run an instance and set `SEARXNG_URL`

## Running

Start your LLM server first and load a model that supports function/tool calling.

```bash
# Start both backend and frontend in dev mode
npm run dev
```

Or start them separately:

```bash
npm run dev:server   # Backend on http://localhost:3001
npm run dev:client   # Frontend on http://localhost:5173
```

Open **http://localhost:5173** in your browser.

## Usage

### Starting a Research Session

1. Select a model from the dropdown (models are fetched from your LLM API)
2. Optionally select a **research template** (General Deep Dive, Competitive Analysis, Literature Review, or How-To Tutorial) to guide the report structure
3. Type your research question in the input area
4. Optionally attach files (PDF, DOCX, TXT) for document analysis
5. Press **Start Research**

### Planning Phase

After submitting a question, the **Planner** agent creates a structured research plan:
- Review the proposed steps — each shows which agent will run and what it will do
- **Edit** steps (reorder, add, remove, modify tasks) to fine-tune the strategy
- Click **Approve & Start Research** to begin, or **Cancel** to abort

### During Research

- The **agent status bar** auto-expands to show real-time activity — which agent is running, what it's searching for, which URLs it's reading
- The **research plan** collapses into a compact progress bar showing step completion
- The **progress bar** shows elapsed time, tool call count, and estimated completion
- **Sources** appear in real time as agents discover them
- The **report** streams in as the synthesizer agent writes it

### After Research

- **Copy** the report or **Export** it as Markdown, HTML, PDF, or Word (DOCX)
- **Print** the report using Ctrl+P — the print stylesheet hides all UI chrome
- **Ask follow-up questions** using the chat input below the report — the agent answers using context from the original research and can do additional web searches if needed
- Research sessions are saved automatically and appear in the sidebar history

### Resuming Failed/Cancelled Research

If a research session fails or is cancelled, hover over it in the sidebar history and click the resume icon. The orchestrator will restart with all previously gathered sources, findings, and the approved plan intact.

### Settings

Click the gear icon in the sidebar to configure:
- **LLM API URL** and **API key** — point to any OpenAI-compatible endpoint
- Search provider and API keys
- Agent concurrency

Settings are persisted in the database and apply to future sessions.

## Architecture

```
packages/
  shared/    — TypeScript types and constants shared by server & client
  server/    — Express + WebSocket backend, agents, tools, SQLite database
  client/    — React + Vite + Tailwind CSS frontend
```

### Agents

| Agent | Role |
|---|---|
| **Planner** | Analyzes the research question and creates a structured plan |
| **Orchestrator** | Executes the approved plan by delegating to specialist agents |
| **Web Searcher** | Searches the web and scrapes pages for content |
| **Doc Analyzer** | Parses uploaded documents (PDF, DOCX, TXT) |
| **Code Analyzer** | Reads and analyzes code files and directory structures |
| **Synthesizer** | Combines all findings into a structured report |

### Research Templates

| Template | Best For |
|---|---|
| **General Deep Dive** | Broad research with structured analysis |
| **Competitive Analysis** | Comparing products, features, SWOT analysis |
| **Literature Review** | Academic papers, consensus, research gaps |
| **How-To Tutorial** | Step-by-step guides with code examples |

### Data

Research data is stored in `data/research.db` (SQLite). Uploaded files go to `data/uploads/`.

## Building for Production

```bash
npm run build
```

This compiles TypeScript and builds the Vite frontend. Start the production server with:

```bash
npm start --workspace=packages/server
```

## Troubleshooting

- **"EADDRINUSE" on port 3001** — Another process is using the port. Find and kill it, or change `PORT` in `.env`.
- **LLM timeouts** — Increase `LLM_TIMEOUT` in `.env`. Large models on slow hardware may need 10+ minutes.
- **No models in dropdown** — Make sure your LLM server is running and a model is loaded. Check `LLM_API_URL` in `.env`.
- **Search returns no results** — Verify your search provider API key is set correctly in `.env` or in the Settings dialog.
- **Follow-up question doesn't respond** — Ensure your LLM server is still running. The follow-up agent makes a new LLM call with compressed context from the original research.
- **PDF export fails** — PDF generation requires Puppeteer which downloads Chromium on first use (~170MB). Ensure you have disk space and network access.
- **Authentication errors with cloud providers** — Set `LLM_API_KEY` in `.env` or the Settings dialog. The key is sent as a Bearer token in the Authorization header.
