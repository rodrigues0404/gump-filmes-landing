/* General utility functions (exposes cn) */
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Merges multiple class names into a single string
 * @param inputs - Array of class names
 * @returns Merged class names
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Add any other utility functions here

/**
 * Detects if a URL is an external video URL (YouTube, Vimeo, etc.)
 */
export const isExternalVideoUrl = (url: string): boolean => {
  if (!url) return false
  
  try {
    const urlObj = new URL(url)
    const hostname = urlObj.hostname.toLowerCase()
    
    return (
      hostname.includes('youtube.com') ||
      hostname.includes('youtu.be') ||
      hostname.includes('vimeo.com') ||
      hostname.includes('dailymotion.com') ||
      hostname.includes('twitch.tv')
    )
  } catch {
    return false
  }
}

/**
 * Converts a YouTube or Vimeo URL to an embeddable iframe URL
 */
export const getEmbedUrl = (url: string): string => {
  if (!url) return ''
  
  try {
    const urlObj = new URL(url)
    const hostname = urlObj.hostname.toLowerCase()
    
    // YouTube
    if (hostname.includes('youtube.com')) {
      const videoId = urlObj.searchParams.get('v')
      if (videoId) {
        return `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1&showinfo=0`
      }
    }
    
    // YouTube short URLs
    if (hostname.includes('youtu.be')) {
      const videoId = urlObj.pathname.slice(1)
      if (videoId) {
        return `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1&showinfo=0`
      }
    }
    
    // Vimeo
    if (hostname.includes('vimeo.com')) {
      const videoId = urlObj.pathname.split('/').pop()
      if (videoId) {
        return `https://player.vimeo.com/video/${videoId}?title=0&byline=0&portrait=0`
      }
    }
    
    // Return original URL if not supported
    return url
  } catch {
    return url
  }
}

/**
 * Gets the platform name from a video URL
 */
export const getVideoPlatform = (url: string): string => {
  if (!url) return 'Video'
  
  try {
    const urlObj = new URL(url)
    const hostname = urlObj.hostname.toLowerCase()
    
    if (hostname.includes('youtube.com') || hostname.includes('youtu.be')) {
      return 'YouTube'
    }
    if (hostname.includes('vimeo.com')) {
      return 'Vimeo'
    }
    if (hostname.includes('dailymotion.com')) {
      return 'Dailymotion'
    }
    if (hostname.includes('twitch.tv')) {
      return 'Twitch'
    }
    
    return 'Video Externo'
  } catch {
    return 'Video'
  }
}
