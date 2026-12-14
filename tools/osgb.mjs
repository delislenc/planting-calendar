// WGS84 latitude/longitude to British National Grid (Helmert transform: within about 5 m). The page has the same function.
export function osgb(lat,lon){const R=Math.PI/180;let a=6378137,f=1/298.257223563,b=a*(1-f),e2=1-b*b/a/a,p=lat*R,l=lon*R,nu=a/Math.sqrt(1-e2*Math.sin(p)**2);let x=nu*Math.cos(p)*Math.cos(l),y=nu*Math.cos(p)*Math.sin(l),z=(1-e2)*nu*Math.sin(p);
  const s=20.4894e-6,k=R/3600,rx=-0.1502*k,ry=-0.2470*k,rz=-0.8421*k,X=-446.448+(1+s)*x-rz*y+ry*z,Y=125.157+rz*x+(1+s)*y-rx*z,Z=-542.060-ry*x+rx*y+(1+s)*z;
  a=6377563.396;b=6356256.909;e2=1-b*b/a/a;const q=Math.hypot(X,Y);p=Math.atan2(Z,q*(1-e2));for(let i=0;i<6;i++){nu=a/Math.sqrt(1-e2*Math.sin(p)**2);p=Math.atan2(Z+e2*nu*Math.sin(p),q)}l=Math.atan2(Y,X);
  const F0=0.9996012717,p0=49*R,l0=-2*R,n=(a-b)/(a+b),S=Math.sin(p),C=Math.cos(p),T=Math.tan(p);nu=a*F0/Math.sqrt(1-e2*S*S);const rho=a*F0*(1-e2)/(1-e2*S*S)**1.5,h2=nu/rho-1,d=p-p0,t=p+p0;
  const M=b*F0*((1+n+5/4*n*n+5/4*n**3)*d-(3*n+3*n*n+21/8*n**3)*Math.sin(d)*Math.cos(t)+(15/8*n*n+15/8*n**3)*Math.sin(2*d)*Math.cos(2*t)-35/24*n**3*Math.sin(3*d)*Math.cos(3*t));const L=l-l0;
  const N=M-100000+nu/2*S*C*L**2+nu/24*S*C**3*(5-T*T+9*h2)*L**4+nu/720*S*C**5*(61-58*T*T+T**4)*L**6,E=400000+nu*C*L+nu/6*C**3*(nu/rho-T*T)*L**3+nu/120*C**5*(5-18*T*T+T**4+14*h2-58*T*T*h2)*L**5;return [E,N]}
