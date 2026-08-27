export function VerticalSpeedSlider({ value, onChange, disabled }) {
  return (
    <div className={`flex flex-col items-center gap-2 ${disabled ? 'pointer-events-none opacity-40' : ''}`}>
      <label className="text-sm font-semibold text-lime-200">⚡ Speed</label>
      <div className="flex h-[180px] items-center gap-3 md:h-[200px]">
        <input
          type="range"
          min={200}
          max={1023}
          step={1}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(Number(e.target.value))}
          className="tele-speed-slider h-full w-2 cursor-pointer appearance-none rounded-full"
          style={{ writingMode: 'vertical-lr', direction: 'rtl' }}
        />
        <span className="min-w-[48px] text-center text-lg font-bold text-amber-300">{value}</span>
      </div>
    </div>
  );
}
