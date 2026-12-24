const {round,sqrt,ceil}=Math;
export function oval(g,c,x,y,z,a,b=a,d=a){
  for(let i=-Math.floor(a);i<=a;i++)for(let j=-Math.floor(b);j<=b;j++){
    const h=1-(i/a)**2-(j/b)**2;
    if(h>=0){const r=Math.floor(d*sqrt(h));g.box(round(x)+i,round(y)+j,round(z)-r,round(x)+i,round(y)+j,round(z)+r,c);}
  }
}
export function strand(g,c,...points){
  for(let i=1;i<points.length;i++){
    const [x,y,z,r=0]=points[i-1],[X,Y,Z,R=r]=points[i],n=ceil(Math.hypot(X-x,Y-y,Z-z)*1.6);
    for(let k=0;k<=n;k++){
      const f=k/n,a=round(x+f*(X-x)),b=round(y+f*(Y-y)),d=round(z+f*(Z-z)),w=r+(R-r)*f;
      if(w<1)g.set(a,b,d,c);else oval(g,c,a,b,d,w);
    }
  }
}
