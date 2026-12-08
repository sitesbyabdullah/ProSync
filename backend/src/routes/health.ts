import { Router } from 'express'
const router = Router()
router.get('/', (_req, res) => {
  res.json({ status: 'ok', app: 'ProSync API', note: 'Starter scaffold only' })
})
export default router
