import { anthropic } from '@ai-sdk/anthropic';
import { streamText } from 'ai';

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();

    const result = streamText({
      model: anthropic('claude-3-5-sonnet-20241022'),
      messages,
      system: `You are Aerin, an AI assistant created by Anti Entropy. You are helpful, knowledgeable, and engaging. 
You provide thoughtful, well-structured responses. When appropriate, you offer to help with follow-up questions or explore topics in more depth.`,
    });

    return result.toTextStreamResponse();
  } catch (error) {
    console.error('Chat API error:', error);
    return new Response('Internal Server Error', { status: 500 });
  }
}
