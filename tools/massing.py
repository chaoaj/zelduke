"""The shape of each JMU building above the ground: which parts are taller, and what sits on the roof.

Outlines come from OpenStreetMap. The rest was read off JMU's campus map (map.jmu.edu) by eye, with a metre grid laid over it.
Floors for residence halls come from JMU Residence Life. Everything is in metres.

That map looks down at an angle: something h metres up is drawn 0.75 * h metres too far north. Points in ADD and EXTRA are the
corners of a ROOF as drawn there, and build_world.py slides them back south. Points in CUT are on the ground, so they need no change.
"""
import math
from places import STONE, BRICK, DARK, TAN, PALE, DECK, TILE, SLATE, BROWN, FLAT
GLASS, METAL, BUFF, WHITE = 'glass', 'metal', 'buff', 'white'                    # more walls
BLUE, TEAL, GREY, LIGHT = 'blue', 'teal', 'grey', 'light'                          # more roofs
HIP, GABLE, LEVEL = 'hip', 'gable', 'level'                                        # roof shapes. LEVEL is flat, with a low wall around it

# name: (floors, metres to the eaves, wall, roof colour, roof shape)
BASE = {
    # Warner Commons
    'D-Hall': (3, 13, STONE, FLAT, LEVEL), 'Dukes Dining': (3, 12.6, 'bronzeglass', LIGHT, LEVEL), 'Grafton-Stovall Theatre': (2, 10, BRICK, SLATE, LEVEL), 'Taylor Hall': (4, 15, BRICK, SLATE, HIP), 'Warren Hall': (3, 12, BRICK, TEAL, HIP),
    'Mr. Chips': (1, 4.5, BRICK, BROWN, GABLE), 'Grace Street Parking Deck': (8, 25, 'greydeck', FLAT, LEVEL), 'Cantrell Avenue Parking Deck': (3, 9, 'brickdeck', FLAT, LEVEL), 'Wine-Price Building': (4, 14, BRICK, FLAT, LEVEL),
    # Grace Street
    'Duke Hall': (3, 12, STONE, FLAT, LEVEL), 'Forbes Center for the Performing Arts': (2, 11, STONE, FLAT, LEVEL), 'Holland Yates Hall': (2, 8, BRICK, FLAT, LEVEL), 'Student Success Center': (5, 23, BRICK, FLAT, LEVEL), 'Health and Behavioral Studies': (6, 25, WHITE, FLAT, LEVEL),
    'Hotel Madison': (8, 29, PALE, FLAT, LEVEL), 'Mason Street Parking Deck': (4, 13, DECK, FLAT, LEVEL), 'Anthony Seeger Hall': (1, 3.4, BRICK, FLAT, LEVEL), 'University Services Building': (2, 9, BRICK, FLAT, LEVEL), 'Apartments on Grace': (4, 13, BRICK, GREY, HIP),
    'Warsaw Avenue Parking Deck': (6, 19, DECK, FLAT, LEVEL), 'Chesapeake Avenue Deck': (6, 19, DECK, FLAT, LEVEL),
    # West Campus
    'Memorial Hall': (2, 10, BUFF, FLAT, LEVEL), 'Memorial Hall Arts Complex': (1, 3.9, METAL, 'white', GABLE), 'Massanutten Hall': (3, 11, BRICK, FLAT, LEVEL), 'Foundation Hall': (5, 18, BRICK, LIGHT, LEVEL), 'Harrisonburg Army National Guard': (1, 7, BRICK, FLAT, LEVEL),
    # Stadium
    'Champions Drive Parking Deck': (6, 19, DECK, FLAT, LEVEL), 'Godwin Hall': (3, 12, BRICK, FLAT, LEVEL), 'Bookstore': (2, 7, BRICK, SLATE, HIP), 'Power Plant': (2, 8, BRICK, TILE, HIP),
    # Lake
    'Shorts Hall': (5, 15.5, BRICK, FLAT, LEVEL), 'Eagle Hall': (8, 25, BRICK, FLAT, LEVEL), 'Showker Hall': (5, 20, BRICK, LIGHT, LEVEL), 'Lakeview Hall': (2, 8, BRICK, FLAT, LEVEL), 'Sonner Admissions Hall': (2, 9, STONE, BROWN, HIP),
    # Village and Hillside
    'Potomac Hall': (5, 16.5, BRICK, SLATE, HIP), 'The Hub': (2, 10, METAL, LIGHT, HIP), 'Cardinal House': (1, 2.9, BRICK, SLATE, GABLE),
    # Across I-81
    'University Recreation Center (UREC)': (2, 11, TAN, FLAT, LEVEL), 'Convocation Center': (1, 6.6, PALE, FLAT, LEVEL), 'Paul Jennings Hall': (5, 17, TAN, LIGHT, LEVEL), 'East Campus Power Plant': (2, 9, PALE, FLAT, LEVEL),
    'Chandler Hall': (5, 16.5, PALE, FLAT, LEVEL), 'Chesapeake Hall': (5, 16.5, PALE, FLAT, LEVEL), 'Shenandoah Hall': (6, 19, PALE, FLAT, LEVEL), 'East Campus Dining Hall (E-Hall)': (2, 11, PALE, FLAT, LEVEL), 'Atlantic Union Bank Center': (2, 9.5, TAN, LIGHT, LEVEL),
    'King Hall': (4, 17, PALE, FLAT, LEVEL), 'Engineering/Geosciences Building': (5, 21, PALE, FLAT, LEVEL), 'Physics/Chemistry Building': (5, 21, PALE, FLAT, LEVEL), 'Bioscience Building': (5, 20, PALE, FLAT, LEVEL), 'Rose Library': (2, 11, GLASS, GREY, LEVEL),
    'Festival Conference and Student Center': (2, 9, PALE, FLAT, LEVEL), 'Leeolou Alumni Center': (2, 9, PALE, FLAT, LEVEL),
    'Miller Hall': (3, 13, STONE, FLAT, LEVEL), 'Carrier Library': (4, 15, STONE, FLAT, LEVEL),
}

# Parts of an outline that differ from the rest. Points on the ground: (corners, floors, metres, wall, roof, shape)
def plant(a0, a1, b0, b1): return [(round(411.7 + a * .642 - b * .767, 1), round(242 + a * .767 + b * .642, 1)) for a, b in ((a0, b0), (a1, b0), (a1, b1), (a0, b1))]      # the steam plant on Driver Drive, along its north-east wall and back from it
CUT = {
    'East Campus Power Plant': [(plant(22, 38, 9, 62), 3, 13.5, PALE, FLAT, LEVEL), (plant(-2, 38, -2, 20.5), 2, 9, PALE, WHITE, LEVEL), (plant(38, 72, -2, 9.6), 1, 3.4, METAL, FLAT, LEVEL), (plant(-2, 22, 20.5, 64), 1, 4.2, PALE, FLAT, LEVEL)],
    'Anthony Seeger Hall': [([(-593, -788), (-578.3, -800), (-555, -783), (-566, -762), (-571.6, -764)], 2, 6.6, BRICK, FLAT, LEVEL), ([(-642.2, -835), (-621, -820), (-648, -780), (-672, -795)], 2, 6.6, BRICK, FLAT, LEVEL)],
    'Duke Hall': [([(-452.5, -674), (-416.7, -716), (-399.4, -702.6), (-435.2, -660)], 3, 12.5, STONE, TILE, HIP)],
    'Miller Hall': [([(-434, -622), (-421, -643), (-372, -610), (-409, -600)], 2, 8, STONE, FLAT, LEVEL)],
    'Carrier Library': [([(-361, -509), (-329, -542), (-301, -516), (-328, -485)], 3, 12.5, STONE, TILE, HIP)],
    'Hotel Madison': [([(-427, -852), (-389, -894), (-347, -855), (-388, -810), (-403, -834)], 2, 10, BRICK, FLAT, LEVEL)],
    'Memorial Hall': [([(-974, -1212), (-945, -1230), (-911, -1192), (-945, -1166)], 2, 11, BUFF, FLAT, LEVEL), ([(-905, -1118), (-800, -1180), (-812, -1202), (-846, -1181), (-868, -1217), (-886, -1206), (-868, -1172), (-912, -1145)], 3, 14, BUFF, FLAT, LEVEL)],
    'Showker Hall': [([(-374, 20), (-318, 20), (-318, 90), (-350, 90), (-374, 62)], 2, 11, BRICK, LIGHT, LEVEL)],
    'Paul Jennings Hall': [([(179, 390), (198, 383), (199, 404), (180, 408)], 2, 8, TAN, LIGHT, LEVEL)],
    'Chandler Hall': [([(681.5, 205), (723, 205), (723, 231), (681.5, 231)], 2, 7, PALE, FLAT, LEVEL)],
    'Chesapeake Hall': [([(578.4, 239), (618, 217.6), (620, 228), (609, 246), (595, 249), (588, 236)], 2, 7, PALE, FLAT, LEVEL)],
    'Shenandoah Hall': [([(518, 286.7), (524, 306), (517, 322), (499, 330), (492, 324), (500, 304), (502.5, 296.6), (513, 282.7)], 2, 7, PALE, FLAT, LEVEL)],
    'East Campus Dining Hall (E-Hall)': [([(585, 358.5), (613.6, 338), (623, 374), (608, 388)], 1, 7, PALE, FLAT, LEVEL)],
    'Atlantic Union Bank Center': [([(786, 459), (840, 426), (845, 471), (816, 494)], 2, 8.5, TAN, LIGHT, LEVEL)],
    'Engineering/Geosciences Building': [([(557, 39), (591, 22), (589, 61), (569, 67)], 2, 13, PALE, LIGHT, LEVEL), ([(480, 3), (509, 3), (509, 20), (480, 20)], 2, 9, PALE, FLAT, LEVEL)],
    'Bioscience Building': [([(681, 89), (705, 80.5), (724, 81), (717, 109), (693, 108), (686, 97)], 1, 6, GLASS, SLATE, LEVEL)],
    'Rose Library': [([(869, -2), (919.5, -2), (919.5, 31), (869, 31)], 5, 21, BRICK, FLAT, LEVEL)],
}

# Front doors that photos put somewhere else than the wall nearest a path: (x, z, which way it faces)
DOORS = {'Atlantic Union Bank Center': (815.9, 355.2, .880, -.474), 'Power Plant': (-475.95, -240.6, -1, .045), 'Anthony Seeger Hall': (-573.0, -761.8, .83, .56), 'The Hub': (187.1, -313.2, -.97, .24), 'Cardinal House': (506.0, -368.6, .699, .714), 'Memorial Hall Arts Complex': (-848.9, -1368.0, .82, .57)}

# Things standing on, or higher than, the main roof. Roof corners as drawn: (corners, bottom, top, wall, roof, shape)
def ring(x, z, rx, rz=None, n=20, turn=0):
    import math
    rz = rz or rx; c, s = math.cos(turn), math.sin(turn); return [(round(x + rx * math.cos(a) * c - rz * math.sin(a) * s, 2), round(z + rx * math.cos(a) * s + rz * math.sin(a) * c, 2)) for a in (k / n * 2 * math.pi for k in range(n))]
def box(x, z, w, d=None, turn=0.0): return ring_box(x, z, w / 2, (d or w) / 2, turn)
def ring_box(x, z, a, b, turn):
    import math
    c, s = math.cos(turn), math.sin(turn); return [(round(x + p * c - q * s, 2), round(z + p * s + q * c, 2)) for p, q in ((-a, -b), (a, -b), (a, b), (-a, b))]
QUAD = 0.88                                                                         # the angle Grace Street runs at, in radians

