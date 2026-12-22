export type CityKey = 'dammam' | 'khobar' | 'qatif';

export type ServiceCategory =
  | 'all'
  | 'homes'
  | 'steam'
  | 'tanks-ac'
  | 'hourly';

export interface ServiceItem {
  id: string;
  index: string;
  title: string;
  shortDesc: string;
  fullDesc: string;
  category: Exclude<ServiceCategory, 'all'>;
  categoryLabel: string;
  duration: string;
  image?: string;
  imageAlt: string;
  featured?: boolean;
  includes: string[];
}

export interface ArticleRecord {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  authorName: string;
  coverImage: string;
  coverImageAlt: string;
  readTimeMinutes: number;
  status: 'published' | 'draft';
  metaTitle: string;
  metaDescription: string;
  focusKeyword: string;
  canonicalUrl: string;
  authorId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  createdAtLabel?: string;
}

export interface SiteSettings {
  brandName: string;
  siteDescription: string;
  phoneDisplay: string;
  whatsappNumber: string;
  email: string;
  workingHours: string;
  coverageStatement: string;
  faviconUrl: string;
  ogImageUrl: string;
  seoTitle: string;
  seoDescription: string;
  googleSiteVerification: string;
  ga4MeasurementId: string;
  googleAdsId: string;
  googleAdsConversionLabel: string;
  updatedAt?: unknown;
}

export interface AdminRecord {
  uid: string;
  role: 'admin';
  email: string;
  createdAt?: unknown;
}

export interface CityServicePage {
  city: CityKey;
  slug: string;
  navLabel: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  intro: string;
  image: string;
  imageAlt: string;
  duration: string;
  highlights: string[];
  sections: { heading: string; body: string }[];
}

export interface TestimonialItem {
  id: string;
  name: string;
  neighborhood: string;
  city: string;
  service: string;
  quote: string;
  outcome: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const SITE_LOGO = '/assets/aistudio/______02cb3a87.png';
export const HERO_IMAGE = '/assets/aistudio/____________d42ab2b4.png';

export const PRESET_IMAGES = [
  {
    label: 'صورة الصفحة الرئيسية (الدمام والخبر)',
    url: '/assets/aistudio/____________d42ab2b4.png',
  },
];

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  brandName: 'كلين الدمام والخبر',
  siteDescription:
    'خدمات تنظيف المنازل والفلل والشقق، غسيل الكنب والمجالس بالبخار، تنظيف الخزانات وتسليك المجاري، وعامل نظافة بالساعة — نخدم مدينتي الدمام والخبر فقط.',
  phoneDisplay: '057 257 2420',
  whatsappNumber: '966572572420',
  email: 'info@clean-dk.sa',
  workingHours: 'يومياً من 8:00 صباحاً حتى 11:00 مساءً',
  coverageStatement: 'نخدم مدينتي الدمام والخبر فقط',
  faviconUrl: '',
  ogImageUrl: HERO_IMAGE,
  seoTitle: 'كلين الدمام والخبر | شركة تنظيف بالدمام والخبر فقط',
  seoDescription:
    'شركة تنظيف منازل وفلل وشقق وغسيل كنب ومجالس وخزانات وتسليك مجاري في الدمام والخبر فقط. تواصل معنا مباشرة عبر الهاتف أو الواتساب.',
  googleSiteVerification: '',
  ga4MeasurementId: '',
  googleAdsId: '',
  googleAdsConversionLabel: '',
};

export const ARTICLE_CATEGORIES = [
  'تنظيف المنازل',
  'تنظيف بالبخار',
  'تسليك المجاري',
  'الخزانات والتعقيم',
  'نصائح العناية',
];

export const SEED_ARTICLES: ArticleRecord[] = [];

