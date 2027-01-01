/**
 * Page names and ready-made lists, shared by the site (src/), and by what
 * search engines and link previews receive (api/). Both must say the same.
 */
export const SITE = 'https://serielat.vercel.app';

const pages = {
  '/': {
    ar: ['سيريلات SerieLat: أفلام ومسلسلات وأين تشاهدها', 'اكتشف أفضل الأفلام والمسلسلات، واعرف على أي منصة تشاهدها في السعودية والعالم العربي، وتابع حلقات مسلسلاتك.'],
    en: ['SerieLat: movies, TV shows and where to watch them', 'Find movies and TV shows worth watching, see which service has them, and keep track of your episodes.'],
  },
  '/best-movies': {
    ar: ['أفضل 100 فيلم في التاريخ حسب تقييم المشاهدين', 'قائمة أفضل 100 فيلم في التاريخ مرتبة حسب تقييم المشاهدين حول العالم، مع القصة وأين تشاهد كل فيلم.'],
    en: ['Top 100 movies of all time, rated by viewers', 'The 100 best movies of all time as rated by viewers worldwide, with where to watch each one.'],
  },
  '/best-tv': {
    ar: ['أفضل 100 مسلسل في التاريخ حسب تقييم المشاهدين', 'قائمة أفضل 100 مسلسل في التاريخ مرتبة حسب تقييم المشاهدين حول العالم، مع القصة وأين تشاهد كل مسلسل.'],
    en: ['Top 100 TV shows of all time, rated by viewers', 'The 100 best TV shows of all time as rated by viewers worldwide, with where to watch each one.'],
  },
  '/discover/movies': {
    ar: ['أفلام: ابحث حسب النوع والسنة واللغة والتقييم', 'تصفح آلاف الأفلام العربية والأجنبية، ورتبها حسب الشهرة أو التقييم أو الأحدث، واعرف أين تشاهدها.'],
    en: ['Movies by genre, year, language and rating', 'Browse thousands of movies, sort them by popularity, rating or release date, and see where to watch them.'],
  },
  '/discover/tv': {
    ar: ['مسلسلات: ابحث حسب النوع والسنة واللغة والتقييم', 'تصفح آلاف المسلسلات العربية والتركية والكورية والأجنبية، ورتبها حسب الشهرة أو التقييم أو الأحدث، واعرف أين تشاهدها.'],
    en: ['TV shows by genre, year, language and rating', 'Browse thousands of TV shows, sort them by popularity, rating or first air date, and see where to watch them.'],
  },
  '/trending': {
    ar: ['الأفلام والمسلسلات الأكثر رواجاً هذا الأسبوع', 'ما الذي يشاهده الناس الآن؟ الأفلام والمسلسلات الأكثر رواجاً حول العالم هذا الأسبوع.'],
    en: ['Trending movies and TV shows this week', 'What is everyone watching? The movies and TV shows trending around the world this week.'],
  },
  '/top-box-office': {
    ar: ['أفلام السينما الآن', 'الأفلام المعروضة في دور السينما الآن، مع القصة والتقييم والإعلان الرسمي لكل فيلم.'],
    en: ['Movies in cinemas now', 'Movies showing in cinemas now, with the story, rating and official trailer of each.'],
  },
  '/whats-on-tv': {
    ar: ['مسلسلات تعرض حلقات جديدة الآن', 'المسلسلات التي تعرض حلقات جديدة هذه الأيام، مع مواعيد الحلقات وأين تشاهدها.'],
    en: ["What's on TV: shows with new episodes now", 'TV shows airing new episodes these days, with dates and where to watch them.'],
  },
  '/release-calendar': {
    ar: ['مواعيد الأفلام والمسلسلات القادمة', 'تقويم مواعيد صدور الأفلام والمسلسلات القادمة يوماً بيوم.'],
    en: ['Upcoming movie and TV release dates', 'A day by day calendar of upcoming movie and TV releases.'],
  },
  '/latest-trailers': {
    ar: ['أحدث إعلانات الأفلام والمسلسلات', 'شاهد أحدث الإعلانات الرسمية للأفلام والمسلسلات الجديدة والقادمة.'],
    en: ['Latest movie and TV trailers', 'Watch the latest official trailers for new and upcoming movies and TV shows.'],
  },
  '/popular-people': {
    ar: ['أشهر الممثلين والممثلات الآن', 'أشهر نجوم السينما والتلفزيون هذه الأيام، مع السيرة وقائمة الأعمال لكل نجم.'],
    en: ['Most popular actors right now', 'The most popular film and TV stars right now, with their biographies and work.'],
  },
  '/born-today': {
    ar: ['نجوم ولدوا في مثل هذا اليوم', 'الممثلون والمخرجون الذين يوافق عيد ميلادهم اليوم، وأشهر أعمالهم.'],
    en: ['Stars born today', 'Actors and directors whose birthday is today, and their best known work.'],
  },
  '/genres/movies': {
    ar: ['أنواع الأفلام: رعب وأكشن وكوميديا ودراما وغيرها', 'تصفح الأفلام حسب النوع: رعب، حركة، كوميديا، دراما، خيال علمي، رومنسية وغيرها.'],
    en: ['Movies by genre', 'Browse movies by genre: horror, action, comedy, drama, science fiction, romance and more.'],
  },
  '/genres/tv': {
    ar: ['أنواع المسلسلات: جريمة ودراما وكوميديا وغيرها', 'تصفح المسلسلات حسب النوع: جريمة، دراما، كوميديا، غموض، خيال علمي، رسوم متحركة وغيرها.'],
    en: ['TV shows by genre', 'Browse TV shows by genre: crime, drama, comedy, mystery, science fiction, animation and more.'],
  },
  '/years/movies': {
    ar: ['الأفلام حسب سنة الإصدار', 'تصفح أشهر أفلام كل سنة، من ثلاثينيات القرن الماضي إلى اليوم.'],
    en: ['Movies by year', 'Browse the best known movies of every year, from the 1930s to today.'],
  },
  '/years/tv': {
    ar: ['المسلسلات حسب سنة العرض', 'تصفح أشهر مسلسلات كل سنة، من خمسينيات القرن الماضي إلى اليوم.'],
    en: ['TV shows by year', 'Browse the best known TV shows of every year, from the 1950s to today.'],
  },
  '/tonight': {
    ar: ['ماذا أشاهد الليلة؟ اقتراح فيلم أو مسلسل', 'محتار ماذا تشاهد الليلة؟ اختر مزاجك ووقتك ونقترح عليك فيلماً أو مسلسلاً مناسباً.'],
    en: ['What to watch tonight?', 'Not sure what to watch tonight? Pick your mood and time, and get a movie or show that fits.'],
  },
  '/guess': {
    ar: ['خمّن الفيلم: لعبة أفلام يومية', 'لعبة مجانية لعشاق السينما: خمّن اسم الفيلم من لقطة منه.'],
    en: ['Guess the movie: a daily film game', 'A free game for film lovers: name the movie from a single shot.'],
  },
  '/serielat-ai': {
    ar: ['مساعد سيريلات الذكي لاقتراح الأفلام والمسلسلات', 'صف ما تحب أن تشاهده بكلماتك، ويقترح عليك المساعد الذكي أفلاماً ومسلسلات تناسبك.'],
    en: ['SerieLat AI: movie and TV suggestions', 'Describe what you feel like watching, and the assistant suggests movies and shows to match.'],
  },
  '/lists': {
    ar: ['قوائم أفلام ومسلسلات جاهزة للمشاهدة', 'قوائم أفلام ومسلسلات مرتبة حسب المنصة والموضوع: نتفليكس، شاهد، برايم فيديو، أفلام مبنية على قصة حقيقية، مسلسلات تركية وكورية وخليجية وغيرها.'],
    en: ['Movie and TV lists, ready to watch', 'Movie and TV lists by service and theme: Netflix, Shahid, Prime Video, true stories, Turkish, Korean and Gulf series and more.'],
  },
};

