// 新デザイン用のスクリプト（本棚アプリのページ以外で使う）

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- メニュー ---------- */
// Escキーで閉じる動きとフォーカスの管理は <dialog> に任せる
const menu = document.querySelector(".menu");

document.querySelector("[data-menu-open]").addEventListener("click", () => menu.showModal());
document.querySelector("[data-menu-close]").addEventListener("click", () => menu.close());

// 同じページの中へ移動するリンクは、ページが切り替わらないので自分で閉じる
menu.addEventListener("click", (e) => {
    if (e.target.closest('a[href^="#"]')) menu.close();
});

// 項目を順番に出すための番号
menu.querySelectorAll("nav a").forEach((link, i) => link.style.setProperty("--i", i));

/* ---------- トップ：見出しが画面に入ったら1文字ずつ出す ---------- */
const TYPING_SPEED = 120; // 1文字ごとの間隔（ミリ秒）

const typeHeading = (heading) => {
    const chars = [...heading.querySelectorAll(".char")];
    let index = 0;
    const timer = setInterval(() => {
        chars[index - 1]?.classList.remove("is-last");
        if (index === chars.length) return clearInterval(timer);
        chars[index].classList.add("is-shown", "is-last");
        index++;
    }, TYPING_SPEED);
};

// 動きを減らす設定の人には、最初から全部見せる
if (!reducedMotion) {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            observer.unobserve(entry.target); // 出すのは1回だけ
            typeHeading(entry.target);
        });
    }, { threshold: 1, rootMargin: "0px 0px -10% 0px" });

    document.querySelectorAll("[data-typing]").forEach((heading) => {
        const text = heading.textContent;
        heading.setAttribute("aria-label", text); // 読み上げでは1語として伝える
        heading.replaceChildren(...[...text].map((char) => {
            const span = document.createElement("span");
            span.className = "char";
            span.setAttribute("aria-hidden", "true");
            span.textContent = char;
            return span;
        }));
        observer.observe(heading);
    });
}

/* ---------- トップ：名前を1文字ずつ出す ---------- */
let letterIndex = 0;
document.querySelectorAll(".hero__line").forEach((line) => {
    const letters = [...line.textContent].map((char) => {
        const span = document.createElement("span");
        span.textContent = char;
        span.style.setProperty("--i", letterIndex++);
        return span;
    });
    line.replaceChildren(...letters);
});

/* ---------- トップ：写真のスライドショー ---------- */
const slidesBox = document.querySelector("[data-slides]");
if (slidesBox) {
    const INTERVAL = 6000; // css/new.css の .hero__progress の秒数と合わせる
    const slides = [...slidesBox.children];
    const toggle = document.querySelector("[data-slides-toggle]");
    const progress = document.querySelector("[data-slides-progress]");
    let current = 0;
    let timer = null;

    // 時間の線を最初から伸ばし直す
    const restartProgress = () => {
        progress.classList.remove("is-running");
        void progress.offsetWidth; // ここで一度反映させないと、アニメーションが最初に戻らない
        progress.classList.add("is-running");
    };

    // 2枚目からの写真は、ほかの読み込みのじゃまをしないように、ページを開き終わってから読む
    const loadRest = () => {
        slidesBox.querySelectorAll("img[data-src]").forEach((img) => {
            img.src = img.dataset.src;
            img.removeAttribute("data-src");
        });
    };
    if (document.readyState === "complete") loadRest();
    else addEventListener("load", loadRest, { once: true });

    const next = () => {
        restartProgress();
        if (document.hidden) return; // 見ていない間は進めない
        const nextImage = slides[(current + 1) % slides.length].querySelector("img");
        if (!nextImage.complete || !nextImage.naturalWidth) return; // 届いていなければ、今の写真のまま待つ
        slides.forEach((slide) => slide.classList.remove("is-prev"));
        slides[current].classList.replace("is-active", "is-prev");
        current = (current + 1) % slides.length;
        slides[current].classList.add("is-active");
    };

    const setPlaying = (playing) => {
        clearInterval(timer);
        timer = playing ? setInterval(next, INTERVAL) : null;
        if (playing) restartProgress();
        else progress.classList.remove("is-running");
        toggle.textContent = playing ? "写真の切り替えを止める" : "写真の切り替えを始める";
    };

    toggle.addEventListener("click", () => {
        const start = timer === null;
        setPlaying(start);
        if (start) next(); // 押したらすぐ動きがわかるようにする
    });

    toggle.hidden = false;
    setPlaying(!reducedMotion);
}

/* ---------- トップ：作品を横に流し続ける ---------- */
const flow = document.querySelector("[data-flow]");
if (flow) {
    const SPEED = 40; // 1秒に進むピクセル数
    const toggle = document.querySelector("[data-flow-toggle]");
    const count = flow.children.length;

    // 切れ目なく見せるため、同じ並びを2組足す（読み上げとTabキーの対象からは外す）
    const originals = [...flow.children];
    for (let i = 0; i < 2; i++) {
        originals.forEach((item) => {
            const copy = item.cloneNode(true);
            copy.setAttribute("aria-hidden", "true");
            copy.querySelector("a").tabIndex = -1;
            flow.append(copy);
        });
    }

    let playing = !reducedMotion;
    let resting = false; // マウスやキーボードで見ている間は休む
    let position = 0;
    let last = 0;

    const step = (now) => {
        const seconds = Math.min(now - last, 100) / 1000; // タブを離れて戻ったときに飛ばない
        last = now;
        if (playing && !resting) {
            const loop = flow.children[count].offsetLeft - flow.children[0].offsetLeft;
            // 指で送られていたら、その位置から続ける
            if (Math.abs(flow.scrollLeft - position) > 2) position = flow.scrollLeft;
            position = (position + SPEED * seconds) % loop;
            flow.scrollLeft = position;
        }
        requestAnimationFrame(step);
    };
    requestAnimationFrame(step);

    const showState = () => {
        toggle.textContent = playing ? "作品の流れを止める" : "作品を流す";
    };
    toggle.addEventListener("click", () => {
        playing = !playing;
        showState();
    });

    flow.addEventListener("pointerenter", () => (resting = true));
    flow.addEventListener("pointerleave", () => (resting = false));
    flow.addEventListener("focusin", () => (resting = true));
    flow.addEventListener("focusout", () => (resting = false));

    toggle.hidden = false;
    showState();
}

/* ---------- 作品詳細：重なった画像を、カードの束のように奥へ下げる ---------- */
const screens = [...document.querySelectorAll(".screens img")];
if (screens.length > 1 && !reducedMotion) {
    // その画像が、前の画像をどれだけ覆ったか（0〜1）
    const coveredBy = (img) => {
        const stop = parseFloat(getComputedStyle(img).top); // 止まる位置
        const left = img.getBoundingClientRect().top - stop; // 止まるまでの残り
        return Math.min(Math.max(1 - left / img.offsetHeight, 0), 1);
    };

    const update = () => {
        let depth = 0;
        // 後ろの画像から順に足すと、「上に何枚載っているか」になる
        [...screens].reverse().forEach((img) => {
            const covered = coveredBy(img);
            img.style.setProperty("--depth", depth.toFixed(3));
            depth += covered;
        });
    };

    let waiting = false;
    const requestUpdate = () => {
        if (waiting) return;
        waiting = true;
        requestAnimationFrame(() => {
            waiting = false;
            update();
        });
    };
    addEventListener("scroll", requestUpdate, { passive: true });
    addEventListener("resize", requestUpdate);
    update();
}