export const CITIES: Record<CityKey, { label: string; subtitle: string; neighborhoods: string[] }> = {
  dammam: {
    label: 'الدمام',
    subtitle: 'تغطية يومية لفرق الدمام في جميع الأحياء السكنية والتجارية',
    neighborhoods: [
      'الشاطئ الشرقي',
      'الشاطئ الغربي',
      'الفيصلية',
      'المزروعية',
      'النخيل',
      'أحد',
      'المنار',
      'الفاخرية',
      'الزهور',
      'الحمراء',
      'الجلوية',
      'بدر',
      'طيبة',
      'ضاحية الملك فهد',
      'الراكة الشمالية',
      'الأثير',
      'المنتزه',
      'النور',
    ],
  },
  khobar: {
    label: 'الخبر',
    subtitle: 'فرق ميدانية متمركزة في الخبر لضمان سرعة الوصول والالتزام بالموعد',
    neighborhoods: [
      'العليا',
      'الحزام الذهبي',
      'الحزام الأخضر',
      'العقربية',
      'الخبر الشمالية',
      'الخبر الجنوبية',
      'الراكة الجنوبية',
      'الكورنيش',
      'الهدا',
      'البندرية',
      'الجسر',
      'العزيزية',
      'التحلية',
      'البحيرة',
      'الشبيلي',
      'اليرموك',
      'الروابي',
      'الإسكان',
    ],
  },
  qatif: {
    label: 'القطيف',
    subtitle: 'تغطية يومية لفرق القطيف ومناطقها السكنية والتجارية',
    neighborhoods: [
      'سيهات',
      'تاروت',
      'عنك',
      'صفوى',
      'العوامية',
      'القديح',
      'دارين',
      'القطيف الوسطى',
      'المجيدية',
      'المزروع',
      'الخامسة',
      'الناصرة',
      'تركيا',
      'الشاطئ',
      'المنيرة',
      'البحاري',
      'التوبي',
      'الأوجام',
    ],
  },
};

export const SERVICE_CATEGORIES: { id: ServiceCategory; label: string }[] = [
  { id: 'all', label: 'جميع الخدمات' },
  { id: 'homes', label: 'المنازل والفلل' },
  { id: 'steam', label: 'البخار والمفروشات' },
  { id: 'tanks-ac', label: 'الخزانات والمجاري' },
  { id: 'hourly', label: 'عمالة بالساعة' },
];

