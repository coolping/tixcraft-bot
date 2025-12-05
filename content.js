// ================= 全域變數 =================
let config = {
    text: "", partial: true, enabled: true, autoAgree: true,
    ticketCount: 1, excludeDisabled: true, autoRefresh: false,
    refreshInterval: 10, maxPrice: 0, autoClosePopup: true
};
let hasClicked = false;
let reloadTimer = null;
let focusInterval = null;

// ================= 初始化 =================
chrome.storage.local.get([
    'targetText', 'isPartial', 'isEnabled', 'autoAgree', 
    'ticketCount', 'excludeDisabled', 'autoRefresh', 'refreshInterval', 'maxPrice',
    'autoClosePopup'
], (result) => {
    updateConfig(result);
    // 注意：攔截器現在由 intercept.js 獨立處理，這裡不需要再注入
    startObserver();
    startReloadTimer();
});

chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local') {
        if (changes.targetText) config.text = changes.targetText.newValue;
        if (changes.isPartial) config.partial = changes.isPartial.newValue;
        if (changes.isEnabled) config.enabled = changes.isEnabled.newValue;
        if (changes.autoAgree) config.autoAgree = changes.autoAgree.newValue;
        if (changes.ticketCount) config.ticketCount = changes.ticketCount.newValue;
        if (changes.excludeDisabled) config.excludeDisabled = changes.excludeDisabled.newValue;
        if (changes.autoRefresh) config.autoRefresh = changes.autoRefresh.newValue;
        if (changes.refreshInterval) config.refreshInterval = changes.refreshInterval.newValue;
        if (changes.maxPrice) config.maxPrice = changes.maxPrice.newValue;
        if (changes.autoClosePopup) config.autoClosePopup = changes.autoClosePopup.newValue;
        
        hasClicked = false; 
        console.log("[AutoClicker] 設定更新，重新啟動...");
        startReloadTimer();
    }
});

function updateConfig(result) {
    config.text = result.targetText || "";
    config.partial = result.isPartial !== false;
    config.enabled = result.isEnabled !== false;
    config.autoAgree = result.autoAgree !== false;
    config.ticketCount = result.ticketCount || 1;
    config.excludeDisabled = result.excludeDisabled !== false;
    config.autoRefresh = result.autoRefresh || false;
    config.refreshInterval = result.refreshInterval || 10;
    config.maxPrice = result.maxPrice || 0;
    config.autoClosePopup = result.autoClosePopup !== false;
}

function simulateClick(element) {
    const events = ['mouseover', 'mousedown', 'mouseup', 'click'];
    events.forEach(eventType => {
        element.dispatchEvent(new MouseEvent(eventType, {
            view: window, bubbles: true, cancelable: true, buttons: 1
        }));
    });
}

function startReloadTimer() {
    if (reloadTimer) clearTimeout(reloadTimer);
    if (!config.enabled || !config.autoRefresh || hasClicked || document.getElementById('TicketForm_verifyCode')) {
        return;
    }
    reloadTimer = setTimeout(() => {
        if (!hasClicked && !document.getElementById('TicketForm_verifyCode')) {
            console.log("[AutoClicker] 🔄 重整頁面");
            location.reload();
        }
    }, config.refreshInterval * 1000);
}

function stopReloadTimer() {
    if (reloadTimer) {
        clearTimeout(reloadTimer);
        reloadTimer = null;
    }
}

function handleAutoAgree() {
    if (!config.enabled || !config.autoAgree) return;
    let checkbox = document.getElementById('TicketForm_agree');
    if (!checkbox) checkbox = document.querySelector('input[type="checkbox"][name*="agree"]');
    if (checkbox && !checkbox.checked) {
        checkbox.click(); 
        if (!checkbox.checked) {
            checkbox.checked = true;
            checkbox.dispatchEvent(new Event('change', { bubbles: true }));
        }
    }
}

function handleTicketCount() {
    if (!config.enabled) return;
    const selects = document.querySelectorAll('select[name*="TicketForm[ticketPrice]"], select[id^="TicketForm_ticketPrice"]');
    if (selects.length === 0) return;
    selects.forEach(select => {
        if (parseInt(select.value) >= config.ticketCount) return;
        const options = Array.from(select.options).map(opt => parseInt(opt.value));
        const maxAvailable = Math.max(...options); 
        const targetValue = config.ticketCount;
        let finalValue = options.includes(targetValue) ? targetValue : (maxAvailable > 0 ? maxAvailable : 0);

        if (finalValue > 0 && select.value != finalValue) {
            console.log(`[AutoClicker] 🎫 自動選張數: ${finalValue}`);
            select.value = finalValue;
            select.dispatchEvent(new Event('change', { bubbles: true }));
            select.style.border = "2px solid blue";
        }
    });
}

// 處理網頁內的 HTML 彈窗 (非原生 Alert)
function handlePopups() {
    if (!config.enabled || !config.autoClosePopup) return;
    const allButtons = document.querySelectorAll('button, input[type="button"], div[role="button"]');
    allButtons.forEach(btn => {
        const txt = btn.innerText ? btn.innerText.trim() : (btn.value ? btn.value.trim() : "");
        if (["確定", "確認", "OK", "關閉", "CLOSE"].includes(txt)) {
            if (btn.offsetParent !== null && !btn.disabled && !btn.dataset.clicked) {
                console.log(`[AutoClicker] 🧹 關閉 HTML 彈窗: "${txt}"`);
                btn.click();
                btn.dataset.clicked = "true";
                setTimeout(() => delete btn.dataset.clicked, 1000); 
            }
        }
    });
}

