// Declarações de tipo para ArtPlayer.js
declare module 'artplayer' {
  interface ArtplayerOption {
    container: HTMLElement | string;
    url: string;
    poster?: string;
    title?: string;
    theme?: string;
    autoplay?: boolean;
    muted?: boolean;
    volume?: number;
    pip?: boolean;
    setting?: boolean;
    hotkey?: boolean;
    fullscreen?: boolean;
    fullscreenWeb?: boolean;
    contextmenu?: Array<any> | boolean;
    cssVar?: Record<string, string>;
    layers?: Array<{
      name?: string;
      html?: string;
      style?: Record<string, string>;
      click?: () => void;
      mounted?: () => void;
    }>;
    controls?: Array<{
      position?: 'left' | 'right';
      html?: string;
      tooltip?: string;
      style?: Record<string, string>;
      click?: () => void;
    }>;
    quality?: Array<{
      default?: boolean;
      html?: string;
      url?: string;
    }>;
    settings?: Array<{
      html?: string;
      tooltip?: string;
      icon?: string;
      selector?: Array<{
        html?: string;
        url?: string;
        default?: boolean;
      }>;
      range?: [number, number, number, number];
      onSelect?: (item: any) => string;
      onChange?: (item: any) => string;
    }>;
  }

  interface ArtplayerEvents {
    ready: (event: Event) => void;
    play: (event: Event) => void;
    pause: (event: Event) => void;
    ended: (event: Event) => void;
    timeupdate: (event: Event) => void;
    loadedmetadata: (event: Event) => void;
    contextmenu: (event: Event) => void;
    keydown: (event: KeyboardEvent) => void;
    error: (event: Event) => void;
    destroy: (event: Event) => void;
  }

  class Artplayer {
    constructor(option: ArtplayerOption);
    
    // Propriedades
    currentTime: number;
    duration: number;
    volume: number;
    muted: boolean;
    paused: boolean;
    
    // Métodos de controle
    play(): Promise<void>;
    pause(): void;
    seek(time: number): void;
    forward(time: number): void;
    backward(time: number): void;
    
    // Métodos de configuração
    switchQuality(url: string, name?: string): void;
    
    // Eventos
    on<K extends keyof ArtplayerEvents>(
      event: K,
      callback: ArtplayerEvents[K]
    ): void;
    
    off<K extends keyof ArtplayerEvents>(
      event: K,
      callback?: ArtplayerEvents[K]
    ): void;
    
    // Destruição
    destroy(): void;
    
    // Propriedades estáticas
    static STYLE: string;
  }

  export = Artplayer;
}

// Extensões globais para proteção
declare global {
  interface Window {
    ARTPLAYER_DEBUG?: boolean;
    GUMP_PLAYER_PROTECTION?: boolean;
  }
}

export {};