import type { TodayData } from './types';

export const mockToday: TodayData = {
  date: '8月30日',
  weekday: '周六',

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

  dailyQuestion: {
    id: 'question-1',
    question: '今天最开心的一件事是什么？',
  },
};
