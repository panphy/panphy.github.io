# Grit Crawler's tools

What made the game's songs, truck, scenery and pictures, and the driver that tests its trails. The game never loads
anything from here. Everything was written for this game with Claude.

| Folder or file | Makes or does |
| --- | --- |
| `drive.mjs` | Drives the trails with the game's own code, to check that every obstacle can be beaten |
| `pool.mjs` | Deals the trails for `src/pool.js` |
| `course.mjs` | Drives the Time Trials courses the same way |
| `small-pictures.py` | The smaller copies in `tex/small/` for iPads |
| `music/` | The nine songs in `snd/` |
| `truck/` | `truck.glb` |
| `scenery/` | The other `.glb` files, `tex/`, `shapes.bin` and `shapes2.bin` with their `.js` lists |
| `pictures/` | The trophies, the menu picture and the truck parts of the loading screen |

## Testing the trails

`node drive.mjs` needs Node 22 or later and nothing else. The options are at the top of the file. A full run takes
about an hour, so use `--only` with the obstacles you changed, and `--part` to share the work between terminals.

- The driver knows each best line but does not think, so a pass means "possible", not "fun".
- `--rate` compares an obstacle on its best line with a blind drive. A good one is reliable on the line and poor blind.
- `--mix` checks that every trail has three high obstacles, at most three low ones, and an easier start. The
  ratings are `HIGH` and `LOW` in `drive.mjs`; change them there when an obstacle changes.
- `--round` shows whether an obstacle can be passed off to one side. It takes about 20 minutes.

`node course.mjs --map wood --log` drives one Time Trials course and says where it got stuck. It drives gently in low
gear, so a person can be much faster.

## Making the files again

Work in a folder of its own, outside this repository, and run the scripts from there: they read and write `work/` and
`out/` in the current folder. Copy a finished file from `out/` into the game yourself.

- **Songs:** `music/get-recordings.sh`, then `python3 music/songs.py creekside` (or `low_range`, `red_rock`, `hairpin`,
  `headlamps`), or `songs2.py full_send` (or `last_gate`, `flat_out`, `dig_in`). Needs numpy, scipy and ffmpeg. The notes come out the same every time. `check.py` prints the balance.
- **Truck:** `python3 truck/truck.py`, then `node truck/pack.mjs`.
- **Scenery:** `scenery/prep_rocks.py`, `prep_plants.py` and `prep_maps.py`, then the three `.mjs` files. Then build the
  shapes for the physics: `cc -O3 -fopenmp -o sdf sdf.c -lm` and `shapes.py` (10 minutes or more).
- **Pictures:** `node pictures/dec.mjs`, then `python3 pictures/all.py ledge,dome 1000` for obstacles, `parts.py` for
  the loading screen and `hero.py` for the menu. `sty.py` draws the ink look, and `pack.py` and `pk.py` lay out the sheets. They also need PNG copies of the
  game's `tex/*.webp` in the working folder. `truck.json.gz` is the truck as it was posed in the game, so a new truck
  needs a new one.

The Python scripts use Blender as a module (`pip install bpy numpy scipy pillow trimesh fast-simplification`). The
`.mjs` files need `npm install @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
sharp` run in `tools/`; git ignores what that adds.

## The original scans

Not kept here, because they are large and free. All are from [Poly Haven](https://polyhaven.com) (CC0). Models are
glTF, unpacked as `raw/models/<name>/` or `raw2/models/<name>/`.

- **Models in `raw/models`:** `boulder_01`, `dead_tree_trunk_02`, `dry_branches_medium_01`, `fern_02`, `moss_01`,
  `nettle_plant`, `rock_moss_set_01`, `rock_moss_set_02`, `shrub_sorrel_01`, `tree_stump_01`, `weed_plant_02`
- **Models in `raw2/models`:** `barrel_03`, `book_encyclopedia_set_01`, `cardboard_box_01`, `cross_pein_hammer`,
  `dead_quiver_trunk`, `fir_sapling`, `hanging_industrial_lamp`, `industrial_wall_lamp`, `metal_jerrycan_green`,
  `metal_stool_01`, `metal_tool_chest`, `metal_toolbox`, `namaqualand_boulder_02`, `namaqualand_boulder_03`,
  `namaqualand_boulder_04`, `namaqualand_boulder_05`, `namaqualand_boulder_06`, `old_tyre`, `pipe_wrench`,
  `quiver_tree_01`, `quiver_tree_02`, `shrub_02`, `shrub_04`, `spray_paint_bottles`, `tool_cart`, `wooden_crate_01`,
  `wooden_crate_02`
- **Summer Beach** (`beach.glb`, made the same way): `lambis_shell`, `ocean_buoy`; textures `dense_sand` and
  `damp_beach_sand`; sky `ingwe_beach_sunny`, with the surf at the horizon painted out
- **Back Garden** (`garden.glb`, made the same way): `garden_gnome`, `garden_sprinkler_01`, `watering_can_metal_01`,
  `rubber_duck_toy`, `planter_pot_clay`, `periwinkle_plant`, `flower_gazania`, `dandelion_01`, `trowel_01`,
  `plastic_monobloc_chair_01`, `garden_gloves_01`, `football`; textures `leafy_grass`, `farm_soil` and
  `precast_stone_paving`; sky `suburban_garden`, turned so the sun comes from behind the start
- **Textures in `raw/textures`:** `forest_ground_04`, `forest_leaves_02`, `ganges_river_pebbles`,
  `jolcham_oak_bark_01`, `leafy_grass`, `leaves_forest_ground`, `mossy_rock`, `mud_forest`
- **Textures in `raw2/tex`:** `concrete_floor_worn_001`, `red_brick_03`, `red_sand`, `sandstone_cracks`, `snow_02`,
  `white_rough_plaster`
- **Skies:** `forest_slope_4k`, `goegap`, `mossy_forest_4k`, `small_workshop`, `snowy_forest_path_01`
