# Telegram Demo Approval Bot (Hono)

This is a POC project using Hono + Telegram Bot API to handle demo requests from users and allow an admin to approve/reject via Telegram inline buttons.

---

## Features

- User submits demo request via `/demo-request`
- Admin gets Telegram inline buttons for approval/rejection
- Random text from admin triggers a polite warning
- In-memory DB for demonstration (replace with real DB for production)

---

## Setup

1. Clone the repository:

```bash
git clone https://github.com/yourusername/telegram-demo-bot.git
cd telegram-demo-bot

npm install
npm run dev
```
