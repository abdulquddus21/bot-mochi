// pages/index.tsx - YANGI VERSION
import React, { useState, useEffect } from 'react';
import Head from 'next/head';
import Image from 'next/image';
import axios from 'axios';

interface Anime {
  id: string;
  title: string;
  description: string;
  genres: string[];
  rati: number;
  episodes: number;
  image_url?: string;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function Home() {
  const [userMode, setUserMode] = useState<'menu' | 'search' | 'chat' | 'recommend' | 'help' | null>('menu');
  const [searchQuery, setSearchQuery] = useState('');
  const [animes, setAnimes] = useState<Anime[]>([]);
  const [loading, setLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState('');
  const [chatHistory, setChatHistory] = useState<Message[]>([]);
  const [userName, setUserName] = useState('Foydalanuvchi');
  const [chatInput, setChatInput] = useState('');

  useEffect(() => {
    const name = localStorage.getItem('userName') || 'Foydalanuvchi';
    setUserName(name);
  }, []);

  const searchAnimes = async (query: string) => {
    if (!query.trim()) return;
    setLoading(true);
    try {
      const response = await axios.post('/api/search', { query });
      setAnimes(response.data.animes);
      setAiResponse(response.data.aiResponse);
    } catch (error) {
      console.error('Search error:', error);
      setAiResponse('❌ **Xato yuz berdi!**');
    } finally {
      setLoading(false);
    }
  };

  const handleChat = async (message: string) => {
    if (!message.trim()) return;
    
    setLoading(true);
    const newHistory: Message[] = [...chatHistory, { role: 'user', content: message }];
    setChatHistory(newHistory);
    setChatInput('');

    try {
      const response = await axios.post('/api/chat', {
        message,
        history: newHistory,
      });

      setChatHistory([
        ...newHistory,
        { role: 'assistant', content: response.data.response },
      ]);
    } catch (error) {
      console.error('Chat error:', error);
      setChatHistory([
        ...newHistory,
        { role: 'assistant', content: '❌ **Xato yuz berdi!**' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const getRecommendations = async () => {
    setLoading(true);
    try {
      const response = await axios.get('/api/recommendations');
      setAnimes(response.data.animes);
      setAiResponse(response.data.message);
    } catch (error) {
      console.error('Recommendations error:', error);
      setAiResponse('❌ **Xato yuz berdi!**');
    } finally {
      setLoading(false);
    }
  };

  const renderFormattedText = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~)/g);
    return (
      <span>
        {parts.map((part, idx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <span key={idx} className="font-bold text-yellow-300">
                {part.slice(2, -2)}
              </span>
            );
          }
          if (part.startsWith('__') && part.endsWith('__')) {
            return (
              <span key={idx} className="font-bold text-red-400">
                {part.slice(2, -2)}
              </span>
            );
          }
          if (part.startsWith('~~') && part.endsWith('~~')) {
            return (
              <span key={idx} className="text-green-400 font-semibold">
                {part.slice(2, -2)}
              </span>
            );
          }
          return <span key={idx}>{part}</span>;
        })}
      </span>
    );
  };

  return (
    <>
      <Head>
        <title>MochiTv Bot - Anime Tavsiya</title>
        <meta name="description" content="MochiTv Anime Bot" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <main className="min-h-screen bg-gradient-to-br from-purple-900 via-black to-purple-900 text-white">
        {/* MENU */}
        {userMode === 'menu' && (
          <div className="flex items-center justify-center min-h-screen p-4">
            <div className="text-center max-w-2xl w-full">
              <h1 className="text-5xl md:text-6xl font-bold mb-4 animate-pulse">MochiTv.Uz</h1>
              <p className="text-purple-300 text-lg md:text-xl mb-8">
                Assalomu alaykum, {userName}! 👋
              </p>
              <p className="text-gray-300 mb-12 text-base md:text-lg">
                🤖 Men Mochi AI - MochiTv.uz smart assistant!
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
                <button
                  onClick={() => setUserMode('search')}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 md:py-4 px-4 md:px-6 rounded-lg transition transform hover:scale-105 active:scale-95"
                >
                  🔍 Anime Izlash
                </button>
                <button
                  onClick={() => { setUserMode('chat'); setChatHistory([]); }}
                  className="bg-green-600 hover:bg-green-700 text-white font-bold py-3 md:py-4 px-4 md:px-6 rounded-lg transition transform hover:scale-105 active:scale-95"
                >
                  💬 Suhbat
                </button>
                <button
                  onClick={() => setUserMode('recommend')}
                  className="bg-yellow-600 hover:bg-yellow-700 text-white font-bold py-3 md:py-4 px-4 md:px-6 rounded-lg transition transform hover:scale-105 active:scale-95"
                >
                  💡 Tavsiya
                </button>
                <button
                  onClick={() => setUserMode('help')}
                  className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 md:py-4 px-4 md:px-6 rounded-lg transition transform hover:scale-105 active:scale-95"
                >
                  ℹ️ Yordam
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SEARCH */}
        {userMode === 'search' && (
          <div className="min-h-screen p-4 md:p-8">
            <div className="max-w-6xl mx-auto">
              <button
                onClick={() => setUserMode('menu')}
                className="mb-6 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition"
              >
                ← Menuga qaytish
              </button>

              <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">🔍 Anime Izlash</h2>

              <div className="flex gap-2 mb-8">
                <input
                  type="text"
                  placeholder="Anime nomini yozing..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') searchAnimes(searchQuery);
                  }}
                  className="flex-1 px-4 py-3 rounded-lg bg-gray-800 text-white border border-purple-500 focus:outline-none focus:border-purple-300 text-sm md:text-base"
                />
                <button
                  onClick={() => searchAnimes(searchQuery)}
                  disabled={loading}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 md:px-6 py-3 rounded-lg disabled:opacity-50 transition text-lg md:text-xl"
                >
                  {loading ? '⏳' : '🔍'}
                </button>
              </div>

              {aiResponse && (
                <div className="bg-purple-900 border border-purple-500 rounded-lg p-6 mb-8">
                  <p className="text-white text-sm md:text-base leading-relaxed">
                    {renderFormattedText(aiResponse)}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {animes.slice(0, 6).map((anime) => (
                  <div
                    key={anime.id}
                    className="bg-gray-900 border border-purple-500 rounded-lg overflow-hidden hover:border-purple-300 transition transform hover:scale-105"
                  >
                    {anime.image_url && (
                      <div className="relative w-full h-48 md:h-56 bg-gray-800">
                        <Image
                          src={anime.image_url}
                          alt={anime.title}
                          layout="fill"
                          objectFit="cover"
                        />
                      </div>
                    )}
                    <div className="p-4">
                      <h3 className="text-lg md:text-xl font-bold text-white mb-2 line-clamp-2">{anime.title}</h3>
                      <p className="text-gray-300 text-xs md:text-sm mb-4 line-clamp-2">
                        {anime.description}
                      </p>
                      <div className="flex justify-between text-xs md:text-sm mb-3">
                        <span className="text-yellow-400">⭐ {anime.rati}/10</span>
                        <span className="text-cyan-400">📺 {anime.episodes} ep</span>
                      </div>
                      <div className="flex flex-wrap gap-2 mb-4">
                        {anime.genres?.slice(0, 3).map((genre) => (
                          <span
                            key={genre}
                            className="bg-purple-600 text-white text-xs px-2 py-1 rounded"
                          >
                            {genre}
                          </span>
                        ))}
                      </div>
                      <a
                        href={`https://www.mochitv.uz/anime/${anime.title.toLowerCase().replace(/ /g, '-')}?id=${anime.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block w-full bg-blue-600 hover:bg-blue-700 text-white text-center py-2 rounded text-sm md:text-base transition"
                      >
                        ▶️ Tomosha Qilish
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* CHAT */}
        {userMode === 'chat' && (
          <div className="min-h-screen p-4 md:p-8 flex flex-col">
            <div className="max-w-3xl mx-auto w-full flex flex-col h-full">
              <button
                onClick={() => {
                  setUserMode('menu');
                  setChatHistory([]);
                }}
                className="mb-6 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition w-fit"
              >
                ← Menuga qaytish
              </button>

              <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">💬 Suhbat</h2>

              <div className="bg-gray-900 rounded-lg p-4 md:p-6 mb-6 flex-1 overflow-y-auto border border-purple-500 max-h-[400px] md:max-h-[500px]">
                {chatHistory.length === 0 ? (
                  <p className="text-gray-400 text-center text-sm md:text-base">Suhbat boshlashga tayyor...</p>
                ) : (
                  chatHistory.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`mb-4 flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <span
                        className={`inline-block px-4 py-2 md:py-3 rounded-lg max-w-xs md:max-w-md text-sm md:text-base ${
                          msg.role === 'user'
                            ? 'bg-blue-600 text-white'
                            : 'bg-purple-600 text-white'
                        }`}
                      >
                        {renderFormattedText(msg.content)}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Savol yozing..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') handleChat(chatInput);
                  }}
                  className="flex-1 px-4 py-3 rounded-lg bg-gray-800 text-white border border-purple-500 focus:outline-none focus:border-purple-300 text-sm md:text-base"
                />
                <button
                  onClick={() => handleChat(chatInput)}
                  disabled={loading}
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-3 rounded-lg disabled:opacity-50 transition text-lg md:text-xl"
                >
                  {loading ? '⏳' : '➤'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* RECOMMEND */}
        {userMode === 'recommend' && (
          <div className="min-h-screen p-4 md:p-8">
            <div className="max-w-6xl mx-auto">
              <button
                onClick={() => setUserMode('menu')}
                className="mb-6 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition"
              >
                ← Menuga qaytish
              </button>

              <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">💡 Smart Tavsiya</h2>

              <button
                onClick={getRecommendations}
                disabled={loading}
                className="bg-yellow-600 hover:bg-yellow-700 text-white font-bold py-3 md:py-4 px-6 md:px-8 rounded-lg mb-8 disabled:opacity-50 transition transform hover:scale-105 active:scale-95 text-base md:text-lg"
              >
                {loading ? '🤖 Tavsiya izlanyapman...' : '🎲 Tavsiya Olish'}
              </button>

              {aiResponse && (
                <div className="bg-purple-900 border border-purple-500 rounded-lg p-4 md:p-6 mb-8">
                  <p className="text-white text-sm md:text-base leading-relaxed">
                    {renderFormattedText(aiResponse)}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                {animes.slice(0, 4).map((anime) => (
                  <div
                    key={anime.id}
                    className="bg-gray-900 border border-purple-500 rounded-lg overflow-hidden hover:border-purple-300 transition transform hover:scale-105"
                  >
                    {anime.image_url && (
                      <div className="relative w-full h-40 md:h-48 bg-gray-800">
                        <Image
                          src={anime.image_url}
                          alt={anime.title}
                          layout="fill"
                          objectFit="cover"
                        />
                      </div>
                    )}
                    <div className="p-3 md:p-4">
                      <h3 className="text-base md:text-lg font-bold text-white mb-3 line-clamp-2">{anime.title}</h3>
                      <a
                        href={`https://www.mochitv.uz/anime/${anime.title.toLowerCase().replace(/ /g, '-')}?id=${anime.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block w-full bg-blue-600 hover:bg-blue-700 text-white text-center py-2 rounded text-sm transition"
                      >
                        ▶️ Tomosha
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* HELP */}
        {userMode === 'help' && (
          <div className="min-h-screen p-4 md:p-8">
            <div className="max-w-4xl mx-auto">
              <button
                onClick={() => setUserMode('menu')}
                className="mb-6 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition"
              >
                ← Menuga qaytish
              </button>

              <h2 className="text-3xl md:text-4xl font-bold text-white mb-8">ℹ️ MochiTv.Uz Haqida</h2>

              <div className="space-y-6">
                <div className="bg-gray-900 border border-purple-500 rounded-lg p-6">
                  <h3 className="text-xl md:text-2xl font-bold text-yellow-300 mb-4">🎌 MochiTv.Uz Nima?</h3>
                  <p className="text-gray-300 text-sm md:text-base leading-relaxed">
                    MochiTv.Uz - O&apos;zbekistondagi eng yaxshi anime platformasi! Bu yerda siz 1000+ animeni topaolasiz, 
                    high quality-da tomosha qila olasiz va boshqalar bilan share qila olasiz.
                  </p>
                </div>

                <div className="bg-gray-900 border border-purple-500 rounded-lg p-6">
                  <h3 className="text-xl md:text-2xl font-bold text-cyan-300 mb-4">🤖 Mochi AI Nima?</h3>
                  <p className="text-gray-300 text-sm md:text-base leading-relaxed">
                    Mochi AI - smart assistant bo&apos;lib, anime qidirish, tavsiya olish va suhbatlashishda yordam beradi. 
                    AI texnologiyasi bilan powered, har doim yangi va savollarga javob berishga tayyor!
                  </p>
                </div>

                <div className="bg-gray-900 border border-purple-500 rounded-lg p-6">
                  <h3 className="text-xl md:text-2xl font-bold text-green-300 mb-4">📱 Features</h3>
                  <ul className="text-gray-300 text-sm md:text-base space-y-2">
                    <li>✅ 🔍 Smart anime search</li>
                    <li>✅ 💬 Chat mode</li>
                    <li>✅ 💡 Smart recommendations</li>
                    <li>✅ 📱 Mobile responsive</li>
                    <li>✅ 🎨 Colorful UI</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </>
  );
}