/* グラフ・数値・表の動き（トップページの数字と同じ考え方）。
   画面に入ったときに一度だけ動く。動きを減らす設定の人には動かさない。
   対象：.chart .mk（棒グラフ）、.hb-fill（横棒）、.kpi-v（数値カウントアップ）、
         .db-key li・.db-tbl tbody tr・.db-card（順番にふわっと表示） */
(function(){
  if(!('IntersectionObserver' in window)) return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var css=document.createElement('style');
  css.textContent=
   '.dm .chart .mk{transform-box:fill-box;transform-origin:50% 100%;transform:scaleY(0);transition:transform .9s cubic-bezier(.2,.7,.2,1)}'+
   '.dm .chart.dm-in .mk{transform:scaleY(1)}'+
   '.dm .chart .dl{opacity:0;transition:opacity .5s .9s}.dm .chart.dm-in .dl{opacity:1}'+
   '.dm .hb-fill{transition:width 1s cubic-bezier(.2,.7,.2,1)}'+
   '.dm .dm-fade{opacity:0;transform:translate3d(0,14px,0);transition:opacity .6s ease,transform .6s cubic-bezier(.2,.7,.2,1)}'+
   '.dm .dm-fade.dm-in{opacity:1;transform:none}';
  document.head.appendChild(css);
  document.documentElement.classList.add('dm');
  function onView(els,fn){
    var seen=false;
    var io=new IntersectionObserver(function(es){seen=true;es.forEach(function(e){if(e.isIntersecting||e.boundingClientRect.bottom<0){fn(e.target);io.unobserve(e.target);}});},{rootMargin:'0px 0px -10% 0px'});
    els.forEach(function(el){io.observe(el);});
    function all(){els.forEach(function(el){fn(el);});}
    setTimeout(function(){if(!seen)all();},6000); // 監視が働かないときだけ、まとめて表示
    window.addEventListener('beforeprint',all);   // 印刷のときは全部表示
  }
  // 棒グラフ
  var charts=[].slice.call(document.querySelectorAll('.chart'));
  charts.forEach(function(c){[].slice.call(c.querySelectorAll('.mk')).forEach(function(m,i){m.style.transitionDelay=(i*45)+'ms';});});
  onView(charts,function(c){c.classList.add('dm-in');});
  // 横棒
  var groups=[].slice.call(document.querySelectorAll('.hbars'));
  groups.forEach(function(g){[].slice.call(g.querySelectorAll('.hb-fill')).forEach(function(f,i){f.dataset.w=f.style.width;f.style.width='0';f.style.transitionDelay=(i*90)+'ms';});});
  onView(groups,function(g){[].slice.call(g.querySelectorAll('.hb-fill')).forEach(function(f){if(f.dataset.w){f.style.width=f.dataset.w;}});});
  // 数値のカウントアップ（最初のテキストの数字だけ）
  var nums=[].slice.call(document.querySelectorAll('.kpi-v'));
  nums.forEach(function(el){
    var t=el.firstChild; if(!t||t.nodeType!==3) return;
    var m=t.nodeValue.match(/^(\D*)([\d,]+(?:\.\d+)?)(.*)$/); if(!m) return;
    el._dm={node:t,pre:m[1],post:m[3],to:parseFloat(m[2].replace(/,/g,'')),dec:(m[2].split('.')[1]||'').length,comma:m[2].indexOf(',')>-1};
  });
  onView(nums.filter(function(e){return e._dm;}),function(el){
    var d=el._dm; if(d.done) return; d.done=true; var t0=null,dur=1400; d.node.nodeValue=d.pre+(0).toFixed(d.dec)+d.post;
    function fmt(v){var s=v.toFixed(d.dec);return d.comma?Number(s).toLocaleString('en-US',{minimumFractionDigits:d.dec}):s;}
    function step(ts){if(!t0)t0=ts;var p=Math.max(0,Math.min(1,(ts-t0)/dur)),e=1-Math.pow(1-p,3);d.node.nodeValue=d.pre+fmt(d.to*e)+d.post;if(p<1)requestAnimationFrame(step);}
    requestAnimationFrame(step);
  });
  // 表の行・要点・カードを順番に表示
  var blocks=[].slice.call(document.querySelectorAll('.db-key,.db-tbl tbody,.db-cards'));
  blocks.forEach(function(b){[].slice.call(b.children).forEach(function(c,i){c.classList.add('dm-fade');c.style.transitionDelay=Math.min(i*60,600)+'ms';});});
  onView(blocks,function(b){[].slice.call(b.children).forEach(function(c){c.classList.add('dm-in');});});
})();
