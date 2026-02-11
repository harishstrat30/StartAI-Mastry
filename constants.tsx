
import React from 'react';

export const STAGES = [
  { id: 1, name: 'Basic', level: 1, theory_threshold: 80, rubric_threshold: 6 },
  { id: 2, name: 'Intermediate', level: 2, theory_threshold: 85, rubric_threshold: 7 },
  { id: 3, name: 'Advanced', level: 3, theory_threshold: 85, rubric_threshold: 8 },
];

export const CONCEPT_SPINE_STEPS = [
  { key: 'inputGathering', label: 'Input Gathering', description: 'What data sources are involved?' },
  { key: 'contextUnderstanding', label: 'Context Understanding', description: 'Business environment & requirements.' },
  { key: 'problemDefinition', label: 'Problem Definition', description: 'One-line objective + success factors.' },
  { key: 'designBuild', label: 'Design & Build', description: 'Minimal intentional workflow description.' },
  { key: 'testObserve', label: 'Test & Observe', description: 'Logging, edge cases handled.' },
  { key: 'debugFeedback', label: 'Debug & Feedback', description: 'First-error discipline applied.' },
  { key: 'iteration', label: 'Iteration', description: 'What changed and why?' },
  { key: 'scaleHarden', label: 'Scale & Harden', description: 'Security, idempotency, maintainability.' },
];

export const FACULTY_MASTERY_CRITERIA = [
  'Critical Thinking',
  'Business Relevance',
  'Critique',
  'Presentation Skills',
  'Communication'
];

export const PEER_MASTERY_CRITERIA = [
  'Capability to Explain',
  'Team Skill',
  'Leadership Skill',
  'Communication'
];

export const MASTERY_SIGNALS = [
  { id: 'predict_node', name: 'Predict Node Execution', description: 'Predict behavior without running.' },
  { id: 'explain_failure', name: 'Explain Failure', description: 'Why did the workflow fail?' },
  { id: 'identify_real_failure', name: 'First Real Failure', description: 'Identify the root cause node.' },
  { id: 'simplify', name: 'Simplify', description: 'Reduce complexity without breaking logic.' },
  { id: 'refactor', name: 'Refactor Peer Workflow', description: 'Improve clarity of another workflow.' },
  { id: 'justify_nodes', name: 'Justify Node Existence', description: 'Why is this node here?' },
  { id: 'handle_malformed', name: 'Malformed Data Handling', description: 'Missing or empty data strategy.' },
  { id: 'tradeoffs', name: 'Explain Trade-offs', description: 'Simplicity vs. Flexibility.' },
];

export const MASTERY_SIGNAL_COLORS = {
  pass: 'bg-green-100 text-green-800 border-green-200',
  weak: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  fail: 'bg-red-100 text-red-800 border-red-200',
};
