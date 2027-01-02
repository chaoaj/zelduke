# Building out campus

Version 0.6.3 has the first five sections finished: the Quad, the Lake Area, Bridgeforth Stadium, Warner Commons and the Village. The other sections have their land, streets, grounds and detailed building outsides, but no rooms, people or quests of their own yet. One section at a time gets finished, and each one raises the middle number. Next is Hillside, 0.6.0.

Section names follow [JMU's campus map](https://map.jmu.edu) where it has them.

## What finishing a section means

1. **Outside details.** The overall shapes are in place. Check them against photos, fix them in `tools/massing.py`, then add what makes each building recognizable: porches, columns, real window patterns, entrances.
2. **Grounds.** Lamps, benches, fences, fields and steps are in place. Add walls, flower beds, and trees where they really stand.
3. **Insides.** Doors open on the main buildings, starting with the entrance floor.
4. **Life.** People, animals and sounds that suit the place.
5. **Something to do.** One main quest and a few small finds.
6. **Checks.** Playable by keyboard, touch and controller. Every find has a text description. Runs smoothly on a phone.

## Sections, in order

| Version | Section | Buildings | Build first | Idea for something to do |
| --- | --- | --- | --- | --- |
| 0.1.0 | **The Quad** | 26 | Done | Done, see below |
| 0.2.0 | **The Lake Area** | 22 | Done | Done, see below |
| 0.3.0 | **Bridgeforth Stadium** | 6 | Done | Done, see below |
| 0.4.0 | **Warner Commons** | 10 | Done | Done, see below |
| 0.5.0 | **The Village** | 11 | Done | Done, see below |
| 0.6.0 | **Hillside** | 3 | The slope, stairs and rain garden. (Outsides are done) | A glider course down the hill |
| 0.7.0 | **Convocation and UREC** | 4 | UREC's lobby and climbing wall, Duke Dog Alley's murals, the turf fields. (Outsides are done) | Climbing practice, and a second glider course |
| 0.8.0 | **East Campus** | 7 | Insides for Rose Library, the Bioscience Building and Festival. (Outsides are done, and so is the King, EnGeo and Physics/Chemistry dungeon) | The dungeon's quest, Debug the Building, is done |
| 0.9.0 | **Skyline** | 6 | Insides for E-Hall and the Atlantic Union Bank Center, Spirit Rock. (Outsides are done) | Paint Spirit Rock and keep your design |
| 0.10.0 | **The Arboretum** | 1 | Real trail woods, the pond, wildflowers | Bow and arrow targets, plant and bird spotting |
| 0.11.0 | **Grace Street** | 15 | Insides for the Forbes Center and Hotel Madison. (All outsides, the three decks and the tunnel under Main Street are done) | A theater quest at Forbes |
| 0.12.0 | **West Campus** | 10 | Insides for Memorial Hall, Veterans Memorial Park. (Outsides are done) | Home run contest |
| 0.13.0 | **University Park** | 0 | The field house, Sentara Park's stands. (The disc golf course is done) | Nine holes of disc golf. Done |
| 1.0.0 | **The full game** | | A story that ties the sections together | |

Quests and ideas are suggestions. Swap them freely.

## The first five sections in detail

Every section has one main quest, five small finds and people to talk to. Words, places and rewards are all in `js/tales.js`. Rooms are in `js/insides.js`.

### 0.1.0 The Quad: "Under the Quad"

1. Warden Opal, at the round plaza, says something is knocking under the grass.
2. Light three old lanterns: by Kissing Rock, outside Harper Allen-Lee Hall, and between Harrison and Darcus Johnson Halls.
3. A hatch opens in the middle of the Quad. The tunnels below have clockwork beetles, bursts of steam, and three valves.
4. The valves open a gate. Behind it, Old Kettle guards a chest.
5. Bring the news back to Opal.

- **Insides:** Wilson Hall Auditorium, Carrier Library's reading room, the tunnels.
- **Grounds and life:** lantern posts, flower beds, students on the walks, squirrels, and Wilson Hall's bell on the hour.

### 0.2.0 The Lake Area: "The Goose's Grudge"

1. Nell the angler, on the east bank, wants her reel back from Gerald the goose.
2. Catch three kinds of fish. Cast at the water's edge, and pull when the float dips.
3. Trade them for corn, then offer it to Gerald.

- **Swimming** works in every lake deep enough. **Geese** ignore you until you hit one. Then the whole flock remembers, until you bring corn.
- **Insides:** Hartman Hall's atrium, with market screens and a balcony.

### 0.3.0 Bridgeforth Stadium: "The Turf Titan"

1. Coach Dara has closed the field. The key is in the locker room's trophy case.
2. In the middle of the field, the Turf Titan stands up. It charges in a straight line, which is marked on the ground, and wears itself out. Hit the glowing seed on its back while it is dizzy. Jump the ground wave when it lifts its fists.

- **Insides:** the locker room, the press box by lift, and Godwin Hall's gym.
- The fight can be finished with "Nothing can hurt me" and "More time" switched on.

### 0.4.0 Warner Commons: "Market Day"

1. Rosa's market fills the low terrace between Warren and Taylor Halls.
2. Three jobs, in any order: carry Dot's letter from the Union to Hartman Hall, find mint, a pumpkin and wild onions for Marcus in D-Hall, and bring Sam's cat back from the clock tower.

- **Food:** apples, biscuits and hot cider mend hearts. Wren sells a quiver that holds 20 arrows, and fills it for free.
- **Insides:** D-Hall's dining room, the Union in Warren Hall, and Taylor Hall's lounge.

### 0.5.0 The Village: "Hide and Seek"

1. Juno is one player short. Eight people hide, one at each look-alike hall. Three of them went inside.
2. Listen for giggling. The words on screen say which side it comes from and how far away it is. Juno gives hints.

- **Insides:** one floor, reused for all eight halls.
- **Grounds:** picnic tables and lawn chairs along the main walk.

## The music quest: "The Lost Refrain" (first part done)

Bowers gets the **Kalimba of History**, learns to play it, and uses it to open things. The quest runs through the Music Building, the Forbes Center and Wilson Hall, and it will give a **sixth part**: the gold acorn from the top of the mace. That puts it before the ending. The kalimba and the Music Building are in the game. The other two places are still to build.

### The story

The acorn is locked in an old music cabinet under Wilson Hall's stage. The cabinet has no key. It opens when it hears the right tune, and nobody has played that tune in years.

| Step | Where | What you do | What you get | Built |
|---|---|---|---|---|
| 1. The Quiet Desk | Music Building, front hall | Meet Tilly, the band librarian. The cabinet's tune is torn in three, and she has the first piece. | The Kalimba of History | Yes |
| 2. Echo | Music Building, three practice rooms | Someone behind each door plays a few notes, and you play them back: three notes, then four, then five. Each door slides open when you get it right. | Piece one of the tune, and 15 coins | Yes |
| 3. In Tune | Forbes Center, Concert Hall | Four groups on stage are out of tune: strings, brass, woodwinds and bells. Match each one to the kalimba by turning a peg. | Piece two, tucked in the conductor's stand | No |
| 4. The Refrain | Wilson Hall, on stage | Mr. Finch has piece three. Play the whole tune at the cabinet. | The gold acorn, a heart and 30 coins | No |

### The Kalimba of History

- **Eight metal prongs, played with the number keys 1 to 8.** Key 1 is the prong on the left and key 8 is the one on the right. Together they make one octave. The number pad works too.
- **It is laid out like a real kalimba.** The longest, lowest prong is in the middle, and the notes climb outwards, right and left in turn:

| Key | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Note | B | G | E | low C | D | F | A | high C |
| Order, lowest first | 7th | 5th | 3rd | 1st | 2nd | 4th | 6th | 8th |

- Once you have it, 1 to 8 play it anywhere, and K opens it. On a phone or with a controller, open it from the pause menu or the journal. Tap the prongs, or move with the D-pad and press A.
- Tilly makes up new tunes to copy for as long as you like.
- The code is in `js/kalimba.js`, and the sound is in `js/audio.js`. `PRONGS` sets the note of each prong, so the kalimba can be tuned to fit another tune.

### The tune in step 4

You asked for the notes of "Madison, James Madison" from the fight song. [JMU credits it to Dr. George West](https://www.jmu.edu/mrd/about), who taught there, so it is a modern song and someone very likely holds its copyright. I found no notice that lets other people use it. So:

- The tune will be one line of data, `REFRAIN`, in `js/kalimba.js`: a list of prong numbers, and the note of each prong if it needs its own tuning. Nothing else in the quest will depend on which tune it is.
- It will start out as the opening of [Alexander Reinagle's "Madison's March"](https://flutetunes.com/tunes.php?id=389), from the early 1800s. It is also named for James Madison, and it is old enough to be free to use.
- [ ] **For you:** ask the School of Music or the Marching Royal Dukes if the game may use that one phrase. If they say yes, work out its prong numbers from the sheet music, type them into `REFRAIN`, and add a credit to `README.md`. The game's words won't quote the lyrics either way.

### Everyone can finish it

These hold for Echo now, and the next two steps should keep to them.

- **Without hearing it:** each note lights its prong and shows its number in words. A prong's length shows how low it is.
- **Without seeing it:** each note's number is announced, when it is played to you and when you play it. For In Tune, announce "too low", "close" and "in tune".
- **No rhythm test and no clock.** Only the order of the notes counts.
- **A wrong note costs nothing.** You carry on from the note you missed. After two misses, the next prong is marked and named.
- **Hear it again** and **Show me each note** are always there. With **More time** on, tunes play more slowly and Show me each note starts switched on.
- A marked prong has an arrow and a thick edge as well as a color. With **Less motion** on, prongs light up but don't move.

### Rooms still to build

| Room | What it needs |
|---|---|
| Forbes Center | A lobby, and the Concert Hall: stage, choir balcony behind it, side boxes, a conductor's stand and four groups of players. The real hall has [600 seats](https://www.jmu.edu/forbescenter/about/). Draw fewer on phones |
| Wilson Hall | Already built. Add the music cabinet at the front of the stage, clear of the work table |

The Forbes Center's other four theaters stay closed for now, so the theater quest planned for 0.11.0 still has room.

### Changes still to come in the code

- `js/tales.js`: the quest `music` says `built: 3`, which means it waits there. Raise that number, or take it out, as steps are added. Saved games then carry on from where they stopped.
- `js/regalia.js`: the acorn becomes its own part, between the crown and the gold links, and the journal drawing gets it too. Every "five parts" in the game and in these pages becomes six.
- **Saves:** anyone who has already taken the parts to Mr. Finch keeps the whole mace, and the music quest is then a bonus for the heart and coins. Anyone halfway through fitting the parts together starts that table again. `js/saves.js` goes to format 2, so an older copy of the game politely turns the file away.

### Build it in this order

- [x] **0.5.8, the Kalimba of History and the Music Building.** Still to check: a real screen reader, a real phone and a real controller.
- [ ] **Next, the Forbes Center.** The lobby, the Concert Hall and In Tune. Finished when it runs as smoothly on a phone as D-Hall's dining room.
- [ ] **Then, Wilson Hall.** The cabinet, the tune, the acorn, six parts and the change to old saves. Finished when a new game, a half-finished game and a finished game all reach the ending.
- [ ] **Later, if you like it: tunes that do things anywhere.** One brings evening or morning, one takes you back to the Quad, and one calls Gerald.

## Small steps so far

- **0.0.4: Bow and sword.** Done. Targets and straw dummies stand in for enemies. Anything added to the list in `js/yard.js` can be shot, cut and locked on to.
- **0.0.5: Shmosby.** Done. A bronze statue outside the stadium.
- **0.0.6: Photo fixes.** Done. The Carrier Drive bridge, Warner Commons, Holland Yates Hall, the Village's main walk, sand volleyball courts, and the stairs by the train tracks.
- **0.0.7: Quad exteriors.** Done. Real shapes, materials, windows, porches, steps and roofs for all 26 buildings.
- **0.0.8: Decks, tunnel and park.** Done. Seven parking decks you can walk through, the tunnel under South Main Street, new outsides for the Forbes Center, the Student Success Center and the last of Warner Commons, Kids Castle in Purcell Park, Kissing Rock, and no grass on the paths.
- **0.0.9: Lake crossings and the Quad's details.** Done. The Newman Lake footbridge and road, the maple by Kissing Rock, the brick court with its seal, and porches you can walk end to end.
- **0.0.10: The Lake Area's halls.** Done. Hartman Hall from photos, with its grounds, and true shapes and materials for Showker, Eagle, Shorts, Sonner, Lakeview, the Tree Houses and Greek Row.
- **0.5.9: King Hall, the cube and the title.** Done. King Hall's front from Street View and an aerial photo, an even 3 x 3 x 3 cube at Duke Hall with a game of three in a row inside it, eight prongs on the kalimba, a new name, and a title picture that shows while the game loads.
- **0.5.15: King Hall's second floor.** Done. Rooms 236, 246, 251 and 260 match the building today, which is newer than the published plans.
- **0.6.3: The Union's patio, flat fields and driveways.** Done. The patio is one level block with brick sides (union_patio in the world builder, drawn by js/patio.js). level_fields flattens every field and banks the ground around it. Driveways are cut off at the back of the curb for any street width.
- **0.6.2: The JMU Letters.** Done. Placed from an aerial photo and Street View. The letter shapes are this game's own plain capitals.
- **0.6.1: Paul and Mason.** Done. Every house on Paul Street and on South Mason Street as far north as Franklin Street has its own front, in five neighborhoods that load as you come near.
- **0.6.0: Neighborhoods.** Done. Houses are grouped into neighborhoods that are downloaded when someone comes near. Cardinal Drive, Eastover Drive and the west end of Paul Street are in. The rest of Paul Street and South Mason Street, as far north as Franklin Street, came next, in 0.6.1.
- **0.5.24: The rest of Woodcrest Circle.** Done. All 22 houses are in, and woods stand at the north corner. Shmosby is off the map and the list of places, as an easter egg.
- **0.5.23: King Hall and EnGeo from the clean floor plans.** Done. Room 236, 246, 251, 260 and the changed rooms on the other floors match. Glass walls inside come from the plans too.
- **0.5.22: Woodcrest Circle and a closed door.** Done. Seventeen houses from Street View and an aerial photo. The map's south edge moved from 1840 to 1900. A small arcade game waits behind a door in King Hall.
- **0.5.21: disc golf.** Done. Its own mode, like a dungeon: you start at the first tee, stand where the disc landed until you throw, and play nine holes.
- **0.5.20: the Arboretum and four buildings that faced the wrong way.** Done. Street View and aerial photos for Grafton-Stovall Theatre and its patio, Mr. Chips, the Bookstore and the Atlantic Union Bank Center. The Arboretum from its own map and photos.
- **0.5.19: King Hall and EnGeo from their floor plans.** Done. Every room on the four plans is in, at its measured size. About 250 offices, restrooms and stores are shut doors. Slanted rooms are drawn by their corners. 260 stays one room, which is newer than the plans.
- **0.5.18: real trees and five more backs.** Done. Trees from JMU's Tree Inventory, and the backs of Darcus Johnson, Wampler, Harper Allen-Lee, Wilson and Keezell Halls from photos.
- **0.5.17: D-Hall and the backs of the Quad.** Done. D-Hall follows photos of all four sides. Harrison Hall's back entrance follows a photo, and twelve other halls have backs in its style.
- **0.5.16: outsides from photos.** About 50 buildings from the list below, by Street View, photos on the web and pictures from above. The rest stay on the list.
- **0.5.14: Wilson Hall's plaza.** Done. The flower bed on the paving is gone.
- **0.5.13: No more mixed versions.** Done. `tools/stamp.py` tags every file in `index.html`, and the title screen has a Load fresh files button for when campus can't load. Hanson Field stays open: `OPEN` in `tools/massing.py` lists fields with no trees.
- **0.5.12: Bosses, trees and porches.** Done. Old Kettle, the Turf Titan and the Glitch have detailed, jointed bodies (`js/machines.js`, `js/titan.js`). The Quad's trees follow an aerial photo, a little thinner. Alger, Harper Allen-Lee and Darcus Johnson Halls have one long porch each. Frames are capped at 60 a second, the sky is drawn last, trees are drawn nearest first, and grass uses under half the triangles. Next for speed: measure on a real phone and on a Mac at High.
- **0.5.11: Eighty dungeons, and a campus that loads as you walk.** Done. Floor plans are made by rule in `js/plans.js` to fit each building's outline and number of floors, so only King Hall and EnGeo match real rooms. `js/regions.js` builds and takes down the detail. Outside: the Driver Drive tunnel, Carrier Library, Roop Hall, King Hall's stairs, and the railings by White Hall.
- **0.5.10: The King Hall dungeon and the walkthrough.** Done. Five floors: ground, first, second, and two third floors that do not meet, as in the real building. King Hall and EnGeo are traced from JMU's published plans. JMU publishes no plan of Physics/Chemistry, so its rooms use the registrar's list of numbers and sizes and their places are a guess: check them on foot, then change `js/kingplans.js`. The loading dock and the eight ways in are built outside. `walkthrough.html` covers every quest. When a quest changes, update the guide too.
- **0.5.8: The Kalimba of History.** Done. An instrument played with the number keys, the Music Building with its practice rooms, and the first part of the music quest.
- **0.5.7: Save files.** Done. Save a game to a JSON file and load it on another computer. The code is in `js/saves.js`.
- **0.5.6: The mace and the chain.** Done. Five parts, one from each quest, and a sixth quest that ends the story. When a new section gets its quest, decide whether it comes before or after the ending.
- **0.5.5: Monument Avenue, speed and the map on its own.** Done. Twenty-two houses from Street View, fewer shapes to draw, and `campus-map/` for other projects.
- **0.5.4: West Campus and the courtyard.** Done. The smaller buildings on South Main Street and West Grace Street, the Student Success Center's courtyard, a bigger light sculpture, and the list of buildings below.
- **0.5.3: Street View fixes and statues.** Done. Massanutten Hall and JMAC 4 from Street View, the light sculpture outside Duke Hall, the stadium bulldog, and Shmosby's move to Mason Street.
- **0.5.2: Massanutten Hall.** Done. Its shape, two storeys, lower wing, corner windows and entrance follow photos, a 3D model and an aerial view. Street View filled in the rest in 0.5.3.
- **0.5.1: The rest of the outsides.** Done. Every named JMU building follows photos where there were any.

Still to do, in any order:

- **Movement.** Stamina for running, climbing and gliding, and climbing walls and trees. Swimming is done.
- **Finding your way without sight.** Follow a path automatically to any place, with sound cues for paths, walls and doors. The gold arrow, "Where am I" and chimes near small finds are done.
- **The music quest.** The Forbes Center and Wilson Hall steps, described above.
- **Saving the time of day.** Bowers's place, quests, bag and finds are saved. The clock is not.

## Buildings that still need work outside

Checked against [JMU's building list](https://www.jmu.edu/directory/buildings/index.shtml) of 155 entries on December 31, 2026. Each ticked line was compared with photos, Street View or pictures from above on January 1, 2027. One clear photo of each side named here is enough to fix what is left.

**Done in 0.5.16**

| Done | Building | Section | What it follows, and what is still by eye |
|---|---|---|---|
| [x] | Frederikson, Hanson, Chappelear, Weaver, White, Huffman, Garber and Dingledine Halls | The Village | Street View from Bluestone and Carrier Drives, and a picture from above. The courts inside are guesses |
| [x] | Potomac Hall | The Village | The architects' and JMU's photos of all sides |
| [x] | The Hub | The Village | Street View from Duke Drive and lot R1. The sign over the door is made up |
| [x] | Cardinal House | The Village | Street View of the front and the back |
| [x] | Anthony-Seeger Hall | Grace Street | Street View from South Main and Grace Streets. The side by the parking lot is by eye |
| [x] | Memorial Hall Arts Complex | West Campus | Street View of both ends. A second block that isn't there is gone |
| [x] | Veterans Memorial Park | West Campus | JMU Athletics' photos of the press boxes and seats |
| [x] | Greek Row's 12 houses and the 4 Tree Houses | The Lake Area | JMU's photo across the lake. Street View doesn't go there, so each house's own shape is worked out from its outline |
| [x] | Hartman, Eagle and Shorts Halls | The Lake Area | The architects' and JMU's photos |
| [x] | Lakeview and Sonner Halls, lake sides | The Lake Area | Photos across the lake. Their land sides were done before |
| [x] | Power Plant | Bridgeforth Stadium | The builder's photos. The yard next door follows a picture from above |
| [x] | Bookstore | Bridgeforth Stadium | Turned round to match Street View: arcade and doors facing the parking lot, tower at the southeast corner |
| [x] | Hoffman Hall | The Quad | Photos of its white pergola. In the game it stands about 4 metres from its real spot |
| [x] | Harrison Hall and its annex | The Quad | Photos of the arched window and entrance. Moved in 0.5.17 to the side that faces Roop Hall, where an aerial photo shows it |
| [x] | Darcus Johnson, Wampler, Harper Allen-Lee, Wilson and Keezell Halls, backs (0.5.18) | The Quad | Photos from Street View in 2013 and JMU in 2026. Trees hide parts of Wampler, Harper Allen-Lee and Wilson |
| [x] | D-Hall (0.5.17) | Warner Commons | Photos of all four sides. Windows at the north end of the Bluestone Drive side are by eye |
| [x] | Frye Building | The Quad | Street View of two sides. It already matched |
| [x] | Alger Hall, front | The Quad | Photos from its opening. It already matched |
| [x] | Bell, Hillside and McGraw-Long Halls | Hillside | JMU's photos of both sides. They already matched, apart from the brick's color |
| [x] | Paul Jennings Hall | Convocation and UREC | Photos of the lawn side and its lounge |
| [x] | East Campus Power Plant | Convocation and UREC | A picture from above and two photos from far away. Doors and windows are by eye |
| [x] | Edith J. Carrier Arboretum Visitor Center (Frances Plecker Education Center) | The Arboretum | Photos of the front and the paving. The back is by eye |
| [x] | Ballard Deck | Skyline | The tower at East Campus Drive. Any other tower is missing |
| [x] | Sentara Park | University Park | JMU Athletics' photos. Window and door counts are by eye |

**Still to do**

| Done | Building | Section | What is missing |
|---|---|---|---|
| [ ] | Services Annex | West Campus | A plain metal shed. Trees hide it on Street View |
| [ ] | JMAC 2 and JMAC 4 | West Campus | Backs and far ends. Seen only from far away and from above |
| [ ] | Hillcrest Annex | Warner Commons | Drawn as part of Hillcrest Hall |
| [ ] | Johnston Hall | The Quad | Its front door |
| [ ] | Backs of ten Quad halls | The Quad | Gabbin, Johnston, Sheldon, Alumnae, Moody, Converse, Cleveland, Gifford, Wayland and Logan have a back door modeled on Harrison Hall's, and Alger on Harper Allen-Lee's. None has a photo of its own yet, and Hoffman's back is plain |
| [ ] | Harper Allen-Lee Hall | The Quad | Its porch copies Alger Hall's |
| [ ] | Carrier Library | The Quad | The east and west sides between the two new fronts |
| [x] | Grafton-Stovall Theatre | Warner Commons | Street View and aerial photos: lobby, stepped brick bays and the patio to the Union. The back is by eye |
| [ ] | Chandler, Chesapeake and Shenandoah Halls | Skyline | Photos show the ends and lobbies, and they match in outline. Details of the lobbies |
| [ ] | East Campus Dining Hall | Skyline | Terrace and back |
| [ ] | Leeolou Alumni Center | East Campus | The entrance follows a photo. The garden side and back don't |
| [ ] | Bioscience, Physics/Chemistry and Engineering/Geosciences | East Campus | Backs and rooftop equipment |
| [ ] | Showker Hall | The Lake Area | North and west sides |
| [ ] | Forbes Center and Student Success Center | Grace Street | Back walls |
| [ ] | Massanutten Hall and the small West Campus houses | West Campus | Backs |
| [x] | Woodcrest Circle houses | South of University Park | All 22 houses. Twenty fronts are from Street View. Backs and sides are guesses. Woods hide the two at the north corner, so their looks are made up |
| [x] | Cardinal Drive and Eastover Drive houses | South of Paul Street | All 34 fronts from Street View and an aerial photo. Trees or parked trucks hid parts of about ten, so those are partly guesses. Sides and backs are plain |
| [x] | Paul Street houses | South Main Street to Eastover Drive | 52 houses, nearly all from Street View. Trees hide about ten, so those are partly or wholly guesses. One house is blurred in Street View, so it stays plain on purpose. The Elks lodge and the funeral home are still simple shapes |
| [x] | South Mason Street houses | Martin Luther King Jr. Way to Franklin Street | 49 houses, nearly all from Street View, and the house with the star from before. Trees hide one. Sides and backs are plain |
| [ ] | Monument Avenue houses | West Campus | Backs, the five at the west end, and the corner house at Crawford Avenue |
| [ ] | Mauck Stadium | The Village | Its small buildings are simple boxes |

**On JMU's list, but only an unnamed shape in the game, or not there at all**

| Done | Building | Address on JMU's list |
|---|---|---|
| [ ] | 110 West Grace Street | 110 West Grace Street |
| [ ] | 1050 South Main Street | 1050 South Main Street |
| [ ] | 220 and 380 University Boulevard | University Boulevard |
| [ ] | 396 South High Street | 396 South High Street |
| [ ] | 755 Martin Luther King Jr. Way | 755 Martin Luther King Jr. Way |
| [ ] | 960 Port Republic Road | No address given |
| [ ] | 983 Reservoir Street (WMRA) | 983 Reservoir Street |
| [ ] | 1401 Technology Drive | 1401 Technology Drive |
| [ ] | 1598 South Main Street, the motor pool, the dining warehouse, storage and the salt shed | 1593 to 1609 South Main Street |
| [ ] | 2031 Deyerle Avenue | 2031 Deyerle Avenue |
| [ ] | Athletic Fields building | 510 Soccer Field Service Drive |
| [ ] | Golf Turf Building and University Turf Building | University Boulevard |
| [ ] | Ice House | 127 West Bruce Street (on the map downtown, plain) |
| [ ] | Kiser Complex | 1070 Virginia Avenue |
| [ ] | Memorial Hall Greenhouse | 395 South High Street |
| [ ] | Newman Drive Telecom Building | 1016 Newman Drive |
| [ ] | Rockingham Cooperative Grounds Building | 573 Chesapeake Drive |
| [ ] | Small Wind Training and Testing Facility | No address given |
| [ ] | Solar Panel Control Building | 601 Carrier Drive |
| [ ] | University Farm | Port Republic |

Everything else on JMU's list follows photos on at least its main side.

## Guesses to check

These came from my reading of the map, not from a survey. Someone who walks campus every day will spot what's wrong.

- [ ] **Disc golf.** JMU's scorecard has no 3B, so 328 feet, par 3 comes from the map. On hole 4 the map and the scorecard disagree about which basket is A, so the nearer one has the shorter distance.
- [ ] **Rooms, people and stories.** All made up. The real rooms are bigger and laid out differently, and nobody in the game is a real person.
- [ ] **Outsides added in 0.5.1.** Colors, windows and entrances follow photos, mostly of the fronts. Backs repeat the front's pattern, and sizes are by eye. The buildings that are still guesses are in the list above.
- [ ] **West Campus, from 0.5.4.** Street View shows the street sides only, so backs repeat the front's pattern. JMAC 2 was seen from far away. The Services Annex was mostly hidden by trees. Heights are by eye.
- [ ] **Woodcrest Circle.** Backs, sides and rooflines are by eye. The two houses at the north corner are hidden by woods from the street and the air, so they stay plain, with the woods around them.
- [ ] **Monument Avenue.** The fronts follow Street View pictures from 2020. Backs are guesses, two houses were half hidden by trees, and sizes are by eye. The big house on the corner of Crawford Avenue was too hidden to copy, and the five at the west end haven't been looked at. They keep the plain look.
- [ ] **The courtyard.** The layout comes from an aerial photo and is good to about half a metre. Heights, plants and the steps down to the north-east are by eye.
- [ ] **JMAC 4 and Massanutten Hall.** The back and far end of JMAC 4 repeat the front's pattern. Massanutten's covered stair and side lane are from one distant view.
- [ ] **Duke Hall's lawn side.** The tall glass and columns follow one evening photo, and their size is by eye.
- [ ] **Town buildings** beyond campus are still simple shapes. Most houses near campus have the same porch and chimney.
- [ ] **Heights and wings.** Floor counts for many residence halls come from JMU Residence Life. The rest, and where wings and towers sit, are read by eye from JMU's campus map. Expect a floor or a few metres of error.
- [ ] **Carrier Library.** The outline comes from the library's own floor maps, the heights from its published drawings, and the looks from JMU's photos of the south and Grace Street fronts. The sides between them follow a drawing from 2023. The ground and walks round it are by eye.
- [ ] **The Driver Drive tunnel.** Place, length and looks follow Street View and an aerial photo. The arch is about 17 metres wide and 6.6 high, measured off those photos. The land over it is newer than the elevation data, so its shape is worked out from the path at each end.
- [ ] **King Hall's stairs.** Places, width, landings and rails follow Street View from 2013 and an aerial photo. The game's ground needs 44 steps on each. The real count may differ by a few.
- [ ] **Roop Hall.** The front and the back door follow photos. The number of window strips on the two ends is by eye.
- [ ] **The big buildings' insides.** Made up, apart from King Hall and EnGeo. They fit each building's outline and number of floors.
- [ ] **Hartman Hall** isn't in the open map data: its outline is traced from an aerial photo, good to a metre or two.
- [ ] **The Lake Area's halls.** Only Hartman's front and east end, Showker's street sides, Eagle's south side and Sonner's front were seen up close. Hartman's lake side follows an architect's picture from 2017. Each house on Greek Row is worked out from its outline by one rule, so its windows, doors and chimneys are in likely spots, not exact ones.
- [ ] **Stadium, UREC and tunnel.** Their layout follows photos and maps, but the heights and small measurements are by eye.
- [ ] **Wall and roof colors.** Bluestone, brick, buff and tile are matched by type. The Quad, Warner Commons, Holland Yates Hall, the Student Success Center, the Forbes Center, UREC, the stadium and most halls in the other sections are checked against photos.
- [ ] **Carrier Drive bridge.** Its length, width, two spans and pier follow the National Bridge Inventory and aerial photos. The lamps, fence, beams and slopes are by eye.
- [ ] **D-Hall's sizes.** All four sides follow photos, but heights, the number of window panes and the stairs at the west corner are by eye.
- [ ] **Newman Lake's crossings.** Shapes and places come from an aerial photo. There were no photos from the ground, so the rails, the deck boards and the wall's stone are by eye.
- [ ] **The seal.** The medallion in the brick court is this game's own design, not the university's seal.
- [ ] **Inside the parking decks.** The outsides, floor heights and ways in follow photos and the map. The single ramp up the middle, the columns and the stalls are made up, so every deck works the same way.
- [ ] **Backs of the newer halls.** These are guesses: the back walls of the Forbes Center and the Student Success Center, and the rooms' windows on both.
- [ ] **Purcell Park.** Kids Castle follows photos of the new one, but its walkways are simpler than the real ones.
- [ ] **Backs of the Quad's halls.** The fronts follow photos, most of them from 2013 to 2019. Six halls' backs follow photos: Harrison, Darcus Johnson, Wampler, Harper Allen-Lee, Wilson and Keezell. Eleven others have a back door modeled on those. Porch sizes, step counts and chimney spots are by eye. The front doors of Hoffman, Johnston, Frye and Harrison Hall Annex are guesses.
- [ ] **Sand courts.** The ones at Shorts Hall and Shenandoah Hall come from an aerial photo, so check that they are still there.
- [ ] **Front doors.** The game puts each one on the wall nearest a path. Some will be on the wrong side.
- [ ] **Trees.** Some woods are mapped or outlined by eye. The rest are scattered by rule. JMU has a [tree inventory](https://www.jmu.edu/facmgt/gis/maps-data.shtml) that could place them properly.
- [ ] **Lamps, benches and bike racks.** Some are mapped. The rest are spaced along paths by rule.
- [ ] **JMU buildings off this map,** such as those on University Boulevard and Technology Drive, aren't here.

## Things to know before building more

- **Statues, logos and the Duke Dog.** Big Jimmy and Little Jimmy are our own bronze figures at the real sizes and spots, not copies of Lee Leuning's sculptures. Where the Duke Dog statue stands outside the stadium, the game has a plain bronze bulldog of about the same bulk, with no crown, cape or collar. Shmosby, a life-size bronze of the author's own dog, is in the back yard of the house with the star on Mason Street. The Warren Hall spot still has a plain marker stone. Check JMU's rules for its name, logos and mascot before adding any likeness, above all if the game will be shared widely.
- **The light sculpture.** The lit cubes outside Duke Hall stand where *Light Pavilion* by Edwin Baruch and Michael Draeger was installed in 2021. That piece belongs to its artists, so the cubes are a different design. Ask them before adding a copy of theirs.
- **Speed.** A view draws up to about 2.9 million triangles on a computer and 1.9 million on a phone, counting shadows. Insides load only when a door opens. Windows on most halls are painted by the shader in `js/buildings.js`, which costs nothing extra.
- **Fixing the map helps everyone.** Corrections made on [OpenStreetMap](https://www.openstreetmap.org/) reach the game the next time the source data is refreshed.