const services = [
  { key: 'netflix', id: 8, ar: 'نتفليكس', en: 'Netflix', movie: ['', 'horror', 'action', 'comedy', 'thriller', 'sci-fi', 'family', 'romance'], tv: ['', 'drama', 'crime', 'comedy', 'mystery', 'sci-fi', 'action'] },
  { key: 'prime-video', id: 119, ar: 'أمازون برايم فيديو', en: 'Prime Video', movie: ['', 'horror', 'action', 'comedy', 'thriller'], tv: ['', 'drama', 'crime', 'comedy'] },
  // Arabic titles have few votes on TMDB, so these two go by popularity
  { key: 'shahid', id: 1715, ar: 'شاهد VIP', en: 'Shahid VIP', byPopularity: true, movie: ['', 'comedy'], tv: ['', 'drama', 'comedy', 'crime'] },
  { key: 'osn', id: 629, ar: 'OSN+', en: 'OSN+', movie: ['', 'action', 'comedy', 'horror'], tv: ['', 'drama', 'crime'] },
  { key: 'starzplay', id: 630, ar: 'ستارزبلاي', en: 'STARZPLAY', byPopularity: true, movie: [''], tv: [''] },
  { key: 'apple-tv', id: 350, ar: 'Apple TV', en: 'Apple TV', movie: [], tv: ['', 'drama', 'sci-fi'] },
];

