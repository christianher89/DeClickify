export default defineContentScript({
    matches: ["*://*.google.com/*"],
    main() {
        console.log("Detecting clickbait...");
    },
});