ADD = {
    'Dukes Dining': [([(-232, -472), (-213, -494), (-199, -481), (-217, -458)], 12, 15.4, 'metal', LIGHT, LEVEL)],
    'Grace Street Parking Deck': [(box(-146.8, -549.5, 7, 7, 0.76), 0, 27.5, DARK, FLAT, LEVEL)],
    'Health and Behavioral Studies': [([(-196, -704), (-178, -720), (-160, -702), (-178, -686)], 25, 29, WHITE, FLAT, LEVEL)],
    'Holland Yates Hall': [([(-314, -732), (-311.5, -735), (-267, -697), (-269.5, -694)], 5.4, 9.2, GLASS, FLAT, LEVEL)],
    'Mason Street Parking Deck': [(box(-325, -841, 9, 9, QUAD), 0, 17, WHITE, TILE, HIP), (box(-364, -794, 9, 9, QUAD), 0, 17, WHITE, TILE, HIP), (box(-252, -778, 9, 9, QUAD), 0, 17, WHITE, TILE, HIP), (box(-291, -733, 9, 9, QUAD), 0, 17, WHITE, TILE, HIP)],
    'Hotel Madison': [(box(-460, -829, 9, 9, QUAD), 0, 31, PALE, TILE, HIP), (box(-433.5, -811, 9, 9, QUAD), 0, 31, PALE, TILE, HIP), (box(-406, -847, 10, 10, QUAD), 0, 31, PALE, TILE, HIP)],
    'Miller Hall': [([(-411, -653), (-406, -659), (-368, -629), (-374, -622)], 13, 15.5, STONE, FLAT, LEVEL)],
    'Memorial Hall': [([(-879, -1269), (-860, -1236), (-887, -1215), (-906, -1249)], 10, 18, WHITE, FLAT, LEVEL), (box(-874, -1181, 3), 14, 23, BUFF, FLAT, LEVEL)],
    'Godwin Hall': [([(-277.4, -156.5), (-259, -161), (-246.5, -110), (-265, -102.5)], 12, 16, BRICK, FLAT, LEVEL)],
    'University Recreation Center (UREC)': [([(57, 75), (121, 53), (134, 90), (70, 112)], 5.8, 9.4, TAN, SLATE, HIP), ([(63, 119), (149, 90), (162, 127), (75, 153)], 5.8, 9.4, TAN, SLATE, HIP), (box(97, 71, 34, 5, -0.33), 9.4, 15.8, GLASS, LIGHT, GABLE), (box(114, 109, 44, 5, -0.33), 9.4, 16.3, GLASS, LIGHT, GABLE), (box(82, 62.5, 7, 7, -0.33), 1, 4, GLASS, LIGHT, HIP)],
    'East Campus Dining Hall (E-Hall)': [(ring(629, 324, 7.5), 0, 16, GLASS, FLAT, LEVEL)],
    'Atlantic Union Bank Center': [([(781, 342.5), (804.4, 343.4), (825.4, 365.7), (826.7, 384), (813.7, 415), (785.8, 435), (748.7, 434.3), (730.7, 413.5), (730, 382.6), (747, 378.6), (776.5, 352.6)], 9.5, 22, WHITE, 'white', LEVEL)],
    'King Hall': [(box(462, -26, 14, 12), 17, 21, PALE, FLAT, LEVEL), (box(462, 17, 12, 18), 17, 20, PALE, FLAT, LEVEL)],
    'Engineering/Geosciences Building': [(box(552, -3, 9, 9), 21, 24, PALE, FLAT, LEVEL), (box(513, 14, 28, 8, 0.07), 21, 24, PALE, FLAT, LEVEL)],
    'Physics/Chemistry Building': [(box(617, -8, 8, 18), 21, 25, METAL, LIGHT, LEVEL), (box(615, 41, 11, 20), 21, 25, METAL, LIGHT, LEVEL)],
    'Bioscience Building': [(box(698, 34, 15, 56, 0.09), 20, 23.5, PALE, FLAT, LEVEL)],
    'Rose Library': [(box(890, -5, 28, 18), 21, 25, METAL, LIGHT, LEVEL)],
    'Festival Conference and Student Center': [([(802, 133), (830, 137), (826, 174), (795, 172)], 9, 15, PALE, FLAT, LEVEL), (ring(757, 151, 14.5), 0, 13.5, PALE, FLAT, LEVEL)],
    'The Hub': [(box(218.5, -358.4, 34, 7.6, -0.24), 0, 4.0, WHITE, FLAT, LEVEL)],
    'Burruss Hall': [(box(-325, -613, 11, 11, QUAD), 0, 14, STONE, FLAT, LEVEL)],
    'Warsaw Avenue Parking Deck': [(box(-745, -701, 8, 8, QUAD), 0, 23, STONE, FLAT, LEVEL), (box(-838, -702, 7, 7, QUAD), 0, 23, STONE, FLAT, LEVEL)],
}

# A big roof set in from the walls: (how far in, bottom, top, wall, roof, shape)
INSET = {'Convocation Center': (9, 6.6, 10.4, BRICK, GREY, HIP)}
# Added blocks that must stay inside the building's outline.
CLIP = ['Health and Behavioral Studies']
# Added blocks whose corners are rounded off, and by how much.
ROUND = {'Atlantic Union Bank Center': 15}

# Whole buildings the map data doesn't have yet. Roof corners as drawn: (name, section, corners, floors, bottom, top, wall, roof, shape)
EXTRA = [
    # The new east side of Carrier Library
    (None, 'Carrier Library', [(-302, -534), (-286, -552), (-252, -524), (-258, -497), (-268, -490), (-292, -524)], 3, 0, 14, GLASS, FLAT, LEVEL),
    (None, 'Carrier Library', [(-286, -552), (-275, -562), (-242, -535), (-252, -524)], 3, 0, 13, STONE, TILE, HIP),
    # The white dome beside Convo lot D, and the big white hall at University Park
    (None, 'Convocation and UREC', [(-187, 107), (-124, 107), (-124, 144), (-187, 144)], 1, 0, 5, METAL, 'white', HIP),
    (None, 'University Park', [(220, 1404), (269.5, 1380), (294, 1417), (245, 1441.5)], 1, 0, 10, METAL, 'white', GABLE),
    (None, 'University Park', ring(36.5, 1398, 7, 7, 8), 1, 0, 3.6, STONE, TEAL, HIP),
    # Press boxes at Veterans Memorial Park
    (None, 'West Campus', [(-791, -1421), (-784, -1424), (-776.5, -1391), (-783, -1390)], 2, 0, 8, BRICK, FLAT, LEVEL),
    (None, 'West Campus', [(-779, -1326), (-772, -1324), (-770, -1297), (-776.5, -1297)], 2, 0, 7, BRICK, FLAT, LEVEL),
    # Sentara Park, the track and field stadium
    (None, 'University Park', [(-97.8, 1534), (-86.4, 1529), (-62.6, 1595), (-72.5, 1599)], 1, 0, 6.6, TAN, FLAT, LEVEL),
    (None, 'University Park', [(-108, 1508), (-98, 1503), (-90.4, 1525), (-100.3, 1529.5)], 1, 0, 3.6, TAN, TEAL, GABLE),
    (None, 'University Park', [(-64, 1607), (-52.4, 1602), (-43, 1622), (-54, 1627)], 1, 0, 3.6, TAN, TEAL, GABLE),
]

# Halls made of gabled blocks. Each block: (x0, x1, z0, z1, floors) in the hall's own directions, about its middle. The ridge runs along z.
GABLES = {
    'Hillside Hall': (86.1, (-41.0, -463.6), TAN, BROWN, [(-7.5, 4.1, -57.5, -28.7, 3), (-12.9, 0.1, -28.7, 12.5, 4), (-7.4, 4.7, 12.5, 56.9, 3), (0.1, 20.6, -6.2, 18.9, 2)]),
    'Bell Hall': (86.0, (72.5, -508.0), TAN, BROWN, [(-13.3, -0.8, -34.2, -0.7, 3), (-6.3, 5.3, -0.7, 38.7, 4), (4.6, 20.4, -11.6, 5.7, 2)]),
    'Power Plant': (-2.6, (-454.5, -246.5), PALE, TILE, [(-21.7, -4.3, -10.3, 10.3, 2), (-4.3, 21.7, -9.0, 9.3, 1.9)]),
    'McGraw-Long Hall': (87.8, (150.1, -487.6), TAN, BROWN, [(-5.7, 5.9, -50.4, -22.9, 3), (-12.9, -0.1, -22.9, 11.1, 4), (-6.2, 6.6, 11.1, 50.7, 3), (4.0, 21.9, -6.5, 17.6, 2)]),
}
# The Village: every hall is a pinwheel of three tall blocks and one low one, so the blocks are worked out from each outline.
PINWHEELS = ['Frederikson Hall', 'Hanson Hall', 'Chappelear Hall', 'Weaver Hall', 'White Hall', 'Huffman Hall', 'Dingledine Hall', 'Garber Hall']

# University Park and other small buildings with no name in the map data: (x, z, floors, metres, wall, roof, shape, name)
SMALL = [(146, 1238, 1, 4.2, STONE, TEAL, HIP, None), (134, 1286, 1, 4, STONE, TEAL, HIP, None), (300, 1353, 1, 4.2, STONE, TEAL, HIP, None), (-200, 1353, 1, 4, STONE, TEAL, HIP, None), (-175, 1340, 1, 4, STONE, TEAL, HIP, None), (-190, 1320, 1, 3.5, STONE, SLATE, HIP, None),
         (-790, -1373, 1, 4, BRICK, FLAT, LEVEL, None), (-772, -1355, 1, 4, BRICK, FLAT, LEVEL, None), (-778, -1336, 1, 4, BRICK, FLAT, LEVEL, None)]

# Bleachers: (corners on the ground, a point on the field they face, height of the front row, height of the back row)
STANDS = [([(-772, -1420), (-756.5, -1450.6), (-749, -1447), (-764, -1412)], (-720, -1420), 0.6, 4.5), ([(-784, -1417), (-772, -1421), (-764, -1412), (-770, -1400), (-776, -1395)], (-735, -1412), 0.8, 6.5), ([(-776, -1395), (-770, -1402), (-732, -1382), (-737, -1373)], (-730, -1425), 0.6, 4.5),
          ([(-771, -1312), (-756, -1343), (-749.5, -1339), (-763.6, -1312)], (-725, -1312), 0.6, 4), ([(-771, -1311), (-763.6, -1311), (-763, -1302), (-770, -1298)], (-730, -1308), 0.6, 4.5), ([(-770, -1297), (-763, -1301), (-734, -1288.6), (-738, -1279)], (-735, -1325), 0.6, 4),
          ([(260, -255.9), (265.3, -267.6), (289.4, -281.2), (291.8, -271.3), (277, -261.4), (272.4, -239.8), (264.7, -238.9)], (320, -220), 0.6, 5), ([(1009.7, -8.5), (1022.9, -3.9), (1014.6, 37.8), (999.8, 30.1)], (1070, 25), 0.8, 7), ([(-86, 1534), (-77, 1530), (-51, 1596), (-61, 1600)], (-20, 1545), 0.8, 5)]

# ---------- BRIDGEFORTH STADIUM ----------
# The layout follows JMU's campus map and its stadium seating map: two decks of seats on the west side with a concourse between them, a bowl end to the north,
# the Plecker building to the south, and Gate A in the open corner between Plecker and the west seats, facing Newman Lake.
# Positions here are (metres south of midfield, metres west of midfield), measured along the field. STADIUM_AXIS is the direction of its sideline.
STADIUM_MID = (-387.8, -110.25); STADIUM_AXIS = (0.24, 0.97)
WEST_FRONT = [(52.5, 31.3), (25, 35.5), (-26.1, 36.5), (-60.5, 31.8), (-66.4, 37.1)]          # the front row of the west seats
NORTH_FRONT = [(-64, -36), (-62.7, 27.4)]
NORTH_WEST_SPLIT = [(-79.7, 38.1), (-70.1, 32.8)]                                             # where the two stands meet
WEST_END = 49                                                                                 # the west seats stop here. South of this is the Gate A plaza
CONCOURSE = 8.0; LOWER = 18; BACK = 28; UPPER = 21.5; SOFFIT = 12.3                             # heights and distances behind the front row
UPPER_STAIRS = [((25, 35.5), (52.5, 31.3), 4, 1), ((-26.1, 36.5), (-60.5, 31.8), 6, 1)]        # along which bit of the front row, how far from its start, which way
GATE_A = {'stairs': (55.3, 7), 'posts': [(78, 46.6), (78, 50), (78, 53.4), (78, 56.8), (78, 60.2)]}
GATE_E = {'hall': (-66, -60), 'stairs': (93.2, 5.5), 'posts': [(-37.6, 98.6), (-41, 98.6), (-44.4, 98.6)]}  # the north stairs, up from the lake path
TOWER = (60.2, 66.7, 60, 70, 23); LOBBY = (60.2, 84, 49, 73, 9)                                 # the stair tower and the glass lobby: west from, west to, south from, south to, height
PRESS_BOX = (75.5, 83, -48, 30, 18, 30)
# The Plecker building. MAIN is the tall brick part, on the ground. The rest of its outline is the low curved front. TOP is as drawn on JMU's map.
PLECKER = [(-414.5, -52), (-402.5, -44.3), (-326.3, -61.4), (-300, -61), (-300, 0), (-414.5, 0)]
PLECKER_MAIN = [(-417, -40.2), (-402.5, -44.3), (-326.3, -61.4), (-327.5, -41), (-414, -24.5)]
PLECKER_TOP = [([(-377.6, -64), (-369, -65.5), (-361, -31), (-369, -28)], 0, 13, GLASS, FLAT, LEVEL)]

