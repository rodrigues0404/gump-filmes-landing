import { useEffect, useCallback, useRef } from 'react';

interface VideoProtectionOptions {
  disableRightClick?: boolean;
  disableKeyboardShortcuts?: boolean;
  disableTextSelection?: boolean;
  disableDevTools?: boolean;
  disableScreenshot?: boolean;
  showWarningOnViolation?: boolean;
}

interface VideoProtectionReturn {
  isProtected: boolean;
  violationCount: number;
  resetViolations: () => void;
}

/**
 * Hook personalizado para proteção de conteúdo de vídeo da GUMP FILMES
 * Implementa múltiplas camadas de proteção contra download e captura
 */
export const useVideoProtection = (
  options: VideoProtectionOptions = {}
): VideoProtectionReturn => {
  const {
    disableRightClick = true,
    disableKeyboardShortcuts = true,
    disableTextSelection = true,
    disableDevTools = true,
    disableScreenshot = true,
    showWarningOnViolation = true,
  } = options;

  const violationCountRef = useRef(0);
  const lastViolationTime = useRef(0);

  const showViolationWarning = useCallback(() => {
    if (!showWarningOnViolation) return;
    
    const warning = document.createElement('div');
    warning.innerHTML = `
      <div style="
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: linear-gradient(135deg, #ffad00, #ff8c00);
        color: #1a1a1a;
        padding: 20px 30px;
        border-radius: 12px;
        font-family: 'Inter', sans-serif;
        font-weight: bold;
        font-size: 16px;
        z-index: 10000;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
        text-align: center;
        border: 2px solid #ffffff;
      ">
        🎬 GUMP FILMES<br>
        <span style="font-size: 14px; font-weight: normal;">
          Conteúdo protegido por direitos autorais
        </span>
      </div>
    `;
    
    document.body.appendChild(warning);
    
    setTimeout(() => {
      document.body.removeChild(warning);
    }, 3000);
  }, [showWarningOnViolation]);

  const recordViolation = useCallback(() => {
    const now = Date.now();
    if (now - lastViolationTime.current > 1000) { // Throttle violations
      violationCountRef.current += 1;
      lastViolationTime.current = now;
      showViolationWarning();
      
      // Log para analytics (opcional)
      console.warn('[GUMP Protection] Tentativa de violação detectada:', {
        count: violationCountRef.current,
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
      });
    }
  }, [showViolationWarning]);

  // Proteção contra clique direito
  useEffect(() => {
    if (!disableRightClick) return;

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      recordViolation();
      return false;
    };

    document.addEventListener('contextmenu', handleContextMenu, { passive: false });
    
    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [disableRightClick, recordViolation]);

  // Proteção contra atalhos de teclado
  useEffect(() => {
    if (!disableKeyboardShortcuts) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Lista de combinações perigosas
      const dangerousCombinations = [
        // Developer Tools
        { key: 'F12' },
        { key: 'I', ctrl: true, shift: true }, // Ctrl+Shift+I
        { key: 'J', ctrl: true, shift: true }, // Ctrl+Shift+J
        { key: 'C', ctrl: true, shift: true }, // Ctrl+Shift+C
        { key: 'U', ctrl: true }, // Ctrl+U (view source)
        
        // Save/Download
        { key: 'S', ctrl: true }, // Ctrl+S
        { key: 'S', ctrl: true, shift: true }, // Ctrl+Shift+S
        
        // Print/Screenshot
        { key: 'P', ctrl: true }, // Ctrl+P
        { key: 'PrintScreen' },
        { key: 'Print' },
        
        // Copy
        { key: 'A', ctrl: true }, // Ctrl+A (select all)
        { key: 'C', ctrl: true }, // Ctrl+C (copy)
        
        // Refresh (para evitar bypass)
        { key: 'R', ctrl: true, shift: true }, // Ctrl+Shift+R
        { key: 'F5', ctrl: true }, // Ctrl+F5
      ];

      const isDangerous = dangerousCombinations.some(combo => {
        const keyMatch = combo.key === e.key || combo.key === e.code;
        const ctrlMatch = combo.ctrl ? e.ctrlKey : !e.ctrlKey;
        const shiftMatch = combo.shift ? e.shiftKey : !e.shiftKey;
        
        return keyMatch && ctrlMatch && shiftMatch;
      });

      if (isDangerous) {
        e.preventDefault();
        e.stopPropagation();
        recordViolation();
        return false;
      }
    };

    document.addEventListener('keydown', handleKeyDown, { passive: false });
    
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [disableKeyboardShortcuts, recordViolation]);

  // Proteção contra seleção de texto
  useEffect(() => {
    if (!disableTextSelection) return;

    const handleSelectStart = (e: Event) => {
      e.preventDefault();
      return false;
    };

    const handleDragStart = (e: DragEvent) => {
      e.preventDefault();
      return false;
    };

    document.addEventListener('selectstart', handleSelectStart, { passive: false });
    document.addEventListener('dragstart', handleDragStart, { passive: false });
    
    return () => {
      document.removeEventListener('selectstart', handleSelectStart);
      document.removeEventListener('dragstart', handleDragStart);
    };
  }, [disableTextSelection]);

  // Detecção de DevTools (método avançado)
  useEffect(() => {
    if (!disableDevTools) return;

    let devToolsOpen = false;
    const threshold = 160;

    const checkDevTools = () => {
      if (
        window.outerHeight - window.innerHeight > threshold ||
        window.outerWidth - window.innerWidth > threshold
      ) {
        if (!devToolsOpen) {
          devToolsOpen = true;
          recordViolation();
          
          // Opcional: redirecionar ou esconder conteúdo
          const videos = document.querySelectorAll('video');
          videos.forEach(video => {
            video.style.display = 'none';
          });
        }
      } else {
        if (devToolsOpen) {
          devToolsOpen = false;
          const videos = document.querySelectorAll('video');
          videos.forEach(video => {
            video.style.display = 'block';
          });
        }
      }
    };

    const interval = setInterval(checkDevTools, 500);
    
    return () => {
      clearInterval(interval);
    };
  }, [disableDevTools, recordViolation]);

  // Detecção de screenshot via API (experimental)
  useEffect(() => {
    if (!disableScreenshot) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        // Usuário pode estar tentando screenshot
        recordViolation();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [disableScreenshot, recordViolation]);

  // Proteção contra print screen via canvas
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      @media print {
        video, .artplayer-app {
          display: none !important;
          visibility: hidden !important;
        }
        body::after {
          content: "🎬 GUMP FILMES - Conteúdo Protegido";
          position: fixed;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          font-size: 24px;
          font-weight: bold;
          color: #ffad00;
        }
      }
    `;
    
    document.head.appendChild(style);
    
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  const resetViolations = useCallback(() => {
    violationCountRef.current = 0;
    lastViolationTime.current = 0;
  }, []);

  return {
    isProtected: true,
    violationCount: violationCountRef.current,
    resetViolations,
  };
};

export default useVideoProtection;