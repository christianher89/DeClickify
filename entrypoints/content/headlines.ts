import {SUPPORTED_SITES, SupportedSite} from "@/entrypoints/content/index.ts";

/**
 * Site-specific selectors used to locate the nearest story/article container
 * around a hovered anchor element.
 *
 * The container is used as a signal that a link is part of a story card,
 * article list, or homepage news module.
 */
const STORY_CONTAINER_SELECTORS: Record<SupportedSite, string> = {
    "nytimes.com": "article, .story-wrapper, .story-body, section[class*='story'], div[class*='story']",
    "foxnews.com": "article.article, article, [class*='article'], [class*='story']",
    "cnn.com": "article, [class*='container__item'], [class*='lead-package'], [class*='lead-plus-headlines'], [class*='card']",
    "buzzfeed.com": "article.card.story-card, article[class*='story-card'], article[class*='singleCard_feedArticle'], article, [class*='feed-card']",
    "bbc.com": "main article, main section, [class*='promo'], [class*='card']",
    "nbcnews.com": "article, .story-item, .headline-item-container, .headline-large, .headline-standard, .related-content-tease",
    "cbsnews.com": "article.item, article, .component__item-wrapper, .list-grid, [class*='item--type-article']",
    "finance.yahoo.com": "article, li.notification-list-item, [class*='story'], [class*='content'], [class*='stream'], [class*='hero']",
    "people.com": "article, section, .article-list__item, .mntl-card-list-items, .news-feed, .secondary-block, .four-post__content, .six-post__content",
    "msn.com": "article",
    "usatoday.com": "article, main .gnt_pr, main .gnt_rr, main .gnt_m, main .gnt_m_tt, main .gnt_m_sb",
    "apnews.com": "article, .PagePromo, .PagePromo-content, [class*='PagePromo'], [class*='FeedCard']",
    "nypost.com": "article, .story, .module, .layout__item",
    "dailymail.com": "article, div.article, [class*='article'], [class*='article-child'], [class*='linkro']",
    "cnbc.com": "article, .FeaturedCard-container, .LatestNews-item, .TrendingNowItem-storyItem, [class*='Card'], [class*='LatestNews']",
    "theguardian.com": "article, section, li, [class*='fc-item'], [class*='card'], [class*='sublinks']",
    "npr.org": "article, .bucketwrap, .promocard, .story-wrap, .story-text, .list__item",
    "businessinsider.com": "article.tout, article, .tout-text, .tout-layout, .stack-item, [class*='tout']",
    "drudgereport.com": "#dr_hu_container_left, #dr_hu_container_center, #dr_hu_container_right, #dr_hu_container_bottom_left, #dr_hu_container_bottom_right",
    "forbes.com": "article, [class*='article'], [class*='stream'], [class*='editorial'], [class*='content'], [class*='card']",
    "reuters.com": "article, li, [class*='story-card-module'], [class*='story-cluster-module'], [class*='title-module']",
    "thehill.com": "article, .featured-cards__headline_list-right--bottom, .homepage-video-hero-right-rail--top-story, .homepage-video-hero-right-rail--more-stories, .most-popular-item, .list-item",
    "politico.com": "article, .media-item__summary, .slider__slide, .story-frag, .headline, [class*='media-item']",
    "newsweek.com": "article, [class*='ContentTile'], [class*='ContentHub'], [class*='MainStage']",
    "aljazeera.com": "article, .article-card, .article-trending, .card-opinion-alternate, [class*='article-card'], [class*='trending']",
    "huffpost.com": "article, .card, .card__text, .card__headlines, .splash-card, [class*='card__headline']",
    "wsj.com": "article, [class*='StyledStack'], [class*='BulletsContainer'], [class*='CardWrapper'], [class*='Lead']",
    "washingtonpost.com": "article, .card, .headline, [class*='hpgrid-item'], [class*='card-top'], [class*='card-left']",
    "the-sun.com": "article, .story, .story__copy-container, [class*='story__'], [class*='teaser']",
    "breitbart.com": "article, .side-article-title, [class*='article'], [class*='post'], [class*='title']",
    "bloomberg.com": "article, section, [class*='StoryBlock'], [class*='Headline_'], [class*='LineupContent'], [class*='Card_']",
    "abcnews.com": "article, section, li, [class*='headline'], [class*='story'], [class*='card'], [class*='content'], [class*='item']",
    "theatlantic.com": "article, [class*='Lede_'], [class*='PromoItem'], [class*='Offlede'], [class*='QuadBelt']",
    "latimes.com": "article, .promo-title, .timeline-item, .promo-media, [class*='promo'], [class*='timeline']",
    "sfgate.com": "article, [class*='grid'], [class*='alertBarHeadline'], [class*='content'], [class*='story'], [class*='card']",
    "thedailybeast.com": "article, [class*='card1'], [class*='card2'], [class*='card-3'], [class*='headline'], [class*='story'], [class*='feed']",
    "independent.co.uk": "article, li, [class*='content'], [class*='title'], [class*='story'], [class*='card']",
};

