const TOOLTIP_ID = "declickify-tooltip";
const TOOLTIP_STYLE_ID = "declickify-tooltip-styles";

/**
 * Controller API for managing content-script tooltip lifecycle and content.
 */
export type TooltipController = {
    /**
     * Shows a loading state while headline analysis is in progress.
     */
    showLoading: (anchor: HTMLAnchorElement) => void;

    /**
     * Shows the rewritten headline and optional clickbait score.
     */
    showHeadline: (anchor: HTMLAnchorElement, headline: string, clickbaitScore: number | null) => void;

    /**
     * Shows a "not clickbait" message for a supported headline.
     */
    showNotClickbait: (anchor: HTMLAnchorElement) => void;
    hide: () => void;

    /**
     * Repositions the tooltip relative to the provided anchor element.
     */
    reposition: (anchor: HTMLAnchorElement) => void;
};

/**
 * Creates and returns a tooltip controller used by the content script.
 *
 * The controller:
 * - injects tooltip styles (once),
 * - creates tooltip DOM nodes,
 * - exposes methods to show loading/result states,
 * - keeps tooltip positioned near the hovered link.
 */
export function createTooltipController(): TooltipController {
    injectTooltipStyles();

    const tooltip = document.createElement("div");
    tooltip.id = TOOLTIP_ID;
    tooltip.setAttribute("role", "status");
    tooltip.setAttribute("aria-live", "polite");

    const badge = document.createElement("div");
    badge.className = "declickify__badge";
    badge.textContent = "DeClickify";

    const title = document.createElement("div");
    title.className = "declickify__title";

    const body = document.createElement("div");
    body.className = "declickify__body";

    const loadingBar = document.createElement("div");
    loadingBar.className = "declickify__loading";
    loadingBar.innerHTML = "<div class=\"declickify__loading-bar\"></div>";

    const scores = document.createElement("div");
    scores.className = "declickify__scores";

    tooltip.append(badge, title, body, scores, loadingBar);
    document.documentElement.append(tooltip);

    /**
     * Toggles tooltip visibility via a data attribute consumed by CSS.
     */
    const setVisible = (visible: boolean) => {
        tooltip.dataset.visible = visible ? "true" : "false";
    };

    /**
     * Positions the tooltip near the anchor while keeping it inside viewport bounds.
     */
    const updatePosition = (anchor: HTMLAnchorElement) => {
        const rect = anchor.getBoundingClientRect();
        const spacing = 12;
        const viewportPadding = 12;
        const tooltipWidth = tooltip.offsetWidth;
        const tooltipHeight = tooltip.offsetHeight;

        let left = rect.left + (rect.width / 2) - (tooltipWidth / 2);
        let top = rect.bottom + spacing;

        if (left < viewportPadding) {
            left = viewportPadding;
        }

        if (left + tooltipWidth > window.innerWidth - viewportPadding) {
            left = window.innerWidth - tooltipWidth - viewportPadding;
        }

        if (top + tooltipHeight > window.innerHeight - viewportPadding) {
            top = rect.top - tooltipHeight - spacing;
        }

        if (top < viewportPadding) {
            top = viewportPadding;
        }

        tooltip.style.left = `${Math.round(left)}px`;
        tooltip.style.top = `${Math.round(top)}px`;
    };

    const show = (
        anchor: HTMLAnchorElement,
        nextTitle: string,
        nextBody: string,
        loading: boolean,
        clickbaitScore: number | null = null,
    ) => {
        title.textContent = nextTitle;
        body.textContent = nextBody;
        loadingBar.hidden = !loading;
        if (clickbaitScore != null) {
            scores.hidden = false;
            scores.textContent = `Clickbait: ${clickbaitScore}% `;
        } else {
            scores.hidden = true;
        }
        setVisible(true);
        updatePosition(anchor);
    };

    setVisible(false);

    return {
        showLoading: (anchor) => {
            show(anchor, "Checking headline…", "Generating a clearer summary.", true);
        },
        showHeadline: (anchor, headline, clickbaitScore) => {
            show(anchor, "Improved headline", headline, false, clickbaitScore);
        },
        showNotClickbait: (anchor) => {
            show(anchor, "Headline check", "Not clickbait", false);
        },
        hide: () => {
            setVisible(false);
        },
        reposition: (anchor) => {
            if (tooltip.dataset.visible === "true") {
                updatePosition(anchor);
            }
        },
    };
}

/**
 * Injects tooltip CSS into the page once.
 *
 * The generated styles cover:
 * - tooltip layout and animation,
 * - semantic sections (badge, title, body, scores),
 * - loading shimmer/progress animation.
 */
function injectTooltipStyles(): void {
    if (document.getElementById(TOOLTIP_STYLE_ID)) {
        return;
    }

    const style = document.createElement("style");
    style.id = TOOLTIP_STYLE_ID;
    style.textContent = `
        #${TOOLTIP_ID} {
            position: fixed;
            inset: 0 auto auto 0;
            width: min(320px, calc(100vw - 24px));
            padding: 12px 14px;
            border-radius: 12px;
            background: rgba(17, 24, 39, 0.96);
            color: #f9fafb;
            box-shadow: 0 12px 32px rgba(15, 23, 42, 0.28);
            backdrop-filter: blur(10px);
            border: 1px solid rgba(148, 163, 184, 0.22);
            font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
            line-height: 1.4;
            z-index: 2147483647;
            pointer-events: none;
            opacity: 0;
            visibility: hidden;
            transform: translateY(4px);
            transition: opacity 120ms ease, transform 120ms ease, visibility 120ms ease;
        }

        #${TOOLTIP_ID}[data-visible="true"] {
            opacity: 1;
            visibility: visible;
            transform: translateY(0);
        }

        #${TOOLTIP_ID} .declickify__badge {
            margin-bottom: 8px;
            color: #86efac;
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 0.08em;
            text-transform: uppercase;
        }

        #${TOOLTIP_ID} .declickify__title {
            margin-bottom: 4px;
            font-size: 13px;
            font-weight: 700;
        }

        #${TOOLTIP_ID} .declickify__body {
            font-size: 13px;
            color: rgba(248, 250, 252, 0.94);
            text-wrap: balance;
        }

        #${TOOLTIP_ID} .declickify__loading {
            margin-top: 10px;
            overflow: hidden;
            border-radius: 999px;
            background: rgba(148, 163, 184, 0.18);
            height: 4px;
        }

        #${TOOLTIP_ID} .declickify__loading-bar {
            width: 45%;
            height: 100%;
            border-radius: inherit;
            background: linear-gradient(90deg, #4ade80 0%, #22c55e 45%, #86efac 100%);
            animation: declickify-loading 1s ease-in-out infinite;
            transform-origin: left;
        }

        #${TOOLTIP_ID} .declickify__scores {
            margin-top: 8px;
            font-size: 11px;
            color: rgba(248, 250, 252, 0.6);
            font-variant-numeric: tabular-nums;
        }

        @keyframes declickify-loading {
            0% {
                transform: translateX(-100%);
            }
            100% {
                transform: translateX(240%);
            }
        }
    `;

    document.head.append(style);
}