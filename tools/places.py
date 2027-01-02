"""What we know about campus that the open map data doesn't say.

Names and landmarks come from JMU's own campus map (map.jmu.edu, read December 29, 2026).
Heights, wall materials and roofs are first guesses. Fix them here, then run build_world.py again.
"""

# Older names in OpenStreetMap -> what JMU's map calls the building now.
RENAME = {
    'Tequila Taco Bar': 'Taaza 2.0',
    'Spotswood Hall': 'Alger Hall', 'Johnson Hall': 'Johnston Hall', 'Hillcrest House': 'Hillcrest Hall', 'Madison Hall': 'Holland Yates Hall',
    'EnGeo': 'Engineering/Geosciences Building', 'PhysChem': 'Physics/Chemistry Building', 'Bioscience': 'Bioscience Building',
    'UREC': 'University Recreation Center (UREC)', 'East Campus Dining': 'East Campus Dining Hall (E-Hall)', 'JMU Convocation Center': 'Convocation Center',
    'Huffman Hall / Office of Residence Life James Madison University': 'Huffman Hall', 'Grace Street Apartments': 'Apartments on Grace',
    'Memorial Hall Art Complex': 'Memorial Hall Arts Complex', 'JMU Bookstore': 'Bookstore', 'Wine-Price Hall': 'Wine-Price Building',
    'Health and Behavioral Studies Building': 'Health and Behavioral Studies', 'Festival Conference and Student Center': 'Festival Conference and Student Center',
}
# Buildings the map data leaves unnamed or names differently, by id.
NAME_BY_ID = {458522637: 'Cedar House', 995415109: 'Magnolia House', 995415110: 'Oak House', 995415108: 'Dogwood House'}

# name: (levels, wall style, roof style). Styles are drawn by js/buildings.js.
STONE, BRICK, DARK, TAN, PALE, DECK, STAND = 'stone', 'brick', 'dark', 'tan', 'pale', 'deck', 'stand'
TILE, SLATE, BROWN, FLAT = 'tile', 'slate', 'brown', 'flat'

