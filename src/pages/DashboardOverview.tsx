import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichAnmeldungen, enrichKurse } from '@/lib/enrich';
import type { EnrichedKurse } from '@/types/enriched';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { formatDate, formatCurrency } from '@/lib/formatters';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { KurseDialog } from '@/components/dialogs/KurseDialog';
import { AnmeldungenDialog } from '@/components/dialogs/AnmeldungenDialog';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import {
  IconAlertCircle, IconPlus, IconPencil, IconTrash, IconUsers,
  IconCalendar, IconClock, IconMapPin, IconStar, IconUser,
  IconChevronRight, IconX
} from '@tabler/icons-react';

const DAYS_ORDER = ['montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag', 'sonntag'];
const DAYS_LABEL: Record<string, string> = {
  montag: 'Montag', dienstag: 'Dienstag', mittwoch: 'Mittwoch',
  donnerstag: 'Donnerstag', freitag: 'Freitag', samstag: 'Samstag', sonntag: 'Sonntag',
};

const STIL_COLORS: Record<string, string> = {
  hatha: 'bg-emerald-100 text-emerald-800',
  vinyasa: 'bg-blue-100 text-blue-800',
  ashtanga: 'bg-orange-100 text-orange-800',
  yin: 'bg-purple-100 text-purple-800',
  kundalini: 'bg-yellow-100 text-yellow-800',
  bikram: 'bg-red-100 text-red-800',
  power: 'bg-pink-100 text-pink-800',
  restorative: 'bg-teal-100 text-teal-800',
  prenatal: 'bg-rose-100 text-rose-800',
  meditation: 'bg-indigo-100 text-indigo-800',
};

