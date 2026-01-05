/**
 * Shared constants used across the application.
 */

// localStorage keys
export const STORAGE_KEYS = {
  PRIVACY_NOTICE: 'privacy_notice_accepted_v2',
  QUESTIONNAIRE_COMPLETED: 'questionnaire_completed',
  QUESTIONNAIRE_ANSWERS: 'questionnaire_answers',
  LOG_CONVERSATIONS: 'log_conversations',
  USER_ID: 'aerin_user_id',
} as const;

// Team size options for questionnaire
export const TEAM_SIZE_OPTIONS = ['1 - Just me', '2-5', '6-15', '15+'] as const;

// Organization type options for questionnaire
export const ORGANIZATION_TYPE_OPTIONS = [
  'Individual/sole proprietor',
  'Fiscally sponsored project',
  'SparkWell participant',
  'Nonprofit (US)',
  'Nonprofit (UK)',
  'Nonprofit (other)',
  'US 501(c)(3) charity',
  'For-profit entity',
  'Not yet registered/incorporated',
] as const;

// Question text for questionnaire
export const QUESTION_TEXTS = {
  question1: {
    main: 'Where is your organization registered?',
    subtitle: 'Optional: Do you have staff, funding, or operations elsewhere?',
  },
  question2: {
    main: 'How many people work at your organization?',
  },
  question3: {
    main: 'Which of these apply to you?',
    subtitle: '(check all that apply)',
  },
} as const;

// Available Claude models
export const CLAUDE_MODELS = [
  {
    name: 'Claude 4.5 Sonnet',
    value: 'claude-sonnet-4-5-20250929',
  },
] as const;