function handleCaptchaRefresh() {
    if (!config.enabled) return;
    const captchaImg = document.getElementById('TicketForm_verifyCode-image');
    if (captchaImg && !captchaImg.dataset.refreshed) {
        stopReloadTimer();
        console.log("[AutoClicker] 🔄 刷新驗證碼");
        captchaImg.click();
        captchaImg.dataset.refreshed = "true";
    }
}

function handleCaptchaFocus() {
    if (!config.enabled) return;
    const captchaInput = document.getElementById('TicketForm_verifyCode');
    
    if (captchaInput) {
        stopReloadTimer();
        if (!captchaInput.dataset.focusing) {
            captchaInput.dataset.focusing = "true";
            if (focusInterval) clearInterval(focusInterval);
            let attempts = 0;
            focusInterval = setInterval(() => {
                attempts++;
                if (document.activeElement !== captchaInput) {
                    captchaInput.focus();
                }
                if (attempts > 15) {
                    clearInterval(focusInterval);
                    focusInterval = null;
                }
            }, 100);
        }

        if (!captchaInput.dataset.optimized) {
            captchaInput.value = ""; 
            captchaInput.setAttribute('autocomplete', 'off'); 
            captchaInput.style.backgroundColor = "#fff0f0";
            captchaInput.style.border = "3px solid #ff0000"; 
            captchaInput.placeholder = "👉 輸入完按 Enter";

            captchaInput.addEventListener('input', function(e) {
                let val = this.value;
                let cleanVal = val.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
                if (val !== cleanVal) this.value = cleanVal;
            });

            captchaInput.addEventListener('keydown', function(e) {
                if (e.key === 'Enter') {
                    console.log("[AutoClicker] ⌨️ Enter -> 送出");
                    let submitBtn = document.querySelector('button.btn-primary.btn-green');
                    if (!submitBtn) submitBtn = document.querySelector('button[type="submit"]');
                    if (submitBtn) {
                        submitBtn.click();
                        e.preventDefault(); 
                    }
                }
            });
            captchaInput.dataset.optimized = "true";
        }
    }
}

function checkAndClick() {
    if (!config.enabled || !config.text || hasClicked) return;
    if (document.getElementById('TicketForm_verifyCode')) { stopReloadTimer(); return; }

    const elements = document.querySelectorAll('font, span, div, a, li, b');

    for (let el of elements) {
        const text = el.innerText ? el.innerText.trim() : "";
        if (!text) continue;
        if (text.length > 80 && config.text.length < 30) continue;

        let match = false;
        if (config.partial) match = text.includes(config.text);
        else match = text === config.text;

        if (match && text.includes("已售完") && !config.text.includes("已售完")) continue;

        if (match && config.excludeDisabled) {
            const isDisabledArea = text.includes("身障") || text.includes("輪椅");
            const userExplicitlyWantsDisabled = config.text.includes("身障") || config.text.includes("輪椅");
            if (isDisabledArea && !userExplicitlyWantsDisabled) continue; 
        }

        if (match) {
            if (config.maxPrice > 0) {
                const nums = text.match(/\d+/g);
                if (nums) {
                    const prices = nums.map(n => parseInt(n, 10));
                    const detectedPrice = Math.max(...prices);
                    if (detectedPrice > config.maxPrice) {
                        el.style.backgroundColor = "#ffcccc"; 
                        continue; 
                    }
                }
            }

            const remainingMatch = text.match(/剩餘\s*(\d+)/);
            if (remainingMatch) {
                const availableQty = parseInt(remainingMatch[1], 10);
                if (availableQty < config.ticketCount) {
                    el.style.backgroundColor = "#cccccc"; 
                    continue; 
                }
            }

            const isVisible = !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
            if (!isVisible) continue;

            console.log(`[AutoClicker] 🔍 鎖定目標: "${text}"`);
            stopReloadTimer(); 

            const listContainer = el.closest('li') || el.closest('tr') || el.closest('div[class*="area"]');
            let finalTarget = el;
            if (listContainer) {
                const linkBtn = listContainer.querySelector('a, input[type="button"], input[type="submit"], button');
                if (linkBtn) finalTarget = linkBtn;
                else finalTarget = listContainer;
            }

            finalTarget.style.outline = "5px solid #ff0000";
            finalTarget.scrollIntoView({ behavior: "smooth", block: "center" });
            simulateClick(finalTarget);
            finalTarget.click();

            hasClicked = true;
            console.log("[AutoClicker] ✅ 執行點擊");
            break; 
        }
    }
}

function startObserver() {
    handleAutoAgree();
    handleTicketCount();
    handlePopups();
    handleCaptchaRefresh();
    handleCaptchaFocus();
    checkAndClick();

    if (observer) observer.disconnect();
    observer = new MutationObserver((mutations) => {
        if (config.enabled) {
            handleAutoAgree();
            handleTicketCount();
            handlePopups();
            handleCaptchaRefresh();
            handleCaptchaFocus();
            if (!hasClicked) checkAndClick();
        }
    });
    observer.observe(document.body, { childList: true, subtree: true });
}