export const SERVICES: ServiceItem[] = [
  {
    id: 'home-apartment',
    index: '01',
    title: 'تنظيف المنازل والشقق',
    shortDesc: 'تنظيف شامل للغرف، الصالات، المطابخ، دورات المياه، والأرضيات بمواد آمنة ومعتمدة.',
    fullDesc:
      'باقة متكاملة لتنظيف الشقق والمنازل السكنية في الدمام والخبر، تشمل إزالة الغبار العالق، تنظيف وتلميع الأرضيات والأسطح، إزالة الدهون من المطابخ، وتعقيم دورات المياه بالكامل.',
    category: 'homes',
    categoryLabel: 'المنازل والفلل',
    duration: '3 – 5 ساعات',
    image: '',
    imageAlt: '',
    featured: true,
    includes: [
      'تنظيف ومسح الأرضيات بجميع أنواعها وتلميع الزوايا',
      'تنظيف المطبخ وإزالة الدهون من الأسطح والخزائن الخارجية',
      'غسيل وتعقيم دورات المياه والمغاسل والمرايا',
      'إزالة الأتربة عن النوافذ الداخلية والأبواب والمفاتيح',
    ],
  },
  {
    id: 'villa-cleaning',
    index: '02',
    title: 'تنظيف الفلل بعد التشطيب والدورية',
    shortDesc: 'تجهيز الفلل الجديدة وإزالة بقايا الدهان والجبس مع تلميع الرخام والبورسلان والواجهات.',
    fullDesc:
      'خدمة مخصصة للفلل والقصور في أحياء الدمام والخبر، سواء لتنظيف ما بعد البناء والتشطيب أو للنظافة الموسمية العميقة، باستخدام مكائن جلي وتلميع حديثة وطاقم متكامل.',
    category: 'homes',
    categoryLabel: 'المنازل والفلل',
    duration: '5 – 8 ساعات',
    image: '',
    imageAlt: '',
    featured: true,
    includes: [
      'إزالة آثار الدهانات والأسمنت واللواصق عن الأرضيات والنوافذ',
      'جلي وتلميع أرضيات الرخام والبورسلان بمعدات متخصصة',
      'تنظيف الدرابزين الزجاجي، الأدراج، والأبواب الخشبية',
      'تعقيم شامل للمطابخ والحمامات مع تنظيف الحوش الخارجي',
    ],
  },
  {
    id: 'steam-sofa',
    index: '03',
    title: 'تنظيف الكنب والمجالس بالبخار',
    shortDesc: 'إزالة البقع الصعبة والروائح وتعقيم الأنسجة بالبخار الساخن دون ترك رطوبة مزعجة.',
    fullDesc:
      'نستخدم أجهزة استخلاص وتنظيف بالبخار ذات حرارة مضبوطة وآمنة على الأقمشة الفاخرة والمجالس العربية بالدمام والخبر لإزالة بقع القهوة والعصائر والأتربة الدقيقة.',
    category: 'steam',
    categoryLabel: 'البخار والمفروشات',
    duration: '1.5 – 3 ساعات',
    image: '',
    imageAlt: '',
    includes: [
      'معالجة موضعية للبقع العنيدة قبل التنظيف الشامل',
      'تنظيف عميق بالبخار بدرجة حرارة عالية للتعقيم من البكتيريا',
      'شفط قوي للمياه يضمن تجفيفاً سريعاً خلال ساعات قليلة',
      'تعطير لطيف يدوم طويلاً بمواد آمنة للأطفال',
    ],
  },
  {
    id: 'drain-unclogging',
    index: '04',
    title: 'تسليك المجاري والصرف الصحي',
    shortDesc: 'فتح انسدادات المطابخ والحمامات والبيارات بأجهزة الضغط والسوست الحديثة بدون تكسير.',
    fullDesc:
      'خدمة سريعة لتسليك المجاري ومواسير الصرف الصحي في الدمام والخبر باستخدام مكائن الضغط الهيدروليكي والأسلاك الكهربائية المرنة لإنهاء الانسداد والروائح دون إتلاف البلاط.',
    category: 'tanks-ac',
    categoryLabel: 'الخزانات والمجاري',
    duration: '1 – 2 ساعة',
    image: '',
    imageAlt: '',
    includes: [
      'فحص مصدر الانسداد وتنظيف المصارف والبالوعات الداخلية',
      'تسليك المواسير والخطوط الرئيسية بالضغط والسوست المرنة',
      'تنظيف وإزالة الدهون المتراكمة ومعالجة الروائح الكريهة',
      'اختبار انسيابية التصريف بالكامل قبل التسليم',
    ],
  },
  {
    id: 'carpet-rug',
    index: '05',
    title: 'غسيل السجاد والموكيت بالموقع',
    shortDesc: 'تنظيف بالرغوة الجافة والبخار للسجاد والموكيت الثابت في مكانه دون الحاجة لنقله.',
    fullDesc:
      'نعيد للسجاد والموكيت ألوانه الأصلية في منزلك بالدمام أو الخبر باستخدام منظفات خالية من المبيضات الضارة تحافظ على نعومة الألياف وتمنع البهتان.',
    category: 'steam',
    categoryLabel: 'البخار والمفروشات',
    duration: '1 – 2.5 ساعة',
    imageAlt: '',
    includes: [
      'كنس عميق لإزالة الرمال والأتربة الدقيقة من جذور الوبر',
      'غسيل برغوة نشطة مع بخار معقم ومزيل للروائح',
      'شفط فوري للرطوبة لإعادة الاستخدام خلال وقت قصير',
    ],
  },
  {
    id: 'water-tanks',
    index: '06',
    title: 'غسيل وتعقيم خزانات المياه',
    shortDesc: 'تفريغ كامل، فرك الجدران وإزالة الرواسب والطحالب، وتعقيم بتركيز آمن ومطابق.',
    fullDesc:
      'نظافة الخزانات الأرضية والعلوية ضرورة لصحة الأسرة خاصة مع أجواء المنطقة الشرقية. ننفذ الغسيل والتطهير بدقة تامة مع إعادة الشطف والقياس قبل التسليم.',
    category: 'tanks-ac',
    categoryLabel: 'الخزانات والمجاري',
    duration: '2 – 3 ساعات',
    image: '',
    imageAlt: '',
    includes: [
      'شفط المياه المتبقية وإزالة الطمي والرواسب من القاع',
      'فرك وتنظيف الجدران والأرضية بفرش ومعدات مخصصة',
      'تعقيم متوازن وآمن وشطف نهائي كامل لخزان المياه',
    ],
  },
  {
    id: 'hourly-cleaner',
    index: '07',
    title: 'عامل نظافة بالساعة',
    shortDesc: 'باقات مرنة لعمالة مدربة لترتيب وتنظيف المنزل يومياً أو أسبوعياً بالدمام والخبر.',
    fullDesc:
      'نوفر لك عمالة نظافة موثوقة ومؤهلة للزيارات السريعة أو الدورية حسب عدد الساعات التي تحتاجها، مع إمكانية إضافة حقيبة المواد والمعدات الكاملة.',
    category: 'hourly',
    categoryLabel: 'عمالة بالساعة',
    duration: '4 أو 8 ساعات',
    imageAlt: 'خدمة عامل نظافة بالساعة للمنازل والشقق',
    includes: [
      'اختيار مرن بين باقة 4 ساعات أو يوم عمل كامل 8 ساعات',
      'تنفيذ مهام التنظيف والترتيب حسب أولويات العميل',
      'إمكانية التعاقد الأسبوعي أو الشهري للزيارات الدورية',
    ],
  },
  {
    id: 'facade-pest',
    index: '08',
    title: 'تنظيف الواجهات ومكافحة الحشرات',
    shortDesc: 'تلميع الزجاج والكلادينج والحجر مع رش وقائي آمن للحشرات الزاحفة والطائرة.',
    fullDesc:
      'باقة وقائية وجمالية للمنازل والمحلات في الدمام والخبر تشمل تنظيف الواجهات الزجاجية من الغبار الساحلي وخدمة مكافحة الحشرات بمبيدات معتمدة وعديمة الرائحة.',
    category: 'homes',
    categoryLabel: 'المنازل والفلل',
    duration: '2 – 4 ساعات',
    imageAlt: 'تنظيف الواجهات الزجاجية ومكافحة الحشرات الآمنة',
    includes: [
      'تنظيف الواجهات الزجاجية وإزالة آثار الملح والغبار',
      'رش وقائي آمن وعديم الرائحة للزوايا وخطوط الصرف',
      'ضمان متابعة مجانية في حال عودة الحشرات خلال فترة الضمان',
    ],
  },
];

