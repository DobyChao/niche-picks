import { BookOpen, Map, Navigation, type LucideIcon } from 'lucide-react';

export interface FriendLink {
  url: string;
  name: string;
  description: string;
  Icon: LucideIcon;
}

export const friendLinks: FriendLink[] = [
  {
    name: 'ZigZagK 的博客',
    url: 'https://zigzagk.top/',
    description: '游戏开发笔记和生活随笔。',
    Icon: BookOpen,
  },
  {
    name: 'OpenStreetMap',
    url: 'https://www.openstreetmap.org/',
    description: '由社区一起绘制的开放地图，提供上海离线地图数据。',
    Icon: Map,
  },
  {
    name: '高德地图',
    url: 'https://www.amap.com/',
    description: '查找地点、规划路线，在路上继续探索。',
    Icon: Navigation,
  },
];
