// 新デザイン用のスクリプト（本棚アプリのページ以外で使う）

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- 動きを止める・動かすボタン（3か所で共通） ---------- */
// 見た目は1語だけにし、何が動くのかは読み上げ用の名前で伝える
const showToggle = (button, playing, target) => {
    button.textContent = playing ? "PAUSE" : "PLAY";
    button.setAttribute("aria-label", `${playing ? "Pause" : "Play"} ${target}`);
    button.classList.toggle("is-playing", playing);
};

// 押した瞬間に、画像の見えている部分の中央へ、停止・再生の印を大きく出す
const showSignal = (area, playing) => {
    document.querySelector(".motion-signal")?.remove(); // 続けて押したときに重ねない
    const box = area.getBoundingClientRect();
    const top = Math.max(box.top, 0);
    const bottom = Math.min(box.bottom, innerHeight);
    if (bottom - top < 72) return; // 画像がほとんど見えていないときは出さない
    const signal = document.createElement("div");
    signal.className = "motion-signal";
    signal.classList.toggle("is-pause", !playing);
    signal.setAttribute("aria-hidden", "true");
    signal.style.left = `${box.left + box.width / 2}px`;
    signal.style.top = `${(top + bottom) / 2}px`;
    document.body.append(signal);
    setTimeout(() => signal.remove(), 900); // css/new.css の motion-signal の秒数と合わせる
};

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
    let startedAt = 0; // 今の写真の時間を数え始めた時刻
    let remaining = INTERVAL; // 次の写真に替わるまでの残り
    let frozen = []; // 止めている間の、写真の動き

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

    // 残り時間のあとに次へ進む
    const wait = () => {
        startedAt = performance.now();
        timer = setTimeout(next, remaining);
    };

    const next = () => {
        remaining = INTERVAL;
        restartProgress();
        wait();
        if (document.hidden) return; // 見ていない間は進めない
        const nextImage = slides[(current + 1) % slides.length].querySelector("img");
        if (!nextImage.complete || !nextImage.naturalWidth) return; // 届いていなければ、今の写真のまま待つ
        slides.forEach((slide) => slide.classList.remove("is-prev"));
        slides[current].classList.replace("is-active", "is-prev");
        current = (current + 1) % slides.length;
        slides[current].classList.add("is-active");
    };

    const setPlaying = (playing) => {
        if (playing) {
            // 止めたところから続ける
            frozen.forEach((animation) => animation.play());
            frozen = [];
            progress.classList.add("is-running");
            wait();
        } else {
            clearTimeout(timer);
            timer = null;
            if (startedAt) remaining = Math.max(remaining - (performance.now() - startedAt), 0);
            // 写真がゆっくり動いている途中でも、その場で止める（切り替わりの途中なら、切り替えは最後まで見せる）
            frozen = slidesBox.getAnimations({ subtree: true })
                .filter((animation) => animation.transitionProperty === "transform");
            frozen.forEach((animation) => animation.pause());
        }
        progress.classList.toggle("is-paused", !playing);
        showToggle(toggle, playing, "slideshow");
    };

    toggle.addEventListener("click", () => {
        const start = timer === null;
        setPlaying(start);
        showSignal(slidesBox, start);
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
    let speed = playing ? SPEED : 0;
    let last = 0;

    const step = (now) => {
        const seconds = Math.min(now - last, 100) / 1000; // タブを離れて戻ったときに飛ばない
        last = now;
        // 急に止めず、ゆっくり止まり、ゆっくり動き出す
        const target = playing && !resting ? SPEED : 0;
        speed += (target - speed) * (1 - Math.exp(-5 * seconds));
        if (target || speed > 1) {
            const loop = flow.children[count].offsetLeft - flow.children[0].offsetLeft;
            // 指で送られていたら、その位置から続ける
            if (Math.abs(flow.scrollLeft - position) > 2) position = flow.scrollLeft;
            position = (position + speed * seconds) % loop;
            flow.scrollLeft = position;
        }
        requestAnimationFrame(step);
    };
    requestAnimationFrame(step);

    const showState = () => {
        showToggle(toggle, playing, "scrolling");
    };
    toggle.addEventListener("click", () => {
        playing = !playing;
        showState();
        showSignal(flow, playing);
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

/* ---------- 作品詳細：止まった画像を、動く画像に替える ---------- */
const motionImages = [...document.querySelectorAll("[data-motion]")];
if (motionImages.length) {
    const toggle = document.querySelector("[data-motion-toggle]");
    const small = matchMedia("(max-width: 720px)").matches; // スマホには小さい版
    const stills = new Map(motionImages.map((img) => [img, img.getAttribute("src")]));
    let playing = false;

    const play = async (img) => {
        const moving = small ? img.dataset.motionSmall : img.dataset.motion;
        const loader = new Image();
        loader.src = moving;
        try {
            await loader.decode(); // 全部届いてから替えるので、途中で空白にならない
            if (playing) img.src = moving;
        } catch {
            // 読み込めないときは、止まった画像のままにする
        }
    };

    // 重いので、画面に近づいた画像から読み込む
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            observer.unobserve(entry.target);
            play(entry.target);
        });
    }, { rootMargin: "200px 0px" });

    const setMotion = (on) => {
        playing = on;
        showToggle(toggle, on, "animation");
        motionImages.forEach((img) => {
            if (on) return observer.observe(img);
            observer.unobserve(img);
            img.src = stills.get(img);
        });
    };

    toggle.addEventListener("click", () => {
        setMotion(!playing);
        showSignal(document.querySelector(".screens"), playing);
    });
    toggle.hidden = false;
    // 動きを減らす設定の人には、押すまで動かさない
    if (reducedMotion) setMotion(false);
    else if (document.readyState === "complete") setMotion(true);
    else addEventListener("load", () => setMotion(true), { once: true });
}
