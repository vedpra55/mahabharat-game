"""Everything a person can be made of: bodies, faces, hair, beards, clothes. The game puts the parts together (src/render/cast.ts)."""
import sys,os,subprocess,pickle,tempfile
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
def skin(f):
    from hats import M,flesh,paint,SKIN; v,fc,w,col=flesh(f); m=M(); paint(m,v,fc,col,w,SKIN); return m
def visage(n):
    from hats import M,face; m=M(); m.v,m.f,m.c,m.w,m.n,m.cc=face(n); return m
def both(*fs):
    from hats import M; m=M(); [m.join(f) for f in fs]; return m
P={'body_m':'skin(False)','body_f':'skin(True)',**{f'f{i}':f'visage({i})' for i in range(1,11)},**{f'hair{i}':f'hair({i})' for i in range(1,13)},**{f'beard{i}':f'beard({i})' for i in range(1,6)},**{f'tilak{i}':f'tilak({i})' for i in(1,2,3)},
 'dhoti_long':'dhoti(.09)','dhoti':'dhoti(.27)','dhoti_short':'dhoti(.45)','dhoti_torn':'dhoti(.42,torn=True)','dhoti_zari':'dhoti(.14,trim=.085,sash="gold")','langot':'langot()','skirt':'skirt()','skirt_short':'skirt(.42,.06)','blouse':'both(blouse(),hems())',
 'upper':'upper()','shawl':'shawl()','pallu':'pallu()','pallu_veil':'pallu(True)','pallu_short':'pallu(short=True)','cloak':'cloak()','kavach':'kavach()','leather':'kavach("leather")','apron':'apron()','quiver':'quiver()',
 'jewels':'jewels()','jewels_f':'jewels(1,0)','jewels_bride':'both(jewels(1,1),tika())','beads':'beads()','thread':'thread()','sun':'sun()','cords':'cords()','bindi':'bindi()','bracer':'bracer()','bracer_metal':'bracer(True)','greaves':'greaves()','sandal':'sandal()','shoe':'shoe()',
 'turban':'turban()','pagdi':'pagdi()','band':'band()','helm':'helm()','shira':'shira()','raj':'raj()','mukut':'mukut()','kiri':'kiri()','mor':'mor()','mask_kaal':'mask("kaal")','mask_plain':'mask("plain")','hood':'hood()'}
if __name__=='__main__':
    if '--part' in sys.argv:
        i,n,out=int(sys.argv[-3]),int(sys.argv[-2]),sys.argv[-1]
        from hats import *
        o={}
        from sculpt import outward
        for k in list(P)[i::n]:
            o[k]=eval(P[k]); q=outward(o[k]); q and print('CHAR turned',k,q)
        pickle.dump({k:(m.v,m.f,m.c,m.w,m.n,m.cc) for k,m in o.items()},open(out,'wb')); sys.exit()
    out=sys.argv[-1]; n=4; d=tempfile.mkdtemp(); js=[subprocess.Popen([sys.executable,os.path.abspath(__file__),'--part',str(i),str(n),f'{d}/{i}.pkl']) for i in range(n)]
    if any([j.wait() for j in js]): print('Error: a part failed'); sys.exit(1)
    from lib import *; from characters import armature; reset(); arm=armature(); all_={}
    for i in range(n): all_.update(pickle.load(open(f'{d}/{i}.pkl','rb')))
    t=0
    for k in P:
        m=M(); m.v,m.f,m.c,m.w,m.n,m.cc=all_[k]; build(m,k,ao=.6,ground=False,arm=arm,angle=62,aodist=.16,rays=20); q=sum(len(f)-2 for f in m.f); t+=q; print('CHAR',k,q)
    print('CHAR all',t); export(out,export_skins=True)