export default function DashboardOverview() {
  const {
    anmeldungen, kursleiter, kurse,
    kursleiterMap, kurseMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedAnmeldungen = enrichAnmeldungen(anmeldungen, { kurseMap });
  const enrichedKurse = enrichKurse(kurse, { kursleiterMap });

  const [kurseDialogOpen, setKurseDialogOpen] = useState(false);
  const [editKurs, setEditKurs] = useState<EnrichedKurse | null>(null);
  const [deleteKursTarget, setDeleteKursTarget] = useState<EnrichedKurse | null>(null);
  const [anmeldungDialogOpen, setAnmeldungDialogOpen] = useState(false);
  const [anmeldungKursId, setAnmeldungKursId] = useState<string | null>(null);
  const [selectedKurs, setSelectedKurs] = useState<EnrichedKurse | null>(null);
  const [activeDay, setActiveDay] = useState<string | null>(null);

  const kursAnmeldungenCount = useMemo(() => {
    const map = new Map<string, number>();
    enrichedAnmeldungen.forEach(a => {
      const kursId = a.fields.kurs ? a.fields.kurs.split('/').pop() : null;
      if (kursId) map.set(kursId, (map.get(kursId) ?? 0) + 1);
    });
    return map;
  }, [enrichedAnmeldungen]);

  const kursAnmeldungen = useMemo(() => {
    const map = new Map<string, typeof enrichedAnmeldungen>();
    enrichedAnmeldungen.forEach(a => {
      const kursId = a.fields.kurs ? a.fields.kurs.split('/').pop() : null;
      if (kursId) {
        const arr = map.get(kursId) ?? [];
        arr.push(a);
        map.set(kursId, arr);
      }
    });
    return map;
  }, [enrichedAnmeldungen]);

  const byDay = useMemo(() => {
    const map = new Map<string, EnrichedKurse[]>();
    DAYS_ORDER.forEach(d => map.set(d, []));
    const noneList: EnrichedKurse[] = [];
    enrichedKurse.forEach(k => {
      const day = k.fields.wochentag?.key;
      if (day && map.has(day)) {
        map.get(day)!.push(k);
      } else {
        noneList.push(k);
      }
    });
    if (noneList.length > 0) map.set('none', noneList);
    return map;
  }, [enrichedKurse]);

  const activeDays = useMemo(() => {
    const days = DAYS_ORDER.filter(d => (byDay.get(d)?.length ?? 0) > 0);
    if ((byDay.get('none')?.length ?? 0) > 0) days.push('none');
    return days;
  }, [byDay]);

  const currentDay = useMemo(() => {
    const jsDay = new Date().getDay();
    const mapping: Record<number, string> = { 1: 'montag', 2: 'dienstag', 3: 'mittwoch', 4: 'donnerstag', 5: 'freitag', 6: 'samstag', 0: 'sonntag' };
    return mapping[jsDay];
  }, []);

  const displayDay = activeDay ?? (activeDays.includes(currentDay) ? currentDay : activeDays[0] ?? null);

  const totalAnmeldungen = anmeldungen.length;
  const totalKurse = kurse.length;
  const aktiveKurse = kurse.filter(k => {
    if (!k.fields.enddatum) return true;
    return new Date(k.fields.enddatum) >= new Date();
  }).length;
  const totalUmsatz = anmeldungen.reduce((sum, a) => {
    const kursId = a.fields.kurs ? a.fields.kurs.split('/').pop() : null;
    if (!kursId) return sum;
    const kurs = kurseMap.get(kursId);
    return sum + (kurs?.fields.preis ?? 0);
  }, 0);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const handleDeleteKurs = async () => {
    if (!deleteKursTarget) return;
    await LivingAppsService.deleteKurseEntry(deleteKursTarget.record_id);
    setDeleteKursTarget(null);
    if (selectedKurs?.record_id === deleteKursTarget.record_id) setSelectedKurs(null);
    fetchAll();
  };

  const displayKurse = displayDay ? (byDay.get(displayDay) ?? []) : [];

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Kurse gesamt"
          value={String(totalKurse)}
          description={`${aktiveKurse} aktiv`}
          icon={<IconCalendar size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Anmeldungen"
          value={String(totalAnmeldungen)}
          description="Teilnehmer"
          icon={<IconUsers size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Kursleiter"
          value={String(kursleiter.length)}
          description="Aktiv"
          icon={<IconUser size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Umsatz"
          value={formatCurrency(totalUmsatz)}
          description="Aus Anmeldungen"
          icon={<IconStar size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Weekly Schedule */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h2 className="font-semibold text-foreground text-lg">Wochenplan</h2>
          <Button size="sm" onClick={() => { setEditKurs(null); setKurseDialogOpen(true); }}>
            <IconPlus size={16} className="shrink-0" />
            <span className="hidden sm:inline ml-1.5">Kurs hinzufügen</span>
          </Button>
        </div>

        {/* Day tabs */}
        <div className="flex overflow-x-auto border-b border-border bg-muted/30 px-4 gap-1 py-2 no-scrollbar">
          {activeDays.length === 0 ? (
            <span className="text-sm text-muted-foreground px-2 py-1">Keine Kurse angelegt</span>
          ) : (
            activeDays.map(day => (
              <button
                key={day}
                onClick={() => setActiveDay(day)}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  displayDay === day
                    ? 'bg-primary text-primary-foreground'
                    : day === currentDay
                    ? 'bg-primary/10 text-primary hover:bg-primary/20'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                }`}
              >
                {day === 'none' ? 'Kein Tag' : DAYS_LABEL[day]}
                {day === currentDay && displayDay !== day && (
                  <span className="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-primary align-middle" />
                )}
              </button>
            ))
          )}
          <button
            className="shrink-0 ml-auto px-3 py-1.5 rounded-lg text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
            onClick={() => { setActiveDay(null); setSelectedKurs(null); }}
            title="Alle Tage"
          >
            Alle
          </button>
        </div>

        {/* Course grid */}
        <div className="p-4">
          {displayKurse.length === 0 && activeDays.length > 0 ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <IconCalendar size={40} className="text-muted-foreground" stroke={1.5} />
              <p className="text-sm text-muted-foreground">Keine Kurse an diesem Tag</p>
              <Button size="sm" variant="outline" onClick={() => { setEditKurs(null); setKurseDialogOpen(true); }}>
                <IconPlus size={14} className="mr-1.5" />
                Kurs anlegen
              </Button>
            </div>
          ) : activeDays.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <IconCalendar size={48} className="text-muted-foreground" stroke={1.5} />
              <div className="text-center">
                <p className="font-medium text-foreground">Noch keine Kurse</p>
                <p className="text-sm text-muted-foreground mt-1">Erstelle deinen ersten Kurs</p>
              </div>
              <Button onClick={() => { setEditKurs(null); setKurseDialogOpen(true); }}>
                <IconPlus size={16} className="mr-1.5" />
                Ersten Kurs anlegen
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {displayKurse.map(kurs => {
                const count = kursAnmeldungenCount.get(kurs.record_id) ?? 0;
                const max = kurs.fields.max_teilnehmer ?? null;
                const fillPct = max && max > 0 ? Math.min(100, Math.round((count / max) * 100)) : null;
                const stilKey = kurs.fields.yoga_stil?.key ?? '';
                const stilColor = STIL_COLORS[stilKey] ?? 'bg-gray-100 text-gray-800';
                const isSelected = selectedKurs?.record_id === kurs.record_id;

                return (
                  <div
                    key={kurs.record_id}
                    className={`relative rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-primary shadow-md bg-primary/5'
                        : 'border-border hover:border-primary/40 hover:shadow-sm bg-card'
                    }`}
                    onClick={() => setSelectedKurs(isSelected ? null : kurs)}
                  >
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-foreground truncate">{kurs.fields.kursname ?? '—'}</p>
                          {kurs.fields.yoga_stil && (
                            <span className={`inline-block mt-1 text-xs px-2 py-0.5 rounded-full font-medium ${stilColor}`}>
                              {kurs.fields.yoga_stil.label}
                            </span>
                          )}
                        </div>
                        <div className="flex gap-1 shrink-0">
                          <button
                            className="p-1.5 rounded-lg hover:bg-accent transition-colors"
                            onClick={e => { e.stopPropagation(); setEditKurs(kurs); setKurseDialogOpen(true); }}
                            title="Bearbeiten"
                          >
                            <IconPencil size={14} className="text-muted-foreground" />
                          </button>
                          <button
                            className="p-1.5 rounded-lg hover:bg-destructive/10 transition-colors"
                            onClick={e => { e.stopPropagation(); setDeleteKursTarget(kurs); }}
                            title="Löschen"
                          >
                            <IconTrash size={14} className="text-muted-foreground hover:text-destructive" />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5 mt-3">
                        {(kurs.fields.uhrzeit || kurs.fields.dauer) && (
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <IconClock size={13} className="shrink-0" />
                            <span>
                              {kurs.fields.uhrzeit ?? ''}
                              {kurs.fields.dauer ? ` · ${kurs.fields.dauer} Min.` : ''}
                            </span>
                          </div>
                        )}
                        {kurs.fields.raum && (
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <IconMapPin size={13} className="shrink-0" />
                            <span className="truncate">{kurs.fields.raum}</span>
                          </div>
                        )}
                        {kurs.kursleiterName && (
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <IconUser size={13} className="shrink-0" />
                            <span className="truncate">{kurs.kursleiterName}</span>
                          </div>
                        )}
                      </div>

                      {/* Enrollment bar */}
                      <div className="mt-3 pt-3 border-t border-border/60">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <IconUsers size={12} className="shrink-0" />
                            {count}{max ? ` / ${max}` : ''} Teilnehmer
                          </span>
                          {kurs.fields.preis != null && (
                            <span className="text-xs font-medium text-foreground">{formatCurrency(kurs.fields.preis)}</span>
                          )}
                        </div>
                        {fillPct !== null && (
                          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                fillPct >= 100 ? 'bg-red-500' : fillPct >= 75 ? 'bg-orange-400' : 'bg-primary'
                              }`}
                              style={{ width: `${fillPct}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {isSelected && (
                      <div className="px-4 pb-3">
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full text-xs"
                          onClick={e => {
                            e.stopPropagation();
                            setAnmeldungKursId(kurs.record_id);
                            setAnmeldungDialogOpen(true);
                          }}
                        >
                          <IconPlus size={13} className="mr-1" />
                          Anmeldung hinzufügen
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Detail Panel — selected course's registrations */}
      {selectedKurs && (
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <div className="min-w-0">
              <h2 className="font-semibold text-foreground truncate">{selectedKurs.fields.kursname}</h2>
              <p className="text-sm text-muted-foreground">
                Anmeldungen · {kursAnmeldungen.get(selectedKurs.record_id)?.length ?? 0} Teilnehmer
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                size="sm"
                onClick={() => { setAnmeldungKursId(selectedKurs.record_id); setAnmeldungDialogOpen(true); }}
              >
                <IconPlus size={14} className="mr-1" />
                <span className="hidden sm:inline">Anmelden</span>
              </Button>
              <button
                className="p-1.5 rounded-lg hover:bg-accent transition-colors"
                onClick={() => setSelectedKurs(null)}
              >
                <IconX size={16} className="text-muted-foreground" />
              </button>
            </div>
          </div>

          {/* Course meta */}
          <div className="px-5 py-3 bg-muted/20 border-b border-border flex flex-wrap gap-3">
            {selectedKurs.fields.startdatum && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <IconCalendar size={13} className="shrink-0" />
                <span>{formatDate(selectedKurs.fields.startdatum)}{selectedKurs.fields.enddatum ? ` – ${formatDate(selectedKurs.fields.enddatum)}` : ''}</span>
              </div>
            )}
            {selectedKurs.fields.wochentag && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <IconChevronRight size={13} className="shrink-0" />
                <span>{selectedKurs.fields.wochentag.label}{selectedKurs.fields.uhrzeit ? ` · ${selectedKurs.fields.uhrzeit}` : ''}</span>
              </div>
            )}
            {selectedKurs.fields.raum && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <IconMapPin size={13} className="shrink-0" />
                <span>{selectedKurs.fields.raum}</span>
              </div>
            )}
            {selectedKurs.kursleiterName && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <IconUser size={13} className="shrink-0" />
                <span>{selectedKurs.kursleiterName}</span>
              </div>
            )}
          </div>

          {/* Registrations list */}
          <div className="divide-y divide-border">
            {(kursAnmeldungen.get(selectedKurs.record_id) ?? []).length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 gap-2">
                <IconUsers size={36} className="text-muted-foreground" stroke={1.5} />
                <p className="text-sm text-muted-foreground">Noch keine Anmeldungen</p>
              </div>
            ) : (
              (kursAnmeldungen.get(selectedKurs.record_id) ?? []).map(a => (
                <div key={a.record_id} className="flex items-center gap-3 px-5 py-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <span className="text-xs font-semibold text-primary">
                      {(a.fields.teilnehmer_vorname?.[0] ?? '') + (a.fields.teilnehmer_nachname?.[0] ?? '')}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground truncate">
                      {[a.fields.teilnehmer_vorname, a.fields.teilnehmer_nachname].filter(Boolean).join(' ') || '—'}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {a.fields.teilnehmer_email ?? a.fields.teilnehmer_telefon ?? ''}
                    </p>
                  </div>
                  {a.fields.anmeldedatum && (
                    <Badge variant="outline" className="shrink-0 text-xs">
                      {formatDate(a.fields.anmeldedatum)}
                    </Badge>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Dialogs */}
      <KurseDialog
        open={kurseDialogOpen}
        onClose={() => { setKurseDialogOpen(false); setEditKurs(null); }}
        onSubmit={async (fields) => {
          if (editKurs) {
            await LivingAppsService.updateKurseEntry(editKurs.record_id, fields);
          } else {
            await LivingAppsService.createKurseEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editKurs?.fields}
        kursleiterList={kursleiter}
        enablePhotoScan={AI_PHOTO_SCAN['Kurse']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Kurse']}
      />

      <AnmeldungenDialog
        open={anmeldungDialogOpen}
        onClose={() => { setAnmeldungDialogOpen(false); setAnmeldungKursId(null); }}
        onSubmit={async (fields) => {
          await LivingAppsService.createAnmeldungenEntry(fields);
          fetchAll();
        }}
        defaultValues={anmeldungKursId ? { kurs: createRecordUrl(APP_IDS.KURSE, anmeldungKursId) } : undefined}
        kurseList={kurse}
        enablePhotoScan={AI_PHOTO_SCAN['Anmeldungen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Anmeldungen']}
      />

      <ConfirmDialog
        open={!!deleteKursTarget}
        title="Kurs löschen"
        description={`Möchtest du „${deleteKursTarget?.fields.kursname ?? 'diesen Kurs'}" wirklich löschen? Alle zugehörigen Daten gehen verloren.`}
        onConfirm={handleDeleteKurs}
        onClose={() => setDeleteKursTarget(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
