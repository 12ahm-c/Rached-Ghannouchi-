export const pages = [
  { path: '/', key: 'home', ar: 'الرئيسية', en: 'Home', navAr: 'الرئيسية', navEn: 'Home', icon: '⌂', msIcon: 'home', endpoint: '/homepage' },
  { path: '/about', key: 'about', ar: 'عن الموقع', en: 'About this website', navAr: 'عن الموقع', navEn: 'About', icon: 'ⓘ', msIcon: 'info', endpoint: null },
  { path: '/biography', key: 'biography', ar: 'مسيرة الشيخ', en: 'Biography', navAr: 'مسيرة الشيخ', navEn: 'Biography', icon: '◷', msIcon: 'history_edu', endpoint: '/timeline' },
  { path: '/books', key: 'books', ar: 'الإنتاج الكتابي', en: 'Written Works', navAr: 'الإنتاج الكتابي', navEn: 'Written Works', icon: '▤', msIcon: 'auto_stories', endpoints: ['/books/authored', '/books/about'] },
  { path: '/media', key: 'media', ar: 'النتاج المرئي', en: 'Media & Talks', navAr: 'النتاج المرئي', navEn: 'Media', icon: '▷', msIcon: 'play_circle', endpoint: '/media' },
  { path: '/quotes', key: 'quotes', ar: 'الاقتباسات والأفكار', en: 'Quotes & Ideas', navAr: 'الاقتباسات', navEn: 'Quotes', icon: '“', msIcon: 'format_quote', endpoint: '/quotes' },
  { path: '/testimonials', key: 'testimonials', ar: 'قالوا عنه', en: 'Testimonials', navAr: 'قالوا عنه', navEn: 'Testimonials', icon: '✳', msIcon: 'record_voice_over', endpoint: '/testimonials' },
  { path: '/positions', key: 'positions', ar: 'المشروع الفكري', en: 'Intellectual Project', navAr: 'المشروع الفكري', navEn: 'Intellectual Project', icon: '⌘', msIcon: 'account_tree', endpoint: '/positions' },
  { path: '/achievements', key: 'achievements', ar: 'الإنجازات', en: 'Achievements', navAr: 'المواقف والإنجازات', navEn: 'Achievements', icon: '✦', msIcon: 'workspace_premium', endpoint: '/achievements' },
  { path: '/search', key: 'search', ar: 'البحث', en: 'Search', navAr: 'البحث', navEn: 'Search', icon: '⌕', msIcon: 'search', endpoint: '/search' },
];
