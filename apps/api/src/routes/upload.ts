import { FastifyInstance } from 'fastify'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { config } from '../config'
import crypto from 'crypto'

const s3 = new S3Client({
  region: config.aws.region,
  credentials: {
    accessKeyId: config.aws.accessKeyId,
    secretAccessKey: config.aws.secretAccessKey,
  },
})

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime']
const MAX_SIZE_BYTES = {
  image: 15 * 1024 * 1024,  // 15MB
  video: 200 * 1024 * 1024, // 200MB
}

export default async function uploadRoutes(app: FastifyInstance) {

  // POST /api/v1/upload/presign — get pre-signed S3 URL
  app.post<{ Body: { filename: string; contentType: string; folder?: string } }>(
    '/presign',
    { preHandler: [app.authenticate] },
    async (req, reply) => {
      const { sub: userId } = req.user
      const { filename, contentType, folder = 'catches' } = req.body

      if (!ALLOWED_TYPES.includes(contentType)) {
        return reply.code(400).send({ error: 'File type not allowed' })
      }

      const isVideo = contentType.startsWith('video/')
      const maxSize = isVideo ? MAX_SIZE_BYTES.video : MAX_SIZE_BYTES.image

      const ext = filename.split('.').pop()
      const key = `${folder}/${userId}/${crypto.randomUUID()}.${ext}`

      const command = new PutObjectCommand({
        Bucket: config.aws.bucket,
        Key: key,
        ContentType: contentType,
        ContentLength: maxSize,
        Metadata: { userId, originalFilename: filename },
      })

      const presignedUrl = await getSignedUrl(s3, command, { expiresIn: 300 }) // 5 min

      const publicUrl = `https://${config.aws.bucket}.s3.${config.aws.region}.amazonaws.com/${key}`

      return {
        data: {
          presignedUrl,
          publicUrl,
          key,
          expiresIn: 300,
        },
      }
    },
  )

  // POST /api/v1/upload/presign-multiple
  app.post<{ Body: { files: { filename: string; contentType: string }[]; folder?: string } }>(
    '/presign-multiple',
    { preHandler: [app.authenticate] },
    async (req, reply) => {
      const { sub: userId } = req.user
      const { files, folder = 'catches' } = req.body

      if (!files?.length || files.length > 10) {
        return reply.code(400).send({ error: '1–10 files required' })
      }

      const results = await Promise.all(
        files.map(async ({ filename, contentType }) => {
          if (!ALLOWED_TYPES.includes(contentType)) {
            throw new Error(`File type not allowed: ${contentType}`)
          }
          const ext = filename.split('.').pop()
          const key = `${folder}/${userId}/${crypto.randomUUID()}.${ext}`
          const command = new PutObjectCommand({
            Bucket: config.aws.bucket, Key: key, ContentType: contentType,
          })
          const presignedUrl = await getSignedUrl(s3, command, { expiresIn: 300 })
          return {
            key,
            presignedUrl,
            publicUrl: `https://${config.aws.bucket}.s3.${config.aws.region}.amazonaws.com/${key}`,
          }
        }),
      )

      return { data: results }
    },
  )
}
