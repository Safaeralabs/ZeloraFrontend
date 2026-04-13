import { useCallback, useEffect } from 'react';

/**
 * Hook that triggers refetch when WebSocket receives conversation updates
 * Also provides fallback polling every 5 seconds
 */
export function useAutoRefreshConversations(onRefetch: () => void, enabled: boolean = true) {
  const handleConversationUpdate = useCallback(() => {
    onRefetch();
  }, [onRefetch]);

  useEffect(() => {
    if (!enabled) return;

    // Listen for WebSocket conversation updates
    window.addEventListener('conversation-update', handleConversationUpdate);
    window.addEventListener('conversation-status-update', handleConversationUpdate);

    // Fallback: polling every 5 seconds for inbox that doesn't listen to WebSocket
    const pollingInterval = setInterval(() => {
      onRefetch();
    }, 5000);

    return () => {
      window.removeEventListener('conversation-update', handleConversationUpdate);
      window.removeEventListener('conversation-status-update', handleConversationUpdate);
      clearInterval(pollingInterval);
    };
  }, [enabled, handleConversationUpdate]);
}