const kinds = {
  movie: {
    '': { ar: 'أفضل الأفلام', en: 'Best movies' },
    horror: { id: 27, ar: 'أفضل أفلام الرعب', en: 'Best horror movies' },
    action: { id: 28, ar: 'أفضل أفلام الأكشن', en: 'Best action movies' },
    comedy: { id: 35, ar: 'أفضل الأفلام الكوميدية', en: 'Best comedy movies' },
    thriller: { id: 53, ar: 'أفضل أفلام الإثارة', en: 'Best thrillers' },
    'sci-fi': { id: 878, ar: 'أفضل أفلام الخيال العلمي', en: 'Best sci-fi movies' },
    family: { id: 10751, ar: 'أفضل الأفلام العائلية', en: 'Best family movies' },
    romance: { id: 10749, ar: 'أفضل الأفلام الرومنسية', en: 'Best romantic movies' },
  },
  tv: {
    '': { ar: 'أفضل المسلسلات', en: 'Best TV shows' },
    drama: { id: 18, ar: 'أفضل مسلسلات الدراما', en: 'Best drama shows' },
    crime: { id: 80, ar: 'أفضل مسلسلات الجريمة', en: 'Best crime shows' },
    comedy: { id: 35, ar: 'أفضل المسلسلات الكوميدية', en: 'Best comedy shows' },
    mystery: { id: 9648, ar: 'أفضل مسلسلات الغموض', en: 'Best mystery shows' },
    'sci-fi': { id: 10765, ar: 'أفضل مسلسلات الخيال العلمي والفانتازيا', en: 'Best sci-fi and fantasy shows' },
    action: { id: 10759, ar: 'أفضل مسلسلات الأكشن والمغامرة', en: 'Best action and adventure shows' },
  },
};

const top = votes => ({ sort_by: 'vote_average.desc', 'vote_count.gte': votes });
const popular = { sort_by: 'popularity.desc' };
// Chat, news and reality shows are not what people mean by a series
const dramaOnly = { without_genres: '10767,10763,10764,16,10762' };