# section: (short description, {building: look})
SECTIONS = {
    # The Quad's real shapes and materials are in QUADS in massing.py.
    'The Quad': ('Bluestone halls with red tile roofs around the oldest lawn on campus.', {
        'Wilson Hall': (3, STONE, TILE), 'Harrison Hall': (2, STONE, TILE), 'Harrison Hall Annex': (3, STONE, TILE), 'Harper Allen-Lee Hall': (2, STONE, TILE), 'Wampler Hall': (3, STONE, TILE),
        'Converse Hall': (3, STONE, TILE), 'Gifford Hall': (3, STONE, TILE), 'Logan Hall': (3, STONE, TILE), 'Wayland Hall': (3, STONE, TILE), 'Hoffman Hall': (3, STONE, FLAT),
        'Roop Hall': (3, PALE, FLAT), 'Varner House': (2, STONE, TILE), 'Moody Hall': (2, STONE, TILE), 'Gabbin Hall': (2, STONE, TILE), 'Keezell Hall': (2, STONE, TILE), 'Alger Hall': (2, STONE, TILE),
        'Sheldon Hall': (2, STONE, TILE), 'Johnston Hall': (2, STONE, TILE), 'Cleveland Hall': (3, STONE, TILE), 'Alumnae Hall': (2, STONE, TILE), 'Darcus Johnson Hall': (2, STONE, TILE),
        'Burruss Hall': (3, PALE, TILE), 'Music Building': (3, STONE, TILE), 'Miller Hall': (3, PALE, FLAT), 'Frye Building': (2, PALE, FLAT), 'Carrier Library': (2, STONE, TILE)}),
    'Warner Commons': ('The Union, D-Hall and the steps between the Quad and the train tracks.', {
        'Hillcrest Hall': (2, STONE, TILE), 'D-Hall': (3, BRICK, TILE), 'Dukes Dining': (2, BRICK, FLAT), 'Grafton-Stovall Theatre': (2, BRICK, FLAT), 'Taylor Hall': (4, BRICK, FLAT), 'Warren Hall': (5, BRICK, FLAT),
        'Mr. Chips': (1, BRICK, FLAT), 'Grace Street Parking Deck': (5, DECK, FLAT), 'Cantrell Avenue Parking Deck': (4, DECK, FLAT), 'Wine-Price Building': (3, BRICK, FLAT)}),
    'Grace Street': ('Arts, health and student services on the north side of campus.', {
        'Duke Hall': (3, BRICK, FLAT), 'Forbes Center for the Performing Arts': (3, TAN, TILE), 'Holland Yates Hall': (4, BRICK, TILE), 'Student Success Center': (5, BRICK, FLAT), 'Health and Behavioral Studies': (4, BRICK, FLAT),
        'Hotel Madison': (7, BRICK, FLAT), 'Mason Street Parking Deck': (5, DECK, FLAT), 'Anthony Seeger Hall': (2, BRICK, FLAT), 'University Services Building': (2, BRICK, FLAT), 'University Services Building Annex': (1, BRICK, FLAT),
        'Apartments on Grace': (5, BRICK, FLAT), 'Warsaw Avenue Parking Deck': (6, DECK, FLAT), 'Chesapeake Avenue Deck': (6, DECK, FLAT), 'Studio Center': (2, BRICK, FLAT), 'Artworks Gallery': (2, BRICK, FLAT), 'Grace Street Modular': (1, TAN, FLAT)}),
    'West Campus': ('Memorial Hall, Veterans Memorial Park and the buildings west of South Main Street.', {
        'Memorial Hall': (3, BRICK, FLAT), 'Memorial Hall Arts Complex': (1, BRICK, FLAT), 'Massanutten Hall': (3, BRICK, FLAT), 'Foundation Hall': (4, BRICK, TILE), 'Services Annex': (1, TAN, FLAT),
        'JMAC 1': (1, BRICK, FLAT), 'JMAC 2': (1, BRICK, SLATE), 'JMAC 4': (1, BRICK, SLATE), 'JMAC 5': (1, BRICK, SLATE), '1077 South Main': (1, BRICK, SLATE), 'Campus Catholic Ministries': (2, BRICK, SLATE)}),
    'Hillside': ('Three halls on the slope above the train tracks.', {
        'Bell Hall': (4, TAN, BROWN), 'Hillside Hall': (4, TAN, BROWN), 'McGraw-Long Hall': (4, TAN, BROWN)}),
    'Bridgeforth Stadium': ('The football bowl, Godwin Hall and the bookstore.', {
        'Bridgeforth Stadium': (4, STAND, FLAT), 'Student Stands': (3, STAND, FLAT), 'Champions Drive Parking Deck': (6, DECK, FLAT), 'Godwin Hall': (3, BRICK, FLAT), 'Bookstore': (2, BRICK, FLAT), 'Power Plant': (2, BRICK, FLAT)}),
    'The Lake Area': ('Newman Lake, with Greek Row and the Tree Houses along its bank.', {
        'Shorts Hall': (3, BRICK, FLAT), 'Eagle Hall': (8, BRICK, FLAT), 'Showker Hall': (4, BRICK, FLAT), 'Lakeview Hall': (2, TAN, SLATE), 'Sonner Admissions Hall': (2, BRICK, SLATE),
        'Cedar House': (3, BRICK, SLATE), 'Dogwood House': (3, BRICK, SLATE), 'Magnolia House': (3, BRICK, SLATE), 'Oak House': (3, BRICK, SLATE),
        'Alpha Sigma Tau': (3, BRICK, SLATE), 'Sigma Kappa': (3, BRICK, SLATE), 'Tri-Delta': (3, BRICK, SLATE), 'Delta Gamma': (3, BRICK, SLATE), 'Kappa Alpha Theta': (3, BRICK, SLATE), 'Alpha Sigma Alpha': (3, BRICK, SLATE),
        'Zeta Tau Alpha': (3, BRICK, SLATE), 'Tri-Sigma': (3, BRICK, SLATE), 'Alpha Phi': (3, BRICK, SLATE), 'Phi Mu': (3, BRICK, SLATE), 'Phi Sigma Sigma': (3, BRICK, SLATE), 'Alpha Delta Pi': (3, BRICK, SLATE)}),
    'The Village': ('Brick halls built in fours around small courtyards, joined by one long walk.', {
        'Frederikson Hall': (3, DARK, BROWN), 'Hanson Hall': (3, DARK, BROWN), 'Chappelear Hall': (3, DARK, BROWN), 'Weaver Hall': (3, DARK, BROWN), 'White Hall': (3, DARK, BROWN), 'Huffman Hall': (3, DARK, BROWN),
        'Dingledine Hall': (3, DARK, BROWN), 'Garber Hall': (3, DARK, BROWN), 'Potomac Hall': (6, BRICK, FLAT), 'The Hub': (2, TAN, FLAT), 'Cardinal House': (1, BRICK, SLATE)}),
    'Convocation and UREC': ('The recreation center, the Convocation Center and Paul Jennings Hall, across I-81.', {
        'University Recreation Center (UREC)': (3, PALE, SLATE), 'Convocation Center': (4, BRICK, FLAT), 'Paul Jennings Hall': (5, BRICK, FLAT), 'East Campus Power Plant': (2, PALE, FLAT)}),
    'Skyline': ('Residence halls, E-Hall and the Atlantic Union Bank Center.', {
        'Chandler Hall': (5, PALE, FLAT), 'Chesapeake Hall': (5, PALE, FLAT), 'Shenandoah Hall': (5, PALE, FLAT), 'East Campus Dining Hall (E-Hall)': (2, PALE, FLAT), 'Atlantic Union Bank Center': (5, BRICK, FLAT), 'Ballard Parking Deck': (5, DECK, FLAT)}),
    'East Campus': ('Science, engineering, Rose Library and Festival, on the hill.', {
        'King Hall': (4, PALE, FLAT), 'Engineering/Geosciences Building': (4, PALE, FLAT), 'Physics/Chemistry Building': (4, PALE, FLAT), 'Bioscience Building': (4, PALE, FLAT), 'Rose Library': (5, PALE, FLAT),
        'Festival Conference and Student Center': (2, PALE, SLATE), 'Leeolou Alumni Center': (2, PALE, SLATE)}),
    'The Arboretum': ('The Edith J. Carrier Arboretum: woodland trails and a pond.', {'Edith J. Carrier Arboretum Visitor Center': (1, TAN, BROWN)}),
    'University Park': ('Sports fields and trails off Port Republic Road.', {}),
}
# Open places, so the game can say where you are when no hall is near: section -> [(x, z, radius)].
GROUNDS = {'The Quad': [(-520, -525, 150)], 'The Lake Area': [(-560, 90, 140), (-565, 220, 110)], 'The Arboretum': [(560, 590, 210), (700, 700, 170), (300, 560, 150)], 'University Park': [(120, 1290, 260), (420, 960, 200), (0, 1560, 200)],
           'Bridgeforth Stadium': [(-388, -110, 90)], 'The Village': [(280, -200, 110), (420, -230, 120)], 'West Campus': [(-770, -1340, 190)], 'East Campus': [(520, 140, 130), (1070, 60, 100)], 'Hillside': [(30, -380, 110)], 'Convocation and UREC': [(150, 270, 100)], 'Skyline': [(1010, 350, 110)]}

