import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
  HeadObjectCommand,
} from '@aws-sdk/client-s3';
import { IStorage } from './IStorage';

/**
 * S3-compatible storage implementation.
 * Works with AWS S3, Cloudflare R2, Tigris, MinIO, and other S3-compatible services.
 *
 * Required environment variables:
 * - S3_BUCKET: Bucket name
 * - S3_ENDPOINT: S3 endpoint URL (optional for AWS, required for others)
 * - S3_REGION: AWS region (defaults to 'auto')
 * - AWS_ACCESS_KEY_ID: Access key
 * - AWS_SECRET_ACCESS_KEY: Secret key
 */
export class S3Storage implements IStorage {
  private client: S3Client;
  private bucketName: string;

  constructor(bucketName: string, endpoint?: string, region?: string) {
    this.bucketName = bucketName;

    const config: ConstructorParameters<typeof S3Client>[0] = {
      region: region || process.env.S3_REGION || 'auto',
    };

    // For S3-compatible services (R2, Tigris, MinIO), endpoint is required
    if (endpoint || process.env.S3_ENDPOINT) {
      config.endpoint = endpoint || process.env.S3_ENDPOINT;
      config.forcePathStyle = true; // Required for most S3-compatible services
    }

    // Credentials can be provided via env vars (AWS SDK default) or explicitly
    if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
      config.credentials = {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      };
    }

    this.client = new S3Client(config);
  }

  async save(key: string, data: unknown): Promise<void> {
    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: key,
      Body: JSON.stringify(data, null, 2),
      ContentType: 'application/json',
      CacheControl: 'no-cache',
    });

    await this.client.send(command);
  }

  async load<T>(key: string): Promise<T | null> {
    try {
      const command = new GetObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      const response = await this.client.send(command);

      if (!response.Body) {
        return null;
      }

      const content = await response.Body.transformToString('utf-8');
      return JSON.parse(content) as T;
    } catch (error: unknown) {
      // NoSuchKey is expected when file doesn't exist
      if (error instanceof Error && error.name === 'NoSuchKey') {
        return null;
      }
      console.error(`Error loading ${key}:`, error);
      return null;
    }
  }

  async list(prefix: string): Promise<string[]> {
    try {
      const command = new ListObjectsV2Command({
        Bucket: this.bucketName,
        Prefix: prefix,
      });

      const response = await this.client.send(command);

      if (!response.Contents) {
        return [];
      }

      return response.Contents.map((item) => {
        const name = item.Key || '';
        // Remove prefix and filter out subdirectories
        if (name.startsWith(prefix)) {
          const relativeName = name.substring(prefix.length);
          // Only return direct children (no slashes)
          if (relativeName.length > 0 && !relativeName.includes('/')) {
            return relativeName;
          }
        }
        return '';
      }).filter((name) => name.length > 0);
    } catch (error) {
      console.error(`Error listing ${prefix}:`, error);
      return [];
    }
  }

  async delete(key: string): Promise<void> {
    try {
      const command = new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      await this.client.send(command);
    } catch (error) {
      console.error(`Error deleting ${key}:`, error);
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      const command = new HeadObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      await this.client.send(command);
      return true;
    } catch (error: unknown) {
      // NotFound is expected when file doesn't exist
      if (error instanceof Error && error.name === 'NotFound') {
        return false;
      }
      return false;
    }
  }
}
