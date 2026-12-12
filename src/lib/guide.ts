import type { MergedShop } from '@/lib/types';

export type Art =
  | 'coffee'
  | 'noodles'
  | 'bread'
  | 'books'
  | 'bar'
  | 'cake'
  | 'iced'
  | 'bao'
  | 'flowers'
  | 'pizza'
  | 'vinyl'
  | 'tea'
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