export const WORK_STEPS = [
  {
    step: '01',
    title: 'تواصل مباشر عبر الهاتف أو واتساب',
    description: 'اختر الخدمة والحي في الدمام أو الخبر وتواصل معنا لتنسيق الموعد المناسب لك.',
  },
  {
    step: '02',
    title: 'وصول الفريق بكامل المعدات',
    description: 'تصل سيارتنا المجهزة بمكائن البخار والمواد المعتمدة خلال ساعتين أو في الموعد المحدد.',
  },
  {
    step: '03',
    title: 'تنفيذ دقيق وفق قائمة فحص',
    description: 'يعمل الفريق تحت إشراف مباشر مع تغطية كل زاوية والتأكد من حماية الأثاث والجدران.',
  },
  {
    step: '04',
    title: 'مراجعة نهائية وضمان رضا',
    description: 'لا يغادر الفريق إلا بعد جولة فحص معك للتأكد من تطابق النتيجة مع توقعاتك تماماً.',
  },
];

export const TESTIMONIALS: TestimonialItem[] = [
  {
    id: 't1',
    name: 'فيصل العتيبي',
    neighborhood: 'الحزام الذهبي',
    city: 'الخبر',
    service: 'تنظيف فيلا بعد التشطيب',
    quote:
      'استلمنا الفيلا مليانة غبار وبقايا بوية، والفريق خلص الدورين والأحواش في يوم واحد مع تلميع الرخام بشكل فعلاً واضح.',
    outcome: 'تسليم خلال 7 ساعات بدون أي خدوش في البورسلان',
  },
  {
    id: 't2',
    name: 'نورة القحطاني',
    neighborhood: 'الشاطئ الغربي',
    city: 'الدمام',
    service: 'تنظيف الكنب والمجالس بالبخار',
    quote:
      'كان عندي بقع قهوة قديمة في مجلس الضيوف وراحت تقريباً بالكامل، والأهم إن الكنب نشف بسرعة وبدون أي ريحة مزعجة.',
    outcome: 'تنظيف طقمين ومجلس عربي في ساعتين فقط',
  },
  {
    id: 't3',
    name: 'محمد الدوسري',
    neighborhood: 'الفيصلية',
    city: 'الدمام',
    service: 'غسيل وتعقيم خزان المياه الأرضي والعلوي',
    quote:
      'أكثر شيء أعجبني التزامهم بالوقت ودقة الشغل في شفط الرواسب وتعقيم الخزانين، رجعت الموية صافية وبدون أي رواسب أو رائحة.',
    outcome: 'إتمام الغسيل والتعقيم بالكامل خلال 3 ساعات',
  },
];

