# Building out campus

Version 0.0.10 has every section's land, streets, building exteriors and grounds at real scale, plus the bow and the sword. No building has an inside yet. From here, one section at a time gets finished. Each finished section raises the middle number: the Quad is 0.1.0, the Lake Area is 0.2.0, and so on.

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
| 0.1.0 | **The Quad** | 26 | The Quad Tunnel. (The outsides of all 26 buildings and Kissing Rock are done.) | The first quest: open the way into the tunnels under the Quad |
| 0.2.0 | **The Lake Area** | 22 | Newman Lake's bank and paths, Greek Row, Hartman Hall | Swimming, fishing, and geese that hold a grudge |
| 0.3.0 | **Bridgeforth Stadium** | 6 | The locker rooms and press box, Godwin Hall. (Gates, concourse and upper deck are done) | An arena for the first big fight |
| 0.4.0 | **Warner Commons** | 10 | Insides for D-Hall and the Union, and the low terrace that joins Warren and Taylor Halls. (All 10 exteriors are done, and both decks are open) | A market hub: food that restores hearts, and side quests |
| 0.5.0 | **The Village** | 11 | One Village hall inside and out, then reuse it for the matching ones | Hide and seek across the look-alike halls |
| 0.6.0 | **Hillside** | 3 | The slope, stairs and rain garden | A glider course down the hill |
| 0.7.0 | **Convocation and UREC** | 4 | UREC's lobby and climbing wall, Duke Dog Alley's murals, the turf fields. (Both entrances are done) | Climbing practice, and a second glider course |
| 0.8.0 | **East Campus** | 7 | King Hall, the EnGeo building, Rose Library | Puzzle rooms run on code, circuits and light |
| 0.9.0 | **Skyline** | 6 | E-Hall, the Atlantic Union Bank Center, Spirit Rock | Paint Spirit Rock and keep your design |
| 0.10.0 | **The Arboretum** | 1 | Real trail woods, the pond, wildflowers | Bow and arrow targets, plant and bird spotting |
| 0.11.0 | **Grace Street** | 15 | Hotel Madison. (The outsides of the Forbes Center and the Student Success Center, the three decks and the tunnel under Main Street are done) | A theater quest at Forbes |
| 0.12.0 | **West Campus** | 10 | Memorial Hall, Veterans Memorial Park | Home run contest |
| 0.13.0 | **University Park** | 0 | The disc golf course, the field house, Sentara Park's stands | Disc golf with a bow |
| 1.0.0 | **The full game** | | A story that ties the sections together | |

Quests and ideas are suggestions. Swap them freely.

## Small steps before 0.1.0

- **0.0.4: Bow and sword.** Done. Targets and straw dummies stand in for enemies. Anything added to the list in `js/yard.js` can be shot, cut and locked on to.
- **0.0.5: Shmosby.** Done. A bronze statue outside the stadium.
- **0.0.6: Photo fixes.** Done. The Carrier Drive bridge, Warner Commons, Holland Yates Hall, the Village's main walk, sand volleyball courts, and the stairs by the train tracks.
- **0.0.7: Quad exteriors.** Done. Real shapes, materials, windows, porches, steps and roofs for all 26 buildings.
- **0.0.8: Decks, tunnel and park.** Done. Seven parking decks you can walk through, the tunnel under South Main Street, new outsides for the Forbes Center, the Student Success Center and the last of Warner Commons, Kids Castle in Purcell Park, Kissing Rock, and no grass on the paths.
- **0.0.9: Lake crossings and the Quad's details.** Done. The Newman Lake footbridge and road, the maple by Kissing Rock, the brick court with its seal, and porches you can walk end to end.
- **0.0.10: The Lake Area's halls.** Done. Hartman Hall from photos, with its grounds, and true shapes and materials for Showker, Eagle, Shorts, Sonner, Lakeview, the Tree Houses and Greek Row.
- **0.0.11: Movement.** Stamina for running, climbing and gliding. Climbing walls and trees. Swimming.
- **0.0.12: Finding your way without sight.** Follow a path automatically to any place, with sound cues for paths, walls and doors.
- **0.0.13: Saving.** Keep Bowers's place, the time and what he has found.

