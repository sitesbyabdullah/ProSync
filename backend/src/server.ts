import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import healthRouter from './routes/health.js'

const app = express()
const port = Number(process.env.PORT || 4000)

app.use(helmet())
app.use(cors({ origin: 'http://localhost:5173', credentials: true }))
app.use(express.json())
app.use('/api/health', healthRouter)

app.listen(port, () => {
  console.log(`ProSync API running at http://localhost:${port}`)
})