export const FAQS: FaqItem[] = [
  {
    id: 'faq-coverage',
    question: 'هل تخدمون مدن خارج الدمام والخبر؟',
    answer:
      'لا، نطاق عملنا مخصص حصرياً لمدينتي الدمام والخبر فقط. هذا التركيز يتيح لفرقنا الوصول بسرعة خلال ساعتين والحفاظ على جودة ثابتة في جميع الأحياء.',
  },
  {
    id: 'faq-supplies',
    question: 'هل يتم توفير أدوات ومواد التنظيف مع الفريق؟',
    answer:
      'نعم، تصل فرقنا مجهزة بكافة المكائن الصناعية، أجهزة البخار، والمواد الآمنة على الأثاث والرخام والأطفال.',
  },
  {
    id: 'faq-guarantee',
    question: 'ماذا لو لاحظت ملاحظة بعد انتهاء التنظيف؟',
    answer:
      'نقدم ضمان جودة ومراجعة مجانية؛ يقوم المشرف بجولة فحص معك قبل المغادرة، وفي حال وجود أي نقطة تحتاج إعادة عناية خلال 24 ساعة نعود لمعالجتها مجاناً.',
  },
  {
    id: 'faq-timing',
    question: 'كيف يمكنني التنسيق السريع لخدمة تنظيف؟',
    answer:
      'يمكنك الاتصال المباشر أو إرسال رسالة واتساب باسم الحي في الدمام أو الخبر ونوع الخدمة المطلوبة لتأكيد أقرب موعد متاح.',
  },
];

