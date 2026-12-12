import type { Week6Call } from '@/features/onboarding/domain';

export type CallKind = 'kickoff' | 'big' | 'normal' | 'demo';
export type ProgramWeek = { week: number; kind: CallKind; name: string; summary: string; scriptId: string };

export const WEEK6_NAMES: Record<Week6Call, string> = {
  tough_client: 'Ensayo con cliente difícil',
  video_review: 'Revisión de vídeo',
  live_client: 'Cliente en directo',
};

/** The 8-week season: 3 fixed big calls (wk 2, 4, 8) + 1 picked per Núcleo (wk 6). */
export function program(week6: Week6Call | null): ProgramWeek[] {
  const w6 = week6 ?? 'video_review';
  return [
    { week: 1, kind: 'kickoff', name: 'Arranque', summary: 'Historias de 90 s, normas, premortem y binomios. 60 min.', scriptId: 'kickoff' },
    { week: 2, kind: 'big', name: 'Sprint de mensajes', summary: '25 min en silencio mandando mensajes reales. Mín. 10 (setters: 30).', scriptId: 'message_sprint' },
    { week: 3, kind: 'normal', name: 'Llamada normal + bloqueos anónimos', summary: 'Marcador, retro y 2 hot seats.', scriptId: 'normal' },
    { week: 4, kind: 'big', name: 'Feedback sin ti + media parte', summary: 'El grupo habla de tu caso con tu cámara apagada.', scriptId: 'feedback_without_you' },
    { week: 5, kind: 'normal', name: 'Llamada normal + rotan binomios', summary: 'Marcador, retro y 2 hot seats.', scriptId: 'normal' },
    { week: 6, kind: 'big', name: WEEK6_NAMES[w6], summary: 'Elegida para tu Núcleo según el formulario.', scriptId: w6 },
    { week: 7, kind: 'normal', name: 'Llamada normal + carta a la cohorte 2', summary: 'Marcador, retro y 2 hot seats.', scriptId: 'normal' },
    { week: 8, kind: 'demo', name: 'Demo day (ganado)', summary: 'Presenta quien siguió subiendo pruebas después de la semana 4.', scriptId: 'demo_day' },
  ];
}

export type ScriptPart = { min: string; text: string };
export type Script = { title: string; minutes: number; notes?: string; parts: ScriptPart[] };

