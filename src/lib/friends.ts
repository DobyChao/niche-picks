export interface FriendLink {
  url: string;
  name: string;
  description: string;
}

export const friendLinks: FriendLink[] = [
  {
    name: 'OpenStreetMap',
    url: 'https://www.openstreetmap.org/',
    description: '由社区一起绘制的开放地图，提供上海离线地图数据。',
  },
  {
    name: '高德地图',
    url: 'https://www.amap.com/',
    description: '查找地点、规划路线，在路上继续探索。',
  },
];
