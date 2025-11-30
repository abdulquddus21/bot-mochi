// pages/api/recommendations.ts - YANGI VERSION
import type { NextApiRequest, NextApiResponse } from 'next';
import axios from 'axios';
import Groq from 'groq-sdk';

const groqClient = new Groq({
  apiKey: process.env.GROQ_API_KEY || '',
});

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_KEY;

interface Anime {
  id: string;
  title: string;
  genres: string;
  description: string;
  rati: number;
  episodes: number;
  image_url?: string;
}

interface ResponseData {
  animes: Anime[];
  message: string;
  success: boolean;
}

async function getAllAnimes(): Promise<Anime[]> {
  try {
    if (!SUPABASE_URL || !SUPABASE_KEY) {
      return [];
    }

    const response = await axios.get(
      `${SUPABASE_URL}/rest/v1/anime_cards?select=*&limit=1000`,
      {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
        },
        timeout: 10000,
      }
    );

    return Array.isArray(response.data) ? response.data : [];
  } catch (error: any) {
    console.error('❌ Supabase Error:', error.message);
    return [];
  }
}

function fuzzySearch(query: string, allAnimes: Anime[]): Anime[] {
  try {
    const queryLower = query.toLowerCase().trim();

    if (!queryLower || allAnimes.length === 0) {
      return [];
    }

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

      const genresLower = genres.map((g: string) => 
        typeof g === 'string' ? g.toLowerCase() : ''
      );

      let score = 0;

      if (title.includes(queryLower)) {
        score = 0.9;
      }

      for (const genre of genresLower) {
        if (queryLower.includes(genre) || genre.includes(queryLower)) {
          score = Math.max(score, 0.8);
        }
      }

      if (description.includes(queryLower)) {
        score = Math.max(score, 0.5);
      }

      if (score > 0.3) {
        results.push({ anime, score });
      }
    }

    results.sort((a, b) => b.score - a.score);
    return results.slice(0, 4).map((r) => r.anime);
  } catch (error: any) {
    console.error('Search Error:', error.message);
    return [];
  }
}

async function getMochiRecommendation(
  query: string,
  anime: Anime,
  index: number
): Promise<string> {
  try {
    const prompt = `Siz Mochi AI.

Tafsiya #${index}: **${anime.title}**
Foydalanuvchi qidirdi: "${query}"

QOIDALAR:
1. Nima uchun yaxshi ayt (30-50 so'z)
2. Emoji ishlatish
3. **Bold**, __qizil__, ~~yashil~~ ranglarni ishlatish
4. Chiroyli va qiziqarli yozish`;

    const response = await groqClient.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 150,
      temperature: 0.9,
    });

    return response.choices[0]?.message?.content || '✨ Yaxshi anime!';
  } catch (error: any) {
    console.error('AI Error:', error.message);
    return '✨ Yaxshi anime!';
  }
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ResponseData>
) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'GET') {
    return res.status(405).json({
      animes: [],
      message: 'Method not allowed',
      success: false,
    });
  }

  try {
    console.log('📨 Recommendations Request');

    const allAnimes = await getAllAnimes();

    if (allAnimes.length === 0) {
      return res.status(200).json({
        animes: [],
        message: '__Database bo\'sh__',
        success: false,
      });
    }

    // 4 ta TURLI TAVSIYA
    const recTopics = [
      { query: 'romantika', emoji: '❤️', title: 'Romantika' },
      { query: 'action', emoji: '⚔️', title: 'Action' },
      { query: 'comedy', emoji: '😂', title: 'Komediya' },
      { query: 'drama', emoji: '🎭', title: 'Drama' },
    ];

    const recommendedAnimes: Anime[] = [];
    let fullMessage = '💡 **Mochi AI Smart Tafsiyalar:**\n\n';

    for (let i = 0; i < recTopics.length; i++) {
      const topic = recTopics[i];
      try {
        const foundAnimes = fuzzySearch(topic.query, allAnimes);

        if (foundAnimes.length > 0) {
          const anime = foundAnimes[0];
          const aiRecommendation = await getMochiRecommendation(
            topic.query,
            anime,
            i + 1
          );

          recommendedAnimes.push(anime);
          fullMessage += `${topic.emoji} **${topic.title}:**\n`;
          fullMessage += `**${anime.title}**\n`;
          fullMessage += `${aiRecommendation}\n\n`;

          console.log(`✅ ${topic.title}: ${anime.title}`);
        }
      } catch (e) {
        console.error(`Error: ${topic.title}`, e);
      }
    }

    if (recommendedAnimes.length === 0) {
      return res.status(200).json({
        animes: [],
        message: '__Tafsiyalar topilmadi__',
        success: false,
      });
    }

    fullMessage += '\n~~Har safar tafsiyalarni yangilab beraman!~~';

    console.log(`✅ Tugadi: ${recommendedAnimes.length} animes`);

    res.status(200).json({
      animes: recommendedAnimes,
      message: fullMessage,
      success: true,
    });
  } catch (error: any) {
    console.error('❌ Recommendations Error:', error);

    res.status(500).json({
      animes: [],
      message: '__Server xatosi!__',
      success: false,
    });
  }
}