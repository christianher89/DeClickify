type SupportedSite = "nytimes" | "foxnews" | "cnn" | "buzzfeed";

type LogState = {
    url: string | null;
    at: number;
};

export const LOG_COOLDOWN_MS = 1000;

const STORY_CONTAINER_SELECTORS: Record<SupportedSite, string> = {
    nytimes: "article, .story-wrapper, .story-body, section[class*='story'], div[class*='story']",
    foxnews: "article.article, article, [class*='article'], [class*='story']",
    cnn: "article, [class*='container__item'], [class*='lead-package'], [class*='lead-plus-headlines'], [class*='card']",
    buzzfeed: "article.card.story-card, article[class*='story-card'], article[class*='singleCard_feedArticle'], article, [class*='feed-card']",
};

const EXCLUDED_TEXT_PATTERNS = [
    /skip advertisement/i,
    /^skip to /i,
    /^log in$/i,
    /^login$/i,
    /^subscribe$/i,
    /^search$/i,
    /^listen$/i,
    /^watch(?:\s|$)/i,
    /^watch fox news live$/i,
    /^see all/i,
    /^try it free$/i,
    /^today['’]s paper$/i,
    /^latest$/i,
    /^new$/i,
    /^live$/i,
    /^video$/i,
    /^streaming now$/i,
    /^for subscribers$/i,
    /^the amount of the post comments:/i,
];

const CREDIT_TEXT_PATTERNS = [
    /associated press/i,
    /reuters/i,
    /getty/i,
    /the new york times/i,
    /cnn/i,
    /ap$/i,
    /^[^\n]{1,80}\/(?:ap|reuters|getty|cnn|associated press|the new york times)$/i,
];

const UTILITY_PATH_PATTERNS = [
    /^\/subscription(?:\/|$)/,
    /^\/account(?:\/|$)/,
    /^\/auth(?:\/|$)/,
    /^\/login(?:\/|$)/,
    /^\/search(?:\/|$)/,
    /^\/help(?:\/|$)/,
    /^\/games?(?:\/|$)/,
    /^\/tips(?:\/|$)/,
    /^\/watch(?:\/|$)/,
    /^\/audio(?:\/|$)/,
    /^\/radio(?:\/|$)/,
    /^\/crosswords(?:\/|$)/,
];

export function createLogState(): LogState {
    return { url: null, at: 0 };
}

export function shouldSkipDuplicateLog(state: LogState, url: string, now: number): boolean {
    return url === state.url && now - state.at < LOG_COOLDOWN_MS;
}

export function rememberLoggedUrl(state: LogState, url: string, now: number): void {
    state.url = url;
    state.at = now;
}

export function getSupportedSite(hostname: string): SupportedSite | null {
    if (hostname.endsWith("nytimes.com")) {
        return "nytimes";
    }

    if (hostname.endsWith("foxnews.com")) {
        return "foxnews";
    }

    if (hostname.endsWith("cnn.com")) {
        return "cnn";
    }

    if (hostname.endsWith("buzzfeed.com")) {
        return "buzzfeed";
    }

    return null;
}

export function getHoveredHeadlineUrl(anchor: HTMLAnchorElement, site: SupportedSite): string | null {
    const rawHref = anchor.getAttribute("href")?.trim();

    if (!rawHref || isIgnoredHref(rawHref)) {
        return null;
    }

    const url = toArticleUrl(anchor.href, site);

    if (!url) {
        return null;
    }

    const storyContainer = getStoryContainer(anchor, site);

    if (isExcludedContext(anchor, storyContainer, url, site)) {
        return null;
    }

    const headlineText = getHeadlineText(anchor);

    if (!isHeadlineLikeText(headlineText)) {
        return null;
    }

    const score = scoreHeadlineCandidate(anchor, storyContainer, headlineText, url, site);

    if (score < 4) {
        return null;
    }

    return normalizeArticleUrl(url);
}

function isIgnoredHref(href: string): boolean {
    return href.startsWith("#") || /^(javascript:|mailto:|tel:)/i.test(href);
}

function toArticleUrl(href: string, site: SupportedSite): URL | null {
    let url: URL;

    try {
        url = new URL(href, window.location.href);
    } catch {
        return null;
    }

    if (![
        "http:",
        "https:",
    ].includes(url.protocol)) {
        return null;
    }

    if (getSupportedSite(url.hostname) !== site) {
        return null;
    }

    const segments = getPathSegments(url);

    if (segments.length < 2) {
        return null;
    }

    if (UTILITY_PATH_PATTERNS.some((pattern) => pattern.test(url.pathname))) {
        return null;
    }

    if (url.searchParams.has("open_comments")) {
        return null;
    }

    return url;
}

function getStoryContainer(anchor: HTMLAnchorElement, site: SupportedSite): Element | null {
    return anchor.closest(STORY_CONTAINER_SELECTORS[site]);
}

function isExcludedContext(
    anchor: HTMLAnchorElement,
    storyContainer: Element | null,
    url: URL,
    site: SupportedSite,
): boolean {
    const rawText = cleanText(anchor.textContent ?? "");
    const lowerText = rawText.toLowerCase();
    const classBlob = getAttributeBlob(anchor);

    if (EXCLUDED_TEXT_PATTERNS.some((pattern) => pattern.test(rawText))) {
        return true;
    }

    if (CREDIT_TEXT_PATTERNS.some((pattern) => pattern.test(rawText))) {
        return true;
    }

    if (/^\d+$/.test(rawText)) {
        return true;
    }

    if (isLikelyByline(rawText)) {
        return true;
    }

    if (/comment/i.test(lowerText) || /open_comments=on/i.test(url.search)) {
        return true;
    }

    if (/(author|byline|credit|caption|comment|comments|meta|stats)/i.test(classBlob)) {
        return true;
    }

    if (anchor.closest("footer")) {
        return true;
    }

    if (!storyContainer && anchor.closest("header, nav")) {
        return true;
    }

    if (anchor.closest("[aria-label*='advert' i], [id*='advert' i], [class*='advert' i], [id^='ad-'], [class^='ad-'], [class*=' ad-']")) {
        return true;
    }

    if (anchor.closest("[aria-label*='pagination' i], [class*='pagination' i], [class*='pager' i]")) {
        return true;
    }

    if (site === "cnn") {
        const anchorClass = anchor.className.toString();

        if (/container__link--type-(video|vertical-video|card)/.test(anchorClass)) {
            return true;
        }
    }

    return site === "foxnews" && url.pathname.startsWith("/video");
}

function getHeadlineText(anchor: HTMLAnchorElement): string {
    const heading = anchor.querySelector("h1, h2, h3, h4, h5, h6") ?? anchor.closest("h1, h2, h3, h4, h5, h6");

    if (heading) {
        return cleanText(heading.textContent ?? "");
    }

    return cleanText(anchor.textContent ?? "");
}

function isHeadlineLikeText(text: string): boolean {
    if (!text) {
        return false;
    }

    if (EXCLUDED_TEXT_PATTERNS.some((pattern) => pattern.test(text))) {
        return false;
    }

    const words = text.split(/\s+/).filter(Boolean);

    if (words.length < 3 && text.length < 24) {
        return false;
    }

    if (words.length < 4 && text.length < 18) {
        return false;
    }

    const uppercaseRatio = getUppercaseRatio(text);

    return !(uppercaseRatio > 0.8 && words.length <= 4 && text.length < 26);
}

function scoreHeadlineCandidate(
    anchor: HTMLAnchorElement,
    storyContainer: Element | null,
    headlineText: string,
    url: URL,
    site: SupportedSite,
): number {
    let score = 0;
    const words = headlineText.split(/\s+/).filter(Boolean);

    if (storyContainer) {
        score += 2;
    }

    if (anchor.closest("main")) {
        score += 1;
    }

    if (anchor.closest("article")) {
        score += 1;
    }

    if (anchor.querySelector("h1, h2, h3, h4, h5, h6") || anchor.closest("h1, h2, h3, h4, h5, h6")) {
        score += 3;
    }

    if (headlineText.length >= 30 || words.length >= 5) {
        score += 1;
    }

    if (looksLikeArticlePath(url)) {
        score += 1;
    }

    if (site === "nytimes" && storyContainer && /story-(wrapper|body)/i.test(getAttributeBlob(storyContainer))) {
        score += 1;
    }

    if (site === "foxnews" && anchor.closest("h1.title, h2.title, h3.title")) {
        score += 2;
    }

    if (site === "cnn") {
        const anchorClass = anchor.className.toString();

        if (/container__link--type-(article|live-story)/.test(anchorClass)) {
            score += 2;
        } else if (/container__title-url/.test(anchorClass)) {
            score += 1;
        }
    }

    if (site === "buzzfeed") {
        const anchorClass = anchor.className.toString();

        if (/js-card__link/.test(anchorClass)) {
            score += 2;
        }

        if (storyContainer && /(story-card|singleCard_feedArticle|featured-card)/i.test(getAttributeBlob(storyContainer))) {
            score += 1;
        }
    }

    return score;
}

function looksLikeArticlePath(url: URL): boolean {
    const segments = getPathSegments(url);
    const lastSegment = segments.at(-1) ?? "";

    return segments.length >= 2 && (lastSegment.includes("-") || /\d/.test(url.pathname) || lastSegment.endsWith(".html") || lastSegment.length >= 12);
}

function normalizeArticleUrl(url: URL): string {
    const normalized = new URL(url.toString());

    normalized.hash = "";

    for (const key of [...normalized.searchParams.keys()]) {
        if (key.startsWith("utm_") || ["origin", "source", "cmpid", "cmp", "_intcmp", "open_comments"].includes(key)) {
            normalized.searchParams.delete(key);
        }
    }

    return normalized.toString();
}

function getPathSegments(url: URL): string[] {
    return url.pathname.split("/").filter(Boolean);
}

function getAttributeBlob(element: Element): string {
    return [element.className, element.id, element.getAttribute("aria-label")]
        .filter((value): value is string => typeof value === "string" && value.length > 0)
        .join(" ");
}

function cleanText(value: string): string {
    return value.replace(/\s+/g, " ").trim();
}

function getUppercaseRatio(value: string): number {
    const letters = value.match(/[A-Za-z]/g) ?? [];

    if (letters.length === 0) {
        return 0;
    }

    const uppercaseLetters = value.match(/[A-Z]/g) ?? [];
    return uppercaseLetters.length / letters.length;
}

function isLikelyByline(text: string): boolean {
    return /^[A-Z][a-z'’.-]+(?: [A-Z][a-z'’.-]+){1,2}$/.test(text);
}


