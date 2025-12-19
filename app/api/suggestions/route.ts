import fs from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';

export async function GET() {
  const filePath = path.join(process.cwd(), 'prompts/question_suggestions.txt');
  const fileContent = fs.readFileSync(filePath, 'utf-8');

  const suggestions = fileContent
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  return NextResponse.json(suggestions);
}








