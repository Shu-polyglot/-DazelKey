# Where everything comes from

- `Art/Models/*.glb`: made for this game in Blender (`world-trip/art/*.py` on the `main` branch). `Tools/models.py` packs them into `Assets/Resources/models.bytes`. The spaces, roads, round trees and the globe are built by this project's own code.
- `Assets/Resources/earth.bytes`: made with `Tools/earth.py` on 2027-01-01 from public domain data:
  - Coasts, islands over 250 km2, 17 large lakes, Antarctic ice shelves: Natural Earth 1:10m vectors v5.1.2, https://github.com/nvkelso/natural-earth-vector . Land colors: Natural Earth I with shaded relief, 1:50m raster, recolored for this world. Made with Natural Earth, naturalearthdata.com. Public domain, no permission or credit needed.
  - Heights and sea depths: ETOPO1 (U.S. National Oceanic and Atmospheric Administration) and GMTED2010 (courtesy of the U.S. Geological Survey), public domain as works of the U.S. government; fetched as Terrain Tiles on AWS, https://registry.opendata.aws/terrain-tiles/ , zoom 3. The source header of all 64 tiles was read: they hold these two sources only.
- Code: written for this project. Nothing is taken from Nintendo, Kirby, Zelda or Object Index.
- Places (`Assets/Scripts/Game/Tokyo.cs`, `Builders.cs`): own simplified forms made in code from known sizes and positions; no scan, photograph, logo or writing.
