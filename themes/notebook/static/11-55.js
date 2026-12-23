/* 11-55 · routes and the lunch sticker. No dependencies. Load with defer. */
(function(root){
  // six hold shapes on a 40x40 box
  const HOLDS={
    jug:'M7 14C10 4 26 2 33 10S37 32 25 36 3 27 7 14Z',
    sloper:'M4 24C4 10 14 5 22 5S37 12 36 25 30 34 20 34 4 34 4 24Z',
    crimp:'M4 18C8 11 30 9 36 15S36 27 30 28 9 30 5 26 2 22 4 18Z',
    pinch:'M14 4C20 1 27 4 26 11S24 18 27 25 27 38 19 37 11 32 13 24 8 8 14 4Z',
    pocket:'M20 4C31 4 37 11 36 21S29 36 19 36 3 29 4 19 10 4 20 4Z',
    edge:'M5 11C12 6 24 9 34 7S38 20 34 27 16 30 9 32 0 16 5 11Z'};
  const NAMES=Object.keys(HOLDS);
  // string -> seed -> repeatable random
  function rng(s){let h=1779033703;for(const c of s){h=Math.imul(h^c.charCodeAt(0),3432918353);h=h<<13|h>>>19}
    return()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  // Every hold sits on the 32px dot grid. Mostly margins, now and then a cross-through.
  function plan(slug,w,h,grid=32,gutterL=5,gutterR=8){
    const r=rng(slug),cols=Math.floor(w/grid),rows=Math.floor(h/grid),out=[];
    let y=6,right=true;
    while(y<rows-4){
      const x=right?cols-2-Math.floor(r()*(gutterR-2)):3+Math.floor(r()*(gutterL-3));
      out.push({x:x*grid+16,y:y*grid+16,type:NAMES[Math.floor(r()*6)],rot:Math.floor(r()*70-35),size:34+Math.floor(r()*24)});
      y+=4+Math.floor(r()*4);if(r()<.3)right=!right}
    return out}
  function svg(slug,w,h){
    const p=plan(slug,w,h);if(p.length<2)return'';
    let d=`M${p[0].x} ${p[0].y}`;
    for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],m=(b.y-a.y)*.45;d+=`C${a.x} ${a.y+m} ${b.x} ${b.y-m} ${b.x} ${b.y}`}
    const holds=p.map(o=>`<g transform="translate(${o.x} ${o.y}) rotate(${o.rot}) scale(${(o.size/40).toFixed(2)}) translate(-20 -20)"><path d="${HOLDS[o.type]}" fill="var(--sticker)"/><circle cx="20" cy="20" r="3" fill="#2c2620"/></g>`).join('');
    return `<path class="line" d="${d}"/><path class="rope" pathLength="1" d="${d}"/>${holds}`}
  const api={HOLDS,plan,svg,rng};
  if(typeof module!=='undefined'){module.exports=api;return}
  root.route=api;
  // <svg class="route" data-slug="{{ .File.ContentBaseName }}"></svg> inside .sheet
  for(const el of document.querySelectorAll('.route[data-slug]')){
    const draw=()=>{const b=el.parentElement;el.innerHTML=svg(el.dataset.slug,b.clientWidth,b.clientHeight)};
    draw();new ResizeObserver(draw).observe(el.parentElement)}
  // the sandwich is only in the footer from 11:55 to 12:00, reader's time
  const lunch=document.querySelector('.lunch');
  if(lunch){const t=()=>{const n=new Date();lunch.toggleAttribute('data-now',n.getHours()===11&&n.getMinutes()>=55)};t();setInterval(t,15000)}
})(typeof window!=='undefined'?window:globalThis);
