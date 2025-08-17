// contentScript.js
// 运行在豆瓣图书页面，抽取信息并缓存在 window.__doubanBookExtract

function textContent(sel) {
  const el = document.querySelector(sel);
  return el ? el.textContent.trim() : '';
}

function extractBook() {
  const url = location.href;
  const title = textContent('h1 span') || document.title.replace(/\(豆瓣\).*/, '');

  // 评分
  const rating = textContent('strong[property="v:average"]');

  // 信息在 #info 内部，解析作者、出版社、出版年、ISBN
  const info = document.querySelector('#info');
  let author = '', publisher = '', pubYear = '', isbn = '';
  if (info) {
    const infoText = info.innerText.split('\n').map(s => s.trim()).filter(Boolean);
    infoText.forEach(line => {
      if (line.startsWith('作者')) {
        author = line.replace('作者:', '').trim();
      } else if (line.startsWith('出版社')) {
        publisher = line.replace('出版社:', '').trim();
      } else if (line.startsWith('出版年')) {
        pubYear = line.replace('出版年:', '').trim();
      } else if (/ISBN/.test(line)) {
        isbn = line.replace(/ISBN(?:13)?:/i, '').trim();
      }
    });
  }

  // 简介（尝试抓取 #link-report 或 .intro）
  let intro = '';
  const introEl = document.querySelector('#link-report .intro') || document.querySelector('.related_info .intro');
  if (introEl) {
    intro = introEl.innerText.trim();
  }

  // 目录（如果存在）
  let catalog = '';
  const catLabel = Array.from(document.querySelectorAll('.related_info h2')).find(h => /目录/.test(h.innerText));
  if (catLabel) {
    let next = catLabel.nextElementSibling;
    while (next && next.classList && !/h2/i.test(next.tagName)) {
      if (next.classList.contains('intro')) {
        catalog = next.innerText.trim();
        break;
      }
      next = next.nextElementSibling;
    }
  }

  // 封面图片
  let cover = '';
  const coverImg = document.querySelector('#mainpic img');
  if (coverImg) cover = coverImg.src;

  const book = { title, rating, author, publisher, pubYear, isbn, intro, catalog, cover, url };
  window.__doubanBookExtract = book;
  return book;
}

const bookData = extractBook();

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'GET_BOOK_DATA') {
    if (!window.__doubanBookExtract) extractBook();
    sendResponse({ ok: true, book: window.__doubanBookExtract });
  }
});

// 可视化按钮（可选）
(function injectButton(){
  if (document.getElementById('douban-to-notion-btn')) return;
  const btn = document.createElement('button');
  btn.id = 'douban-to-notion-btn';
  btn.textContent = '导入到 Notion';
  Object.assign(btn.style, {
    position: 'fixed',
    top: '100px',
    right: '20px',
    zIndex: 9999,
    background: '#2f3437',
    color: '#fff',
    padding: '8px 12px',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    boxShadow: '0 2px 8px rgba(0,0,0,.2)'
  });
  btn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'OPEN_POPUP_OR_FOCUS' });
  });
  document.body.appendChild(btn);
})();
