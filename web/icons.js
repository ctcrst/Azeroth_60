// Line drawings for the brass fittings, directions and marginal signs.
const drawings = {
 map:'M3 5 9 3l6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16M15 5v16',
 compass:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM8 16l2-6 6-2-2 6ZM12 1v3m0 16v3M1 12h3m16 0h3',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1Zm0 0v14M5 9l4 .4M5 13l4 .4M15 9.4 19 9m-4 4.4 4-.4',
 scroll:'M6 17V6a3 3 0 1 1 6 0h10a3 3 0 0 0-3-3H9M18 7v11a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3h10a3 3 0 0 0 3 3M9 10h6m-6 3h4',
 swords:'m3 3 4 1 12 14-1 1L4 7Zm14 18 4-4m-3 1 3 3M14.5 9.5l5-6 2-.5-.5 3-5 5M9.5 14.5 5 19l-1-1 4-5M3 17l4 4m-4 0 3-3',
 shield:'M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5ZM12 6l4 2v3c0 3-2 5-4 7-2-2-4-4-4-7V8Zm0 0v12',
 helm:'M4 12q-1-9 8-10 9 1 8 10l-1 7-4 2v-7l3-4-5 2-1 9-1-9-5-2 3 4v7l-4-2ZM12 2v6',
 fire:'M12 22c-5 0-8-3-8-7 0-3 2-6 3-7 0 3 2 3 2 3 3-4 2-7 1-9 6 2 7 7 7 9l2-3c5 10-2 14-7 14Zm0 0c-2 0-4-2-2-5l3-4c0 2 3 4 2 6q0 2-3 3Z',
 quill:'M3 21 17 7M6 18Q5 10 12 6L21 2l-2 8-5 2 3 1q-4 5-11 5Zm-3 4h17',
 person:'M7 7a5 5 0 1 0 10 0A5 5 0 1 0 7 7M3 21a9 7 0 0 1 18 0H3Z',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
 music:'M9 17V5l12-3v13M9 9l12-3M9 18a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0Zm12-3a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0Z',
 list:'M5 6h16M5 12h16M5 18h16M2 6h.01M2 12h.01M2 18h.01',
 radio:'M4 7h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Zm0 0 14-5M12 14a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Zm3-2h4m-4 4h2',
 city:'M3 21V5h3v3h3V3l3-2 3 2v5h3V5h3v16h-7v-5a2 2 0 0 0-4 0v5ZM12 6v3M6 12v3m12-3v3',
 dungeon:'M4 21V10a8 8 0 0 1 16 0v11h-4V10a4 4 0 0 0-8 0v11ZM4 11h4m8 0h4M6 5l3 3m9-3-3 3M12 2v4M2 21h20',
 field:'m1 19 6-10 3 4 5-10 8 16H1Zm11-9 3 2 3-2M7 19l3-6',
 port:'M12 8a3 3 0 1 1 0-6 3 3 0 1 1 0 6Zm0 0v14M7 11h10M2 14q1 6 10 8 9-2 10-8M2 18v-4l4 1m12 0 4-1v4',
 pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
 lock:'M10 14a5 5 0 1 1-7 7 5 5 0 0 1 7-7Zm0 0L21 3m-3 3 3 3m-7 1 3 3',
 tag:'M6 3h12v18l-6-4.5L6 21Z',
 heart:'M12 21 3 12C-2 4 7 0 12 7c5-7 14-3 9 5Z',
 play:'m7 4 13 8-13 8Z',pause:'M6 5h3.5v14H6Zm9 0h3.5v14H15Z',
 next:'M18 5v14M5 5l10 7-10 7Z',prev:'M6 5v14M19 5 9 12l10 7Z',
 volume:'M3 9v6h4l5 4V5L7 9Zm13 0q3 3 0 6m3-9q6 6 0 12',mute:'M3 9v6h4l5 4V5L7 9Zm13 0 6 6m0-6-6 6',
 route:'M5 6c8 0 13 0 13 5 0 3-13 0-13 5 0 3 5 3 10 3M3 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0Zm13 13a2 2 0 1 0 4 0 2 2 0 1 0-4 0Z',
 dice:'m4 6 12-4 5 14-14 5L2 7ZM7 9h.2m7-2h.2M9 16h.2m7-2h.2m-4.7-2.8h.2',
 reset:'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M12 8l4 4-4 4-4-4Z',
 zoom:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6M7 10h6m-3-3v6',
 upload:'M12 16V3M7 8l5-5 5 5M4 15v5h16v-5',download:'M12 3v13M7 11l5 5 5-5M4 15v5h16v-5',
 photo:'M3 4h18v16H3ZM3 17l5-6 5 5 3-3 5 5M17 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z',
 close:'m5 5 14 14M19 5 5 19',left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',down:'m5 9 7 7 7-7',
 arrow:'M3 12h18m-7-7 7 7-7 7',back:'M21 12H3m7-7-7 7 7 7',plus:'M4 12h16M12 4v16',minus:'M4 12h16',
 check:'m4 13 5 5L20 6',info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 11v6m0-10v.5',
 note:'M15 3 5 13l-1 5 5-1L19 7ZM3 21h18m-9-15 4 4',
 folder:'M2 6V4h7l3 3h10v12H2V6ZM3 10h18',
 disk:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM6 10q1-3 4-4m4 12q3-1 4-4',
 spark:'M12 1 14 9 22 12 14 15 12 23 10 15 2 12 10 9Z'
};
function ico(name,size=18,filled=false) {
  const fill=filled||['play','pause','prev','next','spark'].includes(name);
  return `<svg class="ico i-${name}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${name==='dice'?2.3:1.6}"><path d="${drawings[name]||drawings.spark}"/></svg>`;
}
function rose(crest=false){
  const repeat=(n,f)=>Array.from({length:n},(_,i)=>`<g transform="rotate(${i*360/n})">${f(i)}</g>`).join('');
  return `<svg viewBox="-62 -62 124 124" class="${crest?'crest':'rose'}" aria-hidden="true"><g fill="none" stroke="currentColor"><circle r="42" stroke-width="2"/><circle r="37" stroke-width=".9"/><circle r="28" stroke-dasharray="1 3"/>${repeat(64,n=>`<path d="M0 38v${n%4?3:8}" stroke-width="${n%4?1.2:1.8}"/>`)}${repeat(8,()=>'<path d="M0-47 4-42 0-38-4-42Z" fill="#ad7832"/>')}</g>${repeat(8,n=>`<g transform="scale(${n%2?.59:1})"><path d="M0-59 11 0H-11Z" stroke="#19130c" stroke-width="2.8" fill="#f7dc98"/><path d="M0-59 11 0H0Z" fill="${n===0&&!crest?'#b33628':'#9b6728'}"/></g>`)}<circle r="12" stroke="#e9bd71" stroke-width="2.5" fill="#102c30"/><path d="M0-9 6 0 0 9-6 0Z" fill="${crest?'#7ac3c0':'#edc579'}"/></svg>`;
}
const ornament=`<span class="flourish" aria-hidden="true">${ico('spark',13)}</span>`;
