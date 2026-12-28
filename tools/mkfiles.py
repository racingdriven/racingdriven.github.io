# lista de archivos con tamaño y huella para la descarga inicial: mkfiles.py <carpeta del juego>
import os,sys,json,hashlib
R=sys.argv[1].rstrip('/')+'/';O=[]
for d in('data','a','m'):
    for r,_,fs in os.walk(R+d):
        for f in sorted(fs):
            p=os.path.relpath(os.path.join(r,f),R);b=open(R+p,'rb').read();O.append([p,len(b),hashlib.sha1(b).hexdigest()[:10]])
O.sort();json.dump(O,open(R+'files.json','w'),separators=(',',':'));print(len(O),sum(o[1] for o in O)/1e6,'MB')
