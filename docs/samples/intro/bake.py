# OSM 건물·길·물·숲과 지형 높이를 광화문 기준 미터 좌표의 작은 파일로 굽는다
import json,math,struct
from PIL import Image
LAT0,LON0=37.5716,126.9769  # 세종대로 가운데(광화문 광장)
KX=111320*math.cos(math.radians(LAT0));KY=110940
def m(p):return ((p['lon']-LON0)*KX,-(p['lat']-LAT0)*KY)  # x 동쪽, z 남쪽
Z=13;tiles={}
def dem(lat,lon):
    n=2**Z;tx=(lon+180)/360*n;ty=(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n
    px,py=tx*256-.5,ty*256-.5
    def g(i,j):
        k=(i//256,j//256)
        if k not in tiles:
            try:tiles[k]=Image.open(f'raw/dem-{k[0]}-{k[1]}.png').convert('RGB').load()
            except Exception:tiles[k]=None
        t=tiles[k]
        if not t:return 30
        r,gg,b=t[i%256,j%256];return r*256+gg+b/256-32768
    i,j=int(px),int(py);u,v=px-i,py-j
    return (g(i,j)*(1-u)+g(i+1,j)*u)*(1-v)+(g(i,j+1)*(1-u)+g(i+1,j+1)*u)*v
# 지형 격자: 가로세로 7km, 50m 간격
N=141;S=7000
H=[]
for j in range(N):
    for i in range(N):
        x=-S/2+S*i/(N-1);z=-S/2+S*j/(N-1);H.append(max(0,dem(LAT0-z/KY,LON0+x/KX)))
def ht(x,z):
    i=max(0,min(N-2,(x+S/2)/S*(N-1)));j=max(0,min(N-2,(z+S/2)/S*(N-1)));a,b=int(i),int(j);u,v=i-a,j-b
    return (H[b*N+a]*(1-u)+H[b*N+a+1]*u)*(1-v)+(H[(b+1)*N+a]*(1-u)+H[(b+1)*N+a+1]*u)*v
SITE=(128,165,64)
# 매장 둘레는 평평한 광장으로(가까이 내려앉는 곳이라 지형 격자의 기울기가 드러나지 않게)
gs=sorted(ht(SITE[0]+a*40,SITE[1]+b*40) for a in(-1,0,1) for b in(-1,0,1))[4]
for j in range(N):
    for i in range(N):
        x=-S/2+S*i/(N-1);z=-S/2+S*j/(N-1);r=math.hypot(x-SITE[0]+40,z-SITE[1]);k=min(1,max(0,(r-190)/160));H[j*N+i]=gs*(1-k)+H[j*N+i]*k
def area(p):return sum(p[i][0]*p[i-1][1]-p[i-1][0]*p[i][1] for i in range(len(p)))/2
els=json.load(open('raw/osm.json'))['elements'];B=[];L=[];A=[]
def num(s):
    try:return float(''.join(c for c in str(s).split(';')[0] if c in '0123456789.'))
    except ValueError:return None
SITE=(128,165,64) # 가상 건물 자리(세종대로 동쪽): x, z, 반지름
for e in els:
    t=e.get('tags',{})
    rings=[e['geometry']] if e['type']=='way' and 'geometry' in e else [k['geometry'] for k in e.get('members',[]) if k.get('role')=='outer' and 'geometry' in k]
    for r in rings:
        p=[m(q) for q in r]
        if 'building' in t:
            if p[0]==p[-1]:p=p[:-1]
            if len(p)<3:continue
            a=area(p)
            if abs(a)<14:continue
            if a<0:p=p[::-1]
            cx=sum(q[0] for q in p)/len(p);cz=sum(q[1] for q in p)/len(p)
            if math.hypot(cx-SITE[0],cz-SITE[1])<SITE[2] or (-130<cx-SITE[0]<0 and abs(cz-SITE[1])<58):continue
            h=num(t.get('height')) or (num(t.get('building:levels')) or 0)*3.4
            trad=t.get('building') in('temple','pavilion','palace','hanok','gatehouse') or 'historic' in t or t.get('building:architecture')=='hanok'
            if not h:
                a=abs(a);far=math.hypot(cx,cz)
                h=5 if trad else 6 if a<90 else 10 if a<220 else 15 if a<500 else 26 if a<1100 else 42 if a<2600 else 30
                if cz<-420 and a<1500:h=min(h,9)     # 경복궁 둘레는 고도 제한
                h*=.8+.5*((int(abs(cx*7+cz*13)))%97)/97
            if len(p)>24:
                k=len(p)/24;p=[p[int(i*k)] for i in range(24)]
            B.append((p,h,ht(cx,cz),1 if trad else 0))
        elif 'highway' in t:
            w={'motorway':26,'trunk':30,'primary':28,'secondary':20,'tertiary':13,'pedestrian':10}.get(t['highway'],6)
            L.append((p[::max(1,len(p)//60)]+[p[-1]],w,0))
        elif 'waterway' in t: L.append((p,9,1))
        elif e['type']=='way' and p[0]==p[-1] and abs(area(p))>900:
            A.append((p[:-1][::max(1,len(p)//60)],2 if t.get('natural')=='water' else 3))
o=bytearray()
o+=struct.pack('<4I',N,len(B),len(L),len(A))
for h in H:o+=struct.pack('<H',int(h*20))
q=lambda v:max(-32767,min(32767,int(round(v*8))))
for p,h,g,tr in B:
    o+=struct.pack('<BBHH',len(p),tr,int(h*20),int(g*20))
    for x,z in p:o+=struct.pack('<hh',q(x),q(z))
for p,w,k in L:
    o+=struct.pack('<BB',len(p),w|(k<<7))
    for x,z in p:o+=struct.pack('<hh',q(x),q(z))
for p,k in A:
    o+=struct.pack('<BB',len(p),k)
    for x,z in p:o+=struct.pack('<hh',q(x),q(z))
open('01/public/gwanghwamun.bin','wb').write(o)
import gzip;print(len(B),len(L),len(A),len(o),len(gzip.compress(bytes(o))),'높이',min(H),max(H),'자리 땅',ht(*SITE[:2]))
top=sorted(B,key=lambda b:-b[1])[:12];print([(round(b[1]),round(b[0][0][0]),round(b[0][0][1])) for b in top])
