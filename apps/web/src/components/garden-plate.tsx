export function GardenPlate() {
  return (
    <svg viewBox="0 0 440 350" role="img" aria-label="Minh họa đĩa ăn đầy màu sắc với rau xanh, cà rốt, trứng và cơm" className="garden-plate">
      <defs>
        <filter id="plate-shadow" x="-30%" y="-30%" width="170%" height="180%"><feDropShadow dx="0" dy="18" stdDeviation="14" floodColor="#376147" floodOpacity=".13" /></filter>
        <pattern id="rice" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><rect width="18" height="18" fill="#ede3c8"/><rect x="3" y="2" width="4" height="10" rx="2" fill="#fffdf1"/><rect x="12" y="10" width="3" height="7" rx="1.5" fill="#fffdf1"/></pattern>
      </defs>
      <circle cx="232" cy="174" r="150" fill="#d6e2b8" opacity=".5"/>
      <path d="M50 95q-24-33 6-45 28 16-6 45m9 0q4-27 24-22 3 21-24 22" fill="#95ad72"/>
      <path d="m368 269 14-6m-6-7 1 15M79 267l9-2m-5-5 1 11" stroke="#8da57a" strokeWidth="3" strokeLinecap="round"/>
      <g transform="rotate(-12 230 174)" filter="url(#plate-shadow)">
        <circle cx="230" cy="174" r="128" fill="#fffef6"/>
        <circle cx="230" cy="174" r="111" fill="none" stroke="#e3e8d3" strokeWidth="2"/>
        <circle cx="230" cy="174" r="101" fill="#f1f1de"/>
        <path d="M155 173c-7-50 45-87 88-64 33 19 47 50 23 66-39 24-76 12-111-2Z" fill="url(#rice)"/>
        <g fill="#61905a"><circle cx="166" cy="217" r="23"/><circle cx="153" cy="194" r="21"/><circle cx="177" cy="187" r="23"/><circle cx="192" cy="207" r="21"/></g>
        <g fill="none" stroke="#92b477" strokeWidth="4" strokeLinecap="round"><path d="m161 222 15-25m-6 11-15-7m16 7 13 2"/><path d="m178 238 6-18m-4 10 13-3"/></g>
        <path d="M242 228c-17-3-28-20-19-34 3-6 15-8 18-18 7-20 31-23 48-13 19 11 17 29 10 42-6 12-7 27-23 31-13 3-22-5-34-8Z" fill="#fffdf6"/>
        <circle cx="263" cy="198" r="21" fill="#f2bb4e"/><circle cx="258" cy="192" r="7" fill="#f8d378"/>
        <g fill="#e79255"><ellipse cx="285" cy="134" rx="12" ry="21" transform="rotate(-37 285 134)"/><ellipse cx="307" cy="147" rx="11" ry="19" transform="rotate(-37 307 147)"/><ellipse cx="292" cy="112" rx="10" ry="17" transform="rotate(-37 292 112)"/></g>
        <g stroke="#c97841" strokeWidth="2"><path d="m278 129 10-6m-4 17 9-6m8 11 10-5"/></g>
        <g fill="#a7bb69"><ellipse cx="226" cy="252" rx="13" ry="8" transform="rotate(20 226 252)"/><ellipse cx="248" cy="256" rx="12" ry="7" transform="rotate(-10 248 256)"/></g>
        <g fill="#536d3c"><circle cx="210" cy="138" r="2"/><circle cx="192" cy="149" r="2"/><circle cx="229" cy="154" r="2"/></g>
      </g>
      <g transform="rotate(12 382 170)" fill="#79917a"><rect x="378" y="116" width="6" height="122" rx="3"/><ellipse cx="381" cy="107" rx="14" ry="25"/></g>
      <g transform="rotate(-10 74 171)" stroke="#79917a" strokeWidth="5" fill="none" strokeLinecap="round"><path d="M75 129v111m-12-145v31q12 15 24 0V95M75 95v32"/></g>
      <g transform="rotate(9 336 53)"><rect x="297" y="36" width="85" height="31" rx="15.5" fill="#fffdf5"/><path d="m312 52 4 4 8-10" fill="none" stroke="#56825d" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/><text x="333" y="56" fill="#456648" fontFamily="Arial,sans-serif" fontSize="11">Lành &amp; ngon</text></g>
    </svg>
  );
}
