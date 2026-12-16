'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { Star, Quote, Volume2, VolumeX } from 'lucide-react'

interface TextTestimonial {
  id: string
  client_name: string
  company_name: string | null
  project_name: string | null
  testimonial: string
  avatar_url: string | null
  rating: number | null
  country: string | null
  visible: boolean
  order_index: number
}

interface VideoTestimonial {
  id: string
  client_name: string
  company_name: string | null
  project_name: string | null
  video_url: string
  thumbnail_url: string | null
  country: string | null
  visible: boolean
  order_index: number
}

function isYouTube(url: string) {
  return url.includes('youtube.com') || url.includes('youtu.be')
}
function isVimeo(url: string) {
  return url.includes('vimeo.com')
}
function isDirectVideo(url: string) {
  return !isYouTube(url) && !isVimeo(url)
}
function isPortrait(url: string) {
  return url.includes('/shorts/') || url.includes('portrait') || url.includes('vertical')
}

function getYouTubeId(url: string): string | null {
  const patterns = [
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
  ]
  for (const re of patterns) {
    const m = url.match(re)
    if (m) return m[1]
  }
  return null
}

function getVimeoId(url: string): string | null {
  const m = url.match(/vimeo\.com\/(\d+)/)
  return m ? m[1] : null
}

function getEmbedUrl(url: string, muted: boolean): string {
  const ytId = getYouTubeId(url)
  if (ytId) {
    return `https://www.youtube.com/embed/${ytId}?autoplay=1&mute=${muted ? 1 : 0}&loop=1&playlist=${ytId}&playsinline=1&rel=0&modestbranding=1`
  }
  const vimeoId = getVimeoId(url)
  if (vimeoId) {
    return `https://player.vimeo.com/video/${vimeoId}?autoplay=1&muted=${muted ? 1 : 0}&loop=1&background=0`
  }
  return url
}