# ---------- THE GROUNDS ----------
# Baseball and softball: (home plate, a point down one foul line, a point down the other, metres between bases, dirt radius)
DIAMONDS = [((-757, -1409.9), (-674.7, -1361.7), (-713, -1494), 27.4, 29), ((-756, -1308), (-705.6, -1279), (-731.8, -1358), 18.3, 18.3), ((281.5, -250.6), (380, -282), (309, -167), 27.4, 0)]
CHIMNEYS = [(-143.8, -509.6, 1.3, 30), (-446.6, -262.7, 1.6, 36)]                    # x, z, radius, height
MASTS = [(971.3, -33.2, 42), (-649.7, 219.6, 55)]                                   # lattice towers
TANKS = [(299, 757, 6.3, 13)]                                                       # the water tank in the Arboretum
FLOODS = [(138.1, 227.3, 2.8), (174.3, 332.4, -0.35), (92, 306, 1.2), (226, 262, -1.9)]    # field lights: x, z, which way they face
JETS = [(-566, 216.5)]                                                              # the fountain in Newman Lake
FLAGS = [(-880.8, -1282.2), (-799.5, -1220.4), (420.3, 14.9), (421.3, 17.9), (420.1, 20.7)]
SCOREBOARDS = [((-380.5, -57.5), (-354.4, -62.5), 7, 9), ((-662, -1398), (-656, -1412), 3, 6), ((-691, -1290), (-689, -1300), 3, 5)]      # two ends, bottom, top

# Woods that the map data leaves out or draws as open garden: the Arboretum, the slope by the power plant, and University Park
WOODS = [
    [(89, 554), (243, 530), (398, 510), (453, 548), (484, 604), (558, 604), (626, 595), (639, 530), (608, 462), (682, 474), (731, 524), (707, 567), (756, 629), (824, 715), (837, 819), (472, 819), (466, 771), (435, 746), (250, 819), (231, 783), (89, 703)],
    [(258, 298), (264, 270), (282, 239), (301, 224), (329, 233), (335, 270), (357, 304), (357, 326), (295, 329), (267, 319)],
    [(281, 1156), (309, 1138), (346, 1138), (377, 1205), (383, 1261), (340, 1264), (294, 1242)],
    [(255, 282), (354, 282), (360, 320), (311, 329), (262, 313)],
]

# Open porches with columns and steps. front, back: the two corners at the front of the porch and the two where it meets the hall.
# rise: porch floor above the ground floor. risers: how many steps. The map data draws this porch as part of the building.
PORCH = {'Wilson Hall': {'front': [(-418.1, -440.6), (-429.6, -427.3)], 'back': [(-414.7, -437.7), (-425.9, -424.1)], 'rise': 1.05, 'risers': 11, 'tread': 0.38}}
# The round flower bed that Big Jimmy and the flagpoles stand in: x, z, radius
JIMMY_BED = (419.0, 17.6, 4.0)

# ---------- THE RECREATION CENTER'S FRONT ----------
# From photos on JMU's UREC pages. mid: the middle of the front bay. axis: along the front, heading east. Heights are above the terrace, by eye.
# depth: how far back the low front goes. recess: half the width of the way in, and how far back the doors are. ribbon: where the long bands of windows run.
UREC = {'mid': (75.25, 44.25), 'axis': (0.9367, -0.3502), 'risers': 7, 'ramp': 0.85, 'depth': -26, 'eave': 8.4, 'frieze': 4.4, 'bay': 10.2, 'rear': 5.8, 'recess': (5.6, -3.5), 'ribbon': [(-38.6, -7.1), (7.1, 39.4)]}

# ---------- WARNER COMMONS, UP CLOSE ----------
# From Google Street View (August 2026), JMU's Union pages, ArchDaily and Studio Broad. mid: the middle of the hall, or of its front. axis: along the front.
# half: half its length and half its depth. Heights are above the ground floor, by eye.
BLANK = ['Grafton-Stovall Theatre']                                                 # brick walls with no windows
# The Union's level patio, from JMU's own photos, Street View and an aerial photo of November 2026. y is its height: it is level all the way round Warren Hall, past
# Grafton-Stovall Theatre, and round three sides of Taylor Hall. On the downhill sides it stands on a brick lower floor. 'flat': ground brought level with it. w: Warren
# Hall's own directions, t: Taylor Hall's, g: Grafton-Stovall's. 'south' and 'north' are its open edges, 'edge' closes the outline.
PATIO = {'y': 28.42, 'south': [('w', -23.7, -6.5), ('w', -23.7, 17.6), ('w', -12, 17.6), ('w', 0, 17.6), ('w', 7, 17.5), (-182.2, -380.9), (-178.4, -383.7), (-174.2, -385.9), (-169.4, -387.5), (-164.3, -388.6), (-158.6, -389.3), ('t', -9, 17.9), ('t', -2, 17.8), ('t', 4.5, 17.8), ('t', 4.5, 20.4), ('t', 17.2, 20.4), ('t', 17.2, 10.6)],
         'north': [('t', 14.5, -10.6), ('t', 14.5, -19.6), ('t', 4, -19.6), ('t', -6, -19.6), ('t', -11, -19.4), (-159.4, -427.4), (-163.2, -428.9), ('g', 10.9, -23.6)], 'edge': [('g', 10.9, -1), ('g', -10.9, -1), ('g', -10.9, 3.2), ('w', 22, -17.3), ('w', -23.7, -17.3)],
         'bank': [('w', -21, -25), ('w', 20, -25), ('w', 20, -12), ('w', -21, -12)], 'flat': [[('w', -24, -26), ('w', 22, -26), ('g', -11, 5), ('g', -20, 6), ('g', -20, -9.5), ('g', -10, -9.5), ('g', 9, -9.5), (-172, -424), (-166, -421), (-163.5, -414), (-163, -398), (-167, -394), (-174, -393.5), ('w', 17, 8), ('w', 16, -6), ('w', -20, -8)]], 'ease': 3.4,
         'way in': (-7.6, -.9), 'pergola': (-163.3, -392.9, 4.8), 'beds': [(-20, -9.6), (-3.6, 19.5)],
         'tables': [-17, -12.6, -1, 3.4, 7.8, 12.2], 'chairs': [(-13, -1), (-11.6, -1), (-2, -1), (1.5, -1), (3, -1), (9, -1), (10.4, -1), (-12, 1), (-9, 1), (4, 1), (12, 1)], 'rounds': [(-7, 14.9), (0, 14.9), (9, 15)]}
WARREN = {'mid': (-203.4, -383.6), 'axis': (0.645, -0.764), 'half': (21.0, 14.7), 'core': (16.8, 10.4), 'glass': 5.0, 'top': 11.0, 'towers': [(16.4, 27, -4.9, 4.9, 12.4), (-27, -16.4, -3.9, 3.9, 12.4)], 'door': -6.7}
TAYLOR = {'mid': (-143.3, -408.2), 'axis': (0.996, -0.0885), 'half': (18.2, 10.6), 'crown': 12.4, 'top': 15.4}
# D-Hall, from six photos of all four sides, and from above. Its front faces the train tracks. Places are in its own directions: along the front, then out of it.
# ground, upper: the stone floors. front: the glass dining room on its arches, clear of the ground below 'beam'. flat: its roof. top: the floor under the red roof, with an open loggia at one corner.
DHALL = {'mid': (-299.7, -313.45), 'axis': (0.6424, -0.7664), 'half': 24.6, 'y': 30.7, 'floor': 5.2, 'beam': 4.5, 'flat': 11.0, 'eave': 15.8, 'clock': 20.8, 'porch': 3.9, 'door': (30.9, -9.3),
         'ground': [(-15, -6.4), (24.6, -6.4), (24.6, -11.5), (30, -11.5), (30, -20.2), (41.9, -20.2), (41.9, -63.6), (40, -63.6), (40, -66), (41.5, -66), (41.5, -74.5), (-9, -74.5), (-9, -72.6), (-22.5, -72.6), (-22.5, -33), (-19.5, -33), (-19.5, -9), (-15, -9)],
         'upper': [(-15, -8.9), (24.6, -8.9), (24.6, -11.5), (30, -11.5), (30, -20.5), (38.9, -20.5), (38.9, -63.6), (40, -63.6), (40, -66), (41.5, -66), (41.5, -74.5), (-9, -74.5), (-9, -72.6), (-22.5, -72.6), (-22.5, -33), (-19.5, -33), (-19.5, -8.9)],
         'front': (-15, 24.6, -9, 0), 'terraces': [[(-6.5, -.1), (16.4, -.1), (16.4, 5), (-6.5, 5)], [(-24.6, -27), (-19.5, -27), (-19.5, -8.95), (-15, -8.95), (-15, -5.2), (-24.6, -5.2)]],
         'top': (-19.5, 25, -57, -11.5), 'loggia': (-19.5, -14.6, -24.4, -11.5), 'clad': [(-19.7, -19.3, -57.2, -24.4), (-19.7, -14, -57.2, -56.8), (-19.5, -14.4, -24.6, -24.2)], 'roof': (-22.6, 27.8, -59.8, -8.2), 'well': (-12, 17.2, -49.2, -18.8),
         'stair': (-23.4, -14, -34.6, -27), 'tower': (25.8, 36.2, -21, -10.9), 'side roof': (38.4, 42.7, -64.1, -20.3), 'porches': [(28.8, 33, -11, -9.4), (36.1, 37.7, -18.2, -14)],
         'pads': [((-16, 38, -8, .6), .55, 5), ((36, 42.5, -19, -4), .75, 4), ((-26, -14, -25, -6), .3, 3), ((25.5, 41.5, -82, -74), 4.95, 4)], 'posts': [(-22.6, -18.7), (-22.6, -11)],
         'tables': [(44.6, -23), (47.4, -24.6), (44.6, -27), (47.4, -28.6), (44.6, -31), (47.4, -32.6), (44.6, -35), (47.4, -36.6)], 'walls': [(50, -20, 50, -39, 1.2), (43, -39, 50, -39, 2.2)],
         'steps': (-23.9, -67, 2.8, 7, 1.44, 4), 'paved': [(-17, 24.6, -6.4, .6), (-25, -15, -9.5, -5), (24.6, 46, -11, 1), (36, 46, -20.3, -11), (42, 50, -39, -20.3), (28.2, 34.2, -93, -74.5)]}

# ---------- HOLLAND YATES HALL ----------
# From Google Street View (November 2026), a JMU news photo from 2017 and an aerial photo. The front faces East Grace Street.
HOLLAND = {'mid': (-344.55, -713.65), 'axis': (0.775, 0.632), 'y': 31.1, 'half': 24.45, 'deep': 28.3, 'spine': 8.6, 'top': 19.6, 'low': 5.2, 'shoulder': 9.6, 'brick part': 1,
           # The covered walk along the street, from the bell tower to the round stone pavilion. portico: metres from the tower to the middle of the way in.
           'colonnade': {'from': (-373.0, -712.7), 'to': (-329.4, -677.7), 'y': 31.1, 'portico': 22.0, 'wall': 7.3},
           'paving': [[(-377.8, -712.3), (-373.4, -717.9), (-324.6, -678.9), (-328.6, -671.9)], [(-356.3, -704.4), (-352.8, -707.2), (-346.6, -702.3), (-350, -699.4)]]}

# ---------- CARRIER DRIVE OVER I-81 ----------
# From an aerial photo, Google Street View (July 2019) and the National Bridge Inventory. start: where the west joint meets the road's centre line. axis: heading east.
# deck: where the deck starts and stops along it. edges: how far the deck reaches north and south of the centre line. walk: the raised sidewalk. skew: the joints and the pier follow I-81, not the road.
CARRIER = {'ways': (55731218, 819919105), 'start': (195.3, -115.4), 'axis': (0.8937, 0.4487), 'deck': (-14, 113), 'edges': (-7.5, 10.0), 'walk': (5.9, 9.6), 'skew': 1.18, 'length': 98.5, 'pier': 50,
           'west': [(128.0, -120.0), (134.7, -122.0), (143.9, -124.0), (150.8, -124.9), (157.2, -125.2), (166, -124.8), (174, -123.6), (182.8, -121.7)], 'east': [(296.3, -64.7), (323.4, -50.4), (330.4, -47.5), (340, -44.4), (351.7, -41.9), (362, -40.5)], 'signal': (153.8, -118.9)}

