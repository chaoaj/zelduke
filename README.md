# The Legend of Zelduke

An open-world adventure across a life-size James Madison University campus, made with [Three.js](https://threejs.org/) r188. You play Bowers, the ranger from [Hunt the Wumpus 3D](https://github.com/chaoaj/hunt-the-wumpus-2d).

**Version 0.6.3.** The first five sections are finished: the Quad, the Lake Area, Bridgeforth Stadium, Warner Commons and the Village. Each has rooms to enter, people to talk to, a quest and five small finds. Every named JMU building now has a detailed outside, and so do 180 houses on the streets near campus.

There is more to do outside the quests: 80 big buildings with a key, a vault and a boss, nine holes of disc golf in University Park, three in a row inside the sculpture at Duke Hall, and landmarks to read about, from Kissing Rock to the JMU Letters. The [walkthrough](walkthrough.html) covers all of it.

- **Play it:** <https://chaoaj.github.io/zelduke/> (once GitHub Pages is on for this repo)
- **What comes next:** [PLAN.md](PLAN.md) builds campus out one section at a time
- **What changed:** [release notes](release-notes.html), or the list at the bottom of this page

This is a fan project, not an official JMU game.

## Running it

Browsers block JavaScript modules on pages opened straight from disk, so serve the folder:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000/>. There is nothing to build or install, and nothing loads from another site.

To try it on a phone, open `http://YOUR-COMPUTER-IP:8000/` while both are on the same Wi-Fi.

## Controls

| Action | Keyboard and mouse | Controller | Touch |
| --- | --- | --- | --- |
| Walk | W, A, S, D | Left stick | Drag on the left side |
| Look | Mouse or arrow keys | Right stick | Drag anywhere else |
| Run | Hold Shift | Hold B | Push past the ring |
| Jump, then glide | Space, then hold it in the air | A | Jump, then hold it |
| Swing the sword, up to three in a row | Left button, or G | RT | Sword |
| Draw or put away the sword | Z | | |
| Aim the bow | Hold the right button, or F on and off | Hold LT or LB | Bow |
| Lock on, then next target | Q, then the wheel or Q | RB, or flick the right stick | Lock on, Next |
| Draw and shoot | Hold the left button or E, let go | Hold RT, let go | Tap Shoot, or hold it and let go |
| Put the bow or sword away | X | D-pad left | Put away |
| Talk, open a door, read a sign, fish | E or Enter | X | The button names what it does |
| Journal: quests, bag and finds | J | D-pad up | Journal button |
| Play the kalimba, once you have it | 1 to 8, or K to open it | Pause menu, then D-pad and A | Pause menu, then tap a prong |
| Eat something | B | From the journal | From the journal |
| Map and travel | M | Y | Tap the small map |
| Say where I am | R | D-pad right | |
| Turn the view the way Bowers faces | C | Click the right stick | |
| Time of day, sound | T, V | D-pad down | Options |
| Pause | P or Esc | Start | Pause button |

Bowers starts with 12 arrows. Walk up to a spent arrow to take it back, or fill the quiver at the rack in the practice yard, beside the starting spot on the Quad.

Foes knock off hearts, and food mends them. If you run out, you wake up nearby and lose nothing. The game saves by itself in the browser, and **Start again** on the title screen clears it.

To carry on with a game on another computer or phone, choose **Save and load** on the title screen or in the pause menu. **Save to a file** downloads a small JSON file. Move it over, then choose **Load from a file** there. The game says what is in the file before anything is replaced. Options, arrows and the time of day are not in it.

Every window closes with its × button, Esc, or a click outside it.

## Accessibility

The game aims for WCAG 2.1 AA and Section 508.

- Text contrast is at least 4.5 to 1. Buttons are at least 44 pixels tall.
- Everything works from the keyboard alone, and focus is always visible.
- Section changes, arrivals, hits, locked targets and "where am I" are announced to screen readers. The list of places does everything the picture map does.
- **Nothing can hurt me** and **More time in fights and fishing** are in Options, so every quest can be finished without fast reactions.
- The kalimba shows and announces every note by number. There is no rhythm to keep and no clock, and a wrong note costs nothing.
- Foes say in words what they are about to do. Small finds chime when they are near, hiders giggle from the side they are on, and each find has a text description.
- **Less motion** in Options calms the wind and the camera. It turns on by itself if your device asks for reduced motion.

The 3D view is still mostly visual. Finding your way through it without sight is on the plan.

## How it fits together

| File | What it does |
| --- | --- |
| `js/main.js` | Starts everything, runs each frame, and handles the menus |
| `js/world.js` | Ground heights, walls, roofs, bridges, tunnels, and "where am I" |
| `js/land.js` | Draws the ground, water, far hills, bridges and tunnels |
| `js/ground.js` | Paints streets, paths, parking and fields onto the ground |
| `js/buildings.js` | Turns outlines into walls, windows, roofs, doors and signs |
| `js/plants.js` | Trees and grass |
| `js/marks.js` | Landmarks: Kissing Rock, the brick court with the seal, the fountain, Spirit Rock and the JMU Letters. The letters are plain capitals made for this game, not the university's wordmark |
| `js/statues.js` | The bronze statues |
| `js/shmosby.js`, `js/bulldog.js` | The shapes of the two dog statues. `tools/bake_statues.mjs` saves them in `data/statues.dat`, so the game starts faster |
| `js/westside.js` | JMAC 5, Taaza 2.0, the houses on South Main Street, the Artworks Gallery, the Studio Center and University Services |
| `js/hoods.js` | Neighborhoods. Each one's houses are in a file of their own, `data/hood-….json`, which is downloaded when you come near |
| `js/houses.js` | What every private house shares: trim, steps, porches, chimneys, dormers and garages |
| `js/looks.js` | Draws a house from a short description. `tools/hoods.py` has one for each house on Eastover, Cardinal, Paul and South Mason |
| `js/avenue.js`, `js/crest.js` | The houses on Monument Avenue and Woodcrest Circle, drawn one by one. Their plans are in `tools/avenue.py` |
| `js/courtyard.js` | The courtyard between the Student Success Center and Carrier Library |
| `js/cubes.js` | The light sculpture outside Duke Hall, and when it lights up |
| `js/stadium.js`, `js/urec.js`, `js/tunnel.js` | Close-up details of the stadium, UREC's front and Duke Dog Alley |
| `js/commons.js`, `js/patio.js` | The Union: Warren and Taylor Halls, and the level patio around them, with its white wall, windows, planting beds, tables and pergola |
| `js/overpass.js`, `js/holland.js` | The Carrier Drive bridge, and Holland Yates Hall's south side |
| `js/dhall.js` | D-Hall: its arcade, terraces, loggia, long windows, colonnade and clock tower |
| `js/quad.js` | Windows, porches, steps, doors, cupolas and dormers for the 26 buildings on the Quad |
| `js/halls.js` | The same for Hillcrest, Wine-Price, Grafton-Stovall, Mr. Chips, the Student Success Center, the Forbes Center and one house on Mason Street |
| `js/decks.js` | Parking decks: floors, ramps, stalls, lights and outside walls |
| `js/underpass.js` | The walking tunnel under South Main Street and the court in front of Forbes |
| `js/castle.js` | Kids Castle and the picnic shelters in Purcell Park |
| `js/lakehalls.js` | Up-close outsides of the Lake Area's halls: Hartman, Showker, Eagle, Shorts, Sonner, Lakeview, the Tree Houses and Greek Row |
| `js/facades.js` | Up-close outsides of the halls everywhere else: Skyline, East Campus, Hillside, the Village, the Convocation Center, Godwin, Grace Street and West Campus. `LOOKS` sets each hall's colors and windows |
| `js/corner.js` | Grafton-Stovall Theatre with the benches and planting bed beside it, Mr. Chips and the Bookstore |
| `js/arbor.js` | The Arboretum: bridge, boardwalk, pond edge, willow, gardens, stage and pavilion |
| `js/course.js` | The disc golf course in University Park: tees, signs and baskets. Their places are in `tools/course.py` |
| `js/discgolf.js` | Playing a round of disc golf: aiming, flight, landing flags and the scorecard |
| `js/outsides.js` | More outsides, drawn from Street View and aerial photos: the Village, The Hub, Anthony-Seeger, the power plants, the Arboretum's visitor center, Leeolou, Ballard Deck's tower and the ballparks |
| `js/carrier.js`, `js/kingsteps.js`, `js/landbridge.js` | Carrier Library's new wings, the stairs up to King Hall, and the tunnel on Driver Drive |
| `js/lake.js` | The footbridge, the culvert wall and the stone banks at the north end of Newman Lake |
| `js/village.js`, `js/sand.js` | The Village's main walk, and the sand volleyball courts |
| `js/shapes.js` | Arches, kerbs, stonework and other shapes those files share |
| `js/materials.js` | The look of every surface: light, shade, wind and noise |
| `js/merge.js`, `js/util.js` | Small helpers: joining shapes together, and sums that many files use |
| `js/shrubs.js` | Bushes and flower beds |
| `js/far.js` | Decides what is near enough, and in view, to be worth drawing |
| `js/story.js` | Quests, hearts, coins, talking, doors, fishing, the big fight, the journal and saving |
| `js/saves.js` | Saving a game to a JSON file, checking one, and loading it |
| `js/regions.js` | Builds the close-up detail of campus one place at a time, near you first, and takes it down when you are far away |
| `js/plans.js`, `js/dungeon.js` | The insides of the 80 big buildings: a floor plan made to fit each outline, then its rooms, furniture, key, vault and boss. Only downloaded when you go in |
| `js/arcade.js` | A small arcade game hidden in King Hall |
| `js/king.js`, `js/kingplans.js` | King Hall, EnGeo and Physics/Chemistry: their traced floor plans and their quest |
| `js/labs.js` | Its three puzzles: the robot, the switchboard and the laser table |
| `walkthrough.html`, `pictures/guide/` | A guide to every quest, made to print or save as a PDF |
| `js/three.js`, `js/rows.js` | Three in a row inside the cube at Duke Hall: the window, and the rules with the computer's moves |
| `js/kalimba.js` | The Kalimba of History: its notes, its window, and copying a tune |
| `js/regalia.js` | The mace and the chain: their five parts, and the drawing in the journal |
| `js/tales.js` | The words and places: people, quests, finds, hiders and food. Start here to add a quest |
| `js/places.js` | Spots that both the scenery and the story use |
| `js/rooms.js`, `js/insides.js` | How a room works, and the plan of each one |
| `js/people.js`, `js/foes.js` | People, and how the beetles, geese, squirrels, ducks and bosses behave |
| `js/machines.js` | The bodies of Old Kettle and the Glitch, and how they move |
| `js/titan.js` | The body of the Turf Titan. `tools/bake_titan.mjs` sculpts its shapes and saves them in `data/titan.dat` |
| `js/grounds.js` | The market, lantern posts, flower beds, tents and picnic tables |
| `js/fight.js` | Ties the weapons together: arrow count, messages, aiming marks |
| `js/aim.js`, `js/sword.js` | The bow and the sword |
| `js/yard.js` | The practice yard, and the list of things that can be hit |
| `js/props.js` | Lamps, benches, fences, goals, steps, flags and everything else standing on the grounds |
| `js/player.js` | How Bowers moves, and the camera |
| `js/map.js` | The small map, the big map and the list of places |
| `js/sky.js`, `js/post.js` | Time of day, and the finishing touches on the picture |
| `js/input.js`, `js/touch.js`, `js/pad.js` | Keyboard and mouse, touch, controllers |
| `js/audio.js` | Every sound, made by the browser as you play |
| `js/version.js` | The version number |
| `ranger/` | Bowers, from Hunt the Wumpus 3D, with a sword added |
| `data/` | The finished world, written by `tools/build_world.py`, `tools/bake_statues.mjs` and `tools/bake_titan.mjs` |
| `pictures/` | The title view as pictures, shown while the game loads |
| `campus-map/` | The map on its own, for other projects. Made by `tools/pack_map.py` |

## Changing campus

`tools/places.py` lists every JMU building with its number of floors, wall style and roof style, plus the landmarks. `tools/massing.py` holds the shapes, with the Quad's halls under `QUADS`: wings, towers, gables, stadium seats, ballfields and light poles. A building in both files uses `massing.py`. Houses are in `tools/hoods.py` and `tools/avenue.py`, and the disc golf course is in `tools/course.py`. After a change, run:

```sh
pip install numpy scipy shapely mapbox_earcut pillow
python3 tools/build_world.py
```

It takes about a minute and rewrites `data/`. Outlines come from the map data. Many heights, and where one wing meets another, are read by eye from JMU's map, so corrections are welcome.

The builder also shapes the ground:

- **Fields:** `level_fields` makes every athletic field, court and track flat, and banks the ground around it. Streets, ponds and buildings keep their own height.
- **The Union's patio:** `union_patio` makes one level floor with brick sides. Its outline, height and furniture are under `PATIO` in `tools/massing.py`.
- **Driveways:** each house's driveway and front walk stop at the back of the curb, whatever the width of the street.

One unit is one metre. x runs east, z runs south, y is up. (0, 0) is beside Interstate 81 at 38.43425 N, 78.8685 W, and y = 0 is 380 metres above sea level.

After a change to a dog statue, run `node tools/bake_statues.mjs`. After a change to the Turf Titan's shape, run `node tools/bake_titan.mjs`.

`tools/source/spots.json` lists every place the story, the signs and the doors use, so that no tree is planted there. Add a new place to it before you build the world again. To keep a whole field clear of trees, add its outline to `OPEN` in `tools/massing.py`.

To test in the browser's console, try `zelduke.go('Rose Library')` or `zelduke.hour(22)`.

## Using the map in other projects

`campus-map/` holds campus without the game: a Three.js version that works like this one, `campus.glb` for Godot, Blender and Unity, and `campus.geojson` for p5.js and Python. It has its own README and two example pages. It is a copy, so after changing the map, run `python3 tools/pack_map.py` to make it again.

## Versions

1. Change `VERSION` in `js/version.js`.
2. Add what changed to the top of `release-notes.html`, and to the list below.
3. Run `python3 tools/stamp.py`. It gives each file an address that changes when the file does, so browsers never mix an old copy with new code. Do this last, before every push, even for a small fix.
4. Commit, then tag it: `git tag v0.6.3 && git push --tags`.

| Number | When it goes up |
| --- | --- |
| 0.0.**x** | Fixes, or details added to a section |
| 0.**x**.0 | A section of campus is finished |
| **1**.0.0 | The first full game |

## Credits

- **Streets, paths, building outlines and water:** © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the [Open Database License](https://opendatacommons.org/licenses/odbl/). The files in `data/` and `tools/source/osm.json.gz` stay under that license.
- **Ground heights:** U.S. Geological Survey 3D Elevation Program, through [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/).
- **Building names, landmarks and section names:** [JMU's campus map](https://map.jmu.edu). None of its artwork is used.
- **Trees:** places, types and heights on campus come from JMU's public Tree Inventory (jmu.edu, Facilities Management, Maps & Data), read on January 1, 2027. The page states no license, so ask JMU before using the tree data outside this game.
- **Three.js:** MIT license, in `lib/`. **Fonts:** Atkinson Hyperlegible and Marcellus, under the SIL Open Font License, in `fonts/`.

## Release history

- **0.6.3** (January 2, 2027): A level patio around the Union and Grafton-Stovall Theatre, from JMU's photos and Street View. Every athletic field is flat. Driveways stop at the curb.
- **0.6.2** (January 2, 2027): The JMU Letters in front of the Union, from photos, with the walk down to the trail.
- **0.6.1** (January 2, 2027): The rest of Paul Street, and South Mason Street from Martin Luther King Jr. Way to Franklin Street, house by house from Street View.
- **0.6.0** (January 2, 2027): Houses on Cardinal, Eastover and the west end of Paul Street, from Street View. Neighborhoods load as you come near.
- **0.5.24** (January 2, 2027): The rest of the houses on Woodcrest Circle, with the woods at its north corner. One statue is a secret now.
- **0.5.23** (January 2, 2027): King Hall and EnGeo follow four clean floor plans, with glass inside walls and the new rooms on every floor.
- **0.5.22** (January 1, 2027): Seventeen houses on Woodcrest Circle from Street View, a map that reaches farther south, and a surprise behind a closed door in King Hall.
- **0.5.21** (January 1, 2027): Nine holes of disc golf in University Park, from JMU's course map and scorecard, with near and far baskets, landing flags and a scorecard.
- **0.5.20** (January 1, 2027): The Arboretum from photos, with its bridge, boardwalk, willow and gardens. Grafton-Stovall Theatre, Mr. Chips, the Bookstore and the Atlantic Union Bank Center now face the right way and follow photos.
- **0.5.19** (January 1, 2027): King Hall and EnGeo are rebuilt from four floor plans, measured wall by wall, on all five floors. The floor plan in the game shows every room.
- **0.5.18** (January 1, 2027): Campus trees come from JMU's public Tree Inventory, in eight types. Darcus Johnson, Wampler, Harper Allen-Lee, Wilson and Keezell Halls have true backs, with an arched gate and a round terrace beside Wampler.
- **0.5.17** (January 1, 2027): D-Hall is rebuilt from photos of all four sides, with an arcade to walk through. Harrison Hall's back entrance follows a photo, and twelve more halls on the Quad have backs in the same style.
- **0.5.16** (January 1, 2027): About 50 buildings have new outsides from photos, Street View and pictures from above: the Village, The Hub, Greek Row, Lakeview and Sonner Halls, Anthony-Seeger, both power plants, the Bookstore, the ballparks and more.
- **0.5.15** (January 1, 2027): King Hall's second floor is up to date: hexagonal tables in 236, offices 246A to 246E, conference room 251 and one big room 260.
- **0.5.14** (January 1, 2027): No flower bed on the paving in front of Wilson Hall.
- **0.5.13** (January 1, 2027): Fixed a start-up error after an update, caused by browsers mixing old and new files. `tools/stamp.py` prevents it, and the title screen can fetch everything again. Hanson Field is clear of trees.
- **0.5.12** (December 31, 2026): New bodies for Old Kettle, the Turf Titan and the Glitch. Trees on the Quad follow an aerial photo, with more across campus. New porches on Alger, Harper Allen-Lee and Darcus Johnson Halls. Much less work for the graphics card, and an option for 30 frames a second.
- **0.5.11** (December 31, 2026): All 80 big buildings are dungeons, each with a key, a vault and a boss, and a way out from the pause menu. Campus is built one region at a time as you walk, which halves the graphics memory. New from photos: the Driver Drive tunnel and land bridge, Carrier Library's 2026 wings, Roop Hall, the stairs up to King Hall, and the railings by White Hall. Paths are clear of trees and fittings, there are fewer squirrels and passers-by, the stadium's bulldog faces the right way, and the ground beside the Cantrell Avenue deck has no gaps.
- **0.5.10** (December 31, 2026): King Hall, EnGeo and Physics/Chemistry are one dungeon with five floors, a floor plan, three puzzles, a boss and a new quest, Debug the Building. King Hall and EnGeo follow JMU's floor plans. Outside, the loading dock and all eight ways in are built. `walkthrough.html` is a printable guide to every quest.
- **0.5.9** (December 31, 2026): The game is now called The Legend of Zelduke. The title picture shows at once and fades into the live view. King Hall's front is rebuilt from Street View, with its open tower, portico, glass lobby and plaza. The light sculpture at Duke Hall is an even cube, three chambers each way, and Vera will play you at three in a row inside it. The kalimba has eight prongs.
- **0.5.8** (December 31, 2026): The Kalimba of History, played with number keys. Tilly in the Music Building gives it to you, and you use it to open three practice rooms. This is the first part of a music quest.
- **0.5.7** (December 31, 2026): Save your game to a file and load it on another computer or phone. `PLAN.md` has a plan for a music quest in the Music Building, the Forbes Center and Wilson Hall.
- **0.5.6** (December 31, 2026): The story has an ending. Each of the five quests now gives one part of an old mace or chain of office. Bring all five to Mr. Finch in Wilson Hall, put them together on the stage, and carry the mace to Warden Opal.
- **0.5.5** (December 31, 2026): Twenty-two houses on Monument Avenue follow Street View, with porches you can climb. Phones have about a third less to draw, and the game starts faster. The map is also packed on its own in `campus-map/`, for other projects.
- **0.5.4** (December 31, 2026): The Student Success Center's courtyard has its terrace, lawn, stone circle and beds, and you can climb to the tables. University Services, the Artworks Gallery, the Studio Center, JMAC 1, 2 and 5, Taaza 2.0 and the houses on South Main Street follow Street View. The sculpture at Duke Hall is a walk-through cluster of 17 lit cubes. `PLAN.md` lists every building that still needs work.
- **0.5.3** (December 31, 2026): Massanutten Hall matches Street View on three sides, and JMAC 4 is rebuilt from a photo. A sculpture outside Duke Hall lights up at 5 in the evening. A big bronze bulldog stands outside the stadium, and Shmosby has moved to his own back yard on Mason Street.
- **0.5.2** (December 31, 2026): Massanutten Hall is rebuilt from photos, with its true shape.
- **0.5.1** (December 31, 2026): Detailed outsides for the halls that were still plain, from photos: the Atlantic Union Bank Center, the Convocation Center, Skyline, East Campus, Hillside, the Village, Godwin Hall, Memorial Hall, Hotel Madison, Foundation Hall and more. Houses near campus have porches and chimneys.
- **0.5.0** (December 31, 2026): The first five sections are finished. Five quests, 15 halls and the stadium with rooms inside, a market, hearts and coins, swimming, fishing, a journal, 25 small finds, and a game that saves.
- **0.0.10** (December 31, 2026): Hartman Hall is rebuilt from photos, with its curved glass wings, brick arms, oval drum and grounds. Showker, Eagle, Shorts, Sonner, Lakeview, the Tree Houses and Greek Row have their real shapes and materials. Sunlight now falls on the correct side of every wall and roof on campus.
- **0.0.9** (December 31, 2026): Both crossings at the stadium end of Newman Lake meet their banks. The big maple stands beside Kissing Rock. The round brick court between the Quad and the tunnel has a seal. Every porch on the Quad can be walked end to end, and the skywalk has a solid underside.
- **0.0.8** (December 31, 2026): Every parking deck can be walked from the ground to the roof. The tunnel under South Main Street is open. The Forbes Center, the Student Success Center and the rest of Warner Commons follow photos. Purcell Park has Kids Castle. Kissing Rock has its real shape, and grass stays off the paths.
- **0.0.7** (December 30, 2026): All 26 buildings on the Quad have their real shapes, materials, windows, porches, front steps and roof details, from photos. You can walk up every flight of front steps and along the long porches.
- **0.0.6** (December 30, 2026): Carrier Drive crosses I-81 on one bridge with a raised sidewalk. The Union, D-Hall, Dukes Dining and the parking decks have their real materials. Holland Yates Hall has its bell tower, colonnade and pavilion. The Village's main walk has twin concrete lanes, kerbs, trees and lamps. Eight sand volleyball courts have nets. The stairs between the stadium and D-Hall are rebuilt.
- **0.0.5** (December 30, 2026): Shmosby, a 14-pound Jack Russell and Chihuahua mix, stands in bronze outside the stadium, at life size.
- **0.0.4** (December 30, 2026): A bow with 12 arrows, a sword with three cuts, and a practice yard. Bridgeforth Stadium has gates, a concourse and an upper deck. Duke Dog Alley's entrances and UREC's front are rebuilt from photos. Grass is mown on the Quad and along paths.
- **0.0.3** (December 30, 2026): Every screen now fits and fills the window. Big Jimmy and Little Jimmy stand in bronze. Wilson Hall has its steps, columns and clock. No more grass in the tunnel.
- **0.0.2** (December 29, 2026): Exteriors and grounds for every section, at real scale: wings, towers and roofs, stadium seating, sports fields, lamps, benches and steps. The map now reaches University Park and Sentara Park.
- **0.0.1** (December 29, 2026): The first version. A life-size campus to wander, with Bowers, 1,874 building shells, a map with travel, and day and night.
