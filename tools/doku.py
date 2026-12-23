# Kâğıt lifi, duvar ve mühür dokuları: kendi kendini tekrar eden küçük resimler
import numpy as np
from PIL import Image
r=np.random.default_rng(7)
def gur(n,s):
    f=np.fft.fftfreq(n)*n; k=np.exp(-(f[:,None]**2+f[None]**2)/(2*(n/s/2)**2)); g=np.fft.ifft2(np.fft.fft2(r.standard_normal((n,n)))*k).real; return g/g.std()
n=420; g=gur(n,60)*1.1+gur(n,3)*1.5+r.standard_normal((n,n))*1.3
# lifler
for _ in range(170):
    x,y,a=r.uniform(0,n),r.uniform(0,n),r.uniform(0,6.3); s=r.choice([-1,1])*r.uniform(1.5,4)
    for i in range(int(r.integers(8,26))):
        g[int(y)%n,int(x)%n]+=s; a+=r.normal(0,.16); x+=np.cos(a); y+=np.sin(a)
Image.fromarray(np.clip(np.array([247,244,236])+g[...,None]*np.array([1,1,1.12]),0,255).astype('uint8')).save('assets/img/kagit.webp',quality=86)
n=512; g=gur(n,2.5)*2.0+gur(n,14)*1.1+gur(n,90)*1.5+r.standard_normal((n,n))*1.1
Image.fromarray(np.clip(np.array([31,31,34])+g[...,None],0,255).astype('uint8')).save('assets/img/duvar.webp',quality=84)
n=300; g=gur(n,70)+gur(n,9)*.8; a=np.clip((g+1.75)*1.6,0,1); a=.5+.5*a
im=np.zeros((n,n,4),'uint8'); im[...,3]=(a*255).astype('uint8'); Image.fromarray(im).save('assets/img/muhur.webp',quality=70)
