import type { MergedReview, MergedShop } from '@/lib/types';

export const ART = [
  'coffee',
  'noodles',
  'bread',
  'books',
  'bar',
  'cake',
  'iced',
  'bao',
  'flowers',
  'pizza',
  'vinyl',
  'tea',
] as const;
export type Art =
  | (typeof ART)[number]
  | 'grill'
  | 'fish'
  | 'rice'
  | 'steak'
  | 'hotpot'
  | 'sushi'
  | 'burger'
  | 'chicken'
  | 'skewers'
  | 'wok'
  | 'restaurant'
  | 'boba';
export type View = 'discover' | 'favorites' | 'visited';

export const GUIDE_CENTER = { lng: 121.4712, lat: 31.2274 };
export const isExample = (id: string) => id.startsWith('guide-');

// Fictional examples are never inserted into the shared shop or change tables.
const places: [string, string, string, number, number, number, number, string, string[], string, string][] = [
  [
    '梧桐里咖啡',
    '咖啡',
    '静安区奉贤路 86 号',
    -1575,
    -197,
    4.8,
    38,
    '08:30–19:00',
    ['手冲咖啡', '适合独处', '宠物友好'],
    '店门口有两张小凳子，下午阳光会从梧桐叶的缝里漏下来。点了杯云南水洗，喝到最后有点像红茶。',
    '喜欢窗边的单人位。桂花拿铁甜度刚好，工作日早上来很安静。',
  ],
  [
    '阿明牛肉面',
    '美食',
    '静安区愚园路 128 弄',
    -3281,
    609,
    4.7,
    32,
    '10:00–21:00',
    ['老字号', '招牌牛肉面'],
    '面条有嚼劲，牛肉炖得酥烂，记得要一勺老板自己做的辣油。',
    '中午十二点会排队。红汤看着浓，喝起来很清爽。',
  ],
  [
    '麦屿面包房',
    '甜品',
    '静安区海防路 72 号',
    -2614,
    -1246,
    4.9,
    26,
    '08:00–18:30',
    ['现烤可颂', '法式烘焙'],
    '赶上刚出炉的可颂，外壳一碰就碎，里面还是温热的。',
    '海盐卷和开心果可颂都好吃，下午去有几款已经卖完了。',
  ],
  [
    '半页书店',
    '书店',
    '黄浦区自忠路 15 号',
    182,
    1038,
    4.8,
    45,
    '10:00–21:00',
    ['独立书店', '人文艺术', '安静'],
    '小小的二楼有一整面墙的摄影集，可以在窗边坐上一个下午。',
    '店员挑的城市散步书单很有意思，淘到一本很久没见的旧书。',
  ],
  [
    '夜航小酒馆',
    '酒吧',
    '静安区天目东路 318 号',
    -898,
    -1863,
    4.6,
    98,
    '18:00–02:00',
    ['特调鸡尾酒', '爵士乐'],
    '适合两三个人聊聊天，酒单会跟着节气换。',
    '青梅特调很清爽，吧台有几张舒服的高脚椅。',
  ],
  [
    '一口甜',
    '甜品',
    '黄浦区昭通路 38 号',
    556,
    -454,
    4.7,
    42,
    '11:00–20:00',
    ['草莓蛋糕', '下午茶'],
    '奶油很轻，草莓有一点点自然的酸，正好平衡了甜度。',
    '两个人分一块刚好，坐在小院子里很舒服。',
  ],
  [
    '慢半拍 Coffee',
    '咖啡',
    '黄浦区建国中路 26 号',
    -756,
    2144,
    4.5,
    30,
    '08:00–18:00',
    ['冰拿铁', '街角小店'],
    '小小的外带窗口，拿铁很香，顺着街道走一走正好。',
    '可以选豆子，推荐试试果香那款。',
  ],
  [
    '弄堂生煎',
    '美食',
    '黄浦区海潮路 56 号',
    1715,
    2233,
    4.6,
    21,
    '06:30–19:30',
    ['上海小吃', '平价早餐'],
    '底子焦脆，肉馅鲜甜，刚拿到手要小心汤汁。',
    '生煎配一碗小馄饨，就是很满足的早饭。',
  ],
  [
    '花间集',
    '花店',
    '徐汇区东平路 12 号',
    -2686,
    2394,
    4.8,
    68,
    '09:00–20:00',
    ['当季鲜花', '手作花束'],
    '买了几枝当季的郁金香，店主还仔细说了换水的频率。',
    '门口成排的小雏菊太好看了，可以按预算搭一小束。',
  ],
  [
    '柴火披萨',
    '美食',
    '普陀区常德路 1126 号',
    -3900,
    -1033,
    4.5,
    88,
    '11:30–22:00',
    ['窑烤披萨', '适合聚餐'],
    '饼边有淡淡焦香，番茄和罗勒很新鲜。',
    '周末去的时候坐满了，建议错开饭点。',
  ],
  [
    '黑胶星球',
    '唱片店',
    '长宁区镇宁路 78 号',
    -4022,
    1414,
    4.9,
    76,
    '13:00–22:00',
    ['黑胶唱片', '复古空间'],
    '有很多日本爵士的旧碟，角落可以坐下来试听。',
    '店主很健谈，按我喜欢的乐队推荐了三张唱片。',
  ],
  [
    '青山茶室',
    '茶馆',
    '浦东新区银城中路 28 号',
    2248,
    -702,
    4.7,
    66,
    '10:00–21:30',
    ['中式茶饮', '临窗座位'],
    '点了壶白茶和两块茶点，坐在窗边看江景。',
    '空间宽敞，茶具也挑得很用心。',
  ],
];

