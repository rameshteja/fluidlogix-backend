import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class StorageService {
  private logger = new Logger(StorageService.name);
  private uploadDir = path.join(process.cwd(), 'uploads', 'documents');

  constructor() {
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  isAwsConfigured(): boolean {
    return !!(
      process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY &&
      process.env.AWS_S3_BUCKET_NAME
    );
  }

  async saveFile(file: { originalname: string; buffer: Buffer; mimetype: string }, folder = 'documents'): Promise<string> {
    const filename = `${Date.now()}-${Math.floor(Math.random() * 10000)}${path.extname(file.originalname)}`;

    if (this.isAwsConfigured()) {
      try {
        this.logger.log(`Uploading file ${filename} to AWS S3 bucket: ${process.env.AWS_S3_BUCKET_NAME}`);
        const { S3Client, PutObjectCommand } = await import('@aws-sdk/client-s3');
        const region = process.env.AWS_REGION || 'us-east-1';
        const s3 = new S3Client({
          region,
          credentials: {
            accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
            secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
          },
        });

        const key = `${folder}/${filename}`;
        await s3.send(
          new PutObjectCommand({
            Bucket: process.env.AWS_S3_BUCKET_NAME!,
            Key: key,
            Body: file.buffer,
            ContentType: file.mimetype,
          }),
        );

        const s3Url = `https://${process.env.AWS_S3_BUCKET_NAME}.s3.${region}.amazonaws.com/${key}`;
        this.logger.log(`✅ Uploaded to AWS S3: ${s3Url}`);
        return s3Url;
      } catch (err: any) {
        this.logger.warn(`AWS S3 Upload failed (${err.message}). Falling back to local storage.`);
      }
    }

    // Fallback to Local Storage
    const targetDir = path.join(process.cwd(), 'uploads', folder);
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    const filePath = path.join(targetDir, filename);
    fs.writeFileSync(filePath, file.buffer);

    const baseUrl = process.env.APP_BASE_URL || 'http://localhost:3000';
    const localUrl = `${baseUrl}/uploads/${folder}/${filename}`;
    this.logger.log(`✅ Saved locally: ${localUrl}`);
    return localUrl;
  }
}
