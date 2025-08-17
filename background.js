// background.js
// 负责与 Notion API 通讯的中转（避免在 content script 中直接存储密钥）

console.log('[Douban->Notion] background service worker loaded');

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  let responded = false;
  const safeRespond = (data) => {
    if (responded) return; // 避免重复
    responded = true;
    try { sendResponse(data); } catch (e) { console.warn('sendResponse error', e); }
  };
  console.log('[Douban->Notion] received message', msg && msg.type);

  if (msg.type === 'OPEN_POPUP_OR_FOCUS') {
    if (chrome.action && chrome.action.openPopup) {
      chrome.action.openPopup().catch(()=>{});
    }
    safeRespond({ ok: true });
    return true; // async 保持端口
  }

  if (msg.type === 'CREATE_NOTION_PAGE') {
    try {
      const { notionToken, databaseId, book } = msg.payload || {};
      if (!notionToken || !databaseId) {
        safeRespond({ ok: false, error: '缺少 Notion Token 或 Database ID' });
        return true;
      }
      if (!book) {
        safeRespond({ ok: false, error: '缺少 book 数据' });
        return true;
      }

      const headers = {
        'Authorization': `Bearer ${notionToken}`,
        'Content-Type': 'application/json',
        'Notion-Version': '2022-06-28'
      };

      // 属性键已按用户要求重命名：作者->Author，出版年->Publication year，原始链接->豆瓣链接
      const properties = {
        'Name': { 'title': [ { 'text': { 'content': book.title || '未命名图书' } } ] },
        'Author': book.author ? { 'rich_text': [ { 'text': { 'content': book.author } } ] } : undefined,
        '出版社': book.publisher ? { 'rich_text': [ { 'text': { 'content': book.publisher } } ] } : undefined,
        'Publication year': book.pubYear ? { 'rich_text': [ { 'text': { 'content': book.pubYear } } ] } : undefined,
        'ISBN': book.isbn ? { 'rich_text': [ { 'text': { 'content': book.isbn } } ] } : undefined,
        '豆瓣链接': book.url ? { 'url': book.url } : undefined,
        '评分': (book.rating && !isNaN(parseFloat(book.rating))) ? { 'number': parseFloat(book.rating) } : undefined,
  'description': book.intro ? { 'rich_text': [ { 'text': { 'content': book.intro.slice(0, 1900) } } ] } : undefined,
  'Date': { 'date': { 'start': new Date().toISOString().split('T')[0] } }
      };
      Object.keys(properties).forEach(k => properties[k] === undefined && delete properties[k]);

      const children = [];
  // 不再把简介写入正文，改为 description 属性；正文保持为空
      if (book.catalog) {
        children.push({
          object: 'block', type: 'toggle', toggle: { rich_text: [{ type: 'text', text: { content: '目录' } }], children: [ { object: 'block', type: 'paragraph', paragraph: { rich_text: [{ type: 'text', text: { content: book.catalog.slice(0, 1900) } }] } } ] }
        });
      }

      const body = {
        parent: { database_id: databaseId },
        properties,
        children,
        cover: book.cover ? { type: 'external', external: { url: book.cover } } : undefined,
        icon: { type: 'emoji', emoji: '📚' }
      };

      console.log('[Douban->Notion] fetch start');
      fetch('https://api.notion.com/v1/pages', { method: 'POST', headers, body: JSON.stringify(body) })
        .then(async resp => {
          let data = null;
            try { data = await resp.json(); } catch(e){ data = { parseError: e.message }; }
          if (!resp.ok) {
            console.warn('[Douban->Notion] API error status', resp.status, data);
            safeRespond({ ok: false, error: data || { status: resp.status } });
          } else {
            console.log('[Douban->Notion] success');
            safeRespond({ ok: true, page: data });
          }
        })
        .catch(err => {
          console.error('[Douban->Notion] network error', err);
          safeRespond({ ok: false, error: err.message });
        });

      // 保险超时（15s）
      setTimeout(() => {
        if (!responded) {
          console.warn('[Douban->Notion] timeout fallback');
          safeRespond({ ok: false, error: '请求超时 (15s)' });
        }
      }, 15000);
    } catch (e) {
      console.error('[Douban->Notion] outer exception', e);
      safeRespond({ ok: false, error: e.message });
    }
    return true; // 保持通道
  }
});
