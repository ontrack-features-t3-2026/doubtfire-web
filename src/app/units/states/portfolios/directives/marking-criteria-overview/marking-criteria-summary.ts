import {
  MARKING_CRITERION_LEVELS,
  MarkingCriterionLevel,
  MarkingCriterionRating,
} from 'src/app/api/models/marking-criterion';

export type LevelCounts = Record<MarkingCriterionLevel, number>;

/** One criterion title, as rated across every task that used it. */
export interface CriterionSummary {
  title: string;
  counts: LevelCounts;
  total: number;
  taskAbbreviations: string[];
}

export interface RatingsSummary {
  total: number;
  taskCount: number;
  counts: LevelCounts;
  /** The level given most often, or null when there are no ratings. Ties go to the higher level. */
  mostCommon: MarkingCriterionLevel | null;
  /** Grouped by criterion title, weakest first, so what to look at comes first. */
  criteria: CriterionSummary[];
}

function emptyCounts(): LevelCounts {
  return MARKING_CRITERION_LEVELS.reduce(
    (counts, level) => ({...counts, [level.value]: 0}),
    {} as LevelCounts,
  );
}

/** Average level, 0 (lowest) to 3 (highest), used to order criteria weakest first. */
function averageLevel(counts: LevelCounts, total: number): number {
  if (!total) {
    return 0;
  }
  const sum = MARKING_CRITERION_LEVELS.reduce(
    (acc, level, index) => acc + counts[level.value] * index,
    0,
  );
  return sum / total;
}

/**
 * Summarise every marking criteria rating a student has had across the unit.
 *
 * Criteria are written per task, so the same idea can appear on many tasks. They are
 * grouped by title (ignoring case and surrounding spaces), which is how a convenor
 * who reuses "Code quality" on every task gets one line for it.
 */
export function summariseRatings(ratings: readonly MarkingCriterionRating[]): RatingsSummary {
  const counts = emptyCounts();
  const byTitle: Map<string, CriterionSummary> = new Map();
  const tasks: Set<number> = new Set();

  for (const rating of ratings) {
    if (!(rating.level in counts)) {
      continue;
    }
    counts[rating.level] += 1;
    tasks.add(rating.taskDefinitionId);

    const key = rating.criterionTitle.trim().toLowerCase();
    let group = byTitle.get(key);
    if (!group) {
      group = {
        title: rating.criterionTitle.trim(),
        counts: emptyCounts(),
        total: 0,
        taskAbbreviations: [],
      };
      byTitle.set(key, group);
    }
    group.counts[rating.level] += 1;
    group.total += 1;
    if (!group.taskAbbreviations.includes(rating.taskAbbreviation)) {
      group.taskAbbreviations.push(rating.taskAbbreviation);
    }
  }

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  let mostCommon: MarkingCriterionLevel | null = null;
  for (const level of MARKING_CRITERION_LEVELS) {
    if (counts[level.value] > 0 && (!mostCommon || counts[level.value] >= counts[mostCommon])) {
      mostCommon = level.value;
    }
  }

  const criteria = [...byTitle.values()].sort(
    (a, b) =>
      averageLevel(a.counts, a.total) - averageLevel(b.counts, b.total) ||
      a.title.localeCompare(b.title),
  );

  return {total, taskCount: tasks.size, counts, mostCommon, criteria};
}
