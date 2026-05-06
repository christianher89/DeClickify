import {getHoveredHeadlineUrl, getSupportedSite} from "./headlines";
import {createTooltipController} from "./tooltip.ts";


export const SUPPORTED_SITES = ["nytimes.com", "foxnews.com", "cnn.com", "buzzfeed.com"] as const;
export type SupportedSite = typeof SUPPORTED_SITES[number];

const PLACEHOLDER_ANALYSIS_DELAY_MS = 1500;
const MAX_CACHED_HEADLINES = 20;
const SHOW_NON_CLICKBAIT_TOOLTIP = true;

const CLICKBAIT_KEYWORDS = /(you-won['’]?t-believe|what-happened-next|shocking|amazing|secret|surprising|bizarre|wild|reasons|things|tricks|went-viral|stuns?)/i;

type HeadlineAnalysis = {
    isClickbait: boolean;
    accurateHeadline: string | null;
};

export default defineContentScript({
    matches: SUPPORTED_SITES.map(site => `*://*.${site}/*`),
    main() {
        const site = getSupportedSite(window.location.hostname);
        if (!site) {
            return;
        }


        const tooltip = createTooltipController();
        const cachedAnalyses = new Map<string, HeadlineAnalysis>();
        const inFlightAnalyses = new Map<string, Promise<HeadlineAnalysis>>();

        let activeAnchor: HTMLAnchorElement | null = null;
        let activeHeadlineUrl: string | null = null;
        let activeRequestId = 0;

        const clearActiveHover = () => {
            activeAnchor = null;
            activeHeadlineUrl = null;
            activeRequestId += 1;
            tooltip.hide();
        };

        const getCachedAnalysis = (url: string): HeadlineAnalysis | null => {
            const cached = cachedAnalyses.get(url);
            if (!cached) {
                return null;
            }

            cachedAnalyses.delete(url);
            cachedAnalyses.set(url, cached);
            return cached;
        };

        const setCachedAnalysis = (url: string, analysis: HeadlineAnalysis) => {
            if (cachedAnalyses.has(url)) {
                cachedAnalyses.delete(url);
            }

            cachedAnalyses.set(url, analysis);

            while (cachedAnalyses.size > MAX_CACHED_HEADLINES) {
                const oldestKey = cachedAnalyses.keys().next().value;

                if (!oldestKey) {
                    break;
                }

                cachedAnalyses.delete(oldestKey);
            }
        };

        const loadHeadlineAnalysis = (url: string): Promise<HeadlineAnalysis> => {
            const cached = getCachedAnalysis(url);
            if (cached) {
                return Promise.resolve(cached);
            }

            const inFlight = inFlightAnalyses.get(url);
            if (inFlight) {
                return inFlight;
            }

            const request = analyzeHeadline(url)
                .then((analysis) => {
                    setCachedAnalysis(url, analysis);
                    return analysis;
                }).finally(() => {
                    inFlightAnalyses.delete(url);
                });

            inFlightAnalyses.set(url, request);
            return request;
        };

        const renderAnalysis = (anchor: HTMLAnchorElement, analysis: HeadlineAnalysis) => {
            if (analysis.isClickbait && analysis.accurateHeadline) {
                tooltip.showHeadline(anchor, analysis.accurateHeadline);
                return;
            }

            if (SHOW_NON_CLICKBAIT_TOOLTIP) {
                tooltip.showNotClickbait(anchor);
                return;
            }

            tooltip.hide();
        };

        const handleSupportedHeadlineHover = (anchor: HTMLAnchorElement, headlineUrl: string) => {
            if (activeAnchor === anchor && activeHeadlineUrl === headlineUrl) {
                tooltip.reposition(anchor);
                return;
            }

            activeAnchor = anchor;
            activeHeadlineUrl = headlineUrl;

            const requestId = ++activeRequestId;
            const cached = getCachedAnalysis(headlineUrl);

            if (cached) {
                renderAnalysis(anchor, cached);
                return;
            }

            tooltip.showLoading(anchor);

            loadHeadlineAnalysis(headlineUrl).then((analysis) => {
                if (requestId !== activeRequestId
                    || activeAnchor !== anchor
                    || activeHeadlineUrl !== headlineUrl
                    || !anchor.isConnected
                    || !anchor.matches(":hover")
                ) {
                    return;
                }

                renderAnalysis(anchor, analysis);
            }).catch((error: unknown) => {
                if (requestId !== activeRequestId || activeAnchor !== anchor) {
                    return;
                }

                console.error("Clickbait Detector failed to analyze headline", error);
                tooltip.hide();
            });
        };

        document.addEventListener("pointerover", (event) => {
                const target = event.target;
                if (!(target instanceof Element)) {
                    return;
                }
                const anchor = target.closest<HTMLAnchorElement>("a[href]");
                if (!anchor) {
                    return;
                }
                const headlineUrl = getHoveredHeadlineUrl(anchor, site);
                if (!headlineUrl) {
                    return;
                }

                handleSupportedHeadlineHover(anchor, headlineUrl);
            },
            {passive: true}
        );

        document.addEventListener("pointerout", (event) => {
                if (!activeAnchor) {
                    return;
                }

                const target = event.target;
                if (!(target instanceof Node) || !activeAnchor.contains(target)) {
                    return;
                }

                const relatedTarget = event.relatedTarget;
                if (relatedTarget instanceof Node && activeAnchor.contains(relatedTarget)) {
                    return;
                }

                clearActiveHover();
            },
            {passive: true}
        );

        document.addEventListener("scroll", () => {
                if (!activeAnchor || !activeAnchor.isConnected) {
                    clearActiveHover();
                    return;
                }
                tooltip.reposition(activeAnchor);
            },
            {passive: true, capture: true}
        );

        window.addEventListener("resize", () => {
                if (!activeAnchor || !activeAnchor.isConnected) {
                    clearActiveHover();
                    return;
                }
                tooltip.reposition(activeAnchor);
            },
            {passive: true}
        );

        window.addEventListener("blur", clearActiveHover);
        document.addEventListener("visibilitychange", () => {
            if (document.visibilityState !== "visible") {
                clearActiveHover();
            }
        });

    }
});

async function analyzeHeadline(url: string): Promise<HeadlineAnalysis> {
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
