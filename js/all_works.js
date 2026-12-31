// All Works：カテゴリ絞り込み（?category=django などのURLにも対応）

const TITLES = {
    all: "All Works",
    django: "Django",
    react: "React / Next.js",
    web: "Web Site",
};

function applyFilter(filter) {
    if (!TITLES[filter]) filter = "all";

    document.querySelectorAll(".work-card[data-category]").forEach((card) => {
        const categories = card.dataset.category.split(" ");
        card.classList.toggle("is-hidden", filter !== "all" && !categories.includes(filter));
    });

    document.querySelectorAll(".filter button").forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.dataset.filter === filter));
    });

    // 1つも残らないときは、その旨を表示する（AIの作品ページ）
    const empty = document.querySelector("[data-works-empty]");
    if (empty) empty.hidden = Boolean(document.querySelector(".work-card:not(.is-hidden)"));

    const title = document.querySelector("[data-works-title]");
    if (title) title.textContent = TITLES[filter];
}

document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".filter button").forEach((btn) => {
        btn.addEventListener("click", () => {
            const filter = btn.dataset.filter;
            history.replaceState(null, "", filter === "all" ? location.pathname : `?category=${filter}`);
            // 対応しているブラウザでは、残った作品が新しい場所まで動く
            if (document.startViewTransition) document.startViewTransition(() => applyFilter(filter));
            else applyFilter(filter);
        });
    });

    const category = new URLSearchParams(location.search).get("category");
    applyFilter(category || "all");
});
