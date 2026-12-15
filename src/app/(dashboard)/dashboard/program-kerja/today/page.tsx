'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CalendarCheck2, RefreshCw, Send } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import {
  formatRequirementType,
  formatScheduleDate,
  formatSessionStatus,
  normalizeSchedules,
  sessionBadgeClass,
  type NormalizedSchedule,
} from '@/lib/integration-ui';

type FieldTodayResponse = {
  integrationClient?: string;
  divisionId?: string;
  schedules?: unknown[];
};

export default function ProgramKerjaTodayPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [payload, setPayload] = useState<FieldTodayResponse | unknown[] | null>(
    null,
  );

  const rawSchedules = useMemo(() => {
    if (Array.isArray(payload)) {
      return payload;
    }

    return payload?.schedules ?? [];
  }, [payload]);

  const schedules: NormalizedSchedule[] = useMemo(
    () => normalizeSchedules(rawSchedules),
    [rawSchedules],
  );

  const completedCount = schedules.filter((schedule) =>
    ['COMPLETED', 'COMPLETED_WITH_ISSUE'].includes(schedule.sessionStatus ?? ''),
  ).length;
  const pendingCount = Math.max(0, schedules.length - completedCount);

  const loadToday = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/integration/field/today');
      const body = await response.json();

      if (!response.ok) {
        setError(
          typeof body?.error === 'string'
            ? body.error
            : 'Jadwal hari ini belum bisa dimuat',
        );
        return;
      }

      setPayload(body as FieldTodayResponse | unknown[]);
    } catch {
      setError(
        'Koneksi bermasalah. Coba muat ulang jadwal beberapa saat lagi.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadToday();
  }, [loadToday]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Laporan Hari Ini
          </h1>
          <p className="text-sm text-muted-foreground">
            Lihat tugas lapangan hari ini dan kirim laporan setelah kegiatan
            selesai.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => void loadToday()}
          disabled={loading}
          variant="outline"
          size="sm"
        >
          <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Memuat...' : 'Muat Ulang'}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Kegiatan
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tabular-nums text-foreground">
              {schedules.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Belum Dilaporkan
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
              {pendingCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Sudah Dilaporkan
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {completedCount}
            </p>
          </CardContent>
        </Card>
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Gagal Memuat Jadwal</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {!error && !loading && schedules.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CalendarCheck2 />
            </EmptyMedia>
            <EmptyTitle>Tidak ada kegiatan hari ini</EmptyTitle>
            <EmptyDescription>
              Jadwal kegiatan lapangan untuk hari ini akan muncul di sini.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {schedules.map((schedule) => (
          <Card key={schedule.scheduleId}>
            <CardHeader className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <CardTitle className="line-clamp-2 text-base text-foreground">
                  {schedule.programName}
                </CardTitle>
                <Badge
                  variant="outline"
                  className={`shrink-0 ${sessionBadgeClass(schedule.sessionStatus)}`}
                >
                  {formatSessionStatus(schedule.sessionStatus)}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Tanggal</p>
                  <p className="font-medium tabular-nums text-foreground">
                    {formatScheduleDate(schedule.date)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Jam</p>
                  <p className="font-medium tabular-nums text-foreground">
                    {schedule.scheduleTime ?? '-'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Bukti yang Diminta
                  </p>
                  <p className="font-medium text-foreground">
                    {formatRequirementType(schedule.requirementType)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Jumlah Minimal Bukti
                  </p>
                  <p className="font-medium tabular-nums text-foreground">
                    {schedule.minUploads ? `${schedule.minUploads} file` : '-'}
                  </p>
                </div>
              </div>

              <Button
                className="w-full"
                variant={
                  schedule.sessionStatus === 'COMPLETED' ? 'outline' : 'default'
                }
                asChild
              >
                <Link
                  href={`/dashboard/program-kerja/today/${encodeURIComponent(schedule.scheduleId)}`}
                >
                  <Send className="size-4" />
                  {schedule.sessionStatus === 'COMPLETED'
                    ? 'Laporan Selesai'
                    : schedule.sessionStatus === 'COMPLETED_WITH_ISSUE'
                      ? 'Selesai dengan Catatan'
                      : schedule.sessionStatus &&
                          schedule.sessionStatus !== 'DRAFT'
                        ? 'Lihat Status Laporan'
                        : 'Kirim Laporan'}
                </Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
