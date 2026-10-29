import type { RecommendedFragment, TodayData } from './types';

/**
 * Mock recommendation candidates (not sorted by time — `rankRecommendedFragments`
 * orders them by score). Mixed text-only and photo cards exercise the waterfall.
 */
export const mockRecommendedFragments: RecommendedFragment[] = [
  {
    id: 'record-2',
    time: '12:30',
    emoji: '🍜',
    content: '和同事吃了拉面，新开的那家终于不用排队了',
    type: '美食',
    recommendationScore: 0.94,
    imageUri:
      'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=600&q=80',
    imageAspectRatio: 4 / 3,
  },
  {
    id: 'record-4',
    time: '18:40',
    emoji: '📚',
    content: '读完《三体》，还是觉得很震撼',
    type: '阅读',
    recommendationScore: 0.81,
  },
  {
    id: 'record-rec-sunset',
    time: '19:05',
    emoji: '🌇',
    content: '下班路上撞见一场很慢的晚霞，站在天桥上看了十分钟。',
    type: '心情',
    recommendationScore: 0.89,
    imageUri:
      'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=600&q=80',
    imageAspectRatio: 3 / 4,
  },
  {
    id: 'record-1',
    time: '09:15',
    emoji: '🏃',
    content: '跑步 5km，今天状态很好',
    type: '运动',
    recommendationScore: 0.72,
  },
  {
    id: 'record-rec-hike',
    time: '10:20',
    emoji: '⛰️',
    content: '周末和朋友去爬了山，山顶风很大，云就在脚边。',
    type: '旅行',
    recommendationScore: 0.86,
    imageUri:
      'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=600&q=80',
    imageAspectRatio: 3 / 4,
  },
  {
    id: 'record-5',
    time: '21:30',
    emoji: '📝',
    content: '和小明聊了很久，他准备换工作了',
    type: '关系',
    recommendationScore: 0.65,
  },
  {
    id: 'record-rec-coffee',
    time: '15:10',
    emoji: '☕',
    content: '换了一家新的咖啡馆，坐在靠窗的位置把笔记整理完了。',
    type: '日常',
    recommendationScore: 0.78,
    imageUri:
      'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600&q=80',
    imageAspectRatio: 1,
  },
  {
    id: 'record-3',
    time: '15:00',
    emoji: '',
    content: '下午阳光很好，心情不错',
    type: '心情',
    recommendationScore: 0.58,
  },
  {
    id: 'record-rec-forest',
    time: '11:00',
    emoji: '🌲',
    content: '雨后的森林步道很安静，只听得见水滴和鸟叫，走了快一个小时。',
    type: '自然',
    recommendationScore: 0.83,
    imageUri:
      'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=600&q=80',
    imageAspectRatio: 4 / 3,
  },
  {
    id: 'record-rec-dinner',
    time: '19:40',
    emoji: '🥘',
    content: '第一次自己做了咖喱，味道比预想的好',
    type: '美食',
    recommendationScore: 0.69,
  },
  {
    id: 'record-rec-rain',
    time: '16:50',
    emoji: '🌧️',
    content: '突然下雨，困在便利店门口，索性买了杯热可可等雨停。',
    type: '日常',
    recommendationScore: 0.74,
    imageUri:
      'https://images.unsplash.com/photo-1519692933481-e162a57d6721?w=600&q=80',
    imageAspectRatio: 3 / 4,
  },
  {
    id: 'record-rec-museum',
    time: '14:05',
    emoji: '🖼️',
    content: '在美术馆待了一下午，最喜欢那幅画海边的油画。',
    type: '艺术',
    recommendationScore: 0.77,
    imageUri:
      'https://images.unsplash.com/photo-1554907984-15263bfd63bd?w=600&q=80',
    imageAspectRatio: 4 / 3,
  },
  {
    id: 'record-rec-cat',
    time: '20:15',
    emoji: '🐈',
    content: '楼下的橘猫今天主动凑过来蹭了蹭我',
    type: '心情',
    recommendationScore: 0.91,
    imageUri:
      'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=600&q=80',
    imageAspectRatio: 1,
  },
  {
    id: 'record-rec-nightrun',
    time: '22:10',
    emoji: '🌙',
    content: '夜跑的时候风很舒服，整条江边几乎没人',
    type: '运动',
    recommendationScore: 0.62,
  },
  {
    id: 'record-rec-friendcall',
    time: '23:05',
    emoji: '📞',
    content: '和老同学打了快一个小时的电话，聊到手机发烫。',
    type: '关系',
    recommendationScore: 0.71,
  },
  {
    id: 'record-rec-bread',
    time: '08:20',
    emoji: '🥐',
    content: '早起烤了第一炉可颂，黄油香飘满了整个厨房。',
    type: '美食',
    recommendationScore: 0.85,
    imageUri:
      'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600&q=80',
    imageAspectRatio: 4 / 3,
  },
  {
    id: 'record-rec-bookstore',
    time: '13:30',
    emoji: '📖',
    content: '旧书店淘到一本绝版散文集，扉页还有前人留下的批注',
    type: '阅读',
    recommendationScore: 0.67,
  },
  {
    id: 'record-rec-lake',
    time: '17:45',
    emoji: '🏞️',
    content: '骑行到湖边刚好赶上日落，水面像碎金一样。',
    type: '旅行',
    recommendationScore: 0.88,
    imageUri:
      'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=600&q=80',
    imageAspectRatio: 3 / 4,
  },
  {
    id: 'record-rec-seaside',
    time: '11:35',
    emoji: '🌊',
    content: '沿着海边走了很久，浪一遍遍漫过脚踝，心里特别安静。',
    type: '自然',
    recommendationScore: 0.8,
    imageUri:
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&q=80',
    imageAspectRatio: 16 / 9,
  },
  {
    id: 'record-rec-concert',
    time: '21:00',
    emoji: '🎸',
    content: '在小酒馆听了一场live，主唱安可唱了我最喜欢的那首',
    type: '音乐',
    recommendationScore: 0.76,
  },
];