# ---------- THE STAIRS BETWEEN THE STADIUM AND D-HALL ----------
# Up from the stadium, level across the train tracks, up to a landing, one step to the right, and up to Bluestone Drive. (x, z, height). None keeps the natural height.
TRACK_STAIRS = {'profile': [(-349.0, -229.0, None), (-350.1, -232.9, 17.9), (-351.8, -241.7, 20.45), (-352.6, -245.5, 20.45), (-354.3, -253.2, 23.5), (-352.0, -257.0, 23.5), (-356.4, -276.4, 30.05)],
                'landing': [(-356.6, -256.7), (-350.4, -257.8), (-350.2, -253.6), (-356.2, -252.9)], 'level': 23.5}
# Paths in the map data that need a better line: way number -> points. An empty list leaves the way out.
REROUTE = {713816889: [], 713816890: [], 431598665: [(51.5, -159.9), (57.5, -158.5), (62.1, -157.1), (72.0, -152.8)], 819919106: [(150.9, -117.5), (160.5, -117.5), (169.5, -116.4), (179.3, -114.8)], 431598688: [(292.8, -57.8), (326.5, -40.6), (335.1, -36.8), (342.3, -34.0), (355.8, -31)]}
WIDER = {819919106: 3.4, 431598688: 3.4, 20586599: 7.4}
NUDGE = {(-514.1, -410.8): (-516.6, -407.0), (-500.7, -399.2): (-503.3, -396.4), (-619.9, -357.4): (-621.1, -355.9), (-586.1, -328.6): (-587.3, -327.1)}      # the walk behind Darcus Johnson Hall passes outside its stair tower; Bluestone Drive runs midway between Logan and Wayland Halls
# More paths: (kind, width, points...). pad: the asphalt where the stairs cross the tracks.
PATHS = [('walk', 2.9, (3.2, -165.2), (28, -162.6)), ('steps', 2.4, (28, -162.6), (51.5, -159.9)),
         ('steps', 2.6, (-350.1, -232.9), (-351.8, -241.7)), ('pad', 3.2, (-351.8, -241.7), (-352.6, -245.5)), ('steps', 2.6, (-352.6, -245.5), (-354.3, -253.2)), ('steps', 2.6, (-351.95, -257.2), (-356.4, -276.4)),
         ('walk', 2.6, (-353.4, -701.9), (-360.4, -693.0)), ('walk', 2.2, (-328.2, -672.2), (-327.6, -664.5)), ('walk', 2.2, (-324.6, -678.6), (-315.5, -679.4))]

# ---------- THE VILLAGE ----------
# The main walk: twin concrete lanes with grass islands between them, from Duke Drive to Potomac Hall. main: the first and last point of each way in the map data.
VILLAGE = {'bounds': [(-118, -262), (150, -262), (150, -72), (-118, -72)], 'main': [((215.3, -265.9), (-119.0, -263.6)), ((61.1, -182.4), (-55.0, -229.7)), ((66.0, -182.1), (122.6, -222.6))],
           'squares': [[(-6, -207.5), (2, -209.5), (9.5, -201.5), (10.5, -192), (3, -188.5), (-4, -192.5)], [(-44.5, -221), (-38, -223.5), (-31, -218.5), (-31.5, -210), (-39, -209.5), (-45, -214)], [(47, -188.5), (57, -188.5), (67, -186.5), (69, -179), (60, -176.5), (50, -177.5)]],
           'callbox': [(14.2, -204.4, 0.4)]}
BINS = [(-8.8, -210.8, 2.6), (12.5, -188.6, -1.4), (70.5, -188.6, 0.2)]
BENCHES = [(-9.4, -203.4, 1.3), (19.5, -199.4, 0.2), (4.6, -186.6, 3.1), (-47.6, -211.6, 0.9), (70.6, -176.2, -2.4), (-355.2, -697.2, 2.46), (-346.6, -690.4, 2.46)]
# Mulched beds with shrubs
def blob(x, z, a, b, turn=0): return ring(x, z, a, b, 12, turn)
BEDS = [blob(13.2, -226.5, 3.2, 1.9, -0.5), blob(14.0, -236.5, 3.6, 2.0, -0.4), blob(-52, -236.6, 2.6, 1.6, 0.2), blob(-13.4, -178.4, 3.0, 1.5, -1.1), blob(-7.6, -158.4, 3.6, 2.1, 0.6), blob(-61.2, -152.8, 3.0, 1.8, 0.7)]
SHRUBS = [(k, round(x + a * r, 1), round(z + b * r, 1), s) for (x, z), k, r in [((13.2, -226.5), 'low', 1), ((14, -236.5), 'juniper', 1), ((-52, -236.6), 'round', .8), ((-13.4, -178.4), 'low', .8), ((-7.6, -158.4), 'plum', 1.1), ((-61.2, -152.8), 'low', .9)] for a, b, s in [(-1.6, .4, .9), (-.4, -.5, 1.1), (.7, .5, .95), (1.7, -.4, 1.0)]]
TREES = [(577.5, 603.5, 2, 2.1), (-370.6, -705.4, 2, .5), (-364.6, -698.5, 2, .5), (-357.6, -693.8, 0, .5), (-352.2, -685.1, 0, .5), (-346.2, -679.7, 2, .5), (-340.1, -673.9, 0, .5),      # small trees on Holland Yates Hall's lawn. (x, z, kind, size)
    (-478.6, 131, 0, .5), (-474.5, 126.6, 2, .45), (-479.8, 147.5, 0, .5), (-474, 156.8, 2, .5), (-466, 161.4, 0, .5), (-424.3, 82.6, 0, .55), (-389.5, 163.5, 0, .6), (-380.6, 156.5, 0, .55), (-402, 172.5, 0, .6), (-411, 170, 2, .55)]      # and round Hartman Hall's lawn, plaza and garden
LAMPS = [(-367.6, -701.6), (-354.4, -690.0), (-343.0, -679.4), (-333.6, -668.4)]
# Sand volleyball courts that the map data leaves out, measured on an aerial photo: the middle, which way it runs, length, width.
SAND = [(-455.6, 70.3, -0.433, 0.901, 18.4, 9.4), (543.6, 390.9, 0.2395, 0.971, 19.1, 9.2)]

