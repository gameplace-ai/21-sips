/* The logo: a tipsy 2 and 1, each a glass of beer with a face. Drawn as thick pixel strokes. */
{
  const seg=(px,py,[ax,ay],[bx,by])=>{const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(px-ax-t*dx,py-ay-t*dy)};
  const arc=(cx,cy,rx,ry,a,b,n=18)=>Array.from({length:n+1},(_,i)=>{const t=(a+(b-a)*i/n)*Math.PI/180;return[cx+rx*Math.cos(t),cy+ry*Math.sin(t)]});
  // turn paths into a set of filled pixels
  const ink=(w,h,paths,r)=>{const g=[];for(let y=0;y<h;y++){g.push([]);for(let x=0;x<w;x++)g[y][x]=paths.some(p=>p.slice(1).some((q,i)=>seg(x+.5,y+.5,p[i],q)<=r))}return g};
  const paint=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),dot=(x,y,f)=>{g.fillStyle=f;g.fillRect(x,y,1,1)};fn(dot);return c.toDataURL()};
  const letter=(w,h,mask,depth,colour,side)=>dot=>{
    const at=(x,y)=>!!(mask[y]&&mask[y][x]),solid=(x,y)=>{for(let d=0;d<=depth;d++)if(at(x,y-d))return d;return -1};
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const s=solid(x,y);
      if(s===0)dot(x,y,colour(x,y,at));
      else if(s>0)dot(x,y,side);
      else if([[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]].some(([a,b])=>solid(x+a,y+b)>=0))dot(x,y,INK);
    }
  };
  // beer: foam on top with drips, then amber getting deeper, with light on the left edge
  const beer=(foam,drips)=>(x,y,at)=>{
    const line=foam+Math.round(Math.sin(x*1.1)*1)+(drips[x]||0);
    if(y<=line)return !at(x-1,y)||!at(x,y-1)?'#ffffff':y===line?'#e9d9b4':'#fff6de';
    if(!at(x-1,y))return'#fff0a8';
    if(!at(x+1,y)||!at(x,y+1))return'#d97a0a';
    if((x*7+y*13)%41===0)return'#fff0a8';
    return y<20?'#ffcf3f':y<27?'#ffbb22':'#f7a012';
  };
  const two=ink(30,44,[[...arc(14,15,7.5,7.5,195,385),[20,21],[8,33],[8,34],[23,34]]],4.6);
  const one=ink(26,44,[[[6,14],[13.500,8.500],[13.500,34]],[[7,34],[20,34]]],4.6);
  const S=[[...arc(8.500,8,4.600,4.200,325,90,16),...arc(8.500,16.400,4.600,4.200,270,505,16)]];
  const sips=[S,[[[5.500,5],[5.500,20]]],[[[5.500,5],[5.500,20]],[[5.500,5],...arc(9,9,4.600,4,270,450,12),[5.500,13]]],S];
  const L={};
  L.two=[30,44,letter(30,44,two,3,beer(12,{9:5,10:7,11:5,20:3,21:3}),'#9a4d06')];
  L.one=[26,44,letter(26,44,one,3,beer(13,{12:4,13:6,14:4}),'#9a4d06')];
  sips.forEach((p,i)=>{const w=[17,11,18,17][i];L['sip'+i]=[w,28,letter(w,28,ink(w,28,p,2.450),2,(x,y,at)=>!at(x,y-1)||!at(x-1,y)?'#ffffff':!at(x,y+1)?'#c9d8dc':'#f3f8f9','#5d7f8a')]});
  // faces sit on the fat feet of the numbers: [x, y, width, height, colour]
  const W='#ffffff',C='#ff6f86',D='#c96a08';
  const boxes=list=>dot=>{for(const [x,y,w,h,f] of list)for(let a=0;a<w;a++)for(let b=0;b<h;b++)dot(x+a,y+b,f)};
  L.face2=[30,44,boxes([[9,29,5,1,INK],[8,30,1,3,INK],[14,30,1,3,INK],[9,33,5,1,INK],[9,30,5,1,D],[9,31,5,2,W],[12,31,2,2,INK], // heavy-lidded
    [17,29,5,1,INK],[16,30,1,3,INK],[22,30,1,3,INK],[17,33,5,1,INK],[17,30,5,1,D],[17,31,5,2,W],[20,31,2,2,INK],
    [12,35,7,1,INK],[13,36,5,1,'#7a1626'],[15,36,3,1,C],[14,37,4,1,INK],[7,34,2,1,C],[22,34,2,1,C]])];
  L.lids2=[30,44,boxes([[9,30,5,3,'#f7a012'],[9,32,5,1,D],[17,30,5,3,'#f7a012'],[17,32,5,1,D]])];
  L.face1=[26,44,boxes([[6,28,4,1,INK],[5,29,1,4,INK],[10,29,1,4,INK],[6,33,4,1,INK],[6,29,4,4,W],[8,30,2,2,INK], // wide awake
    [15,28,4,1,INK],[14,29,1,4,INK],[19,29,1,4,INK],[15,33,4,1,INK],[15,29,4,4,W],[15,30,2,2,INK],
    [11,35,3,1,INK],[10,34,1,1,INK],[14,34,1,1,INK],[4,34,2,1,C],[19,34,2,1,C]])];
  L.lids1=[26,44,boxes([[6,29,4,4,'#f7a012'],[6,32,4,1,D],[15,29,4,4,'#f7a012'],[15,32,4,1,D]])];
  let css='';for(const [k,[w,h,f]] of Object.entries(L))css+=`.s-l-${k}{background-image:url(${paint(w,h,f)})}`;
  window.LOGO=L;
  const st=document.createElement('style');st.textContent=css;document.head.append(st);
}