/**
 * Generic text snippets that are typically not article headlines.
 * Used both for direct exclusion and short-circuit validation.
 */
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

/**
 * Credit/byline-like text that should not be treated as the headline itself.
 */
const CREDIT_TEXT_PATTERNS = [
    /associated press/i,
    /reuters/i,
    /getty/i,
    /the new york times/i,
    /cnn/i,
    /ap$/i,
    /^[^\n]{1,80}\/(?:ap|reuters|getty|cnn|associated press|the new york times)$/i,
];

/**
 * Paths that are typically utility or navigation destinations, not articles.
 */
const UTILITY_PATH_PATTERNS = [
    /^\/subscription(?:\/|$)/,
    /^\/account(?:\/|$)/,
    /^\/auth(?:\/|$)/,
    /^\/login(?:\/|$)/,
    /^\/search(?:\/|$)/,
    /^\/newsletters?(?:\/|$)/,
    /^\/help(?:\/|$)/,
    /^\/games?(?:\/|$)/,
    /^\/tips(?:\/|$)/,
    /^\/watch(?:\/|$)/,
    /^\/videos?(?:\/|$)/,
    /^\/audio(?:\/|$)/,
    /^\/photos?(?:\/|$)/,
    /^\/radio(?:\/|$)/,
    /^\/weather(?:\/|$)/,
    /^\/quote(?:\/|$)/,
    /^\/watchlist(?:\/|$)/,
    /^\/crosswords(?:\/|$)/,
    /^\/membership(?:\/|$)/,
    /^\/podcasts?(?:\/|$)/,
];

/**
 * Returns the normalized supported site key from a hostname.
 *
 * @param hostname - The current page or link hostname.
 * @returns The matching supported site suffix, or `null` if unsupported.
 */
export function getSupportedSite(hostname: string): SupportedSite | null {
    for (const site of SUPPORTED_SITES) {
        if (hostname.endsWith(site)) {
            return site;
        }
    }

    return null;
}

/**
 * Main entry point for hover classification:
 * validates an anchor as a likely news headline link for a given site.
 *
 * Pipeline:
 * 1) reject invalid hrefs
 * 2) resolve and validate article-like URL
 * 3) inspect DOM context for exclusions
 * 4) validate displayed text as headline-like
 * 5) score candidate using generic and site-specific signals
 * 6) normalize accepted URL
 *
 * @param anchor - Hovered `<a>` element.
 * @param site - Supported site currently being analyzed.
 * @returns A normalized article URL string, or `null` if not a valid headline target.
 */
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

/**
 * Returns `true` for links that should be ignored immediately.
 */
function isIgnoredHref(href: string): boolean {
    return href.startsWith("#") || /^(javascript:|mailto:|tel:)/i.test(href);
}

/**
 * Parses and validates a link as an article candidate URL for the provided site.
 *
 * @param href - Raw link href (absolute or relative).
 * @param site - Site context for allow-list/path heuristics.
 * @returns Parsed URL when valid, otherwise `null`.
 */