# ---------- THE QUAD ----------
# Read from Google Street View, aerial photos and the Society of Architectural Historians' photos. Each hall has its own directions: a runs along the front,
# to the right as you face it, and b comes out of it towards you. b = 0 is the very front of the outline. Heights are above the ground floor.
#   face: which way the front looks    floors, lh: how many, and how tall    base: from the ground at the front door up to the ground floor
#   parts: bits of the outline that differ    grow, void: boxes added to or taken from the outline    add: extra blocks    cap: where a hip roof stops at a flat top
#   fronts: porches, steps and doors, drawn by js/quad.js.  k: kind    a, b: where the door is    w, d: size of the porch floor    sw: how wide the steps are
def part(a0, a1, b0, b1, top=None, wall=STONE, roof=TILE, shape=HIP, cap=None, **more): return dict(at=(a0, a1, b0, b1), top=top, wall=wall, roof=roof, shape=shape, cap=cap, **more)
def flat(a0, a1, b0, b1, top=None, wall=STONE, roof=LIGHT, **more): return part(a0, a1, b0, b1, top, wall, roof, LEVEL, **more)
AGGREGATE, CREAM, PANEL = 'aggregate', 'cream', 'panel'
FACES = {'S': (.245, .969), 'WS': (-.967, .253), 'W': (-.99, -.16), 'N': (-.25, -.97), 'HOUSE': (-.91, -.42), 'NE': (.63, -.777), 'SW': (-.63, .777), 'NW': (-.77, -.638), 'SE': (.77, .638)}
QUADS = {
    'Wilson Hall': dict(face='NW', floors=3, lh=3.9, parts=[flat(-14, 13, -48.5, -28.0, 7.7, roof=SLATE, plain=1), part(-14, 13, -62, -48.5, 15.5, plain=1)], fronts=[]),
    'Gabbin Hall': dict(face='NW', floors=2, lh=3.9, base=1.5, void=[(-7.4, 7.4, -1.7, 1)], fronts=[dict(k='stone', a=0, b=-1.7, w=5.6, d=3.6, sw=4.4)]),
    'Keezell Hall': dict(face='NW', floors=2, lh=3.9, base=1.5, void=[(-7.4, 7.4, -1.7, 1), (-14, 11, -47, -42.4)], parts=[part(-13, 10, -42.4, -20.6, 8.1, shape=GABLE, turn=1)],
        stairs=[(-1, -42.4, 0, -1, 2.9, 1.9, .01, 0, 3.25), (.4, -43.35, 1, 0, 1.9, .01, 5.7, 19, 3.25), (-2.4, -43.35, -1, 0, 1.9, .01, 5.7, 19, 3.25)], rails=[(-2.4, -44.35, .4, -44.35, 3.2, 1.1), *((-1 + e * (1.4 + i * 1.9), -44.35, -1 + e * (3.3 + i * 1.9), -44.35, 2.3 - i, 1.9) for e in (-1, 1) for i in range(3))], paved=[(-2.2, .2, -47, -44.4)], fronts=[dict(k='stone', a=0, b=-1.7, w=5.6, d=3.6, sw=4.4)]),
    'Harrison Hall': dict(face='NE', floors=2, lh=4.1, base=1.5, parts=[flat(23.4, 29, -13, -5.5, 4.4), flat(-29, -25.5, -15.7, -4.4, 4.4)], fronts=[dict(k='portal', a=-1, b=0, w=4.6, d=2.4, sw=3.4)]),
    'Harrison Hall Annex': dict(face='SW', floors=3, lh=3.8, base=.8, cap=3.2, parts=[flat(13.2, 20, -31, -12.6), flat(-20, -14.4, -31, -12)], fronts=[dict(k='stoop', a=-1.5, b=0, w=4.4, d=1.8, sw=4.4, door='double', hood='flat')]),
    'Harper Allen-Lee Hall': dict(face='NE', floors=2, lh=3.6, base=1.2, parts=[flat(20, 24, -17.4, -9.6, 4.2)], fronts=[dict(k='gallery', a=-1.7, b=0, a0=-23.4, a1=20, bay=3.8, set=1.7, deep=3.3, w=9.6, d=1.7, sw=4.8, iron=1, over='rail', roof='#5d5a55')]),
    'Alger Hall': dict(face='SW', floors=2, lh=3.6, base=1.2, parts=[flat(-24, -19.4, -15.7, -7.2, 4.2)], fronts=[dict(k='gallery', a=2.1, b=0, a0=-19, a1=23.3, bay=3.8, set=1.7, deep=3.3, w=9.6, d=1.7, sw=4.8, iron=1, over='rail', roof='#a9604a')]),
    'Darcus Johnson Hall': dict(face='NE', floors=2, lh=3.6, base=1.2, add=[part(-3.4, 2.0, -16.6, -8, 8.85), flat(2.2, 8.7, -22.6, -16.1, 8.9, plain=1, tint='#747b79')], paved=[(8.7, 12.4, -23.6, -16.5), (-6.2, -3.4, -24, -16.4)],
        rails=[(1.2, -22.95, -3.2, -22.95, -3.2, 2.0), (-6.4, -22.95, -16.4, -22.95, -2.8, 2.0)], posts=[(13.6, -19.2, .95, 1.9), (15.0, -19.2, .95, 1.9), (17.0, -20.2, .16, 1.1)],      # the back follows JMU's photo of 2026: a dark stone stair tower, a low wall beside the brick walk, and a transformer
        fronts=[dict(k='gallery', a=0, b=0, a0=-17.3, a1=17.3, bay=3.8, set=1.7, deep=3.2, w=9.6, d=1.7, sw=4.8, over='hip', roof='#8e2f22')]),
    'Wampler Hall': dict(face='NE', floors=3, lh=3.6, base=.5, parts=[part(20.6, 30, -15.3, -4.2, 11.7)], add=[part(-9.7, .7, -9, 1.3, 12.4), flat(-9.2, .6, -19.2, -12.2, 12.2, plain=1), flat(-9.4, .8, -23.4, -19.15, -.6, plain=1)],
        # the back, the arched gate to the Quad and the round stone terrace beside the walk follow Street View from 2013 and an aerial photo
        flats=[((-33.2, -25.9, -36.2, -23.2), -.45, 1.6)], stairs=[(-25.7, -32.6, 1, 0, 2.9, .01, 2.88, 8, -.42)], paved=[(-33.4, -25.4, -36.2, -23.2), (-25.4, -20.2, -34, -31.2), (-34.6, -31.9, -23, 3)],
        posts=[(-34.95, -5.5, .5, 5), (-31.65, -5.5, .5, 5), (-31.5, -8.6, .4, 5), (-28.7, -8.6, .4, 5), (-12.4, -20.6, 1.0, 1.6)],
        rails=[(-27.2, -34.25, -22.6, -34.25, -2, 2.4), (-25.7, -30.95, -22.6, -30.95, -2, 2.4)] + [(*p, *q, -1.2, 1.7) for a0, a1 in ((1.62, 3.35), (3.83, 4.66)) for i in range(6) for p, q in [[(round(-32.7 - 7.1 * math.cos(t), 2), round(-29.7 + 7.1 * math.sin(t), 2)) for t in (a0 + (a1 - a0) * i / 6, a0 + (a1 - a0) * (i + 1) / 6)]]], fronts=[dict(k='stoop', a=-4.5, b=1.3, w=6.4, d=2.0, sw=5.4, door='tall')]),
    'Converse Hall': dict(face='NW', floors=3, lh=3.6, base=.6, grow=[(-29.3, -20.5, -8, -3.0), (20.5, 29.3, -8, -2.5)], fronts=[dict(k='arcade', a=.4, a0=-6, a1=6.8, b=-3.6, d=3.6, n=3, sw=10)]),
    'Cleveland Hall': dict(face='NW', floors=3, lh=3.6, base=.6, grow=[(-23.1, -14, -9, -4.0), (14, 23.1, -8, -2.9)], fronts=[dict(k='arcade', a=0, a0=-5.6, a1=5.6, b=-4.0, d=4.0, n=3, sw=9)]),
    'Gifford Hall': dict(face='SW', floors=3, lh=3.6, base=1.7, fronts=[dict(k='arcade', a=-.4, a0=-9.6, a1=8.8, b=-4.7, d=4.7, n=5, sw=14.5, skylight=(14, 0))]),
    'Wayland Hall': dict(face='NE', floors=3, lh=3.6, base=1.5, fronts=[dict(k='arcade', a=1.1, a0=-8.0, a1=10.2, b=-3.8, d=3.8, n=5, sw=14.5, skylight=(14, 0))]),
    'Logan Hall': dict(face='SW', floors=3, lh=3.6, base=1.5, fronts=[dict(k='arcade', a=-.6, a0=-6.4, a1=5.2, b=-4.6, d=4.6, n=3, sw=9)]),
    'Johnston Hall': dict(face='SW', floors=2, lh=3.8, base=1.3, fronts=[dict(k='stoop', a=1.1, b=0, w=4.6, d=1.6, sw=3.6, door='double')]),
    'Sheldon Hall': dict(face='SW', floors=2, lh=3.8, base=1.3, parts=[flat(22.9, 28, -11.3, -5.2, 4.2), flat(-28, -23.4, -11, -4.3, 4.2)], fronts=[dict(k='columns', a=-.4, b=0, w=8.0, d=3.2, sw=5.0, n=4, roof='flat')]),
    'Alumnae Hall': dict(face='SW', floors=2, lh=3.7, base=1.1, add=[part(-3.4, 3.4, -5, .9, 8.4)], fronts=[dict(k='columns', a=0, b=.9, w=5.0, d=2.4, sw=3.4, n=4, roof='#9c4a38')]),
    'Moody Hall': dict(face='NW', floors=2, lh=3.8, base=1.3, cap=4.2, add=[part(-4.4, 4.4, -6, 1.1, 7.7, shape=GABLE, turn=1)], fronts=[dict(k='stoop', a=0, b=1.1, w=5.0, d=2.0, sw=3.0, door='arch')]),
    'Varner House': dict(face='NW', floors=2, lh=3.3, base=.7, only=1, add=[part(-10.5, 5.2, -10.6, 0, 6.6, shape=GABLE), part(4.4, 8.6, -9.6, -2.4, 5.4, shape=GABLE), flat(5, 10.5, -5.5, 0, 3.3, roof=SLATE, plain=1), flat(8.4, 10.5, -11.2, -5.4, 3.3, roof=SLATE)], fronts=[dict(k='columns', a=-3.4, b=0, w=3.8, d=1.9, sw=2.6, n=2, roof='flat', side=1)]),
    'Roop Hall': dict(face='SE', floors=3, lh=3.9, base=.3, wall='charcoal', roof=LIGHT, fronts=[dict(k='stoop', a=0, b=0, w=7.0, d=2.4, sw=6.0, door='glass', hood='canopy')]),
    'Burruss Hall': dict(face='SW', floors=3, lh=4.0, base=1.9, wall=PANEL, cap=4.2, grow=[(-6.6, 6.6, -4, 1.3)], parts=[flat(19.4, 35, -37, -11.3, 8.8, PANEL), flat(-35, -19.4, -37, -11.7, 8.8, PANEL)], fronts=[dict(k='stoop', a=0, b=1.3, w=11, d=2.6, sw=11, door='glass')]),
    'Music Building': dict(face='SW', floors=3, lh=3.7, base=.5, parts=[flat(-24, 10.9, -38, -19.7, 10.6, roof=SLATE), flat(-31, -22.0, -19.8, -14, 4.6, roof=LIGHT)], void=[(-31, -22.0, -14, 1)], round=(-26.6, -10.8, 5.6, 6.4), fronts=[dict(k='stoop', a=4, b=0, w=7.6, d=2.0, sw=7.0, door='tall', cols=1)]),
    'Miller Hall': dict(face='SW', floors=3, lh=4.2, base=.4, wall=AGGREGATE, roof=SLATE, parts=[flat(-20, 3, -24.4, 1, 6.4, AGGREGATE, SLATE), flat(2, 17.3, -24.3, 1, 8.8, AGGREGATE, SLATE)], dome=(-9, -13, 5.1, 6.4), fronts=[dict(k='stoop', a=24, b=-24.3, w=7.0, d=2.0, sw=7.0, door='glass', hood='canopy')]),
    'Frye Building': dict(face='SE', floors=2, lh=3.6, base=.3, wall=PANEL, roof=SLATE, only=1, add=[flat(-14.8, 14.8, -13.6, -1.7, 3.4, AGGREGATE, SLATE), flat(-16.1, 16.1, -15.1, 0, 7.8, PANEL, SLATE, foot=3.3, plain=1)], fronts=[dict(k='stoop', a=-3, b=-1.7, w=4.0, d=1.6, sw=4.0, door='double')]),
    'Hoffman Hall': dict(face='NE', floors=3, lh=3.6, base=.4, roof=LIGHT, parts=[flat(-36.6, -13.3, -23.6, .2, 4.3, 'bronze', SLATE)], fronts=[dict(k='pergola', a=-18.6, b=0, w=7.6, d=4.8, sw=6.6)]),
    'Carrier Library': dict(face='NW', floors=2, lh=4.5, base=1.6, cap=3.6, void=[(-8.8, 8.8, -2.0, 1)], fronts=[dict(k='temple', a=0, b=-2.0, w=12.4, d=4.6, sw=12.4)]),
}
for _n in QUADS: BASE.pop(_n, None); CUT.pop(_n, None)
ADD.pop('Burruss Hall'); ADD['Miller Hall'] = [(ADD['Miller Hall'][0][0], 13, 15.5, AGGREGATE, SLATE, LEVEL)]
# ---------- THE MAPLE BY KISSING ROCK ----------
# Placed from two Street View spots whose lines of sight cross at the trunk. It stands about 7 metres east of the rock's tall end, and is about 19 metres tall. js/plants.js draws it.
MAPLE = (-449.3, -498.9)

# The round brick court where the walk from the Main Street tunnel meets the Quad's paths: the middle, and how far out the paving goes.
COURT = (-597.4, -589.6, 6.2)

# ---------- THE TWO CROSSINGS AT THE NORTH END OF NEWMAN LAKE ----------
# From an aerial photo. foot: a gently arched footbridge, (x, z, height) at each end, how much higher the middle is, and how wide. Its banks are level with it.
# road: not a bridge but a road on fill, (x, z, height) along it. wall: where the fill stops at the water. stones: how far the stone-lined banks reach, north to south.
LAKE = {'foot': dict(id=336019928, a=(-541.2, -108.2, 15.2), b=(-517.4, -110.1, 15.1), up=.55, w=2.6), 'road': dict(id=981255403, path=[(-513.6, -180.0, None), (-509.8, -173.6, 17.1), (-503.2, -167.0, 16.3), (-497.2, -160.8, 15.5), (-497.4, -154.0, 15.3), (-499.5, -146.4, None)]),
        'wall': ((-510.2, -163.2), (-499.6, -158.6)), 'top': 15.2, 'stones': (-160, -72)}

# ---------- PURCELL PARK ----------
# Houses on the south side of Monument Avenue that the map data leaves out, read off an aerial photo, and the restrooms by the park's parking lot.
def plain(x, z, w, d, h, turn): return box(x, z - .75 * h, w, d, turn)      # drawn() slides corners south by 0.75 of the height, so undo that
EXTRA += [(None, None, plain(x, z, w, d, 5.8, turn), 2, 0, 5.8, wall, roof, GABLE) for x, z, w, d, turn, wall, roof in (
    (-1239.4, 344.8, 13, 8.5, .56, 'siding', SLATE), (-1226, 355.3, 11, 8, .56, BRICK, SLATE), (-1211.3, 362.4, 13, 8.5, .55, 'siding', BROWN), (-1147.3, 398, 14, 9, .51, BRICK, SLATE), (-1118, 415.2, 13, 8.5, .51, 'siding', SLATE))]
EXTRA += [(None, None, plain(-1134.7, 422.3, 5, 4, 2.6, .51), 1, 0, 2.6, 'siding', BROWN, GABLE), (None, None, plain(-1094, 684, 8, 5.5, 3.2, .7), 1, 0, 3.2, BRICK, BROWN, GABLE)]
COURTS = [(-1201.7, 408.5, .87, .5, 28, 15)]                                       # basketball: the middle, which way it runs, length, width
SHELTERS = [(-1187.9, 452.8, 14, 9, .52), (-1097.2, 640.5, 13.6, 11.6, .785)]         # open picnic shelters: the middle, length, width, turn
# Kids Castle. y: the ground, made level. size: half its width and half its length. walks: raised decks and stairs, as (x, z, height) at each end, and how wide.
CASTLE = {'at': (-1097, 588), 'y': 5.1, 'size': (24, 21), 'gate': (6, 21.5), 'tower': (-10, 0),
          'walks': [((13.6, -9, 0), (8.2, -9, 2.4), 2.4), ((8.0, -9, 2.4), (-12.2, -9, 2.4), 3.0), ((-10, -10.4, 2.4), (-10, 7.4, 2.4), 3.6), ((-12, 6, 2.4), (9.4, 6, 2.4), 3.0), ((9.2, 6, 2.4), (15.4, 6, 0), 2.6)]}

# ---------- WARNER COMMONS, THE STUDENT SUCCESS CENTER, FORBES AND ONE HOUSE ----------
# The same directions as the Quad. js/halls.js draws what goes on them. Read from Google Street View and an aerial photo.
#   y: the ground floor's height above the sea, less SEA    top: height of the main roof    pitch: how steep a hip roof is    poly: corners in the hall's own directions    world: corners on the map
#   posts: columns to walk round, (a, b, radius, height)    rails: low walls, (a, b, a, b, from, height)    own: js/halls.js draws the front    sa: where the steps are, when not at a
def wing(poly=None, top=None, wall=BRICK, roof=FLAT, shape=LEVEL, **more): return {'at': (0, 0, 0, 0), 'poly': poly, 'top': top, 'wall': wall, 'roof': roof, 'shape': shape, 'cap': None, **more}
# The courtyard of the Student Success Center, traced from an aerial photo. mid is the middle of the stone circle. a runs north-east along the building, and b comes away from it. y: the lawn's height above the sea, less SEA
COURTYARD = {'mid': (-217.3, -597.5), 'axis': (.769, -.639), 'y': 32.5, 'cut': [(-250.2, -607.1), (-250.2, -609.3), (-222.1, -634.4), (-209.6, -622.2), (-235.5, -603.4), (-244.5, -612.4)],
             'trees': [(-22, -4.5), (-22, 1.2), (-22, 6.5), (-22, 11.7)], 'deck': 3.72}
