"""Weekly metrics from a WhatsApp group export (chat.txt, "Export chat > Without media").

Usage: python3 -I whatsapp_metrics.py chat.txt [organizer_name]
organizer_name defaults to "You" (how WhatsApp labels the person who exported).
Prints one block per ISO week plus a whole-group summary. Reads only; sends nothing.
"""
import re, sys, collections, datetime

LINE = re.compile(r'^\[(\d+)/(\d+)/(\d+), (\d+):(\d+):(\d+) (AM|PM)\] (?:- )?(.*?): (.*)$')
SCHED = re.compile(r'llamada|lettuce|meet\.google|discord|agendar|os viene|qu[eé] d[ií]a|a las \d|\d{1,2}:\d{2}|ma[ñn]ana a', re.I)
CHECKIN = re.compile(r'check[\s-]?in|objetivo', re.I)
PROOF = re.compile(r'<image omitted>|<video omitted>|https?://', re.I)

def parse(path):
    msgs = []
    for raw in open(path, encoding='utf-8'):
        raw = raw.rstrip('\n')
        m = LINE.match(raw)
        if m:
            mo, d, y, h, mi, s, ap, who, txt = m.groups()
            h = int(h) % 12 + (12 if ap == 'PM' else 0)
            y = int(y); y = y + 2000 if y < 100 else y
            msgs.append({'t': datetime.datetime(y, int(mo), int(d), h, int(mi)), 'who': who, 'txt': txt})
        elif msgs:
            msgs[-1]['txt'] += '\n' + raw
    return msgs

def main():
    path = sys.argv[1]; org = sys.argv[2] if len(sys.argv) > 2 else 'You'
    msgs = parse(path)
    if not msgs:
        print('No messages parsed: check the export date format.'); return
    people = sorted({m['who'] for m in msgs})
    weeks = collections.OrderedDict()
    for m in msgs:
        weeks.setdefault(m['t'].strftime('%G-W%V'), []).append(m)
    for wk, ms in weeks.items():
        n = len(ms)
        org_n = sum(1 for m in ms if m['who'] == org)
        sched_n = sum(1 for m in ms if SCHED.search(m['txt']))
        checkins = sorted({m['who'] for m in ms if CHECKIN.search(m['txt']) and len(m['txt']) > 40})
        proofs = collections.Counter(m['who'] for m in ms if PROOF.search(m['txt']) and m['who'] != org)
        active = {m['who'] for m in ms}
        silent = [p for p in people if p not in active]
        print(f'== {wk}: {n} messages')
        print(f'  organizer share: {org_n/n:.0%} (target under 25%)')
        print(f'  scheduling talk: {sched_n/n:.0%} (target near 0 once the slot is fixed)')
        print(f'  posted a goal/check-in: {", ".join(checkins) or "nobody"}')
        print(f'  members sharing links/images: {dict(proofs) or "none"}')
        print(f'  silent all week: {", ".join(silent) or "nobody"}')
    print('== Whole group')
    for p, c in collections.Counter(m['who'] for m in msgs).most_common():
        last = max(m['t'] for m in msgs if m['who'] == p)
        print(f'  {p}: {c} messages, last on {last:%Y-%m-%d}')
    print(f'  span: {msgs[0]["t"]:%Y-%m-%d} to {msgs[-1]["t"]:%Y-%m-%d}')

if __name__ == '__main__':
    main()
