import { Router } from 'express'
import multer from 'multer'
import { badRequest } from '../../core/errors.js'
import { actorOf } from '../../http/helpers.js'
import type { Limiter } from '../../http/middleware.js'
import type { MediaService } from './media.service.js'

export const mediaRoutes = (media: MediaService, limiter: Limiter) => {
  const router = Router({ mergeParams: true })
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1 } })
  router.post('/', limiter('media', 200, 10 * 60_000), upload.single('file'), async (req, res) => {
    if (!req.file) throw badRequest('Escolha uma imagem')
    res.status(201).json(await media.uploadImage(actorOf(req).storeId, req.file.buffer))
  })
  return router
}
