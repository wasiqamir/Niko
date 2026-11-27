export type DashMeeting = {
  code: string;
  title: string;
  month: string;
  day: string;
  time: string;
  badge: string;
  action: "Join" | "View";
  startAt: string;
  dayKey: string;
  canDelete: boolean;
  outcome: "open" | "missed" | "completed";
};

export type DashStats = {
  meetings: string;
  people: string;
  time: string;
  rate: string;
};

export type DashProfile = {
  name: string;
  email: string;
  accountType: string;
  joined: string;
  verified: boolean;
};

export type DashBundle = {
  profile: DashProfile;
  upcoming: DashMeeting[];
  past: DashMeeting[];
  meetings: DashMeeting[];
  stats: DashStats;
  next: DashMeeting | null;
  weekCount: number;
};
