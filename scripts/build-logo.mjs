/**
 * Генератор логотипа WE МОЛОДЬ (brand/*.svg).
 * Літери — контури Montserrat Black Italic (SIL OFL), геометрія підібрана накладанням на brand/logo-reference.jpg.
 *
 * Запуск:
 *   npm i --no-save opentype.js@1
 *   FONT=/шлях/до/Montserrat-BlackItalic.ttf node scripts/build-logo.mjs brand
 */
import ot from "opentype.js";
import fs from "node:fs";

const f=ot.loadSync(process.env.FONT || 'Montserrat-BlackItalic.ttf');
const cfg={weCap:98,weLeft:204,weBase:210,weTrack:-7,mCap:61.5,mLeft:186,mBase:292,mWidth:420,skew:2,rot:-4,cx:350,cy:190};
const plaque=[[193,94],[501,94],[456,221],[149,221]];
const R=cfg.rot*Math.PI/180, cos=Math.cos(R), sin=Math.sin(R);
const rot=([x,y])=>[cfg.cx+(x-cfg.cx)*cos-(y-cfg.cy)*sin, cfg.cy+(x-cfg.cx)*sin+(y-cfg.cy)*cos];
function word(t,cap,left,base,track,targetW){const size=cap/0.7;const gl=f.stringToGlyphs(t);
 const nat=f.getPath(t,0,0,size).getBoundingBox();let tr=targetW?(targetW-(nat.x2-nat.x1))/(t.length-1):track;
 let x=0;const p=new ot.Path();gl.forEach((g,i)=>{p.extend(g.getPath(x,0,size));x+=g.advanceWidth*size/1000+tr+(i<gl.length-1?f.getKerningValue(g,gl[i+1])*size/1000:0)});
 const bb=p.getBoundingBox();const k=Math.tan(cfg.skew*Math.PI/180);
 p.commands.forEach(c=>{for(const [a,b] of [['x','y'],['x1','y1'],['x2','y2']]) if(c[a]!==undefined){const X=c[a]-bb.x1+left-k*c[b],Y=c[b]+base;const [rx,ry]=rot([X,Y]);c[a]=rx;c[b]=ry;}});
 return p;}
const we=word('WE',cfg.weCap,cfg.weLeft,cfg.weBase,cfg.weTrack), mo=word('МОЛОДЬ',cfg.mCap,cfg.mLeft,cfg.mBase,0,cfg.mWidth);
const pl=plaque.map(rot);
function bbox(paths,polys){let xs=[],ys=[];paths.forEach(p=>{const b=p.getBoundingBox();xs.push(b.x1,b.x2);ys.push(b.y1,b.y2)});polys.forEach(q=>q.forEach(([x,y])=>{xs.push(x);ys.push(y)}));return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];}
function svg(parts,box,pad,title,extra=''){const [x1,y1,x2,y2]=box;const ox=x1-pad,oy=y1-pad,w=x2-x1+2*pad,h=y2-y1+2*pad;
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w.toFixed(1)} ${h.toFixed(1)}" role="img" aria-label="${title}"><title>${title}</title>${extra}<g transform="translate(${(-ox).toFixed(2)} ${(-oy).toFixed(2)})">${parts}</g></svg>\n`;}
const poly=`<polygon fill="#D6FA52" points="${pl.map(p=>p.map(v=>v.toFixed(2)).join(',')).join(' ')}"/>`;
const weD=we.toPathData(2), moD=mo.toPathData(2);
const full=bbox([we,mo],[pl]);
const out=process.argv[2];
fs.writeFileSync(out+'/logo.svg',svg(`${poly}<path fill="#0A0A0A" d="${weD}"/><path fill="#0A0A0A" d="${moD}"/>`,full,6,'WE МОЛОДЬ'));
fs.writeFileSync(out+'/logo-dark.svg',svg(`${poly}<path fill="#0A0A0A" d="${weD}"/><path fill="#FFFFFF" d="${moD}"/>`,full,6,'WE МОЛОДЬ'));
const mb=bbox([],[pl]);
fs.writeFileSync(out+'/mark.svg',svg(`${poly}<path fill="#0A0A0A" d="${weD}"/>`,mb,4,'WE'));
// favicon: square, black bg, mark centered
const [a,b,c,d]=mb;const mw=c-a,mh=d-b;const S=mw*0.80;
const fav=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S.toFixed(1)} ${S.toFixed(1)}"><clipPath id="c"><rect width="${S.toFixed(1)}" height="${S.toFixed(1)}" rx="${(S*0.22).toFixed(1)}"/></clipPath><g clip-path="url(#c)"><rect width="${S.toFixed(1)}" height="${S.toFixed(1)}" fill="#0A0A0A"/><g transform="translate(${((S-mw)/2-a).toFixed(2)} ${((S-mh)/2-b).toFixed(2)})">${poly}<path fill="#0A0A0A" d="${weD}"/></g></g></svg>\n`;
fs.writeFileSync(out+'/favicon.svg',fav);
fs.writeFileSync(out+'/geom.json',JSON.stringify({full,mark:mb}));
