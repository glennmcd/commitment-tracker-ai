"use client";

export function RunForm({
  sets,
  configurations,
  onSubmit,
  disabled = true,
  }: {
    sets: string[];
    configurations: string[];
    onSubmit: () => void;
    disabled?: boolean;
  }
) {
  function SetsCombo(sets: string[]) {
    return (
      <div>
        <label htmlFor="Set">Set</label>
          <select name="Set" id="Set">
            {sets.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
      </div>
    );
  }
  function ConfigurationCombo(configurations: string[]) {
    return (
      <div>
        <label htmlFor="Configuration">Configuration</label>
          <select name="Configuration" id="Configuration">
            {configurations.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
      </div>
    );
  }
  function OfflineBox(disabled = false) {
    
    return (
      <div className="consent">
        <label className="check" htmlFor="Offline">Offline</label>
          <input
            type="checkbox"
            id="Offline"
            checked={disabled}
            onChange={(event) => disabled = event.target.checked}
            aria-describedby="consent-hint"
          />
          <span>Run the evaluation offline.</span>
       
      </div>
    );
  }
  return (
    <>
      <form>
        {SetsCombo(sets)}
        {ConfigurationCombo(configurations)}
        {OfflineBox(disabled)}
      </form>
    </>
  );
}