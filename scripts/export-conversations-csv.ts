/**
 * Script to export conversations from Replit Object Storage to CSV format.
 *
 * CSV fields:
 * - question: user message (with conversation history for multi-turn)
 * - prompt: experimental.txt content + <user_message>{user_message}</user_message>
 * - prompt_name: "experimental-december-prompt"
 * - answer: AI response (with <thinking> tags for reasoning blocks)
 *
 * Usage: npx tsx scripts/export-conversations-csv.ts
 */

import { Storage } from '@google-cloud/storage';
import * as fs from 'fs';
import * as path from 'path';

const REPLIT_SIDECAR_ENDPOINT = 'http://127.0.0.1:1106';
const BUCKET_NAME = 'replit-objstore-baca845c-9886-4c41-80ea-45cef475a75b';
const REMOTE_PREFIX = 'conversations/users/';
const PROMPT_FILE = './prompts/experimental.txt';
const OUTPUT_FILE = './conversations_export.csv';
const PROMPT_NAME = 'experimental-december-prompt';

interface MessagePart {
  type: 'text' | 'reasoning' | 'step-start';
  text?: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  parts: MessagePart[];
}

interface Conversation {
  metadata: {
    id: string;
    userId: string;
    title: string;
  };
  messages: Message[];
}

/**
 * Truncate text to first N words
 */
function truncateToWords(text: string, wordCount: number): string {
  const words = text.split(/\s+/);
  if (words.length <= wordCount) {
    return text;
  }
  return words.slice(0, wordCount).join(' ') + '...';
}

/**
 * Extract text content from a message
 */
function getMessageText(message: Message): string {
  return message.parts
    .filter((p) => p.type === 'text' && p.text)
    .map((p) => p.text!)
    .join('\n');
}

/**
 * Extract full answer from assistant message, including reasoning in <thinking> tags
 */
function getAnswerWithThinking(message: Message): string {
  const parts: string[] = [];

  for (const part of message.parts) {
    if (part.type === 'reasoning' && part.text) {
      parts.push(`<thinking>${part.text}</thinking>`);
    } else if (part.type === 'text' && part.text) {
      parts.push(part.text);
    }
  }

  return parts.join('\n\n');
}

/**
 * Build conversation history for multi-turn, truncating AI responses to 50 words
 */
function buildConversationHistory(messages: Message[], upToIndex: number): string {
  const historyParts: string[] = [];

  for (let i = 0; i < upToIndex; i++) {
    const msg = messages[i];
    if (msg.role === 'user') {
      historyParts.push(`User: ${getMessageText(msg)}`);
    } else if (msg.role === 'assistant') {
      const fullText = getMessageText(msg);
      const truncated = truncateToWords(fullText, 50);
      historyParts.push(`Assistant: ${truncated}`);
    }
  }

  return historyParts.join('\n\n');
}

/**
 * Escape CSV field (handle quotes, newlines, commas, etc.)
 * Always wraps in quotes for safety with complex content
 */
function escapeCSV(field: string): string {
  // Replace any double quotes with two double quotes (CSV standard)
  const escaped = field.replace(/"/g, '""');
  // Always wrap in quotes for safety (handles commas, newlines, carriage returns, tabs, etc.)
  return `"${escaped}"`;
}

async function main() {
  console.log('📊 Exporting conversations to CSV...\n');

  // Read the experimental prompt
  console.log(`📄 Reading prompt from ${PROMPT_FILE}...`);
  const experimentalPrompt = fs.readFileSync(PROMPT_FILE, 'utf-8');

  // Initialize Google Cloud Storage with Replit sidecar auth
  const storage = new Storage({
    credentials: {
      audience: 'replit',
      subject_token_type: 'access_token',
      token_url: `${REPLIT_SIDECAR_ENDPOINT}/token`,
      type: 'external_account',
      credential_source: {
        url: `${REPLIT_SIDECAR_ENDPOINT}/credential`,
        format: {
          type: 'json',
          subject_token_field_name: 'access_token',
        },
      },
      universe_domain: 'googleapis.com',
    },
    projectId: '',
  });

  const bucket = storage.bucket(BUCKET_NAME);

  // List all conversation files
  console.log(`📂 Listing conversations from bucket: ${BUCKET_NAME}`);
  const [files] = await bucket.getFiles({ prefix: REMOTE_PREFIX });

  // Filter to only conversation JSON files (not index.json)
  const conversationFiles = files.filter(
    (f) => f.name.endsWith('.json') && !f.name.endsWith('index.json')
  );

  console.log(`📋 Found ${conversationFiles.length} conversation file(s)\n`);

  // Prepare CSV rows
  const csvRows: string[] = [];
  csvRows.push('question,prompt,prompt_name,answer');

  let totalTurns = 0;
  let isFirstDataRow = true;

  for (const file of conversationFiles) {
    try {
      const [contents] = await file.download();
      const conversation: Conversation = JSON.parse(contents.toString('utf-8'));

      console.log(`   Processing: ${conversation.metadata.title.substring(0, 50)}...`);

      // Process each user-assistant turn
      for (let i = 0; i < conversation.messages.length; i++) {
        const userMsg = conversation.messages[i];

        // Skip if not a user message
        if (userMsg.role !== 'user') continue;

        // Find the following assistant message
        const assistantMsg = conversation.messages[i + 1];
        if (!assistantMsg || assistantMsg.role !== 'assistant') continue;

        // Build the question field
        let question: string;
        if (i === 0) {
          // First turn - just the user message
          question = getMessageText(userMsg);
        } else {
          // Multi-turn - include history
          const history = buildConversationHistory(conversation.messages, i);
          const currentQuestion = getMessageText(userMsg);
          question = `${history}\n\nUser: ${currentQuestion}`;
        }

        // Build the prompt field - only include full prompt in first row
        let prompt: string;
        if (isFirstDataRow) {
          prompt = experimentalPrompt;
          isFirstDataRow = false;
        } else {
          prompt = '';
        }

        // Build the answer field
        const answer = getAnswerWithThinking(assistantMsg);

        // Add CSV row
        csvRows.push(
          `${escapeCSV(question)},${escapeCSV(prompt)},${escapeCSV(PROMPT_NAME)},${escapeCSV(answer)}`
        );

        totalTurns++;
      }
    } catch (error) {
      console.error(`   ❌ Error processing ${file.name}:`, error);
    }
  }

  // Write CSV file
  console.log(`\n💾 Writing CSV to ${OUTPUT_FILE}...`);
  fs.writeFileSync(OUTPUT_FILE, csvRows.join('\n'), 'utf-8');

  console.log(`\n🎉 Done! Exported ${totalTurns} conversation turns to ${OUTPUT_FILE}`);
}

main().catch((error) => {
  console.error('❌ Error:', error.message);
  process.exit(1);
});
