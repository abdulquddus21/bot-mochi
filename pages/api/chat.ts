// pages/api/chat.ts - YANGI VERSION
import type { NextApiRequest, NextApiResponse } from 'next';
import Groq from 'groq-sdk';

const groqClient = new Groq({
  apiKey: process.env.GROQ_API_KEY || '',
});

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface ResponseData {
  response: string;
  success: boolean;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ResponseData>
) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      response: 'Method not allowed',
      success: false,
    });
  }

  try {
    const { message, history } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({
        response: 'Message required',
        success: false,
      });
    }

    if (!process.env.GROQ_API_KEY) {
      console.error('❌ GROQ_API_KEY missing');
      return res.status(500).json({
        response: '__Server xatosi__',
        success: false,
      });
    }

    const systemPrompt = `Siz Mochi AI - MochiTv.uz smart assistant.

MUHIM QOIDALAR:
1. O'zbekcha gaplash va do'stona bo'lish
2. **Bold text** uchun: **matn**
3. __Qizil text__ uchun: __matn__
4. ~~Yashil text~~ uchun: ~~matn~~
5. Har bir javobda emoji ishlatish
6. Foydalanuvchi so'zlari-ni ESLAB QOLISH
7. Chat history-ni tekshirib, tayyor javob berish
8. 50-150 so'zda javob berish
9. Agar anime haqida bo'lsa, MochiTv.uz-dan tavsiya berish
10. Bazi yerlarda kichik kod yoki table ishlatish mumkin

FORMATLAR:
- **Bold (yellow)**: **muhim so'zlar**
- __Red (qizil)__: __muhim joylar__
- ~~Green (yashil)~~: ~~eslatmalar~~`;

    let messagesForAPI: ChatMessage[] = [];

    if (history && Array.isArray(history)) {
      const validHistory = history.filter(
        (h: any) =>
          h.role && (h.role === 'user' || h.role === 'assistant') && h.content
      );

      messagesForAPI = validHistory.slice(-10).map((h: any) => ({
        role: h.role as 'user' | 'assistant',
        content: h.content,
      }));
    }

    const finalMessages: ChatMessage[] = [
      { role: 'system' as const, content: systemPrompt },
      ...messagesForAPI,
      { role: 'user' as const, content: message },
    ];

    console.log('📨 Chat Request:', message.substring(0, 50));

    const response = await groqClient.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: finalMessages,
      max_tokens: 300,
      temperature: 0.8,
      top_p: 0.95,
    });

    const aiResponse = response.choices[0]?.message?.content || '';

    if (!aiResponse) {
      return res.status(500).json({
        response: '__Javob berilmadi__',
        success: false,
      });
    }

    console.log('✅ Response:', aiResponse.substring(0, 50));

    res.status(200).json({
      response: aiResponse,
      success: true,
    });
  } catch (error: any) {
    console.error('❌ Chat Error:', error.message);

    res.status(500).json({
      response: '__Xato yuz berdi, keyinroq harakat qil!__',
      success: false,
    });
  }
}