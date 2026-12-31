# Building out campus

Version 0.5.6 has the first five sections finished: the Quad, the Lake Area, Bridgeforth Stadium, Warner Commons and the Village. The other sections have their land, streets, grounds and detailed building outsides, but no rooms, people or quests of their own yet. One section at a time gets finished, and each one raises the middle number. Next is Hillside, 0.6.0.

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
| 0.8.0 | **East Campus** | 7 | Insides for King Hall, the EnGeo building and Rose Library. (Outsides are done) | Puzzle rooms run on code, circuits and light |
| 0.9.0 | **Skyline** | 6 | Insides for E-Hall and the Atlantic Union Bank Center, Spirit Rock. (Outsides are done) | Paint Spirit Rock and keep your design |
| 0.10.0 | **The Arboretum** | 1 | Real trail woods, the pond, wildflowers | Bow and arrow targets, plant and bird spotting |
| 0.11.0 | **Grace Street** | 15 | Insides for the Forbes Center and Hotel Madison. (All outsides, the three decks and the tunnel under Main Street are done) | A theater quest at Forbes |
| 0.12.0 | **West Campus** | 10 | Insides for Memorial Hall, Veterans Memorial Park. (Outsides are done) | Home run contest |
| 0.13.0 | **University Park** | 0 | The disc golf course, the field house, Sentara Park's stands | Disc golf with a bow |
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

## Small steps so far

- **0.0.4: Bow and sword.** Done. Targets and straw dummies stand in for enemies. Anything added to the list in `js/yard.js` can be shot, cut and locked on to.
- **0.0.5: Shmosby.** Done. A bronze statue outside the stadium.
- **0.0.6: Photo fixes.** Done. The Carrier Drive bridge, Warner Commons, Holland Yates Hall, the Village's main walk, sand volleyball courts, and the stairs by the train tracks.
- **0.0.7: Quad exteriors.** Done. Real shapes, materials, windows, porches, steps and roofs for all 26 buildings.
- **0.0.8: Decks, tunnel and park.** Done. Seven parking decks you can walk through, the tunnel under South Main Street, new outsides for the Forbes Center, the Student Success Center and the last of Warner Commons, Kids Castle in Purcell Park, Kissing Rock, and no grass on the paths.
- **0.0.9: Lake crossings and the Quad's details.** Done. The Newman Lake footbridge and road, the maple by Kissing Rock, the brick court with its seal, and porches you can walk end to end.
- **0.0.10: The Lake Area's halls.** Done. Hartman Hall from photos, with its grounds, and true shapes and materials for Showker, Eagle, Shorts, Sonner, Lakeview, the Tree Houses and Greek Row.
- **0.5.6: The mace and the chain.** Done. Five parts, one from each quest, and a sixth quest that ends the story. When a new section gets its quest, decide whether it comes before or after the ending.
- **0.5.5: Monument Avenue, speed and the map on its own.** Done. Twenty-two houses from Street View, fewer shapes to draw, and `campus-map/` for other projects.
- **0.5.4: West Campus and the courtyard.** Done. The smaller buildings on South Main Street and West Grace Street, the Student Success Center's courtyard, a bigger light sculpture, and the list of buildings below.
- **0.5.3: Street View fixes and statues.** Done. Massanutten Hall and JMAC 4 from Street View, the light sculpture outside Duke Hall, the stadium bulldog, and Shmosby's move to Mason Street.
- **0.5.2: Massanutten Hall.** Done. Its shape, two storeys, lower wing, corner windows and entrance follow photos, a 3D model and an aerial view. Street View filled in the rest in 0.5.3.
- **0.5.1: The rest of the outsides.** Done. Every named JMU building follows photos where there were any.

Still to do, in any order:

- **Movement.** Stamina for running, climbing and gliding, and climbing walls and trees. Swimming is done.
- **Finding your way without sight.** Follow a path automatically to any place, with sound cues for paths, walls and doors. The gold arrow, "Where am I" and chimes near small finds are done.
- **Saving the time of day.** Bowers's place, quests, bag and finds are saved. The clock is not.

## Buildings that still need detail

