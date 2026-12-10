import { useEffect, useRef, type ReactNode } from 'react';
import { IconArrowLeft, IconLoader2 } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { tx } from '@/i18n';
import { useMeldungAbgebenPage } from '@/lib/journey/pages/MeldungAbgeben';
import type { StepForm } from '@/lib/journey/useStepForm';
import { Bound } from '@/components/blocks/Bound';
import { FieldErrorSummary } from '@/components/blocks/FieldErrorSummary';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessCard } from '@/components/blocks/SuccessStep';
import { PublicShell } from '@/components/PublicShell';
import { CustomSlot } from '@/components/public/CustomSlot';

const SLUG = 'meldung-abgeben';

export default function MeldungAbgebenView() {
  const page = useMeldungAbgebenPage();
  const design = {
    lead: tx('Melden Sie Lärm oder Geruch in drei kurzen Schritten: Was, Wo, Wer.'),
    question: tx('Möchten Sie den Umwelt-Newsletter erhalten? Dann tragen Sie hier Ihre Daten ein.'),
    send: tx('Meldung absenden'),
    thanks: tx('Vielen Dank, Ihre Meldung ist beim Umweltamt eingegangen.'),
    another: tx('Weitere Meldung abgeben'),
    head: 'plain' as const,
    labels: {
      vorname: tx('Vorname'),
      nachname: tx('Nachname'),
      email: tx('E-Mail-Adresse'),
      einwilligung: tx('Ich möchte den Umwelt-Newsletter per E-Mail erhalten.'),
    } as Record<string, string>,
    placeholders: {
      vorname: tx('z. B. Anna'),
      nachname: tx('z. B. Müller'),
      email: tx('name@beispiel.de'),
    } as Record<string, string>,
  };
  const e = page.entry;
  const thanksRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (page.state === 'sent') thanksRef.current?.focus?.();
  }, [page.state]);

  if (page.state === 'loading') return <PublicShell loading />;
  if (page.state === 'unavailable') {
    return (
      <PublicShell>
        <div className="flex flex-col items-start gap-3" role="alert">
          <p className="text-base">{tx('Die Seite konnte gerade nicht geladen werden.')}</p>
          <Button type="button" variant="outline" className="min-h-11" onClick={page.retry}>{tx('Erneut versuchen')}</Button>
        </div>
      </PublicShell>
    );
  }
  if (page.state === 'missing-link') {
    return (
      <PublicShell>
        <p className="text-base" role="alert" data-public-link-invalid="">
          {page.base.linkedId
            ? tx('Dieser Link ist nicht mehr gültig. Bitte den aktuellen Link oder QR-Code verwenden.')
            : tx('Dieser Link ist unvollständig. Bitte öffnen Sie den Link, den Sie bekommen haben.')}
        </p>
      </PublicShell>
    );
  }

  let body: ReactNode;
  if (e.uncertain && page.state !== 'sent') {
    body = (
      <div className="flex flex-col items-start gap-3" role="alert">
        <p className="text-base">{e.uncertain}</p>
        <Button type="button" variant="outline" className="min-h-11" onClick={page.retry}>{tx('Neu laden')}</Button>
      </div>
    );
  } else if (page.state === 'empty') {
    body = (
      <div className="flex flex-col items-start gap-3">
        <p className="text-base text-muted-foreground">{tx('Gerade ist hier nichts auszufüllen. Bitte versuchen Sie es später noch einmal.')}</p>
        <Button type="button" variant="outline" className="min-h-11" onClick={page.retry}>{tx('Neu laden')}</Button>
      </div>
    );
  } else if (page.state === 'sent') {
    body = (
      <SuccessCard focusRef={thanksRef} tabIndex={-1} className="outline-none" role="status"
        heading={design.thanks || tx('Vielen Dank, Ihre Meldung ist beim Umweltamt eingegangen.')}
        rows={e.sent.map(row => ({ key: row.key, label: row.label, value: row.value }))}
        actions={(
          <Button type="button" variant="outline" className="min-h-11" onClick={e.another} data-journey-again="">
            {design.another || tx('Weitere Meldung abgeben')}
          </Button>
        )} />
    );
  } else if (e.wizard) {
    const W = e.wizard;
    const fieldGrid = (keys: string[], of: StepForm, own: boolean): ReactNode => (
      <div className="grid gap-5 sm:grid-cols-2" data-entry-fields="">
        {keys.map(k => {
          if (of === e.form && !e.fields.includes(k)) return null;
          if (of === e.parent?.form && !e.parent.fields.includes(k)) return null;
          const fb = of === e.form ? e.fieldBlock(k) : null;
          const kind = of.rules[k]?.kind;
          const wide = kind === 'textarea' || kind === 'lookup' || kind === 'bool' || kind === 'geo' || kind === 'file' || kind === 'datetime';
          const drawn = (
            <Bound
              key={k}
              form={of}
              name={k}
              label={own ? design.labels[k] || undefined : undefined}
              placeholder={own ? design.placeholders[k] || undefined : undefined}
              className={wide ? 'sm:col-span-2' : undefined}
              rows={5}
            />
          );
          return fb ? <div key={k} className="sm:col-span-2"><CustomSlot slot={`${SLUG}/${fb.id}`} contract={fb} fallback={drawn} /></div> : drawn;
        })}
      </div>
    );
    const sendState = e.submit.offline ? (
      <p role="status" className="rounded-xl bg-muted px-3 py-2 text-base">
        {tx('Keine Verbindung — Ihre Eingaben sind gesichert. Sobald das Netz wieder da ist, werden sie automatisch gesendet.')}
      </p>
    ) : e.submit.limited ? (
      <p role="status" className="rounded-xl bg-muted px-3 py-2 text-base">{tx('Gerade sind viele gleichzeitig hier — es wird gleich noch einmal gesendet.')}</p>
    ) : null;
    const problems = (
      <>
        {e.submit.error ? <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-base text-destructive">{e.submit.error.message}</p> : null}
        {e.blocked ? <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-base text-destructive" data-entry-blocked="">{e.blocked}</p> : null}
      </>
    );
    const forms = [...(e.parent ? [e.parent.form] : []), e.form];
    body = (
      <div className="flex flex-col gap-6">
        <IntentWizardShell currentStep={W.step} onStepChange={W.go} forms={[e.form]} draftKey={W.draftKey} back={false} surface="plain">
          {W.steps.map((keys, i) => {
            const n = i + 1;
            const kind = W.kinds[i];
            const last = n === W.steps.length && !W.review;
            const title = page.stepTitles[i]
              || (kind === 'parent' ? e.parent?.label ?? '' : kind === 'children' ? e.children?.label ?? '' : kind === 'also' ? e.also?.label ?? '' : tx('Deine Angaben'));
            const isParent = kind === 'parent' && e.parent;
            return (
              <WizardStep key={`step-${n}`} label={title}>
                <form
                  onSubmit={ev => {
                    if (last) { void e.send(ev); return; }
                    ev.preventDefault();
                    ev.currentTarget.querySelector<HTMLButtonElement>('[data-journey-next]')?.click();
                  }}
                  noValidate
                  className="flex flex-col gap-5"
                  data-entry-state="form"
                  data-entry-step={n}
                >
                  {n === W.steps.length && design.question ? <p className="text-lg font-medium">{design.question}</p> : null}
                  {isParent ? fieldGrid(keys, e.parent!.form, false) : fieldGrid(keys, e.form, true)}
                  {last ? (
                    <>
                      {e.tried ? <FieldErrorSummary forms={forms} /> : null}
                      {sendState}
                      {problems}
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                        <Button type="button" variant="ghost" className="min-h-11 gap-1.5" onClick={() => W.go(n - 1)} data-journey-back="">
                          <IconArrowLeft size={16} aria-hidden="true" />{tx('Zurück')}
                        </Button>
                        <Button type="submit" disabled={e.submit.submitting} className="min-h-11 w-full sm:w-auto" data-journey-confirm="">
                          {e.submit.submitting ? <IconLoader2 size={16} stroke={1.5} className="mr-2 animate-spin" aria-hidden="true" /> : null}
                          {e.submit.submitting ? tx('Wird gesendet …') : (design.send || tx('Meldung absenden'))}
                        </Button>
                      </div>
                    </>
                  ) : (
                    <StepNav onNext={W.check} nextStepLabel={n === W.steps.length ? tx('Prüfen') : page.stepTitles[i + 1] || undefined} />
                  )}
                </form>
              </WizardStep>
            );
          })}
          {W.review ? (
            <WizardStep key="review" label={tx('Prüfen')}>
              <div className="flex flex-col gap-4">
                <SummaryStep
                  forms={e.parent ? [e.parent.form, e.form] : [e.form]}
                  submit={e.submit}
                  confirmLabel={design.send || undefined}
                  variants={[{ id: 'send', label: design.send || tx('Meldung absenden'), confirm: () => e.send() }]}
                />
                {problems}
              </div>
            </WizardStep>
          ) : null}
        </IntentWizardShell>
      </div>
    );
  } else {
    body = null;
  }

  return (
    <PublicShell title={page.heading} description={design.lead || page.lead || undefined} head={design.head}>
      {body}
    </PublicShell>
  );
}