export const CITY_PAGES: CityServicePage[] = [
  // ---- الدمام (5 صفحات فارغة) ----
  {
    city: 'dammam',
    slug: 'home-cleaning',
    navLabel: 'تنظيف منازل بالدمام',
    title: 'شركة تنظيف منازل بالدمام',
    seoTitle: 'شركة تنظيف منازل بالدمام',
    seoDescription: 'صفحة خدمة تنظيف منازل بالدمام.',
    intro: '',
    image: '',
    imageAlt: '',
    duration: '',
    highlights: [],
    sections: [],
  },
  {
    city: 'dammam',
    slug: 'villa-cleaning',
    navLabel: 'تنظيف فلل بالدمام',
    title: 'شركة تنظيف فلل بالدمام',
    seoTitle: 'شركة تنظيف فلل بالدمام',
    seoDescription: 'صفحة خدمة تنظيف فلل بالدمام.',
    intro: '',
    image: '',
    imageAlt: '',
    duration: '',
    highlights: [],
    sections: [],
  },
  {
    city: 'dammam',
    slug: 'sofa-cleaning',
    navLabel: 'تنظيف كنب ومجالس بالدمام',
    title: 'تنظيف كنب ومجالس بالبخار بالدمام',
    seoTitle: 'تنظيف كنب ومجالس بالدمام',
    seoDescription: 'صفحة خدمة تنظيف كنب ومجالس بالدمام.',
    intro: '',
    image: '',
    imageAlt: '',
    duration: '',
    highlights: [],
    sections: [],
  },
  {
    city: 'dammam',
    slug: 'tank-cleaning',
    navLabel: 'تنظيف خزانات بالدمام',
    title: 'شركة تنظيف خزانات بالدمام',
    seoTitle: 'شركة تنظيف خزانات بالدمام',
    seoDescription: 'صفحة خدمة تنظيف خزانات بالدمام.',
    intro: '',
    image: '',
    imageAlt: '',
    duration: '',
    highlights: [],
    sections: [],
  },
  {
    city: 'dammam',
    slug: 'drain-unclogging',
    navLabel: 'تسليك مجاري بالدمام',
    title: 'شركة تسليك مجاري بالدمام',
    seoTitle: 'شركة تسليك مجاري بالدمام',
    seoDescription: 'صفحة خدمة تسليك مجاري بالدمام.',
    intro: '',
    image: '',
    imageAlt: '',
    duration: '',
    highlights: [],
    sections: [],
  },

  // ---- الخبر (5 صفحات فارغة) ----
  {
    city: 'khobar',
    slug: 'home-cleaning',
    navLabel: 'تنظيف منازل بالخبر',
    title: 'شركة تنظيف منازل بالخبر',
    seoTitle: 'شركة تنظيف منازل بالخبر',
    seoDescription: 'صفحة خدمة تنظيف منازل بالخبر.',
    intro: '',
    image: '',
    imageAlt: '',
    duration: '',
    highlights: [],
    sections: [],
  },
  {
    city: 'khobar',
    slug: 'villa-cleaning',
    navLabel: 'تنظيف فلل بالخبر',
    title: 'شركة تنظيف فلل بالخبر',
    seoTitle: 'شركة تنظيف فلل بالخبر',
    seoDescription: 'صفحة خدمة تنظيف فلل بالخبر.',
    intro: '',
    image: '',
    imageAlt: '',
    duration: '',
    highlights: [],
    sections: [],
  },
  {
    city: 'khobar',
    slug: 'sofa-cleaning',
    navLabel: 'تنظيف كنب ومجالس بالخبر',
    title: 'تنظيف كنب ومجالس بالبخار بالخبر',
    seoTitle: 'تنظيف كنب ومجالس بالخبر',
    seoDescription: 'صفحة خدمة تنظيف كنب ومجالس بالخبر.',
    intro: '',
    image: '',
    imageAlt: '',
    duration: '',
    highlights: [],
    sections: [],
  },
  {
    city: 'khobar',
    slug: 'tank-cleaning',
    navLabel: 'تنظيف خزانات بالخبر',
    title: 'شركة تنظيف خزانات بالخبر',
    seoTitle: 'شركة تنظيف خزانات بالخبر',
    seoDescription: 'صفحة خدمة تنظيف خزانات بالخبر.',
    intro: '',
    image: '',
    imageAlt: '',
    duration: '',
    highlights: [],
    sections: [],
  },
  {
    city: 'khobar',
    slug: 'drain-unclogging',
    navLabel: 'تسليك مجاري بالخبر',
    title: 'شركة تسليك مجاري بالخبر',
    seoTitle: 'شركة تسليك مجاري بالخبر',
    seoDescription: 'صفحة خدمة تسليك مجاري بالخبر.',
    intro: '',
    image: '',
    imageAlt: '',
    duration: '',
    highlights: [],
    sections: [],
  },

  // ---- القطيف (5 صفحات فارغة) ----
  {
    city: 'qatif',
    slug: 'home-cleaning',
    navLabel: 'تنظيف منازل بالقطيف',
    title: 'شركة تنظيف منازل بالقطيف',
    seoTitle: 'شركة تنظيف منازل بالقطيف',
    seoDescription: 'صفحة خدمة تنظيف منازل بالقطيف.',
    intro: '',
    image: '',
    imageAlt: '',
    duration: '',
    highlights: [],
    sections: [],
  },
  {
    city: 'qatif',
    slug: 'villa-cleaning',
    navLabel: 'تنظيف فلل بالقطيف',
    title: 'شركة تنظيف فلل بالقطيف',
    seoTitle: 'شركة تنظيف فلل بالقطيف',
    seoDescription: 'صفحة خدمة تنظيف فلل بالقطيف.',
    intro: '',
    image: '',
    imageAlt: '',
    duration: '',
    highlights: [],
    sections: [],
  },
  {
    city: 'qatif',
    slug: 'sofa-cleaning',
    navLabel: 'تنظيف كنب ومجالس بالقطيف',
    title: 'تنظيف كنب ومجالس بالبخار بالقطيف',
    seoTitle: 'تنظيف كنب ومجالس بالقطيف',
    seoDescription: 'صفحة خدمة تنظيف كنب ومجالس بالقطيف.',
    intro: '',
    image: '',
    imageAlt: '',
    duration: '',
    highlights: [],
    sections: [],
  },
  {
    city: 'qatif',
    slug: 'tank-cleaning',
    navLabel: 'تنظيف خزانات بالقطيف',
    title: 'شركة تنظيف خزانات بالقطيف',
    seoTitle: 'شركة تنظيف خزانات بالقطيف',
    seoDescription: 'صفحة خدمة تنظيف خزانات بالقطيف.',
    intro: '',
    image: '',
    imageAlt: '',
    duration: '',
    highlights: [],
    sections: [],
  },
  {
    city: 'qatif',
    slug: 'drain-unclogging',
    navLabel: 'تسليك مجاري بالقطيف',
    title: 'شركة تسليك مجاري بالقطيف',
    seoTitle: 'شركة تسليك مجاري بالقطيف',
    seoDescription: 'صفحة خدمة تسليك مجاري بالقطيف.',
    intro: '',
    image: '',
    imageAlt: '',
    duration: '',
    highlights: [],
    sections: [],
  },
];

export function buildPhoneHref(whatsappOrPhone: string): string {
  const digits = whatsappOrPhone.replace(/\D/g, '');
  if (!digits) return 'tel:+966572572420';
  if (digits.startsWith('966')) return `tel:+${digits}`;
  if (digits.startsWith('05')) return `tel:+966${digits.slice(1)}`;
  return `tel:+${digits}`;
}

export function buildWhatsappUrl(whatsappNumber: string, message: string): string {
  const digits = whatsappNumber.replace(/\D/g, '') || '966572572420';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
