export const remainderStages = [
  '0h',
  '1d',
  '2d',
  '3d',
  '4d',
  '5d',
  '6d',
  '7d',
  '8d',
  '9d',
];

export function calculateTimeDuration(lastSentAt: Date | string, lastStage: string) {
  const ONE_DAY = 24 * 60 * 60 * 1000;

  const currentIndex = remainderStages.indexOf(lastStage);
  const nextStageIndex = currentIndex + 1;

  if (nextStageIndex >= remainderStages.length) return null;

  const nextStage = remainderStages[nextStageIndex];
  const nextRemainderTime = new Date(lastSentAt).getTime() + ONE_DAY;
  const isTimeToSend = Date.now() >= nextRemainderTime;

  return { isTimeToSend, nextRemainderStage: nextStage };
}
