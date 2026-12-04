// Reusable, DOM-independent menu pagination. No launch side effects.
(function(root){'use strict';
function create(items,perPage=4){
 if(!Array.isArray(items)||!Number.isInteger(perPage)||perPage<1||perPage>24)throw new TypeError('Invalid menu pages');
 const ids=items.map(i=>i?.id);
 if(ids.some(id=>typeof id!=='string'||!id.trim())||new Set(ids).size!==ids.length)throw new TypeError('Invalid menu IDs');
 const entries=items.map(i=>Object.freeze({...i}));
 let page=0,selected=ids[0]??null;
 const count=Math.max(1,Math.ceil(entries.length/perPage));
 function select(id){const index=ids.indexOf(id);if(index<0)return false;selected=id;page=Math.floor(index/perPage);return true;}
 function go(target){if(!Number.isInteger(target))return false;
  const next=Math.max(0,Math.min(count-1,target));if(next===page)return false;
  page=next;const visible=ids.slice(page*perPage,(page+1)*perPage);
  if(!visible.includes(selected))selected=visible[0]??null;return true;
 }
 function snapshot(){return Object.freeze({page,count,selected,items:Object.freeze(entries.slice(page*perPage,(page+1)*perPage)),canPrevious:page>0,canNext:page<count-1});}
 return Object.freeze({select,go,previous:()=>go(page-1),next:()=>go(page+1),snapshot});
}
function swipeDirection(dx,dy,{threshold=48,dominance=1.5}={}){
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||!Number.isFinite(threshold)||threshold<1||!Number.isFinite(dominance)||dominance<1)return 0;
 return Math.abs(dx)>=threshold&&Math.abs(dx)>=Math.abs(dy)*dominance?(dx<0?1:-1):0;
}
root.SectorMenuPages=Object.freeze({create,swipeDirection});
})(typeof window!=='undefined'?window:globalThis);
