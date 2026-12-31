// ---------------------------------------------------------------- "Report a problem": what went wrong in the player's words, together with the debug info, to copy, to share (phones) or to post on GitHub
// Nothing is sent by itself. The whole text is shown first, and the player chooses where it goes.
const REP={
  issues:'',  /* the project's page for new issues, such as https://github.com/<owner>/<project>/issues/new. While it is empty there is no GitHub button */
  info:'',
  full(){const t=$('rpT').value.trim();return (t?'What went wrong: '+t+'\n\n':'')+REP.info},
  // GitHub takes the text in the address, which may hold about 8000 characters: the facts, the errors and the newest log lines go in, and the whole report is on the clipboard
  link(){const t=$('rpT').value.trim(),name=(typeof TABLE!=='undefined'&&TABLE.name)||'',L=REP.info.split('\n'),cut=L.findIndex(l=>/^Log \(last lines\)/.test(l)),head=L.slice(0,cut<0?L.length:cut).filter(l=>!/^\s+\d\d:\d\d:\d\d /.test(l)).map(l=>l.slice(0,400)),log=cut<0?[]:L.slice(cut+1).map(l=>l.slice(0,220));
    const make=n=>'**What went wrong**\n'+(t||'(please describe it here)').slice(0,1500)+'\n\n**Debug info**\n```\n'+head.slice(0,60).join('\n')+(n?'\nLog (last lines):\n'+log.slice(-n).join('\n'):'')+'\n```\n(The whole report was copied to the clipboard: paste it below if more is needed.)';
    const title=((name?name.slice(0,60)+': ':'')+(t.split('\n')[0]||'problem')).slice(0,110),url=b=>REP.issues+'?title='+encodeURIComponent(title)+'&body='+encodeURIComponent(b);let n=log.length;while(n>0&&url(make(n)).length>7200)n--;let u=url(make(n));while(u.length>7200&&head.length>8){head.pop();u=url(make(0))}return u},
  text(){$('rpP').textContent=REP.info},
  show(on){const el=$('rep');el.hidden=!on;if(!on)return;REP.info=debugInfo();REP.text();$('rpG').hidden=!REP.issues;$('rpS').hidden=!navigator.share;$('rpN').textContent='';if(!document.body.classList.contains('bytouch'))$('rpT').focus()},
  said(t){$('rpN').textContent=t}
};
$('bRep').onclick=()=>REP.show(true);$('rpX').onclick=()=>REP.show(false);
$('rpC').onclick=()=>{copyText(REP.full());cenDebug();REP.said('Copied. Paste it into your message, forum post or chat.')};
$('rpS').onclick=async()=>{try{await navigator.share({title:'VisualPinballJS: '+(TABLE.name||'problem'),text:REP.full()});REP.said('Shared.')}catch(e){if(e.name!=='AbortError'){copyText(REP.full());REP.said('Sharing did not work here, so the report was copied instead.')}}};
$('rpG').onclick=()=>{copyText(REP.full());window.open(REP.link(),'_blank','noopener');REP.said('GitHub opens in a new tab with the report filled in. You need a free GitHub account, and nothing is posted until you press the green button there.')};
for(const k of ['keydown','keyup'])$('rep').addEventListener(k,e=>{e.stopPropagation();if(k==='keydown'&&e.key==='Escape')REP.show(false)});
