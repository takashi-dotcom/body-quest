export function paint(c,forest){
 if(!c)return
 let g=c.getContext('2d'),seed=14,r=()=> (seed=seed*16807%2147483647)/2147483647
 function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(Math.floor(x),Math.floor(y),w,h)}
 for(let y=0;y<100;y++)rect(0,y,200,1,forest?'hsl(205 36% '+(32+y*.7)+'%)':'hsl('+(195-y*2)+' 65% '+(64+y*.45)+'%)')
 for(let y=-11;y<=11;y++){let s=Math.floor(Math.sqrt(121-y*y));rect(139-s,27+y,2*s+1,1,'#fff2ba')}
 for(let i=0;i<20;i++)rect(r()*200,r()*35,4+~~(r()*26),1,'#fff7d575')
 for(let n=0;n<3;n++)for(let x=0;x<200;x++){
 let y=45+n*10+10*Math.sin(x/23+n*4)+6*Math.sin(x/11+n)+r()*3
 rect(x,y,1,70,['#7699a0','#497880','#275e58'][n])}
 rect(0,70,200,30,'#7aab66')
 for(let i=0;i<450;i++)rect(r()*200,70+r()*30,3,1,i%2?'#9fc276':'#659656')
 for(let y=0;y<30;y++)rect(104+Math.sin(y/8)*16-y*.6,70+y,5+y,1,'#e8c98e')
 function pine(x,y,h){rect(x-1,y-h,3,h,'#544536');for(let i=0;i<h-4;i++){let w=Math.floor(i*.24)+1-(i%8<2?2:0);rect(x-w,y-h+i,w*2,1,'#16473f');rect(x-w,y-h+i,w,1,'#307055')}}
 for(let i=0;i<38;i++)pine(r()*200,72+r()*4,8+~~(r()*18))
 function hut(x,y,h){rect(x-9,y-h,18,h,'#f5ce90');rect(x+4,y-h,6,h,'#b98254');for(let i=0;i<11;i++)rect(x-i-1,y-h-10+i,2*i+3,1,'#a74834');rect(x-3,y-8,5,8,'#633d35');rect(x+5,y-8,3,4,'#fff0a1')}
 if(!forest){hut(79,72,21);hut(60,77,10);hut(95,76,9)}else for(let i=0;i<3;i++)rect(62+i*18,42+i*6,9,33-i*6,'#91a89a')
 for(let i=0;i<14;i++)pine(i%2?r()*45:155+r()*45,82+r()*22,28+~~(r()*48))
 for(let i=0;i<56;i++)rect(r()*200,77+r()*23,1,1,'#fff5a4')
}
