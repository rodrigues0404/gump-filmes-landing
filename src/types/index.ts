export interface Project {
  id: string
  title: string
  client_company: string
  description: string
  tags: { name: string; color?: string }[]
  video_file_url: string
  thumbnail_url: string
  frames: string[]
}

export interface Brand {
  id: string
  name: string
  logo_url: string
}
