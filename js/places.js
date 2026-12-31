// Spots on the map that the scenery and the story both use, in metres (x east, z south).
// The outside doors of King Hall, EnGeo and Physics/Chemistry: where you stand, which way the door faces, and its name. js/kingplans.js says where each one leads.
export const KING_DOORS = { main: [438.8, 16.4, -1, -0.09, 'King Hall'], court: [491.3, 27.4, -0.114, 0.993, 'King Hall, by the south court'], south: [550.8, 33.4, -0.098, 0.995, 'EnGeo, on the ground floor'], lane: [583.4, 15.2, 0.998, 0.06, 'EnGeo, from the service lane'], north: [616.2, -8.6, 0.096, -0.995, 'Physics/Chemistry, from Carrier Drive'], link: [595.4, 35.6, -0.09, 1, 'Physics/Chemistry, from the south'], dock: [496.6, 8.4, 0.085, -0.996, 'EnGeo, through the loading dock'], dockk: [486.2, -2, 0.997, 0.082, 'King Hall, through its loading dock'] };
export const PLACES = {
  lanterns: [[-462.6, -511.4, 'by Kissing Rock'], [-553.5, -497.5, 'outside Harper Allen-Lee Hall'], [-516.5, -447.5, 'between Harrison and Darcus Johnson Halls']], hatch: [-486, -489], nell: [-508.4, 96], geese: [-505, 58], midfield: [-387.8, -110.25], axis: [0.24, 0.97],
  market: [-172.6, -408.4], stalls: [[-171.6, -417, 'rosa'], [-166.6, -413, 'abe'], [-166.3, -406.6, 'lin'], [-167.6, -400.6, 'wren']], cat: [-256, -333], herbs: [[-246, -441, 'mint'], [-290, -412, 'a pumpkin'], [-118, -386, 'wild onions']],
};
