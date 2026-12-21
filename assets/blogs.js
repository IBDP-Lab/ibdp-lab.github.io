// Keep the last published links in the HTML while the independent feed cache loads.
// Inclusive calendar-month window in Korea, with end-of-month clamping.
function recentPost(date,now=new Date()){
  if(!/^\d{4}-\d\d-\d\d$/.test(date||''))return false;
  const stamp=new Date(date+'T00:00:00Z');
  if(!Number.isFinite(+stamp)||stamp.toISOString().slice(0,10)!==date)return false;
  const kst=new Date(now.getTime()+9*3600000);
  const year=kst.getUTCFullYear(),month=kst.getUTCMonth()-3;
  const day=Math.min(kst.getUTCDate(),new Date(Date.UTC(year,month+1,0)).getUTCDate());
  return date>=new Date(Date.UTC(year,month,day)).toISOString().slice(0,10) && date<=kst.toISOString().slice(0,10);
}
if(typeof module!=='undefined')module.exports=recentPost;
if(typeof document!=='undefined')(() => {
  const entries=[...document.querySelectorAll('.blog-entry[data-feed]')];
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
    if(old && old.dateTime>post.date && row.querySelector('.blog-kind')?.textContent==='최신글')return;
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
  const toggle=document.getElementById('blog-toggle');
  if(toggle)toggle.onclick=()=>{
    toggle.setAttribute('aria-expanded',String(toggle.getAttribute('aria-expanded')!=='true'));
    applyWindow();
  };
  function applyWindow(){
    if(!home)return;
    const items=[...home.children],date=el=>el.querySelector('time')?.dateTime||'';
    const sorted=[...items].sort((a,b)=>date(b).localeCompare(date(a)));
    const expanded=!toggle||toggle.getAttribute('aria-expanded')==='true';
    let count=0;
    for(const row of sorted)row.hidden=!recentPost(date(row))||(++count>4&&!expanded);
    home.closest('.blog-strip').hidden=!count;
    if(toggle){
      toggle.hidden=count<=4;
      toggle.textContent=expanded?'접기':'나머지 '+(count-4)+'개 글 보기';
    }
    if(items.some((item,i)=>item!==sorted[i]))home.append(...sorted);
  }
  let last=0;
  async function refresh(){
    applyWindow();
    if(!entries.length||document.hidden || Date.now()-last<300000)return;
    last=Date.now();
    try{
      const res=await fetch(endpoint,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-cache'});
      if(!res.ok)return;
      const posts=await res.json();
      for(const row of entries)render(row,posts[row.dataset.feed]);
      applyWindow();
    }catch{/* Keep eligible cached posts available offline. */}
  }
  refresh();
  document.addEventListener('visibilitychange',refresh);
  setInterval(refresh,15*60*1000);
  if(home)setInterval(applyWindow,60000);
})();