function toArticleUrl(href: string, site: SupportedSite): URL | null {
    let url: URL;

    try {
        url = new URL(href, window.location.href);
    } catch {
        return null;
    }

    if (!["http:", "https:",].includes(url.protocol)
        || !isAllowedHeadlineTarget(url, site)
        || UTILITY_PATH_PATTERNS.some((pattern) => pattern.test(url.pathname))
        || url.searchParams.has("open_comments")
        || !looksLikeArticlePath(url, site)) {
        return null;
    }

    return url;
}

/**
 * Finds the nearest story container around an anchor for the current site.
 */
function getStoryContainer(anchor: HTMLAnchorElement, site: SupportedSite): Element | null {
    return anchor.closest(STORY_CONTAINER_SELECTORS[site]);
}

/**
 * Applies context-level exclusions that indicate non-headline links:
 * bylines, ads, nav/footer links, pagination, and site-specific false positives.
 *
 * @returns `true` when this anchor should be rejected.
 */
function isExcludedContext(anchor: HTMLAnchorElement, storyContainer: Element | null,
                           url: URL, site: SupportedSite): boolean {
    const rawText = cleanText(anchor.textContent ?? "");
    const lowerText = rawText.toLowerCase();
    const classBlob = getAttributeBlob(anchor);
    const storyContainerBlob = storyContainer ? getAttributeBlob(storyContainer) : "";

    if (EXCLUDED_TEXT_PATTERNS.some((pattern) => pattern.test(rawText))
        || CREDIT_TEXT_PATTERNS.some((pattern) => pattern.test(rawText))
        || /^\d+$/.test(rawText) || isLikelyByline(rawText)
        || /comment/i.test(lowerText) || /open_comments=on/i.test(url.search)
        || /(author|byline|credit|caption|comment|comments|meta|stats)/i.test(classBlob)
        || /(sponsored|promo|advertiser|newsletter|masthead|ticker)/i.test(classBlob)
        || anchor.closest("footer")
        || (!storyContainer && anchor.closest("header, nav"))
        || anchor.closest("[aria-label*='advert' i], [id*='advert' i], [class*='advert' i], [id^='ad-'], [class^='ad-'], [class*=' ad-']")
        || anchor.closest("[aria-label*='pagination' i], [class*='pagination' i], [class*='pager' i]")) {
        return true;
    }
    switch (site) {
        case "cnn.com":
            return /container__link--type-(video|vertical-video|card)/.test(anchor.className.toString());
        case "nbcnews.com":
            return /(quick-links|item-type-video)/i.test(classBlob);
        case "finance.yahoo.com":
            return /(quote-header|ticker|watchlist|market-data)/i.test(classBlob);
        case "msn.com":
            return /\/vi-[a-z0-9]+$/i.test(url.pathname);
        case "wsj.com":
            return /(TickerLink|market-data)/i.test(classBlob);
        case "cnbc.com":
            return /(CNBCPRO|pro-content|video)/i.test(`${classBlob} ${storyContainerBlob}`);
        case "drudgereport.com":
            return !/dr_hu_container_/i.test(storyContainerBlob);
        case "forbes.com":
            return /(paid program|brandvoice|forbesvideo)/i.test(`${rawText} ${classBlob} ${storyContainerBlob}`);
        case "politico.com":
            return url.pathname.startsWith("/www.politico.eu/");
        case "thehill.com":
            return url.pathname.startsWith("/newsletters/");
        case "the-sun.com":
            return /(story__data-item|sponsored stories|sponsored)/i.test(`${rawText} ${classBlob} ${storyContainerBlob}`);
        case "breitbart.com":
            return url.pathname.startsWith("/author/") || /\bbyC\b/.test(classBlob) || url.hash === "#disqus_thread";
        case "latimes.com":
            return url.pathname.startsWith("/about/") || /^\/0{4,}/.test(url.pathname);
        case "sfgate.com":
            return /(sponsor content|ntv-headline-anchor|cardbyline)/i.test(`${rawText} ${classBlob} ${storyContainerBlob}`);
        case "thedailybeast.com":
            return url.pathname.startsWith("/author/") || url.pathname.startsWith("/category/");
        case "foxnews.com":
            return url.pathname.startsWith("/video");
    }

    return false;
}

