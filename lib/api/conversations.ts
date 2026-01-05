import type { UIMessage } from 'ai';
import type { QuestionnaireAnswer } from '@/components/questionnaire';

/**
 * API client for conversation management.
 * Centralizes all conversation-related API calls.
 */

export interface ConversationMetadata {
  id: string;
  userId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  previewText: string;
}

export interface StoredConversation {
  metadata: ConversationMetadata;
  messages: UIMessage[];
  contextMessages?: QuestionnaireAnswer[];
}

export interface SaveConversationParams {
  conversationId: string | null;
  messages: UIMessage[];
  userId: string;
  contextMessages?: QuestionnaireAnswer[];
}

export interface FeedbackParams {
  conversationId: string;
  messageId: string;
  userId: string;
  rating: 'up' | 'down';
}

/**
 * Save a conversation to the server
 * @returns The conversation ID (new or existing)
 */
export async function saveConversation(
  params: SaveConversationParams
): Promise<{ conversationId: string } | null> {
  try {
    const response = await fetch('/api/conversations/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Failed to save conversation:', response.status, errorText);
      return null;
    }

    return await response.json();
  } catch (error) {
    console.error('Failed to save conversation:', error);
    return null;
  }
}

/**
 * Load a conversation by ID
 */
export async function loadConversation(
  conversationId: string,
  userId: string
): Promise<StoredConversation | null> {
  try {
    const response = await fetch(`/api/conversations/${conversationId}`, {
      headers: { 'x-user-id': userId },
    });

    if (!response.ok) {
      console.error('Failed to load conversation:', response.status);
      return null;
    }

    const { conversation } = await response.json();
    return conversation;
  } catch (error) {
    console.error('Failed to load conversation:', error);
    return null;
  }
}

/**
 * Delete a conversation by ID
 */
export async function deleteConversation(
  conversationId: string,
  userId: string
): Promise<boolean> {
  try {
    const response = await fetch(`/api/conversations/${conversationId}`, {
      method: 'DELETE',
      headers: { 'x-user-id': userId },
    });

    if (!response.ok) {
      console.error('Failed to delete conversation:', response.status);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Failed to delete conversation:', error);
    return false;
  }
}

/**
 * Delete all conversations for a user
 */
export async function clearAllConversations(userId: string): Promise<boolean> {
  try {
    const response = await fetch('/api/conversations/clear-all', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    });

    if (!response.ok) {
      console.error('Failed to clear conversations:', response.status);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Failed to clear conversations:', error);
    return false;
  }
}

/**
 * Submit feedback for a message
 */
export async function submitFeedback(params: FeedbackParams): Promise<boolean> {
  try {
    const response = await fetch('/api/conversations/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      console.error('Failed to submit feedback:', response.status);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Failed to submit feedback:', error);
    return false;
  }
}

/**
 * Fetch conversation list for a user
 */
export async function listConversations(
  userId: string
): Promise<ConversationMetadata[]> {
  try {
    const response = await fetch('/api/conversations/list', {
      headers: { 'x-user-id': userId },
    });

    if (!response.ok) {
      console.error('Failed to list conversations:', response.status);
      return [];
    }

    const data = await response.json();
    return data.conversations || [];
  } catch (error) {
    console.error('Failed to list conversations:', error);
    return [];
  }
}
