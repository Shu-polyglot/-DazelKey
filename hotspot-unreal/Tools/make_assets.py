"""Makes the materials and imports the models. Run once inside the editor, without a window:
UnrealEditor-Cmd HotSpotHunt.uproject -run=pythonscript -script="<full path>/Tools/make_assets.py"
The game also starts without these assets, but then with plain engine shapes and no photographs on the cards."""
import glob
import os
import unreal

LIB, ASSETS, TOOLS = unreal.MaterialEditingLibrary, unreal.EditorAssetLibrary, unreal.AssetToolsHelpers.get_asset_tools()
MP = unreal.MaterialProperty


def material(name, build):
    path = "/Game/Gen/" + name
    if ASSETS.does_asset_exist(path):
        ASSETS.delete_asset(path)
    m = TOOLS.create_asset(name, "/Game/Gen", unreal.Material, unreal.MaterialFactoryNew())
    m.set_editor_property("used_with_instanced_static_meshes", True)
    build(m)
    LIB.recompile_material(m)
    ASSETS.save_loaded_asset(m)


def scalar(m, name, value, prop, y):
    e = LIB.create_material_expression(m, unreal.MaterialExpressionScalarParameter, -400, y)
    e.set_editor_property("parameter_name", name)
    e.set_editor_property("default_value", value)
    LIB.connect_material_property(e, "", prop)


def vector(m, name, value, y):
    e = LIB.create_material_expression(m, unreal.MaterialExpressionVectorParameter, -700, y)
    e.set_editor_property("parameter_name", name)
    e.set_editor_property("default_value", value)
    return e


def product(m, a, b, y):
    e = LIB.create_material_expression(m, unreal.MaterialExpressionMultiply, -400, y)
    LIB.connect_material_expressions(a, "", e, "A")
    LIB.connect_material_expressions(b, "", e, "B")
    return e


def paint(m):
    """Vertex color times Color: ground, toys, travelers, card edges"""
    v = LIB.create_material_expression(m, unreal.MaterialExpressionVertexColor, -700, -200)
    LIB.connect_material_property(product(m, v, vector(m, "Color", unreal.LinearColor(1, 1, 1, 1), 0), -100), "", MP.MP_BASE_COLOR)
    LIB.connect_material_property(vector(m, "Glow", unreal.LinearColor(0, 0, 0, 1), 200), "", MP.MP_EMISSIVE_COLOR)
    scalar(m, "Roughness", 0.62, MP.MP_ROUGHNESS, 400)


def photo(m):
    """A photograph under a thin coat of varnish"""
    t = LIB.create_material_expression(m, unreal.MaterialExpressionTextureSampleParameter2D, -700, -200)
    t.set_editor_property("parameter_name", "Photo")
    t.set_editor_property("texture", unreal.load_asset("/Engine/EngineResources/DefaultTexture"))
    LIB.connect_material_property(product(m, t, vector(m, "Color", unreal.LinearColor(1, 1, 1, 1), 0), -100), "", MP.MP_BASE_COLOR)
    LIB.connect_material_property(product(m, t, vector(m, "Glow", unreal.LinearColor(0.25, 0.25, 0.25, 1), 200), 200), "", MP.MP_EMISSIVE_COLOR)
    scalar(m, "Roughness", 0.28, MP.MP_ROUGHNESS, 400)


def toys():
    folder = os.path.join(unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_dir()), "Art", "Models")
    for file in sorted(glob.glob(os.path.join(folder, "*.glb"))):
        name, temp = os.path.splitext(os.path.basename(file))[0], "/Game/ToysImport"
        goal = "/Game/Toys/SM_" + name
        if ASSETS.does_asset_exist(goal):
            continue
        task = unreal.AssetImportTask()
        for key, value in (("filename", file), ("destination_path", temp), ("automated", True), ("save", False), ("replace_existing", True)):
            task.set_editor_property(key, value)
        TOOLS.import_asset_tasks([task])
        meshes = [a for a in (unreal.load_asset(p) for p in ASSETS.list_assets(temp, True, False)) if isinstance(a, unreal.StaticMesh)]
        if len(meshes) != 1:
            unreal.log_warning("{}: {} meshes, expected 1".format(name, len(meshes)))
        if meshes:
            meshes[0].set_material(0, unreal.load_asset("/Game/Gen/M_Paint"))
            ASSETS.rename_asset(meshes[0].get_path_name(), goal)
        ASSETS.delete_directory(temp)
    ASSETS.save_directory("/Game/Toys", False, True)


material("M_Paint", paint)
material("M_Photo", photo)
toys()
unreal.log("HOT SPOT HUNT: assets are ready")