Checked against [JMU's building list](https://www.jmu.edu/directory/buildings/index.shtml) of 155 entries on December 31, 2026. Tick a line when it matches photos.

**In the game, but plain or partly guessed**

| Done | Building | Section | What is missing |
|---|---|---|---|
| [ ] | Anthony-Seeger Hall | Grace Street | Windows, entrance and colors are guesses |
| [ ] | Memorial Hall Arts Complex | West Campus | Windows and entrance are guesses |
| [ ] | Services Annex | West Campus | A plain metal shed. Trees hide it on Street View |
| [ ] | JMAC 2 | West Campus | Built like JMAC 4. Only seen from far away |
| [ ] | The Hub (D-Hub on JMU's list) | The Village | No clear photo found |
| [ ] | Cardinal House | The Village | Repeating windows only |
| [ ] | Potomac Hall | The Village | Front follows a photo, the rest repeats |
| [ ] | Power Plant | Bridgeforth Stadium | Pipes and yard are missing |
| [ ] | Bookstore | Bridgeforth Stadium | Back and loading side |
| [ ] | East Campus Power Plant | Convocation and UREC | A plain metal box with stacks |
| [ ] | Paul Jennings Hall | Convocation and UREC | Courtyard side |
| [ ] | Chandler, Chesapeake and Shenandoah Halls | Skyline | Lobbies and backs |
| [ ] | East Campus Dining Hall | Skyline | Terrace and back |
| [ ] | Leeolou Alumni Center | East Campus | Porches and garden side |
| [ ] | Bioscience, Physics/Chemistry and Engineering/Geosciences | East Campus | Backs and rooftop equipment |
| [ ] | Bell, Hillside and McGraw-Long Halls | Hillside | Backs and courtyards |
| [ ] | Hillcrest Annex | Warner Commons | Drawn as part of Hillcrest Hall |
| [ ] | Edith J. Carrier Arboretum Visitor Center (Frances Plecker Education Center) | The Arboretum | Windows, porch and pavilion |
| [ ] | Ballard Deck | Skyline | Stair towers |
| [ ] | Mauck Stadium, Veterans Memorial Park and Sentara Park buildings | Several | Dugouts, gatehouses and concession stands are simple boxes |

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

- [ ] **Rooms, people and stories.** All made up. The real rooms are bigger and laid out differently, and nobody in the game is a real person.
- [ ] **Outsides added in 0.5.1.** Colors, windows and entrances follow photos, mostly of the fronts. Backs repeat the front's pattern, and sizes are by eye. The buildings that are still guesses are in the list above.
- [ ] **West Campus, from 0.5.4.** Street View shows the street sides only, so backs repeat the front's pattern. JMAC 2 was seen from far away. The Services Annex was mostly hidden by trees. Heights are by eye.
- [ ] **Monument Avenue.** The fronts follow Street View pictures from 2020. Backs are guesses, two houses were half hidden by trees, and sizes are by eye. The big house on the corner of Crawford Avenue was too hidden to copy, and the five at the west end haven't been looked at. They keep the plain look.
- [ ] **The courtyard.** The layout comes from an aerial photo and is good to about half a metre. Heights, plants and the steps down to the north-east are by eye.
- [ ] **JMAC 4 and Massanutten Hall.** The back and far end of JMAC 4 repeat the front's pattern. Massanutten's covered stair and side lane are from one distant view.
- [ ] **Duke Hall's lawn side.** The tall glass and columns follow one evening photo, and their size is by eye.
- [ ] **Town buildings** beyond campus are still simple shapes. Most houses near campus have the same porch and chimney.
- [ ] **Heights and wings.** Floor counts for many residence halls come from JMU Residence Life. The rest, and where wings and towers sit, are read by eye from JMU's campus map. Expect a floor or a few metres of error.
- [ ] **Carrier Library's east side** isn't in the open map data, so its outline is traced by eye from JMU's map. **Hartman Hall** isn't either: its outline is traced from an aerial photo, good to a metre or two.
- [ ] **The Lake Area's halls.** Only Hartman's front and east end, Showker's street sides, Eagle's south side and Sonner's front were seen up close. Hartman's lake side follows an architect's picture from 2017. Each house on Greek Row is worked out from its outline by one rule, so its windows, doors and chimneys are in likely spots, not exact ones.
- [ ] **Stadium, UREC and tunnel.** Their layout follows photos and maps, but the heights and small measurements are by eye.
- [ ] **Wall and roof colors.** Bluestone, brick, buff and tile are matched by type. The Quad, Warner Commons, Holland Yates Hall, the Student Success Center, the Forbes Center, UREC, the stadium and most halls in the other sections are checked against photos.
- [ ] **Carrier Drive bridge.** Its length, width, two spans and pier follow the National Bridge Inventory and aerial photos. The lamps, fence, beams and slopes are by eye.
- [ ] **D-Hall's far side.** Only the front that faces the train tracks follows a photo.
- [ ] **Newman Lake's crossings.** Shapes and places come from an aerial photo. There were no photos from the ground, so the rails, the deck boards and the wall's stone are by eye.
- [ ] **The seal.** The medallion in the brick court is this game's own design, not the university's seal.
- [ ] **Inside the parking decks.** The outsides, floor heights and ways in follow photos and the map. The single ramp up the middle, the columns and the stalls are made up, so every deck works the same way.
- [ ] **Backs of the newer halls.** Which side of Grafton-Stovall Theatre has the lobby is a guess. So are the back walls of the Forbes Center and the Student Success Center, and the rooms' windows on both.
- [ ] **Purcell Park.** Kids Castle follows photos of the new one, but its walkways are simpler than the real ones.
- [ ] **Backs of the Quad's halls.** The fronts follow photos, most of them from 2013 to 2019. Few photos show the backs, so their windows repeat the front's pattern. Porch sizes, step counts and chimney spots are by eye. The front doors of Hoffman, Johnston, Frye and Harrison Hall Annex are guesses.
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
