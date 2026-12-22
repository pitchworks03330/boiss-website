/* データバンク各ページの動きとツールチップ（棒・横棒・数値・表の動きは data-motion.js） */
(function(){
 var els=[].slice.call(document.querySelectorAll('.lc,.hm,.strip,.dots,.spark'));
 function on(e){e.classList.add('in');}
 if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches){els.forEach(on);}
 else{
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting||e.boundingClientRect.bottom<0){on(e.target);io.unobserve(e.target);}});},{rootMargin:'0px 0px -12% 0px'});
  els.forEach(function(e){io.observe(e);});
  window.addEventListener('beforeprint',function(){els.forEach(on);});
 }
 // 棒と折れ線の点のツールチップ
 document.querySelectorAll('.chart-wrap').forEach(function(w){
  var t=w.querySelector('.tip');if(!t)return;
  function hide(){t.style.opacity=0;}
  w.querySelectorAll('.bar,.pt').forEach(function(g){
   function show(){
    var r=g.querySelector('.mk,.rng,.dot').getBoundingClientRect(),b=w.getBoundingClientRect();
    t.textContent=g.getAttribute('data-tip');
    var half=t.offsetWidth/2,x=r.left-b.left+r.width/2;
    t.style.left=Math.max(half,Math.min(b.width-half,x))+'px';t.style.top=(r.top-b.top-6)+'px';t.style.opacity=1;
   }
   g.addEventListener('mouseenter',show);g.addEventListener('focus',show);g.addEventListener('mouseleave',hide);g.addEventListener('blur',hide);
  });
 });
})();
