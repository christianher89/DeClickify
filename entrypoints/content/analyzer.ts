import { InferenceClient } from "@huggingface/inference";
import { Readability } from "@mozilla/readability";

type FetchProvider = {
    type: "fetch";
    url: string;
    token: string;
    model: string;
};

type InferenceProvider = {
    type: "inference";
    provider: "groq";
    model: string;
};

type Provider = FetchProvider | InferenceProvider;

const PROVIDERS: Record<string, Provider> = {
    groq: {
        type: "fetch",
        url: "https://api.groq.com/openai/v1/chat/completions",
        token: import.meta.env.VITE_GROQ_TOKEN as string,
        model: "llama-3.3-70b-versatile",
    },
    huggingface: {
        type: "inference",
        provider: "groq",
        model: "meta-llama/Llama-3.3-70B-Instruct",
    },
};

const ACTIVE_PROVIDER = "groq";
const provider: Provider = PROVIDERS[ACTIVE_PROVIDER];
const client = new InferenceClient(import.meta.env.VITE_HF_TOKEN as string);

export type HeadlineAnalysis = {
    isClickbait: boolean;
    accurateHeadline: string | null;
    clickbaitScore: number | null;     
};

const articleCache = new Map<string, { headline: string; body: string }>();

async function fetchArticleContent(url: string): Promise<{ headline: string; body: string }> {
    if (articleCache.has(url)) return articleCache.get(url)!;

    try {
        const response = await fetch(url, {
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
            }
        });
        const html = await response.text();

        const parser = new DOMParser();
        const doc = parser.parseFromString(html, "text/html");

        // Set base URL so Readability can resolve relative links
        const baseElement = doc.createElement("base");
        baseElement.href = url;
        doc.head.appendChild(baseElement);

        // Use Readability to extract article content
        const reader = new Readability(doc);
        const article = reader.parse();

        const headline = article?.title ?? "";
        const body = article?.textContent ?? "";

        const result = { headline, body };
        articleCache.set(url, result);
        return result;
    } catch (error) {
        console.error("Failed to fetch article content:", error);
        return { headline: "", body: "" };
    }
}

async function llmCall(messages: { role: string; content: string }[], maxTokens: number): Promise<string> {
    if (provider.type === "inference") {
        const response = await client.chatCompletion({
            provider: provider.provider,
            model: provider.model,
            messages,
            max_tokens: maxTokens,
        });
        const content = response.choices?.[0]?.message?.content;
        if (!content) throw new Error("Empty LLM response");
        return content.trim();
    } else {
        const response = await fetch(provider.url, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${provider.token}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model: provider.model,
                messages,
                max_tokens: maxTokens,
            }),
        });
        const data = await response.json();
        console.log("Status:", response.status);
        console.log("Full response:", JSON.stringify(data));
        const content = data.choices?.[0]?.message?.content;
        if (!content) throw new Error("Empty LLM response");
        return content.trim();
    }
}

async function classifyHeadline(headline: string, body: string): Promise<{ clickbaitScore: number }> {
    const content = await llmCall([
        {
            role: "system",
            content: `You are a clickbait detection system.

Respond ONLY with valid JSON:
{
  "clickbaitScore": number (0-100)
}

Scoring rules:
0–20: factual and direct headline
21–50: mildly sensational or curiosity-driven
51–80: strongly clickbait-like with vagueness or exaggeration
81–100: extreme clickbait that hides key information

Clickbait includes:
- exaggeration
- emotional bait
- missing key details
- curiosity gaps`,
        },
        {
            role: "user",
            content: `Headline: "${headline}"\n\nArticle: ${body.slice(0, 500)}`,
        },
    ], 60);

    try {
        return JSON.parse(content);
    } catch (error) {
        console.error("Failed to parse classification JSON:", content);
        throw error;
    }
}

async function rewriteHeadline(headline: string, body: string): Promise<string> {
    return await llmCall([
        {
            role: "system",
            content: `You are an editor rewriting misleading or clickbait headlines into accurate news-style headlines.

Use the article content as the source of truth — not the original headline.

Requirements:
- Preserve the main subject, action, and outcome
- Include concrete details (who, what, where, when) when available
- Remove sensationalism, exaggeration, emotional framing, and curiosity gaps
- Avoid vague phrases like:
  - "You Won't Believe"
  - "What Happened Next"
  - "This Changes Everything"
  - "Fans Are Furious"
  - "Shocking"
- Do not speculate or infer information not stated in the article
- Write in a neutral, factual journalistic tone
- Keep it concise and readable
- Maximum 80 characters

Output ONLY the rewritten headline.`,
        },
        {
            role: "user",
            content: `Headline: "${headline}"\n\nArticle: ${body.slice(0, 1000)}`,
        },
    ], 100);
}

export async function analyzeHeadline(url: string): Promise<HeadlineAnalysis> {
    const { headline, body } = await fetchArticleContent(url);

    if (!headline) {
        return { isClickbait: false, accurateHeadline: null, clickbaitScore: null};
    }

    const classification = await classifyHeadline(headline, body);

    // If clickbait score is 30% or higher, rewrite it
    const shouldRewrite = classification.clickbaitScore >= 30;

    if (!shouldRewrite) {
        return {
            isClickbait: false,
            accurateHeadline: null,
            clickbaitScore: classification.clickbaitScore,
        };
    }

    const accurateHeadline = await rewriteHeadline(headline, body);

    return {
        isClickbait: true,
        accurateHeadline,
        clickbaitScore: classification.clickbaitScore,
    };
}