export const mockToday: TodayData = {
  weather: {
    condition: 'sunny',
    temperature: 28,
    label: '晴',
    location: '北京朝阳',
  },

  memoryOfToday: {
    records: [
      {
        id: 'memory-2025-08-30',
        yearLabel: '一年前',
        date: '2025.08.30',
        title: '镰仓一日',
        content: '第一次去了镰仓，江之电真的和灌篮高手里一模一样。',
        photos: [
          {
            uri: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&q=80',
          },
          {
            uri: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=600&q=80',
          },
          {
            uri: 'https://images.unsplash.com/photo-1490806843957-31f4c9a91c65?w=600&q=80',
          },
        ],
        location: '镰仓',
        time: '14:20',
        mood: '9/10',
      },
      {
        id: 'memory-2024-08-30',
        yearLabel: '两年前',
        date: '2024.08.30',
        title: '入职第一天',
        content: '入职第一天，紧张又期待，午饭都没敢多吃。',
        photos: [],
        location: '北京朝阳',
        time: '09:30',
        mood: '7/10',
      },
      {
        id: 'memory-2023-08-30',
        yearLabel: '三年前',
        date: '2023.08.30',
        title: '搬进新家',
        content: '搬进新家，开始一个人生活，晚上煮了第一顿饭。',
        photos: [],
        location: '北京',
        time: '20:10',
        mood: '8/10',
      },
    ],
  },

  // Fragments mirror the records store ids (`record-*`), so tapping one can
  // open its moment detail page through the same route the stream uses.
  fragments: [
    {
      id: 'record-1',
      time: '09:15',
      emoji: '🏃',
      content: '跑步 5km，今天状态很好',
      type: '运动',
    },
    {
      id: 'record-2',
      time: '12:30',
      emoji: '🍜',
      content: '和同事吃了拉面，新开的那家终于不用排队了',
      type: '美食',
    },
    {
      id: 'record-3',
      time: '15:00',
      emoji: '',
      content: '下午阳光很好，心情不错',
      type: '心情',
    },
    {
      id: 'record-4',
      time: '18:40',
      emoji: '📚',
      content: '读完《三体》，还是觉得很震撼',
      type: '阅读',
    },
    {
      id: 'record-5',
      time: '21:30',
      emoji: '📝',
      content: '和小明聊了很久，他准备换工作了',
      type: '关系',
    },
  ],

  // Discovery pool: scores are intentionally uncorrelated with the clock so
  // the waterfall reads as a recommendation feed, not a timeline.
  recommendedFragments: mockRecommendedFragments,

  dailyQuestion: {
    id: 'question-1',
    question: '今天最开心的一件事是什么？',
  },
};
