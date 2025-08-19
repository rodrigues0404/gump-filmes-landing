declare module 'plyr' {
  interface PlyrOptions {
    controls?: string[] | false;
    settings?: string[];
    i18n?: Record<string, string>;
    loadSprite?: boolean;
    iconPrefix?: string;
    iconUrl?: string;
    blankVideo?: string;
    quality?: {
      default?: number;
      options?: number[];
      forced?: boolean;
    };
    speed?: {
      selected?: number;
      options?: number[];
    };
    keyboard?: {
      focused?: boolean;
      global?: boolean;
    };
    tooltips?: {
      controls?: boolean;
      seek?: boolean;
    };
    captions?: {
      active?: boolean;
      language?: string;
      update?: boolean;
    };
    fullscreen?: {
      enabled?: boolean;
      fallback?: boolean;
      iosNative?: boolean;
    };
    ratio?: string | null;
    clickToPlay?: boolean;
    hideControls?: boolean;
    resetOnEnd?: boolean;
    autoplay?: boolean;
    autopause?: boolean;
    seekTime?: number;
    volume?: number;
    muted?: boolean;
    duration?: number | null;
    displayDuration?: boolean;
    invertTime?: boolean;
    toggleInvert?: boolean;
    listeners?: {
      seek?: boolean;
      progress?: boolean;
    };
    previewThumbnails?: {
      enabled?: boolean;
      src?: string;
    };
    storage?: {
      enabled?: boolean;
      key?: string;
    };
    disableContextMenu?: boolean;
    classes?: Record<string, string>;
    attributes?: Record<string, string>;
    urls?: Record<string, string>;
  }

  interface PlyrSource {
    type: 'video' | 'audio';
    title?: string;
    sources: Array<{
      src: string;
      type?: string;
      size?: number;
    }>;
    poster?: string;
    tracks?: Array<{
      kind: string;
      label: string;
      srclang: string;
      src: string;
      default?: boolean;
    }>;
    previewThumbnails?: {
      src: string;
    };
  }

  class Plyr {
    constructor(targets: string | Element | NodeList | Element[], options?: PlyrOptions);
    
    // Properties
    source: PlyrSource;
    poster: string;
    currentTime: number;
    duration: number;
    ended: boolean;
    fullscreen: {
      active: boolean;
      enabled: boolean;
      enter(): void;
      exit(): void;
      toggle(): void;
    };
    loop: boolean;
    muted: boolean;
    paused: boolean;
    pip: boolean;
    playing: boolean;
    quality: number;
    speed: number;
    volume: number;
    
    // Methods
    play(): Promise<void>;
    pause(): void;
    stop(): void;
    restart(): void;
    rewind(seekTime?: number): void;
    forward(seekTime?: number): void;
    increaseVolume(step?: number): void;
    decreaseVolume(step?: number): void;
    togglePlay(): void;
    toggleMute(): void;
    toggleCaptions(): void;
    toggleControls(toggle?: boolean): void;
    
    // Events
    on(event: string, callback: (event?: any) => void): void;
    off(event: string, callback?: (event?: any) => void): void;
    once(event: string, callback: (event?: any) => void): void;
    trigger(event: string, data?: any): void;
    
    // Utilities
    destroy(): void;
    supports(mediaType: string): boolean;
    
    // Static methods
    static setup(targets: string | Element | NodeList | Element[], options?: PlyrOptions): Plyr[];
    static supported(mediaType?: string, provider?: string): boolean;
  }

  export default Plyr;
}