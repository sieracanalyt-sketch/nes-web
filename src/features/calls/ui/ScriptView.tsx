import { Card } from '@/shared/ui';
import type { Script } from '../domain';

export function ScriptView({ script }: { script: Script }) {
  return (
    <Card title={script.title} subtitle={`${script.minutes} min · lo lee el capitán en voz alta`}>
      {script.notes && <p className="mb-3 text-xs text-ink-2">{script.notes}</p>}
      <ol className="space-y-2">
        {script.parts.map((p) => (
          <li key={p.min} className="grid grid-cols-[56px_1fr] gap-2 text-sm">
            <span className="font-mono text-xs text-ink-3">{p.min}</span>
            <span className="text-ink-2">{p.text}</span>
          </li>
        ))}
      </ol>
    </Card>
  );
}
