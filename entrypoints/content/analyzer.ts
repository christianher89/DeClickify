const HF_TOKEN = import.meta.env.VITE_HF_TOKEN as string;
const HF_API_URL = "https://router.huggingface.co/v1/chat/completions";
import { Readability } from "@mozilla/readability";

export type HeadlineAnalysis = {
    isClickbait: boolean;
    accurateHeadline: string | null;
    clickbaitScore: number | null;      // 0-100, how clickbait it is
};

const articleCache = new Map<string, { headline: string; body: string }>();

async function fetchArticleContent(url: string): Promise<{ headline: string; body: string }> {
    if (articleCache.has(url)) return articleCache.get(url)!;

    try {
        const response = await fetch(url);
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

async function classifyHeadline(headline: string, body: string): Promise<{ clickbaitScore: number; }> {
    const response = await fetch(HF_API_URL, {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${HF_TOKEN}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            model: "meta-llama/Llama-3.3-70B-Instruct:groq",
            messages: [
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
            ],
            max_tokens: 60,
        }),
    });

    const data = await response.json();
    return JSON.parse(data.choices[0].message.content.trim());
}

async function rewriteHeadline(headline: string, body: string): Promise<string> {
    const response = await fetch(HF_API_URL, {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${HF_TOKEN}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            model: "meta-llama/Llama-3.3-70B-Instruct:groq",
            messages: [
                {
                    role: "system",
                    content: `Rewrite this clickbait headline as one factual sentence under 80 characters. Use specific names, numbers, and outcomes from the article. Respond with only the rewritten headline, nothing else.`,
                },
                {
                    role: "user",
                    content: `Headline: "${headline}"\n\nArticle: ${body.slice(0, 1000)}`,
                },
            ],
            max_tokens: 100,
        }),
    });

    const data = await response.json();
    return data.choices[0].message.content.trim();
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