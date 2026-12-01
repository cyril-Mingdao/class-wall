/*! 課堂互動牆 — © 2026 詹宗龍（臺中明道中學）保留一切權利。 */
/**
 * feel.js — 「情緒」題型的情緒詞：正面／負面各 33 個，分成 5 小類，每類由強烈排到輕微。
 * 漢字、臺羅、華語釋義依教育部《臺灣台語常用詞辭典》（kautian.ods，2026-12-01 查詢）。
 *   - 辭典用字不同者改用辭典寫法：鬱悴→鬱卒、委曲→委屈、青狂→生狂（tshenn-kông）。
 *   - nd: true＝辭典未收此詞目，臺羅依單字讀音組合（有人愛、愛著人、驚疑、著狂、心疼）。
 * 詞條與拼音參考教育部《臺灣台語常用詞辭典》，其著作權屬原權利人。
 * 格式：[台語漢字, 臺羅, 華語, nd?]
 */
export const FEELINGS = {
  pos: {
    label: '正面情緒', icon: '😊',
    groups: [
      { name: '歡喜', zh: '快樂', words: [
        ['樂暢', 'lo̍k-thiòng', '暢快歡樂'], ['歡喜', 'huann-hí', '高興'], ['甜蜜', 'tinn-bi̍t', '甜蜜幸福'],
        ['心適', 'sim-sik', '開心有趣'], ['趣味', 'tshù-bī', '有趣'],
      ] },
      { name: '感動', zh: '溫暖', words: [
        ['感動', 'kám-tōng', '感動'], ['愛著人', 'ài-tio̍h-lâng', '愛上一個人', 1], ['有人愛', 'ū-lâng-ài', '被愛', 1],
        ['感激', 'kám-kik', '真心感謝'], ['感心', 'kám-sim', '感動、感激'], ['燒烙', 'sio-lō', '溫暖'], ['安慰', 'an-uì', '欣慰'],
      ] },
      { name: '自信', zh: '有勇氣', words: [
        ['驕傲', 'kiau-ngōo', '自豪'], ['風神', 'hong-sîn', '威風、神氣'], ['勇敢', 'ióng-kám', '勇敢'],
        ['有力', 'ū-la̍t', '有力量'], ['自信', 'tsū-sìn', '自信'], ['勉勵', 'bián-lē', '受到鼓勵'],
      ] },
      { name: '熱情', zh: '有活力', words: [
        ['熱情', 'jia̍t-tsîng', '熱情'], ['活力', 'ua̍h-li̍k', '有活力'], ['積極', 'tsik-ki̍k', '積極'],
        ['希望', 'hi-bāng', '有期望'], ['好玄', 'hònn-hiân', '好奇'], ['開放', 'khai-hòng', '心胸開放'],
      ] },
      { name: '安心', zh: '平靜', words: [
        ['滿足', 'buán-tsiok', '滿足'], ['自由', 'tsū-iû', '自由'], ['敨放', 'tháu-pàng', '放鬆、解脫'],
        ['輕鬆', 'khin-sang', '輕鬆'], ['甘願', 'kam-guān', '心甘情願'], ['安全', 'an-tsuân', '安心'],
        ['齊勻', 'tsiâu-ûn', '平順周全'], ['冷靜', 'líng-tsīng', '冷靜'], ['恬靜', 'tiām-tsīng', '安靜'],
      ] },
    ],
  },
  neg: {
    label: '負面情緒', icon: '😣',
    groups: [
      { name: '受氣', zh: '生氣', words: [
        ['憤怒', 'hùn-nōo', '憤怒'], ['受氣', 'siū-khì', '生氣'], ['慼心', 'tsheh-sim', '怨恨傷心'],
        ['齷齪', 'ak-tsak', '鬱悶煩躁'], ['著觸', 'tio̍h-tak', '受挫、不順'], ['礙虐', 'gāi-gio̍h', '彆扭不舒服'],
      ] },
      { name: '傷心', zh: '難過', words: [
        ['悲哀', 'pi-ai', '悲傷'], ['艱苦', 'kan-khóo', '難過'], ['受傷', 'siū-siong', '受傷'],
        ['心疼', 'sim-thiànn', '心痛', 1], ['鬱卒', 'ut-tsut', '鬱悶'], ['凊心', 'tshìn-sim', '灰心、寒心'],
        ['委屈', 'uí-khut', '委屈'], ['孤單', 'koo-tuann', '孤單'], ['毋甘', 'm̄-kam', '捨不得、不忍'],
      ] },
      { name: '驚惶', zh: '害怕', words: [
        ['驚惶', 'kiann-hiânn', '驚恐'], ['著狂', 'tio̍h-kông', '慌了手腳', 1], ['生狂', 'tshenn-kông', '慌張'],
        ['驚疑', 'kiann-gî', '害怕又懷疑', 1], ['慒心', 'tso-sim', '煩心焦慮'], ['不安', 'put-an', '不安'],
        ['緊張', 'kín-tiunn', '緊張'], ['掛心', 'khuà-sim', '擔心'],
      ] },
      { name: '失望', zh: '失落', words: [
        ['失望', 'sit-bōng', '失望'], ['失落', 'sit-lo̍h', '失落'], ['遺憾', 'uî-hām', '遺憾'],
        ['無奈', 'bô-nāi', '無可奈何'], ['失神', 'sit-sîn', '恍神'],
      ] },
      { name: '後悔', zh: '自責', words: [
        ['懊惱', 'àu-náu', '悔恨鬱悶'], ['後悔', 'hiō-hué', '後悔'], ['自責', 'tsū-tsik', '自責'],
        ['見笑', 'kiàn-siàu', '羞愧'], ['虧欠', 'khui-khiàm', '過意不去'],
      ] },
    ],
  },
};

/** 漢字 → { side:'pos'|'neg', group, tl, zh } */
export const FEEL_INDEX = (() => {
  const m = new Map();
  for (const [side, s] of Object.entries(FEELINGS)) for (const g of s.groups) for (const [h, tl, zh] of g.words) m.set(h, { side, group: g.name, tl, zh });
  return m;
})();

/** 老師的罐頭題目（點一下帶入題目與題型）。 */
export const PRESETS = [
  { prompt: '請寫出你的觀點！', kind: 'wall' },
  { prompt: '你敢有問題欲問老師？', kind: 'qa' },
  { prompt: '你今仔日的心情啥款？', kind: 'feel' },
  { prompt: '你對這个議題有啥物感受？', kind: 'feel' },
  { prompt: '這節課你學著啥物？', kind: 'wall' },
  { prompt: '用一个詞講你的感覺', kind: 'cloud' },
];
