/**
 * Solid black, VELQ letters stagger in, SUPPLY fades under, underline sweeps, Q-cut wipe reveals the page.
 * Under 1.4s, CSS-driven so it always clears itself. Shown once per session; skipped for reduced motion.
 * The inline script in <head> sets html[data-intro=skip] before paint when it should not play.
 */
export function BrandIntro() {
  const letters = ["V", "E", "L", "Q"];
  return (
    <div className="intro" aria-hidden id="velq-intro">
      <div className="flex flex-col items-stretch">
        <div className="flex font-sans text-[clamp(72px,22vw,200px)] font-black leading-[0.82] tracking-[-0.02em]" style={{ fontStretch: "125%" }}>
          {letters.map((l, i) => (
            <span key={l} className="intro-letter relative" style={{ animationDelay: `${i * 0.07}s` }}>
              {l}
              {l === "Q" && <span className="absolute left-[46%] top-[38%] h-[0.09em] w-[0.62em] rotate-[38deg] bg-ink" />}
            </span>
          ))}
        </div>
        <div className="intro-sub mt-2 text-center font-sans text-[clamp(20px,6.5vw,60px)] font-extrabold leading-none tracking-[0.42em]" style={{ fontStretch: "125%", paddingLeft: "0.42em" }}>
          SUPPLY
        </div>
        <div className="intro-line mt-3 h-[6px] w-full bg-paper" />
      </div>
      <button
        type="button"
        className="absolute bottom-6 right-5 text-[11px] font-bold uppercase tracking-[0.2em] text-paper/70 underline underline-offset-4"
        data-skip-intro
      >
        Skip
      </button>
    </div>
  );
}

export const introHeadScript = `(function(){try{var d=document.documentElement;d.classList.add('js');var r=window.matchMedia('(prefers-reduced-motion: reduce)').matches;if(r||sessionStorage.getItem('velq_intro')){d.setAttribute('data-intro','skip')}else{sessionStorage.setItem('velq_intro','1')}document.addEventListener('click',function(e){var t=e.target;if(t&&t.closest&&t.closest('[data-skip-intro]')){d.setAttribute('data-intro','skip')}})}catch(e){}})();`;