def court(a, b): (x, z), (u, v) = COURTYARD['mid'], COURTYARD['axis']; return (x + u * a - v * b, z + v * a + u * b)      # a point in the courtyard
FORBES, HOUSE = 'Forbes Center for the Performing Arts', 'the house with the star'
MORE = {
    'Hillcrest Hall': dict(face='W', floors=2, lh=3.3, base=.9, void=[(-12, 12, -4.2, 1), (-12, -7.1, -5, 1)], add=[part(-1.2, 5.0, -10.5, -4.0, 8.6, cap=3)], fronts=[dict(k='deep', a=1.85, b=-4.2, w=17.9, d=4.2, sw=4.2)],
        posts=[(a, -.35, .42, 5) for a in (-10.4, -6.8, -2.4, -.7, 4.4, 6.1, 10.4)] + [(-10.4, -4.4, .42, 5)], rails=[(-6.8, -.35, -.7, -.35, 0, 1), (4.4, -.35, 10.4, -.35, 0, 1), (10.4, -4, 10.4, -.35, 0, 1), (-6.9, -3.2, -6.9, -.35, 0, 1)]),
    'Wine-Price Building': dict(face='NE', floors=3, lh=3.6, base=.3, wall=BRICK, roof=BROWN, level=1, parts=[wing([(4.4, -22), (37, -22), (37, 1), (4.4, 1)], 9.4, roof=BROWN), wing([(-5.5, -22), (4.4, -22), (4.4, -13.4), (-5.5, -13.4)], 13.2, roof=BROWN)], add=[flat(-22, -12, -10, -4.5, 13.6, 'white', LIGHT, foot=10.6, plain=1)],
        fronts=[dict(k='canopy', a=-12, b=0, w=9, d=3, sw=9)], posts=[(a, 2.6, .25, 4) for a in (-19, -5)]),
    # Grafton-Stovall Theatre: the lobby looks across the patio at Warren Hall. Brick bays step up towards the stage, and each one stands out a little at its near end. Photos: Street View, 2013 and 2017.
    'Grafton-Stovall Theatre': dict(face='SW', floors=1, lh=6.1, base=.1, wall=BRICK, roof=SLATE, level=1, parts=[wing([(-11, b0), (11, b0), (11, b1), (-11, b1)], h, roof=SLATE, plain=1) for b0, b1, h in ((-13.4, -6, 8.0), (-20.8, -13.4, 9.6), (-28.2, -20.8, 11.2), (-37.5, -28.2, 13.4))],
        fronts=[dict(k='pavilion', a=0, b=0, w=19.4, d=2.7, sw=19.4)], posts=[(a, 2.2, .45, 4) for a in (-9.2, -4.9, 0, 4.9, 9.2)] + [(e * 10.5, b, .7, 9) for e in (-1, 1) for b in (-6.7, -14.1, -21.5, -28.9)], rails=[(-10.3, -.4, -14.8, -.4, -.3, 1.2), (-14.8, -.4, -14.8, -10.2, -.3, 1.2), (-14.8, -10.2, -20.6, -11.6, -.3, 1.2), (-20.8, 3.6, -20.8, -11.4, -.3, .9)],
        flats=[((-20.6, -10.2, -10.2, 6), -.03, 2)], paved=[(-20.6, -10.2, -11, 6)]),
    # Mr. Chips: a long low shop of brick and brown timber. Its way in is at the end that faces Bluestone Drive, under the smallest of three gables. Photos: Street View, 2013 and 2026.
    'Mr. Chips': dict(face='WS', floors=1, lh=3.0, base=.1, wall=BRICK, roof=BROWN, parts=[part(-7, 7, -32, -3.3, 3.0, BRICK, BROWN, GABLE, turn=1, pitch=.36, plain=1), part(-2.75, 1.55, -3.35, 0, 2.75, BRICK, BROWN, GABLE, turn=1, pitch=.36, plain=1)], fronts=[dict(k='shop', a=-.6, b=0, w=3.4, d=0, sw=3.4, sign=(-6.5, 9.5))],
        posts=[(6.1, -2.1, .35, 2), (6.1, -1.3, .35, 2)], rails=[(.9, 3.6, .9, 9.6, -.2, .9)]),
    # The Bookstore: an arcade along the parking lot and round the corner, and a square tower where the two sides meet. Photos: Street View, 2019.
    'Bookstore': dict(face='S', floors=2, lh=3.9, base=-.4, wall=BRICK, roof=GREY, void=[(-23, 16.1, -3.2, 2), (18.5, 24, -31, -5.8), (16.1, 24, -5.8, 2)], parts=[part(-24, 24, -40, 1, 7.9, BRICK, GREY, HIP, pitch=.34)],
        add=[part(16.1, 21.8, -5.8, -.1, 11.0, BRICK, GREY, HIP, pitch=.3, foot=4.5, plain=1), flat(-16, 16.1, -3.2, -.1, 4.5, BRICK, LIGHT, foot=3.6, plain=1), flat(18.5, 21.8, -31, -5.8, 4.5, BRICK, LIGHT, foot=3.6, plain=1)],
        fronts=[dict(k='shopdoor', a=13.6, b=-3.2, flat=1, sw=3, w=3, d=0, sign=(26.5, 5)), dict(k='arches', a=.05, b=-3.2, w=32.1, d=3.2, sw=32.1)], flats=[((16.1, 22.5, -31, .6), -.02, 2)], paved=[(-16.6, 22.7, -.2, 1.6), (15.7, 22.7, -31.4, 1)],
        posts=[(-15.6 + i * 4.53, -.55, .42, 5) for i in range(7)] + [(21.4, -10.6 - i * 4.9, .42, 5) for i in range(5)] + [(a, b, .6, 5) for a in (16.6, 21.3) for b in (-.6, -5.3)]),
    'Student Success Center': dict(face='NW', floors=2, lh=4.1, y=33.58, wall='pale', roof=FLAT, level=1, top=16, cut=COURTYARD['cut'], parts=[
        wing([(-70, -27), (-1.7, -27), (-1.7, 2), (-70, 2)], 8.2, STONE, LIGHT), wing([(-70, -60), (-36, -60), (-36, -27), (-70, -27)], 9.4, 'panel', LIGHT), wing([(10.2, -100), (70, -100), (70, 2), (17.1, 2), (17.1, -5.9), (10.2, -12.1)], 8.6, STONE, LIGHT)], add=[
        wing([(-9, -38.5), (17.6, -38.5), (17.6, -7.6), (-1.7, -7.6), (-1.7, -25), (-9, -25)], 12.4, 'blueglass', LIGHT), wing([(15, -84), (41, -84), (41, -72.6), (64.6, -72.6), (64.6, -46.2), (60.8, -46.2), (60.8, -7.1), (17.6, -7.1)], 13.2, BRICK, LIGHT, foot=8.6),
        wing([(20, -70), (56, -70), (56, -12), (20, -12)], 18.6, 'blueglass', LIGHT, foot=13), wing([(24, -64), (50, -64), (50, -22), (24, -22)], 22.4, 'blueglass', LIGHT, foot=18.4), wing([(15, -36), (24.5, -36), (24.5, -24), (15, -24)], 25, BRICK, LIGHT, GABLE, foot=13, at=(15, 24.5, -36, -24), turn=1),
        wing(None, 26, 'white', LIGHT, plain=1, world=[court(10.5, -31), court(18.5, -31), court(18.5, -23.4), court(10.5, -23.4)]), wing(None, 14.8, 'white', LIGHT, plain=1, world=[court(-17.4, -34), court(20, -34), court(20, -30.2), court(-17.4, -30.2)]), wing(None, 12.2, 'white', LIGHT, plain=1, world=[court(2.6, -31), court(10.6, -31), court(10.6, -26), court(2.6, -26)]), wing(None, 7.9, 'white', LIGHT, plain=1, world=[court(-3.4, -31), court(2.7, -31), court(2.7, -27), court(-3.4, -27)]), wing([(-32, -22), (-14, -22), (-14, -9), (-32, -9)], 11.6, 'panel', LIGHT, foot=8.2, plain=1)],
        fronts=[dict(k='atrium', a=7.4, b=-7.6, w=9, d=3.4, sw=9), dict(k='portico', a=30.6, b=-5.6, w=8.4, d=5.4, sw=8.4), dict(k='sidedoor', a=-34, b=0, w=2.6, d=1.4, sw=2.0)], posts=[(-50.7, -3.7, .5, 9)] + [(30.6 + e, -.6, .3, 5) for e in (-3.8, -1.6, 1.6, 3.8)]),
    FORBES: dict(face='SE', floors=2, lh=5.4, y=19.5, wall='metal', roof=FLAT, level=1, top=10.8, void=[[(1.5, -12), (5.9, -12), (11.3, -66), (6.9, -66)]], parts=[
        wing(None, 13.2, 'metal', TILE, HIP, pitch=.36, cap=9, world=[(-662, -713.8), (-640, -696.2), (-670.2, -659.8), (-692.4, -678.5)]), wing(None, 12.4, STONE, TILE, HIP, pitch=.36, cap=9, world=[(-634.5, -689.6), (-620.8, -679.2), (-638.9, -657.2), (-652.5, -668.6)]),
        wing(None, 11.6, STONE, TILE, HIP, pitch=.36, cap=9, world=[(-724.8, -626.7), (-691.8, -604.3), (-703.2, -588.2), (-736.3, -610.9)]), wing([(-75, -34), (75, -34), (75, 2), (-75, 2)], 10.8, STONE, FLAT)], add=[
        wing(None, 17, 'metal', FLAT, world=[(-711.6, -653.2), (-684, -637.8), (-695, -625.6), (-720.4, -642.2)]), wing(None, 21, 'metal', FLAT, plain=1, world=[(-690.6, -644.4), (-683.4, -640.4), (-686.8, -634.6), (-694, -638.6)]), wing([(1.3, -14.4), (6.1, -14.4), (11.5, -63.8), (6.7, -63.8)], 10.7, 'metal', FLAT, foot=3.5, plain=1)],
        fronts=[dict(k='plaza', a=3.6, b=-13.4, w=4, d=0, sw=4, flat=1, sign=(-20.5, 15.4)), dict(k='mainstreet', a=36, b=-.7, w=6, d=0, sw=4, flat=1, up=4.0)],
        rails=[(-11.8, -11.4, 2.0, -11.4, 0, 3.6), (5.2, -11.4, 14, -11.4, 0, 3.6), (-11.4, -13.4, -11.4, -11, 0, 3.6), (13.6, -13.4, 13.6, -11, 0, 3.6)]),
    HOUSE: dict(face='HOUSE', floors=2, lh=3.05, base=.85, wall=BRICK, roof=GREY, pitch=.55, nameless=1, void=[(-7, 7, -2.7, 1), (3.3, 7, -9.5, 1)], add=[part(-5.6, -1.4, -7, -2.5, 6.4, BRICK, GREY, GABLE, turn=1), part(-1, 3.45, -9.4, -5.4, 6.4, BRICK, GREY, GABLE)], fronts=[dict(k='house', a=-1.6, b=-2.7, w=9.6, d=2.7, sw=1.7, sa=-4.7)],
        posts=[(a, -.3, .24, 4) for a in (-6.2, -3.4, 0, 3.1)] + [(6.1, b, .28, 4) for b in (-.3, -4.6, -9)], rails=[(-3.4, -.3, 3.1, -.3, 0, .8), (-6.3, -2.6, -6.3, -.3, 0, .8), (3.2, -2.6, 3.2, -.3, 0, .8)]),
}
for _n in MORE: BASE.pop(_n, None); CUT.pop(_n, None); ADD.pop(_n, None)
QUADS.update(MORE); STAR_HOUSE = 921841172                                           # that house's number in the map data

# The walking tunnel under South Main Street, and the sunken courts at its two ends. In the same directions as Forbes: a runs north-east, b towards the Quad.
MAIN = {'mid': (-655.5, -633.9), 'axis': (.604, -.797), 'west': (3.7, 4.0, 19.5), 'east': (2.6, 33.0, 19.85), 'w': 5.0, 'h': 3.0, 'street': 23.2, 'plaza': (-13, 17.4, -14.4), 'court': (-5.6, 9.8, 37.4),
        'stairs': [dict(top=(15.9, 4.4), way=(0, -1), w=2.6, run=11.5, risers=23, foot=19.5), dict(top=(21.4, 34.4), way=(-1, 0), w=2.6, run=11.5, risers=23, foot=19.85), dict(top=(-17.4, 34.4), way=(1, 0), w=2.6, run=11.5, risers=24, foot=19.85)]}
