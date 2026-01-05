import { IStorage } from './IStorage';
import { FileSystemStorage } from './FileSystemStorage';
import { S3Storage } from './S3Storage';

/**
 * Factory for creating storage instances based on environment configuration.
 *
 * Set STORAGE_TYPE environment variable to select storage backend:
 * - 's3': Use S3-compatible storage (AWS S3, Cloudflare R2, Tigris, MinIO)
 * - 'filesystem': Use local file system (default for development)
 *
 * For S3 storage, also set:
 * - S3_BUCKET: Bucket name (required)
 * - S3_ENDPOINT: S3 endpoint URL (required for non-AWS services)
 * - S3_REGION: AWS region (defaults to 'auto')
 * - AWS_ACCESS_KEY_ID: Access key
 * - AWS_SECRET_ACCESS_KEY: Secret key
 */
export class StorageFactory {
  private static instance: IStorage | null = null;

  static getStorage(): IStorage {
    if (this.instance) {
      return this.instance;
    }

    const storageType = process.env.STORAGE_TYPE || 'filesystem';

    switch (storageType) {
      case 's3': {
        const bucketName = process.env.S3_BUCKET;

        if (!bucketName) {
          throw new Error(
            'S3_BUCKET environment variable is required when STORAGE_TYPE=s3. ' +
              'Please set S3_BUCKET, S3_ENDPOINT (for non-AWS), and AWS credentials.'
          );
        }

        console.log(`Using S3-compatible storage (bucket: ${bucketName})`);
        this.instance = new S3Storage(bucketName);
        break;
      }

      case 'filesystem':
      default: {
        console.log('Using local file system storage');
        this.instance = new FileSystemStorage('.');
        break;
      }
    }

    return this.instance;
  }

  static resetInstance(): void {
    this.instance = null;
  }
}

// Eagerly initialize storage at module load time (not lazily on first request)
// This moves the S3 client setup cost to server startup instead of first request
if (process.env.STORAGE_TYPE === 's3') {
  StorageFactory.getStorage();
}
