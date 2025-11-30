// pages/api/telegram.ts - Telegram Bot Handler
import type { NextApiRequest, NextApiResponse } from 'next';
import axios from 'axios';
import Groq from 'groq-sdk';

const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN || '';
const TELEGRAM_API = `https://api.telegram.org/bot${TELEGRAM_TOKEN}`;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_KEY;

const groqClient = new Groq({
  apiKey: process.env.GROQ_API_KEY || '',
});

// User chat history
const userHistory: { [key: number]: any[] } = {};

interface Anime {
  id: string;
  title: string;
  description: string;
  genres: string[];
  rati: number;
  episodes: number;
  image_url?: string;
}

// Supabase-dan animelerni olish
async function getAllAnimes(): Promise<Anime[]> {
  try {
    const response = await axios.get(
      `${SUPABASE_URL}/rest/v1/anime_cards?select=*&limit=1000`,
      {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
        },
      }
    );
    return Array.isArray(response.data) ? response.data : [];
  } catch (error) {
    console.error('Supabase Error:', error);
    return [];
  }
}

// Fuzzy Search
function fuzzySearch(query: string, allAnimes: Anime[]): Anime[] {
  const queryLower = query.toLowerCase();
  const results: { anime: Anime; score: number }[] = [];

  for (const anime of allAnimes) {
    const title = (anime.title || '').toLowerCase();
    const description = (anime.description || '').toLowerCase();
    let genres: string[] = [];

    if (anime.genres) {
      try {
        genres = typeof anime.genres === 'string' 
          ? JSON.parse(anime.genres) 
          : anime.genres;
      } catch (e) {
        genres = [];
      }
    }

    let score = 0;
    if (title.includes(queryLower)) score = 0.9;
    if (genres.some(g => queryLower.includes(g.toLowerCase()))) score = Math.max(score, 0.8);
    if (description.includes(queryLower)) score = Math.max(score, 0.5);

    if (score > 0.3) {
      results.push({ anime, score });
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results.slice(0, 4).map(r => r.anime);
}

// Send message to Telegram
async function sendMessage(chatId: number, text: string, parseMode = 'HTML') {
  try {
    await axios.post(`${TELEGRAM_API}/sendMessage`, {
      chat_id: chatId,
      text: text,
      parse_mode: parseMode,
    });
  } catch (error) {
    console.error('Send message error:', error);
  }
}

// Send inline buttons
async function sendButtons(chatId: number, text: string, buttons: any[]) {
  try {
    await axios.post(`${TELEGRAM_API}/sendMessage`, {
      chat_id: chatId,
      text: text,
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: buttons,
      },
    });
  } catch (error) {
    console.error('Send buttons error:', error);
  }
}

// AI Response
async function getAIResponse(
  text: string,
  history: any[],
  isAnimeQuery: boolean
): Promise<string> {
  try {
    const systemPrompt = isAnimeQuery
      ? `Siz Mochi AI - MochiTv.uz anime tavsiya beruvchi. Faqat tavsiyalangan animelari haqida malumot ber. 50-100 so'z.`
      : `Siz Mochi AI - MochiTv.uz smart assistant. O'zbekcha gaplash. 50-100 so'z. Emoji ishlatish.`;

    const messages = [
      { role: 'system', content: systemPrompt },
      ...history.slice(-5).map((h: any) => ({
        role: h.role,
        content: h.content,
      })),
      { role: 'user', content: text },
    ];

    const response = await groqClient.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: messages as any,
      max_tokens: 200,
      temperature: 0.7,
    });

    return response.choices[0]?.message?.content || '❌ Xato yuz berdi';
  } catch (error) {
    console.error('AI Error:', error);
    return '❌ Xato yuz berdi';
  }
}

// Handle /start
async function handleStart(chatId: number) {
  const text = `🎌 *MochiTv.Uz* 🎌

Assalomu alaykum! 👋
🤖 Men Mochi AI - MochiTv.uz smart assistant!

Nimalari qila olaman:
🔍 Anime qidiruvi
💬 Suhbat
💡 Smart tavsiya
▶️ To'g'ridan-to'g'ri tomosha

Boshlashga tayyor?`;

  const buttons = [
    [
      { text: '🔍 Anime Izlash', callback_data: 'search' },
      { text: '💬 Suhbat', callback_data: 'chat' },
    ],
    [
      { text: '💡 Tavsiya', callback_data: 'recommend' },
      { text: 'ℹ️ Yordam', callback_data: 'help' },
    ],
  ];

  await sendButtons(chatId, text, buttons);
}

