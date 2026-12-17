export const formatGrade = (points: number, cardCount: number) => `${points}/${cardCount}`;

export const gradePercent = (points: number, cardCount: number) => Math.round((points / cardCount) * 100);
