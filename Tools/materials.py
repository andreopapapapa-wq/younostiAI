"""Run inside the Unreal Editor Python commandlet before cooking."""
import unreal as u
from pathlib import Path
root=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
dest='/Game/Generated'
lib=u.EditorAssetLibrary
edit=u.MaterialEditingLibrary
tools=u.AssetToolsHelpers.get_asset_tools()
lib.make_directory(dest)
textures={}
for file in sorted((root/'Tools/Maps').glob('*.*')):
    if file.suffix.lower() not in ('.jpg','.png'):continue
    task=u.AssetImportTask()
    for key,value in dict(filename=str(file),destination_path=dest,automated=True,replace_existing=True,save=True).items():
        task.set_editor_property(key,value)
    tools.import_asset_tasks([task])
    tex=lib.load_asset(dest+'/'+file.stem)
    if not tex:raise RuntimeError(str(file))
    normal=file.stem.endswith('_N')
    tex.set_editor_property('compression_settings',u.TextureCompressionSettings.TC_NORMALMAP if normal else u.TextureCompressionSettings.TC_DEFAULT)
    tex.set_editor_property('srgb',not normal)
    lib.save_loaded_asset(tex,False)
    textures[file.stem]=tex

def node(cls,x,y,**attrs):
    obj=edit.create_material_expression(mat,cls,x,y)
    for k,v in attrs.items():obj.set_editor_property(k,v)
    return obj
def connect(a,b,pin='',out=''):
    if not edit.connect_material_expressions(a,out,b,pin):raise RuntimeError(pin)
def output(a,prop,out=''):
    if not edit.connect_material_property(a,out,prop):raise RuntimeError(str(prop))
def mul(a,b,y):
    result=node(u.MaterialExpressionMultiply,-340,y)
    connect(a,result,'A')
    connect(b,result,'B')
    return result
P=u.MaterialProperty
for i in [0,1,2,3,4,6,7,8,9,10,11,12,13,14,17,18,19,20,21,22,23,26,27,28]:
    name=f'M{i}'
    mat=lib.load_asset(dest+'/'+name) if lib.does_asset_exist(dest+'/'+name) else tools.create_asset(name,dest,u.Material,u.MaterialFactoryNew())
    edit.delete_all_material_expressions(mat)
    mat.set_editor_property('two_sided',True)
    if i in (6,19):mat.set_editor_property('blend_mode',u.BlendMode.BLEND_MASKED)
    tint=node(u.MaterialExpressionVertexColor,-910,-300)
    key='T'+str({3:2,12:11,13:4,14:4,18:7,20:0,23:4,27:11,28:4}.get(i,i))
    rgb=tint
    if key in textures:
        sample=node(u.MaterialExpressionTextureSample,-900,-50,texture=textures[key],sampler_type=u.MaterialSamplerType.SAMPLERTYPE_COLOR)
        if i==22:
            pan=node(u.MaterialExpressionPanner,-1210,0,speed_x=.085)
            connect(pan,sample,'UVs')
        rgb=mul(tint,sample,-230)
        if i in (6,19):output(sample,P.MP_OPACITY_MASK,'A')
    output(rgb,P.MP_BASE_COLOR)
    if key+'_N' in textures:
        bump=node(u.MaterialExpressionTextureSample,-640,510,texture=textures[key+'_N'],sampler_type=u.MaterialSamplerType.SAMPLERTYPE_NORMAL)
        output(bump,P.MP_NORMAL)
    rough={2:.46,3:.63,10:.18,13:.27,14:.15,17:.35,23:.47,28:.19}.get(i,.84)
    if key in ("T7","T9","T17"):
        # The imported roughness texture is sRGB decoded by the colour sampler.
        roughmap=node(u.MaterialExpressionTextureSample,-900,780,texture=textures['T'+str(100+int(key[1:]))],sampler_type=u.MaterialSamplerType.SAMPLERTYPE_COLOR)
        output(roughmap,P.MP_ROUGHNESS,'R')
    else:
        output(node(u.MaterialExpressionConstant,-320,260,r=rough),P.MP_ROUGHNESS)
    if i in (2,3,13,17,23):output(node(u.MaterialExpressionConstant,-310,400,r=.53),P.MP_METALLIC)
    if i in (10,19,21,22):
        gain=node(u.MaterialExpressionConstant,-360,20,r={10:4.,19:16.,21:6.,22:8.}[i])
        light=mul(rgb,gain,110)
        edit.layout_material_expressions(mat)
        output(light,P.MP_EMISSIVE_COLOR)
    edit.layout_material_expressions(mat)
    edit.recompile_material(mat)
    if not lib.save_loaded_asset(mat,False):raise RuntimeError(name)
(root/'Saved/materials.ok').write_text('25')
