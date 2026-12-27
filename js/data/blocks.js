// Block registry. Colours are sRGB hex; the mesher converts them to linear.
// flags: solid (collides), opaque (hides neighbours, blocks light), liquid, cross (drawn as crossed quads),
// light (emits 0..15), glass (transparent solid), hard (0 = cannot be mined, 1 hand, 2 pickaxe/axe), drop (item id).

export const B = {};
export const BLOCKS = [];

function def(id, key, name, color, o = {}) {
  const b = {
    id, key, name, color,
    top: o.top ?? color, bottom: o.bottom ?? color, side: o.side ?? color,
    solid: o.solid ?? true, opaque: o.opaque ?? true, liquid: !!o.liquid, cross: !!o.cross,
    glass: !!o.glass, light: o.light || 0, hard: o.hard ?? 1, drop: o.drop || null, var: o.var ?? 0.07,
    spots: o.spots || null, interact: o.interact || null, tool: o.tool || 'pick', unseen: !!o.unseen,
  };
  BLOCKS[id] = b; B[key] = id;
  return b;
}
const plant = { solid: false, opaque: false, cross: true, hard: 1 };

def(0, 'AIR', 'Air', '#000000', { solid: false, opaque: false, hard: 0 });
def(1, 'GRASS', 'Grass', '#6b5236', { top: '#5d8f3a', side: '#6b5236', drop: 'dirt', tool: 'shovel' });
def(2, 'DIRT', 'Dirt', '#6b5236', { drop: 'dirt', tool: 'shovel' });
def(3, 'STONE', 'Stone', '#7b7b80', { drop: 'stone', hard: 2 });
def(4, 'SAND', 'Sand', '#cbb98a', { drop: 'sand', tool: 'shovel' });
def(5, 'WATER', 'Water', '#2c5d8c', { solid: false, opaque: false, liquid: true, hard: 0 });
def(6, 'LOG', 'Log', '#5a4029', { top: '#8a6a42', bottom: '#8a6a42', drop: 'wood', tool: 'axe' });
def(7, 'LEAVES', 'Leaves', '#3f6e2e', { var: 0.12, hard: 1, tool: 'axe' });
def(8, 'PLANKS', 'Planks', '#9a7348', { drop: 'wood', tool: 'axe' });
def(9, 'COBBLE', 'Cobblestone', '#6e6e72', { var: 0.1, drop: 'stone', hard: 2 });
def(10, 'BRICK', 'Brick', '#8a4a3a', { hard: 2 });
def(11, 'ROOF_RED', 'Roof tiles', '#8c3b2e', { hard: 2 });
def(12, 'ROOF_SLATE', 'Slate roof', '#3c4250', { hard: 2 });
def(13, 'PLASTER', 'Plaster wall', '#d8cfbd', { var: 0.04, hard: 2 });
def(14, 'GLASS', 'Glass', '#a8c8d8', { opaque: false, glass: true, hard: 1 });
def(15, 'LANTERN', 'Lantern', '#ffd27a', { light: 14, opaque: false, var: 0 });
def(16, 'FARMLAND', 'Farmland', '#5a3f25', { tool: 'shovel' });
def(17, 'WHEAT', 'Wheat', '#c9b24a', { ...plant, drop: 'wheat' });
def(18, 'TALLGRASS', 'Tall grass', '#6a9a40', { ...plant, var: 0.15 });
def(19, 'FLOWER_RED', 'Red flower', '#c0392b', plant);
def(20, 'FLOWER_YELLOW', 'Yellow flower', '#e2c044', plant);
def(21, 'HERB', 'Enfine herb', '#5fd0a8', { ...plant, drop: 'enfine_herb', var: 0.03 });
def(22, 'SNOW', 'Snow', '#eef2f5', { var: 0.03, tool: 'shovel' });
def(23, 'GRAVEL', 'Gravel', '#8a8580', { var: 0.12, tool: 'shovel' });
def(24, 'DARKSTONE', 'Dark stone', '#2c2a33', { hard: 0 });
def(25, 'MARBLE', 'Marble', '#d6d2cc', { var: 0.03, hard: 0 });
def(26, 'GOLD', 'Gold trim', '#d4a82a', { hard: 0, var: 0.04 });
def(27, 'ASH', 'Grey earth', '#6b6760', { var: 0.1, tool: 'shovel' });
def(28, 'BONE', 'Bone pile', '#ddd6c3', { hard: 1, opaque: false, solid: false });
def(29, 'PATH', 'Dirt road', '#8b7354', { var: 0.08, tool: 'shovel' });
def(30, 'WOOL_RED', 'Red cloth', '#8e2b2b');
def(31, 'WOOL_BLUE', 'Blue cloth', '#2b4a8e');
def(32, 'IRON_ORE', 'Iron ore', '#7b7b80', { spots: '#c08a5a', drop: 'iron_ore', hard: 2 });
def(33, 'MITHRIL_ORE', 'Mithril ore', '#7b7b80', { spots: '#9fe0f0', drop: 'mithril_ore', hard: 2 });
def(34, 'PINE_LEAVES', 'Pine needles', '#2f5530', { var: 0.1, tool: 'axe' });
def(35, 'DEAD_WOOD', 'Dead wood', '#4a4038', { drop: 'wood', tool: 'axe' });
def(36, 'MUD', 'Mud', '#4a3d2c', { tool: 'shovel' });
def(37, 'REEDS', 'Reeds', '#7a8a45', plant);
def(38, 'BANNER_KING', 'Kingdom banner', '#a32b2b', { hard: 0 });
def(39, 'BANNER_AINZ', 'Banner of Ainz Ooal Gown', '#4a2366', { hard: 0 });
def(40, 'BARREL', 'Barrel', '#6d4c2e', { tool: 'axe', opaque: false });
def(41, 'CRATE', 'Crate', '#8a6a40', { tool: 'axe', opaque: false });
def(42, 'ANVIL', 'Anvil', '#3a3a40', { hard: 0, interact: 'anvil', opaque: false });
def(43, 'BOOKSHELF', 'Bookshelf', '#6a4a2a', { top: '#9a7348', hard: 0, opaque: false });
def(44, 'CHEST', 'Chest', '#7a5530', { top: '#5a3d20', hard: 0, interact: 'chest', opaque: false });
def(45, 'BED', 'Bed', '#b03a3a', { top: '#c8c0b0', hard: 0, interact: 'bed', solid: true, opaque: false });
def(46, 'CLOTH_GREEN', 'Awning', '#3f7a4a');
def(47, 'MUSHROOM', 'Mushroom', '#b85c3c', { ...plant, drop: 'mushroom' });
def(48, 'CHARRED', 'Charred wood', '#2a2420', { var: 0.1, tool: 'axe' });
def(49, 'SANDSTONE', 'Sandstone', '#c2a878', { hard: 2 });
def(50, 'IRON_BARS', 'Iron bars', '#55575c', { hard: 0 });
def(51, 'HAY', 'Thatch', '#c8a84a', { var: 0.1 });
def(52, 'TOMBSTONE', 'Tombstone', '#8d8d92', { hard: 0, opaque: false });
def(53, 'OBSIDIAN', 'Sealed gate', '#1a1622', { hard: 0, var: 0.02 });
def(54, 'CARPET', 'Carpet', '#7a1e2a');
def(55, 'CRYSTAL', 'Glowing crystal', '#9a6ad8', { light: 11, hard: 0, opaque: false });
def(56, 'CAMPFIRE', 'Campfire', '#ff8a3a', { light: 15, solid: false, opaque: false, hard: 0, interact: 'campfire' });
def(57, 'FORGE', 'Forge', '#3a2a28', { light: 12, hard: 0, interact: 'forge', top: '#ff7a2a' });
def(58, 'ALCHEMY', 'Alchemy table', '#4a6a6a', { hard: 0, interact: 'alchemy', top: '#7a9a8a', opaque: false });
def(59, 'BOARD', 'Notice board', '#7a5a38', { hard: 0, interact: 'board', top: '#5a4028', opaque: false });
def(60, 'ALTAR', 'Altar', '#cfc6b0', { hard: 0, interact: 'altar', top: '#e8d890', opaque: false });
def(61, 'STONEBRICK', 'Stone brick', '#8a8a8e', { var: 0.05, hard: 2 });
def(62, 'DARK_PLANKS', 'Dark timber', '#4e3a28', { tool: 'axe' });
def(63, 'WOOL_WHITE', 'White cloth', '#e0dcd0');
def(64, 'SIGN', 'Signpost', '#8a6a40', { hard: 0, interact: 'sign', opaque: false });
def(65, 'KITCHEN', 'Cooking hearth', '#5a3a30', { light: 9, hard: 0, interact: 'kitchen', top: '#d0602a' });
def(66, 'BIRCH_LOG', 'Birch log', '#d9d4c7', { top: '#a89a80', spots: '#3a3530', drop: 'wood', tool: 'axe' });
def(67, 'BIRCH_LEAVES', 'Birch leaves', '#6f9a3e', { var: 0.12, tool: 'axe' });
def(68, 'MOSS', 'Mossy stone', '#5b6b4a', { var: 0.12, hard: 2 });
def(69, 'ICE', 'Ice', '#a8d0e8', { var: 0.03 });
def(70, 'BLOODSTONE', 'Stained flagstone', '#5a3036', { hard: 0 });
// props added with the small-voxel models (world/props.js)
def(71, 'TABLE', 'Table', '#9a7348', { opaque: false, tool: 'axe', drop: 'wood', var: 0.05 });
def(72, 'CHAIR', 'Chair', '#8a6440', { opaque: false, solid: false, tool: 'axe', drop: 'wood', var: 0.05 });
def(73, 'BENCH', 'Bench', '#4e3a28', { opaque: false, tool: 'axe', drop: 'wood', var: 0.04 });
def(74, 'FENCE', 'Fence', '#8f6a43', { opaque: false, tool: 'axe', drop: 'wood', var: 0.06 });
def(75, 'ROCKS', 'Rocks', '#85858a', { opaque: false, solid: false, hard: 2, drop: 'stone', var: 0.08 });
def(76, 'STUMP', 'Tree stump', '#5a4029', { opaque: false, solid: false, tool: 'axe', drop: 'wood', var: 0.06 });
def(77, 'BUSH', 'Bush', '#4f7e34', { opaque: false, solid: false, tool: 'axe', var: 0.08 });
def(78, 'SACKS', 'Grain sacks', '#b8a070', { opaque: false, solid: false, var: 0.05 });
def(79, 'POTS', 'Clay pots', '#b0603a', { opaque: false, solid: false, var: 0.06 });
def(80, 'RACK', 'Weapon rack', '#4e3a28', { opaque: false, hard: 0, var: 0.03 });
// furniture for the shops you run and the rooms under your guild house
def(81, 'DUMMY', 'Training dummy', '#c8a850', { opaque: false, hard: 0, var: 0.04 });
def(82, 'TARGET', 'Archery butt', '#c8a850', { opaque: false, hard: 0, var: 0.04 });
def(83, 'SHELF', 'Stocked shelf', '#6a4b2e', { opaque: false, hard: 0, var: 0.03 });
def(84, 'SHELF_BARE', 'Empty shelf', '#6a4b2e', { opaque: false, hard: 0, var: 0.03 });
def(85, 'COUNTER', 'Shop counter', '#6a4b2e', { opaque: false, hard: 0, interact: 'counter', var: 0.03 });
def(86, 'STRONGBOX', 'Strongbox', '#2e2e34', { opaque: false, hard: 0, interact: 'treasury', var: 0.03 });
def(87, 'DESK', 'Writing desk', '#4e3a28', { opaque: false, hard: 0, interact: 'ledger', var: 0.03 });
def(88, 'ARMORSTAND', 'Armour stand', '#74747e', { opaque: false, hard: 0, var: 0.03 });
// Arwintar (world/arwintar.js): the Empire's blue banners, the copper roofs gone green, a marble statue
def(89, 'BANNER_EMPIRE', 'Imperial banner', '#26306e', { hard: 0, var: 0.04 });
def(90, 'ROOF_COPPER', 'Copper roof', '#4f8a78', { hard: 2, var: 0.09 });
def(91, 'STATUE', 'Marble statue', '#d6d2cc', { opaque: false, hard: 0, var: 0.02 });
// the Tomb of Nazarick (world/tomb.js): the bars of the Ice Prison's cells, rods you can see through
def(92, 'CELL_BARS', 'Cell bars', '#3e4048', { opaque: false, hard: 0, var: 0.02 });
// the apples in the crowns of the Sixth Floor's orchard: leaves heavy with red fruit
def(93, 'APPLES', 'Apple boughs', '#b3352b', { spots: '#4f7a32', var: 0.12, tool: 'axe' });
// the Tomb's deeper floors (world/deep.js): the Seventh Floor's rivers of lava (hot, not burning: walls keep you off
// them), the blossom of the Eighth Floor's cherry trees, the crawling floor of the Second Floor's Black Capsule, and
// the coin heaped in the Treasury
def(94, 'LAVA', 'Lava', '#e2561c', { light: 15, hard: 0, var: 0.22, spots: '#ffc23a' });
def(95, 'BLOSSOM', 'Cherry blossom', '#f2b6c8', { spots: '#e48aa8', var: 0.1, tool: 'axe' });
def(96, 'SWARM', 'Crawling floor', '#2a1c14', { hard: 0, var: 0.3, spots: '#6a4026' });
def(97, 'COINS', 'Heaped gold coin', '#e0b23a', { hard: 0, var: 0.18, spots: '#fff0a0' });
// Trap Trick's places (world/thistlewick.js): the ground under her streets, fields and floors, which she draws herself
// (js/tt/land.js). It is there to be stood on and is never drawn (unseen), dug or built on.
def(98, 'TT_GROUND', 'Ground', '#6a8a4a', { opaque: false, hard: 0, var: 0, unseen: true });
// the ladder of eight plates on the sand of every arena (world/props.js): the Ranked Ladder
def(99, 'LADDER_POST', 'Ranked Ladder', '#8a6a3a', { opaque: false, hard: 0, interact: 'ladder', var: 0.02 });
// stairs (world/stairs.js): the top block of each cell of a flight, in wood or in stone, the number being its way up
// (0 +z, 1 +x, 2 -z, 3 -x); the banister in the cell over it, the balustrade round a stairwell, and the boards that
// close in the side of a wooden flight
for (let r = 0; r < 4; r++) def(100 + r, 'STAIR' + r, 'Stairs', '#ab8456', { opaque: false, hard: 0, var: 0.03 });
for (let r = 0; r < 4; r++) def(104 + r, 'STONE_STAIR' + r, 'Stone stairs', '#8a8a90', { opaque: false, hard: 0, var: 0.03 });
def(108, 'STAIR_RAIL', 'Banister', '#664c34', { opaque: false, solid: false, hard: 0, var: 0.03 });
def(109, 'BANISTER', 'Banister', '#664c34', { opaque: false, solid: false, hard: 0, var: 0.03 });
def(110, 'STAIR_SIDE', 'Stairs', '#8f6a43', { opaque: false, hard: 0, var: 0.03 });
// a view stone (data/previews.js), two blocks high: a picture of a far-off land floats over it
def(111, 'VIEW_STONE', 'View stone', '#8a8a94', { light: 9, opaque: false, hard: 0, interact: 'viewstone', var: 0.02 });

export const isSolid = (id) => BLOCKS[id] ? BLOCKS[id].solid : false;
export const isOpaque = (id) => BLOCKS[id] ? BLOCKS[id].opaque : false;