export const SCRIPTS: Record<string, Script> = {
  normal: {
    title: 'Llamada normal',
    minutes: 45,
    notes: 'Empieza en punto aunque seáis 3. Corta a quien pase de 2 min. Nunca se ordena a nadie.',
    parts: [
      { min: '0-3', text: 'Apertura: una palabra + energía 1-10 cada uno.' },
      { min: '3-8', text: 'Marcador desde la página del Núcleo: total vs meta y el sí/no de cada uno. A quien falló solo se le pregunta «¿qué vas a cambiar?».' },
      { min: '8-16', text: 'Retro: el capitán abre con su propio fallo. 1 min cada uno: planeado, pasó, cambio.' },
      { min: '16-40', text: '2 hot seats × 12 min: problema 2 · preguntas en el chat del Meet 2 · ronda «yo en tu lugar…» 3 (quien presenta solo apunta) · elige 1-3 ideas 2 · 60 s en silencio para escribir 2 acciones · nombra la mejor pregunta.' },
      { min: '40-45', text: 'Cada uno dice su objetivo del lunes en una frase.' },
    ],
  },
  kickoff: {
    title: 'Arranque',
    minutes: 60,
    parts: [
      { min: '0-5', text: 'Bienvenida.' },
      { min: '5-25', text: 'La historia de cada uno en 90 segundos.' },
      { min: '25-40', text: 'Normas por defecto: el grupo añade una y quita una.' },
      { min: '40-50', text: 'Premortem: «Es marzo y no lo has conseguido. ¿Por qué?» 2 razones cada uno.' },
      { min: '50-55', text: 'Se anuncian los binomios.' },
      { min: '55-60', text: 'Cada uno escribe su primer objetivo en la app durante la llamada.' },
    ],
  },
  message_sprint: {
    title: 'Sprint de mensajes',
    minutes: 45,
    notes: '«Programar» no cuenta. Cada mensaje, personalizado. Las respuestas se cuentan en el marcador de la semana 3.',
    parts: [
      { min: '0-5', text: 'Cada uno dice qué va a pedir, a quién y cuántos (mín. 10; setters y closers: 30).' },
      { min: '5-30', text: 'Silencio, cámaras encendidas, micros apagados. Progreso en el chat («3/10»).' },
      { min: '30-38', text: 'Cada uno lee su mejor mensaje; el grupo arregla el peor en 1 min.' },
      { min: '38-45', text: 'Recuento con capturas y se escribe el seguimiento de 48 h.' },
    ],
  },
  feedback_without_you: {
    title: 'Feedback sin ti + media parte',
    minutes: 45,
    notes: 'Regla en voz alta: «amable y verdadero».',
    parts: [
      { min: '0-5', text: 'Se lee la regla.' },
      { min: '5-35', text: '2 casos × 15 min: problema 2 · preguntas 3 · quien presenta apaga cámara y micro y el resto habla del caso como si no estuviera 7 · vuelve: qué le ha servido + una acción con fecha 3.' },
      { min: '35-45', text: 'Media parte: cada uno dice mantener / recortar / cambiar su meta de 8 semanas.' },
    ],
  },
  video_review: {
    title: 'Revisión de vídeo',
    minutes: 45,
    notes: 'El vídeo va al WhatsApp antes de las 20:00 del día anterior o se pierde el turno.',
    parts: [
      { min: '0-36', text: '3 personas × 12 min: 3 min de vídeo en silencio · 6 min donde cualquiera dice «stop» en un segundo exacto («en el 0:42 dudas») · 3 min: elige 2 arreglos.' },
      { min: '36-45', text: 'Cada uno escribe su cambio y la fecha.' },
    ],
  },
  tough_client: {
    title: 'Ensayo con cliente difícil',
    minutes: 45,
    notes: 'El cliente se juega con un personaje escrito («no tengo tiempo», «ya uso algo», «muy caro»). La prueba de la llamada real va la semana siguiente.',
    parts: [
      { min: '0-19', text: 'Ensayo 1: contexto 1 · toma 1 5 · notas con la checklist (¿preguntó más de lo que habló? ¿pidió algo concreto? ¿frase más floja?) 4 · toma 2 5 · qué mejoró + fecha real 4.' },
      { min: '19-38', text: 'Ensayo 2, igual.' },
      { min: '38-45', text: 'Fechas reales en el chat.' },
    ],
  },
  live_client: {
    title: 'Cliente en directo',
    minutes: 45,
    notes: 'Cliente reservado la semana anterior, con permiso, sin grabar. Reservad siempre 2 por si uno cancela.',
    parts: [
      { min: '0-5', text: 'Hipótesis + 3 preguntas; el grupo tacha las de «¿lo usarías?».' },
      { min: '5-25', text: 'Entrevista real; quien escucha, cámara apagada, apuntando frases exactas.' },
      { min: '25-40', text: 'Se va el cliente. Cada uno: la frase que más le sorprendió + un error de la entrevista.' },
      { min: '40-45', text: 'Qué hipótesis cambia.' },
    ],
  },
  demo_day: {
    title: 'Demo day',
    minutes: 45,
    notes: 'Solo presenta quien siguió subiendo pruebas después de la semana 4.',
    parts: [
      { min: '0-5', text: 'Marcador de la cohorte.' },
      { min: '5-41', text: 'Demos × 6 min: semana 1 vs hoy en pantalla 3 · preguntas 2 · próximas 4 semanas 1.' },
      { min: '41-45', text: 'Gracias con nombre.' },
    ],
  },
};

export const WILDCARDS = [
  { name: 'Consejo de un problema', when: 'Alguien lleva 3 semanas atascado.' },
  { name: 'Ensayo con cliente difícil', when: 'Alguien tiene una venta o pitch real en 14 días. También en binomio, 15 min fuera de la llamada.' },
  { name: 'Post-mortem', when: 'El Núcleo pide algo distinto.' },
];