const themes = [
  ['true-story-movies', 'movie', { with_keywords: 9672, ...top(1000) }, 'أفلام مبنية على قصة حقيقية', 'أفضل الأفلام المأخوذة من أحداث وقعت فعلاً، من الحروب إلى السير الذاتية.', 'Movies based on a true story', 'The best movies drawn from events that really happened.'],
  ['psychological-thriller-movies', 'movie', { with_keywords: 12565, ...top(300) }, 'أفلام إثارة نفسية تلعب بالعقل', 'أفلام غموض وتوتر نفسي تبقيك تفكر بعد نهايتها.', 'Psychological thrillers', 'Tense, mind-bending movies that stay with you after the end.'],
  ['time-travel-movies', 'movie', { with_keywords: 4379, ...top(300) }, 'أفلام السفر عبر الزمن', 'أفضل الأفلام التي تدور حول السفر إلى الماضي أو المستقبل.', 'Time travel movies', 'The best movies about going back to the past or into the future.'],
  ['space-movies', 'movie', { with_keywords: 9882, ...top(300) }, 'أفلام الفضاء', 'رحلات بين الكواكب ومعارك فضائية وقصص بقاء بعيداً عن الأرض.', 'Space movies', 'Journeys between planets, space battles and survival far from Earth.'],
  ['survival-movies', 'movie', { with_keywords: 10349, ...top(300) }, 'أفلام البقاء على قيد الحياة', 'أشخاص عالقون في أقسى الظروف يحاولون النجاة.', 'Survival movies', 'People stuck in the harshest places, trying to stay alive.'],
  ['heist-movies', 'movie', { with_keywords: 10051, ...top(300) }, 'أفلام السرقات والخطط الذكية', 'عصابات وخطط محكمة وخزائن لا يمكن فتحها.', 'Heist movies', 'Crews, clever plans and vaults nobody can open.'],
  ['serial-killer-movies', 'movie', { with_keywords: 10714, ...top(300) }, 'أفلام القاتل المتسلسل', 'تحقيقات ومطاردات خلف أخطر القتلة في السينما.', 'Serial killer movies', 'Investigations and chases after the most dangerous killers on film.'],
  ['zombie-movies', 'movie', { with_keywords: 12377, ...top(300) }, 'أفلام الزومبي', 'أفضل أفلام الموتى الأحياء، من الرعب إلى الكوميديا.', 'Zombie movies', 'The best of the living dead, from horror to comedy.'],
  ['post-apocalyptic-movies', 'movie', { with_keywords: 4458, ...top(300) }, 'أفلام نهاية العالم', 'كيف يعيش الناس بعد انهيار الحضارة؟', 'Post-apocalyptic movies', 'How do people live after the world falls apart?'],
  ['prison-movies', 'movie', { with_keywords: 378, ...top(200) }, 'أفلام السجون والهروب', 'قصص الحياة خلف القضبان ومحاولات الهروب.', 'Prison and escape movies', 'Life behind bars, and attempts to get out.'],
  ['artificial-intelligence-movies', 'movie', { with_keywords: 310, ...top(200) }, 'أفلام عن الذكاء الاصطناعي والروبوتات', 'حين تفكر الآلات: أفضل ما قدمته السينما عن الذكاء الاصطناعي.', 'Movies about artificial intelligence', 'When machines think: the best films about AI.'],
  ['short-sci-fi-movies', 'movie', { with_genres: 878, 'with_runtime.gte': 60, 'with_runtime.lte': 100, ...top(500) }, 'أفلام خيال علمي أقل من 100 دقيقة', 'خيال علمي ممتع لا يأخذ السهرة كلها.', 'Sci-fi movies under 100 minutes', 'Good science fiction that does not take the whole evening.'],
  ['movies-under-90-minutes', 'movie', { 'with_runtime.gte': 60, 'with_runtime.lte': 90, ...top(1000) }, 'أفلام قصيرة أقل من 90 دقيقة', 'أفلام عالية التقييم تنهيها في أقل من ساعة ونصف.', 'Movies under 90 minutes', 'Highly rated movies you can finish in under an hour and a half.'],
  ['anime-movies', 'movie', { with_genres: 16, with_original_language: 'ja', ...top(300) }, 'أفضل أفلام الأنمي', 'أفضل أفلام الرسوم اليابانية تقييماً، من استوديو جيبلي وغيره.', 'Best anime movies', 'The highest rated Japanese animated films, from Studio Ghibli and beyond.'],
  ['egyptian-movies', 'movie', { with_origin_country: 'EG', ...popular }, 'أفلام مصرية', 'أشهر الأفلام المصرية الآن، من الكوميديا إلى الأكشن والكلاسيكيات.', 'Egyptian movies', 'The most popular Egyptian movies right now.'],
  ['saudi-movies', 'movie', { with_origin_country: 'SA', with_original_language: 'ar', ...popular }, 'أفلام سعودية', 'أشهر الأفلام السعودية وأين تشاهدها.', 'Saudi movies', 'The most popular Saudi movies, and where to watch them.'],
  ['gulf-series', 'tv', { with_origin_country: 'SA|KW|AE|QA|BH', ...dramaOnly, ...popular }, 'مسلسلات خليجية', 'أشهر المسلسلات السعودية والكويتية والإماراتية الآن.', 'Gulf series', 'The most popular Saudi, Kuwaiti and Emirati series right now.'],
  ['egyptian-series', 'tv', { with_origin_country: 'EG', ...dramaOnly, ...popular }, 'مسلسلات مصرية', 'أشهر المسلسلات المصرية الآن، مع القصة والحلقات وأين تشاهدها.', 'Egyptian series', 'The most popular Egyptian series right now.'],
  ['syrian-series', 'tv', { with_origin_country: 'SY', ...dramaOnly, ...popular }, 'مسلسلات سورية', 'أشهر أعمال الدراما السورية، من الأعمال الشامية إلى الاجتماعية.', 'Syrian series', 'The best known Syrian drama.'],
  ['turkish-series', 'tv', { with_origin_country: 'TR', 'vote_count.gte': 10, ...dramaOnly, ...popular }, 'مسلسلات تركية', 'أشهر المسلسلات التركية الآن، مع القصة وعدد الحلقات وأين تشاهدها.', 'Turkish series', 'The most popular Turkish series right now.'],
  ['korean-series', 'tv', { with_origin_country: 'KR', 'vote_count.gte': 50, ...dramaOnly, ...popular }, 'مسلسلات كورية', 'أشهر الدراما الكورية الآن، من الرومنسية إلى الإثارة.', 'Korean series', 'The most popular Korean dramas right now.'],
  ['anime-series', 'tv', { with_genres: 16, with_original_language: 'ja', ...top(300) }, 'أفضل مسلسلات الأنمي', 'أفضل مسلسلات الأنمي تقييماً، مع عدد المواسم والحلقات.', 'Best anime series', 'The highest rated anime series, with seasons and episodes.'],
  ['mini-series', 'tv', { with_type: 2, ...top(500) }, 'مسلسلات قصيرة من موسم واحد', 'مسلسلات محدودة الحلقات بقصة مكتملة، تنهيها في أيام.', 'Mini series', 'Limited series with a complete story you can finish in days.'],
];

