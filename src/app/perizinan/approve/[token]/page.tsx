import { notFound } from 'next/navigation';
import { CheckCircle2, AlertCircle, Clock, MapPin, Users, Calendar } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { validateToken } from '@/features/perizinan/actions';
import ApproveButton from './approve-button';

interface ApprovePageProps {
  params: Promise<{ token: string }>;
}

export default async function ApprovePage({ params }: ApprovePageProps) {
  const { token } = await params;

  // Validate token
  const validation = await validateToken(token);

  if (!validation.valid) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="border-destructive/40 bg-destructive/10 max-w-md w-full">
          <CardHeader>
            <CardTitle className="text-destructive text-center flex items-center justify-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Link Tidak Valid
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-center text-foreground">{validation.error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (validation.tokenData?.type !== 'APPROVE') {
    notFound();
  }

  const perizinan = validation.tokenData.perizinan;
  if (!perizinan) {
    notFound();
  }

  // If already approved/rejected
  if (perizinan.status !== 'PENDING') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className={`max-w-md w-full ${
          perizinan.status === 'APPROVED'
            ? 'border-emerald-500/40 bg-emerald-500/10'
            : 'border-destructive/40 bg-destructive/10'
        }`}>
          <CardContent className="py-12 text-center">
            {perizinan.status === 'APPROVED' ? (
              <>
                <CheckCircle2 className="h-16 w-16 text-emerald-600 dark:text-emerald-400 mx-auto mb-4" />
                <h2 className="text-xl font-bold text-foreground mb-2">Sudah Disetujui</h2>
                <p className="text-foreground">Perizinan ini sudah disetujui sebelumnya.</p>
              </>
            ) : (
              <>
                <AlertCircle className="h-16 w-16 text-destructive mx-auto mb-4" />
                <h2 className="text-xl font-bold text-foreground mb-2">Sudah Ditolak</h2>
                <p className="text-foreground">Perizinan ini sudah ditolak sebelumnya.</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-lg mx-auto space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground">Persetujuan Perizinan</h1>
          <p className="text-muted-foreground mt-2">Review dan setujui permohonan berikut</p>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-foreground">Detail Permohonan</CardTitle>
              <Badge variant="outline" className="border-amber-500/40 text-amber-600 dark:text-amber-400">
                Menunggu
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Users className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Pemohon</p>
                  <p className="text-foreground font-medium">{perizinan.name}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
                  <MapPin className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Tujuan</p>
                  <p className="text-foreground font-medium">{perizinan.destination}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-amber-500/10 flex items-center justify-center">
                  <Calendar className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Tanggal & Durasi</p>
                  <p className="text-foreground font-medium">
                    {new Date(perizinan.date).toLocaleDateString('id-ID', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    })}
                    {' '}• {perizinan.estimation} hari
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Clock className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Keperluan</p>
                  <p className="text-foreground font-medium">{perizinan.purpose}</p>
                </div>
              </div>
            </div>

            {perizinan.description && (
              <div className="pt-3 border-t border-border">
                <p className="text-sm text-muted-foreground mb-1">Keterangan:</p>
                <p className="text-foreground">{perizinan.description}</p>
              </div>
            )}

            <div className="pt-3 border-t border-border">
              <p className="text-sm text-muted-foreground mb-1">Kendaraan:</p>
              <p className="text-foreground font-medium">
                {perizinan.car.name} - {perizinan.car.licensePlate}
              </p>
            </div>

            <div className="pt-3 border-t border-border">
              <p className="text-sm text-muted-foreground mb-1">Jumlah Penumpang:</p>
              <p className="text-foreground font-medium">{perizinan.numberOfPassengers} orang</p>
            </div>
          </CardContent>
        </Card>

        <ApproveButton token={token} />
      </div>
    </div>
  );
}
