import type { Achievement, Player, QuizRecord } from '@/types';

/**
 * Derive achievement badges from the finished game's stats. Earned badges are
 * celebrated on the Skor Akhir screen; locked ones are shown greyed out.
 */
export function computeAchievements(players: Player[], records: QuizRecord[]): Achievement[] {
  const totalCorrect = records.filter((r) => r.correct).length;
  const totalAnswered = records.length;
  const someoneFinished = players.some((p) => p.position >= 100);
  const bestAccuracy = players.reduce((best, p) => {
    if (p.quizTotal === 0) return best;
    return Math.max(best, p.quizCorrect / p.quizTotal);
  }, 0);

  return [
    {
      id: 'bintang-pelajar',
      name: 'Bintang Pelajar',
      icon: '🌟',
      color: '#F4A261',
      earned: totalCorrect >= 3,
    },
    {
      id: 'roket-super',
      name: 'Roket Super',
      icon: '🚀',
      color: '#62B6CB',
      earned: someoneFinished,
    },
    {
      id: 'otak-encer',
      name: 'Otak Encer',
      icon: '🧠',
      color: '#2A9D8F',
      earned: totalAnswered >= 3 && bestAccuracy >= 0.99,
    },
    {
      id: 'tepat-sasaran',
      name: 'Tepat Sasaran',
      icon: '🎯',
      color: '#E76F51',
      earned: totalCorrect >= 1,
    },
  ];
}