/** Every ready-made list: which service or theme, its words, and the TMDB query behind it. */
export const lists = [
  ...services.flatMap(s => ['movie', 'tv'].flatMap(type => s[type].map(kind => {
    const k = kinds[type][kind];
    const what = type === 'movie' ? 'movies' : 'series';
    return {
      slug: [kind, what, s.key].filter(Boolean).join('-'),
      type,
      service: s.key,
      group: { ar: s.ar, en: s.en },
      // Under the service's own heading its name need not be repeated
      short: { ar: k.ar, en: k.en },
      ar: [`${k.ar} على ${s.ar} في السعودية`, `${k.ar} المتاحة للمشاهدة على ${s.ar} في السعودية، مرتبة حسب ${s.byPopularity ? 'الأكثر شهرة' : 'تقييم المشاهدين'} وتتحدث تلقائياً.`],
      en: [`${k.en} on ${s.en} in Saudi Arabia`, `${k.en} you can watch on ${s.en} in Saudi Arabia, by ${s.byPopularity ? 'popularity' : 'viewer rating'} and updated automatically.`],
      params: {
        watch_region: 'SA', with_watch_providers: s.id, with_watch_monetization_types: 'flatrate',
        ...(k.id ? { with_genres: k.id } : type === 'tv' ? { without_genres: '10767,10763' } : {}),
        ...(s.byPopularity ? popular : top(type === 'movie' ? 300 : 200)),
      },
    };
  }))),
  ...themes.map(([slug, type, params, arTitle, arText, enTitle, enText]) => ({
    slug, type, params, group: type === 'movie' ? { ar: 'أفلام حسب الموضوع', en: 'Movies by theme' } : { ar: 'مسلسلات حسب البلد والنوع', en: 'Series by country and kind' },
    ar: [arTitle, arText], en: [enTitle, enText],
  })),
];

export const findList = slug => lists.find(l => l.slug === slug);

/** Lists worth opening after this one: same service or theme first, then the same kind elsewhere. */
export const relatedLists = list => [
  ...lists.filter(l => l !== list && l.group.en === list.group.en),
  ...lists.filter(l => l.group.en !== list.group.en && l.type === list.type && l.params.with_genres === list.params.with_genres),
].slice(0, 12);

export function pageSeo(path, lang) {
  const page = Object.hasOwn(pages, path) ? pages[path] : path.startsWith('/lists/') ? findList(path.slice(7)) : undefined;
  return page ? { title: page[lang][0], description: page[lang][1] } : null;
}

export const staticPaths = Object.keys(pages);

export function titleSeo(type, title, original, year, lang) {
  const both = original && original !== title && /^[\x20-\u024f]+$/.test(original) ? `${title} ${original}` : title;
  const name = year ? `${both} (${year})` : both;
  if (lang === 'ar') return type === 'movie' ? `فيلم ${name}: القصة والأبطال وأين تشاهده` : `مسلسل ${name}: الحلقات والأبطال وأين تشاهده`;
  return type === 'movie' ? `${name}: cast, story and where to watch` : `${name}: episodes, cast and where to watch`;
}

export const personSeo = (name, lang) => (lang === 'ar' ? `${name}: السيرة وكل الأفلام والمسلسلات` : `${name}: biography, movies and TV shows`);

/** Name of a genre or year page. */
export function browseSeo(type, { genre, year }, lang) {
  if (lang === 'ar') return [type === 'movie' ? 'أفلام' : 'مسلسلات', genre, year].filter(Boolean).join(' ');
  return [genre, type === 'movie' ? 'movies' : 'TV shows', year && `from ${year}`].filter(Boolean).join(' ');
}
