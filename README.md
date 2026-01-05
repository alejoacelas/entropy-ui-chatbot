# Aerin AI Chatbot

A Next.js AI chatbot powered by Anthropic Claude with conversation persistence.

## Quick Start (Development)

1. Copy environment variables:
   ```bash
   cp .env.example .env.local
   ```

2. Set your Anthropic API key in `.env.local`:
   ```
   ANTHROPIC_API_KEY=your-key-here
   ```

3. Install dependencies and run:
   ```bash
   npm install
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000)

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `ANTHROPIC_API_KEY` | Yes | Your Anthropic API key |
| `STORAGE_TYPE` | No | `filesystem` (default) or `s3` |
| `S3_BUCKET` | If s3 | S3 bucket name |
| `S3_ENDPOINT` | If s3 (non-AWS) | S3 endpoint URL |
| `S3_REGION` | No | AWS region (default: `auto`) |
| `AWS_ACCESS_KEY_ID` | If s3 | AWS access key |
| `AWS_SECRET_ACCESS_KEY` | If s3 | AWS secret key |
| `PORT` | No | Server port (default: 3000) |

## Deployment

### Docker (Recommended)

Build and run:
```bash
docker build -t aerin-chatbot .
docker run -p 3000:3000 \
  -e ANTHROPIC_API_KEY=your-key \
  -e STORAGE_TYPE=s3 \
  -e S3_BUCKET=your-bucket \
  -e S3_ENDPOINT=https://your-s3-endpoint \
  -e AWS_ACCESS_KEY_ID=your-access-key \
  -e AWS_SECRET_ACCESS_KEY=your-secret-key \
  aerin-chatbot
```

### Fly.io

1. Install Fly CLI: https://fly.io/docs/hands-on/install-flyctl/

2. Create and configure app:
   ```bash
   fly launch --no-deploy
   ```

3. Set up Tigris storage (Fly's S3-compatible storage):
   ```bash
   fly storage create
   ```

4. Set secrets:
   ```bash
   fly secrets set ANTHROPIC_API_KEY=your-key
   fly secrets set STORAGE_TYPE=s3
   fly secrets set S3_BUCKET=your-tigris-bucket
   fly secrets set S3_ENDPOINT=https://fly.storage.tigris.dev
   # Tigris credentials are auto-configured by Fly
   ```

5. Deploy:
   ```bash
   fly deploy
   ```

### Vercel

1. Push to GitHub
2. Import project in Vercel
3. Set environment variables in Vercel dashboard
4. For storage, use Vercel Blob or external S3

### Railway / Render

These platforms auto-detect the Dockerfile. Set environment variables in the dashboard.

## Storage Backends

The app supports multiple storage backends via the `STORAGE_TYPE` environment variable:

- **`filesystem`** (default): Local file storage in `./conversations/`. Best for development.
- **`s3`**: S3-compatible storage. Works with:
  - AWS S3
  - Cloudflare R2 (no egress fees)
  - Tigris (Fly.io's partner)
  - MinIO (self-hosted)

## Project Structure

```
app/
  api/           # API routes (chat, conversations, etc.)
  page.tsx       # Main chat UI
components/
  ai-elements/   # Chat UI components
  ui/            # Shadcn UI components
lib/
  conversation-storage.ts  # Conversation persistence logic
storage/
  IStorage.ts    # Storage interface
  S3Storage.ts   # S3-compatible implementation
  FileSystemStorage.ts  # Local filesystem implementation
  StorageFactory.ts     # Storage backend selection
prompts/         # System prompts for the AI
```

## Development

```bash
npm run dev      # Start dev server
npm run build    # Build for production
npm run start    # Start production server
npm run lint     # Run linter
npm run format   # Format code
```
