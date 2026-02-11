
import { Profile, ProjectSubmission, PowerData } from '../types';

export const mockUser: Profile = {
  id: 'user-123',
  full_name: 'Alex n8n Master',
  role: 'student',
  avatar_url: 'https://picsum.photos/200',
  streak_count: 5,
  // Fixed: Added current_stage to match Profile interface requirements
  current_stage: 1,
  power_data: {
    completion: 65,
    performance: 78,
    consistency: 90,
    total: 72
  }
};

export interface StudentProgress extends Profile {
  ready_for_next: boolean;
}

export const mockStudents: StudentProgress[] = [
  {
    id: 'user-123',
    full_name: 'Alex n8n Master',
    role: 'student',
    avatar_url: 'https://i.pravatar.cc/150?u=alex',
    streak_count: 5,
    current_stage: 1,
    ready_for_next: false,
    power_data: { completion: 65, performance: 78, consistency: 90, total: 72 }
  },
  {
    id: 'user-456',
    full_name: 'Jordan Flow',
    role: 'student',
    avatar_url: 'https://i.pravatar.cc/150?u=jordan',
    streak_count: 12,
    current_stage: 2,
    ready_for_next: true,
    power_data: { completion: 95, performance: 88, consistency: 100, total: 94 }
  },
  {
    id: 'user-789',
    full_name: 'Casey Node',
    role: 'student',
    avatar_url: 'https://i.pravatar.cc/150?u=casey',
    streak_count: 2,
    current_stage: 1,
    ready_for_next: false,
    power_data: { completion: 20, performance: 45, consistency: 30, total: 31 }
  }
];

export const mockSubmissions: ProjectSubmission[] = [
  {
    id: 'sub-1',
    user_id: 'user-123',
    user_name: 'Alex n8n Master',
    project_id: 1,
    stage_level: 1,
    definition: {
      objective: 'Lead Gen Automation',
      successFactors: ['No duplicates', 'Full contact data'],
      constraints: ['API rate limits', 'No premium LinkedIn account']
    },
    spine: {
      inputGathering: 'Webhook from PhantomBuster',
      contextUnderstanding: 'Sales team needs daily updates',
      problemDefinition: 'Daily lead sync',
      designBuild: 'Simple 5-node flow',
      testObserve: 'Tested with 10 leads',
      debugFeedback: 'Fixed JSON path error',
      iteration: 'Added error handling node',
      scaleHarden: 'Used IF node for duplicate check'
    },
    reflection: 'The parsing was tricky at first. I learned how to use the Code node for cleaning names. Next time I will use a proper CRM node instead of just Sheets.',
    loom_url: 'https://loom.com/share/mock',
    status: 'pending',
    created_at: new Date(Date.now() - 86400000).toISOString()
  },
  {
    id: 'sub-2',
    user_id: 'user-456',
    user_name: 'Jordan Flow',
    project_id: 2,
    stage_level: 1,
    definition: {
        objective: 'Multi-step CRM sync',
        successFactors: ['Real-time', 'Error logs'],
        constraints: ['Salesforce API usage']
    },
    spine: {
        inputGathering: 'Salesforce Outbound Message',
        contextUnderstanding: 'Marketing needs sales data',
        problemDefinition: 'Sync records',
        designBuild: 'Complex 12-node flow',
        testObserve: 'Logs verified',
        debugFeedback: 'No errors',
        iteration: 'Added retry logic',
        scaleHarden: 'Used secret storage'
    },
    reflection: 'Syncing objects is hard.',
    loom_url: 'https://loom.com/share/mock2',
    status: 'pending',
    created_at: new Date(Date.now() - 43200000).toISOString()
  }
];

export const mockMCQs = [
  { id: 1, stage_id: 1, question: "What node is used to pause a workflow for a duration?", options: ["Wait", "Pause", "Delay", "Sleep"], correct: 0 },
  { id: 2, stage_id: 1, question: "Which node is best for merging multiple data streams?", options: ["Combine", "Merge", "Join", "Append"], correct: 1 },
];

export const mockProjectGuides = [
  { id: 1, stage_id: 1, title: "Basic CRM Integration Guide", content: "Focus on simple GET/POST requests..." },
  { id: 2, stage_id: 2, title: "Advanced Error Handling", content: "Implement Error Workflows using the Error Trigger..." },
];
