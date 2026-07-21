import { RefreshCw } from 'lucide-react';
import { Button } from '../ui/primitives';
import { PageHeader } from '../ui/page-header';
import type { DashboardMaturity } from './types';

interface DashboardHeaderProps {
  maturity: DashboardMaturity;
  agentName: string;
  activeConversations: number;
  pendingConversations: number;
  refreshing: boolean;
  onRefresh: () => void;
}

function buildMessage(
  maturity: DashboardMaturity,
  activeConversations: number,
  pendingConversations: number,
) {
  if (maturity === 'nuevo') return 'Tu cuenta esta lista. Vamos a activar tu operacion conversacional.';
  if (maturity === 'activado') {
    return pendingConversations > 0
      ? `${activeConversations} conversaciones activas · ${pendingConversations} pendientes por responder.`
      : 'Ya activaste lo esencial. Mueve tus conversaciones hacia venta y respuesta rapida.';
  }
  return pendingConversations > 0
    ? `${activeConversations} conversaciones activas · ${pendingConversations} pendientes por responder.`
    : 'Tu operacion esta en marcha. Revisa alertas, oportunidades y rendimiento del dia.';
}

export function DashboardHeader({
  maturity,
  agentName,
  activeConversations,
  pendingConversations,
  refreshing,
  onRefresh,
}: DashboardHeaderProps) {
  return (
    <PageHeader
      eyebrow="Centro de control"
      title={`Hola, ${agentName}.`}
      description={buildMessage(maturity, activeConversations, pendingConversations)}
      actions={
        <Button variant="secondary" size="sm" onClick={onRefresh}>
          <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} />
          Actualizar
        </Button>
      }
    />
  );
}
