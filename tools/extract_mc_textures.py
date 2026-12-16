#!/usr/bin/env python3
"""Extract the exact Minecraft block/item/entity textures used by this page
from the locally installed Minecraft client jar into public/textures/.

Provenance: textures are (c) Mojang / Microsoft, pulled from the user's own
client install (flatpak com.mojang.Minecraft, version 1.21.11) for this
non-commercial fan page; see README "Sources". The game ships only the
copied PNGs; this script is the regeneration command:

    python3 tools/extract_mc_textures.py

Villager face crops for the isometric head cubes use the rectangle
(8,10)-(16,18) of the 64x64 villager skins (unibrow, eyes, nose).
"""
import sys
import zipfile
from pathlib import Path

JAR = Path.home() / ".var/app/com.mojang.Minecraft/.minecraft/versions/1.21.11/1.21.11.jar"
OUT = Path(__file__).resolve().parent.parent / "public" / "textures"

BLOCK = "assets/minecraft/textures/block/"
ITEM = "assets/minecraft/textures/item/"
ENTITY = "assets/minecraft/textures/entity/"

# source path inside the jar -> flat file name in public/textures/
WANTED = {
    # world blocks
    BLOCK + "grass_block_top.png": "grass_top.png",
    BLOCK + "grass_block_side.png": "grass_side.png",
    BLOCK + "dirt.png": "dirt.png",
    BLOCK + "dirt_path_top.png": "dirt_path_top.png",
    BLOCK + "dirt_path_side.png": "dirt_path_side.png",
    BLOCK + "cobblestone.png": "cobblestone.png",
    BLOCK + "stone_bricks.png": "stone_bricks.png",
    BLOCK + "mossy_stone_bricks.png": "mossy_stone_bricks.png",
    BLOCK + "cobweb.png": "cobweb.png",
    BLOCK + "oak_planks.png": "oak_planks.png",
    BLOCK + "oak_log.png": "oak_log.png",
    BLOCK + "oak_log_top.png": "oak_log_top.png",
    BLOCK + "stripped_oak_log.png": "stripped_oak_log.png",
    BLOCK + "stripped_oak_log_top.png": "stripped_oak_log_top.png",
    BLOCK + "yellow_wool.png": "yellow_wool.png",
    BLOCK + "dark_oak_planks.png": "dark_oak_planks.png",
    BLOCK + "dark_oak_log.png": "dark_oak_log.png",
    BLOCK + "dark_oak_log_top.png": "dark_oak_log_top.png",
    BLOCK + "glass.png": "glass.png",
    BLOCK + "water_still.png": "water_still.png",
    BLOCK + "gravel.png": "gravel.png",
    BLOCK + "sandstone.png": "sandstone.png",
    BLOCK + "sandstone_top.png": "sandstone_top.png",
    BLOCK + "hay_block_top.png": "hay_top.png",
    BLOCK + "hay_block_side.png": "hay_side.png",
    BLOCK + "bell_side.png": "bell_side.png",
    BLOCK + "bell_top.png": "bell_top.png",
    BLOCK + "lantern.png": "lantern.png",
    BLOCK + "torch.png": "torch.png",
    BLOCK + "glowstone.png": "glowstone.png",
    BLOCK + "iron_bars.png": "iron_bars.png",
    BLOCK + "iron_chain.png": "iron_chain.png",
    BLOCK + "iron_block.png": "iron_block.png",
    BLOCK + "iron_trapdoor.png": "iron_trapdoor.png",
    BLOCK + "iron_door_bottom.png": "iron_door_bottom.png",
    BLOCK + "iron_door_top.png": "iron_door_top.png",
    BLOCK + "oak_door_top.png": "oak_door_top.png",
    BLOCK + "oak_door_bottom.png": "oak_door_bottom.png",
    BLOCK + "ladder.png": "ladder.png",
    BLOCK + "farmland_moist.png": "farmland.png",
    BLOCK + "wheat_stage7.png": "wheat.png",
    BLOCK + "oak_leaves.png": "leaves.png",
    BLOCK + "white_wool.png": "white_wool.png",
    BLOCK + "red_wool.png": "red_wool.png",
    BLOCK + "bookshelf.png": "bookshelf.png",
    BLOCK + "lectern_front.png": "lectern_front.png",
    BLOCK + "lectern_top.png": "lectern_top.png",
    BLOCK + "lectern_sides.png": "lectern_sides.png",
    BLOCK + "composter_side.png": "composter_side.png",
    BLOCK + "composter_top.png": "composter_top.png",
    BLOCK + "scaffolding_top.png": "scaffolding_top.png",
    BLOCK + "scaffolding_side.png": "scaffolding_side.png",
    BLOCK + "crafting_table_front.png": "crafting_table_front.png",
    BLOCK + "crafting_table_side.png": "crafting_table_side.png",
    BLOCK + "crafting_table_top.png": "crafting_table_top.png",
    BLOCK + "grindstone_side.png": "grindstone_side.png",
    BLOCK + "cauldron_side.png": "cauldron_side.png",
    BLOCK + "poppy.png": "poppy.png",
    BLOCK + "dandelion.png": "dandelion.png",
    BLOCK + "red_tulip.png": "red_tulip.png",
    BLOCK + "white_tulip.png": "white_tulip.png",
    # items
    ITEM + "milk_bucket.png": "milk_bucket.png",
    ITEM + "bucket.png": "bucket.png",
    ITEM + "stick.png": "stick.png",
    ITEM + "paper.png": "paper.png",
    ITEM + "book.png": "book.png",
    ITEM + "map.png": "map.png",
    ITEM + "compass_00.png": "compass.png",
    ITEM + "glass_bottle.png": "glass_bottle.png",
    ITEM + "potion.png": "potion.png",
    ITEM + "emerald.png": "emerald.png",
    ITEM + "brewing_stand.png": "brewing_stand.png",
    # entities (skins; faces are cropped at runtime)
    ENTITY + "bed/red.png": "bed_red.png",
    ENTITY + "bed/white.png": "bed_white.png",
    ENTITY + "villager/villager.png": "villager_base.png",
    ENTITY + "villager/type/plains.png": "villager_plains.png",
    ENTITY + "villager/profession/cleric.png": "villager_cleric.png",
    ENTITY + "villager/profession/librarian.png": "villager_librarian.png",
    ENTITY + "villager/profession/farmer.png": "villager_farmer.png",
    ENTITY + "villager/profession/nitwit.png": "villager_nitwit.png",
    ENTITY + "iron_golem/iron_golem.png": "iron_golem.png",
    ENTITY + "cat/red.png": "cat_red.png",
}


def main() -> int:
    if not JAR.exists():
        print(f"missing jar: {JAR}", file=sys.stderr)
        return 1
    OUT.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(JAR) as z:
        names = set(z.namelist())
        missing = [src for src in WANTED if src not in names]
        for src, dst in WANTED.items():
            if src not in names:
                continue
            (OUT / dst).write_bytes(z.read(src))
        print(f"extracted {len(WANTED) - len(missing)}/{len(WANTED)} -> {OUT}")
        for src in missing:
            print(f"MISSING in jar: {src}", file=sys.stderr)
    return 0 if not missing else 2


if __name__ == "__main__":
    sys.exit(main())