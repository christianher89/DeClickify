# DeClickify

A browser extension that automatically detects clickbait headlines and rewrites them into concise, factual summaries using LLMs.

Built with [WXT](https://wxt.dev/guide/introduction.html), [React](https://react.dev/reference/react), and [TypeScript](https://www.typescriptlang.org/docs/).

## Supported Sites
- New York Times
- Fox News
- CNN
- BuzzFeed
- BBC
- Forbes
- ABC News
- The Daily Beast
- NBC News
- Many More

## How It Works
1. Hover over a headline on a supported site
2. DeClickify fetches the article content and analyzes the headline
3. If the headline scores 30% or higher on the clickbait scale, a rewritten factual headline is shown in a tooltip
4. The tooltip also displays a clickbait score (0-100)

## Setup

### Prerequisites
- [Node.js](https://nodejs.org/) 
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
Then load the extension in Chrome:
1. Go to `chrome://extensions`
2. Enable **Developer Mode** (top right)
3. Click **Load unpacked**
4. Select the `.output/chrome-mv3` folder

### Building for Production
```bash
# Chrome
npm run build
npm run zip

# Firefox
npm run build:firefox
npm run zip:firefox
```

## Tech Stack
- **WXT** — browser extension framework
- **TypeScript** — language
- **React** — popup UI
- **Llama 3.3 70B** — LLM for clickbait detection and headline rewriting
- **Groq / HuggingFace** — inference providers
- **Mozilla Readability** — article content extraction