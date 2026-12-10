/**
 * src/pages/views/KarteAmtView.tsx — „Meldekarte (Bildschirm im Amt)“, bare route #/ansicht/karte-amt.
 * Live (60 s) map of all reports of the last 30 days: Art, Zeitpunkt, Stärke — never names or e-mail.
 */
import { useMemo } from 'react';
import { format, parseISO } from 'date-fns';
import { useLiveRecords } from '@/hooks/useLiveRecords';
import { MapWidget, type MapMarker, type MapLegendItem } from '@/components/widgets/MapWidget';
import { MeldungAbgebenQr } from '@/components/widgets/JoinQr';
import { countOf } from '@/config/plan';
import { appLabel, dateFnsLocale, tx } from '@/i18n';

export default function KarteAmtView() {
  const live = useLiveRecords('laerm_und_geruchsmeldung', { intervalMs: 60000, query: { filter: "r.v_zeitpunkt >= now() - days(30)" } });
  const rows = live.records;

  const markers: MapMarker[] = useMemo(() => rows.flatMap(r => {
    const geo = r.fields.ort;
    if (!geo) return [];
    const strong = (r.fields.staerke?.key ?? '') === 'staerke_4' || r.fields.staerke?.key === 'staerke_5';
    const isLaerm = r.fields.art?.key === 'laerm';
    const when = r.fields.zeitpunkt ? format(parseISO(r.fields.zeitpunkt), 'EEE dd.MM.yyyy HH:mm', { locale: dateFnsLocale() }) : '';
    const level = r.fields.staerke?.label ?? '';
    return [{
      id: `meldung:${r.record_id}`,
      lat: geo.lat,
      long: geo.long,
      title: `${r.fields.art?.label ?? ''} · ${tx('Stärke')} ${level}`,
      subtitle: when,
      tone: strong ? 'destructive' : isLaerm ? 'primary' : 'warning',
      icon: isLaerm ? 'flag' : 'gas',
    } satisfies MapMarker];
  }), [rows]);

  const legend: MapLegendItem[] = [
    { label: tx('Lärm'), tone: 'primary', icon: 'flag' },
    { label: tx('Geruch'), tone: 'warning', icon: 'gas' },
    { label: tx('Stärke 4 und 5'), tone: 'destructive' },
  ];

  return (
    <main className="flex h-dvh flex-col gap-4 bg-background p-6 text-foreground">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-semibold" style={{ fontSize: 'clamp(2rem, 4.5vh, 4.5rem)' }}>{tx('Meldekarte (Bildschirm im Amt)')}</h1>
        <div className="flex flex-wrap items-center gap-6" style={{ fontSize: 'clamp(1.25rem, 2.2vh, 2.25rem)' }}>
          <span className="inline-flex items-center gap-2 font-medium">
            <span className={`inline-block h-4 w-4 rounded-full ${live.stale ? 'bg-amber-500' : 'bg-emerald-500'}`} aria-hidden />
            {live.stale ? tx('Veraltet') : tx('Live')}
          </span>
          <span className="font-medium">
            {countOf('laerm_und_geruchsmeldung', rows.length, appLabel('laerm_und_geruchsmeldung'))} {tx('in den letzten 30 Tagen')}
          </span>
        </div>
      </header>

      {live.error && rows.length === 0 ? (
        <p role="alert" data-live-error className="text-destructive" style={{ fontSize: 'clamp(1.5rem, 2.8vh, 3rem)' }}>
          {live.unauthorized ? tx('Bitte melde dich an, um diese Ansicht zu sehen.') : tx('Die Daten konnten nicht geladen werden.')}
        </p>
      ) : (
        <div className="flex min-h-0 flex-1 gap-6">
          <div className="relative min-h-0 min-w-0 flex-1 [&>*]:h-full">
            <MapWidget markers={markers} legend={legend} />
            {!live.loading && rows.length === 0 && (
              <p className="absolute left-1/2 top-6 z-[500] -translate-x-1/2 rounded-xl bg-card px-6 py-3 font-medium shadow-lg" style={{ fontSize: 'clamp(1.5rem, 2.8vh, 3rem)' }}>
                {tx('Keine Meldungen in den letzten 30 Tagen')}
              </p>
            )}
          </div>
          <aside className="hidden w-[22vw] shrink-0 flex-col items-center justify-center gap-4 rounded-2xl bg-card p-6 text-center lg:flex">
            <p className="font-medium" style={{ fontSize: 'clamp(1.25rem, 2.2vh, 2.25rem)' }}>{tx('Störung melden')}</p>
            <MeldungAbgebenQr size="24vh" />
          </aside>
        </div>
      )}
    </main>
  );
}