const authors = ['小满', '阿海', '木子', '夏至', '南风', '圆圆'];
export const examples = places.map(
  ([name, category, address, x, y, score, price, businessHours, tags, a, b], i) => {
    const id = 'guide-' + ART[i];
    const date = new Date(Date.UTC(2026, 3, 20 - i)).toISOString();
    const shop: MergedShop = {
      id,
      name,
      category,
      address,
      tags,
      businessHours,
      phone: '',
      lng: 121.48 + x / 95200,
      lat: 31.23 - y / 111200,
      isDeleted: false,
      createdAt: date,
      updatedAt: date,
      _syncBadge: 'synced',
      _syncId: null,
      reviewCount: 2,
      avgRating: score,
      avgPrice: price,
    };
    const reviews: MergedReview[] = [a, b].map((content, j) => ({
      id: id + '-' + j,
      shopId: id,
      rating: +(score + (j ? -0.1 : 0.1)).toFixed(1),
      author: authors[(i + j * 2) % authors.length],
      content,
      avgPrice: price + (j ? -2 : 2),
      tags: [],
      visitDate: date.slice(0, 10),
      createdAt: date,
      updatedAt: date,
      isDeleted: false,
      _syncBadge: 'synced',
      _syncId: null,
    }));
    return { shop, reviews };
  },
);

export function withExampleReviews(local: MergedReview[]) {
  return examples.map(({ shop, reviews }) => {
    const added = local.filter((r) => r.shopId === shop.id);
    if (!added.length) return shop;
    const entries = reviews.concat(added);
    const prices = entries.flatMap((r) => (r.avgPrice == null ? [] : [r.avgPrice]));
    return {
      ...shop,
      reviewCount: entries.length,
      avgPrice: prices.reduce((sum, n) => sum + n, 0) / prices.length,
      avgRating: entries.reduce((sum, r) => sum + r.rating, 0) / entries.length,
    };
  });
}

