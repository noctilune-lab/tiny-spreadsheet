import*as fs from'node:fs';
import{join}from'node:path';
const I=process.env.MAKEFUN_INPUT_DIR??'/input',O=process.env.MAKEFUN_OUTPUT_DIR??'/output';
const TOK=/\s*(?:(\d+(?:\.\d+)?)|("(?:[^"]|"")*")|(\$?[A-Z]\$?[1-9]\d{0,2}(?::\$?[A-Z]\$?[1-9]\d{0,2})?)(?![\w.(])|([A-Za-z_][\w.]*)|(<>|<=|>=|[-+*/^&=<>%(),]))/g;
const NUM=/^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*(%?)\s*$/;
const[DV,VA,RF,NM,NA,NE,CR]=['#DIV/0!','#VALUE!','#REF!','#NAME?','#N/A','#NUM!','#CIRC!'].map(e=>({e}));
const isN=v=>typeof v==='number',isS=v=>typeof v==='string',isB=v=>typeof v==='boolean';
const at=s=>[s.charCodeAt(0)-64,+s.slice(1)];
function parse(src){
const ts=[...src.matchAll(TOK)],rs=[];let i=0;
const op=v=>ts[i]?.[5]===v,bin=(nx,ops)=>()=>{let a=nx();for(;ops.includes(ts[i]?.[5]);)a=[ts[i++][5],a,nx()];return a;};
const prim=()=>{
const t=ts[i++];
if(t[1])return['l',+t[1]];
if(t[2])return['l',t[2].slice(1,-1).replaceAll('""','"')];
if(t[3]){const[p,q]=t[3].replaceAll('$','').split(':').map(at),g=q?[Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.max(p[0],q[0]),Math.max(p[1],q[1])]:[...p,...p];return rs.push(g),[q?'g':'r',g];}
if(t[4]){const w=t[4].toUpperCase(),a=[];if(!op('('))return w==='TRUE'||w==='FALSE'?['l',w==='TRUE']:['e'];for(i++;!op(')');op(',')&&i++)a.push(cmp());return i++,['f',w,a];}
const e=cmp();return i++,e;
};
const un=()=>op('-')||op('+')?['n',ts[i++][5],un()]:prim(),pct=()=>{let a=un();for(;op('%');i++)a=['p',a];return a;};
const cmp=bin(bin(bin(bin(bin(pct,['^']),['*','/']),['+','-']),['&']),['=','<>','<','>','<=','>=']);
return{t:cmp(),rs};
}
function workbook(text){
const cells=new Map(),fms=[];
for(const line of text.split('\n')){
if(!line)continue;
const[ref,s]=line.split('\t'),[c,r]=at(ref),x={c,r,ref,f:s[0]==='='};
if(x.f)x.p=parse(s.slice(1)),fms.push(x);
else x.v=s[0]==="'"?s.slice(1):s==='TRUE'?!0:s==='FALSE'?!1:/^-?\d+(\.\d+)?$/.test(s)?+s:s;
cells.set(r*32+c,x);
}
for(const f of fms){const d=f.d=new Set();for(const[c1,r1,c2,r2]of f.p.rs)if(c1===c2&&r1===r2){const g=cells.get(r1*32+c1);g?.f&&d.add(g);}else for(const g of fms)g.c>=c1&&g.c<=c2&&g.r>=r1&&g.r<=r2&&d.add(g);}
for(const f of fms){const s=new Set(),q=[...f.d];for(const w of q)if(w===f){f.circ=1;break;}else if(!s.has(w))s.add(w),q.push(...w.d);}
const E=e=>{throw e;},fin=x=>Number.isFinite(x)?x:E(NE),chk=v=>v?.e?E(v):v;
const get=(c,r)=>{const x=cells.get(r*32+c);if(!x)return null;if(!x.f)return x.v;if(x.circ)return CR;if(!('v'in x))try{x.v=ev(x.p.t)??0;}catch(e){x.v=e;}return x.v;};
let m,u;
const N=v=>isN(v)?v:v===null?0:v.e?E(v):isB(v)?+v:(m=NUM.exec(v))?(m[2]?+m[1]/100:+m[1]):E(VA);
const S=v=>isS(v)?v:v===null?'':v.e?E(v):isB(v)?(v?'TRUE':'FALSE'):''+Number(v.toPrecision(15));
const B=v=>isB(v)?v:v===null?!1:v.e?E(v):isN(v)?v!==0:(u=v.toUpperCase())==='TRUE'?!0:u==='FALSE'?!1:E(VA);
const Z=x=>Math.trunc(N(ev(x))),rk=v=>isN(v)?0:isS(v)?1:2;
const ord=(a,b)=>{
if(a===b)return 0;
const d=(x,y)=>x===null?(isN(y)?0:isS(y)?'':!1):x;
a=d(a,b);b=d(b,a);
const ra=rk(a),rb=rk(b);
if(ra!==rb)return ra-rb;
if(ra===1)a=a.toLowerCase(),b=b.toLowerCase();
return a<b?-1:a>b?1:0;
};
const rect=n=>n[0]==='g'||n[0]==='r'?n[1]:0;
const all=([c1,r1,c2,r2])=>{const o=[];for(let r=r1;r<=r2;r++)for(let c=c1;c<=c2;c++)o.push(get(c,r));return o;};
const nums=a=>{const o=[];for(const x of a){const q=rect(x);if(q)for(const v of all(q))chk(v),isN(v)&&o.push(v);else o.push(N(ev(x)));}return o;};
const look=(v,l,t)=>{let f=-1,rv=rk(v);for(let k=0;k<l.length;k++){const x=l[k];if(x===null||x.e||rk(x)!==rv)continue;const o=ord(x,v);if(!t){if(!o)return k;}else if(t*o<=0)f=k;else break;}return f<0?E(NA):f;};
const sum=xs=>xs.reduce((s,x)=>s+x,0),ext=(a,hi)=>{const xs=nums(a);return xs.length?xs.reduce((r,x)=>(hi?x>r:x<r)?x:r):0;};
const ar=(a,lo,hi=lo)=>(a.length<lo||a.length>hi)&&E(VA);
const side=(a,L)=>{ar(a,1,2);const t=S(ev(a[0])),n=a[1]?Z(a[1]):1;return n<0?E(VA):L?t.slice(0,n):n?t.slice(-n):'';};
const part=(a,k)=>{ar(a,1);const n=Math.floor(N(ev(a[0])));(n<61||n>2958465)&&E(NE);const d=new Date((n-25569)*864e5);return k?k<2?d.getUTCMonth()+1:d.getUTCDate():d.getUTCFullYear();};
const F={
__proto__:null,
SUM:a=>fin(sum(nums(a))),AVERAGE:a=>{const xs=nums(a);return xs.length?fin(sum(xs)/xs.length):E(DV);},MIN:a=>ext(a,0),MAX:a=>ext(a,1),
COUNT:a=>{let n=0;for(const x of a){const q=rect(x);if(q)for(const v of all(q))isN(v)&&n++;else try{const v=ev(x);if(isN(v)||isB(v)||(isS(v)&&(N(v),1)))n++;}catch{}}return n;},
IF:a=>(ar(a,2,3),B(ev(a[0]))?ev(a[1]):a[2]?ev(a[2]):!1),
VLOOKUP:a=>{ar(a,3,4);const v=ev(a[0])??E(NA),q=rect(a[1])||E(VA),c=Z(a[2]),ap=a[3]?B(ev(a[3])):1;c<1&&E(VA);c>q[2]-q[0]+1&&E(RF);return get(q[0]+c-1,q[1]+look(v,all([q[0],q[1],q[0],q[3]]),ap?1:0));},
INDEX:a=>{ar(a,2,3);const q=rect(a[0])||E(VA);let r=Z(a[1]),c=a[2]?Z(a[2]):1;if(!a[2]&&q[1]===q[3]&&q[2]>q[0])[r,c]=[1,r];(r<1||c<1)&&E(VA);(r>q[3]-q[1]+1||c>q[2]-q[0]+1)&&E(RF);return get(q[0]+c-1,q[1]+r-1);},
MATCH:a=>{ar(a,2,3);const v=ev(a[0])??E(NA),q=rect(a[1])||E(VA),t=a[2]?Math.sign(Z(a[2])):1;q[1]!==q[3]&&q[0]!==q[2]&&E(NA);return look(v,all(q),t)+1;},
CONCAT:a=>{let s='',q;for(const x of a)for(const v of(q=rect(x))?all(q):[ev(x)])s+=S(v);return s;},
LEFT:a=>side(a,1),RIGHT:a=>side(a,0),LEN:a=>(ar(a,1),S(ev(a[0])).length),
DATE:a=>{ar(a,3);const[y,m,d]=a.map(Z);(y<1900||y>9999)&&E(NE);const s=Date.UTC(y,m-1,d)/864e5+25569;return s>=61&&s<=2958465?s:E(NE);},
YEAR:a=>part(a,0),MONTH:a=>part(a,1),DAY:a=>part(a,2),
};
function ev(n){
const[k,a,b]=n;
if(k==='l')return a;
if(k==='e')E(NM);
if(k==='r')return chk(get(a[0],a[1]));
if(k==='g')E(VA);
if(k==='n'){const v=ev(b);return a==='+'?v:-N(v)||0;}
if(k==='p')return N(ev(a))/100;
if(k==='f')return(F[a]??E(NM))(b);
const l=ev(a),r=ev(b);
if(k==='&')return S(l)+S(r);
if('=<>'.includes(k[0])){const o=ord(l,r);return k.includes(o<0?'<':o>0?'>':'=');}
const x=N(l),y=N(r);
return fin(k==='+'?x+y:k==='-'?x-y:k==='*'?x*y:k==='/'?(y?x/y:E(DV)):!x&&!y?E(NE):!x&&y<0?E(DV):x**y);
}
const fmt=v=>v?.e?v.e:isB(v)?(v?'TRUE':'FALSE'):isS(v)?JSON.stringify(v):String(v||0);
return fms.map(x=>`${x.ref}\t${fmt(get(x.c,x.r))}\n`).join('');
}
for(const id of fs.readdirSync(I).sort())fs.mkdirSync(join(O,id),{recursive:true}),fs.writeFileSync(join(O,id,'values.txt'),workbook(fs.readFileSync(join(I,id,'workbook.txt'),'utf8')));
