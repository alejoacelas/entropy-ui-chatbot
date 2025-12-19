/**
 * Script to download all conversations from Replit Object Storage
 * and replace the local conversations/ folder.
 *
 * Usage: npx tsx scripts/sync-from-object-storage.ts
 */

import { Storage } from '@google-cloud/storage';
import * as fs from 'fs';
import * as path from 'path';

const REPLIT_SIDECAR_ENDPOINT = 'http://127.0.0.1:1106';
const BUCKET_NAME = 'replit-objstore-baca845c-9886-4c41-80ea-45cef475a75b';
const LOCAL_CONVERSATIONS_DIR = './conversations';
const REMOTE_PREFIX = 'conversations/';

async function main() {
  console.log('🔄 Syncing conversations from Object Storage...\n');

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

  // List all files in the conversations/ prefix
  console.log(`📂 Listing files in bucket: ${BUCKET_NAME}`);
  console.log(`   Prefix: ${REMOTE_PREFIX}\n`);

  const [files] = await bucket.getFiles({ prefix: REMOTE_PREFIX });

  if (files.length === 0) {
    console.log('⚠️  No files found in Object Storage. Nothing to sync.');
    return;
  }

  console.log(`📋 Found ${files.length} file(s) in Object Storage:\n`);
  for (const file of files) {
    console.log(`   - ${file.name}`);
  }
  console.log('');

  // Clear local conversations directory
  if (fs.existsSync(LOCAL_CONVERSATIONS_DIR)) {
    console.log(`🗑️  Clearing local ${LOCAL_CONVERSATIONS_DIR}/ directory...`);
    fs.rmSync(LOCAL_CONVERSATIONS_DIR, { recursive: true });
  }

  // Download each file
  console.log(`⬇️  Downloading files...\n`);
  let downloadedCount = 0;

  for (const file of files) {
    // Skip "directory" entries (files ending with /)
    if (file.name.endsWith('/')) {
      continue;
    }

    const localPath = path.join('.', file.name);
    const localDir = path.dirname(localPath);

    // Ensure directory exists
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }

    // Download file
    const [contents] = await file.download();
    fs.writeFileSync(localPath, contents);

    console.log(`   ✅ ${file.name}`);
    downloadedCount++;
  }

  console.log(`\n🎉 Done! Downloaded ${downloadedCount} file(s) to ${LOCAL_CONVERSATIONS_DIR}/`);
}

main().catch((error) => {
  console.error('❌ Error:', error.message);
  process.exit(1);
});





