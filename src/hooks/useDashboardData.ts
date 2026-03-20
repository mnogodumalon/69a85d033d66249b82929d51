import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Anmeldungen, Kursleiter, Kurse } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [anmeldungen, setAnmeldungen] = useState<Anmeldungen[]>([]);
  const [kursleiter, setKursleiter] = useState<Kursleiter[]>([]);
  const [kurse, setKurse] = useState<Kurse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [anmeldungenData, kursleiterData, kurseData] = await Promise.all([
        LivingAppsService.getAnmeldungen(),
        LivingAppsService.getKursleiter(),
        LivingAppsService.getKurse(),
      ]);
      setAnmeldungen(anmeldungenData);
      setKursleiter(kursleiterData);
      setKurse(kurseData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const kursleiterMap = useMemo(() => {
    const m = new Map<string, Kursleiter>();
    kursleiter.forEach(r => m.set(r.record_id, r));
    return m;
  }, [kursleiter]);

  const kurseMap = useMemo(() => {
    const m = new Map<string, Kurse>();
    kurse.forEach(r => m.set(r.record_id, r));
    return m;
  }, [kurse]);

  return { anmeldungen, setAnmeldungen, kursleiter, setKursleiter, kurse, setKurse, loading, error, fetchAll, kursleiterMap, kurseMap };
}