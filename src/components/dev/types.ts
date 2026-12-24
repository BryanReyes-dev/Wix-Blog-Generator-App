export type MemberIdentity = {
  id: string;
  name: string;
  role: 'admin' | 'editor' | 'viewer';
  permissions: string[];
};

export type WorkflowStatus = 'pending' | 'in-progress' | 'completed' | 'failed';

export type ResearchLinkCheck = {
  url: string;
  status: 'verified' | 'unverified' | 'denied';
  timestamp: number;
};
