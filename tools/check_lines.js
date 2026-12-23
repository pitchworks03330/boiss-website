/* 泣き別れの点検。ローカルのプレビューで、ブラウザのコンソールから使う。
   使い方：eval(await (await fetch('/tools/check_lines.js')).text()); await checkLines(['index.html','data.html'],390)
   orph=最後の行が2文字以下、mid=短い文・見出し・表で言葉の途中の改行、over=ページの横はみ出し、scroll=表の横スクロール */
window.checkLines=async function(pages,w,off){ // off=true で line-breaks.js なしの状態を測る
  var res={},jobs=pages.slice();
  async function one(p){
    var url=new URL(p,location.origin+'/').href,h=await(await fetch(url,{cache:'no-store'})).text();
    h=h.replace(/<script\b[^>]*googletagmanager[^>]*><\/script>/gi,'').replace(/<head([^>]*)>/i,'<head$1><base href="'+url+'">');
    if(off)h=h.replace(/<script[^>]*line-breaks\.js[^>]*><\/script>/,'');
    var f=document.createElement('iframe');f.style.cssText='position:fixed;left:-5000px;top:0;border:0;height:900px;width:'+w+'px';f.srcdoc=h;document.body.append(f);
    await Promise.race([new Promise(r=>f.onload=r),new Promise(r=>setTimeout(r,8000))]);
    try{await Promise.race([f.contentDocument.fonts.ready,new Promise(r=>setTimeout(r,3000))]);}catch(e){}
    f.contentDocument.querySelectorAll('details').forEach(e=>{e.open=true;}); // 閉じている表・Q&Aの中も測る
    await new Promise(r=>setTimeout(r,700));
    var d=f.contentDocument,W=f.contentWindow,cs=e=>W.getComputedStyle(e),sg=new Intl.Segmenter('ja',{granularity:'word'}),o={orph:[],mid:[],over:0,scroll:[]};
    var tw=d.createTreeWalker(d.body,5),runs=[],run=null,lb=null,n;
    while(n=tw.nextNode()){
      if(n.nodeType===1){if(n.tagName==='BR')run=null;continue;}
      var e=n.parentElement;if(/^(SCRIPT|STYLE|NOSCRIPT)$/.test(e.tagName)||e.closest('svg'))continue;
      var b=e;while(b!==d.body&&/^(inline|contents)$/.test(cs(b).display))b=b.parentElement;
      var r0=b.getBoundingClientRect();if(r0.width<2||r0.height<2||cs(b).visibility==='hidden')continue;
      if(!run||lb!==b){run={b:b,ch:[]};runs.push(run);lb=b;}
      var g=d.createRange();
      for(var i=0;i<n.data.length;i++){
        if(/\s/.test(n.data[i])){if(run.ch.length&&run.ch.at(-1).c!==' ')run.ch.push({c:' '});continue;}
        g.setStart(n,i);g.setEnd(n,i+1);var r=g.getBoundingClientRect();if(r.width&&r.height)run.ch.push({c:n.data[i],y:r.top+r.height/2,h:r.height,x:r.left});
      }
    }
    runs.forEach(function(q){
      var L=[],l=null,py,px;q.ch.forEach(function(c,i){if(c.c===' '){if(l)l.t+=' ';return;}if(!l||(c.y-py>c.h*.6&&c.x<px)){l={t:'',s:i};L.push(l);}l.t+=c.c;py=c.y;px=c.x;});
      if(L.length<2)return;var full=q.ch.map(c=>c.c).join('');if(!/[ぁ-んァ-ヶ一-龠]/.test(full))return;
      var tag=(q.b.closest('h1,h2,h3,h4,button,a,th,td,li,dt,dd,summary,p')||q.b).tagName;
      if(L.at(-1).t.trim().replace(/[。、．，.,!！?？」』）)]/g,'').length<=2)o.orph.push(tag+'|'+L.slice(-2).map(x=>x.t.trim().slice(-16)).join(' / '));
      var st=new Set(L.slice(1).map(x=>x.s));
      for(var s of sg.segment(full))if(s.isWordLike)for(var k=s.index+1;k<s.index+s.segment.length;k++)if(st.has(k))o.mid.push(tag+'|'+full.slice(Math.max(0,k-9),k)+' / '+full.slice(k,k+9));
    });
    d.querySelectorAll('table').forEach(function(t){var s=t.parentElement;if(s.scrollWidth>s.clientWidth+1)o.scroll.push(s.scrollWidth+'>'+s.clientWidth);});
    if(d.documentElement.scrollWidth>w)o.over=d.documentElement.scrollWidth;
    f.remove();res[p]=o;
  }
  await Promise.all([0,1,2,3].map(async function(){var p;while(p=jobs.shift())await one(p);}));
  return pages.map(p=>{var o=res[p];return '## '+p+' orph'+o.orph.length+' mid'+o.mid.length+' over'+o.over+' scroll['+o.scroll+']\n'+[...new Set(o.orph.concat(o.mid))].join(' ; ');}).join('\n');
};