/**
 * Extracts best-effort headline text from an anchor.
 * Prefers nearby heading tags over raw anchor text.
 */
function getHeadlineText(anchor: HTMLAnchorElement): string {
    const heading = anchor.querySelector("h1, h2, h3, h4, h5, h6") ?? anchor.closest("h1, h2, h3, h4, h5, h6");
    if (heading) {
        return cleanText(heading.textContent ?? "");
    }
    return cleanText(anchor.textContent ?? "");
}

/**
 * Lightweight headline text quality gate.
 * Rejects empty, utility-like, or too-short text fragments.
 */
function isHeadlineLikeText(text: string): boolean {
    if (!text
        || EXCLUDED_TEXT_PATTERNS.some((pattern) => pattern.test(text))) {
        return false;
    }

    const words = text.split(/\s+/).filter(Boolean);

    if (words.length < 3 && text.length < 24
        || words.length < 4 && text.length < 18) {
        return false;
    }

    const uppercaseRatio = getUppercaseRatio(text);

    return !(uppercaseRatio > 0.8 && words.length <= 4 && text.length < 26);
}

/**
 * Computes a confidence score for a headline candidate using:
 * - generic structural signals (main/article/heading/container)
 * - URL/article-path signals
 * - site-specific CSS/path heuristics
 *
 * @returns Integer score; callers enforce threshold.
 */
