'use client';

import { useParams } from 'next/navigation';
import IncidentWarRoomView from '@/features/web-dashboard/incidents/components/war-room/incident-war-room-view';

export default function IncidentDetailPage() {
  const params = useParams<{ incidentId: string }>();
  const incidentId = decodeURIComponent(params.incidentId ?? '');

  return <IncidentWarRoomView incidentId={incidentId} />;
}
