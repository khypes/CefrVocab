# CEFR Quiz bot (Railway worker)

To'liq mustaqil Telegram quiz-bot: WebApp shart emas. Bot to'g'ridan-to'g'ri bazadan ishlaydi.

- `/start`: tanishuv; `/test`: A1–B2 darajani aniqlash testi (20 savol, "Bilmayman" tugmasi bor)
- `/quiz`: kunlik quiz (SM-2): avval takrorlash vaqti kelgan so'zlar, keyin kunlik maqsad doirasida yangi so'zlar.
  Savol turlari: inglizcha→o'zbekcha, o'zbekcha→inglizcha, gapdagi bo'sh joy (so'z o'zlashtirilgan sari qiyinlashadi)
- Javobdan keyin: tarjima, ta'rif, misol gap, keyingi takrorlash, streak, 🔊 talaffuz (ElevenLabs)
- `/stats`, `/settings` (kunlik maqsad, eslatma soati), `/help`
- Har soat boshida (UTC) eslatma cron'i

## Railway

1. New Project → Deploy from GitHub → `khypes/CefrVocab`. `railway.json` `Dockerfile.bot` ni tanlaydi.
2. Variables:
   - `DATABASE_URL`: Postgres URL (`postgres://...`, `prisma+postgres://` emas), Vercel bilan bir xil baza
   - `TELEGRAM_BOT_TOKEN`
   - ixtiyoriy: `SUPER_ADMIN_TELEGRAM_ID`, `BOT_UTC_OFFSET_MIN` (standart 300 = Toshkent UTC+5),
     `ELEVENLABS_API_KEY` (talaffuz uchun; `ELEVENLABS_VOICE_ID`, `ELEVENLABS_MODEL_ID` ixtiyoriy),
     `NEXT_PUBLIC_APP_URL` (faqat WebApp tugmasi kerak bo'lsa)
3. Faqat bitta replica. Ikkita long-polling nusxa 409 xatosi beradi.

## Admin

Admin `/admin` yozadi (buyruqlar ro'yxatida ko'rinmaydi): premium emoji o'rnatish, yangi so'zlar qo'shish (`so'z | tarjima | ta'rif | misol | misol tarjimasi | transkripsiya | turi`), super admin yangi admin qo'shadi. `SUPER_ADMIN_TELEGRAM_ID` egasi avtomatik super admin bo'ladi.

Bot jadvallari (`BotQuestion`, `WordAudio`) Vercel build'dagi `prisma db push` orqali yaratiladi,
shuning uchun avval shu o'zgarishlar `main` ga qo'shilib, Vercel deploy tugashi kerak.

Tokenlarni hech qachon commit qilmang.
