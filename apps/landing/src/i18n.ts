export type Lang = 'zh' | 'en';

export const i18n: Record<Lang, Record<string, string>> = {
  zh: {
    skip: '跳转到主要内容',
    'nav.features': '功能特性',
    'nav.how': '使用方法',
    'nav.privacy': '隐私保护',
    'nav.web': '在线探索',
    'hero.badge': 'Web 在线探索 · Chrome 扩展 v0.3',
    'hero.title': 'Spotify 元数据，<br><em>直达豆瓣</em>',
    'hero.sub':
      '粘贴 Spotify 专辑链接或搜索任意唱片：在 Web 端静心探索与归档，在豆瓣页面一键自动填入完整元数据。',
    'hero.cta': '添加至 Chrome',
    'hero.webCta': '打开 Web 端',
    'demo.header': '豆瓣 — 添加新专辑',
    'demo.title': '标题',
    'demo.artist': '艺术家',
    'demo.release': '发行日期',
    'demo.label': '厂牌',
    'demo.type': '类型',
    'demo.tracks': '曲目',
    'demo.autofill': '自动填充到豆瓣',
    'features.label': '功能特性',
    'features.title': '你需要的都在这，<br>多余的一概没有',
    'features.desc': '统一 Obsidian 极简设计语言，覆盖 Web 在线探索与豆瓣贡献全流程。',
    'features.search.title': '搜索与链接直达',
    'features.search.desc':
      '支持关键词实时筛选、分页浏览，或直接粘贴 Spotify 专辑链接 / URI 瞬间定位唱片详情。',
    'features.autofill.title': '智能一键填充',
    'features.autofill.desc':
      '自动填充标题、多艺术家、厂牌、发行日期、多碟曲目与 UPC/EAN，并实时反馈缺失字段。',
    'features.metadata.title': 'Web 归档工作台',
    'features.metadata.desc':
      '在线版提供每日新碟、精选歌单、单曲试听、Saved Crate 收藏夹与一键复制归档文本。',
    'features.cover.title': '高清封面下载',
    'features.cover.desc': '直接下载 Spotify 原图封面，省去右键另存和格式转换，直接上传豆瓣。',
    'features.sidebar.title': '非侵入侧边栏',
    'features.sidebar.desc': '与豆瓣提交表单并排停靠，无需切换标签页，专注录入每一张唱片。',
    'features.cache.title': '安全缓存与状态保持',
    'features.cache.desc': '基于并发锁的本地缓存与容量淘汰，刷新或重开侧边栏仍保留搜索上下文。',
    'how.label': '使用方法',
    'how.title': '三步完成，零摩擦。',
    'how.desc': '从搜索到提交，只需几秒。',
    'how.step1.title': '搜索或粘贴链接',
    'how.step1.desc':
      '在豆瓣音乐添加新条目页面（new_subject）打开 Doutify 侧边栏，输入关键词或直接粘贴 Spotify 链接。',
    'how.step2.title': '核对详情',
    'how.step2.desc': '浏览分页结果并进入详情页，快速确认多碟曲目、厂牌、发行日期与条码。',
    'how.step3.title': '一键填充',
    'how.step3.desc': '点击自动填充，所有元数据自动写入豆瓣表单并校验结果，确认后提交即可。',
    'privacy.title': '你的数据，只属于你',
    'privacy.desc':
      'Doutify 坚持隐私优先。扩展完全在浏览器本地运行，不收集个人数据，不追踪用户行为，仅在你主动触发时请求 Spotify 公开专辑元数据。',
    'privacy.p1': '纯客户端运行',
    'privacy.p2': '无追踪',
    'privacy.p3': '不收集数据',
    'privacy.p4': '最小权限',
    'privacy.p5': '开源透明',
    'cta.title': '准备好简化你的<br><em style="font-style:normal;color:var(--green)">豆瓣</em>工作流了吗？',
    'cta.desc': '免费、开源、隐私优先。在浏览器中探索专辑，或安装扩展一键贡献豆瓣音乐。',
    'cta.btn': '添加至 Chrome — 完全免费',
    'cta.webBtn': '进入 Doutify Web',
    'footer.copy': '© 2026 Doutify. 由 Yishan 开发。',
    'footer.web': 'Web 端',
    'footer.privacy': '隐私',
  },
  en: {
    skip: 'Skip to main content',
    'nav.features': 'Features',
    'nav.how': 'How It Works',
    'nav.privacy': 'Privacy',
    'nav.web': 'Web App',
    'hero.badge': 'Web Explorer · Chrome Extension v0.3',
    'hero.title': 'Spotify metadata,<br><em>straight to Douban</em>',
    'hero.sub':
      'Search any album or paste a Spotify link: explore and archive on the Web, or autofill Douban Music forms in one click.',
    'hero.cta': 'Add to Chrome',
    'hero.webCta': 'Open Web App',
    'demo.header': 'Douban — Add New Album',
    'demo.title': 'Title',
    'demo.artist': 'Artist',
    'demo.release': 'Release',
    'demo.label': 'Label',
    'demo.type': 'Type',
    'demo.tracks': 'Tracks',
    'demo.autofill': 'Autofill to Douban',
    'features.label': 'Features',
    'features.title': 'Everything you need,<br>nothing you don\u2019t',
    'features.desc':
      'Unified Obsidian design language across the Web explorer and Douban contribution sidebar.',
    'features.search.title': 'Search & Direct Link Jump',
    'features.search.desc':
      'Filter and paginate Spotify results, or paste any Spotify album URL / URI to jump straight to details.',
    'features.autofill.title': 'Resilient One-Click Autofill',
    'features.autofill.desc':
      'Populates title, multi-artists, label, release date, multi-disc tracks, and UPC/EAN with missing-field feedback.',
    'features.metadata.title': 'Web Archival Workspace',
    'features.metadata.desc':
      'Daily new releases, curated playlist, track previews, Saved Crate bookmarks, and archival copy tools.',
    'features.cover.title': 'Cover Art Download',
    'features.cover.desc':
      'Download high-resolution album artwork from Spotify, ready to upload directly to Douban.',
    'features.sidebar.title': 'Sidebar Interface',
    'features.sidebar.desc':
      'Non-intrusive Obsidian sidebar docked alongside Douban\u2019s forms. No tab switching needed.',
    'features.cache.title': 'Smart Local Caching',
    'features.cache.desc':
      'Lock-safe local album cache with automatic eviction and persistent search state across sessions.',
    'how.label': 'How It Works',
    'how.title': 'Three steps. Zero friction.',
    'how.desc': 'From search to submission in seconds.',
    'how.step1.title': 'Search or Paste URL',
    'how.step1.desc':
      'Open the Doutify sidebar on Douban Music\u2019s add-album page (new_subject) and search or paste a Spotify album link.',
    'how.step2.title': 'Inspect Details',
    'how.step2.desc':
      'Browse paginated results and verify multi-disc tracks, label, release date, and UPC/EAN barcode.',
    'how.step3.title': 'Autofill',
    'how.step3.desc':
      'Hit autofill to populate Douban\u2019s form fields with retry verification. Review and submit.',
    'privacy.title': 'Your data stays yours',
    'privacy.desc':
      'Doutify runs locally in your browser. No personal data is collected, no analytics are tracked in the extension, and requests go only to Spotify metadata endpoints you initiate.',
    'privacy.p1': 'Client-side only',
    'privacy.p2': 'No tracking',
    'privacy.p3': 'No data collection',
    'privacy.p4': 'Minimal permissions',
    'privacy.p5': 'Open source',
    'cta.title':
      'Ready to streamline<br>your <em style="font-family:var(--serif);font-style:italic;color:var(--green)">Douban</em> workflow?',
    'cta.desc':
      'Free, open source, and privacy-first. Explore albums on the Web or install the Chrome extension.',
    'cta.btn': 'Add to Chrome — It\u2019s Free',
    'cta.webBtn': 'Open Doutify Web',
    'footer.copy': '© 2026 Doutify. Built by Yishan.',
    'footer.web': 'Web App',
    'footer.privacy': 'Privacy',
  },
};

export const titles: Record<Lang, string> = {
  zh: 'Doutify — Spotify 元数据，直达豆瓣',
  en: 'Doutify — Bridge Spotify to Douban Music',
};

export const descriptions: Record<Lang, string> = {
  zh: '连接 Spotify 与豆瓣音乐的极简 Web 探索工具与 Chrome 扩展。搜索专辑、粘贴链接直达、自动填充元数据。',
  en: 'Minimalist Spotify album explorer and Chrome extension for Douban Music. Search albums, jump by link, and autofill metadata.',
};
