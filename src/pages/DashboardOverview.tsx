import { useMemo, useState } from 'react';
import { format, parseISO, subDays } from 'date-fns';
import { IconAlertTriangle, IconExternalLink, IconPlus, IconVolume, IconWind } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import type { LaermUndGeruchsmeldung } from '@/types/app';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatCard, StatCardRow } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { Button } from '@/components/ui/button';
import { MapWidget, type MapMarker, type MapLegendItem } from '@/components/widgets/MapWidget';
import { MeldungAbgebenQr } from '@/components/widgets/JoinQr';
import { useClock, gruss } from '@/lib/polish';
import { countOf } from '@/config/plan';
import { appLabel, dateFnsLocale, tx } from '@/i18n';

type Filter = 'all' | 'laerm' | 'geruch' | 'stark';

const isStrong = (r: LaermUndGeruchsmeldung) => r.fields.staerke?.key === 'staerke_4' || r.fields.staerke?.key === 'staerke_5';

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { umweltNewsletter, laermUndGeruchsmeldung } = data;
  const crud = useEntityCrud(data);
  const clock = useClock();
  const [filter, setFilter] = useState<Filter>('all');

  const { recent, laerm, geruch, strong, neuLaerm, neuGeruch } = useMemo(() => {
    const from30 = format(subDays(clock, 30), "yyyy-MM-dd'T'HH:mm");
    const from7 = format(subDays(clock, 7), "yyyy-MM-dd'T'HH:mm");
    const recent = laermUndGeruchsmeldung
      .filter(r => (r.fields.zeitpunkt ?? '') >= from30)
      .sort((a, b) => (b.fields.zeitpunkt ?? '').localeCompare(a.fields.zeitpunkt ?? ''));
    const laerm = recent.filter(r => r.fields.art?.key === 'laerm');
    const geruch = recent.filter(r => r.fields.art?.key === 'geruch');
    return {
      recent, laerm, geruch,
      strong: recent.filter(isStrong),
      neuLaerm: laerm.filter(r => (r.fields.zeitpunkt ?? '') >= from7).length,
      neuGeruch: geruch.filter(r => (r.fields.zeitpunkt ?? '') >= from7).length,
    };
  }, [laermUndGeruchsmeldung, clock]);

  const shown = filter === 'laerm' ? laerm : filter === 'geruch' ? geruch : filter === 'stark' ? strong : recent;
  const when = (r: LaermUndGeruchsmeldung) =>
    r.fields.zeitpunkt ? format(parseISO(r.fields.zeitpunkt), 'EEE dd.MM. HH:mm', { locale: dateFnsLocale() }) : '';

  const markers: MapMarker[] = shown.flatMap(r => {
    const geo = r.fields.ort;
    if (!geo) return [];
    const isLaerm = r.fields.art?.key === 'laerm';
    return [{
      id: `meldung:${r.record_id}`,
      lat: geo.lat,
      long: geo.long,
      title: `${r.fields.art?.label ?? ''} · ${tx('Stärke')} ${r.fields.staerke?.label ?? ''}`,
      subtitle: `${when(r)}${geo.info ? ` · ${geo.info}` : ''}`,
      tone: isStrong(r) ? 'destructive' : isLaerm ? 'primary' : 'warning',
      icon: isLaerm ? 'flag' : 'gas',
    } satisfies MapMarker];
  });

  const legend: MapLegendItem[] = [
    { label: tx('Lärm'), tone: 'primary', icon: 'flag' },
    { label: tx('Geruch'), tone: 'warning', icon: 'gas' },
    { label: tx('Stärke 4 und 5'), tone: 'destructive' },
  ];

  const newest = recent[0];
  const context = newest
    ? tx`Zuletzt gemeldet: ${newest.fields.art?.label ?? ''} (Stärke ${newest.fields.staerke?.label ?? ''}) ${newest.fields.ort?.info ?? ''} am ${when(newest)}.`
    : tx('In den letzten 30 Tagen ist keine Meldung eingegangen.');

  const newsletter = [...umweltNewsletter]
    .sort((a, b) => (b.createdat ?? '').localeCompare(a.createdat ?? ''))
    .slice(0, 6);

  const toggle = (f: Filter) => setFilter(cur => (cur === f ? 'all' : f));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">{context}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <a href="#/ansicht/karte-amt" target="_blank" rel="noreferrer">
              <IconExternalLink size={16} className="shrink-0" />
              {tx('Karte im Amt öffnen')}
            </a>
          </Button>
          {crud.laermUndGeruchsmeldung.canWrite && (
            <Button onClick={() => crud.laermUndGeruchsmeldung.openCreate({})}>
              <IconPlus size={16} className="shrink-0" />
              {tx('Meldung erfassen')}
            </Button>
          )}
        </div>
      </div>

      <DashboardGrid
        variant="split"
        kpis={
          <StatCardRow>
            <StatCard
              title={tx('Lärm')}
              value={laerm.length}
              description={tx`${neuLaerm} neu in 7 Tagen`}
              icon={<IconVolume size={18} className="text-muted-foreground" />}
              onClick={() => toggle('laerm')}
              active={filter === 'laerm'}
            />
            <StatCard
              title={tx('Geruch')}
              value={geruch.length}
              description={tx`${neuGeruch} neu in 7 Tagen`}
              icon={<IconWind size={18} className="text-muted-foreground" />}
              onClick={() => toggle('geruch')}
              active={filter === 'geruch'}
            />
            <StatCard
              title={tx('Stärke 4 und 5')}
              value={strong.length}
              description={strong.length > 0 ? tx('Zuerst prüfen') : tx('Nichts Auffälliges')}
              icon={<IconAlertTriangle size={18} className="text-muted-foreground" />}
              tone={strong.length > 0 ? 'destructive' : 'default'}
              onClick={() => toggle('stark')}
              active={filter === 'stark'}
            />
          </StatCardRow>
        }
        primary={
          <MapWidget
            markers={markers}
            legend={legend}
            onMarkerClick={m => {
              const rec = laermUndGeruchsmeldung.find(r => r.record_id === m.id.split(':')[1]);
              if (rec) crud.laermUndGeruchsmeldung.openDetail(rec);
            }}
          />
        }
        aside={
          <>
            <WorkList
              title={tx('Stärke 4 und 5')}
              items={strong.map(r => ({
                id: r.record_id,
                title: `${r.fields.art?.label ?? ''} · ${tx('Stärke')} ${r.fields.staerke?.label ?? ''}`,
                secondLine: (
                  <>
                    <span className="font-medium text-destructive">{when(r)}</span>
                    <span className="text-muted-foreground"> · {r.fields.ort?.info ?? ''}</span>
                  </>
                ),
              }))}
              onItemClick={id => {
                const r = laermUndGeruchsmeldung.find(x => x.record_id === id);
                if (r) crud.laermUndGeruchsmeldung.openDetail(r);
              }}
              empty={{ text: tx('Keine starken Meldungen in den letzten 30 Tagen.') }}
              max={5}
            />
            <WorkList
              title={appLabel('umwelt_newsletter')}
              items={newsletter.map(n => ({
                id: n.record_id,
                title: `${n.fields.vorname ?? ''} ${n.fields.nachname ?? ''}`.trim(),
                secondLine: (
                  <>
                    <span className="text-muted-foreground">{n.fields.email ?? ''}</span>
                    <span className={n.fields.einwilligung ? ' font-medium text-emerald-600' : ' font-medium text-amber-600'}>
                      {' · '}{n.fields.einwilligung ? tx('Einwilligung liegt vor') : tx('Ohne Einwilligung')}
                    </span>
                  </>
                ),
              }))}
              onItemClick={id => {
                const n = umweltNewsletter.find(x => x.record_id === id);
                if (n) crud.umweltNewsletter.openDetail(n);
              }}
              empty={
                crud.umweltNewsletter.canWrite
                  ? { text: tx('Noch keine Anmeldungen.'), action: { label: tx('Abonnent anlegen'), onClick: () => crud.umweltNewsletter.openCreate({}) } }
                  : { text: tx('Noch keine Anmeldungen.') }
              }
              max={6}
            />
            <div className="flex items-center gap-4 overflow-hidden rounded-2xl bg-card p-4">
              <MeldungAbgebenQr size={96} />
              <p className="min-w-0 text-sm text-muted-foreground">
                {tx('Dieser Code führt Bürger zum Meldeformular.')} {countOf('laerm_und_geruchsmeldung', recent.length, appLabel('laerm_und_geruchsmeldung'))} {tx('in 30 Tagen')}
              </p>
            </div>
          </>
        }
      />
      {crud.surfaces}
    </div>
  );
}
