export function AvailabilityCard() {
  return (
    <div className="rounded-xl border border-steel/15 bg-panel/60 p-6">
      <h3 className="text-xl font-bold text-white">
        Availability
      </h3>

      <p className="mt-3 text-sm leading-7 text-steel">
        Sessions are scheduled around focused work blocks to ensure
        quality discussions and uninterrupted collaboration.
      </p>

      <div className="mt-6 space-y-4">

        <div className="rounded-lg border border-cyan/15 bg-cyan/5 p-4">
          <p className="text-sm text-steel">
            Morning Session
          </p>

          <p className="mt-1 font-semibold text-white">
            9:00 AM – 2:00 PM
          </p>
        </div>

        <div className="rounded-lg border border-cyan/15 bg-cyan/5 p-4">
          <p className="text-sm text-steel">
            Evening Session
          </p>

          <p className="mt-1 font-semibold text-white">
            7:00 PM – 2:00 AM
          </p>
        </div>
      </div>

      <p className="mt-5 text-xs text-cyan">
        All meetings automatically adjust to your timezone.
      </p>
    </div>
  );
}