function scoreHeadlineCandidate(anchor: HTMLAnchorElement, storyContainer: Element | null,
                                headlineText: string, url: URL, site: SupportedSite): number {
    let score = 0;
    const words = headlineText.split(/\s+/).filter(Boolean);
    const classBlob = [getAttributeBlob(anchor), storyContainer ? getAttributeBlob(storyContainer) : ""].join(" ");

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
    if (looksLikeArticlePath(url, site)) {
        score += 1;
    }
    if (site === "nytimes.com" && storyContainer && /story-(wrapper|body)/i.test(getAttributeBlob(storyContainer))) {
        score += 1;
    } else if (site === "foxnews.com" && anchor.closest("h1.title, h2.title, h3.title")) {
        score += 2;
    } else if (site === "cnn.com") {
        const anchorClass = anchor.className.toString();

        if (/container__link--type-(article|live-story)/.test(anchorClass)) {
            score += 2;
        } else if (/container__title-url/.test(anchorClass)) {
            score += 1;
        }
    } else if (site === "buzzfeed.com") {
        const anchorClass = anchor.className.toString();

        if (/js-card__link/.test(anchorClass)) {
            score += 2;
        }

        if (storyContainer && /(story-card|singleCard_feedArticle|featured-card)/i.test(getAttributeBlob(storyContainer))) {
            score += 1;
        }
    } else if (site === "bbc.com" && anchor.closest("main") && /(^|\s)sc-[a-z0-9-]+/i.test(anchor.className.toString())) {
        score += 2;
    } else if (site === "nbcnews.com" && /(headline|story-item|related-content-tease|multistoryline)/i.test(classBlob)) {
        score += 2;
    } else if (site === "cbsnews.com" && /(item__anchor|item--type-article|list-grid|component__item-wrapper)/i.test(classBlob)) {
        score += 2;
    } else if (site === "finance.yahoo.com" && /(titles|story|stream|content|hero|notification-list-item)/i.test(classBlob)) {
        score += 2;
    } else if (site === "people.com" && /(mntl|article-list__link|news-feed__content-link|secondary-block__singleStory|primary-block__topStory|card--featured|mntl-card-list-items|single-story|news-feed)/i.test(classBlob)) {
        score += 2;
    } else if (site === "msn.com" && anchor.closest("article")) {
        score += 1;
    } else if (site === "usatoday.com" && /gnt_/i.test(classBlob)) {
        score += 2;
    } else if (site === "apnews.com" && /(PagePromo|FeedCard|PageList|\bLink\b)/i.test(classBlob)) {
        score += 2;
    } else if (site === "nypost.com" && /(story__link|story--|module--)/i.test(classBlob)) {
        score += 2;
    } else if (site === "dailymail.com" && /(article|linkro|article-child)/i.test(classBlob)) {
        score += 2;
    } else if (site === "wsj.com" && /(CardLink|StyledStack|BulletsContainer|StyledLink)/i.test(classBlob)) {
        score += 2;
    } else if (site === "washingtonpost.com" && /(headline|card-top|card-left|hpgrid-item|wrap-text)/i.test(classBlob)) {
        score += 2;
    } else if (site === "cnbc.com" && /(FeaturedCard|LatestNews|TrendingNowItem)/i.test(classBlob)) {
        score += 2;
    } else if (site === "theguardian.com" && anchor.closest("main")) {
        score += 1;
    } else if (site === "npr.org" && /(story-text|story-wrap|bucketwrap|promocard)/i.test(classBlob)) {
        score += 2;
    } else if (site === "businessinsider.com" && /(tout-title-link|\btout\b|tout-layout|tout-text)/i.test(classBlob)) {
        score += 2;
    } else if (site === "drudgereport.com" && /dr_hu_container_/i.test(classBlob)) {
        score += 2;
    } else if (site === "forbes.com" && (anchor.closest("h3") || url.pathname.startsWith("/sites/"))) {
        score += 1;
    } else if (site === "reuters.com" && /(story-card-module|title-module|link-module|story-cluster-module)/i.test(classBlob)) {
        score += 2;
    } else if (site === "thehill.com" && /(featured-cards|homepage-video-hero-right-rail|most-popular-item|list-item__link)/i.test(classBlob)) {
        score += 2;
    } else if (site === "politico.com" && /(slider__card|media-item__title|headline|js-tealium-tracking)/i.test(classBlob)) {
        score += 2;
    } else if (site === "newsweek.com" && /(NewsweekLink|ContentTile|ContentHub|MainStage)/i.test(classBlob)) {
        score += 2;
    } else if (site === "aljazeera.com" && /(article-card|article-trending|u-clickable-card|card-opinion-alternate)/i.test(classBlob)) {
        score += 2;
    } else if (site === "huffpost.com" && /(card__headline|card__headlines|splash__headline__link|splash-card)/i.test(classBlob)) {
        score += 2;
    } else if (site === "the-sun.com" && /(story__copy-container|story__headline|story__title|story__item)/i.test(classBlob)) {
        score += 2;
    } else if (site === "breitbart.com" && /(side-article-title|has-thumb|\bheadline\b|\btitle\b)/i.test(classBlob)) {
        score += 2;
    } else if (site === "bloomberg.com" && /(StoryBlock|Headline_|LineupContent|Card_)/i.test(classBlob)) {
        score += 2;
    } else if (site === "abcnews.com") {
        if (/(story|wireStory|live-updates)/i.test(url.pathname)) {
            score += 2;
        }
        if (url.searchParams.has("id")) {
            score += 1;
        }
    } else if (site === "theatlantic.com" && /(Lede_|PromoItem|Offlede|QuadBelt|titleLink)/i.test(classBlob)) {
        score += 2;
    } else if (site === "latimes.com") {
        if (anchor.closest("h1.promo-title, h2.promo-title, h3.promo-title")) {
            score += 2;
        } else if (/(promo-title|timeline-item|timeline-title)/i.test(classBlob)) {
            score += 1;
        }
    } else if (site === "sfgate.com" && /(grid col1-min|alertBarHeadline|text-two-line)/i.test(classBlob)) {
        score += 2;
    } else if (site === "thedailybeast.com" && /(card1__headline|card2__headline|card-3-container|headline)/i.test(classBlob)) {
        score += 2;
    } else if (site === "independent.co.uk" && /(\btitle\b|content-media|\bcontent\b|sc-j7wso4)/i.test(classBlob)) {
        score += 2;
    }

    return score;
}

/**
 * Site-aware URL path classifier for article-like pages.
 *
 * Uses strict per-site URL templates when known and a permissive fallback
 * heuristic for unsupported/less-structured patterns.
 */
