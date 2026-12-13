# B2 Words bot (Railway worker)

Minimal bot: `/start` opens the Mini App, `/eslatma_on` / `/eslatma_off` toggle reminders, and an hourly cron
(UTC) sends the daily reminder to users whose `reminderHourUtc` is the current hour and who have not studied yet today.
All learning features live in the Mini App.

## Railway

1. New Project → Deploy from GitHub → `khypes/CefrVocab`. `railway.json` selects `Dockerfile.bot`.
2. Variables (same database as the Vercel app):
   - `DATABASE_URL`: the Postgres URL (`postgres://...`, not `prisma+postgres://`)
   - `TELEGRAM_BOT_TOKEN`
   - `NEXT_PUBLIC_APP_URL`: `https://cefr-vocab.vercel.app`
3. Keep a single replica. Two long-polling instances of one bot conflict (409).

Never commit tokens. The Vercel app and this worker must use the same bot token.
