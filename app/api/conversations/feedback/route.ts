import { NextRequest, NextResponse } from 'next/server';
import { StorageFactory } from '@/storage';
import { MessageFeedback } from '@/types/conversation';

const storage = StorageFactory.getStorage();

/**
 * Gets the feedback storage path
 */
function getFeedbackPath(feedbackId: string): string {
  return `conversations/feedback/${feedbackId}.json`;
}

export async function POST(req: NextRequest) {
  try {
    const {
      conversationId,
      messageId,
      userId,
      rating,
    }: {
      conversationId: string;
      messageId: string;
      userId: string;
      rating: 'up' | 'down';
    } = await req.json();

    // Validate required fields
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }

    if (!conversationId) {
      return NextResponse.json(
        { error: 'Conversation ID is required' },
        { status: 400 }
      );
    }

    if (!messageId) {
      return NextResponse.json(
        { error: 'Message ID is required' },
        { status: 400 }
      );
    }

    if (!rating || !['up', 'down'].includes(rating)) {
      return NextResponse.json(
        { error: 'Rating must be "up" or "down"' },
        { status: 400 }
      );
    }

    // Create feedback entry
    const feedbackId = crypto.randomUUID();
    const feedback: MessageFeedback = {
      id: feedbackId,
      conversationId,
      messageId,
      userId,
      rating,
      createdAt: Date.now(),
    };

    // Save feedback
    await storage.save(getFeedbackPath(feedbackId), feedback);

    console.log('[FEEDBACK API] Saved feedback:', {
      feedbackId,
      conversationId: conversationId.substring(0, 8) + '...',
      messageId: messageId.substring(0, 8) + '...',
      rating,
    });

    return NextResponse.json({
      feedbackId,
      success: true,
    });
  } catch (error) {
    console.error('[FEEDBACK API] Error:', error);
    return NextResponse.json(
      { error: 'Failed to save feedback' },
      { status: 500 }
    );
  }
}








