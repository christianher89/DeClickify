import {getHoveredHeadlineUrl, getSupportedSite} from "./headlines";
import {createTooltipController} from "./tooltip.ts";
import {analyzeHeadline, HeadlineAnalysis} from "./analyzer.ts";

/**
 * Supported publisher domains for content-script activation and headline detection.
 *
 * The content script's `matches` patterns are derived from this list.
 */
export const SUPPORTED_SITES = [
    "nytimes.com",
    "foxnews.com",
    "cnn.com",
    "buzzfeed.com",
    "bbc.com",
    "nbcnews.com",
    "cbsnews.com",
    "finance.yahoo.com",
    "people.com",
    "msn.com",
    "usatoday.com",
    "apnews.com",
    "nypost.com",
    "dailymail.com",
    "cnbc.com",
    "theguardian.com",
    "npr.org",
    "businessinsider.com",
    "drudgereport.com",
    "forbes.com",
    "reuters.com",
    "thehill.com",
    "politico.com",
    "newsweek.com",
    "aljazeera.com",
    "huffpost.com",
    "wsj.com",
    "washingtonpost.com",
    "the-sun.com",
    "breitbart.com",
    "bloomberg.com",
    "abcnews.com",
    "theatlantic.com",
    "latimes.com",
    "sfgate.com",
    "thedailybeast.com",
    "independent.co.uk",
] as const;
export type SupportedSite = typeof SUPPORTED_SITES[number];

const MAX_CACHED_HEADLINES = 20;

/**
 * When true, show a positive "not clickbait" tooltip for non-clickbait links.
 * When false, non-clickbait links show no tooltip.
 */
const SHOW_NON_CLICKBAIT_TOOLTIP = true;

export default defineContentScript({
    matches: SUPPORTED_SITES.map(site => `*://*.${site}/*`),

    /**
     * Entry point for the content script lifecycle.
     *
     * Responsibilities:
     * - Detect hovered article links supported by the current site
     * - Request clickbait analysis with deduplication + caching
     * - Render and reposition tooltip based on hover state
     * - Guard against stale async responses as hover targets change
     */
    main() {
        const site = getSupportedSite(window.location.hostname);
        if (!site) {
            return;
        }

        const tooltip = createTooltipController();

        /**
         * LRU-like cache keyed by canonical headline URL.
         * Re-inserting on read/write moves entries to the end (most recently used).
         */
        const cachedAnalyses = new Map<string, HeadlineAnalysis>();

        /**
         * Tracks in-flight requests keyed by URL to avoid duplicate analysis calls.
         */
        const inFlightAnalyses = new Map<string, Promise<HeadlineAnalysis>>();

        /**
         * Current hover state.
         */
        let activeAnchor: HTMLAnchorElement | null = null;
        let activeHeadlineUrl: string | null = null;

        /**
         * Monotonic counter used to invalidate stale async responses when hover changes.
         */
        let activeRequestId = 0;

        const clearActiveHover = () => {
            activeAnchor = null;
            activeHeadlineUrl = null;
            activeRequestId += 1;
            tooltip.hide();
        };

        /**
         * Reads a cached analysis and marks it as recently used.
         *
         * @param url Canonical headline URL.
         * @returns Cached analysis or null if absent.
         */
        const getCachedAnalysis = (url: string): HeadlineAnalysis | null => {
            const cached = cachedAnalyses.get(url);
            if (!cached) {
                return null;
            }

            // Refresh recency for LRU eviction.
            cachedAnalyses.delete(url);
            cachedAnalyses.set(url, cached);
            return cached;
        };

        /**
         * Inserts/updates cached analysis and evicts oldest entries past cache cap.
         *
         * @param url Canonical headline URL.
         * @param analysis Computed headline analysis.
         */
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

        /**
         * Returns analysis for a URL using:
         * 1) cache hit, then
         * 2) in-flight request reuse, then
         * 3) fresh analyzer request.
         *
         * @param url Canonical headline URL.
         * @returns Promise resolving to analysis result.
         */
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
                tooltip.showHeadline(anchor, analysis.accurateHeadline, analysis.clickbaitScore);
                return;
            }

            if (SHOW_NON_CLICKBAIT_TOOLTIP) {
                tooltip.showNotClickbait(anchor);
                return;
            }

            tooltip.hide();
        };

        /**
         * Handles hover over a site-supported headline anchor.
         *
         * Behavior:
         * - Repositions tooltip if hovering same anchor/URL
         * - Uses cache immediately when available
         * - Shows loading state while awaiting async analysis
         * - Ignores stale responses after hover target changes
         *
         * @param anchor The hovered `<a>` element.
         * @param headlineUrl Canonical URL to analyze.
         */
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
                // Ignore stale results when hover target changed or pointer left anchor.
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
                // Ignore errors from stale requests.
                if (requestId !== activeRequestId || activeAnchor !== anchor) {
                    return;
                }

                console.error("DeClickify failed to analyze headline", error);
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

        /**
         * Clears hover state when pointer leaves active anchor subtree.
         */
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

        /**
         * Keeps tooltip aligned during scroll; hides if active anchor is detached.
         */
        document.addEventListener("scroll", () => {
                if (!activeAnchor || !activeAnchor.isConnected) {
                    clearActiveHover();
                    return;
                }
                tooltip.reposition(activeAnchor);
            },
            {passive: true, capture: true}
        );

        /**
         * Keeps tooltip aligned on viewport resize; hides if active anchor is detached.
         */
        window.addEventListener("resize", () => {
                if (!activeAnchor || !activeAnchor.isConnected) {
                    clearActiveHover();
                    return;
                }
                tooltip.reposition(activeAnchor);
            },
            {passive: true}
        );

        /**
         * Clear state when page loses focus or tab becomes hidden.
         */
        window.addEventListener("blur", clearActiveHover);
        document.addEventListener("visibilitychange", () => {
            if (document.visibilityState !== "visible") {
                clearActiveHover();
            }
        });

    }
});