export function StageArt({stage,pickup}:{stage:number;pickup:boolean}){
  const red="var(--color-venous-accent)";
  return <svg aria-hidden className="mx-auto block h-28" viewBox="0 0 160 112" fill="white" stroke="var(--color-venous-muted)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="80" cy="55" r="51" fill="var(--color-venous-cream)" stroke="none"/>
    <path d="M21 96H139"/>
    {stage<=0 ? <g>
      <path d="M47 95V17l7 5 7-5 7 5 7-5 7 5 7-5 7 5 7-5v78Z"/>
      <path d="M60 37h30M60 49h22M60 61h14M60 73h9" stroke="var(--color-venous-gold)"/>
      <circle cx="104" cy="73" r="23" fill={red} stroke={red}/>
      {stage===0?<g stroke="white"><path d="M104 73v-14" className="motion-safe:animate-spin" style={{transformOrigin:"104px 73px",animationDuration:"12s"}}/><path d="M104 73l9 5"/></g>:<path d="M96 65l16 16m0-16L96 81" stroke="white"/>}
    </g>:stage===1?<g>
      <path d="M53 39c10-9-10-12 0-22m27 20c10-9-10-12 0-25m27 27c10-9-10-12 0-22" fill="none" stroke="var(--color-venous-gold)" className="motion-safe:animate-pulse"/>
      <path d="M50 95l9-27m51 27-9-27M26 56h108l-14 23H40Z"/>
      {[42,62,82,102].map(x=><rect key={x} x={x} y="46" width="17" height="14" rx="5" fill={red}/>)}
    </g>:stage===2&&!pickup?<g>
      <circle cx="40" cy="82" r="13"/><circle cx="119" cy="82" r="13"/>
      <path d="M40 82l20-42H48m8 13 13 26h12l8-21h26q18 1 19 17H97L86 85H63Z" fill={red}/>
      <rect x="88" y="24" width="41" height="32" rx="5"/>
      <path d="M103 32h10v9h-10M140 36h13m-13 9h8" className="motion-safe:animate-pulse"/>
    </g>:<g className="motion-safe:animate-pulse">
      {pickup&&stage===2?<path d="M42 95l5-59h66l5 59ZM64 42V28a16 16 0 0 1 32 0v14"/>:<circle cx="80" cy="55" r="40"/>}
      <path d="M62 59l13 13 23-26" fill="none" stroke={red} strokeWidth="5"/>
    </g>}
  </svg>
}