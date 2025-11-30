// pages/api/search.ts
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
  aiResponse: string;
  success: boolean;
  error?: string;
}

// Supabase-dan animelerni olish
async function getAllAnimes(): Promise<Anime[]> {
  try {
    if (!SUPABASE_URL || !SUPABASE_KEY) {
      console.error('❌ Supabase credentials missing');
      return [];
    }

    console.log('🔄 Fetching animes from Supabase...');

    const response = await axios.get(
      `${SUPABASE_URL}/rest/v1/anime_cards?select=*&limit=1000`,
      {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      }
    );

    console.log(`✅ Got ${response.data?.length || 0} animes from Supabase`);
    return Array.isArray(response.data) ? response.data : [];
  } catch (error: any) {
    console.error('❌ Supabase Error:', error.message);
    console.error('Details:', error.response?.data || error.message);
    return [];
  }
}

// Fuzzy search - titles va genres boiycha
function fuzzySearch(query: string, allAnimes: Anime[]): Anime[] {
  try {
    const queryLower = query.toLowerCase().trim();

    if (!queryLower || allAnimes.length === 0) {
      return [];
    }

    console.log(`🔍 Searching for: "${queryLower}" in ${allAnimes.length} animes`);

    const results: { anime: Anime; score: number }[] = [];

    for (const anime of allAnimes) {
      try {
        const title = (anime.title || '').toLowerCase().trim();
        const description = (anime.description || '').toLowerCase().trim();

        // Genres parse qilish
        let genres: string[] = [];
        if (anime.genres) {
          try {
            genres = typeof anime.genres === 'string' 
              ? JSON.parse(anime.genres) 
              : anime.genres;
          } catch (e) {
            genres = anime.genres ? [anime.genres] : [];
          }
        }

        const genresLower = genres.map((g: string) => 
          typeof g === 'string' ? g.toLowerCase() : ''
        );

        // Matching logic
        let score = 0;

        // Title match
        if (title === queryLower) {
          score = 1.0; // Exact match
        } else if (title.includes(queryLower)) {
          score = 0.9; // Partial match
        } else if (queryLower.includes(title)) {
          score = 0.8; // Query includes title
        }

        // Genre match
        for (const genre of genresLower) {
          if (queryLower.includes(genre) || genre.includes(queryLower)) {
            score = Math.max(score, 0.7);
            break;
          }
        }

        // Description match
        if (description.includes(queryLower)) {
          score = Math.max(score, 0.5);
        }

        if (score > 0.3) {
          results.push({ anime, score });
        }
      } catch (e) {
        console.error(`Error processing anime: ${anime.title}`, e);
        continue;
      }
    }

    // Sorting by score
    results.sort((a, b) => b.score - a.score);

    console.log(`✅ Found ${results.length} results`);

    return results.slice(0, 5).map((r) => r.anime);
  } catch (error: any) {
    console.error('Search Error:', error.message);
    return [];
  }
}

// AI response olish
async function getMochiResponse(
  query: string,
  animes: Anime[]
): Promise<string> {
  try {
    if (!animes || animes.length === 0) {
      return `❌ **'${query}' nomli anime topilmadi.** Boshqa nom yozing!`;
    }

    const animeDetails = animes
      .slice(0, 3)
      .map((a) => {
        let genres = 'N/A';
        try {
          const parsed = typeof a.genres === 'string' 
            ? JSON.parse(a.genres) 
            : a.genres;
          genres = Array.isArray(parsed) ? parsed.slice(0, 2).join(', ') : 'N/A';
        } catch (e) {
          genres = a.genres || 'N/A';
        }

        return `• **${a.title}** | Janr: ${genres} | ⭐${a.rati || 'N/A'} | ${a.episodes || 'N/A'} ep`;
      })
      .join('\n');

    const prompt = `Siz Mochi AI - MochiTv.uz smart assistant.

Foydalanuvchi "${query}" deb izlayapti.

MochiTv.uz-da BOR O'XSHASH ANIMELER:
${animeDetails}

QOIDALAR:
1. FAQAT YUQORIDAGI ANIMELERDAN BIR-IKKI TA TANLANG
2. Nima uchun yaxshi ekanligini ayt
3. 80-120 so'zda javob ber
4. Ba'zi so'zlarni **bold** qiling
5. O'zbekcha va do'stona yoz`;

    console.log('🤖 Requesting AI response...');

    const response = await groqClient.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 250,
      temperature: 0.7,
    });

    const aiResponse = response.choices[0]?.message?.content || '';

    console.log('✅ AI Response received');

    return aiResponse || 'Anime tavsiyasi';
  } catch (error: any) {
    console.error('❌ AI Error:', error.message);
    return '🤖 **Xato yuz berdi, keyinroq harakat qil!**';
  }
}

// Main handler
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ResponseData>
) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader(
    'Access-Control-Allow-Methods',
    'GET,OPTIONS,PATCH,DELETE,POST,PUT'
  );
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({
      animes: [],
      aiResponse: 'Method not allowed',
      success: false,
      error: 'Only POST allowed',
    });
  }

  try {
    const { query } = req.body;

    console.log('\n📨 Search API Request');
    console.log(`   Query: "${query}"`);

    if (!query || typeof query !== 'string') {
      return res.status(400).json({
        animes: [],
        aiResponse: 'Query required',
        success: false,
        error: 'Query string required',
      });
    }

    // Animelerni olish
    const allAnimes = await getAllAnimes();

    if (allAnimes.length === 0) {
      console.warn('⚠️ No animes found in database');
      return res.status(200).json({
        animes: [],
        aiResponse: '❌ Database bo\'sh yoki API xatosi. Keyinroq harakat qil!',
        success: false,
        error: 'No animes in database',
      });
    }

    // Qidirish
    const foundAnimes = fuzzySearch(query, allAnimes);

    console.log(`📺 Found ${foundAnimes.length} matching animes`);

    // AI response
    const aiResponse = await getMochiResponse(query, foundAnimes);

    console.log('✅ Search completed successfully\n');

    res.status(200).json({
      animes: foundAnimes,
      aiResponse,
      success: true,
    });
  } catch (error: any) {
    console.error('❌ Search API Error:', error);
    console.error('Stack:', error.stack);

    res.status(500).json({
      animes: [],
      aiResponse: '🤖 **Server xatosi! Keyinroq harakat qil!**',
      success: false,
      error: error.message || 'Unknown error',
    });
  }
}