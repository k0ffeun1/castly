'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Camera, Scan, Scale, Ruler, MapPin, Upload, X, CheckCircle2 } from 'lucide-react'
import { aiApi, catchApi, sessionApi, uploadApi } from '@/lib/api'
import { toast } from 'sonner'
import Image from 'next/image'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'

const schema = z.object({
  speciesName: z.string().min(1, 'Species required'),
  weightGrams: z.string().optional(),
  lengthMm: z.string().optional(),
  lureName: z.string().optional(),
  technique: z.string().optional(),
  visibility: z.enum(['private', 'friends', 'club', 'public']).default('private'),
  wasReleased: z.boolean().default(false),
  caption: z.string().max(500).optional(),
})

type FormData = z.infer<typeof schema>

export default function NewCatchPage() {
  const router = useRouter()
  const [photos, setPhotos] = useState<{ file: File; url: string; publicUrl?: string }[]>([])
  const [aiResult, setAiResult] = useState<any>(null)
  const [identifying, setIdentifying] = useState(false)
  const [saving, setSaving] = useState(false)

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { visibility: 'private', wasReleased: false },
  })

  const visibility = watch('visibility')

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'image/*': ['.jpg', '.jpeg', '.png', '.webp'] },
    maxFiles: 10,
    onDrop: async (files) => {
      const newPhotos = files.map(f => ({ file: f, url: URL.createObjectURL(f) }))
      setPhotos(p => [...p, ...newPhotos])

      // Auto-identify from first photo
      if (newPhotos[0] && !aiResult) {
        await identifyFish(newPhotos[0].file)
      }
    },
  })

  const identifyFish = async (file: File) => {
    setIdentifying(true)
    try {
      const base64 = await fileToBase64(file)
      const res = await aiApi.identifyFishBase64(base64)
      const result = res.data.data
      setAiResult(result)
      setValue('speciesName', result.species)
      if (result.estimatedWeightGrams) {
        setValue('weightGrams', result.estimatedWeightGrams.toString())
      }
      toast.success(`🤖 AI: ${result.species} (${Math.round(result.confidence * 100)}% confident)`)
    } catch {
      toast.error('Could not identify fish')
    } finally {
      setIdentifying(false)
    }
  }

  const onSubmit = async (data: FormData) => {
    setSaving(true)
    try {
      // Start session if none exists
      const sessionRes = await sessionApi.start({
        startedAt: new Date().toISOString(),
        visibility: data.visibility,
      })
      const sessionId = sessionRes.data.data.id

      // Upload photos
      let photoUrls: string[] = []
      if (photos.length > 0) {
        const presigns = await uploadApi.presignMultiple(
          photos.map(p => ({ filename: p.file.name, contentType: p.file.type })),
          'catches',
        )
        photoUrls = presigns.data.data.map((r: any) => r.publicUrl)
        // In real app: upload to S3 using presignedUrl
      }

      await catchApi.create({
        sessionId,
        speciesName: data.speciesName,
        weightGrams: data.weightGrams ? parseInt(data.weightGrams) : undefined,
        lengthMm: data.lengthMm ? parseInt(data.lengthMm) : undefined,
        photoUrls,
        lureName: data.lureName,
        technique: data.technique,
        visibility: data.visibility,
        wasReleased: data.wasReleased,
        caption: data.caption,
        caughtAt: new Date().toISOString(),
        aiSpeciesConfidence: aiResult?.confidence,
        aiIdentified: !!aiResult,
      })

      toast.success('🎣 Catch logged!')
      router.push('/app/feed')
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? 'Failed to log catch')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="px-4 py-4 pb-8 space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => router.back()} className="btn-ghost p-2">
          <X className="w-5 h-5" />
        </button>
        <h1 className="font-display text-xl font-bold text-teal-100">Log Catch</h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* Photo upload */}
        <div>
          {photos.length === 0 ? (
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-colors ${
                isDragActive ? 'border-teal-400 bg-teal-900/20' : 'border-teal-900/50 hover:border-teal-700'
              }`}
            >
              <input {...getInputProps()} />
              <Camera className="w-10 h-10 text-teal-600 mx-auto mb-3" />
              <p className="text-teal-400 font-medium">Add photos</p>
              <p className="text-teal-600 text-sm mt-1">Tap or drag · AI will identify the fish 🤖</p>
            </div>
          ) : (
            <div className="relative">
              <div className="flex gap-2 overflow-x-auto scrollbar-thin">
                {photos.map((p, i) => (
                  <div key={i} className="relative flex-shrink-0 w-24 h-24 rounded-xl overflow-hidden">
                    <Image src={p.url} alt="catch" fill className="object-cover" />
                    <button
                      type="button"
                      onClick={() => setPhotos(prev => prev.filter((_, idx) => idx !== i))}
                      className="absolute top-1 right-1 bg-black/60 rounded-full p-0.5"
                    >
                      <X className="w-3 h-3 text-white" />
                    </button>
                  </div>
                ))}
                <div
                  {...getRootProps()}
                  className="flex-shrink-0 w-24 h-24 border-2 border-dashed border-teal-900/50 rounded-xl flex items-center justify-center cursor-pointer hover:border-teal-700"
                >
                  <input {...getInputProps()} />
                  <Upload className="w-6 h-6 text-teal-600" />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* AI identification result */}
        <AnimatePresence>
          {identifying && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-4 flex items-center gap-3">
              <div className="flex gap-1">
                {[0, 1, 2].map(i => (
                  <div key={i} className="w-2 h-2 rounded-full bg-teal-400 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
              <span className="text-sm text-teal-400">AI identifying fish...</span>
            </motion.div>
          )}
          {aiResult && !identifying && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-4 border border-teal-700/30">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle2 className="w-4 h-4 text-teal-400" />
                <span className="text-sm font-semibold text-teal-300">AI Identified</span>
                <span className="text-xs text-teal-500">{Math.round(aiResult.confidence * 100)}% confident</span>
              </div>
              <p className="text-teal-100 font-medium">{aiResult.species}</p>
              {aiResult.facts?.[0] && (
                <p className="text-xs text-teal-500 mt-1 italic">{aiResult.facts[0]}</p>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Species */}
        <div>
          <label className="text-sm text-teal-300 mb-1.5 block">Species *</label>
          <input
            {...register('speciesName')}
            placeholder="Pike"
            className="input-field"
          />
          {errors.speciesName && <p className="text-red-400 text-xs mt-1">{errors.speciesName.message}</p>}
        </div>

        {/* Weight & Length */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm text-teal-300 mb-1.5 flex items-center gap-1">
              <Scale className="w-3.5 h-3.5" /> Weight (g)
            </label>
            <input {...register('weightGrams')} type="number" placeholder="2400" className="input-field" />
          </div>
          <div>
            <label className="text-sm text-teal-300 mb-1.5 flex items-center gap-1">
              <Ruler className="w-3.5 h-3.5" /> Length (mm)
            </label>
            <input {...register('lengthMm')} type="number" placeholder="680" className="input-field" />
          </div>
        </div>

        {/* Gear */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm text-teal-300 mb-1.5 block">Lure / Bait</label>
            <input {...register('lureName')} placeholder="Rapala X-Rap" className="input-field" />
          </div>
          <div>
            <label className="text-sm text-teal-300 mb-1.5 block">Technique</label>
            <input {...register('technique')} placeholder="Jigging" className="input-field" />
          </div>
        </div>

        {/* Caption */}
        <div>
          <label className="text-sm text-teal-300 mb-1.5 block">Caption</label>
          <textarea
            {...register('caption')}
            placeholder="Tell the story..."
            rows={3}
            className="input-field resize-none"
          />
        </div>

        {/* Visibility */}
        <div>
          <label className="text-sm text-teal-300 mb-2 block">Privacy</label>
          <div className="grid grid-cols-4 gap-2">
            {(['private', 'friends', 'club', 'public'] as const).map(v => (
              <button
                key={v}
                type="button"
                onClick={() => setValue('visibility', v)}
                className={`py-2 px-2 rounded-xl text-xs font-medium transition-all border ${
                  visibility === v
                    ? 'bg-teal-700 border-teal-600 text-white'
                    : 'bg-navy-800 border-navy-600 text-teal-500'
                }`}
              >
                {v === 'private' ? '🔒' : v === 'friends' ? '👥' : v === 'club' ? '🤝' : '🌍'} {v}
              </button>
            ))}
          </div>
        </div>

        {/* C&R toggle */}
        <div className="flex items-center justify-between glass-card p-3">
          <div>
            <p className="text-sm text-teal-200">Catch & Release</p>
            <p className="text-xs text-teal-500">Fish was released back ♻️</p>
          </div>
          <input type="checkbox" {...register('wasReleased')} className="w-5 h-5 accent-teal-500" />
        </div>

        <button type="submit" disabled={saving} className="btn-primary w-full py-4 text-base">
          {saving ? 'Logging...' : '🎣 Log Catch'}
        </button>
      </form>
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
