const PLACEHOLDER_ANALYSIS_DELAY_MS = 1500;
const CLICKBAIT_KEYWORDS = /(you-won['’]?t-believe|what-happened-next|shocking|amazing|secret|surprising|bizarre|wild|reasons|things|tricks|went-viral|stuns?)/i;
export type HeadlineAnalysis = {
    isClickbait: boolean;
    accurateHeadline: string | null;
};

export async function analyzeHeadline(url: string): Promise<HeadlineAnalysis> {
    // simulate loading time
    await new Promise(resolve => window.setTimeout(resolve, PLACEHOLDER_ANALYSIS_DELAY_MS));

    const clickbait = isClickbaitHeadline(url);
    return {
        isClickbait: clickbait,
        accurateHeadline: clickbait ? generateAccurateHeadline(url) : null,
    };
}

function isClickbaitHeadline(url: string): boolean {
    const parsedUrl = new URL(url);

    return parsedUrl.hostname.endsWith("buzzfeed.com") || CLICKBAIT_KEYWORDS.test(parsedUrl.pathname);
}

function generateAccurateHeadline(url: string): string {
    const parsedUrl = new URL(url);
    const articleSegment = parsedUrl.pathname
        .split("/")
        .filter(Boolean)
        .at(-1)
        ?.replace(/\.(html?|amp)$/i, "")
        .replace(/[\-_]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();

    if (!articleSegment) {
        return `Placeholder headline for ${parsedUrl.hostname}`;
    }

    return `Placeholder: ${decodeURIComponent(articleSegment)}`;
}
