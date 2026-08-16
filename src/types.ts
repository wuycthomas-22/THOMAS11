export interface UserProfile {
  name: string;
  school: string;
  grade: string;
  interests: string;
  bio: string;
  learningDirection: string;
  currentLearning: string;
  futureGoals: string;
  avatarUrl: string;
}

export interface ProjectItem {
  id?: string;
  title: string;
  date: string;
  category: string;
  summary: string;
  content: string;
  challenge: string;
  solution: string;
  reflection: string;
  videoUrl: string;
  order: number;
  images?: string[];
  imagesList?: { id: string; url: string }[];
}

export interface TimelineItem {
  id: string;
  year: string;
  title: string;
  description: string;
  order?: number;
}

export interface SkillItem {
  id: string;
  name: string;
}
