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
  // A number blown out of glass: clear walls, a thick base, beer inside, bubbles, and a puffy head of foam spilling over the top.
  // foam: circles [x, y, radius]. T is the room left above each number for it
  const T=6,GL='#d8f3fa',GD='#8fc3d2',GB='#b9e2ec';
  const glass=(w,h,mask,foam,bubbles,shine)=>dot=>{
    const at=(x,y)=>!!(mask[y]&&mask[y][x]),f=(x,y)=>foam.some(([a,b,r])=>Math.hypot(x+.5-a,y+.5-b)<=r),D=3;
    const base=(x,y)=>{for(let d=1;d<=D;d++)if(at(x,y-d))return d;return 0},any=(x,y)=>at(x,y)||base(x,y)||f(x,y);
    const N8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
    const wall=(x,y)=>N8.some(([a,b])=>!at(x+a,y+b));
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(f(x,y)){
        const low=!f(x,y+1),up=!f(x,y-1)||!f(x-1,y);
        dot(x,y,low?'#d9cfae':!f(x,y+2)?'#efe6c9':up?'#ffffff':(x*5+y*3)%17===0?'#efe6c9':'#fffaf0');
      }else if(at(x,y)){
        if(wall(x,y))dot(x,y,!at(x+1,y)||!at(x,y+1)?GD:GL);
        else if(shine.some(([a,b,c])=>x===a&&y>=b&&y<=c))dot(x,y,'#fffbe0');
        else if(bubbles.some(([a,b])=>a===x&&b===y))dot(x,y,'#fff6c4');
        else dot(x,y,y<T+16?'#ffd84a':y<T+23?'#ffc52b':y<T+30?'#ffb114':'#f59d0c');
      }else if(base(x,y)){const d=base(x,y);dot(x,y,d===D?GD:(x+y)%9===0?'#ffffff':GB)}
      else if(N8.some(([a,b])=>any(x+a,y+b)))dot(x,y,INK);
    }
  };
  const down=ps=>ps.map(p=>p.map(([x,y])=>[x,y+T]));
  const two=ink(32,44+T,down([[...arc(15,15,7.8,7.500,195,385),[21.500,21],[9,33],[9,34],[24.500,34]]]),5.200);
  const one=ink(28,44+T,down([[[7.500,14],[14.500,9],[14.500,34]],[[8,34],[21,34]]]),5.200);
  const S=[[...arc(8.500,8,4.600,4.200,325,90,16),...arc(8.500,16.400,4.600,4.200,270,505,16)]];
  const sips=[S,[[[5.500,5],[5.500,20]]],[[[5.500,5],[5.500,20]],[[5.500,5],...arc(9,9,4.600,4,270,450,12),[5.500,13]]],S];
  const L={};
  L.two=[32,44+T,glass(32,44+T,two,[[7,11,4.200],[12,7.500,4.600],[18,7,5],[24,11,4.300],[15,10.500,4.500],[20,11,4],[4.500,15.500,2.300]],
    [[22,20],[25,23],[21,27],[17,30],[24,18],[14,34],[20,24],[26,36],[7,39],[15,41],[24,42],[6,20]],[[23,17,21],[10,37,37]])];
  L.one=[28,44+T,glass(28,44+T,one,[[8,13,3.600],[12,8.500,4.300],[17,8.500,4.600],[13.500,12,4.400],[18.500,13,3],[20,17,1.900]],
    [[14,20],[17,24],[15,28],[13,31],[17,33],[7,20],[6,40],[14,41],[22,38],[12,24]],[[12,20,29]])];
  sips.forEach((p,i)=>{const w=[17,11,18,17][i];L['sip'+i]=[w,28,letter(w,28,ink(w,28,p,2.450),2,(x,y,at)=>!at(x,y-1)||!at(x-1,y)?'#ffffff':!at(x,y+1)?'#c9d8dc':'#f3f8f9','#5d7f8a')]});
  // faces sit on the fat feet of the numbers: [x, y, width, height, colour]
  const W='#ffffff',C='#ff6f86',D='#c96a08',B='#f7a512';
  const boxes=(ox,list)=>dot=>{for(const [x,y,w,h,f] of list)for(let a=0;a<w;a++)for(let b=0;b<h;b++)dot(x+a+ox,y+b+T,f)};
  L.face2=[32,44+T,boxes(1,[[9,29,5,1,INK],[8,30,1,3,INK],[14,30,1,3,INK],[9,33,5,1,INK],[9,30,5,1,D],[9,31,5,2,W],[12,31,2,2,INK], // heavy-lidded
    [17,29,5,1,INK],[16,30,1,3,INK],[22,30,1,3,INK],[17,33,5,1,INK],[17,30,5,1,D],[17,31,5,2,W],[20,31,2,2,INK],
    [12,35,7,1,INK],[13,36,5,1,'#7a1626'],[15,36,3,1,C],[14,37,4,1,INK],[7,34,2,1,C],[22,34,2,1,C]])];
  L.lids2=[32,44+T,boxes(1,[[9,30,5,3,B],[9,32,5,1,D],[17,30,5,3,B],[17,32,5,1,D]])];
  L.face1=[28,44+T,boxes(1,[[6,28,4,1,INK],[5,29,1,4,INK],[10,29,1,4,INK],[6,33,4,1,INK],[6,29,4,4,W],[8,30,2,2,INK], // wide awake
    [15,28,4,1,INK],[14,29,1,4,INK],[19,29,1,4,INK],[15,33,4,1,INK],[15,29,4,4,W],[15,30,2,2,INK],
    [11,35,3,1,INK],[10,34,1,1,INK],[14,34,1,1,INK],[4,34,2,1,C],[19,34,2,1,C]])];
  L.lids1=[28,44+T,boxes(1,[[6,29,4,4,B],[6,32,4,1,D],[15,29,4,4,B],[15,32,4,1,D]])];
  let css='';for(const [k,[w,h,f]] of Object.entries(L))css+=`.s-l-${k}{background-image:url(${paint(w,h,f)})}`;
  window.LOGO=L;
  const st=document.createElement('style');st.textContent=css;document.head.append(st);
}
