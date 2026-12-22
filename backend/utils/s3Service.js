import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const getRegion = () => process.env.AWS_REGION || 'ap-south-1';
const getBucket = () => process.env.AWS_S3_BUCKET_NAME || 'tma-videos-sharonanil555';

const createS3Client = () => {
  const config = { region: getRegion() };
  if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
    config.credentials = {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    };
  }
  return new S3Client(config);
};

const s3Client = createS3Client();

const getUploadPresignedUrl = async (key, contentType) => {
  const command = new PutObjectCommand({
    Bucket: getBucket(),
    Key: key,
    ContentType: contentType
  });
  return await getSignedUrl(s3Client, command, { expiresIn: 3600 });
};

const getDownloadPresignedUrl = async (key) => {
  const command = new GetObjectCommand({
    Bucket: getBucket(),
    Key: key,
  });
  return await getSignedUrl(s3Client, command, { expiresIn: 3600 });
};

export { s3Client, getBucket, getUploadPresignedUrl, getDownloadPresignedUrl };
