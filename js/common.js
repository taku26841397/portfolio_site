// Development Archive — 共通スクリプト
// ヘッダー/フッターを fetch で差し込むページ（project 配下）にも対応するため、
// イベントは document に委譲し、差し込み完了時（includes:loaded）にも初期化を再実行する。

(() => {
    const root = document.documentElement;
    root.classList.add("js");

    /* ---------- ヘッダー：スクロールで背景を付ける ---------- */
    const onScroll = () => {
        const y = window.scrollY;
        document.querySelector(".site-header")?.classList.toggle("is-scrolled", y > 16);
        document.querySelector(".to-top")?.classList.toggle("is-visible", y > 600);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    /* ---------- スマホメニュー ---------- */
    const setNav = (open) => {
        document.body.classList.toggle("nav-open", open);
        document.querySelector(".nav-toggle")?.setAttribute("aria-expanded", String(open));
    };

    document.addEventListener("click", (e) => {
        if (e.target.closest(".nav-toggle")) {
            setNav(!document.body.classList.contains("nav-open"));
        } else if (e.target.closest(".site-nav a")) {
            setNav(false);
        }
    });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") setNav(false);
    });

    /* ---------- 現在ページのナビをハイライト ---------- */
    const markCurrent = () => {
        const path = location.pathname;
        let key = "home";
        if (path.includes("/project/") || path.endsWith("all_works.html")) key = "works";
        else if (path.endsWith("skill.html")) key = "skills";
        else if (path.endsWith("contact.html")) key = "contact";

        document.querySelectorAll(".site-nav [data-nav]").forEach((a) => {
            if (a.dataset.nav === key) a.setAttribute("aria-current", "page");
            else a.removeAttribute("aria-current");
        });
    };

    /* ---------- スクロールでフェードイン ---------- */
    const io = "IntersectionObserver" in window
        ? new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-in");
                    io.unobserve(entry.target);
                }
            });
        }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 })
        : null;

    const observeReveals = () => {
        document.querySelectorAll(".reveal:not(.is-in)").forEach((el) => {
            if (io) io.observe(el);
            else el.classList.add("is-in");
        });
    };

    /* ---------- トップ：メインビジュアルのスライド ---------- */
    const initHeroSlides = () => {
        const imgs = document.querySelectorAll(".hero__visual > img");
        if (imgs.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        let i = 0;
        setInterval(() => {
            imgs[i].classList.remove("is-active");
            i = (i + 1) % imgs.length;
            imgs[i].classList.add("is-active");
        }, 5000);
    };

    /* ---------- コピーライトの年 ---------- */
    const setYear = () => {
        document.querySelectorAll("[data-year]").forEach((el) => {
            el.textContent = new Date().getFullYear();
        });
    };

    const init = () => {
        markCurrent();
        observeReveals();
        setYear();
        onScroll();
    };

    document.addEventListener("DOMContentLoaded", () => {
        init();
        initHeroSlides();
    });
    document.addEventListener("includes:loaded", init);
})();
