# Douban Book -> Notion Chrome Extension

抓取豆瓣图书详情页信息并在 Notion 指定数据库中创建页面，包含封面与简介等。

## 功能
- 自动抽取：标题、作者、出版社、出版年、ISBN、评分、简介、目录、封面、原始链接
- Popup 内一键创建 Notion 页面
- 支持保存 Notion Integration Token 与数据库 ID
- 使用外链封面作为页面 Cover

## 安装本地加载
1. 打开 Chrome 扩展管理：chrome://extensions
2. 打开右上角“开发者模式”
3. 点击“加载已解压的扩展程序”选择本目录 `extension`
4. 打开任意豆瓣图书页面，即可看到右侧浮动按钮或点击扩展图标打开 popup

## 准备 Notion
1. 在 https://www.notion.so/my-integrations 创建一个 Internal Integration，复制 Token
2. 在目标数据库页面右上角“Share” -> 邀请你的集成（integration）
3. 复制数据库页面 URL，其中形如 `https://www.notion.so/WorkspaceName/XXXXXXXXXXXXXX?v=...` 的中间 32 位 Hex 即 databaseId
4. 数据库需要包含以下属性字段（区分类型）（已按当前版本需求重命名）：
   - Name (Title)
   - Author (Rich text)
   - 出版社 (Rich text)
   - Publication year (Rich text)
   - ISBN (Rich text)
   - 豆瓣链接 (URL)
   - 评分 (Number)
   - description (Rich text)  —— 书籍简介
   - Date (Date) —— 创建导入日期（自动写入当天）

## 使用
1. 在 options 页面或 popup 中填入 Token 和 Database ID
2. 打开豆瓣图书详情页
3. 点击扩展图标或右侧“导入到 Notion”按钮
4. 等待提示成功，可点击返回的 Notion 链接查看结果

## 备注
- 若需要将封面下载后真正上传为 Notion file 类型，需要自建中转上传服务；当前直接使用 external URL。
- 简介现在写入 description 属性（Rich text），正文初始留空；若简介长度超出约 1900 字符将被截断。
- 可根据需要扩展更多字段映射。

## 许可
MIT