# Landmarks from JMU's map: name, latitude, longitude, how to draw it, what the sign says.
HIDDEN = {'Shmosby'}      # not on the map or in any list: people find him by walking there
LANDMARKS = [
    ('Practice Yard', 38.43886, -78.87436, 'yard', 'Four targets for the bow and three straw dummies for the sword. Step up to the rack to fill your quiver.'),
    ('Duke Dog Alley', 38.43425, -78.86921, 'tunnel', 'The walking tunnel under Interstate 81. It began as a storm drain, so it can flood in heavy rain.'),
    ('Kissing Rock', 38.438787, -78.873734, 'rock', 'A big outcrop of limestone, uncovered when the Quad was being leveled in the early 1920s and left where it lay.'),
    ('Centennial Fountain', 38.43909, -78.87257, 'fountain', 'The fountain between Wilson Hall and Carrier Library.'),
    ('Alma Mater Seal', 38.439562, -78.875351, 'seal', 'The round brick court between the Quad and the tunnel to Forbes, with the seal in the middle. The medallion here is this game\'s own design.'),
    ('Little Jimmy', 38.4372, -78.87462, 'jimmy', 'A life-size James Madison in bronze, 5 feet 4 inches tall. Students dress him up for holidays.'),
    ('Big Jimmy', 38.434097, -78.863724, 'bigjimmy', 'A bronze James Madison about 10 feet tall, among the flagpoles in front of King Hall. He arrived for the university\'s 100th birthday in 2008.'),
    ('Shmosby', 38.4437323, -78.8679557, 'dog', 'You found Shmosby! He is a 14-pound Jack Russell and Chihuahua mix, in bronze at life size. He keeps watch over his own back yard, behind the house with the star on Mason Street.', 1.135),
    ('Stadium Bulldog', 38.43434, -78.87267, 'bulldog', 'A bronze bulldog more than 10 feet long, standing guard outside the stadium. The sculpture is this game\'s own design.', 0.21),
    ('Warren Hall Duke Dog', 38.43783, -78.87074, 'marker', 'Another Duke Dog, outside the Union.'),
    ('Spirit Rock', 38.43293, -78.86112, 'spirit', 'Student groups paint this rock again and again.'),
    ('JMU Letters', 38.437623, -78.870065, 'letters', 'Three purple letters taller than Bowers, with gold sides, on the lawn in front of the Union. They went up in 2018, and everyone stops here for a picture.', 0.125),
    ('Astronomy Park', 38.43301, -78.86228, 'marker', 'Open lawn for looking at the night sky.'),
    ('Kids Castle', 38.428736, -78.881011, 'castle', 'The timber playground in Purcell Park. Go through the gate, up the steps, and round the walkways to the tower.'),
    ('Newman Lake', 38.43353, -78.87470, 'marker', 'The lake at the foot of Greek Row.'),
    ('Duke Sculpture Garden', 38.440502, -78.8741556, 'cubes', 'An even cube of open bronze chambers, three wide, three deep and three high, on the lawn side of Duke Hall. Walk right through it. The lights come on at 5 in the evening and go off at sunrise. The sculpture is this game\'s own design.', 0.67),
    ('Sibert Creek Rain Garden', 38.43809, -78.86724, 'marker', 'A garden that soaks up storm water below Hillside.'),
    ('Arboretum trails', 38.42927, -78.86214, 'marker', 'Paths through the oak and hickory woods start here.'),
    ('University Park', 38.42341, -78.86716, 'marker', 'Fields, courts and trails.'),
    ('University Park Disc Golf', 38.4250207, -78.8637069, 'golf', 'Nine holes through the woods, and two baskets on every hole: A is near and B is far. The first tee is right here. Walk up to it to play.'),
    ('Sentara Park', 38.42133, -78.86703, 'marker', 'The track and field and soccer stadium.'),
    ('Field Hockey Complex', 38.43378, -78.85660, 'marker', 'Field hockey inside a running track.'),
    ('Village Sand Volleyball Court', 38.435665, -78.868989, 'marker', 'A sand court near Frederikson Hall and the basketball court.'),
    ('Lake Sand Volleyball Court', 38.433588, -78.873647, 'marker', 'A sand court on the lawn beside Shorts Hall and Hartman Hall.'),
    ('Skyline Sand Volleyball Court', 38.430745, -78.862182, 'marker', 'A sand court at the edge of the trees below Shenandoah Hall.'),
    ('Hillside Tennis Courts', 38.4376, -78.86822, 'marker', 'Six courts beside the train tracks.'),
    ('Mauck Stadium', 38.43662, -78.86600, 'marker', 'Long Field, with its bleachers behind home plate.'),
    ('UREC Turf', 38.43177, -78.86740, 'marker', 'Two lit turf fields beside Paul Jennings Hall.'),
    ('John Carr Field', 38.431, -78.85700, 'marker', 'Recreation fields behind the arena.'),
    ('Eagle Field', 38.44650, -78.87722, 'marker', 'Baseball at Veterans Memorial Park.'),
    ('Plecker Athletic Performance Center', 38.43440, -78.87271, 'marker', 'The curved building at the south end of the stadium.'),
    ('Arboretum Pond', 38.42895, -78.86160, 'marker', 'A quiet pond at the bottom of the woods.'),
    ('Veterans Memorial Park', 38.44608, -78.87765, 'marker', 'The baseball and softball stadiums.'),
]
