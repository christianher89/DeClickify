# DeClickify

A browser extension that automatically detects clickbait headlines and rewrites them into concise, factual summaries using LLMs.

Built with [WXT](https://wxt.dev/guide/introduction.html), [React](https://react.dev/reference/react), and [TypeScript](https://www.typescriptlang.org/docs/).

## Supported Sites
37 total sites including New York Times, Fox News, CNN, BuzzFeed.

## How It Works
1. Hover over a headline on a supported site
2. DeClickify fetches the article content and analyzes the headline
3. If the headline scores 30% or higher on the clickbait scale, a rewritten factual headline is shown in a tooltip
4. The tooltip also displays a clickbait score (0-100)

## Setup

### Prerequisites
- [Node.js](https://nodejs.org/) v25 or higher
- [npm](https://www.npmjs.com/)

### Installation
1. Clone the repository
```bash
   git clone https://github.com/airsquared/clickbaitdetector.git
   cd clickbaitdetector
```

2. Install dependencies
```bash
   npm install
```

3. Create a `.env` file in the root of the project
```bash
   VITE_HF_TOKEN=your_huggingface_token_here
   VITE_GROQ_TOKEN=your_groq_token_here
```
- Get a HuggingFace token at [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens)
- Get a Groq token at [console.groq.com](https://console.groq.com)

4. Set your active provider in `entrypoints/content/analyzer.ts`
```typescript
   // Switch between "groq" or "huggingface"
   const ACTIVE_PROVIDER = "groq";
```

### Running in Development
```bash
npm run dev
```
This will open a new browser instance with the extension loaded. You can test it on supported sites by hovering over headlines.
To load the extension in your regular Chrome browser, follow these steps:
1. Go to `chrome://extensions`
2. Enable **Developer Mode** (top right)
3. Click **Load unpacked**
4. Select the `.output/chrome-mv3` folder

### Building for Production
There is already a GitHub Action set up to automatically build and zip the extension for Chrome on every push to the `main` branch. The built artifacts will be available in the "Actions" tab of the repository.
```bash
npm run build
npm run zip
```

## Tech Stack
- **WXT** — browser extension framework
- **TypeScript** — language
- **React** — popup UI
- **Llama 3.3 70B** — LLM for clickbait detection and headline rewriting
- **Groq / HuggingFace** — inference providers
- **Mozilla Readability** — article content extraction

## Repository Structure
- `entrypoints/` — WXT entrypoints for content script and popup
- `assets/` — static assets for the popup
- `entrypoints/content/` — content script logic for headline detection, analysis, and tooltip
- `entrypoints/content/index.ts` — main content script entrypoint with supported site list
- `entrypoints/content/headlines.ts` — headline extraction
- `entrypoints/content/analyzer.ts` — analysis pipeline that classifies URLs and generates rewritten headlines
- `entrypoints/content/tooltip.ts` — tooltip display logic
- `entrypoints/popup/` — basic React app for the browser action popup (basic static UI)
