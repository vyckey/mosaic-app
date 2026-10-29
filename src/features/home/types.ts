export interface TodayWeather {
  temperature: number;
  condition: 'sunny' | 'cloudy' | 'rainy';
  /** 天气描述，如「晴」 */
  label: string;
  /** 地点，如「北京朝阳」 */
  location: string;
}

export interface MemoryPhoto {
  uri: string;
}

export interface MemoryRecord {
  id: string;
  /** Relative year label, e.g. 「一年前」 */
  yearLabel: string;
  /** Absolute date of the memory, e.g. 「2025.08.30」 */
  date: string;
  title: string;
  content: string;
  /** Images captured with the record; only the first record renders them */
  photos: MemoryPhoto[];
  /** Place captured with the record, e.g. 「镰仓」 */
  location?: string;
  /** Local time captured with the record, e.g. 「14:20」 */
  time?: string;
  /** Mood score at the time, e.g. 「9/10」 */
  mood?: string;
}

export interface MemoryOfToday {
  /** Records from previous years, newest first; the home card shows at most 3 */
  records: MemoryRecord[];
}

export interface TodayFragment {
  id: string;
  time: string;
  content: string;
  /** 用于显示左侧 emoji 图标 */
  emoji: string;
  /** 分类标签，如「运动」「美食」 */
  type: string;
}

/**
 * Fragment promoted into the discovery waterfall. Ranking is interest-based,
 * not chronological: `recommendationScore` is the algorithm's affinity signal.
 */
export interface RecommendedFragment extends TodayFragment {
  /** Affinity score from the recommendation pipeline (higher ranks first). */
  recommendationScore: number;
  /** Optional photo rendered above the text; cards without one are text-only. */
  imageUri?: string;
  /** Photo aspect ratio (width / height) driving the waterfall card height. */
  imageAspectRatio?: number;
}

export interface DailyQuestion {
  id: string;
  question: string;
  answer?: string;
}

export interface TodayData {
  weather: TodayWeather;
  memoryOfToday?: MemoryOfToday;
  fragments: TodayFragment[];
  /** Candidate pool for the discovery waterfall; ordered by score at render time. */
  recommendedFragments: RecommendedFragment[];
  dailyQuestion: DailyQuestion;
}
