(() => {
  const main = document.querySelector('main');
  if (!main) return;
  const storageKey = 'hyunan.property-review.v1';
  const read = () => JSON.parse(localStorage.getItem(storageKey) || '[]');
  const path = location.pathname;
  const here = () => location.origin + path + '?review=1';
  const targets = 'h1,h2,h3,p,figure,img,.property-case-card,.role-card,a,button,li';
  let active, editing, picking = true;
  function describe(el) {
    return (el.innerText || el.alt || el.querySelector('img')?.alt || '사진').trim().replace(/\s+/g, ' ');
  }
  function targetFor(el) {
    const card = el.closest('.property-case-card');
    return card || el.closest('figure') || el.closest(targets) || el;
  }
  function locate(note) {
    const items = Array.from(main.querySelectorAll(note.tag));
    return items.filter(el => describe(el) === note.quote)[note.occurrence];
  }
  function make(tag, txt) {
    const el = document.createElement(tag);
    if (txt) el.textContent = txt;
    return el;
  }
  function button(txt, fn) {
    const b = make('button', txt); b.type = 'button'; b.onclick = fn; return b;
  }
  const bar = make('aside'); bar.className = 'hy-review-bar';
  const toggle = button('', () => {picking = !picking; paint();});
  const listButton = button('', showList);
  const nav = make('select'); nav.setAttribute('aria-label','검토할 페이지');
  for (const [key,label] of Object.entries({'':'입장 선택',tenant:'임차인',landlord:'임대인',buyer:'매수인',seller:'매도인',broker:'공인중개사'})) {
    const option = make('option',label); option.value = '/property-guide/' + (key ? key + '/' : '');
    option.selected = option.value === path; nav.append(option);
  }
  nav.onchange = () => location.assign(nav.value + '?review=1');
  bar.append(nav,toggle,listButton); document.body.prepend(bar);
  for (const a of document.querySelectorAll('a[href]')) {
    const url = new URL(a.href, location.href);
    if (url.origin === location.origin && url.pathname.startsWith('/property-guide/')) {
      url.searchParams.set('review','1'); a.href = url;
    }
  }
  const panel = make('dialog'); panel.className = 'hy-review-panel';
  panel.setAttribute('aria-label','홈페이지 주석'); document.body.append(panel);
  function open() { if (!panel.open) panel.showModal(); }
  function records() { try { return read(); } catch { return []; } }
  function persist(rows) {
    try { localStorage.setItem(storageKey,JSON.stringify(rows)); return true; }
    catch { alert('이 브라우저에 저장할 수 없습니다. 주석 내용을 복사해 주세요.'); return false; }
  }
  function paint() {
    bar.dataset.picking = String(picking);
    toggle.textContent = picking ? '주석 모드 ✓' : '주석 모드 켜기';
    toggle.setAttribute('aria-pressed',String(picking));
    const rows = records(); listButton.textContent = '주석 ' + rows.length + '개';
    main.querySelectorAll('.hy-reviewed').forEach(el => el.classList.remove('hy-reviewed'));
    rows.filter(n => n.path === path).forEach(n => locate(n)?.classList.add('hy-reviewed'));
  }
  function editor(note) {
    editing = note; panel.replaceChildren();
    const heading = make('h2',note ? '주석 수정' : '이 부분에 주석 달기');
    const excerpt = make('blockquote', note ? note.quote : describe(active));
    const input = make('textarea'); input.placeholder = '어떻게 바꾸면 좋을까요?'; input.setAttribute('aria-label','수정 의견');
    input.value = note?.body || '';
    const save = button('저장', () => {
      const body = input.value.trim(); if (!body) {input.focus(); return;}
      const rows = records();
      if (editing) {
        const idx = rows.findIndex(n=>n.id===editing.id);
        if(idx<0){showList();return;} rows[idx] = {...rows[idx],body};
      } else {
        const tag = active.tagName.toLowerCase(), quote = describe(active);
        const occurrence = Array.from(main.querySelectorAll(tag)).filter(el=>describe(el)===quote).indexOf(active);
        rows.push({id:crypto.randomUUID(),path,url:here(),page:main.querySelector('h1').textContent,tag,quote,occurrence,body});
      }
      if (persist(rows)) {panel.close();paint();}
    });
    panel.append(heading,excerpt,input,save,button('닫기',()=>panel.close())); open(); input.focus();
  }
  function showList() {
    panel.replaceChildren(make('h2','모든 페이지의 주석')); const rows=records();
    if(!rows.length) panel.append(make('p','주석 모드에서 고치고 싶은 문장이나 사진을 누르세요.'));
    for(const n of rows) {
      const section=make('section'); section.append(make('small',n.page),make('blockquote',n.quote),make('p',n.body),button('수정',()=>editor(n)));
      if(n.path===path) section.append(button('위치 보기',()=>{panel.close();locate(n)?.scrollIntoView({block:'center'});}));
      else { const a=make('a','페이지 열기');a.href=n.path+'?review=1';section.append(a); }
      panel.append(section);
    }
    if(rows.length)panel.append(button('전체 복사',async()=>{
      const text=rows.map(n=>'['+n.page+'] '+n.quote+'\n수정 의견: '+n.body).join('\n\n');
      try {await navigator.clipboard.writeText(text);panel.prepend(make('p','복사했습니다. 이 채팅에 붙여 넣어 주세요.'));}
      catch {const t=make('textarea');t.value=text;panel.append(t);t.focus();t.select();}
    }));
    panel.append(button('닫기',()=>panel.close()));open();
  }
  document.addEventListener('click',e=>{
    if(!picking || !main.contains(e.target))return;
    const hit=e.target.closest(targets); if(!hit || !main.contains(hit))return;
    e.preventDefault(); e.stopImmediatePropagation();active=targetFor(hit);editor();
  },true);
  window.addEventListener('storage',paint);paint();
})();