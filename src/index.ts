import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import 'dotenv/config'


const app = new Hono()
// ===============================
// CONFIG (CHANGE THESE)
// ===============================

const BOT_TOKEN = process.env.BOT_TOKEN!
const ADMIN_CHAT_ID = process.env.ADMIN_CHAT_ID!
const TELEGRAM_SECRET = process.env.TELEGRAM_SECRET!
const PORT = parseInt(process.env.PORT || '3000', 10)


// ===============================
// Fake In-Memory DB
// ===============================
let demoRequests: any[] = []

// ===============================
// Helper: Send Telegram Approval Message
// ===============================
async function sendTelegramApproval(request: any) {
  const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`

  await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: ADMIN_CHAT_ID,
      text: `🚀 New Demo Request

ID: ${request.id}
Name: ${request.name}
Email: ${request.email}

Approve this request?`,
      reply_markup: {
        inline_keyboard: [
          [
            {
              text: "✅ Approve",
              callback_data: `approve_${request.id}`
            },
            {
              text: "❌ Reject",
              callback_data: `reject_${request.id}`
            }
          ]
        ]
      }
    })
  })
}

// ===============================
// Health Route
// ===============================
app.get('/', (c) => {
  return c.text('Hono Telegram Demo Approval POC Running 🚀')
})

// ===============================
// ROUTE 1: User submits demo form
// ===============================
app.post('/demo-request', async (c) => {
  const body = await c.req.json()

  const newRequest = {
    id: demoRequests.length + 1,
    name: body.name,
    email: body.email,
    status: "pending",
    createdAt: new Date()
  }

  demoRequests.push(newRequest)

  await sendTelegramApproval(newRequest)

  return c.json({
    message: "Request saved. Waiting for admin approval.",
    request: newRequest
  })
})

// ===============================
// ROUTE 2: Telegram Webhook
// ===============================
app.post('/telegram-webhook', async (c) => {
  const secret = c.req.header("x-telegram-bot-api-secret-token")
  if (secret !== TELEGRAM_SECRET) return c.text("Unauthorized", 401)

  const update = await c.req.json()

  // ---------------------------
  // 1️⃣ Handle button clicks
  // ---------------------------
  if (update.callback_query) {
    const callback = update.callback_query
    const data = callback.data
    const adminId = callback.from.id.toString()

    if (adminId !== ADMIN_CHAT_ID) return c.text("Not allowed", 403)

    const [action, requestId] = data.split("_")
    const request = demoRequests.find(r => r.id == requestId)
    if (!request || request.status !== "pending") return c.json({ ok: true })

    if (action === "approve") {
      request.status = "approved"
      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: ADMIN_CHAT_ID,
          text: `✅ Request ${request.id} approved. Send demo to ${request.email}`
        })
      })
    }

    if (action === "reject") {
      request.status = "rejected"
      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: ADMIN_CHAT_ID,
          text: `❌ Request ${request.id} rejected.`
        })
      })
    }

    return c.json({ ok: true })
  }

  // ---------------------------
  // 2️⃣ Handle random text messages
  // ---------------------------
  if (update.message && update.message.text) {
    await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: update.message.chat.id,
        text: "❌ Please use the buttons to approve or reject requests."
      })
    })
  }

  return c.json({ ok: true })
})

// ===============================
// Start Server
// ===============================
serve(
  {
    fetch: app.fetch,
    port: 3000
  },
  (info) => {
    console.log(`Server running at http://localhost:${info.port}`)
  }
)