function looksLikeArticlePath(url: URL, site: SupportedSite): boolean {
    const segments = getPathSegments(url);
    const lastSegment = segments.at(-1) ?? "";

    switch (site) {
        case "the-sun.com":
            return segments.length >= 3 && /^\d{6,}$/.test(segments[1] ?? "") && lastSegment.length >= 10;
        case "breitbart.com":
            return segments.length >= 5
                && /^\d{4}$/.test(segments[1] ?? "")
                && /^\d{2}$/.test(segments[2] ?? "")
                && /^\d{2}$/.test(segments[3] ?? "")
                && lastSegment.includes("-");
        case "bloomberg.com":
            return ["news", "opinion"].includes(segments[0] ?? "")
                && segments[1] === "articles"
                && /^\d{4}-\d{2}-\d{2}$/.test(segments[2] ?? "");
        case "abcnews.com":
            return (url.searchParams.has("id") && /(story|live-updates)/i.test(url.pathname))
                || /\/wireStory\//i.test(url.pathname);
        case "theatlantic.com":
            return segments.length >= 5
                && /^\d{4}$/.test(segments[1] ?? "")
                && /^\d{2}$/.test(segments[2] ?? "")
                && /^\d{5,}$/.test(lastSegment);
        case "latimes.com": {
            const storyIndex = segments.indexOf("story");
            const liveIndex = segments.indexOf("live");

            return (storyIndex >= 1 && /^\d{4}-\d{2}-\d{2}$/.test(segments[storyIndex + 1] ?? ""))
                || (liveIndex >= 1 && (segments[liveIndex + 1] ?? "").length >= 8);
        }
        case "sfgate.com":
            return segments.length >= 3
                && segments[1] === "article"
                && /-\d+\.php$/i.test(lastSegment);
        case "thedailybeast.com":
            return segments.length === 1 && lastSegment.includes("-") && lastSegment.length >= 20;
        case "independent.co.uk":
            return segments.length >= 2 && /-[a-z]\d+\.html$/i.test(lastSegment);
        case "bbc.com":
            return /^(news|sport|culture|future|travel|worklife|reel|newsbeat)$/.test(segments[0] ?? "");
        case "nbcnews.com":
            return /-rcna\d+$/i.test(lastSegment);
        case "cbsnews.com":
            return segments[0] === "news" && lastSegment.length > 0;
        case "finance.yahoo.com":
            return segments.includes("article") || segments.includes("articles");
        case "people.com":
            return /-\d{6,}$/.test(lastSegment);
        case "msn.com":
            return /\/ar-[a-z0-9]+$/i.test(url.pathname);
        case "usatoday.com":
            return segments[0] === "story" && /\d+$/.test(lastSegment);
        case "apnews.com":
            return segments[0] === "article" && lastSegment.length >= 12;
        case "nypost.com":
            return segments.length >= 5 && /^\d{4}$/.test(segments[0] ?? "") && /^\d{2}$/.test(segments[1] ?? "") && /^\d{2}$/.test(segments[2] ?? "");
        case "dailymail.com":
            return /\/article-\d+/i.test(url.pathname);
        case "cnbc.com":
            return /\/\d{4}\/\d{2}\/\d{2}\//.test(url.pathname) && lastSegment.endsWith(".html");
        case "theguardian.com":
            return segments.length >= 4 && (["live", "ng-interactive"].includes(segments[1] ?? "") || /^\d{4}$/.test(segments[1] ?? ""));
        case "npr.org":
            return /^\d{4}$/.test(segments[0] ?? "")
                && /^\d{2}$/.test(segments[1] ?? "")
                && /^\d{2}$/.test(segments[2] ?? "")
                && /^(?:nx|g)-s1-\d+$/i.test(segments[3] ?? "");
        case "businessinsider.com":
            return /-\d{4}-\d{1,2}$/.test(lastSegment);
        case "drudgereport.com":
            return normalizeHostname(url.hostname) !== "drudgereport.com"
                && segments.length >= 1
                && (lastSegment.includes("-") || /\d/.test(url.pathname) || lastSegment.endsWith(".html") || segments.length >= 2);
        case "forbes.com":
            return segments[0] === "sites"
                && /^\d{4}$/.test(segments[2] ?? "")
                && /^\d{2}$/.test(segments[3] ?? "")
                && /^\d{2}$/.test(segments[4] ?? "");
        case "reuters.com":
            return /-\d{4}-\d{2}-\d{2}$/.test(lastSegment);
        case "thehill.com":
            return segments.length >= 3 && /^\d+-/.test(segments[2] ?? "") && segments[0] !== "newsletters";
        case "politico.com":
            return ["news", "magazine"].includes(segments[0] ?? "")
                && /^\d{4}$/.test(segments[1] ?? "")
                && /^\d{2}$/.test(segments[2] ?? "")
                && /^\d{2}$/.test(segments[3] ?? "")
                && /-\d{8}$/.test(lastSegment);
        case "newsweek.com":
            return /-\d{8}$/.test(lastSegment);
        case "aljazeera.com":
            return segments.length >= 5
                && /^\d{4}$/.test(segments[1] ?? "")
                && /^\d{1,2}$/.test(segments[2] ?? "")
                && /^\d{1,2}$/.test(segments[3] ?? "");
        case "huffpost.com":
            return segments[0] === "entry" && /_[nl]_[a-z0-9]+$/i.test(url.pathname);
        case "wsj.com":
            return !["market-data", "video", "podcasts", "newsletters"].includes(segments[0] ?? "")
                && segments.length >= 1
                && lastSegment.includes("-")
                && lastSegment.length >= 12;
        case "washingtonpost.com":
            return segments.length >= 3
                && ((/^\d{4}$/.test(segments[1] ?? "") && /^\d{2}$/.test(segments[2] ?? ""))
                    || /_story\.html$/.test(lastSegment));
        default:
            break;
    }

    return segments.length >= 2 && (lastSegment.includes("-") || /\d/.test(url.pathname) || lastSegment.endsWith(".html") || lastSegment.length >= 12);
}

