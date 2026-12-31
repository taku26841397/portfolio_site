// data-include="..." の要素に共通パーツ（ヘッダー/フッター）を差し込む
function includeHTML() {
    const elements = [...document.querySelectorAll("[data-include]")];
    return Promise.all(elements.map((el) =>
        fetch(el.getAttribute("data-include"))
            .then((res) => res.text())
            .then((html) => { el.outerHTML = html; })
            .catch(() => { })
    )).then(() => document.dispatchEvent(new Event("includes:loaded")));
}

document.addEventListener("DOMContentLoaded", includeHTML);
