from __future__ import annotations
import math, os, random
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import trimesh
from trimesh.visual.material import PBRMaterial
from trimesh.visual.texture import TextureVisuals

OUT = Path(__file__).parent
TEX = OUT / 'textures'
TEX.mkdir(exist_ok=True)
random.seed(23)
rng = np.random.default_rng(23)
scene = trimesh.Scene()

# ---------- texture generation ----------
def noise_texture(name, base, amplitude=12, size=(512, 512), mottling=0.0, speckles=0):
    w,h=size
    arr=np.zeros((h,w,3),dtype=np.float32)
    for c in range(3):
        arr[:,:,c]=base[c]
    n=rng.normal(0, amplitude, (h,w,1))
    arr += n
    if mottling:
        low=Image.fromarray(np.uint8(np.clip(rng.normal(128,35,(max(8,h//16),max(8,w//16))),0,255))).resize((w,h),Image.Resampling.BICUBIC).filter(ImageFilter.GaussianBlur(max(1,w/80)))
        m=(np.asarray(low).astype(np.float32)-128)[:,:,None]/128
        arr += m*mottling
    arr=np.uint8(np.clip(arr,0,255))
    im=Image.fromarray(arr,'RGB')
    if speckles:
        d=ImageDraw.Draw(im,'RGBA')
        for _ in range(speckles):
            x=random.randrange(w); y=random.randrange(h); r=random.choice([1,1,2,3])
            col=random.choice([(12,5,3,70),(220,150,100,40),(255,230,200,28)])
            d.ellipse((x-r,y-r,x+r,y+r),fill=col)
    path=TEX/name
    im.save(path,quality=92)
    return im

sponge_tex=noise_texture('chocolate_sponge_basecolor.jpg',(76,31,20), amplitude=15,mottling=20,speckles=2200)
ganache_tex=noise_texture('dark_ganache_basecolor.jpg',(42,15,10), amplitude=5,mottling=9,speckles=300)
cream_tex=noise_texture('vanilla_cream_basecolor.jpg',(242,220,188), amplitude=5,mottling=8,speckles=80)
plate_tex=noise_texture('porcelain_basecolor.jpg',(228,215,192), amplitude=2,mottling=4,speckles=0)
strawberry_tex=noise_texture('strawberry_basecolor.jpg',(171,24,38), amplitude=8,mottling=10,speckles=180)
leaf_tex=noise_texture('leaf_basecolor.jpg',(46,82,43), amplitude=6,mottling=10,speckles=100)

# Add gentle sponge pores as a separate grayscale roughness-style map (texture in basecolor is enough for GLB).
def material(name, color, roughness, metallic=0.0, tex=None, clearcoat=0.0):
    return PBRMaterial(name=name, baseColorFactor=[int(color[0]),int(color[1]),int(color[2]),255], metallicFactor=metallic, roughnessFactor=roughness, baseColorTexture=tex, doubleSided=True)

MAT_SPONGE=material('Baked chocolate sponge', (76,31,20), .78, tex=sponge_tex)
MAT_CREAM=material('Vanilla mascarpone cream', (242,220,188), .52, tex=cream_tex)
MAT_GANACHE=material('Glossy dark chocolate ganache', (42,15,10), .19, .03, ganache_tex)
MAT_PLATE=material('Ivory glazed porcelain', (228,215,192), .25, .05, plate_tex)
MAT_GOLD=material('Brushed champagne gold', (190,137,63), .24, .72)
MAT_STRAWBERRY=material('Fresh strawberry skin', (171,24,38), .31, .02, strawberry_tex)
MAT_LEAF=material('Fresh green strawberry leaves', (46,82,43), .68, tex=leaf_tex)
MAT_SEED=material('Strawberry seeds', (244,215,160), .42)
MAT_CHOCOLATE=material('Dark chocolate decoration', (49,18,12), .22, .04)
MAT_CHOCOLATE_LIGHT=material('Milk chocolate curls', (104,48,27), .27, .02)

# ---------- geometry utilities ----------
def add_mesh(name, vertices, faces, mat, uv=None):
    mesh=trimesh.Trimesh(vertices=np.asarray(vertices,dtype=float), faces=np.asarray(faces,dtype=int), process=False)
    if uv is not None:
        mesh.visual=TextureVisuals(uv=np.asarray(uv,dtype=float), material=mat)
    else:
        mesh.visual=TextureVisuals(material=mat)
    scene.add_geometry(mesh, node_name=name, geom_name=name)
    return mesh

def lathe(name, profile, mat, segments=128):
    # profile=(radius,z), closed surface and UVs
    verts=[]; uv=[]; faces=[]
    for j,(r,z) in enumerate(profile):
        v=j/max(1,len(profile)-1)
        for i in range(segments):
            a=2*math.pi*i/segments
            verts.append([r*math.cos(a),r*math.sin(a),z]); uv.append([i/segments,v])
    for j in range(len(profile)-1):
        for i in range(segments):
            a=j*segments+i; b=j*segments+(i+1)%segments
            c=(j+1)*segments+(i+1)%segments; d=(j+1)*segments+i
            faces.append([a,b,c]); faces.append([a,c,d])
    return add_mesh(name,verts,faces,mat,uv)

def cylinder(name, radius, depth, z, mat, segments=128, radius_top=None):
    rt=radius if radius_top is None else radius_top
    rb=radius
    profile=[(0.0,z-depth/2),(rb,z-depth/2),(rt,z+depth/2),(0.0,z+depth/2)]
    return lathe(name,profile,mat,segments)

def disc(name, radius, z, mat, segments=128, thickness=0.012):
    return cylinder(name,radius,thickness,z,mat,segments)

def variable_ganache():
    # Continuous chocolate side with irregular drip lengths, integrated into a smooth shell.
    n=192; rows=24; top=1.66
    peaks=[]
    count=19
    for k in range(count):
        peaks.append((2*math.pi*k/count + random.uniform(-.055,.055), random.uniform(.13,.32), random.uniform(.045,.095)))
    verts=[]; uv=[]; faces=[]
    for i in range(n):
        a=2*math.pi*i/n
        bottom=1.48
        for center,length,width in peaks:
            da=math.atan2(math.sin(a-center),math.cos(a-center))
            bottom -= length*math.exp(-0.5*(da/width)**2)
        bottom=max(1.12,bottom)
        for j in range(rows+1):
            t=j/rows
            z=bottom+(top-bottom)*t
            # slight handmade undulation and edge ripples
            radius=1.045 + .006*math.sin(7*a+1.1*t)+.003*math.sin(19*a)
            verts.append([radius*math.cos(a),radius*math.sin(a),z])
            uv.append([i/n,t])
    for i in range(n):
        ni=(i+1)%n
        for j in range(rows):
            a=i*(rows+1)+j; b=ni*(rows+1)+j; c=ni*(rows+1)+j+1; d=i*(rows+1)+j+1
            faces.extend([[a,b,c],[a,c,d]])
    add_mesh('Hand poured irregular ganache drips',verts,faces,MAT_GANACHE,uv)
    disc('Ganache top surface',1.047,1.658,MAT_GANACHE,192,.025)

# Tube along path using parallel-ish frames
def tube_mesh(name, points, radii, mat, sides=10, closed=False):
    P=np.asarray(points,float); verts=[]; faces=[]; uv=[]
    for i,p in enumerate(P):
        if i==0: tang=P[1]-P[0]
        elif i==len(P)-1: tang=P[-1]-P[-2]
        else: tang=P[i+1]-P[i-1]
        tang=tang/(np.linalg.norm(tang)+1e-9)
        ref=np.array([0,0,1.]) if abs(np.dot(tang,[0,0,1]))<.9 else np.array([0,1.,0])
        n=np.cross(tang,ref); n=n/(np.linalg.norm(n)+1e-9); b=np.cross(tang,n); b=b/(np.linalg.norm(b)+1e-9)
        for k in range(sides):
            ang=2*math.pi*k/sides
            v=p + radii[i]*(math.cos(ang)*n+math.sin(ang)*b)
            verts.append(v.tolist()); uv.append([k/sides,i/max(1,len(P)-1)])
    ring_count=len(P) if closed else len(P)-1
    for i in range(ring_count):
        ni=(i+1)%len(P)
        for k in range(sides):
            nk=(k+1)%sides
            a=i*sides+k; b=i*sides+nk; c=ni*sides+nk; d=ni*sides+k
            faces.extend([[a,b,c],[a,c,d]])
    return add_mesh(name,verts,faces,mat,uv)

def strawberry(name, center, scale=1.0, rot=0.0):
    cx,cy,cz=center
    n=40; rows=28; h=.47*scale
    verts=[]; uv=[]; faces=[]
    for j in range(rows+1):
        t=j/rows
        # broad shoulders and tapered tip; local axis points upward
        z=h*t
        rad=scale*(.18*(math.sin(math.pi*(t**.88))**.72))*(.72+.48*t)
        for i in range(n):
            a=2*math.pi*i/n
            # natural slight irregularity
            r=rad*(1+.025*math.sin(7*a+3*t)+.018*math.sin(13*a-5*t))
            x=r*math.cos(a); y=r*math.sin(a)
            xr=x*math.cos(rot)-y*math.sin(rot); yr=x*math.sin(rot)+y*math.cos(rot)
            verts.append([cx+xr,cy+yr,cz+z]); uv.append([i/n,t])
    for j in range(rows):
        for i in range(n):
            a=j*n+i; b=j*n+(i+1)%n; c=(j+1)*n+(i+1)%n; d=(j+1)*n+i
            faces.extend([[a,b,c],[a,c,d]])
    add_mesh(name+' skin',verts,faces,MAT_STRAWBERRY,uv)
    # Seed studs placed on ellipsoid surface, aligned radially.
    for j in range(4,18):
        t=j/22
        base_rad=.18*scale*(math.sin(math.pi*(t**.88))**.72)*(.72+.48*t)
        for k in range(10):
            a=2*math.pi*(k/10 + (j%2)*.05) + .13*j
            rr=base_rad*1.012
            x=rr*math.cos(a); y=rr*math.sin(a)
            wx=x*math.cos(rot)-y*math.sin(rot); wy=x*math.sin(rot)+y*math.cos(rot)
            pos=[cx+wx,cy+wy,cz+h*t]
            # tiny seed ellipsoid
            sm=trimesh.creation.icosphere(subdivisions=1,radius=.012*scale)
            sm.apply_scale([.56,1.25,.55]); sm.apply_translation(pos)
            sm.visual=TextureVisuals(material=MAT_SEED)
            scene.add_geometry(sm,node_name=f'{name} seed {j}-{k}',geom_name=f'{name} seed {j}-{k}')
    # pointed green calyx leaves
    for k in range(6):
        a=2*math.pi*k/6
        base=np.array([cx,cy,cz+h*.93])
        direction=np.array([math.cos(a),math.sin(a),.32])
        side=np.array([-math.sin(a),math.cos(a),0])
        v=[base,
           base+direction*.19*scale+side*.045*scale,
           base+direction*.31*scale,
           base+direction*.19*scale-side*.045*scale]
        m=trimesh.Trimesh(vertices=v,faces=[[0,1,2],[0,2,3]],process=False)
        m.visual=TextureVisuals(material=MAT_LEAF)
        scene.add_geometry(m,node_name=f'{name} leaf {k}',geom_name=f'{name} leaf {k}')

def cream_rosette(name, x,y,z, size=1.0, phase=0.0):
    pts=[]; rs=[]
    turns=2.3; steps=64
    for i in range(steps):
        t=i/(steps-1)
        a=phase+2*math.pi*turns*t
        r=size*(.018+.072*t)
        pts.append([x+r*math.cos(a),y+r*math.sin(a),z+size*(.12*t+.035*math.sin(t*math.pi))])
        rs.append(size*(.025*(1-.65*t)))
    tube_mesh(name,pts,rs,MAT_CREAM,sides=10)
    # dollop peak
    sph=trimesh.creation.icosphere(subdivisions=2,radius=.055*size)
    sph.apply_scale([.9,.9,1.3]); sph.apply_translation([x,y,z+size*.17]); sph.visual=TextureVisuals(material=MAT_CREAM)
    scene.add_geometry(sph,node_name=name+' peak',geom_name=name+' peak')

def shard(name, base, height, width, lean=(0,0)):
    x,y,z=base; lx,ly=lean
    # triangular irregular thin polygon, extruded through depth
    local=[[-width*.52,0,0],[width*.45,0,0],[width*.17,height*.62,0],[-width*.08,height,0],[width*.02,height*.48,0]]
    verts=[]
    for d in [-.018,.018]:
        for px,pz,_ in local:
            verts.append([x+px+lx*pz,y+d+ly*pz,z+pz])
    faces=[]
    # front/back fans
    faces.append([0,1,2]); faces.append([0,2,3]); faces.append([0,3,4])
    faces += [[i+5 for i in f[::-1]] for f in faces[:]]
    for i in range(5):
        j=(i+1)%5
        faces.append([i,j,j+5]); faces.append([i,j+5,i+5])
    mesh=trimesh.Trimesh(vertices=verts,faces=faces,process=False)
    mesh.visual=TextureVisuals(material=MAT_CHOCOLATE)
    scene.add_geometry(mesh,node_name=name,geom_name=name)

# ---------- build cake ----------
# Serving plate with a sculpted porcelain profile and thin metallic rings.
lathe('Porcelain cake stand',[(0.0,.055),(1.22,.055),(1.32,.075),(1.38,.11),(1.39,.145),(1.34,.18),(1.27,.19),(1.18,.16),(1.12,.14),(0.0,.14)],MAT_PLATE,160)
lathe('Gold rim under plate',[(1.315,.102),(1.385,.102),(1.385,.12),(1.315,.12)],MAT_GOLD,160)
lathe('Gold rim top accent',[(1.245,.185),(1.31,.185),(1.31,.197),(1.245,.197)],MAT_GOLD,160)
lathe('Stand pedestal',[(.28,.035),(.34,.035),(.34,.07),(.21,.105),(.15,.20),(.11,.28),(.16,.32),(.29,.34),(.37,.37),(.37,.40),(.28,.42),(.0,.42)],MAT_GOLD,96)

# Sponge and filling bands; total cake base starts above plate.
lathe('Bottom chocolate sponge layer',[(0,.22),(1.00,.22),(1.00,.62),(0,.62)],MAT_SPONGE,160)
lathe('First vanilla cream filling',[(0,.62),(1.015,.62),(1.015,.705),(0,.705)],MAT_CREAM,160)
lathe('Middle chocolate sponge layer',[(0,.705),(1.005,.705),(1.005,1.105),(0,1.105)],MAT_SPONGE,160)
lathe('Second vanilla cream filling',[(0,1.105),(1.018,1.105),(1.018,1.185),(0,1.185)],MAT_CREAM,160)
lathe('Top chocolate sponge layer',[(0,1.185),(1.015,1.185),(1.015,1.53),(0,1.53)],MAT_SPONGE,160)
# Thin cream seam visible below the top icing.
lathe('Top cream coat',[(0,1.515),(1.028,1.515),(1.028,1.57),(0,1.57)],MAT_CREAM,160)
variable_ganache()

# Fine chocolate crumb collar around lower edge.
for i in range(280):
    a=random.random()*2*math.pi; z=random.uniform(.24,.34); r=random.uniform(1.0,1.035)
    rad=random.uniform(.008,.02)
    dot=trimesh.creation.icosphere(subdivisions=1,radius=rad)
    dot.apply_scale([random.uniform(.8,1.4),random.uniform(.8,1.4),random.uniform(.7,1.3)])
    dot.apply_translation([r*math.cos(a),r*math.sin(a),z])
    dot.visual=TextureVisuals(material=MAT_CHOCOLATE_LIGHT if i%5==0 else MAT_CHOCOLATE)
    scene.add_geometry(dot,node_name=f'Chocolate crumb {i}',geom_name=f'Chocolate crumb {i}')

# Piped cream rosettes on the top around the circumference.
for i in range(9):
    a=2*math.pi*i/9 + .12
    cream_rosette(f'Piped cream rosette {i+1}',.77*math.cos(a),.77*math.sin(a),1.68,size=random.uniform(.88,1.05),phase=a)
# Strawberries clustered toward centre.
strawberry('Hero strawberry left',(-.28,-.03,1.69),1.03,.3)
strawberry('Hero strawberry centre',(.16,-.04,1.70),.92,1.5)
strawberry('Hero strawberry right',(.46,.18,1.69),.77,2.2)
strawberry('Small strawberry accent',(-.58,.24,1.69),.60,3.0)
# Upright dark chocolate shards and curls.
shard('Large chocolate shard left',(-.55,-.08,1.72),.55,.28,(-.18,.06))
shard('Large chocolate shard centre',(-.10,-.10,1.73),.68,.31,(.12,-.08))
shard('Chocolate shard right',(.36,.12,1.72),.46,.24,(.18,.04))
shard('Fine chocolate shard back',(.03,.40,1.73),.52,.20,(-.08,.10))
# Curled chocolate ribbons.
for idx,(cx,cy,cz,scale) in enumerate([(-.42,.2,1.82,.8),(.43,-.12,1.84,.75),(.02,-.32,1.80,.65)]):
    pts=[]; radii=[]
    for j in range(52):
        t=j/51
        ang=2*math.pi*1.55*t
        r=.055*scale + .13*scale*t
        pts.append([cx+r*math.cos(ang),cy+r*math.sin(ang),cz+.07*scale*math.sin(ang*1.1)+.10*scale*t])
        radii.append(.014*scale*(1-.65*t))
    tube_mesh(f'Curled chocolate ribbon {idx+1}',pts,radii,MAT_CHOCOLATE_LIGHT,8)

# Brand-like gold dust flecks around toppings, intentionally sparse.
for i in range(36):
    a=random.random()*2*math.pi; r=random.uniform(.35,.95); z=random.uniform(1.72,1.95)
    s=random.uniform(.006,.013)
    dot=trimesh.creation.icosphere(subdivisions=1,radius=s)
    dot.apply_translation([r*math.cos(a),r*math.sin(a),z]); dot.visual=TextureVisuals(material=MAT_GOLD)
    scene.add_geometry(dot,node_name=f'Gold sugar fleck {i}',geom_name=f'Gold sugar fleck {i}')

# Coordinate and export metadata. glTF uses Y-up; rotate our Z-up modelling space.
from trimesh.transformations import rotation_matrix
_z_to_y = rotation_matrix(-math.pi/2, [1,0,0])
for _geometry in scene.geometry.values():
    _geometry.apply_transform(_z_to_y)
scene.metadata['asset_name']='Paras Signature Chocolate Truffle Cake'
scene.metadata['description']='Detailed layered chocolate sponge cake with vanilla cream, poured ganache drips, strawberries, piped cream, chocolate shards and a porcelain/gold stand.'
scene.metadata['units']='meters (approximate)'
scene.metadata['authoring']='Detailed textured mesh asset with material-separated geometry; editable in Blender.'

# Merge repeated decorative meshes by material to keep draw calls low in WebGL.
from collections import defaultdict
groups=defaultdict(list)
for geom in scene.geometry.values():
    m=getattr(geom.visual, 'material', None)
    groups[getattr(m, 'name', 'Unassigned')].append(geom)
compact=trimesh.Scene()
for material_name, meshes in groups.items():
    merged=trimesh.util.concatenate(meshes)
    compact.add_geometry(merged, geom_name=material_name.replace(' ','_'), node_name=material_name.replace(' ','_'))
compact.metadata.update(scene.metadata)

# Export GLB with embedded PBR textures.
glb=OUT/'paras-signature-chocolate-cake.glb'
compact.export(glb, file_type='glb')
# Copy into website public models folder.
web=OUT/'public'/'models'/'paras-signature-chocolate-cake.glb'
web.parent.mkdir(parents=True,exist_ok=True)
web.write_bytes(glb.read_bytes())
# Validation reload.
loaded=trimesh.load(glb,force='scene')
print('GLB:',glb,glb.stat().st_size,'bytes')
print('Geometries after material batching:',len(loaded.geometry))
print('Bounds (glTF Y-up):',loaded.bounds)
print('Materials:', sorted({getattr(getattr(m.visual,'material',None),'name','none') for m in loaded.geometry.values()}))
print('Web copy:',web,web.stat().st_size)
