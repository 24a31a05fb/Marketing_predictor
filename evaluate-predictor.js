const DATASET_STATS = {
  platform_scores: { Facebook: 0.0822, Instagram: 0.07987, Reddit: 0.08115, Twitter: 0.080025, YouTube: 0.080135 },
  topic_scores: { Delivery: 0.08066, Marketing: 0.07806, Pricing: 0.078095, Product: 0.08622, Returns: 0.08226, Support: 0.07966 },
  sentiment_scores: { Positive: 0.08061, Negative: 0.081715, Neutral: 0.078 },
  phase_scores: { Launch: 0.08022, 'Post-Launch': 0.08046, 'Pre-Launch': 0.081285 },
  emotion_scores: { Excited: 0.08222, Happy: 0.08035, Confused: 0.07894, Sad: 0.08242, Angry: 0.07922 },
  median_eng: 0.08060,
  p25: 0.0491,
  p75: 0.1631,
  p90: 0.4119
};

const CTA_WORDS = ['buy', 'shop', 'get', 'try', 'discover', 'learn', 'order', 'click', 'visit', 'grab', 'start', 'join', 'book', 'download', 'sign up'];
const VALUE_WORDS = ['save', 'free', 'faster', 'easy', 'easier', 'better', 'new', 'improve', 'boost', 'grow', 'discount', 'offer', 'exclusive', 'limited', 'results', 'track', 'tracking', 'support', 'help', 'demo'];
const GENERIC_PHRASES = ['we are excited', 'we are proud', 'world class', 'leading solution', 'innovative solution', 'best in class', 'high quality', 'great service', 'trusted partner', 'cutting edge', 'seamless experience'];
const STOP_WORDS = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'to', 'for', 'of', 'in', 'on', 'with', 'at', 'by', 'from', 'is', 'are', 'be', 'your', 'our', 'you', 'we', 'it', 'this', 'that', 'now', 'today']);
const TOPIC_PLATFORM_FIT = {
  Delivery: { Facebook: 5, Twitter: 3, Reddit: 2, Instagram: 1, YouTube: 0 },
  Marketing: { Instagram: 7, Facebook: 3, YouTube: 2, Twitter: 1, Reddit: 0 },
  Pricing: { Reddit: 5, Facebook: 3, Instagram: 2, Twitter: 1, YouTube: 0 },
  Product: { YouTube: 6, Instagram: 4, Facebook: 3, Reddit: 1, Twitter: 1 },
  Returns: { Facebook: 5, Reddit: 3, Twitter: 2, Instagram: 1, YouTube: 0 },
  Support: { Instagram: 7, Facebook: 3, Twitter: 3, Reddit: 2, YouTube: 0 }
};
const LIVE_FORMAT_STATS = {
  overall_mean: 0.07123468720713291,
  formats: {
    link: { count: 63, mean: 0.0801421957029546, adjusted_mean: 0.07302791349150965, score_boost: 0.39 },
    photo: { count: 4288, mean: 0.03999834941128393, adjusted_mean: 0.04171905958553816, score_boost: -6.49 },
    status: { count: 365, mean: 0.09563379347713784, adjusted_mean: 0.08571457467332703, score_boost: 3.19 },
    video: { count: 2334, mean: 0.12456569391013718, adjusted_mean: 0.11940593631570041, score_boost: 10.6 }
  }
};

function countKeywordMatches(textLower, words) {
  return words.reduce((count, word) => {
    const pattern = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    return count + (pattern.test(textLower) ? 1 : 0);
  }, 0);
}

