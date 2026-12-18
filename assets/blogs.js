// Keep the last published links in the HTML while the independent feed cache loads.
(() => {
  const entries=[...document.querySelectorAll('.blog-entry[data-feed]')];
  if(!entries.length)return;
  const endpoint='https://raw.githubusercontent.com/IBDP-Lab/ibdp-lab.github.io/blog-feed/latest.json';
  const home=document.querySelector('.blog-strip>div');
  const valid=(feed,post)=>{
    if(!post || typeof post.title!=='string'||!post.title.trim()||!(/^\d{4}-\d\d-\d\d$/).test(post.date))return false;
    try{
      const host=new URL(feed).hostname,link=new URL(post.url);
      const domains={'rss.blog.naver.com':['blog.naver.com','m.blog.naver.com'],'v2.velog.io':['velog.io']};
      return link.protocol==='https:'&&!link.username&&!link.password&&!link.port&&[host,...(domains[host]||[])].includes(link.hostname);
    }catch{return false;}
  };
  function render(row,post){
    if(!valid(row.dataset.feed,post))return;
    const old=row.querySelector('time');
    if(old && old.dateTime>post.date)return;
    if(old?.dateTime===post.date && row.querySelector('.blog-post')?.getAttribute('href')===post.url &&
       row.querySelector('.blog-post')?.textContent.trim()===post.title)return;
    const link=row.querySelector('.blog-owner').cloneNode(true);
    const arrow=link.querySelector('svg');
    link.className='blog-post';link.href=post.url;
    link.textContent=post.title;
    if(arrow)link.append(' ',arrow);
    const badge=document.createElement('span');
    badge.className='blog-kind';badge.textContent='최신글';
    const date=document.createElement('time');
    date.dateTime=post.date;date.textContent=post.date.replaceAll('-','.');
    row.replaceChildren(row.querySelector('.blog-owner'),badge,link,date);
  }
  let last=0;
  async function refresh(){
    if(document.hidden || Date.now()-last<300000)return;
    last=Date.now();
    try{
      const res=await fetch(endpoint,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-cache'});
      if(!res.ok)return;
      const posts=await res.json();
      for(const row of entries)render(row,posts[row.dataset.feed]);
      if(home){
        const items=[...home.children],date=el=>el.querySelector('time')?.dateTime||'';
        const sorted=[...items].sort((a,b)=>date(b).localeCompare(date(a)));
        if(items.some((item,i)=>item!==sorted[i]))home.append(...sorted);
      }
    }catch{/* The static links stay available offline. */}
  }
  refresh();
  document.addEventListener('visibilitychange',refresh);
  setInterval(refresh,15*60*1000);
})();
