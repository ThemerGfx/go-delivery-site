(() => {
    "use strict";

    const MAX_REVIEWS = 10;

    const PROVIDERS = {
        google: {
            selector: '[data-reviews-provider="google"]',
            sourceLabel: "Avis Google",
            fallbackAuthor: "Client Google",
            avatarFallback: "G"
        },

        allovoisins: {
            selector: '[data-reviews-provider="allovoisins"]',
            sourceLabel: "Avis AlloVoisins",
            fallbackAuthor: "Client AlloVoisins",
            avatarFallback: "AV",
            fallbackProfileUrl:
                "https://www.allovoisins.com/p/godelivery-1"
        }
    };

    function getInitials(name, fallback = "G") {
        if (!name) {
            return fallback;
        }

        return (
            name
                .trim()
                .split(/\\s+/)
                .slice(0, 2)
                .map(part =>
                    part.charAt(0).toUpperCase()
                )
                .join("") ||
            fallback
        );
    }

    function ratingToNumber(value) {
        if (typeof value === "number") {
            return Math.max(
                0,
                Math.min(
                    5,
                    Math.round(value)
                )
            );
        }

        const map = {
            ONE: 1,
            TWO: 2,
            THREE: 3,
            FOUR: 4,
            FIVE: 5
        };

        return (
            map[value] ||
            Math.max(
                0,
                Math.min(
                    5,
                    Math.round(
                        Number(value) || 5
                    )
                )
            )
        );
    }

    function createStars(rating) {
        const wrapper =
            document.createElement("div");

        const score =
            ratingToNumber(rating);

        wrapper.className =
            "google-review-stars";

        wrapper.setAttribute(
            "aria-label",
            score +
                " étoile" +
                (score > 1 ? "s" : "") +
                " sur 5"
        );

        wrapper.textContent =
            "★".repeat(score) +
            "☆".repeat(
                Math.max(
                    0,
                    5 - score
                )
            );

        return wrapper;
    }

    function formatGoogleDate(value) {
        if (!value) {
            return "";
        }

        const date =
            new Date(value);

        if (
            Number.isNaN(
                date.getTime()
            )
        ) {
            return "";
        }

        try {
            return new Intl.DateTimeFormat(
                "fr-FR",
                {
                    month: "long",
                    year: "numeric"
                }
            ).format(date);
        } catch {
            return "";
        }
    }

    function createAvatar(
        review,
        provider
    ) {
        const config =
            PROVIDERS[provider];

        const avatar =
            document.createElement(
                "div"
            );

        avatar.className =
            "google-review-avatar";

        const name =
            review.author ||
            review.displayName ||
            review.author_name ||
            config.fallbackAuthor;

        const photo =
            provider === "google"
                ? (
                    review.authorPhoto ||
                    review.profilePhotoUrl ||
                    review.author_photo ||
                    ""
                )
                : "";

        if (photo) {
            const img =
                document.createElement(
                    "img"
                );

            img.src = photo;
            img.alt =
                "Photo de profil de " +
                name;

            img.loading = "lazy";
            img.referrerPolicy =
                "no-referrer";

            img.addEventListener(
                "error",
                () => {
                    avatar.textContent =
                        getInitials(
                            name,
                            config.avatarFallback
                        );

                    img.remove();
                },
                { once: true }
            );

            avatar.appendChild(img);
        } else {
            avatar.textContent =
                getInitials(
                    name,
                    config.avatarFallback
                );
        }

        return avatar;
    }

    function getTrack(section) {
        return section.querySelector(
            "[data-reviews-track]"
        );
    }

    function getCards(section) {
        const track =
            getTrack(section);

        if (!track) {
            return [];
        }

        return Array.from(
            track.querySelectorAll(
                ".google-review-card"
            )
        );
    }

    function getVisibleCount() {
        if (
            window.innerWidth <=
            767.98
        ) {
            return 1;
        }

        if (
            window.innerWidth <=
            991.98
        ) {
            return 2;
        }

        return 3;
    }

    function getStep(section) {
        const track =
            getTrack(section);

        const cards =
            getCards(section);

        if (
            !track ||
            !cards.length
        ) {
            return 0;
        }

        const style =
            window.getComputedStyle(
                track
            );

        const gap =
            parseFloat(
                style.columnGap ||
                style.gap
            ) || 0;

        return (
            cards[0]
                .getBoundingClientRect()
                .width +
            gap
        );
    }

    function getCurrentIndex(section) {
        const track =
            getTrack(section);

        const step =
            getStep(section);

        if (
            !track ||
            !step
        ) {
            return 0;
        }

        return Math.round(
            track.scrollLeft /
            step
        );
    }

    function goToIndex(
        section,
        index,
        behavior = "smooth"
    ) {
        const track =
            getTrack(section);

        const cards =
            getCards(section);

        const step =
            getStep(section);

        if (
            !track ||
            !cards.length ||
            !step
        ) {
            return;
        }

        const maxIndex =
            Math.max(
                0,
                cards.length -
                getVisibleCount()
            );

        let target = index;

        if (target > maxIndex) {
            target = 0;
        }

        if (target < 0) {
            target = maxIndex;
        }

        track.scrollTo({
            left: target * step,
            behavior
        });
    }

    function updateDots(section) {
        const container =
            section.querySelector(
                "[data-reviews-dots]"
            );

        if (!container) {
            return;
        }

        const dots =
            container.querySelectorAll(
                "span"
            );

        const current =
            getCurrentIndex(section);

        dots.forEach(
            (dot, index) => {
                dot.classList.toggle(
                    "is-active",
                    index === current
                );
            }
        );
    }

    function buildDots(section) {
        const container =
            section.querySelector(
                "[data-reviews-dots]"
            );

        if (!container) {
            return;
        }

        container.innerHTML = "";

        getCards(section).forEach(
            (_, index) => {
                const dot =
                    document.createElement(
                        "span"
                    );

                if (index === 0) {
                    dot.classList.add(
                        "is-active"
                    );
                }

                container.appendChild(
                    dot
                );
            }
        );
    }

    function updateControls(section) {
        const arrows =
            section.querySelectorAll(
                "[data-reviews-prev], [data-reviews-next]"
            );

        const hasOverflow =
            getCards(section).length >
            getVisibleCount();

        arrows.forEach(
            arrow => {
                arrow.classList.toggle(
                    "is-hidden",
                    !hasOverflow
                );
            }
        );
    }

    function refreshCarousel(section) {
        window.requestAnimationFrame(
            () => {
                updateControls(
                    section
                );

                buildDots(
                    section
                );

                updateDots(
                    section
                );
            }
        );
    }

    function prepareLocalPreview(
        section
    ) {
        const hostname =
            window.location.hostname;

        const isLocal =
            hostname === "localhost" ||
            hostname === "127.0.0.1";

        if (!isLocal) {
            return;
        }

        const track =
            getTrack(section);

        if (!track) {
            return;
        }

        const realCards =
            Array.from(
                track.querySelectorAll(
                    ".google-review-card:not([data-dev-clone])"
                )
            );

        if (
            !realCards.length ||
            getCards(section).length >=
                MAX_REVIEWS
        ) {
            return;
        }

        let index = 0;

        while (
            getCards(section).length <
            MAX_REVIEWS
        ) {
            const source =
                realCards[
                    index %
                    realCards.length
                ];

            const clone =
                source.cloneNode(true);

            clone.setAttribute(
                "data-dev-clone",
                "true"
            );

            clone.setAttribute(
                "aria-hidden",
                "true"
            );

            track.appendChild(
                clone
            );

            index++;
        }
    }

    function bindCarousel(section) {
        const prev =
            section.querySelector(
                "[data-reviews-prev]"
            );

        const next =
            section.querySelector(
                "[data-reviews-next]"
            );

        const track =
            getTrack(section);

        if (prev) {
            prev.addEventListener(
                "click",
                () => {
                    goToIndex(
                        section,
                        getCurrentIndex(
                            section
                        ) - 1
                    );
                }
            );
        }

        if (next) {
            next.addEventListener(
                "click",
                () => {
                    goToIndex(
                        section,
                        getCurrentIndex(
                            section
                        ) + 1
                    );
                }
            );
        }

        if (track) {
            track.addEventListener(
                "scroll",
                () =>
                    updateDots(
                        section
                    ),
                {
                    passive: true
                }
            );
        }

        refreshCarousel(
            section
        );

        window.requestAnimationFrame(
            () => {
                if (
                    getCards(section)
                        .length >
                    getVisibleCount()
                ) {
                    goToIndex(
                        section,
                        1,
                        "auto"
                    );
                }
            }
        );
    }

    function createCard(
        review,
        provider,
        profileUrl
    ) {
        const config =
            PROVIDERS[provider];

        const article =
            document.createElement(
                "article"
            );

        article.className =
            "google-review-card";

        if (
            provider ===
            "allovoisins"
        ) {
            article.classList.add(
                "allovoisins-review-card"
            );
        }

        const top =
            document.createElement(
                "div"
            );

        top.className =
            "google-review-top";

        top.appendChild(
            createAvatar(
                review,
                provider
            )
        );

        const author =
            document.createElement(
                "div"
            );

        author.className =
            "google-review-author";

        const strong =
            document.createElement(
                "strong"
            );

        strong.textContent =
            review.author ||
            review.displayName ||
            review.author_name ||
            config.fallbackAuthor;

        const sourceLabel =
            document.createElement(
                "span"
            );

        sourceLabel.textContent =
            config.sourceLabel;

        author.appendChild(
            strong
        );

        author.appendChild(
            sourceLabel
        );

        top.appendChild(
            author
        );

        if (
            provider === "google"
        ) {
            const source =
                document.createElement(
                    "span"
                );

            source.className =
                "google-review-source";

            source.setAttribute(
                "aria-label",
                "Google"
            );

            source.textContent = "G";

            top.appendChild(
                source
            );
        }

        article.appendChild(
            top
        );

        article.appendChild(
            createStars(
                review.rating ||
                review.starRating ||
                5
            )
        );

        if (
            provider ===
                "allovoisins" &&
            review.service
        ) {
            const service =
                document.createElement(
                    "span"
                );

            service.className =
                "allovoisins-review-service";

            service.textContent =
                review.service;

            article.appendChild(
                service
            );
        }

        const text =
            document.createElement(
                "p"
            );

        text.className =
            "google-review-text";

        text.textContent =
            review.text ||
            review.comment ||
            "";

        article.appendChild(
            text
        );

        if (
            provider ===
                "allovoisins" &&
            Array.isArray(
                review.compliments
            ) &&
            review.compliments.length
        ) {
            const compliments =
                document.createElement(
                    "div"
                );

            compliments.className =
                "allovoisins-review-compliments";

            review.compliments.forEach(
                label => {
                    const badge =
                        document.createElement(
                            "span"
                        );

                    badge.textContent =
                        label;

                    compliments.appendChild(
                        badge
                    );
                }
            );

            article.appendChild(
                compliments
            );
        }

        const footer =
            document.createElement(
                "div"
            );

        footer.className =
            "google-review-footer";

        const date =
            document.createElement(
                "span"
            );

        if (
            provider ===
            "allovoisins"
        ) {
            date.textContent =
                review.date ||
                "AlloVoisins";
        } else {
            date.textContent =
                review.relativeTime ||
                review.relative_time ||
                formatGoogleDate(
                    review.publishTime ||
                    review.createTime ||
                    review.publish_time
                ) ||
                "Google";
        }

        footer.appendChild(
            date
        );

        let reviewUrl = "";

        if (
            provider ===
            "google"
        ) {
            reviewUrl =
                review.url ||
                review.authorUri ||
                review.author_uri ||
                "";
        } else {
            reviewUrl =
                profileUrl ||
                config.fallbackProfileUrl;
        }

        if (reviewUrl) {
            const link =
                document.createElement(
                    "a"
                );

            link.href = reviewUrl;
            link.target = "_blank";
            link.rel =
                "noopener noreferrer";

            link.textContent =
                provider ===
                "allovoisins"
                    ? "Voir le profil"
                    : "Voir l'avis";

            footer.appendChild(
                link
            );
        } else {
            const source =
                document.createElement(
                    "span"
                );

            source.textContent =
                provider === "google"
                    ? "Google"
                    : "AlloVoisins";

            footer.appendChild(
                source
            );
        }

        article.appendChild(
            footer
        );

        return article;
    }

    function updateSummary(
        section,
        payload,
        provider
    ) {
        const rating =
            section.querySelector(
                "[data-reviews-rating]"
            );

        const count =
            section.querySelector(
                "[data-reviews-count]"
            );

        const average =
            payload.rating ??
            payload.averageRating ??
            null;

        const total =
            provider ===
            "allovoisins"
                ? (
                    payload.total_review_count ??
                    null
                )
                : (
                    payload.review_count ??
                    payload.totalReviewCount ??
                    null
                );

        if (
            rating &&
            average !== null
        ) {
            rating.textContent =
                Number(average)
                    .toFixed(1)
                    .replace(
                        ".",
                        ","
                    );
        }

        if (
            count &&
            total !== null
        ) {
            count.textContent =
                total +
                " avis " +
                (
                    provider ===
                    "google"
                        ? "Google"
                        : "AlloVoisins"
                );
        }

        if (
            provider === "google"
        ) {
            const counter =
                document.getElementById(
                    "google-review-counter"
                );

            const totalNumber =
                Number(total);

            if (
                counter &&
                Number.isFinite(
                    totalNumber
                ) &&
                totalNumber >= 10
            ) {
                counter.textContent =
                    Math.floor(
                        totalNumber / 10
                    ) * 10;
            }
        }
    }

    function render(
        section,
        payload,
        provider
    ) {
        const track =
            getTrack(section);

        if (!track) {
            return false;
        }

        const reviews =
            Array.isArray(
                payload.reviews
            )
                ? payload.reviews
                    .filter(Boolean)
                    .slice(
                        0,
                        MAX_REVIEWS
                    )
                : [];

        if (!reviews.length) {
            return false;
        }

        const profileUrl =
            payload.profile_url ||
            section.dataset
                .profileUrl ||
            PROVIDERS[provider]
                .fallbackProfileUrl ||
            "";

        const fragment =
            document.createDocumentFragment();

        reviews.forEach(
            review => {
                fragment.appendChild(
                    createCard(
                        review,
                        provider,
                        profileUrl
                    )
                );
            }
        );

        track.replaceChildren(
            fragment
        );

        updateSummary(
            section,
            payload,
            provider
        );

        refreshCarousel(
            section
        );

        return true;
    }

    async function fetchReviews(
        section,
        provider
    ) {
        const endpoint =
            section.dataset
                .reviewsEndpoint;

        if (
            !endpoint ||
            section.dataset
                .reviewsLive ===
                "false"
        ) {
            return;
        }

        try {
            const response =
                await fetch(
                    endpoint,
                    {
                        method: "GET",
                        headers: {
                            Accept:
                                "application/json"
                        },
                        cache:
                            "no-store"
                    }
                );

            if (!response.ok) {
                throw new Error(
                    "HTTP " +
                    response.status
                );
            }

            const payload =
                await response.json();

            if (
                !payload ||
                payload.success ===
                    false
            ) {
                throw new Error(
                    "Réponse avis invalide"
                );
            }

            render(
                section,
                payload,
                provider
            );
        } catch (error) {
            console.warn(
                "GO Delivery " +
                provider +
                " reviews fallback actif.",
                error
            );
        }
    }

    function initProvider(
        provider
    ) {
        const config =
            PROVIDERS[provider];

        document
            .querySelectorAll(
                config.selector
            )
            .forEach(
                section => {
                    prepareLocalPreview(
                        section
                    );

                    bindCarousel(
                        section
                    );

                    fetchReviews(
                        section,
                        provider
                    );
                }
            );
    }

    function initTabs() {
        const shell =
            document.querySelector(
                ".reviews-shell"
            );

        if (!shell) {
            return;
        }

        const tabs =
            Array.from(
                shell.querySelectorAll(
                    "[data-reviews-tab]"
                )
            );

        const panels =
            Array.from(
                shell.querySelectorAll(
                    ".reviews-provider-panel"
                )
            );

        function activate(
            provider,
            focus = false
        ) {
            tabs.forEach(
                tab => {
                    const active =
                        tab.dataset
                            .reviewsTab ===
                        provider;

                    tab.classList.toggle(
                        "is-active",
                        active
                    );

                    tab.setAttribute(
                        "aria-selected",
                        String(active)
                    );

                    tab.tabIndex =
                        active
                            ? 0
                            : -1;

                    if (
                        active &&
                        focus
                    ) {
                        tab.focus();
                    }
                }
            );

            panels.forEach(
                panel => {
                    const active =
                        panel.dataset
                            .reviewsProvider ===
                        provider;

                    panel.hidden =
                        !active;

                    panel.classList.toggle(
                        "is-active",
                        active
                    );

                    if (active) {
                        refreshCarousel(
                            panel
                        );

                        window.requestAnimationFrame(
                            () =>
                                refreshCarousel(
                                    panel
                                )
                        );
                    }
                }
            );
        }

        tabs.forEach(
            (tab, index) => {
                tab.addEventListener(
                    "click",
                    () => {
                        activate(
                            tab.dataset
                                .reviewsTab
                        );
                    }
                );

                tab.addEventListener(
                    "keydown",
                    event => {
                        if (
                            event.key !==
                                "ArrowLeft" &&
                            event.key !==
                                "ArrowRight"
                        ) {
                            return;
                        }

                        event.preventDefault();

                        const direction =
                            event.key ===
                            "ArrowRight"
                                ? 1
                                : -1;

                        const nextIndex =
                            (
                                index +
                                direction +
                                tabs.length
                            ) %
                            tabs.length;

                        activate(
                            tabs[
                                nextIndex
                            ].dataset
                                .reviewsTab,
                            true
                        );
                    }
                );
            }
        );

        activate(
            "google"
        );
    }

    document.addEventListener(
        "DOMContentLoaded",
        () => {
            initProvider(
                "google"
            );

            initProvider(
                "allovoisins"
            );

            initTabs();
        }
    );

    window.addEventListener(
        "resize",
        () => {
            window.clearTimeout(
                window
                    .__gdReviewsResize
            );

            window
                .__gdReviewsResize =
                window.setTimeout(
                    () => {
                        document
                            .querySelectorAll(
                                ".reviews-provider-panel"
                            )
                            .forEach(
                                refreshCarousel
                            );
                    },
                    180
                );
        }
    );
})();