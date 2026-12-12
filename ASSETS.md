# 地图数据和视觉素材

## 上海街道图

[上海街道数据](public/guide/shanghai.json) 来自 © [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，通过 [Geofabrik 上海区域下载页](https://download.geofabrik.de/asia/china/shanghai.html) 取得。该衍生数据按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 许可提供，可直接下载 JSON 文件。应用保留道路、水系、公园和轨道交通标注，裁剪、简化后转换为以东经 121.48、北纬 31.23 为原点的本地坐标。显示和搜索代码位于 [map-data.ts](src/lib/map-data.ts) 和 [draw-streets.ts](src/components/map/draw-streets.ts)。

## 示例店铺和图片

[12 家示例店铺](src/lib/guide.ts) 的名称、地址、位置、价格、营业时间和点评均为虚构，仅用于体验产品。图像使用内置 ImageGen 生成，使用 Sharp 拆分、裁边和压缩。图片不是门店实拍。

| 用途 | 文件 |
| --- | --- |
| 应用标志和头像 | [定位标志](public/guide/mark.webp)、[头像](public/guide/avatar.webp)、[浏览器图标](src/app/icon.png) |
| 门店封面 | `public/guide/<名称>.webp` |
| 地图贴纸和类别图标 | `public/guide/<名称>-pin.webp` |

文件名按素材表顺序为 `coffee`、`noodles`、`bread`、`books`、`bar`、`cake`、`iced`、`bao`、`flowers`、`pizza`、`vinyl`、`tea`。

### 封面提示词

```text
A single edge-to-edge professional photographic contact sheet for a charming independent Shanghai neighborhood shop discovery app. Landscape 4:3 aspect ratio. Precisely 4 columns by 3 rows of equally sized square photographs in an EXACT mathematical grid with no gaps, no border, no lines, no overlapping, no frame. ZERO added text, no ratings, no interface. 12 totally different authentic film photographs, premium Chinese lifestyle magazine editorial quality with rich earthy hues and natural light, deep real shadows, tactile textured, intimate and inviting, mouthwatering. Each image is centered composition, with a clearly legible subject even as a tiny thumbnail. Row one, left to right: 1. Straight-on street view of a charming small stylish corner Shanghai coffeehouse with warm dark wood framed glass door and windows, large ivory canvas awning, stools, lush green trees and potted plants dappled sunlight. 2. Close up on an extremely appetizing ceramic bowl of rich spicy braised beef noodles with spring onion and chilli oil on a dark wooden table, top down. 3. Closeup of a pile of golden warm baked incredibly flaky croissants, on a metal tray in a warm rustic bakery. 4. Beautiful cozy independent bookstore interior with many books and a sunlit window with green plants. Row two: 1. Dark atmospheric intimate Japanese whiskey bar interior with warmly backlit shelves of bottles and counter with empty chairs. 2. A bright slice of strawberry cream shortcake on a white ceramic plate pink background with red ripe strawberries. 3. A top down cup of flat white coffee with pretty leaf latte art in a green ceramic cup on wood in sunlight. 4. steaming shengjian bao crispy pork buns with black sesame and chopped scallions on white plate. Row three: 1. Lush fresh flowers spilling out of a tiny florist's shop front. 2. mouthwatering margherita pizza cooked in a wood fire oven, mozzarella cheese basil and cherry tomatoes. 3. Atmospheric low lit listening room full of record sleeves, vinyl records, large vintage speakers. 4. Relaxing Chinese modern tea room, tea set with a glass of green tea and clay teapot in sunlight, green leafy trees behind. Make sure 4 columns by 3 rows 12 equally sized square photos.
```

### 地图贴纸提示词

```text
Asset sheet of 12 beautifully hand-drawn illustrated object stickers on TRANSPARENT background. Exactly 4 columns x 3 rows evenly spaced grid, aspect ratio landscape 4:3. Each isolated subject centered within its own invisible equal square cell. Each subject occupies 72 percent of its cell; plenty of generous transparent margins between them. A delightful stylish Japanese stationery travel journal cartoon sticker style, bold dark espresso ink outline, colorful saturated Gouache marker fills, playful, simple, slightly chunky shapes, appealing highlights and a little organic texture, subtle 3/4 perspective. Clear silhouettes first, as these are for small 54px custom interactive map markers. Uniform clean thick white die-cut outline around each object. No shadows. No faces, NO LETTERS OR WORDS, no decorations outside of the objects, no additional objects. Not emojis. Specific grid order left to right:
TOP ROW: 1. cute terracotta RED ceramic cappuccino cup with cream white heart latte art on a red saucer, 2. Asian white and blue bowl of red broth noodles with beef and chopsticks lifting noodles, 3. one big curled golden buttery croissant, 4. three colorful stacked closed hardcover books in teal yellow red, bookmark.
MIDDLE ROW: 1. triangle glass red pink cocktail martini with a lime wedge, 2. triangular slice of white and pink strawberry cream layer cake with a red strawberry on top, 3. tilted takeaway paper iced latte cup with striped straw dark brown coffee ice cubes and sleeve, 4. a round bamboo steamer basket full of three white dumplings.
BOTTOM ROW: 1. bouquet of pink and yellow tulips with green leaves in brown paper, 2. one triangular Italian pizza slice with pepperoni and dripping melted cheese, 3. a tilted black vinyl record peeking out of a cheerful orange record sleeve, 4. cute round jade-green teapot with golden handle.
Exact arrangement 4 columns by 3 rows.
```

### 标志与头像提示词

```text
Two absolutely separate clean graphic app assets, transparent background, landscape aspect ratio 2:1. Left half: the brand symbol for a design-forward local city guide. A large single solid flat vivid vermilion red-orange location pin logo with a friendly smiley cut out of the middle. A simple slightly tilted plump map pin silhouette coming to a soft point at the bottom, containing TWO SMALL VERTICAL WHITE OVAL EYES AND A THICK WHITE SIMPLE SMILE CURVE. No inner circle. No other elements. No outline. Minimal, super graphic, clean smooth modern vector, unique, stylized, iconic, reads as a smile inside a location pin even very small, a little asymmetric. Right half: an entirely different User avatar, in a perfect light golden apricot solid circle; a simple playful illustration bust portrait of an endearing white cat wearing a dark green baseball cap and red and white striped shirt, friendly face, blush cheeks, black eyes, black cartoon brush outline, Japanese illustration. Face toward the viewer, zoomed in. The cat must be entirely inside circle, no outer outline on the circle. Leave space between the separate two assets, each centered in its respective half. Transparent background. No words, absolutely no text anywhere in the image, no shadows, no gradient.
```

### 餐饮店铺贴纸

在 [地图贴纸目录](public/guide) 中新增 12 枚透明 WebP，使用内置 ImageGen 生成并用 Sharp 拆分、裁边和压缩。按素材表顺序依次为 `grill`、`fish`、`rice`、`steak`、`hotpot`、`sushi`、`burger`、`chicken`、`skewers`、`wok`、`restaurant`、`boba`，文件名均以 `-pin.webp` 结尾。店铺卡片和地图共用[匹配规则](src/lib/guide.ts)。

```text
One single uniform map-marker sprite atlas, PNG on transparent background. 12 distinct beautifully hand-drawn illustrated food and dining stickers arranged exactly 4 columns x 3 rows in a perfectly aligned even grid, landscape 4:3. Each isolated sticker is centered vertically and horizontally within its invisible square cell and occupies about 73% of that square, with generous transparent gutters between and outer edges. Charming compact Japanese travel journal food doodle style. Bold espresso-brown ink outlines, colorful saturated gouache marker fills, a little organic texture, a few playful curved rim highlights, simple and chunky shapes rendered with a slight three quarter perspective. Strong silhouettes legible at 48 pixels. Use a single clean thick white die-cut keyline surrounding each sticker individually. No shadows. No numbers, no letters, no text, no logos, no faces, no decorative elements outside the stickers. No noodles. Every isolated item must represent a very different dish or object.
TOP ROW (four objects from left): 1. Korean barbecue: three delicious thick marbled pink and brown pork belly strips cooking on a charcoal-black round wire grill with red orange embers and tiny flame, 2. Whole golden glazed fish with head and tail pointing left and right, topped with green scallion on an oval blue ceramic platter, 3. a cute mound of shiny white rice topped with a big sunny-side-up fried egg and brown minced meat served on a jade green oval plate, 4. a single large steak with crosshatched char marks and a yellow butter square on a wooden board.
MIDDLE ROW (four objects from left): 1. iconic copper Chinese hot pot of bright red spicy soup with split broth divider, peppers and vegetables, 2. a red salmon nigiri sushi and one seaweed sushi roll, 3. a large classic golden bun cheeseburger with lettuce and tomato, 4. a perfectly roasted whole chicken on a blue plate with a little lettuce.
BOTTOM ROW (four objects from left): 1. two golden lamb and pepper skewers diagonally stacked, 2. a round small black wok of Chinese stir fried colorful vegetables with a wooden handle, 3. a chef's shiny silver domed serving cloche with golden knob on an orange plate, 4. a caramel milk tea in a sealed to-go cup with distinct dark big tapioca pearls and broad coral straw.
Only these 12 stickers, strict aligned array of 4 columns x 3 rows.
```