function VideoCard({ testimonial }: { testimonial: VideoTestimonial }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [muted, setMuted] = useState(true)
  const portrait = isPortrait(testimonial.video_url)
  const direct = isDirectVideo(testimonial.video_url)

  const toggleMute = () => {
    if (direct && videoRef.current) {
      videoRef.current.muted = !videoRef.current.muted
      setMuted(videoRef.current.muted)
    } else {
      setMuted(prev => !prev)
    }
  }

  return (
    <div className="group relative bg-theme-deep border border-theme-line rounded-2xl overflow-hidden hover:border-theme-accent/50 transition-all duration-300 flex flex-col shadow-xl shadow-black/40">
      <div className={`relative w-full bg-black ${portrait ? 'aspect-[9/16]' : 'aspect-video'}`}>
        {direct ? (
          <video
            ref={videoRef}
            src={testimonial.video_url}
            poster={testimonial.thumbnail_url || undefined}
            autoPlay
            muted
            loop
            playsInline
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <iframe
            key={`${testimonial.id}-${muted}`}
            src={getEmbedUrl(testimonial.video_url, muted)}
            className="absolute inset-0 w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        )}

        {/* Mute toggle */}
        <button
          onClick={toggleMute}
          className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-black/70 hover:bg-black flex items-center justify-center transition-all border border-white/10 backdrop-blur-sm"
          title={muted ? 'Unmute' : 'Mute'}
        >
          {muted
            ? <VolumeX className="w-4 h-4 text-white" />
            : <Volume2 className="w-4 h-4 text-white" />
          }
        </button>
      </div>

      <div className="px-4 py-3 flex items-center gap-3 border-t border-theme-line">
        <div className="w-8 h-8 rounded-full bg-theme-accent/20 border border-theme-accent/30 flex items-center justify-center text-xs font-bold text-theme-accent flex-shrink-0">
          {testimonial.client_name.charAt(0)}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white truncate">{testimonial.client_name}</p>
          {(testimonial.company_name || testimonial.country) && (
            <p className="text-xs text-theme-accent truncate">
              {testimonial.company_name || ''}
              {testimonial.company_name && testimonial.country ? ' · ' : ''}
              {testimonial.country || ''}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

export default function TestimonialsShowcase() {
  const [textTestimonials, setTextTestimonials] = useState<TextTestimonial[]>([])
  const [videoTestimonials, setVideoTestimonials] = useState<VideoTestimonial[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchTestimonials = async () => {
      try {
        const [textRes, videoRes] = await Promise.all([
          fetch('/api/testimonials/text'),
          fetch('/api/testimonials/video'),
        ])
        const textData = await textRes.json()
        const videoData = await videoRes.json()
        setTextTestimonials(textData.filter((t: TextTestimonial) => t.visible))
        setVideoTestimonials(videoData.filter((v: VideoTestimonial) => v.visible))
      } catch {
        // no-op
      } finally {
        setLoading(false)
      }
    }
    fetchTestimonials()
  }, [])

  if (loading || (textTestimonials.length === 0 && videoTestimonials.length === 0)) {
    return null
  }

  const portraitVideos = videoTestimonials.filter(v => isPortrait(v.video_url))
  const landscapeVideos = videoTestimonials.filter(v => !isPortrait(v.video_url))

  return (
    <section id="testimonials" className="w-full py-20 lg:py-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Section Header */}
        <div className="text-center mb-14">
          <p className="text-sm font-semibold tracking-[0.2em] uppercase text-theme-accent mb-3">
            Testimonials
          </p>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4">
            What Our Clients Say
          </h2>
          <p className="text-lg text-theme-haze max-w-2xl mx-auto">
            We let our clients do the talking.
          </p>
        </div>

        {/* Landscape videos — 2-col wide grid */}
        {landscapeVideos.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            {landscapeVideos.map(v => (
              <VideoCard key={v.id} testimonial={v} />
            ))}
          </div>
        )}

        {/* Portrait videos — narrow column grid */}
        {portraitVideos.length > 0 && (
          <div className={`grid gap-5 mb-8 ${
            portraitVideos.length === 1
              ? 'grid-cols-1 max-w-xs mx-auto'
              : portraitVideos.length === 2
              ? 'grid-cols-2 max-w-lg mx-auto'
              : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
          }`}>
            {portraitVideos.map(v => (
              <VideoCard key={v.id} testimonial={v} />
            ))}
          </div>
        )}

        {/* Text Testimonials */}
        {textTestimonials.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-10">
            {textTestimonials.map((testimonial) => (
              <div
                key={testimonial.id}
                className="bg-theme-card border border-theme-line rounded-2xl p-6 hover:border-theme-accent/40 transition-all duration-200 card-glow flex flex-col"
              >
                {testimonial.rating && (
                  <div className="flex gap-1 mb-4">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={`w-4 h-4 ${i < testimonial.rating! ? 'fill-yellow-400 text-yellow-400' : 'text-theme-line'}`} />
                    ))}
                  </div>
                )}
                <Quote className="w-8 h-8 text-theme-accent mb-3 opacity-40" />
                <p className="text-theme-haze mb-6 flex-1 leading-relaxed text-sm">
                  &ldquo;{testimonial.testimonial}&rdquo;
                </p>
                <div className="border-t border-theme-line pt-4 flex items-center gap-3">
                  {testimonial.avatar_url ? (
                    <div className="relative w-9 h-9">
                      <Image
                        src={testimonial.avatar_url}
                        alt={testimonial.client_name}
                        fill
                        className="rounded-full object-cover"
                        unoptimized
                      />
                    </div>
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-theme-accent/10 border border-theme-accent/20 flex items-center justify-center text-sm font-bold text-theme-accent">
                      {testimonial.client_name.charAt(0)}
                    </div>
                  )}
                  <div>
                    <p className="text-white font-semibold text-sm">{testimonial.client_name}</p>
                    <p className="text-xs text-theme-accent">
                      {testimonial.company_name || testimonial.project_name || ''}
                      {testimonial.country && ` · ${testimonial.country}`}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