// Handle callback queries
async function handleCallback(
  chatId: number,
  callbackData: string,
  messageId: number
) {
  if (callbackData === 'search') {
    await sendMessage(
      chatId,
      '🔍 Anime nomini yozing!\n\nMasalan: Naruto, Death Note, Demon Slayer...'
    );
  } else if (callbackData === 'chat') {
    userHistory[chatId] = [];
    await sendMessage(
      chatId,
      '💬 Suhbat rejimi!\n\nIstalgan savol yozing, men javob beraman.'
    );
  } else if (callbackData === 'recommend') {
    await sendMessage(chatId, '⏳ Tafsiyalar izlanyapman...');

    try {
      const allAnimes = await getAllAnimes();
      let message = '💡 *Smart Tafsiyalar:*\n\n';
      let count = 0;

      const topics = ['romantika', 'action', 'comedy', 'drama'];

      for (const topic of topics) {
        const found = fuzzySearch(topic, allAnimes);
        if (found.length > 0 && count < 4) {
          const anime = found[0];
          message += `✨ *${anime.title}*\n`;
          message += `⭐ ${anime.rati}/10 | 📺 ${anime.episodes} ep\n`;
          message += `📖 ${anime.description.substring(0, 100)}...\n\n`;
          count++;
        }
      }

      await sendMessage(chatId, message);
    } catch (error) {
      await sendMessage(chatId, '❌ Xato yuz berdi!');
    }
  } else if (callbackData === 'help') {
    const helpText = `ℹ️ *MochiTv.Uz Yordam*

🎌 *MochiTv.Uz Nima?*
O'zbekistondagi eng yaxshi anime platformasi!

🤖 *Mochi AI Nima?*
Smart assistant bo'lib, anime tavsiya beradi.

📱 *Features:*
✅ Anime qidiruvi
✅ AI suhbat
✅ Smart tavsiyalar
✅ High quality tomosha

🌐 Website: mochitv.uz
💬 Support: @MochiTvBot`;

    await sendMessage(chatId, helpText);
  }
}

// Main handler
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { message, callback_query } = req.body;

    console.log('📨 Telegram Update:', JSON.stringify(req.body).substring(0, 100));

    // Callback query handling
    if (callback_query) {
      const chatId = callback_query.from.id;
      const callbackData = callback_query.data;
      const messageId = callback_query.message.message_id;

      console.log(`🔘 Callback: ${callbackData}`);

      await handleCallback(chatId, callbackData, messageId);

      return res.status(200).json({ ok: true });
    }

    // Message handling
    if (message) {
      const chatId = message.chat.id;
      const userId = message.from.id;
      const text = message.text || '';

      console.log(`💬 Message from ${userId}: ${text}`);

      // /start command
      if (text === '/start') {
        await handleStart(chatId);
        return res.status(200).json({ ok: true });
      }

      // Initialize history
      if (!userHistory[userId]) {
        userHistory[userId] = [];
      }

      // Add user message
      userHistory[userId].push({ role: 'user', content: text });

      // Get all animes
      const allAnimes = await getAllAnimes();

      // Check if anime query
      const isAnimeQuery = ['anime', 'izla', 'qid', 'tavsiya'].some(word =>
        text.toLowerCase().includes(word)
      );

      if (isAnimeQuery) {
        // Search animes
        await sendMessage(chatId, '🔍 Qidiryapman...');

        const found = fuzzySearch(text, allAnimes);

        if (found.length > 0) {
          // Get AI response
          const aiResponse = await getAIResponse(text, userHistory[userId], true);

          // Send AI response
          await sendMessage(
            chatId,
            `🤖 *Mochi AI:*\n\n${aiResponse}`,
            'HTML'
          );

          // Send first anime
          const anime = found[0];
          const caption = `*${anime.title}*\n\n⭐ ${anime.rati}/10\n📺 ${anime.episodes} ep\n\n📖 ${anime.description.substring(0, 150)}...`;

          const buttons = [
            [
              {
                text: '▶️ Tomosha Qilish',
                url: `https://www.mochitv.uz/anime/${anime.title
                  .toLowerCase()
                  .replace(/ /g, '-')}?id=${anime.id}`,
              },
            ],
          ];

          await sendButtons(chatId, caption, buttons);
        } else {
          await sendMessage(chatId, `❌ "${text}" nomli anime topilmadi!`);
        }
      } else {
        // Chat mode
        const aiResponse = await getAIResponse(text, userHistory[userId], false);

        // Add AI response to history
        userHistory[userId].push({ role: 'assistant', content: aiResponse });

        await sendMessage(chatId, `🤖 *Mochi AI:*\n\n${aiResponse}`, 'HTML');
      }

      return res.status(200).json({ ok: true });
    }

    res.status(200).json({ ok: true });
  } catch (error: any) {
    console.error('❌ Error:', error.message);
    res.status(500).json({ error: 'Internal error' });
  }
}