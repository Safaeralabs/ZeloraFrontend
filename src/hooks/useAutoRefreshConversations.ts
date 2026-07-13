import { useCallback, useEffect, useRef } from 'react';

/**
 * Hook that triggers refetch when WebSocket receives conversation updates
 * Also provides fallback polling when realtime is unavailable.
 */
export function useAutoRefreshConversations(
  onRefetch: () => void,
  enabled: boolean = true,
  options?: {
    enablePolling?: boolean;
    pollingMs?: number;
  },
) {
  const inFlightRef = useRef(false);
  const enablePolling = options?.enablePolling ?? true;
  const pollingMs = options?.pollingMs ?? 15000;

  const handleConversationUpdate = useCallback(() => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    onRefetch();
    window.setTimeout(() => {
      inFlightRef.current = false;
    }, 700);
  }, [onRefetch]);

  useEffect(() => {
    if (!enabled) return;

    // Listen for WebSocket conversation updates
    window.addEventListener('conversation-update', handleConversationUpdate);
    window.addEventListener('conversation-status-update', handleConversationUpdate);

    let pollingInterval: number | null = null;
    if (enablePolling) {
      // Fallback polling only when realtime is unavailable.
      pollingInterval = window.setInterval(() => {
        if (document.hidden || inFlightRef.current) return;
        inFlightRef.current = true;
        onRefetch();
        window.setTimeout(() => {
          inFlightRef.current = false;
        }, 700);
      }, Math.max(5000, pollingMs));
    }

    return () => {
      window.removeEventListener('conversation-update', handleConversationUpdate);
      window.removeEventListener('conversation-status-update', handleConversationUpdate);
      if (pollingInterval) {
        clearInterval(pollingInterval);
      }
    };
  }, [enabled, enablePolling, handleConversationUpdate, onRefetch, pollingMs]);
}