HAS_BAY = [n for n, h in QUADS.items() if h['fronts'] and h['fronts'][0]['k'] == 'gallery']

# ---------- PARKING DECKS YOU CAN WALK THROUGH ----------
# y: height of the lowest floor.  h: from one floor to the next.  n: how many floors, with the open roof.  style: how js/decks.js draws the outside.
# ins: the ways in, as (x, z, width), or (x, z, width, floor) where the nearest floor isn't the right one.  Every deck has one ramp up the middle, so each floor is reached on foot.
# towers: stair towers, as (x, z, wide, deep, metres above the roof floor, wall, roof, shape)
DECKS = {
    'Grace Street Parking Deck': dict(y=28.3, h=3.12, n=9, style='grace', ins=[(-206.5, -555.5, 7), (-181.0, -529.5, 7)], towers=[(-192.5, -575.5, 7, 5.4, 4.2, 'dark', FLAT, LEVEL)]),
    'Cantrell Avenue Parking Deck': dict(y=30.6, h=3.05, n=3, style='brick', ins=[(-139.0, -603.2, 7), (-85.6, -614.3, 7, 2), (-95.4, -565.6, 7, 2)], towers=[(-142.6, -596.6, 6, 9, 3.4, BRICK, FLAT, LEVEL)]),
    'Mason Street Parking Deck': dict(y=24.7, h=3.25, n=6, style='arches', ins=[(-254.7, -754.8, 7), (-279.9, -724.9, 7), (-267.3, -739.9, 9)], towers=[(-324.5, -833, 9, 9, 4.4, WHITE, TILE, HIP), (-366.5, -783.5, 9, 9, 4.4, WHITE, TILE, HIP), (-247.5, -767.4, 9, 9, 4.4, WHITE, TILE, HIP), (-287.6, -719.6, 9, 9, 4.4, WHITE, TILE, HIP)]),
    'Warsaw Avenue Parking Deck': dict(y=18.2, h=3.17, n=7, style='grey', ins=[(-776.5, -648.0, 7, 0), (-804.8, -728.7, 7, 0)], towers=[(-745.0, -683.7, 8, 8, 4, STONE, FLAT, LEVEL), (-838.0, -685.2, 7, 7, 4, STONE, FLAT, LEVEL)]),
    'Chesapeake Avenue Deck': dict(y=14.2, h=3.17, n=5, style='punched', ins=[(-789.9, -894.2, 6, 0), (-775.6, -884.3, 6, 0), (-726.4, -937.1, 4, 0)], towers=[(-725.6, -943.6, 8, 8, 4.6, BRICK, 'grey', HIP), (-818.6, -915.2, 8, 8, 4.6, BRICK, 'grey', HIP)]),
    'Champions Drive Parking Deck': dict(y=15.3, h=3.17, n=7, style='grey', ins=[(-466.0, -41.6, 7, 0), (-495.5, -121.4, 6, 0)]),
    'Ballard Parking Deck': dict(y=59.3, h=3.1, n=7, style='grey', ins=[(923.3, 338.3, 7, 1), (932.6, 418.0, 7, 1), (905.0, 509.5, 6, 0)]),
}
for _n in DECKS: ADD.pop(_n, None)

# ---------- THE LAKE AREA'S HALLS ----------
# From aerial photos, Google Street View (2019 and 2026) and JMU's own photos. js/lakehalls.js draws windows, fins, bands, porches and grounds on these blocks.
# Hartman Hall: four brick arms round an oval drum, with a lower curved wing of glass between each pair. Corners are roof edges in the photo, in pixels: x = -480 + (px - 151) * .1762, z = 30 + py * .1762,
# moved a little east and south, because the photo was taken from that side. y: the floor at the front door. lake: the ground on the lake side, a storey lower.
HARTMAN = {
    'y': 21.0, 'lake': 18.9, 'top': 16.2, 'wing': 12.2, 'base': 4.3, 'lean': (2.4, 1.3), 'drum': ((512, 529), 22, 14.6, -.14, 20.0), 'eye': (5.6, 3.7, 21.8),
    'arms': {'N': [(610, 287), (672, 312)], 'E': [(755, 590), (737, 648)], 'S': [(437, 738), (382, 712)], 'W': [(290, 480), (318, 420)]},
    'curves': {'NE': [(672, 312), (640, 372), (618, 435), (615, 482), (632, 540), (690, 566), (755, 590)], 'SE': [(737, 648), (680, 622), (620, 610), (560, 622), (510, 650), (470, 690), (437, 738)],
               'SW': [(382, 712), (395, 650), (390, 600), (375, 555), (340, 510), (290, 480)], 'NW': [(318, 420), (375, 440), (430, 447), (490, 432), (545, 395), (585, 345), (610, 287)]},
    'wings': {'SE': [(710, 664), (660, 645), (600, 640), (540, 655), (500, 690), (453, 731)], 'SW': [(376, 696), (374, 645), (366, 590), (343, 540), (302, 500)], 'NW': [(343, 404), (385, 418), (430, 425), (480, 420), (530, 400), (572, 360), (597, 308)]},
    'link': [([(-394, 73.4), (-371.6, 83), (-375.8, 91), (-395.8, 80.6)], 10.4), ([(-386.5, 86.2), (-373.2, 90.7), (-377, 98.8), (-388.2, 94.4)], 7.4)],      # the glass way through to Showker Hall
    'lawn': (-460.6, 141, 14.4, 12.6), 'garden': (-396.5, 158.8, 11.5, 5.2, -.62), 'plaza': (-424.3, 82.6, 6.8),
    'west': [(-484.4, 122), (-485.3, 140), (-486.2, 156), (-487, 171), (-476.5, 184.6), (-470.3, 179.3), (-463.3, 172), (-440.4, 168), (-430.5, 160.5), (-438, 150), (-440, 136), (-448, 120), (-455, 112)]}
# Showker Hall: a tall cross, a three-storey block to the north-east, and low floors between. a runs along the axis (towards Bluestone Drive), b across it. (corners, metres up, style)
SHOWKER = {'mid': (-366, 104), 'axis': (.904, .427), 'y': 22.3, 'door': (14, -14.4),
    'blocks': [([(-25.7, .3), (-13.6, .3), (-13.6, -19.5), (-2.4, -19.5), (-2.4, -6.9), (18.8, -6.9), (18.8, 5.1), (7.3, 5.1), (7.3, 24.1), (-4.3, 24.1), (-4.3, 12.5), (-25.7, 12.5)], 26.4, 'tower'),
               ([(-13.6, -51.5), (-7.8, -62.1), (1.1, -61.6), (7.2, -50.3), (19.3, -50.3), (19.3, -27.7), (4, -27.7), (4, -45.5), (-13.6, -45.5)], 15.2, 'block'),
               ([(-13.6, -45.5), (4, -45.5), (4, -27.7), (14, -27.7), (14, -6.9), (-2.4, -6.9), (-2.4, -19.5), (-13.6, -19.5)], 9.6, 'low'), ([(-19.2, -46.4), (-13.6, -46.4), (-13.6, -37), (-19.2, -37)], 11, 'plain')]}
# Eagle and Shorts: the same plan turned the same way, eight floors and five. door: a point near the inside corner with the way in.
TOWERS = {'Eagle Hall': {'floors': 8, 'lh': 3.12, 'door': (-388, 57)}, 'Shorts Hall': {'floors': 5, 'lh': 3.12, 'door': (-449, 26)}}
# Sonner Admissions Hall: one tall white gable that faces the drive, between two low wings with metal roofs. (corners)
SONNER = {'y': 18.75, 'eave': 4.7, 'pitch': .56, 'hall': [(-521.1, 214.3), (-489.2, 222.0), (-486.0, 209.4), (-517.8, 201.6)], 'wings': [[(-511.6, 203.2), (-508.5, 191.5), (-492.5, 195.7), (-495.5, 207.2)], [(-521.4, 235.4), (-516.2, 215.6), (-499.3, 219.2), (-504.7, 239.8)]]}
# Lakeview Hall: brick below and ribbed cream metal above, a taller block to the west, a plain square tower, and a curved brick front with a porch.
LAKEVIEW = {'y': 16.5, 'tall': [(-673.6, 243.8), (-659.6, 241.4), (-656.8, 250), (-644.6, 248.4), (-642.6, 264.8), (-656.4, 266.6), (-655.4, 277.4), (-667.6, 279.4)], 'tower': [(-646.8, 268.4), (-638.6, 267.4), (-637.2, 278), (-645.4, 279)],
    'front': [(-637.2, 272.4), (-623.7, 273.5), (-624.2, 291.4), (-630.6, 290.8), (-637.6, 287.9), (-646.3, 283), (-645.2, 279.2), (-637.2, 278)], 'porch': [(-631.2, 291.2), (-637.6, 288.2), (-646.9, 283), (-645.2, 279.2), (-637.2, 278), (-630.2, 281)], 'posts': [(-633.2, 289.6), (-638.4, 287.2), (-643, 284.6)], 'door': (-634, 279.4)}
# The Tree Houses and Greek Row: little clusters of steep-roofed units between tall brick walls. They are worked out from each outline.
ROW_HOUSES = ['Cedar House', 'Dogwood House', 'Magnolia House', 'Oak House', 'Alpha Sigma Tau', 'Sigma Kappa', 'Tri-Delta', 'Delta Gamma', 'Kappa Alpha Theta', 'Alpha Sigma Alpha', 'Zeta Tau Alpha', 'Tri-Sigma', 'Alpha Phi', 'Phi Mu', 'Phi Sigma Sigma', 'Alpha Delta Pi']
for _n in ('Showker Hall',): CUT.pop(_n, None)

# Massanutten Hall, from photos and an aerial view. a runs from its corner on South Main Street along the parking row, b comes out towards the cars. Each block: (a0, a1, b0, b1, height, style)
# JMAC 4: one long low storey with its short end on Harrison Street. mid is the middle of the long front, and a runs along it towards the street.
JMAC4 = {'mid': (-834.6, -596.8), 'axis': (.899, .437), 'half': 27.25, 'deep': 9.25, 'door': 5.9, 'walk': (1.15, 3.1)}
# JMAC 2 is its neighbour, built the same way and turned the other way round.
JMAC2 = {'mid': (-836.0, -623.15), 'axis': (-.909, -.418), 'half': 13.75, 'deep': 12.0, 'door': 2.0, 'walk': (1.15, 3.1)}
# Low brick and wood-framed buildings on South Main Street and West Grace Street. mid is on the front wall, a runs along it to the right as you face it from the street, and b comes out of it.
JMAC5 = {'mid': (-796.0, -466.0), 'axis': (.65, -.76), 'half': 8.7, 'deep': 19.7}
TAAZA = {'mid': (-735.0, -549.9), 'axis': (.79, -.61), 'drums': [(-9.4, -2.2, 2.3, 5.4, 'brick'), (9.6, -3.4, 2.9, 5.9, 'dark')]}
# Houses: which way each one faces, and where it stands. 'like' says how js/westside.js draws it. The private ones have no name in the game.
HOMES = {'1077 South Main': dict(at=(-846, -426), axis=(.69, -.72), like='cape', main=(3.6, 99), deep=8.8, eave=2.9, pitch=1.0), 'the tan brick house': dict(at=(-823, -451), axis=(.65, -.76), like='cape', main=(0, 11.4), deep=8.9, eave=2.9, pitch=1.0, private=1),
         'the house with green shutters': dict(at=(-867, -406), axis=(.61, -.79), like='colonial', main=(0, 99), deep=9.4, eave=5.7, pitch=.55, private=1), 'Campus Catholic Ministries': dict(at=(-806, -372), axis=(-.66, .75), like='foursquare', main=(0, 99), deep=99, eave=3.7, pitch=.3)}
