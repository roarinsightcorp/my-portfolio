import {
  Injectable,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  DeleteObjectCommand,
  HeadObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'crypto';

const MAX_FILE_SIZE = 100 * 1024 * 1024;
const ALLOWED_CONTENT_TYPES = new Set([
  'application/pdf',
  'application/zip',
  'application/octet-stream',
  'text/csv',
  'text/plain',
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.zip',
  '.csv',
  '.txt',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
]);

@Injectable()
export class R2StorageService {
  private client?: S3Client;

  constructor(private readonly config: ConfigService) {}

  async createProductUploadUrl(
    productId: string,
    filename: string,
    contentType: string,
    fileSize: number,
  ) {
    this.validateUpload(filename, contentType, fileSize);
    const bucket = this.requireConfig('R2_BUCKET_NAME');
    const key = `products/${productId}/${randomUUID()}`;
    const uploadUrl = await getSignedUrl(
      this.getClient(),
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        ContentType: contentType,
        ContentLength: fileSize,
      }),
      { expiresIn: 600 },
    );
    return {
      objectKey: key,
      uploadUrl,
      expiresIn: 600,
      requiredHeaders: { 'Content-Type': contentType },
    };
  }

  async verifyUploadedObject(
    key: string,
    productId: string,
    expectedSize: number,
    expectedContentType: string,
  ) {
    const prefix = `products/${productId}/`;
    if (!key.startsWith(prefix) || key.length <= prefix.length) {
      throw new UnprocessableEntityException('Invalid product upload reference.');
    }

    const result = await this.getClient().send(
      new HeadObjectCommand({
        Bucket: this.requireConfig('R2_BUCKET_NAME'),
        Key: key,
      }),
    );
    if (
      result.ContentLength !== expectedSize ||
      result.ContentType !== expectedContentType ||
      expectedSize > MAX_FILE_SIZE
    ) {
      throw new UnprocessableEntityException('Uploaded file size does not match.');
    }
    return result;
  }

  async createDownloadUrl(key: string, filename: string) {
    const safeFilename = filename.replace(/[\r\n"\\]/g, '_').slice(0, 180);
    const url = await getSignedUrl(
      this.getClient(),
      new GetObjectCommand({
        Bucket: this.requireConfig('R2_BUCKET_NAME'),
        Key: key,
        ResponseContentDisposition: `attachment; filename="${safeFilename}"`,
      }),
      { expiresIn: 300 },
    );
    return { url, expiresIn: 300 };
  }

  async deleteObject(key: string) {
    const bucket = this.requireConfig('R2_BUCKET_NAME');
    await this.getClient().send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: key,
      }),
    );
  }

  private validateUpload(filename: string, contentType: string, fileSize: number) {
    if (
      !filename.trim() ||
      filename.length > 255 ||
      /[\/\\\r\n]/.test(filename) ||
      !ALLOWED_CONTENT_TYPES.has(contentType) ||
      !ALLOWED_EXTENSIONS.has(filename.slice(filename.lastIndexOf('.')).toLowerCase()) ||
      !Number.isInteger(fileSize) ||
      fileSize < 1 ||
      fileSize > MAX_FILE_SIZE
    ) {
      throw new UnprocessableEntityException('Unsupported file or file size.');
    }
  }

  private getClient() {
    if (this.client) return this.client;
    const accountId = this.requireConfig('R2_ACCOUNT_ID');
    this.client = new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      forcePathStyle: true,
      credentials: {
        accessKeyId: this.requireConfig('R2_ACCESS_KEY_ID'),
        secretAccessKey: this.requireConfig('R2_SECRET_ACCESS_KEY'),
      },
    });
    return this.client;
  }

  private requireConfig(key: string) {
    const value = this.config.get<string>(key)?.trim();
    if (!value) {
      throw new ServiceUnavailableException(
        'Private media storage is not configured.',
      );
    }
    return value;
  }
}
