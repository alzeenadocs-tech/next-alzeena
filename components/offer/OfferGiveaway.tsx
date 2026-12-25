export default function OfferGiveaway() {
  const steps = [
    { number: "১", label: "পণ্য অর্ডার করুন" },
    { number: "২", label: "কুপন সংরক্ষণ করুন" },
    { number: "৩", label: "E-Bike জিতে নিন!" },
  ];

  return (
    <section className="border-y-4 border-amber-400 bg-[linear-gradient(135deg,#4c1d95,#7c3aed,#6d28d9)] px-4 py-7 text-white">
      <div className="mx-auto max-w-6xl">
        <div className="relative overflow-hidden text-center">
          <div className="pointer-events-none absolute left-[-20px] top-1/2 hidden -translate-y-1/2 text-[120px] opacity-[0.06] md:block">
            🏍
          </div>
          <div className="pointer-events-none absolute right-[-20px] top-1/2 hidden -translate-y-1/2 scale-x-[-1] text-[120px] opacity-[0.06] md:block">
            🏍
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.08em] text-[#1c0a00]">
            🏆 Grand Giveaway
          </div>

          <h2 className="mx-auto mt-3 text-[clamp(20px,5.5vw,30px)] font-bold leading-[1.3]">
            এই অর্ডারটিই হতে পারে
            <br />
            <span className="text-amber-300">আপনার E-Bike জেতার সুযোগ!</span>
          </h2>

          <p className="mx-auto mt-2 max-w-[360px] text-sm text-white/90">
            যেকোনো পণ্য কিনলেই Lucky Draw-এ অংশ নিন। কুপন সংরক্ষণ করুন।
          </p>

          <div className="mx-auto mt-4 flex max-w-[480px] flex-col overflow-hidden rounded-xl border border-white/20 bg-white/10 sm:flex-row">
            {steps.map((step, index) => (
              <div
                key={step.number}
                className={`flex-1 px-2 py-3 text-center ${
                  index < steps.length - 1 ? "border-b border-white/20 sm:border-b-0 sm:border-r" : ""
                }`}
              >
                <div className="mx-auto mb-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-xs font-bold text-[#1c0a00]">
                  {step.number}
                </div>
                <span className="block text-[11px] leading-[1.4] text-white/90">
                  {step.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
