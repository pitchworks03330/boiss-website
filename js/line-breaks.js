/* 泣き別れを防ぐ。日本語の文を「意味のまとまり」で折り返す。
   まとまりの切れ目に <wbr> を入れ、それ以外では改行しない（word-break:keep-all）。
   新しいページを作るときも、</body> の前で読み込むだけでよい。日本語以外のページでは何もしない。 */
(function(){
  if(document.documentElement.lang!=='ja'||!window.Intl||!Intl.Segmenter) return;
  var css=document.createElement('style');
  css.textContent=
   '[data-lb],[data-lb] *{word-break:keep-all!important;line-break:strict!important}'+
   '[data-lb]{overflow-wrap:anywhere;text-wrap:pretty}'+
   'h1[data-lb],h2[data-lb],h3[data-lb],h4[data-lb],summary[data-lb],figcaption[data-lb]{text-wrap:balance}'+
   'th[data-lb],td[data-lb]{overflow-wrap:break-word;text-wrap:wrap}';
  document.head.appendChild(css);
  var seg=new Intl.Segmenter('ja',{granularity:'word'});
  var JA=/[ぁ-んァ-ヶ一-龠々]/, HIRA=/^[ぁ-んー]+$/, KANJI=/[一-龠々ヶ]/, KATA=/^[ァ-ヶー]+$/, NUM=/[0-9０-９.,]$/;
  var OPEN=/^[「『（(［\[【〈《“]/, OPENEND=/[「『（(［\[【〈《“]$/, STOP=/[、。，．！？!?」』）)\]］】〉》”・／…：]$/, CLOSE=/^[、。，．！？!?」』）)\]］】〉》”・／…：ー々%％℃]/;
  // 前の言葉から離さないひらがな
  var DEP=/^(つい|よる|より|よっ|よれ|おけ|おい|ある|いう|いっ|して|し|なっ|なり|なる|なら|まで|から|だけ|さえ|ます|ませ|です|こそ|とっ|わた|かけ|かん|とも|のみ|など|ない|なく|なけ)/;
  // 長いカタカナの名前は、ここに書いた所で分けてよい
  var LONG=[['オガサワラ','ハンミョウ'],['チチジマ','ヒメカタ','ゾウムシ'],['ヒメカタ','ゾウムシ'],['マイクロ','プラスチック'],
    ['小笠原固有','トンボ類の保全'],['固有','ハナバチ類'],['ビール瓶','ケースなど']];
  // この名前の途中では改行しない
  var KEEP=['数字で見るBOISS','すみだ水族館','小笠原データバンク'];
  // 文字列の中で、改行してよい位置を返す。fine=true（表の中）は、長い複合語をもっと細かく分けてよい
  function points(t,fine){
    var out=[],prev='',len=0,s,w,C=fine?2:(t.length>40?4:5),long=t.length>40;
    for(s of seg.segment(t)){
      w=s.segment;
      if(/^\s+$/.test(w)){prev='';len=0;continue;}
      var ok=false;
      if(prev&&!CLOSE.test(w)&&!OPENEND.test(prev)){
        if(OPEN.test(w)) ok=len>=2;                          // かっこの前
        else if(/[」』）)\]］】〉》”]$/.test(prev)&&HIRA.test(w)) ok=false; // 「」の」「）が」は離さない
        else if(STOP.test(prev)) ok=len>=3;                  // 句読点・かっこの後
        else if(long&&/^[はがをにでもへ]$/.test(prev)&&HIRA.test(w)&&w.length>=2&&!DEP.test(w)) ok=len>=4; // 本文の「〜は｜ありません」
        else if(HIRA.test(w)) ok=len>=9&&w.length>=3;        // 助詞などは前の言葉につける
        else if(HIRA.test(prev)) ok=!(prev==='お'||prev==='ご')&&len>=2; // 「〜の｜海岸」
        else if(KATA.test(prev)!==KATA.test(w)&&!NUM.test(prev)&&KANJI.test(w)&&w.length>=2) ok=len>=C; // 長い複合語の切れ目
        else if(KANJI.test(prev)&&KANJI.test(w)&&w.length>=2&&prev.length>=2) ok=len>=C;
        else if(KATA.test(w)&&w.length>=5&&KANJI.test(prev)) ok=len>=2;                     // 「漁業系｜プラスチック」
        else if(/^[A-Za-z]{4,}/.test(w)&&JA.test(prev)) ok=len>=4;                          // URLの前
      }
      if(ok){out.push(s.index);len=0;}
      prev=w;len+=w.length;
    }
    LONG.forEach(function(a){var j=a.join(''),i=-1,k,q;
      while((i=t.indexOf(j,i+1))>=0) for(k=0,q=i;k<a.length-1;k++){q+=a[k].length;if(out.indexOf(q)<0)out.push(q);}});
    KEEP.forEach(function(j){var i=-1;while((i=t.indexOf(j,i+1))>=0) out=out.filter(function(q){return q<=i||q>=i+j.length;});});
    out.sort(function(a,b){return a-b;});
    // 最後に1〜2文字だけ残る切れ目は使わない（表の「（℃）」「（日）」のような単位は、その前で分けてよい）
    while(out.length){
      var tail=t.slice(out[out.length-1]).trim();
      if(/^[（(].+[）)]$/.test(tail)&&fine) break;
      if(tail.replace(/[。、．，.,!！?？」』）)（(「『]/g,'').length>2) break;
      out.pop();
    }
    return out;
  }
  var SKIP='script,style,svg,noscript,textarea,select,button.g-burger,.en,.kpi-v,.nums-t,.hb-v,[data-lb-skip]';
  function inline(el){var d=getComputedStyle(el).display;return d==='inline'||d==='contents';}
  var runs=[],cur=null,n,w=document.createTreeWalker(document.body,5,{acceptNode:function(x){
    return x.nodeType===1&&x.matches(SKIP)?2:1;}});
  while((n=w.nextNode())){
    if(n.nodeType===1){if(n.tagName==='BR'||n.tagName==='IMG')cur=null;continue;}
    if(!n.data.trim()) {continue;}
    var b=n.parentElement;
    while(b!==document.body&&inline(b)) b=b.parentElement;
    if(b===document.body) continue;
    if(!cur||cur.b!==b){cur={b:b,nodes:[]};runs.push(cur);}
    cur.nodes.push(n);
  }
  // 「（m³）です」のように、かっこの後のひらがなだけが次の行に落ちないよう、見えない文字（U+2060）でつなぐ
  runs.forEach(function(r){
    var last='';
    r.nodes.forEach(function(x){
      var d=(last+x.data).replace(/([」』）)\]］】〉》”])(?=[ぁ-ん])/g,'$1\u2060').slice(last.length);
      last=x.data.slice(-1); if(d!==x.data) x.data=d;
    });
  });
  runs.forEach(function(r){
    var t=r.nodes.map(function(x){return x.data;}).join('');
    if(!JA.test(t)) return;
    if(getComputedStyle(r.b).whiteSpace==='nowrap') return;   // 1行に固定してある所はさわらない
    r.b.setAttribute('data-lb','');
    var p=points(t,/^T[HD]$/.test(r.b.tagName)||!!r.b.closest('td,th,.hb-k')),end=t.length,i,k;
    for(i=r.nodes.length-1;i>=0;i--){                        // 後ろから入れると位置がずれない
      var x=r.nodes[i],start=end-x.data.length;
      for(k=p.length-1;k>=0;k--){
        if(p[k]<start||p[k]>=end) continue;
        var y=p[k]===start?x:x.splitText(p[k]-start);
        y.parentNode.insertBefore(document.createElement('wbr'),y);
      }
      end=start;
    }
  });
})();
