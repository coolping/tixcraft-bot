// intercept.js
console.log("🛡️ [AutoClicker] 彈窗攔截器已啟動 (Main World)");

// 讓 alert (警告視窗) 失效 -> 變成只在 Console 印訊息
window.alert = function(msg) {
    console.log("⛔ [AutoClicker] 已攔截 Alert:", msg);
    return true;
};

// 讓 confirm (確認視窗) 自動回傳 True -> 相當於自動按確定
window.confirm = function(msg) {
    console.log("✅ [AutoClicker] 已攔截 Confirm (自動確認):", msg);
    return true;
};

// 讓 prompt 失效
window.prompt = function(msg) {
    return "";
};