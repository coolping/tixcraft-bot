document.addEventListener('DOMContentLoaded', () => {
  // 載入設定
  chrome.storage.local.get([
    'targetText', 'isPartial', 'isEnabled', 'autoAgree', 
    'ticketCount', 'excludeDisabled', 'autoRefresh', 'refreshInterval',
    'maxPrice', 'autoClosePopup' // 新增
  ], (result) => {
    document.getElementById('targetText').value = result.targetText || '';
    document.getElementById('partialMatch').checked = result.isPartial !== false;
    document.getElementById('enableToggle').checked = result.isEnabled !== false;
    document.getElementById('autoAgree').checked = result.autoAgree !== false;
    document.getElementById('ticketCount').value = result.ticketCount || 1;
    document.getElementById('excludeDisabled').checked = result.excludeDisabled !== false;
    document.getElementById('autoRefresh').checked = result.autoRefresh || false;
    document.getElementById('refreshInterval').value = result.refreshInterval || 10;
    if (result.maxPrice) document.getElementById('maxPrice').value = result.maxPrice;
    
    // 新增
    document.getElementById('autoClosePopup').checked = result.autoClosePopup !== false;
  });

  // 儲存按鈕
  document.getElementById('saveBtn').addEventListener('click', () => {
    const text = document.getElementById('targetText').value;
    const isPartial = document.getElementById('partialMatch').checked;
    const isEnabled = document.getElementById('enableToggle').checked;
    const autoAgree = document.getElementById('autoAgree').checked;
    const count = parseInt(document.getElementById('ticketCount').value, 10) || 1;
    const excludeDisabled = document.getElementById('excludeDisabled').checked;
    const autoRefresh = document.getElementById('autoRefresh').checked;
    const refreshInterval = parseInt(document.getElementById('refreshInterval').value, 10) || 10;
    const maxPriceInput = document.getElementById('maxPrice').value;
    const maxPrice = maxPriceInput ? parseInt(maxPriceInput, 10) : 0;
    
    // 新增
    const autoClosePopup = document.getElementById('autoClosePopup').checked;

    chrome.storage.local.set({
      targetText: text,
      isPartial: isPartial,
      isEnabled: isEnabled,
      autoAgree: autoAgree,
      ticketCount: count,
      excludeDisabled: excludeDisabled,
      autoRefresh: autoRefresh,
      refreshInterval: refreshInterval,
      maxPrice: maxPrice,
      autoClosePopup: autoClosePopup // 新增
    }, () => {
      const status = document.getElementById('statusMsg');
      status.innerText = "設定已儲存！請重新整理網頁。";
      status.style.color = "green";
      setTimeout(() => status.innerText = "", 2000);
    });
  });
});