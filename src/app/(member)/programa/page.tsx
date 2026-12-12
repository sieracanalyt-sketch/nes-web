import { program, ProgramStrip, SCRIPTS, ScriptView, WILDCARDS } from '@/features/calls';
import { getCohortContext, weekOf } from '@/features/cohort';
import { requireMemberPage } from '@/shared/auth';
import { Card } from '@/shared/ui';

export default async function ProgramaPage() {
  const member = await requireMemberPage();
  const ctx = member.nucleo_id ? await getCohortContext(member.nucleo_id) : null;
  const week = ctx ? weekOf(ctx.cohort.starts_on, new Date()) : 0;
  const weeks = program(ctx?.nucleo.week6_call ?? null);
  const current = weeks.find((w) => w.week === week) ?? weeks[0];
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Llamadas</h1>
      <ProgramStrip weeks={weeks} current={week} />
      <div className="grid gap-4 lg:grid-cols-2">
        <ScriptView script={SCRIPTS[current.scriptId]} />
        <Card title="Guía del capitán">
          <ul className="list-disc space-y-1.5 pl-4 text-sm text-ink-2">
            <li>Empieza en punto, aunque seáis 3.</li>
            <li>Lee en voz alta el tiempo de cada parte. Corta a quien pase de 2 minutos.</li>
            <li>Corta las palabras vagas («bastante», «pronto»): pregunta «¿cuántos?» o «¿cuándo exactamente?».</li>
            <li>Nunca ordenes a nadie. A quien falló no se le dan consejos: solo «¿qué vas a cambiar?».</li>
            <li>Solo temas del proyecto. Si alguien está mal de verdad: díselo a Asier después de la llamada (emergencia: 024).</li>
          </ul>
          <h3 className="mb-1.5 mt-4 text-xs font-medium text-ink-3">Comodines del capitán (cualquier semana normal)</h3>
          <ul className="space-y-1.5 text-sm">
            {WILDCARDS.map((w) => (
              <li key={w.name}>
                <span className="text-ink">{w.name}</span> <span className="text-ink-3">· {w.when}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      {current.scriptId !== 'normal' && <ScriptView script={SCRIPTS.normal} />}
    </div>
  );
}