STUDIO = {'mid': (-796.15, -1032.35), 'axis': (.493, .870), 'half': 13.3, 'deep': 64, 'annex': 9.5}
WHITESEL = {'mid': (-805.4, -1006.15), 'axis': (-.823, -.568), 'half': 9.6, 'deep': 32.6}
USB = {'arc': [(-697.2, -776.5), (-711.5, -785.8), (-717.3, -788.1), (-724.4, -789.3), (-731.4, -789.1), (-737.5, -787.4), (-743.1, -784.6), (-749.0, -780.4), (-762.3, -760.8)], 'way': (-733.6, -788.6)}
# The light sculpture on the lawn side of Duke Hall: x, z, how far the paving reaches each way, and which way it is turned.
DUKE_LIGHTS = {'at': (-493.8, -694), 'half': 6.4, 'axis': (.766, .643), 'steps': (-486.4, -703.4)}
# King Hall's front, from Street View and an aerial photo. a runs south along the front, b comes out towards Big Jimmy, from the middle of the tower's face.
# The map data draws the tower as part of the hall. It really stands on four legs, with the doors behind it, a tall wing to the south and a portico to the north.
KING = {'mid': (430.0, 15.6), 'axis': (-.087, .996), 'y': 52.45, 'back': -18.5, 'half': 3.5, 'wing': (6.4, 21.8, -3.2, 15.0), 'lobby': (-9.6, 6.4, -10.5, 12.2), 'open': 8.2, 'legs': 6.3, 'tower': 23.6, 'beam': (-6.4, -8.2), 'cols': (-15.9, -9.2),
        'plaza': [(441, -4), (430.3, 3.2), (426.6, 6.4), (413, 3.6), (410.2, 10), (409, 17.6), (409.2, 25), (410.4, 31), (417, 33.8), (427.4, 38.4), (430, 37.6), (434, 22), (446, 20), (446, 5)],
        'edge': [(412.0, 6.0), (410.2, 10), (409, 17.6), (409.2, 25), (410.2, 30.2)], 'seat': [(439.6, -3.2), (430.3, 3.2), (426.6, 6.4)], 'pines': [(447.6, -9.5, 1, .62), (441.8, -8.6, 1, .5), (446.4, -16.5, 1, .7)]}
MASSANUTTEN = {'mid': (-769.9, -497.1), 'axis': (-.764, -.645), 'y': 18.7, 'door': (27.7, 1.1), 'side': (0, -14.1),
               'blocks': [(0, 32.6, -27, 0, 8.6, 'main'), (32.6, 51.6, -25.3, 0, 6.5, 'wing'), (-.5, 8.8, -7.6, .6, 10.2, 'corner'), (22.8, 32.6, -6, 1.1, 10.2, 'entry')],
               'wells': [(15.2, -13.9, 12.4, 7.4, 8.6), (39.5, -15.8, 11.4, 7.4, 6.5)], 'step': (21.6, 33.0, 1.1, 4.2)}

# ---------- THE SCIENCE BUILDINGS' DOORS ----------
# King Hall, EnGeo and Physics/Chemistry are one building with eight ways in. Each: where the door is on the wall, and which way it faces. King's front doors are in KING.
SCIENCE = {'front': ('Engineering/Geosciences Building', (550.8, 33.35, -.09, .996)),
           'doors': {'court': (491.3, 27.2, .09, .996), 'south': (550.8, 33.35, -.09, .996), 'lane': (582.9, 15.2, .998, .06), 'north': (616.2, -8.2, .09, -.996), 'dock': (496.6, 8.35, .087, -.996), 'dockk': (486.05, -2, .997, .075)},
           # The loading dock: its floor, and steps down at the end by King Hall. x and z of the middle of the wall side, how wide, how deep, how high.
           'dock': {'mid': (498.7, 8.5), 'w': 13.0, 'd': 3.0, 'up': 1.09}, 'alley': [(480, -21), (512, -24), (513, 12), (480, 12)]}

# ---------- CARRIER LIBRARY, REOPENED IN 2026 ----------
# The outline comes from the library's own floor maps, the heights from its published elevations, and the looks from JMU's photos. The 1939 hall keeps its walls and porch.
# lib(s, t): s runs back from the old front, t runs north-east along it, in metres from the hall's west corner.
def lib(s, t): return (-356.2 + .7433 * s + .6703 * t, -506.7 + .6690 * s - .7420 * t)
LIBRARY = {'y': 38.22, 'old': [(-356.2, -506.7), (-325.7, -540.4), (-297.5, -515.1), (-328.4, -481.7)], 'mid': lib(60.6, 33), 'axis': (.7433, .6690), 'r': 30.6, 'arc': (0, 1.381), 'low': -4.5,
    'core': [(45.7, 10), (45.7, 36), (41.9, 36), (41.9, 57.9), (36, 57.9), (36, 70.7), (77.6, 70.7), (77.6, 50.9), (81.5, 50.9), (84, 45.9), (84, 43.6), (86, 43.6), (86, 30), (60.6, 30), (60.6, 10)],
    'link': [(37.95, 6), (45.7, 6), (45.7, 36), (41.9, 36), (41.9, 39.6), (37.95, 39.6)], 'towers': [[(45.7, -2.2), (60.6, -2.2), (60.6, 10), (45.7, 10)], [(86, 27.3), (94.5, 27.3), (94.5, 43.6), (86, 43.6)]],
    'jones': [(33.5, 70.7), (80, 70.7), (80, 88.3), (33.5, 88.3)], 'tops': dict(core=14.9, link=8.8, tower=16.7, jones=12.7)}

# ---------- THE EAST CAMPUS LAND BRIDGE ----------
# Driver Drive runs through a wide arch of corrugated steel, with a path and planting over it. From Google Street View and an aerial photo.
# a, b: the middle of the road at the north face and at the south foot.  crown: how far along the arch's top reaches.  wall: the north face, as (metres to the west, metres south of a, height of its top)
LANDBRIDGE = {'a': (390.7, 418.3), 'b': (401.8, 461.9), 'w': 16.6, 'h': 6.6, 'crown': 34, 'top': 46.2, 'half': 6.5, 'fall': .36,
    'path': [(289, 400, 45.5), (303.5, 400.6, 45.7), (316, 403.2, 45.8), (334, 411.1, 45.9), (348.1, 421.2, 46.0), (355.4, 427.8, 46.1), (367.1, 434.8, 46.2), (375.9, 436.7, 46.3), (384.7, 437.2, 46.4), (397.5, 434.9, 46.4), (428.6, 426.3, 46.1), (437.1, 423.5, 45.9), (447, 419.9, 45.6), (454.2, 416.6, 45.4), (461.1, 409.8, 45.1), (466, 400.9, 45.0), (470.6, 388.5, 46.7)],
    'wall': [(-20.5, -.9, 44.6), (-13, 0, 45.5), (-8, 0, 45.6), (0, 0, 45.6), (8, 0, 45.6), (10.7, -1.3, 45.5), (14.5, -2.3, 45.3), (18.7, -3.6, 44.9), (22.5, -7.4, 44.5)]}

# ---------- THE STAIRS UP TO KING HALL ----------
# Two wide concrete stairs climb the lawn from the service road, each in flights of seven steps with landings between. From Google Street View and an aerial photo. top: the middle of the top step. way: downhill
KING_STEPS = [dict(top=(409.9, 31.0), way=(-.9596, .2808), w=5.6, foot=(382.7, 38.9), pave=[(409.1, 28.2), (412, 25), (416, 33.2), (410.7, 33.9)]),
              dict(top=(406.8, -1.5), way=(-.8991, -.4378), w=5.4, foot=(387.7, -10.8), pave=[(408.1, -4.0), (414.5, 1.0), (413.4, 5.5), (411.8, 7.6), (405.6, 1.0)])]

# ---------- OPEN FIELDS ----------
# No tree is planted here. Hanson Field is the big lawn west of Hanson Hall, traced from a USGS aerial photo: open grass, with trees only past its south and east edges.
# ---------- THE ARBORETUM ----------
# From JMU's map of the Arboretum (2023), its tour of the Plecker Pond loop (2025), its photos and an aerial photo of November 2026. js/arbor.js draws it.
# bridge, boardwalk: from, to, how much higher the middle is, and how wide. The rest: the middle of each place, (x, z).
ARBOR = {'mid': (590, 560), 'bridge': ((625.2, 573.6), (619.6, 588.0), .75, 2.3), 'boardwalk': ((594.5, 556.2), (588.6, 544.4), 0, 2.2), 'patio': (612.4, 571.2), 'willow': (605.4, 564.6), 'pavilion': (664, 538.5), 'stage': (490.5, 536), 'terrace': (488.5, 584), 'herbs': (632, 482), 'perennials': (536, 566), 'sycamore': (577.5, 603.5),
         'clear': [[(608, 568), (614, 563), (620, 571), (616, 577)], [(584, 540), (596, 540), (600, 558), (588, 562)], [(617, 570), (628, 570), (627, 592), (615, 592)], [(656, 531), (672, 531), (672, 546), (656, 546)], [(483, 529), (498, 529), (498, 543), (483, 543)], [(484, 579), (493, 579), (493, 589), (484, 589)], [(618, 462), (647, 462), (647, 486), (618, 486)], [(600, 560), (610, 560), (610, 569), (600, 569)]]}
# Paving that the map data leaves out, from aerial photos of November 2026: round the Atlantic Union Bank Center and its deck, and in front of Mr. Chips.
PAVED = {'plaza': [[(608.2, 570.2), (611, 567.2), (615.5, 569), (618.2, 573.2), (616, 575.8), (611.2, 573.8)], [(485, 533.5), (489, 530.5), (494, 531.5), (496.5, 536), (494, 540.5), (488.5, 541.5), (485, 538.5)], ring(488.5, 584, 3.6, 3.6, 18), [(659, 534.5), (669, 534.5), (669, 542.5), (659, 542.5)], [(788.5, 317), (805.3, 303.4), (818.9, 280), (824.8, 270.3), (836.5, 280), (827.5, 285.9), (824.8, 299.5), (838.5, 322.9), (846.3, 336.6), (853, 369.7), (861.8, 408.7), (868.5, 455.5), (874, 505), (868, 508), (856, 463.3), (850.9, 424.3), (841, 419.5), (819, 358), (806, 331)],
                   [(-133.4, -311.8), (-128, -318.3), (-121.2, -320.6), (-112.9, -322.9), (-87.6, -333.6), (-86.8, -331.4), (-111, -321.2), (-110.9, -314.4), (-121.2, -315.4), (-127.6, -307)]],
         'beds': [[(834.5, 364), (839, 361), (845, 372), (848, 388), (843, 391), (838, 381)], [(849.5, 418), (854, 414), (857.5, 428), (856, 436), (852, 434)], [(851, 444), (858, 440), (861, 455), (861, 468), (856, 466)]],
         'dock': [[(745, 469), (756.5, 455.3), (788, 461), (815, 490), (803, 507)], [(799.5, 506), (817, 492.6), (842, 513.7), (881, 541), (902, 560), (886, 562), (847, 556), (820, 541)]], 'park': [[(-130, -306.6), (-121.2, -314.9), (-110.6, -313.2), (-106.5, -309.6), (-123, -301.6)]]}
# The JMU Letters in front of the Union, from photos on JMU's site, Street View and an aerial photo of November 2026: the slab they stand on, and a walk from it to the trail. a runs along the letters, and b comes out of their front.
LETTERS = {'mid': (-136.64, -374.42), 'turn': .125, 'slab': (-4.15, 4.15, -1.35, 1.75), 'walk': [(-3.9, 1.7), (-2.1, 2.5), (-1.3, 3.8), (-1.35, 5.4), (-1.9, 7.2), (-3.0, 9.0), (-4.6, 10.6), (-4.6, 12.2), (4.4, 8.4), (4.4, 7.0), (2.4, 6.2), (1.35, 5.0), (1.3, 3.7), (2.1, 2.5), (3.9, 1.7)]}
OPEN = {"the lawn below the Union's patio": [(-206, -352), (-184, -377), (-172, -385), (-146, -388), (-146, -378), (-160, -376), (-172, -371), (-184, -360), (-194, -350)], 'the JMU Letters': [(-146, -389), (-121, -389), (-121, -364), (-146, -360)], **{f'the Arboretum {i}': q for i, q in enumerate(ARBOR['clear'])}, 'Hanson Field': [(-135, -153), (-96, -153), (-92, -112), (-92, -100), (-100, -93), (-100, -68), (-135, -68)], "D-Hall's garden": [(-308.6, -301.3), (-282.9, -332.0), (-268.7, -320.1), (-294.4, -289.4)], "D-Hall's long window": [(-383.6, -355.0), (-352.1, -392.6), (-339.8, -382.3), (-371.3, -344.8)], 'the lawn behind Harrison Hall': [(-535.5, -406.5), (-554.6, -421.8), (-542.5, -437.1), (-523.3, -421.8)]}
