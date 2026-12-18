const TIMED = [
  [0, "A la hora"],
  [5, "5 minutos antes"],
  [10, "10 minutos antes"],
  [30, "30 minutos antes"],
  [60, "1 hora antes"],
  [1440, "1 día antes"],
] as const;

/** All-day reminders count back from 9:00 on the first day. */
const ALL_DAY = [
  [0, "El mismo día a las 9:00"],
  [1440, "Un día antes a las 9:00"],
] as const;

type Props = {
  value: number | null;
  onChange: (value: number | null) => void;
  allDay?: boolean;
  disabled?: boolean;
};

export function ReminderSelect({ value, onChange, allDay = false, disabled }: Props) {
  return (
    <label className="grid gap-1 text-sm">
      Aviso
      <select
        className="field"
        disabled={disabled}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
      >
        <option value="">Sin aviso</option>
        {(allDay ? ALL_DAY : TIMED).map(([minutes, label]) => (
          <option key={minutes} value={minutes}>{label}</option>
        ))}
      </select>
    </label>
  );
}