## Guesses to check

These came from my reading of the map, not from a survey. Someone who walks campus every day will spot what's wrong.

- [ ] **Heights and wings.** Floor counts for many residence halls come from JMU Residence Life. The rest, and where wings and towers sit, are read by eye from JMU's campus map. Expect a floor or a few metres of error.
- [ ] **Carrier Library's east side** isn't in the open map data, so its outline is traced by eye from JMU's map. **Hartman Hall** isn't either: its outline is traced from an aerial photo, good to a metre or two.
- [ ] **The Lake Area's halls.** Only Hartman's front and east end, Showker's street sides, Eagle's south side and Sonner's front were seen up close. Hartman's lake side follows an architect's picture from 2017. Each house on Greek Row is worked out from its outline by one rule, so its windows, doors and chimneys are in likely spots, not exact ones.
- [ ] **Stadium, UREC and tunnel.** Their layout follows photos and maps, but the heights and small measurements are by eye.
- [ ] **Wall and roof colors.** Bluestone, brick, buff and tile are matched by type. The Quad, Warner Commons, Holland Yates Hall, the Student Success Center, the Forbes Center, UREC and the stadium are checked against photos. The rest are not.
- [ ] **Carrier Drive bridge.** Its length, width, two spans and pier follow the National Bridge Inventory and aerial photos. The lamps, fence, beams and slopes are by eye.
- [ ] **D-Hall's far side.** Only the front that faces the train tracks follows a photo.
- [ ] **Newman Lake's crossings.** Shapes and places come from an aerial photo. There were no photos from the ground, so the rails, the deck boards and the wall's stone are by eye.
- [ ] **The seal.** The medallion in the brick court is this game's own design, not the university's seal.
- [ ] **Inside the parking decks.** The outsides, floor heights and ways in follow photos and the map. The single ramp up the middle, the columns and the stalls are made up, so every deck works the same way.
- [ ] **Backs of the newer halls.** Which side of Grafton-Stovall Theatre has the lobby is a guess. So are the back walls of the Forbes Center and the Student Success Center, and the rooms' windows on both.
- [ ] **Purcell Park.** Kids Castle follows photos of the new one, but its walkways are simpler than the real ones. The houses on Monument Avenue have the right places and made-up colors.
- [ ] **Backs of the Quad's halls.** The fronts follow photos, most of them from 2013 to 2019. Few photos show the backs, so their windows repeat the front's pattern. Porch sizes, step counts and chimney spots are by eye. The front doors of Hoffman, Johnston, Frye and Harrison Hall Annex are guesses.
- [ ] **Sand courts.** The ones at Shorts Hall and Shenandoah Hall come from an aerial photo, so check that they are still there.
- [ ] **Front doors.** The game puts each one on the wall nearest a path. Some will be on the wrong side.
- [ ] **Trees.** Some woods are mapped or outlined by eye. The rest are scattered by rule. JMU has a [tree inventory](https://www.jmu.edu/facmgt/gis/maps-data.shtml) that could place them properly.
- [ ] **Lamps, benches and bike racks.** Some are mapped. The rest are spaced along paths by rule.
- [ ] **JMU buildings off this map,** such as those on University Boulevard and Technology Drive, aren't here.

## Things to know before building more

- **Statues, logos and the Duke Dog.** Big Jimmy and Little Jimmy are our own bronze figures at the real sizes and spots, not copies of Lee Leuning's sculptures. Where the Duke Dog statue stands outside the stadium, the game has Shmosby, a life-size bronze of the author's own dog. The Warren Hall spot still has a plain marker stone. Check JMU's rules for its name, logos and mascot before adding any likeness, above all if the game will be shared widely.
- **Speed.** A view draws up to about 2.9 million triangles on a computer and 1.8 million on a phone, counting shadows. Insides should load only when a door opens.
- **Fixing the map helps everyone.** Corrections made on [OpenStreetMap](https://www.openstreetmap.org/) reach the game the next time the source data is refreshed.
