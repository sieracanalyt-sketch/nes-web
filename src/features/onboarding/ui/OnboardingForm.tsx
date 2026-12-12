'use client';
import { useState, useTransition } from 'react';
import { Button, Card, CharCount, FieldError, inputClass, Label } from '@/shared/ui';
import { submitOnboarding } from '../actions';
import { SLOT_LABELS, SLOT_OPTIONS } from '../domain';

type YN = 'si' | 'no' | '';

function YesNo({ id, label, value, onChange }: { id: string; label: string; value: YN; onChange: (v: YN) => void }) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm text-ink-2">{label}</legend>
      <div className="flex gap-2" id={id}>
        {(['si', 'no'] as const).map((v) => (
          <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={`rounded-md border px-4 py-1.5 text-sm transition-colors ${value === v ? 'border-white/40 text-ink' : 'border-line text-ink-2 hover:border-white/20'}`}>
            {v === 'si' ? 'Sí' : 'No'}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function OnboardingForm({ defaultName }: { defaultName: string }) {
  const [displayName, setName] = useState(defaultName);
  const [phone, setPhone] = useState('');
  const [examDates, setExamDates] = useState('');
  const [slots, setSlots] = useState<string[]>([]);
  const [talks, setTalks] = useState<YN>('');
  const [show, setShow] = useState<YN>('');
  const [sell, setSell] = useState<YN>('');
  const [fear, setFear] = useState('');
  const [consentChat, setConsentChat] = useState(false);
  const [consentRec, setConsentRec] = useState(false);
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const [pending, start] = useTransition();

  const toggle = (s: string) => setSlots(slots.includes(s) ? slots.filter((x) => x !== s) : [...slots, s]);

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const r = await submitOnboarding({
            displayName,
            phone,
            examDates,
            slots,
            talksToCustomers: talks,
            hasSomethingToShow: show,
            willSellOrPitch: sell,
            biggestFear: fear,
            consentChatAnalysis: consentChat,
            consentCallRecording: consentRec,
          });
          if (r && !r.ok) setError(r.error);
        });
      }}
    >
      <Card title="Cómo te llamo y dónde te escribo">
        <div className="space-y-3">
          <div>
            <Label htmlFor="displayName">Nombre que verá tu Núcleo</Label>
            <input id="displayName" maxLength={80} value={displayName} onChange={(e) => setName(e.target.value)} className={inputClass} />
            <CharCount value={displayName} max={80} />
          </div>
          <div>
            <Label htmlFor="phone">Tu WhatsApp</Label>
            <input id="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="600 11 22 33" className={inputClass} />
            <FieldError message={error?.field === 'phone' ? error.message : undefined} />
            <p className="mt-1 text-xs text-ink-3">Solo lo veo yo, para meterte en el grupo de tu Núcleo. Si no es de España, ponlo con el prefijo (+52…).</p>
          </div>
        </div>
      </Card>

      <Card title="Hueco fijo para la llamada semanal" subtitle="Marca todos los que te vayan siempre. Fijo la llamada antes de empezar: nunca se organiza en el chat.">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {SLOT_OPTIONS.map((s) => (
            <button key={s} type="button" aria-pressed={slots.includes(s)} onClick={() => toggle(s)} className={`rounded-md border px-3 py-2 text-sm transition-colors ${slots.includes(s) ? 'border-white/40 text-ink' : 'border-line text-ink-2 hover:border-white/20'}`}>
              {SLOT_LABELS[s]}
            </button>
          ))}
        </div>
      </Card>

      <Card title="Tu proyecto ahora" subtitle="Con esto elijo la llamada grande de la semana 6 de tu Núcleo.">
        <div className="space-y-4">
          <YesNo id="q1" label="¿Ya hablas con clientes?" value={talks} onChange={setTalks} />
          <YesNo id="q2" label="¿Tienes algo que se pueda ver: web, app, Reels…?" value={show} onChange={setShow} />
          <YesNo id="q3" label="¿Vas a vender, presentar o hacer una llamada de venta en estas 8 semanas?" value={sell} onChange={setSell} />
          <div>
            <Label htmlFor="fear">¿Qué te da más miedo ahora mismo?</Label>
            <select id="fear" value={fear} onChange={(e) => setFear(e.target.value)} className={inputClass}>
              <option value="">Elige una</option>
              <option value="selling">Vender</option>
              <option value="showing">Enseñar mi trabajo</option>
              <option value="deciding">Decidir qué construir</option>
            </select>
          </div>
        </div>
      </Card>

      <Card title="Exámenes o viajes" subtitle="Opcional. Así sé cuándo vas a necesitar un comodín.">
        <Label htmlFor="examDates">Fechas en estas 8 semanas en las que vas a ir justo</Label>
        <input id="examDates" maxLength={280} value={examDates} onChange={(e) => setExamDates(e.target.value)} placeholder="Exámenes del 18 al 29 de enero" className={inputClass} />
        <CharCount value={examDates} max={280} />
      </Card>

      <Card title="Permisos (opcionales)" subtitle="Puedes cambiarlos escribiéndome. Nada de esto es obligatorio para entrar.">
        <label className="flex items-start gap-2 text-sm text-ink-2">
          <input type="checkbox" checked={consentChat} onChange={(e) => setConsentChat(e.target.checked)} className="mt-1" />
          <span>
            Acepto que exporte el chat de WhatsApp del Núcleo cada semana para medir cómo va el grupo (mensajes por persona, cuánto se habla de horarios). Solo lo veo yo. Deja desactivada la «privacidad avanzada del chat» para que se pueda exportar.
          </span>
        </label>
        <label className="mt-3 flex items-start gap-2 text-sm text-ink-2">
          <input type="checkbox" checked={consentRec} onChange={(e) => setConsentRec(e.target.checked)} className="mt-1" />
          <span>Acepto que se graben las llamadas de las semanas 1, 2, 4 y 8 para sacar la transcripción. El vídeo se borra a los 30 días y nunca se graba la parte de bloqueos anónimos.</span>
        </label>
      </Card>

      <FieldError message={error && error.field !== 'phone' ? error.message : undefined} />
      <Button type="submit" pending={pending} className="w-full sm:w-auto">Guardar y entrar</Button>
    </form>
  );
}