// POI data often contains only a top-level category such as 餐饮服务. Use a specific
// category when available, then the shop name and tags, before falling back to a generic icon.
const artPatterns: [RegExp, Art][] = [
  [/奶茶|珍珠茶|水果茶|果茶|茶饮|饮品|bubble tea|boba/i, 'boba'],
  [/冰咖啡|冰拿铁|冰美式|iced coffee/i, 'iced'],
  [/咖啡|拿铁|美式咖|意式浓缩|coffee|caf[ée]|espresso|latte/i, 'coffee'],
  [/披萨|比萨|pizza/i, 'pizza'],
  [/面包|烘焙|可颂|吐司|贝果|bakery|croissant/i, 'bread'],
  [/甜品|甜点|蛋糕|冰淇淋|冰激凌|糖水|糕点|巧克力|布丁|甜甜圈|dessert|cake|gelato/i, 'cake'],
  [/酒吧|酒馆|啤酒|精酿|鸡尾酒|清吧|威士忌|居酒屋|\b(?:bar|pub|cocktails?)\b/i, 'bar'],
  [/茶馆|茶楼|茶室|茶社|茶坊|茶舍|茶庄|茗茶|茶叶|^茶$|tea house/i, 'tea'],
  [/书店|书屋|书局|书吧|书房|书城|阅读|图书|书院|bookshop|bookstore/i, 'books'],
  [/花店|花艺|花卉|鲜花|花坊|花房|园艺|花铺|花市|florist/i, 'flowers'],
  [/音乐|唱片|黑胶|vinyl/i, 'vinyl'],
  [/火锅|涮肉|涮羊|串串香|麻辣烫|麻辣香锅|冒菜|打边炉|寿喜锅|牛杂锅|hot ?pot/i, 'hotpot'],
  [/牛排|牛扒|猪排馆|西冷|战斧|steak/i, 'steak'],
  [/寿司|日料|刺身|日本料理|鮨|sushi|omakase/i, 'sushi'],
  [/汉堡|麦当劳|burger/i, 'burger'],
  [/烧烤|撸串|烤串|烤羊|串烧|羊肉串|烤肉串|炭烤串|烤吧|bbq|kebab/i, 'skewers'],
  [/(?:烤肉|烧肉)(?!饭)|烤五花|铁板烧|韩式烤|炭火烤|grill/i, 'grill'],
  [
    /面馆|面条|面食|拌面|拉面|刀削面|米线|米粉|螺蛳粉|嗦粉|酸辣粉|乌冬|荞麦面|面庄|面铺|面家|面坊|牛肉面|炸酱面|汤面|小面|炒面|意面|面$|ramen|noodle/i,
    'noodles',
  ],
  [/烤鱼|鱼庄|鱼馆|鱼头|鲜鱼|酸菜鱼|海鲜|水产|渔家|海味|小龙虾|鱼生|seafood/i, 'fish'],
  [
    /烤鸡|炸鸡|烧鸡|烤鸭|烧鸭|烧鹅|烧腊|盐焗鸡|窑鸡|大盘鸡|鸡排|炸物|肯德基|fried chicken|\bkfc\b/i,
    'chicken',
  ],
  [/生煎|包子|小笼|汤包|饺子|水饺|锅贴|馄饨|蒸饺|云吞|早茶|港式点心|烧卖|dumpling/i, 'bao'],
  [
    /盖饭|拌饭|炒饭|焖饭|煲仔饭|打抛饭|卤肉饭|猪脚饭|鸡饭|咖喱饭|肉饭|便当|丼|咖喱|泰式|东南亚菜|\brice\b/i,
    'rice',
  ],
  [/小炒|炒菜|家常菜|湘菜|川菜|粤菜|杭帮菜|本帮菜|私房菜|农家菜|菜馆|小馆|大排档|砂锅|干锅|江浙菜/, 'wok'],
];

const dining =
  /餐饮|美食|中餐|西餐|餐馆|餐厅|饭店|饭馆|酒楼|食堂|小吃|菜系|料理|地方菜|吃饭|食府|餐吧|食肆|美味|饭庄|饮食|餐$|菜$|restaurant/i;

export function getArt(shop: MergedShop): Art | undefined {
  if (isExample(shop.id)) return ART.find((key) => 'guide-' + key === shop.id);
  const name = shop.name.replace(/[（(][^）)]*[）)]$/u, '').trim();
  const hints = [shop.category, name, ...(shop.tags ?? [])];
  for (const text of hints) {
    if (!text) continue;
    const match = artPatterns.find(([pattern]) => pattern.test(text));
    if (match) return match[1];
  }
  if (hints.some((text) => text && dining.test(text))) return 'restaurant';
}

export function quickCategory(shop: MergedShop) {
  const art = getArt(shop);
  switch (art) {
    case 'coffee':
    case 'iced':
      return '咖啡';
    case 'cake':
    case 'bread':
    case 'boba':
      return '甜品';
    case 'bar':
      return '酒吧';
    case 'books':
    case 'flowers':
    case 'vinyl':
    case 'tea':
    case undefined:
      return shop.category;
    default:
      return '美食';
  }
}
