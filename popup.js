// popup.js

function $(id){ return document.getElementById(id); }

async function getCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function loadStored() {
  chrome.storage.sync.get(['notionToken','databaseId'], (res) => {
    if (res.notionToken) $('notionToken').value = res.notionToken;
    if (res.databaseId) $('databaseId').value = res.databaseId;
  });
}

async function fetchBookData() {
  const tab = await getCurrentTab();
  if (!/https:\/\/book\.douban\.com\/subject\//.test(tab.url)) {
    $('status').textContent = '当前标签不是豆瓣图书页面';
    return null;
  }
  const resp = await chrome.tabs.sendMessage(tab.id, { type: 'GET_BOOK_DATA' });
  if (resp && resp.ok) {
    return resp.book;
  }
  return null;
}

async function init() {
  await loadStored();
  const book = await fetchBookData();
  if (book) {
    $('bookTitle').textContent = book.title;
    $('preview').textContent = JSON.stringify(book, null, 2);
  }
}

$('importBtn').addEventListener('click', async () => {
  const notionToken = $('notionToken').value.trim();
  const databaseId = $('databaseId').value.trim();
  if (!notionToken || !databaseId) {
    $('status').textContent = '请填写 Token 与 Database ID';
    return;
  }
  chrome.storage.sync.set({ notionToken, databaseId });
  $('status').textContent = '正在创建页面...';
  const book = await fetchBookData();
  if (!book) {
    $('status').textContent = '未获取到图书数据';
    return;
  }
  chrome.runtime.sendMessage({
    type: 'CREATE_NOTION_PAGE',
    payload: { notionToken, databaseId, book }
  }, (resp) => {
    const lastError = chrome.runtime.lastError;
    if (lastError) {
      $('status').textContent = '创建失败：' + lastError.message;
      return;
    }
    if (!resp) {
      $('status').textContent = '创建失败：后台无响应 (可能 service worker 未激活，重载扩展后再试)';
      return;
    }
    if (resp.ok) {
      $('status').innerHTML = '成功创建页面 <a href="' + resp.page.url + '" target="_blank">打开 Notion</a>';
    } else {
      $('status').textContent = '失败：' + (resp.error && resp.error.message ? resp.error.message : JSON.stringify(resp.error));
    }
  });
});

init();