function extractFeatures(text, hashtags) {
  const textLower = text.toLowerCase();
  const textLen = text.trim().length;
  const words = (textLower.match(/\b[a-z0-9']+\b/g) || []);
  const uniqueWords = new Set(words);
  const meaningfulWords = words.filter((word) => word.length > 2 && !STOP_WORDS.has(word));
  const sentences = text.split(/[.!?]+/).map((part) => part.trim()).filter(Boolean);
  const hasQuestion = text.includes('?') ? 1 : 0;
  const hasExclaim = text.includes('!') ? 1 : 0;
  const ctaCount = countKeywordMatches(textLower, CTA_WORDS);
  const hashtagCount = (hashtags.match(/#/g) || []).length;
  const valueWordCount = countKeywordMatches(textLower, VALUE_WORDS);
  const genericPhraseCount = GENERIC_PHRASES.filter((phrase) => textLower.includes(phrase)).length;
  const uniqueRatio = words.length ? uniqueWords.size / words.length : 0;
  const repeatedWordHits = words.reduce((count, word, index) => {
    if (index === 0) return count;
    return count + (words[index - 1] === word ? 1 : 0);
  }, 0);
  const repeatedPhraseHits = /(very\s+very|buy\s+now\s+buy\s+now|limited\s+time\s+limited\s+time|best\s+best)/i.test(textLower) ? 1 : 0;
  const hasNumber = /\d/.test(text) ? 1 : 0;

  return {
    textLower,
    textLen,
    wordCount: words.length,
    meaningfulWordCount: meaningfulWords.length,
    sentenceCount: sentences.length,
    hasQuestion,
    hasExclaim,
    ctaCount,
    hashtagCount,
    valueWordCount,
    genericPhraseCount,
    uniqueRatio,
    repeatedWordHits,
    repeatedPhraseHits,
    hasNumber
  };
}

function getPlatformBaseScore(platform) {
  const raw = DATASET_STATS.platform_scores[platform] || DATASET_STATS.median_eng;
  return Math.round((raw - DATASET_STATS.median_eng) * 450);
}

function getTopicBaseScore(topic) {
  const raw = DATASET_STATS.topic_scores[topic] || DATASET_STATS.median_eng;
  return Math.round((raw - DATASET_STATS.median_eng) * 700);
}

function getTopicPlatformFitBonus(topic, platform) {
  return TOPIC_PLATFORM_FIT[topic]?.[platform] || 0;
}

function getFormatBoost(platform, format) {
  if (platform !== 'Facebook') return 0;
  return Math.round((LIVE_FORMAT_STATS.formats[format]?.score_boost || 0) * 0.6);
}

function getLengthScore(features) {
  if (features.wordCount < 4 || features.textLen < 18) return -20;
  if (features.textLen < 40) return -12;
  if (features.textLen < 70) return -4;
  if (features.textLen <= 220) return 9;
  if (features.textLen <= 360) return 4;
  if (features.textLen <= 500) return -2;
  return -8;
}

function getValuePropScore(features) {
  if (features.valueWordCount >= 3 && (features.hasNumber || features.textLower.includes('how to') || features.textLower.includes('why '))) return 10;
  if (features.valueWordCount >= 2) return 6;
  if (features.valueWordCount === 1) return 2;
  return -12;
}

function getCtaScore(features) {
  if (features.ctaCount === 0) return -14;
  if (features.ctaCount === 1) return 7;
  if (features.ctaCount === 2) return 9;
  return 5;
}

function getHashtagScore(features) {
  if (features.hashtagCount === 0) return 0;
  if (features.hashtagCount <= 3) return 2;
  if (features.hashtagCount <= 5) return -4;
  return -12;
}

function getClarityScore(features) {
  let score = 0;

  if (features.meaningfulWordCount < 3) score -= 16;
  else if (features.meaningfulWordCount < 6) score -= 6;

  if (features.uniqueRatio < 0.45) score -= 12;
  else if (features.uniqueRatio < 0.62) score -= 6;

  if (features.genericPhraseCount > 0) score -= Math.min(12, features.genericPhraseCount * 5);

  if (features.repeatedWordHits > 0) score -= Math.min(10, features.repeatedWordHits * 3);
  if (features.repeatedPhraseHits > 0) score -= 6;

  return score;
}

function getStructureScore(features) {
  let score = 0;

  if (features.sentenceCount >= 2) score += 3;
  if (features.hasQuestion) score += 2;
  if (features.hasExclaim) score += 1;

  return score;
}

function getSpecificityScore(features) {
  if (features.hasNumber && features.valueWordCount >= 2) return 3;
  return 0;
}

function getHeuristicBreakdown(platform, format, topic, sentiment, phase, emotion, text, hashtags) {
  const features = extractFeatures(text, hashtags);
  let rawScore = 20;

  rawScore += getPlatformBaseScore(platform);
  rawScore += getTopicBaseScore(topic);
  rawScore += getFormatBoost(platform, format);

  const sentimentBoosts = { Positive: 2, Neutral: 0, Negative: 1 };
  rawScore += sentimentBoosts[sentiment] || 0;

  const phaseBoosts = { 'Pre-Launch': 2, Launch: 1, 'Post-Launch': 0 };
  rawScore += phaseBoosts[phase] || 0;

  const emotionBoosts = { Excited: 2, Happy: 2, Confused: -1, Sad: 0, Angry: -2 };
  rawScore += emotionBoosts[emotion] || 0;

  rawScore += getLengthScore(features);
  rawScore += getStructureScore(features);
  rawScore += getValuePropScore(features);
  rawScore += getSpecificityScore(features);
  rawScore += getCtaScore(features);
  rawScore += getHashtagScore(features);
  rawScore += getClarityScore(features);
  rawScore += getTopicPlatformFitBonus(topic, platform);

  return {
    score: Math.max(10, Math.min(96, Math.round(rawScore))),
    features
  };
}

function computeScore(platform, format, topic, sentiment, phase, emotion, text, hashtags) {
  return getHeuristicBreakdown(platform, format, topic, sentiment, phase, emotion, text, hashtags).score;
}

function predictEngagementRate(platform, format, topic, sentiment, phase, emotion, text, hashtags) {
  const score = computeScore(platform, format, topic, sentiment, phase, emotion, text, hashtags);
  const platformBase = DATASET_STATS.platform_scores[platform] || DATASET_STATS.median_eng;
  const topicBase = DATASET_STATS.topic_scores[topic] || DATASET_STATS.median_eng;
  const formatBase = platform === 'Facebook'
    ? (LIVE_FORMAT_STATS.formats[format]?.adjusted_mean || LIVE_FORMAT_STATS.overall_mean)
    : LIVE_FORMAT_STATS.overall_mean;
  const blendedBase = (platformBase * 0.35) + (topicBase * 0.25) + (formatBase * 0.4);
  const scoreOffset = (score - 50) * 0.0014;
  return Math.max(0.03, Math.min(0.28, blendedBase + scoreOffset));
}

function getPlatformRankings(format, topic, sentiment, phase, emotion, text, hashtags, selectedPlatform) {
  const platforms = ['Instagram', 'Facebook', 'YouTube', 'Twitter', 'Reddit'];
  const ranked = platforms.map((name) => ({
    name,
    score: computeScore(name, format, topic, sentiment, phase, emotion, text, hashtags),
    selected: name === selectedPlatform
  })).sort((a, b) => b.score - a.score);

  const bestScore = ranked[0].score;
  return ranked.map((item, index) => ({
    ...item,
    recommended: index === 0 || item.score >= bestScore - 3
  }));
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function runCase(name, fn) {
  try {
    const details = fn();
    console.log(`PASS ${name}`);
    if (details) console.log(`  ${details}`);
  } catch (error) {
    console.error(`FAIL ${name}`);
    console.error(`  ${error.message}`);
    process.exitCode = 1;
  }
}

const baselineText = 'Shipping update for your latest order.';
const improvedText = 'Shipping update for your latest order. Want faster answers? Click to get tracking details now!';
const baselineTags = '#brand';
const improvedTags = '#brand #shipping #update';

runCase('Improved copy should score higher than the baseline', () => {
  const base = computeScore('Facebook', 'status', 'Delivery', 'Negative', 'Launch', 'Angry', baselineText, baselineTags);
  const improved = computeScore('Facebook', 'status', 'Delivery', 'Negative', 'Launch', 'Angry', improvedText, improvedTags);
  assert(improved > base, `expected improved (${improved}) > base (${base})`);
  return `base=${base}, improved=${improved}`;
});

runCase('CTA scoring should stay monotonic after two CTA words', () => {
  const twoCtas = computeScore('Facebook', 'status', 'Delivery', 'Positive', 'Launch', 'Happy', 'Get updates now and click to learn more about your delivery.', '#delivery');
  const threeCtas = computeScore('Facebook', 'status', 'Delivery', 'Positive', 'Launch', 'Happy', 'Get updates now, click to learn more, and discover tracking details today.', '#delivery');
  assert(threeCtas >= twoCtas, `expected three CTAs (${threeCtas}) >= two CTAs (${twoCtas})`);
  return `two=${twoCtas}, three=${threeCtas}`;
});

runCase('Too many hashtags should be penalized', () => {
  const moderate = computeScore('Instagram', 'photo', 'Marketing', 'Positive', 'Pre-Launch', 'Excited', 'Discover our new launch and shop today!', '#launch #new #brand');
  const spammy = computeScore('Instagram', 'photo', 'Marketing', 'Positive', 'Pre-Launch', 'Excited', 'Discover our new launch and shop today!', '#one #two #three #four #five #six #seven #eight');
  assert(spammy < moderate, `expected spammy (${spammy}) < moderate (${moderate})`);
  return `moderate=${moderate}, spammy=${spammy}`;
});

runCase('Platform rankings should use the same score logic as the predictor', () => {
  const rankings = getPlatformRankings('link', 'Pricing', 'Positive', 'Pre-Launch', 'Excited', 'Save more today. Click to learn about our latest offer!', '#deal #pricing', 'Instagram');
  const top = rankings[0];
  const recomputed = computeScore(top.name, 'link', 'Pricing', 'Positive', 'Pre-Launch', 'Excited', 'Save more today. Click to learn about our latest offer!', '#deal #pricing');
  assert(top.score === recomputed, `expected top score ${top.score} to equal recomputed ${recomputed}`);
  return `top=${top.name} (${top.score})`;
});

runCase('Engagement estimate should stay within the displayed range', () => {
  const estimate = predictEngagementRate('YouTube', 'video', 'Product', 'Positive', 'Launch', 'Happy', 'Watch the demo and learn why early buyers love this product!', '#demo #product');
  assert(estimate >= 0.03 && estimate <= 0.28, `estimate ${estimate} out of range`);
  return `estimate=${(estimate * 100).toFixed(1)}%`;
});

runCase('Short, low-signal copy should score lower than a structured draft', () => {
  const weak = computeScore('Twitter', 'status', 'Support', 'Neutral', 'Post-Launch', 'Confused', 'Help.', '');
  const structured = computeScore('Twitter', 'status', 'Support', 'Neutral', 'Post-Launch', 'Confused', 'Need help with your account? Visit our help center to get support fast.', '#support');
  assert(structured > weak, `expected structured (${structured}) > weak (${weak})`);
  return `weak=${weak}, structured=${structured}`;
});

runCase('Weak corporate copy should fall into the low range', () => {
  const weak = computeScore('Instagram', 'photo', 'Marketing', 'Neutral', 'Post-Launch', 'Happy', 'We are excited to share our innovative solution.', '#brand');
  assert(weak <= 40, `expected weak corporate draft <= 40, got ${weak}`);
  return `weak=${weak}`;
});

runCase('Balanced copy should land in the middle range', () => {
  const average = computeScore('Facebook', 'status', 'Support', 'Neutral', 'Launch', 'Happy', 'Need help with delivery delays? Visit our help center for tracking updates and quick answers.', '#support #delivery');
  assert(average >= 40 && average <= 70, `expected average draft in 40-70, got ${average}`);
  return `average=${average}`;
});

runCase('Strong copy should reach the high range', () => {
  const strong = computeScore('YouTube', 'video', 'Product', 'Positive', 'Pre-Launch', 'Excited', 'See how the new product cuts setup time by 50%. Watch the demo and start your free trial today.', '#demo #product');
  assert(strong >= 70, `expected strong draft >= 70, got ${strong}`);
  return `strong=${strong}`;
});

runCase('Video format should generally outperform photo format with the same draft', () => {
  const photo = computeScore('Facebook', 'photo', 'Product', 'Positive', 'Launch', 'Happy', 'Watch the product demo and discover the new features today!', '#product #demo');
  const video = computeScore('Facebook', 'video', 'Product', 'Positive', 'Launch', 'Happy', 'Watch the product demo and discover the new features today!', '#product #demo');
  assert(video > photo, `expected video (${video}) > photo (${photo})`);
  return `photo=${photo}, video=${video}`;
});

runCase('Facebook format boost should not leak into non-Facebook platforms', () => {
  const instaPhoto = computeScore('Instagram', 'photo', 'Product', 'Positive', 'Launch', 'Happy', 'Watch the product demo and discover the new features today!', '#product #demo');
  const instaVideo = computeScore('Instagram', 'video', 'Product', 'Positive', 'Launch', 'Happy', 'Watch the product demo and discover the new features today!', '#product #demo');
  assert(Math.abs(instaVideo - instaPhoto) <= 1, `expected near-equal Instagram scores, got photo=${instaPhoto}, video=${instaVideo}`);
  return `instagram photo=${instaPhoto}, video=${instaVideo}`;
});
