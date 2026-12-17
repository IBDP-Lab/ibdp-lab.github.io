(() => {
  const form = document.querySelector('#submit-work');
  const preview = document.querySelector('#preview');
  const error = document.querySelector('#form-error');
  const save = document.querySelector('#save');
  form.elements.date.value = new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'}).slice(0,7);
  function hideDraft() {
    error.textContent = '';
    preview.hidden = true;
    if (save.hasAttribute('href')) URL.revokeObjectURL(save.href);
    save.removeAttribute('href');
  }
  form.addEventListener('input', hideDraft);
  form.addEventListener('submit', ev => {
    ev.preventDefault();
    hideDraft();
    const data = new FormData(form);
    const get = key => data.get(key).trim();
    const work = {title:get('title'), authors:get('authors'), date:get('date'), summary:get('summary'), links:{}};
    for (const key of Object.keys(Works.labels)) {
      if (get(key)) work.links[key] = get(key);
    }
    try { Works.validate(work); }
    catch (reason) { error.textContent = reason.message; return; }
    const slug = work.title.toLowerCase().replace(/[^a-z0-9가-힣]+/g,'-').replace(/^-|-$/g,'').slice(0,50);
    save.download = `${work.date}-${slug || 'project'}.json`;
    save.href = URL.createObjectURL(new Blob([JSON.stringify(work,null,2)+'\n'],{type:'application/json;charset=utf-8'}));
    document.querySelector('#draft').innerHTML = Works.card(work);
    preview.hidden=false;
    preview.focus({preventScroll:true});
    preview.scrollIntoView({block:'nearest'});
  });
})();
