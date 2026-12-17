/* Portable trip data and exports. Local dates are calendar days, never UTC instants. */
'use strict';
const Itinerary = (() => {
  const packing = [
    'Check current trail conditions and maps', 'Confirm transport and stays',
    'Pack layers and rain protection', 'Set aside water and food', 'Share the plan with a friend',
    'Charge phone and power bank', 'Pack a first aid kit', 'Bring walking shoes and spare socks'
  ];
  const pad = n => String(n).padStart(2, '0');
  const iso = date => [date.getFullYear(), pad(date.getMonth()+1), pad(date.getDate())].join('-');
  const dayAt = (start, offset=0) => {
    const time = new Date(start+'T12:00:00');
    time.setDate(time.getDate()+offset);
    return time;
  };
  function date(start, offset=0, year=true) {
    if (!start) return 'Flexible dates';
    return dayAt(start,offset).toLocaleDateString('en-GB', {
      day:'numeric',month:'short',year:year?'numeric':undefined
    });
  }
  const range = (p, j) => p.start ? date(p.start,0,false)+' – '+date(p.start,j.days.length-1) : 'Flexible dates';
  const group = p => p.people + (p.people===1?' walker':' walkers');
  function clean(raw, catalog, fallbackKey) {
    if (!raw || !catalog.some(j => j.id === raw.id)) return null;
    const start = /^\d{4}-\d{2}-\d{2}$/.test(raw.start) && iso(dayAt(raw.start))===raw.start ? raw.start : '';
    return {
      key: /^[a-z\d-]{1,60}$/i.test(raw.key||'') ? raw.key : fallbackKey,
      id:raw.id, start,
      people:Number.isInteger(raw.people)&&raw.people>0&&raw.people<=12 ? raw.people : 2,
      memo:String(raw.memo||'').slice(0,1000),
      checks:packing.map((_,i)=>i).filter(i=>Array.isArray(raw.checks)&&raw.checks.includes(i))
    };
  }
  // Fold iCalendar lines by octet count. Avoid splitting accented place names.
  function fold(line) {
    let count=0, result='';
    for (const char of line) {
      const bytes = new TextEncoder().encode(char).length;
      if (count+bytes>75) {result+='\r\n ';count=1}
      result+=char;
      count+=bytes;
    }
    return result;
  }
  function calendar(p, j, now=new Date()) {
    if (!p.start) return '';
    const stamp = now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
    const escape = text => text.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/[,;]/g,'\\$&');
    const day = i => iso(dayAt(p.start,i)).replace(/-/g,'');
    const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Hike Planner 3D//Hiking Trip Planner//EN','CALSCALE:GREGORIAN'];
    j.days.forEach(([name,km,story],i) => lines.push(
      'BEGIN:VEVENT','UID:'+p.key+'-'+i+'@hike-planner.local','DTSTAMP:'+stamp,
      'DTSTART;VALUE=DATE:'+day(i),'DTEND;VALUE=DATE:'+day(i+1),
      'SUMMARY:'+escape(j.name+' · '+name+' ('+km+' km)'),'DESCRIPTION:'+escape(story),
      'LOCATION:'+escape(name+', '+j.area),'END:VEVENT'
    ));
    return [...lines,'END:VCALENDAR',''].map(fold).join('\r\n');
  }
  const esc = s => String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // A single self-contained document opens directly on another device.
  function sheet(p, j) {
    const list = j.days.map(([name,km,story],i) =>
      `<section><small>Day ${pad(i+1)}${p.start?' / '+date(p.start,i,false):''}</small><h3>${name}<b>${km} km</b></h3><p>${story}</p></section>`).join('');
    return `<div class="paper"><small>Hike Planner 3D &nbsp; / &nbsp; ${j.area}</small>
      <h1>${j.name}</h1><h2>${j.title}</h2><p>${range(p,j)} &nbsp; · &nbsp; ${group(p)}</p>
      <p><strong>${j.days.length} days &nbsp; / &nbsp; ${j.km} km &nbsp; / &nbsp; ${j.pace}</strong></p>
      ${list}
      ${p.memo?'<h2>Travel notes</h2><p class="memo">'+esc(p.memo)+'</p>':''}
      <h2>Preparation</h2><ul>${packing.map((s,i)=>'<li>'+(p.checks.includes(i)?'☑ ':'☐ ')+s+'</li>').join('')}</ul>
      <p class="fineprint">Illustrative itinerary. Check current maps, access and accommodation separately.</p></div>`;
  }
  function documentHTML(p,j) {
    return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
      <title>${j.name} · Hike Planner 3D</title><style>
      *{box-sizing:border-box}body{font:16px/1.53 system-ui,sans-serif;color:#14392f;background:#eef1ea;margin:0}
      .paper{max-width:780px;background:#fff;margin:auto;padding:clamp(22px,6vw,70px);border-top:10px solid #165744}
      h1,h2,h3,p,ul{margin:0}h1{font-size:clamp(36px,9vw,78px);letter-spacing:-.06em}h2{font-size:23px;letter-spacing:-.04em}
      h3{font-size:19px}b{float:right;font-weight:500;font-size:16px}small{text-transform:uppercase;letter-spacing:.1em;font:13px monospace;color:#90412a}
      section{padding:18px 0;border-top:1px solid #aabbb2;break-inside:avoid}p{padding:7px 0;color:#354d46}section+h2,p+h2{margin:16px 0 6px}
      .memo{white-space:pre-wrap;overflow-wrap:anywhere}ul{list-style:none;padding:0}li{break-inside:avoid;margin:.4em 0}.fineprint{font-size:13px;margin-top:20px}
      @media print{body{font-size:10pt;background:white}.paper{padding:0;border:0}h1{font-size:28pt}h2{font-size:16pt}h3{font-size:13pt}section,p{padding:4px 0}h2{break-after:avoid}}
      </style><body>${sheet(p,j)}</body></html>`;
  }
  return {packing,pad,iso,date,range,group,clean,calendar,sheet,documentHTML};
})();
if (typeof module !== 'undefined') module.exports=Itinerary;
