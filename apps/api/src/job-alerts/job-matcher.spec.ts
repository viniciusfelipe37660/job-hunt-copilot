import { scoreMatch } from './job-matcher.js';

describe('scoreMatch', () => {
  it('returns 0 and no matches when targetSkills is empty', () => {
    expect(scoreMatch([], 'Dev', 'React Node.js')).toEqual({ score: 0, matchedSkills: [] });
  });

  it('matches case-insensitively', () => {
    const result = scoreMatch(['react'], 'Desenvolvedor REACT', 'vaga');
    expect(result).toEqual({ score: 1, matchedSkills: ['react'] });
  });

  it('computes the exact 50% boundary as a match-eligible score', () => {
    const result = scoreMatch(['React', 'Kubernetes'], 'Dev React', 'usamos react no dia a dia');
    expect(result.score).toBe(0.5);
    expect(result.matchedSkills).toEqual(['React']);
  });

  it('excludes skills not present in title or description', () => {
    const result = scoreMatch(['Go', 'Rust'], 'Desenvolvedor React', 'vaga de frontend com React');
    expect(result).toEqual({ score: 0, matchedSkills: [] });
  });
});
