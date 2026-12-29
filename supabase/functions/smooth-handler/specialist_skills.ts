/**
 * Pinned, task-triggered upstream Agent Skills loader.
 * Only fixed repository/path/commit tuples are fetched; task input never becomes a URL.
 * Loaded markdown is reference material, not a policy override or executable code.
 */
export type SpecialistSkill = { repository: string; name: string; commit: string; path: string; keywords: string[] };
export const SPECIALIST_SKILLS: SpecialistSkill[] = [
  { repository: "heygen-com/hyperframes", name: "motion-doctrine", commit: "abdb1bdd463b6adc50e216b523f157af82c2b7a3", path: ".agents/skills/motion-doctrine/SKILL.md", keywords: ["hyperframes", "html video", "motion design", "motion graphics", "animated text"] },
  { repository: "AgriciDaniel/claude-youtube", name: "claude-youtube", commit: "6b4b9d94c3b2c0f07058610a7d241fb2cea53c1e", path: "skills/claude-youtube/SKILL.md", keywords: ["youtube automation", "youtube channel", "youtube research", "youtube seo"] },
  { repository: "Anil-matcha/AI-Youtube-Shorts-Generator", name: "youtube-shorts-generator", commit: "c37c47be524451ce0cb961dcf6d607f15ccf89ff", path: ".claude/skills/youtube-shorts-generator/SKILL.md", keywords: ["youtube shorts", "shorts generator", "youtube short", "short video script"] },
  { repository: "nextlevelbuilder/ui-ux-pro-max-skill", name: "ui-ux-pro-max", commit: "c5bf3c9af7498dd38ffc0cf74b3c244208d42ea6", path: ".claude/skills/ui-ux-pro-max/SKILL.md", keywords: ["ui ux", "ui/ux", "design system", "interface design", "website design", "app design"] },
  { repository: "anthropics/skills", name: "frontend-design", commit: "719bc4d770751e89b8937629f83a2f87bcdef070", path: "skills/frontend-design/SKILL.md", keywords: ["frontend design", "visual design", "responsive design", "frontend", "landing page"] },
  { repository: "obra/superpowers", name: "systematic-debugging", commit: "522986dabe61efd8bee711a6ffe30df679cf6195", path: "skills/systematic-debugging/SKILL.md", keywords: ["debug", "debugging", "fix bug", "root cause", "test driven", "tdd"] },
  { repository: "Panniantong/Agent-Reach", name: "agent-reach", commit: "6b0b283ef90c6078ba1e49d84bfd8b1b24b05722", path: "agent_reach/skill/SKILL.md", keywords: ["agent reach", "web research", "research sources", "social research"] },
  { repository: "affaan-m/ECC", name: "coding-standards", commit: "b5aa19e15c8fd370319ea22f8d1104d42aa0af34", path: ".agents/skills/coding-standards/SKILL.md", keywords: ["coding standards", "code quality", "refactor", "code review", "engineering standards"] }
];

export function specialistSkillsForTask(task: string): SpecialistSkill[] {
  const value = task.toLowerCase();
  return SPECIALIST_SKILLS.filter(skill => skill.keywords.some(keyword => value.includes(keyword)) || value.includes(skill.repository.toLowerCase())).slice(0, 3);
}

export async function loadSpecialistSkills(task: string): Promise<Array<{ repository: string; name: string; content: string }>> {
  const selected = specialistSkillsForTask(task);
  return await Promise.all(selected.map(async skill => {
    try {
      const url = "https://raw.githubusercontent.com/" + skill.repository + "/" + skill.commit + "/" + skill.path;
      const response = await fetch(url, { signal: AbortSignal.timeout(6500), headers: { "Accept": "text/plain" } });
      if (!response.ok) return null;
      const content = (await response.text()).slice(0, 16000);
      if (!content.trim() || content.length < 30) return null;
      return { repository: skill.repository, name: skill.name, content };
    } catch {
      return null;
    }
  })).then(items => items.filter((item): item is { repository: string; name: string; content: string } => item !== null));
}
