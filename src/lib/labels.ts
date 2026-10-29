/** Human labels for ids stored by the mobile app. Keep in sync with the app's src/lib/profileOptions.ts. */
export const ROLES: Record<string, string> = {
  intern: 'Intern', apprentice: 'Apprentice / Graduate trainee', engineer: 'Engineer', senior_engineer: 'Senior Engineer / Specialist',
  technician: 'Technician / Field Service', operations: 'Operations / Production', sales: 'Sales / Customer-facing',
  project_manager: 'Project Manager', manager: 'Team Lead / Manager', hr: 'HR', it: 'IT', finance: 'Finance / Admin',
  other: 'Other / Prefer not to say', not_set: 'Not set',
};
export const EXPERIENCE: Record<string, string> = {
  lt1: 'Less than 1 year', '1to3': '1–3 years', '3to5': '3–5 years', '5to10': '5–10 years', '10plus': '10+ years', not_set: 'Not set',
};
export const EXPERIENCE_ORDER = ['lt1', '1to3', '3to5', '5to10', '10plus', 'not_set'];

export const MOODS = ['great', 'okay', 'not_great', 'struggling'] as const;
export const MOOD_LABEL: Record<(typeof MOODS)[number], string> = { great: 'Great', okay: 'Okay', not_great: 'Not great', struggling: 'Struggling' };

export const TAGS: Record<string, string> = {
  workload: 'Workload', sleep: 'Sleep', team: 'Team', family: 'Family', health: 'Health', learning: 'Learning', recognition: 'Recognition',
};

export const KINDS: Record<string, string> = {
  work_question: 'Question', discussion: 'Discussion', idea: 'Idea', poll: 'Poll', achievement: 'Achievement', personal: 'Personal support',
};

export const FEEDBACK: Record<string, string> = {
  workplace: 'Workplace', wellbeing: 'Wellbeing', facilities: 'Facilities', management: 'Management',
  technology: 'Technology', culture: 'Culture', other: 'Other',
};

export const RESOURCE_GROUPS: Record<string, string> = {
  wellbeing: 'Wellbeing', support: 'Support', hr: 'HR', it: 'IT', workplace: 'Workplace', policy: 'Policy', faq: 'FAQ',
};

export const ACTIONS: Record<string, string> = {
  reveal_author: 'Revealed an author', delete_post: 'Deleted a post', delete_comment: 'Deleted a comment',
  dismiss_reports: 'Cleared post reports', dismiss_chat_reports: 'Cleared chat reports', suspend_user: 'Suspended a user',
  unsuspend_user: 'Lifted a suspension', update_user: 'Edited a user', delete_user: 'Deleted a user', save_resource: 'Saved a resource',
  delete_resource: 'Deleted a resource', add_leader: 'Added a community leader', remove_leader: 'Removed a community leader',
};

export const label = (map: Record<string, string>, id: string | null | undefined) => (id ? map[id] ?? id : '—');
