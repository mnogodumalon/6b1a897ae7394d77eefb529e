import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { tx } from '@/i18n';
import { labelOf } from '@/lib/journey/rules';
import type { JourneyRecord } from '@/lib/journey';
import { useMeldekartePage } from '@/lib/journey/pages/Meldekarte';
import { ChoiceGroup } from '@/components/blocks/ChoiceGroup';
import { MapWidget } from '@/components/widgets/MapWidget';
import { PublicShell } from '@/components/PublicShell';

const ENTITY = 'laerm_und_geruchsmeldung' as const;

export default function MeldekarteView() {
  const page = useMeldekartePage();
  const l = page.list;

  if (page.state === 'loading') return <PublicShell loading />;
  if (page.state === 'missing-link') {
    return (
      <PublicShell>
        <p className="text-sm" role="alert" data-public-link-invalid="">
          {tx('Dieser Link ist unvollständig. Bitte öffne den Link, den du bekommen hast.')}
        </p>
      </PublicShell>
    );
  }
  if (page.state === 'unavailable') {
    return (
      <PublicShell>
        <div className="flex flex-col items-start gap-3" role="alert">
          <p className="text-sm">{tx('Die Seite konnte gerade nicht geladen werden.')}</p>
          <Button type="button" variant="outline" className="min-h-11 min-w-11" onClick={page.retry}>{tx('Erneut versuchen')}</Button>
        </div>
      </PublicShell>
    );
  }

  const records = l.records;
  const strength = (r: JourneyRecord) => {
    const k = l.chosen && l.text(r, 'staerke');
    return k || '';
  };
  const strengthNum = (r: JourneyRecord) => {
    const m = /(\d)/.exec(String(r.fields.staerke && typeof r.fields.staerke === 'object' ? (r.fields.staerke as { key?: string }).key ?? '' : r.fields.staerke ?? ''));
    return m ? Number(m[1]) : 0;
  };
  const title = (r: JourneyRecord) => l.text(r, 'art') || '—';
  const sub = (r: JourneyRecord) => [l.text(r, 'zeitpunkt'), strength(r) ? `${labelOf(ENTITY, 'staerke').split(' ')[0]} ${strength(r)}` : ''].filter(Boolean).join(' · ');

  const markers = records.flatMap(r => {
    const p = l.place(r);
    if (!p) return [];
    const n = strengthNum(r);
    return [{
      id: r.id, lat: p.lat, long: p.long,
      title: title(r),
      subtitle: sub(r),
      tone: (n >= 4 ? 'destructive' : n === 3 ? 'warning' : 'default') as 'destructive' | 'warning' | 'default',
    }];
  });

  const filters = ['art', 'staerke'].map(f => (
    <div key={f} className="flex flex-col gap-1" data-list-filter={f}>
      <span className="text-sm font-medium" id={`filter-${f}-label`}>{labelOf(ENTITY, f)}</span>
      <ChoiceGroup
        id={`filter-${f}`}
        aria-labelledby={`filter-${f}-label`}
        value={l.chosen[f] ?? null}
        onChange={v => l.choose(f, v)}
        options={l.options(f)}
        allowClear
      />
    </div>
  ));

  let shown: ReactNode;
  if (records.length === 0) {
    shown = (
      <p className="text-sm text-muted-foreground" data-list-empty="">
        {l.total > 0 ? tx('Nichts gefunden. Ändere die Auswahl.') : tx('In den letzten 30 Tagen wurde nichts gemeldet.')}
      </p>
    );
  } else {
    shown = (
      <div className="flex flex-col gap-4">
        {markers.length > 0 ? (
          <div className="h-80 overflow-hidden rounded-2xl border border-border sm:h-[28rem]" data-list-map="">
            <MapWidget markers={markers} />
          </div>
        ) : null}
        <ul className="grid gap-3 sm:grid-cols-2" data-list-records="cards">
          {records.map(r => (
            <li key={r.id} className="rounded-2xl border border-border bg-card p-4" data-list-record={r.id}>
              <p className="text-lg font-semibold leading-snug">{title(r)}</p>
              <dl className="mt-1 flex flex-col gap-0.5 text-sm">
                {['zeitpunkt', 'staerke'].map(k => {
                  const t = l.text(r, k);
                  return t ? (
                    <div key={k} className="flex flex-wrap gap-x-2">
                      <dt className="text-[var(--text-subtle)]">{labelOf(ENTITY, k)}</dt>
                      <dd>{t}</dd>
                    </div>
                  ) : null;
                })}
              </dl>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <PublicShell
      title={page.heading}
      description={tx('Alle Meldungen zu Lärm und Gerüchen der letzten 30 Tage auf einen Blick, ohne Namen der Melder.')}
      head="invitation"
      eyebrow={tx('Industriegebiet im Blick')}
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-3" data-list-narrow="">{filters}</div>
        <p className="text-sm text-muted-foreground" aria-live="polite" data-list-count="">
          {records.length === 1 ? tx('1 Meldung') : tx('{n} Meldungen').replace('{n}', String(records.length))}
        </p>
        {shown}
      </div>
    </PublicShell>
  );
}
