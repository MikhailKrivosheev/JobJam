export interface TimezoneOption {
  value: string;
  label: string;
  offsetMinutes: number;
}

function offsetOf(timeZone: string, at: Date): { minutes: number; label: string } {
  const part = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
    .formatToParts(at)
    .find((item) => item.type === 'timeZoneName')?.value;
  const match = /GMT([+-])(\d{2}):(\d{2})/.exec(part ?? '');
  if (!match) return { minutes: 0, label: 'UTC+00:00' };
  const [, sign = '+', hours = '00', minutes = '00'] = match;
  const total = (Number(hours) * 60 + Number(minutes)) * (sign === '-' ? -1 : 1);
  return { minutes: total, label: `UTC${sign}${hours}:${minutes}` };
}

// Name first: Radix Select typeahead matches from the start of the label. `include` keeps a
// saved zone the runtime does not list.
export function getTimezoneOptions(include?: string, at = new Date()): TimezoneOption[] {
  const zones = new Set(Intl.supportedValuesOf('timeZone'));
  zones.add('UTC');
  if (include) zones.add(include);
  return [...zones]
    .map((value) => {
      const offset = offsetOf(value, at);
      return {
        value,
        label: `${value.replaceAll('_', ' ')} (${offset.label})`,
        offsetMinutes: offset.minutes,
      };
    })
    .sort((a, b) => a.offsetMinutes - b.offsetMinutes || a.value.localeCompare(b.value));
}
