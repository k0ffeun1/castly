'use client'

import { useState, useRef, useEffect } from 'react'
import { aiApi } from '@/lib/api'
import { Send, Mic, Camera, Sparkles } from 'lucide-react'
import Image from 'next/image'
import { clsx } from 'clsx'
import { motion, AnimatePresence } from 'framer-motion'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  fishResult?: {
    species: string
    confidence: number
    estimatedWeightGrams?: number
    facts?: string[]
  }
}

const QUICK_PROMPTS = [
  '🌅 Where to fish near me today?',
  '🎣 Best gear for pike?',
  '📋 Regulations for carp in my region?',
  '🌡️ Water is 8°C, what species active?',
]

export default function AIAssistantPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '0',
      role: 'assistant',
      content: "Hey! I'm **Cast**, your AI fishing companion 🎣\n\nI can help you find the best spots nearby, recommend gear, explain techniques, check regulations, and analyze your sessions. What's on your mind?",
      timestamp: new Date(),
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: new Date(),
    }
    setMessages(p => [...p, userMsg])
    setInput('')
    setLoading(true)

    try {
      const history = messages.slice(-10).map(m => ({ role: m.role, content: m.content }))
      const res = await aiApi.assistant([...history, { role: 'user', content: text }])
      const reply: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: res.data.data.content ?? res.data.data,
        timestamp: new Date(),
      }
      setMessages(p => [...p, reply])
    } catch {
      setMessages(p => [...p, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "Sorry, I couldn't connect to the AI service right now. Try again in a moment.",
        timestamp: new Date(),
      }])
    } finally {
      setLoading(false)
    }
  }

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: '📷 [Identifying fish in photo...]',
      timestamp: new Date(),
    }
    setMessages(p => [...p, userMsg])

    try {
      const base64 = await fileToBase64(file)
      const res = await aiApi.identifyFishBase64(base64)
      const result = res.data.data

      const reply: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `**${result.species}** identified! (${Math.round(result.confidence * 100)}% confident)\n\n${result.estimatedWeightGrams ? `Estimated weight: ~${(result.estimatedWeightGrams / 1000).toFixed(1)} kg\n` : ''}${result.facts?.[0] ?? ''}`,
        timestamp: new Date(),
        fishResult: result,
      }
      setMessages(p => [...p, reply])
    } catch {
      setMessages(p => [...p, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "Couldn't identify the fish. Try a clearer photo with good lighting.",
        timestamp: new Date(),
      }])
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      {/* Header */}
      <div className="px-4 py-3 border-b border-teal-900/30 flex items-center gap-3">
        <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-navy-700 rounded-xl flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="font-semibold text-teal-100">Cast AI</h1>
          <p className="text-xs text-teal-500">Your fishing companion</p>
        </div>
        <div className="ml-auto flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
          <span className="text-xs text-teal-500">Online</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto scrollbar-thin px-4 py-4 space-y-4">
        <AnimatePresence>
          {messages.map(msg => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={clsx('flex gap-3', msg.role === 'user' ? 'justify-end' : 'justify-start')}
            >
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 bg-teal-900/60 border border-teal-700/40 rounded-xl flex items-center justify-center flex-shrink-0 mt-1">
                  <span className="text-sm">🎣</span>
                </div>
              )}
              <div
                className={clsx(
                  'max-w-[80%] px-4 py-3 rounded-2xl text-sm leading-relaxed',
                  msg.role === 'user'
                    ? 'bg-teal-700 text-white rounded-tr-sm'
                    : 'glass-card text-teal-100 rounded-tl-sm',
                )}
              >
                <div className="whitespace-pre-wrap">{msg.content}</div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 bg-teal-900/60 border border-teal-700/40 rounded-xl flex items-center justify-center">
              <span className="text-sm">🎣</span>
            </div>
            <div className="glass-card px-4 py-3 rounded-2xl rounded-tl-sm">
              <div className="flex gap-1">
                {[0, 1, 2].map(i => (
                  <div
                    key={i}
                    className="w-2 h-2 rounded-full bg-teal-500 animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick prompts */}
      {messages.length <= 1 && (
        <div className="px-4 pb-2 flex gap-2 overflow-x-auto scrollbar-thin">
          {QUICK_PROMPTS.map(p => (
            <button
              key={p}
              onClick={() => sendMessage(p)}
              className="flex-shrink-0 text-xs bg-navy-800 text-teal-300 border border-teal-900/40 rounded-xl px-3 py-2 hover:bg-navy-700 transition-colors"
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="px-4 pb-4 pt-2 border-t border-teal-900/30">
        <div className="flex gap-2">
          {/* Photo upload */}
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="btn-ghost p-3 text-teal-500 hover:text-teal-300"
          >
            <Camera className="w-5 h-5" />
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handlePhotoUpload}
          />

          {/* Text input */}
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage(input)}
            placeholder="Ask Cast anything..."
            className="input-field flex-1 py-2.5"
          />

          <button
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || loading}
            className="btn-primary p-3"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  )
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve((reader.result as string).split(',')[1]!)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}
