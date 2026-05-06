import { createLogState, getHoveredHeadlineUrl, getSupportedSite, rememberLoggedUrl, shouldSkipDuplicateLog } from "./headlines";

export default defineContentScript({
    matches: ["*://*.nytimes.com/*", "*://*.foxnews.com/*", "*://*.cnn.com/*", "*://*.buzzfeed.com/*"],
    main() {
        const site = getSupportedSite(window.location.hostname);

        if (!site) {
            return;
        }

        const lastLogged = createLogState();

        document.addEventListener(
            "pointerover",
            (event) => {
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

                const now = Date.now();

                if (shouldSkipDuplicateLog(lastLogged, headlineUrl, now)) {
                    return;
                }

                rememberLoggedUrl(lastLogged, headlineUrl, now);
                if (isClickbaitHeadline(headlineUrl)) {
                    console.log("Accurate headline: " + generateAccurateHeadline(headlineUrl));
                } else {
                    console.log("Not clickbait:" + headlineUrl);
                }
            },
            { passive: true },
        );

        console.log("Detecting clickbait...");
    },
});

function isClickbaitHeadline(url: string): boolean {
    // Placeholder for clickbait detection
    return true;
}

function generateAccurateHeadline(url: string): string {
    // Placeholder for accurate headline generation
    return "Placeholder headline for " + url;
}