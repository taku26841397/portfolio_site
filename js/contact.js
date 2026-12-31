// お問い合わせフォーム：入力の確認と送信

// 手元で確認するときは、手元のサーバーへ送る（本番に試しの内容を送らない）
const isLocal = ["localhost", "127.0.0.1"].includes(location.hostname);
const LOCAL_ENDPOINT = "http://localhost:8000/contact/";

const form = document.querySelector("[data-contact-form]");
const formStatus = document.querySelector("[data-form-status]");
const fields = [...form.querySelectorAll(".field input, .field textarea")];
const submitButton = form.querySelector("[type=submit]");

// 全角の英数字や半角カナは、送る前にそろえる（入力した人に直させない）
const clean = (value) => value.normalize("NFKC").trim();
const cleaners = {
    userfurigana: clean,
    usertel: (value) => clean(value).replace(/[-ー－\s]/g, ""),
    usermail: clean,
    usermail2: clean,
};
const valueOf = (field) => (cleaners[field.id] ?? ((value) => value.trim()))(field.value);

// 何も入っていないときの文
const EMPTY = {
    username: "お名前を入力してください。",
    usermail: "メールアドレスを入力してください。",
    usermail2: "確認のため、メールアドレスをもう一度入力してください。",
    usercomment: "お問い合わせ内容を入力してください。",
};

// 入っている内容の確認。問題があれば、直し方がわかる文を返す
const RULES = {
    userfurigana: (value) =>
        /^[ァ-ヶー・\s]+$/.test(value) ? "" : "フリガナは全角カタカナで入力してください。例：ヤマダ タロウ",
    usertel: (value) =>
        /^0\d{9,10}$/.test(value) ? "" : "電話番号は、0から始まる10桁か11桁の数字で入力してください。",
    usermail: (value) =>
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? "" : "メールアドレスの形が正しくありません。例：name@example.com",
    usermail2: (value) =>
        value === valueOf(form.usermail) ? "" : "上のメールアドレスと違います。どちらかを直してください。",
};

const showError = (field, message) => {
    const error = document.getElementById(`${field.id}-error`);
    error.textContent = message;
    error.hidden = !message;
    field.setAttribute("aria-invalid", String(Boolean(message)));
};

const check = (field) => {
    const value = valueOf(field);
    const message = value ? RULES[field.id]?.(value) ?? "" : EMPTY[field.id] ?? "";
    showError(field, message);
    return !message;
};

const showStatus = (message, isError = false) => {
    formStatus.textContent = message;
    formStatus.classList.toggle("is-error", isError);
};

fields.forEach((field) => {
    // 入力した欄から離れたときに確認する。空のまま通り過ぎただけでは叱らない
    field.addEventListener("blur", () => {
        if (field.value) check(field);
    });
    // エラーが出ている欄は、直したその場で消す
    field.addEventListener("input", () => {
        showStatus("");
        if (field.getAttribute("aria-invalid") === "true") check(field);
        const confirm = form.usermail2;
        if (field === form.usermail && confirm.value) check(confirm);
    });
});

form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (submitButton.getAttribute("aria-disabled") === "true") return; // 二重に送らない

    showStatus("");
    const invalid = fields.filter((field) => !check(field));
    if (invalid.length) {
        invalid[0].focus(); // 最初に直す欄へ移る
        return;
    }

    submitButton.setAttribute("aria-disabled", "true");
    submitButton.textContent = "送信しています";
    try {
        const response = await fetch(isLocal ? LOCAL_ENDPOINT : form.action, {
            method: "POST",
            body: new FormData(form),
            signal: AbortSignal.timeout(20000), // 20秒待っても返事がなければ、あきらめる
        });
        const result = await response.json();

        if (response.ok) {
            form.reset();
            showStatus("送信しました。お問い合わせありがとうございます。");
        } else if (result.errors) {
            // サーバー側の確認で見つかった問題も、同じ場所に出す
            const rejected = fields.filter((field) => result.errors[field.name]);
            rejected.forEach((field) => showError(field, result.errors[field.name]));
            rejected[0]?.focus();
        } else {
            throw new Error(result.message);
        }
    } catch (error) {
        console.error(error);
        // 入力した内容は消さずに残す
        showStatus("送信を確認できませんでした。時間をおいてもう一度送信するか、ページ上部のアドレスへメールをお送りください。", true);
    } finally {
        submitButton.removeAttribute("aria-disabled");
        submitButton.textContent = "送信する";
    }
});
