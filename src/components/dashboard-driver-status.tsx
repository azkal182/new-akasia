'use client';

import { useState, useEffect, useCallback } from 'react';
import { getCurrentUserDrivingStatus } from '@/features/cars/actions';
import { DriverStatusCard } from './driver-status-card';

type DrivingStatus = Awaited<ReturnType<typeof getCurrentUserDrivingStatus>>;

interface DashboardDriverStatusProps {
  initialDrivingStatus?: DrivingStatus;
}

export function DashboardDriverStatus({
  initialDrivingStatus,
}: DashboardDriverStatusProps) {
  const hasInitial = initialDrivingStatus !== undefined;
  const [drivingStatus, setDrivingStatus] = useState<DrivingStatus>(
    initialDrivingStatus ?? [],
  );
  const [loading, setLoading] = useState(!hasInitial);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const status = await getCurrentUserDrivingStatus();
      setDrivingStatus(status);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!hasInitial) {
      void loadStatus();
    }
  }, [hasInitial, loadStatus]);

  if (loading || drivingStatus.length === 0) {
    return null;
  }

  return drivingStatus.map((status) => (
    <DriverStatusCard
      key={status.id}
      drivingStatus={status}
      onStatusChange={loadStatus}
    />
  ));
}
