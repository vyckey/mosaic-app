import { mockRecommendedFragments } from '../mock';
import { rankRecommendedFragments } from '../recommend';

describe('rankRecommendedFragments', () => {
  it('orders by recommendation score, not by clock time', () => {
    const ranked = rankRecommendedFragments(mockRecommendedFragments);

    const scores = ranked.map((item) => item.recommendationScore);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));

    const times = ranked.map((item) => item.time);
    expect(times).not.toEqual([...times].sort());
  });

  it('breaks score ties by id so the order is stable', () => {
    const ranked = rankRecommendedFragments([
      {
        id: 'b',
        time: '09:00',
        content: 'b',
        emoji: '',
        type: 'x',
        recommendationScore: 0.5,
      },
      {
        id: 'a',
        time: '10:00',
        content: 'a',
        emoji: '',
        type: 'x',
        recommendationScore: 0.5,
      },
    ]);

    expect(ranked.map((item) => item.id)).toEqual(['a', 'b']);
  });

  it('does not mutate the source array', () => {
    const source = [
      {
        id: 'late',
        time: '23:00',
        content: 'late',
        emoji: '',
        type: 'x',
        recommendationScore: 0.2,
      },
      {
        id: 'early',
        time: '01:00',
        content: 'early',
        emoji: '',
        type: 'x',
        recommendationScore: 0.9,
      },
    ];
    const snapshot = source.map((item) => item.id);

    rankRecommendedFragments(source);

    expect(source.map((item) => item.id)).toEqual(snapshot);
  });
});