/**
 * Returns a normalized URL string by removing hash fragments and
 * common tracking/query-noise parameters.
 */
function normalizeArticleUrl(url: URL): string {
    const normalized = new URL(url.toString());

    normalized.hash = "";

    for (const key of [...normalized.searchParams.keys()]) {
        if (key.startsWith("utm_") || ["origin", "source", "cmpid", "cmp", "_intcmp", "open_comments", "tsrc", "ocid", "cvid", "itid", "mod", "ncid", "guccounter"].includes(key)) {
            normalized.searchParams.delete(key);
        }
    }

    return normalized.toString();
}

/**
 * Validates links match current site.
 *
 * `drudgereport.com` is intentionally special-cased to allow external links.
 */
function isAllowedHeadlineTarget(url: URL, site: SupportedSite): boolean {
    if (site === "drudgereport.com") {
        return normalizeHostname(url.hostname) !== "drudgereport.com";
    }

    return getSupportedSite(url.hostname) === site;
}

function getPathSegments(url: URL): string[] {
    return url.pathname.split("/").filter(Boolean);
}

function normalizeHostname(hostname: string): string {
    return hostname.replace(/^www\./, "").toLowerCase();
}

/**
 * Extracts key identifying attributes into a searchable text blob.
 */
function getAttributeBlob(element: Element): string {
    return [element.className, element.id, element.getAttribute("aria-label")]
        .filter((value): value is string => typeof value === "string" && value.length > 0)
        .join(" ");
}

/**
 * Sanitizes raw text by stripping HTML-like tags and collapsing whitespace.
 */
function cleanText(value: string): string {
    return value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Computes uppercase-letter ratio over alphabetic characters only.
 */
function getUppercaseRatio(value: string): number {
    const letters = value.match(/[A-Za-z]/g) ?? [];

    if (letters.length === 0) {
        return 0;
    }

    const uppercaseLetters = value.match(/[A-Z]/g) ?? [];
    return uppercaseLetters.length / letters.length;
}

/**
 * Heuristic detector for byline-like personal names
 * (e.g., "Jane Doe", "John A. Smith").
 */
function isLikelyByline(text: string): boolean {
    return /^[A-Z][a-z'’.-]+(?: [A-Z][a-z'’.-]+){1,2}$/.test(text);
}