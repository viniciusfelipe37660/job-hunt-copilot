export interface MatchResult {
  score: number;
  matchedSkills: string[];
}

export function scoreMatch(targetSkills: string[], title: string, description: string): MatchResult {
  if (targetSkills.length === 0) {
    return { score: 0, matchedSkills: [] };
  }

  const haystack = `${title} ${description}`.toLowerCase();
  const matchedSkills = targetSkills.filter((skill) => haystack.includes(skill.toLowerCase()));

  return { score: matchedSkills.length / targetSkills.length, matchedSkills };
}
