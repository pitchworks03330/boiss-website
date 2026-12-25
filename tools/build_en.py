"""日本語トップ（index.html）から英語版（en/index.html）を作る。
使い方：python3 tools/build_en.py
訳が無い文があると missing に表示されるので、tools/en_translations.json に追記して再実行する。"""
import re,json,sys
import os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')+'/'
TR=json.load(open(R+'tools/en_translations.json',encoding='utf-8'))
tmap=TR['text']
amap=TR['attr']
s=open(R+'index.html',encoding='utf-8').read()
JP=re.compile(r'[\u3040-\u30ff\u4e00-\u9fff]')
missing=set()
def tx(m):
    if m.group(1): return m.group(0)  # script/style untouched here
    t=m.group(2)
    if t is None: return m.group(0)
    if not JP.search(t): return t
    k=t.strip()
    if k in tmap:
        return t.replace(k,tmap[k])
    missing.add(k); return t
s=re.sub(r'(<(?:script|style)\b.*?</(?:script|style)>)|<[^>]+>|([^<]+)',lambda m: m.group(0) if (m.group(1) or m.group(2) is None) else tx(m),s,flags=re.S)
def ta(m):
    v=m.group(2)
    if v in amap: return f'{m.group(1)}="{amap[v]}"'
    if JP.search(v): missing.add('ATTR:'+v)
    return m.group(0)
s=re.sub(r'\b(alt|title|content|aria-label|placeholder|data-inquiry)="([^"]*)"',ta,s)
# scripts: visible strings
rep={
"'ゆっくり自動で流れます・カーソルで停止'":"'Scrolls slowly \u00b7 hover to pause'",
"'横にスワイプしてご覧ください →'":"'Swipe sideways \u2192'",
'aria-label="拡大写真を閉じる"':'aria-label="Close enlarged photo"',
"'写真を拡大：'":"'Enlarge photo: '",
'<small>連携を検討中の方へ</small><strong>企業・教育機関との連携を見る</strong>':'<small>Considering a partnership?</small><strong>See partnerships with companies and schools</strong>',
"'活動実績を閉じる'":"'Show fewer projects'","'活動実績をもっと見る（残り'+remain+'件）'":"'Show more projects ('+remain+' more)'",
"'メールアプリを開きました。送信まで完了したらお問い合わせ完了です。開かない場合は '+TO+' へ直接お送りください。'":"'Your email app has opened. Your inquiry is complete once you send the email. If it did not open, please email '+TO+' directly.'",
"location.href='thanks.html?":"location.href='../thanks.html?",
">写真を拡大<":">Enlarge<","'活動写真'":"'Project photo'",
}
for k,v in rep.items():
    if k not in s: print('JS miss:',k[:50])
    s=s.replace(k,v)
# remove old WP redirect script
s=re.sub(r'<script>\s*/\* 旧サイト（WordPress）.*?</script>\n?','',s,flags=re.S)
# JSON-LD
LD='<script type="application/ld+json">'+json.dumps({"@context":"https://schema.org","@type":"NGO","name":"Bonin Oceanic Island Studies Society (BOISS)","alternateName":"特定非営利活動法人 小笠原海洋島研究会","url":"https://ogasawara-boiss.jp/en/","logo":"https://ogasawara-boiss.jp/images/img-02.jpg","foundingDate":"2008","identifier":{"@type":"PropertyValue","name":"Corporate Number (Japan)","value":"2010005012574"},"email":"info@ogasawara-boiss.jp","telephone":"+81-4998-2-3312","address":{"@type":"PostalAddress","postalCode":"100-2101","addressRegion":"Tokyo","addressLocality":"Ogasawara Village, Chichijima","streetAddress":"Seire-kan, 9-5 Okumura","addressCountry":"JP"},"sameAs":["https://www.instagram.com/boiss_ogasawara/","https://www.facebook.com/ogasawaraboiss/"]})+'</script>'
s=re.sub(r'<script type="application/ld\+json">.*?</script>',lambda m:LD,s,count=1,flags=re.S)
s=s.replace('<html lang="ja">','<html lang="en">',1)
s=s.replace('<link rel="canonical" href="https://ogasawara-boiss.jp/">','<link rel="canonical" href="https://ogasawara-boiss.jp/en/">')
s=s.replace('content="https://ogasawara-boiss.jp/"','content="https://ogasawara-boiss.jp/en/"')
s=s.replace('content="ja_JP"','content="en_US"')
# paths
s=re.sub(r'(src|href)="(images/|js/)',r'\1="../\2',s)
s=re.sub(r"url\((['\"]?)images/",r"url(\1../images/",s)
s=re.sub(r'data-image="images/','data-image="../images/',s)
for p in ['karatsu-report.html','umigomi.html','insects.html','chisan.html','sports.html','data.html','companies.html','databank.html','thanks.html']:
    s=s.replace(f'href="{p}',f'href="../{p}')
s=s.replace('href="index.html','href="./')
# language switch: EN -> 日本語
s=s.replace('href="en/" hreflang="en" lang="en" title="English" style="','href="../" hreflang="ja" lang="ja" title="日本語" style="')
s=re.sub(r'(href="\.\./" hreflang="ja" lang="ja" title="日本語"[^>]*>)EN<',r'\1JP<',s)
s=s.replace('<a class="navlink" data-menu-close="" href="en/" hreflang="en" lang="en"','<a class="navlink" data-menu-close="" href="../" hreflang="ja" lang="ja"')
s=s.replace('<span class="en" style="font-size: 14px; opacity: 0.7">EN</span>','<span class="en" style="font-size: 14px; opacity: 0.7">JP</span>')
s=s.replace('English</span>','日本語</span>').replace('ENGLISH SITE','JAPANESE SITE')
s=s.replace('href="en/" hreflang="en" lang="en" style="display: flex; gap: 14px"><span class="en" style="opacity: 0.6">EN</span>English</a>','href="../" hreflang="ja" lang="ja" style="display: flex; gap: 14px"><span class="en" style="opacity: 0.6">JP</span>日本語サイト</a>')
s=s.replace('</head>','<style id="en-fixes">@media(max-width:768px){#top h1{font-size:30px !important}#top h1 .nw{white-space:normal !important}}@media(max-width:390px){#top h1{font-size:27px !important}}</style>\n</head>',1)
s=s.replace('</a>、<a ','</a>, <a ')
# 日本語の改行のための部品は、英語版では使わない
s=re.sub(r'<style id="footer-lines">.*?</style>\n?','',s,flags=re.S)
s=s.replace('<script src="../js/line-breaks.js" defer></script>\n','')
open(R+'en/index.html','w',encoding='utf-8').write(s)
print('missing',len(missing)); [print(' ',m[:120]) for m in missing]
print('leftover en/ links',s.count('href="en/'))
