"""The shape of each JMU building above the ground: which parts are taller, and what sits on the roof.

Outlines come from OpenStreetMap. The rest was read off JMU's campus map (map.jmu.edu) by eye, with a metre grid laid over it.
Floors for residence halls come from JMU Residence Life. Everything is in metres.

That map looks down at an angle: something h metres up is drawn 0.75 * h metres too far north. Points in ADD and EXTRA are the
corners of a ROOF as drawn there, and build_world.py slides them back south. Points in CUT are on the ground, so they need no change.
"""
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
    'Hotel Madison': (8, 29, PALE, FLAT, LEVEL), 'Mason Street Parking Deck': (4, 13, DECK, FLAT, LEVEL), 'Anthony Seeger Hall': (2, 8, BRICK, FLAT, LEVEL), 'University Services Building': (2, 9, BRICK, FLAT, LEVEL), 'Apartments on Grace': (4, 13, BRICK, GREY, HIP),
    'Warsaw Avenue Parking Deck': (6, 19, DECK, FLAT, LEVEL), 'Chesapeake Avenue Deck': (6, 19, DECK, FLAT, LEVEL),
    # West Campus
    'Memorial Hall': (2, 10, BUFF, FLAT, LEVEL), 'Memorial Hall Arts Complex': (1, 5.5, BRICK, FLAT, LEVEL), 'Massanutten Hall': (3, 11, BRICK, FLAT, LEVEL), 'Foundation Hall': (5, 18, BRICK, LIGHT, LEVEL), 'Harrisonburg Army National Guard': (1, 7, BRICK, FLAT, LEVEL),
    # Stadium
    'Champions Drive Parking Deck': (6, 19, DECK, FLAT, LEVEL), 'Godwin Hall': (3, 12, BRICK, FLAT, LEVEL), 'Bookstore': (2, 7, BRICK, SLATE, HIP), 'Power Plant': (2, 8, BRICK, TILE, HIP),
    # Lake
    'Shorts Hall': (5, 15.5, BRICK, FLAT, LEVEL), 'Eagle Hall': (8, 25, BRICK, FLAT, LEVEL), 'Showker Hall': (5, 20, BRICK, LIGHT, LEVEL), 'Lakeview Hall': (2, 8, BRICK, FLAT, LEVEL), 'Sonner Admissions Hall': (2, 9, STONE, BROWN, HIP),
    # Village and Hillside
    'Potomac Hall': (5, 16.5, BRICK, SLATE, HIP), 'The Hub': (2, 10, METAL, LIGHT, HIP), 'Cardinal House': (1, 4, BRICK, SLATE, HIP),
    # Across I-81
    'University Recreation Center (UREC)': (2, 11, TAN, FLAT, LEVEL), 'Convocation Center': (2, 9, BRICK, FLAT, LEVEL), 'Paul Jennings Hall': (5, 17, TAN, LIGHT, LEVEL), 'East Campus Power Plant': (2, 9, PALE, FLAT, LEVEL),
    'Chandler Hall': (5, 16.5, PALE, FLAT, LEVEL), 'Chesapeake Hall': (5, 16.5, PALE, FLAT, LEVEL), 'Shenandoah Hall': (6, 19, PALE, FLAT, LEVEL), 'East Campus Dining Hall (E-Hall)': (2, 11, PALE, FLAT, LEVEL), 'Atlantic Union Bank Center': (3, 14, TAN, LIGHT, LEVEL),
    'King Hall': (4, 17, PALE, FLAT, LEVEL), 'Engineering/Geosciences Building': (5, 21, PALE, FLAT, LEVEL), 'Physics/Chemistry Building': (5, 21, PALE, FLAT, LEVEL), 'Bioscience Building': (5, 20, PALE, FLAT, LEVEL), 'Rose Library': (2, 11, GLASS, GREY, LEVEL),
    'Festival Conference and Student Center': (2, 9, PALE, FLAT, LEVEL), 'Leeolou Alumni Center': (2, 9, PALE, FLAT, LEVEL),
    'Miller Hall': (3, 13, STONE, FLAT, LEVEL), 'Carrier Library': (4, 15, STONE, FLAT, LEVEL),
}

# Parts of an outline that differ from the rest. Points on the ground: (corners, floors, metres, wall, roof, shape)
CUT = {
    'Duke Hall': [([(-452.5, -674), (-416.7, -716), (-399.4, -702.6), (-435.2, -660)], 3, 12.5, STONE, TILE, HIP)],
    'Miller Hall': [([(-434, -622), (-421, -643), (-372, -610), (-409, -600)], 2, 8, STONE, FLAT, LEVEL)],
    'Carrier Library': [([(-361, -509), (-329, -542), (-301, -516), (-328, -485)], 3, 12.5, STONE, TILE, HIP)],
    'Student Success Center': [([(-275, -700), (-197, -665), (-150, -700), (-180, -780), (-290, -760)], 4, 16, PALE, FLAT, LEVEL)],
    'Hotel Madison': [([(-427, -852), (-389, -894), (-347, -855), (-388, -810), (-403, -834)], 2, 10, BRICK, FLAT, LEVEL)],
    'Memorial Hall': [([(-974, -1212), (-945, -1230), (-911, -1192), (-945, -1166)], 2, 11, BUFF, FLAT, LEVEL), ([(-905, -1118), (-800, -1180), (-812, -1202), (-846, -1181), (-868, -1217), (-886, -1206), (-868, -1172), (-912, -1145)], 3, 14, BUFF, FLAT, LEVEL)],
    'Showker Hall': [([(-374, 20), (-318, 20), (-318, 90), (-350, 90), (-374, 62)], 2, 11, BRICK, LIGHT, LEVEL)],
    'Paul Jennings Hall': [([(179, 390), (198, 383), (199, 404), (180, 408)], 2, 8, TAN, LIGHT, LEVEL)],
    'Chandler Hall': [([(681.5, 205), (723, 205), (723, 231), (681.5, 231)], 2, 7, PALE, FLAT, LEVEL)],
    'Chesapeake Hall': [([(578.4, 239), (618, 217.6), (620, 228), (609, 246), (595, 249), (588, 236)], 2, 7, PALE, FLAT, LEVEL)],
    'Shenandoah Hall': [([(518, 286.7), (524, 306), (517, 322), (499, 330), (492, 324), (500, 304), (502.5, 296.6), (513, 282.7)], 2, 7, PALE, FLAT, LEVEL)],
    'East Campus Dining Hall (E-Hall)': [([(585, 358.5), (613.6, 338), (623, 374), (608, 388)], 1, 7, PALE, FLAT, LEVEL)],
    'Atlantic Union Bank Center': [([(786, 459), (840, 426), (845, 471), (816, 494)], 2, 12, BRICK, LIGHT, LEVEL)],
    'Engineering/Geosciences Building': [([(557, 39), (591, 22), (589, 61), (569, 67)], 2, 13, METAL, LIGHT, LEVEL)],
    'Bioscience Building': [([(681, 89), (705, 80.5), (724, 81), (717, 109), (693, 108), (686, 97)], 1, 6, GLASS, SLATE, LEVEL)],
    'Rose Library': [([(869, -2), (919.5, -2), (919.5, 31), (869, 31)], 5, 21, BRICK, FLAT, LEVEL)],
}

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
    'Grafton-Stovall Theatre': [([(-190, -450), (-181, -461), (-170, -451), (-180, -439)], 10, 13.5, BRICK, SLATE, LEVEL)],
    'Grace Street Parking Deck': [(box(-146.8, -549.5, 7, 7, 0.76), 0, 27.5, DARK, FLAT, LEVEL)],
    'Student Success Center': [([(-225, -661), (-217, -666), (-210, -658), (-219, -652)], 0, 28, PALE, FLAT, LEVEL), (box(-259, -678, 11, 9, QUAD), 23, 28, BRICK, LIGHT, GABLE), (box(-249, -735, 17, 13, QUAD), 16, 20, PALE, FLAT, LEVEL)],
    'Health and Behavioral Studies': [([(-196, -704), (-178, -720), (-160, -702), (-178, -686)], 25, 29, WHITE, FLAT, LEVEL)],
    'Holland Yates Hall': [([(-314, -732), (-311.5, -735), (-267, -697), (-269.5, -694)], 5.4, 9.2, GLASS, FLAT, LEVEL)],
    'Mason Street Parking Deck': [(box(-325, -841, 9, 9, QUAD), 0, 17, WHITE, TILE, HIP), (box(-364, -794, 9, 9, QUAD), 0, 17, WHITE, TILE, HIP), (box(-252, -778, 9, 9, QUAD), 0, 17, WHITE, TILE, HIP), (box(-291, -733, 9, 9, QUAD), 0, 17, WHITE, TILE, HIP)],
    'Hotel Madison': [(box(-460, -829, 9, 9, QUAD), 0, 31, PALE, TILE, HIP), (box(-433.5, -811, 9, 9, QUAD), 0, 31, PALE, TILE, HIP), (box(-406, -847, 10, 10, QUAD), 0, 31, PALE, TILE, HIP)],
    'Miller Hall': [([(-411, -653), (-406, -659), (-368, -629), (-374, -622)], 13, 15.5, STONE, FLAT, LEVEL)],
    'Forbes Center for the Performing Arts': [([(-660, -727), (-636, -708), (-668, -667), (-690, -688)], 11, 16, GLASS, TILE, HIP), ([(-632, -701), (-619, -684), (-637, -664), (-651, -674)], 0, 13, STONE, TILE, HIP), ([(-724, -633), (-692, -608), (-705, -592), (-739, -618)], 0, 14, STONE, TILE, HIP), ([(-708, -668), (-682, -650), (-691, -639), (-715, -656)], 11, 25, WHITE, FLAT, LEVEL)],
    'Memorial Hall': [([(-879, -1269), (-860, -1236), (-887, -1215), (-906, -1249)], 10, 18, WHITE, FLAT, LEVEL), (box(-874, -1181, 3), 14, 23, BUFF, FLAT, LEVEL)],
    'Memorial Hall Arts Complex': [([(-954, -1385), (-921, -1372), (-932.5, -1349), (-961, -1361)], 5, 11, BRICK, FLAT, LEVEL)],
    'Godwin Hall': [([(-277.4, -156.5), (-259, -161), (-246.5, -110), (-265, -102.5)], 12, 16, BRICK, FLAT, LEVEL)],
    'University Recreation Center (UREC)': [([(57, 75), (121, 53), (134, 90), (70, 112)], 5.8, 9.4, TAN, SLATE, HIP), ([(63, 119), (149, 90), (162, 127), (75, 153)], 5.8, 9.4, TAN, SLATE, HIP), (box(97, 71, 34, 5, -0.33), 9.4, 15.8, GLASS, LIGHT, GABLE), (box(114, 109, 44, 5, -0.33), 9.4, 16.3, GLASS, LIGHT, GABLE), (box(82, 62.5, 7, 7, -0.33), 1, 4, GLASS, LIGHT, HIP)],
    'East Campus Dining Hall (E-Hall)': [(ring(629, 324, 7.5), 0, 16, GLASS, FLAT, LEVEL)],
    'Atlantic Union Bank Center': [([(781, 342.5), (804.4, 343.4), (825.4, 365.7), (826.7, 384), (813.7, 415), (785.8, 435), (748.7, 434.3), (730.7, 413.5), (730, 382.6), (747, 378.6), (776.5, 352.6)], 14, 21, METAL, LIGHT, LEVEL)],
    'King Hall': [([(431, -10), (438, -10), (438, -3), (431, -3)], 0, 24, PALE, FLAT, LEVEL), (box(462, -26, 14, 12), 17, 21, PALE, FLAT, LEVEL), (box(462, 17, 12, 18), 17, 20, PALE, FLAT, LEVEL)],
    'Engineering/Geosciences Building': [(box(552, -3, 9, 9), 21, 24, PALE, FLAT, LEVEL), (box(513, 14, 28, 8, 0.07), 21, 24, PALE, FLAT, LEVEL)],
    'Physics/Chemistry Building': [(box(617, -8, 8, 18), 21, 25, METAL, LIGHT, LEVEL), (box(615, 41, 11, 20), 21, 25, METAL, LIGHT, LEVEL)],
    'Bioscience Building': [(box(698, 34, 15, 56, 0.09), 20, 23.5, PALE, FLAT, LEVEL)],
    'Rose Library': [(box(890, -5, 28, 18), 21, 25, METAL, LIGHT, LEVEL)],
    'Festival Conference and Student Center': [([(802, 133), (830, 137), (826, 174), (795, 172)], 9, 15, PALE, FLAT, LEVEL), (ring(757, 151, 14.5), 0, 11, PALE, FLAT, LEVEL)],
    'The Hub': [(box(197, -358, 48, 5, -0.24), 0, 8, METAL, SLATE, LEVEL)],
    'Burruss Hall': [(box(-325, -613, 11, 11, QUAD), 0, 14, STONE, FLAT, LEVEL)],
    'Warsaw Avenue Parking Deck': [(box(-745, -701, 8, 8, QUAD), 0, 23, STONE, FLAT, LEVEL), (box(-838, -702, 7, 7, QUAD), 0, 23, STONE, FLAT, LEVEL)],
}

# A big roof set in from the walls: (how far in, bottom, top, wall, roof, shape)
INSET = {'Convocation Center': (9, 9, 11, BRICK, GREY, HIP)}

# Whole buildings the map data doesn't have yet. Roof corners as drawn: (name, section, corners, floors, bottom, top, wall, roof, shape)
EXTRA = [
    ('Hartman Hall', 'The Lake Area', [(-453.2, 92.6), (-437.8, 96.3), (-422.3, 93.8), (-408.5, 82.4), (-399.8, 67.9), (-389.3, 72.2), (-394.6, 87), (-394.3, 100.9), (-385.3, 114.8), (-374.5, 121), (-375.1, 138), (-386.9, 130.9), (-399.2, 130.2), (-411.5, 135.5), (-423.3, 150.9), (-437.8, 142.6), (-434.7, 130.2), (-438.4, 114.8), (-444.6, 104), (-454.1, 100.9)], 4, 0, 16, 'cobrick', LIGHT, LEVEL),
    (None, 'Hartman Hall', ring(-415.6, 108.6, 21.6, 16, 28, -0.1), 1, 0, 20.5, GLASS, LIGHT, LEVEL),
    (None, 'Hartman Hall', ring(-415.6, 106.5, 5.6, 4.2, 18), 1, 20.5, 22, GLASS, LIGHT, LEVEL),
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
    (None, 'University Park', [(-97.8, 1534), (-86.4, 1529), (-62.6, 1595), (-72.5, 1599)], 1, 0, 6, STONE, TEAL, GABLE),
    (None, 'University Park', [(-108, 1508), (-98, 1503), (-90.4, 1525), (-100.3, 1529.5)], 1, 0, 5, STONE, TEAL, GABLE),
    (None, 'University Park', [(-64, 1607), (-52.4, 1602), (-43, 1622), (-54, 1627)], 1, 0, 5, STONE, TEAL, GABLE),
]

# Halls made of gabled blocks. Each block: (x0, x1, z0, z1, floors) in the hall's own directions, about its middle. The ridge runs along z.
GABLES = {
    'Hillside Hall': (86.1, (-41.0, -463.6), TAN, BROWN, [(-7.5, 4.1, -57.5, -28.7, 3), (-12.9, 0.1, -28.7, 12.5, 4), (-7.4, 4.7, 12.5, 56.9, 3), (0.1, 20.6, -6.2, 18.9, 2)]),
    'Bell Hall': (86.0, (72.5, -508.0), TAN, BROWN, [(-13.3, -0.8, -34.2, -0.7, 3), (-6.3, 5.3, -0.7, 38.7, 4), (4.6, 20.4, -11.6, 5.7, 2)]),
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
WARREN = {'mid': (-203.4, -383.6), 'axis': (0.645, -0.764), 'half': (21.0, 14.7), 'ends': 4.2, 'glass': 5.0, 'top': 11.0, 'tower': (15.5, -11.5, 8, 8, 14.5)}
TAYLOR = {'mid': (-143.3, -408.2), 'axis': (0.996, -0.0885), 'half': (18.2, 10.6), 'crown': 12.4, 'top': 15.4}
# D-Hall's front faces the train tracks. floor: up to the terrace. roof: how far the big roof reaches: along from, to, out from, to.
DHALL = {'mid': (-299.7, -313.45), 'axis': (0.6424, -0.7664), 'half': 24.6, 'y': 30.7, 'floor': 5.2, 'eave': 13.4, 'terrace': 7.5, 'clock': 18.4, 'roof': (-24.4, 27.5, -58, -5.6)}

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
WIDER = {819919106: 3.4, 431598688: 3.4}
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
TREES = [(-370.6, -705.4, 2, .5), (-364.6, -698.5, 2, .5), (-357.6, -693.8, 0, .5), (-352.2, -685.1, 0, .5), (-346.2, -679.7, 2, .5), (-340.1, -673.9, 0, .5)]      # small trees on Holland Yates Hall's lawn. (x, z, kind, size)
LAMPS = [(-367.6, -701.6), (-354.4, -690.0), (-343.0, -679.4), (-333.6, -668.4)]
# Sand volleyball courts that the map data leaves out, measured on an aerial photo: the middle, which way it runs, length, width.
SAND = [(-455.6, 70.3, -0.433, 0.901, 18.4, 9.4), (543.6, 390.9, 0.2395, 0.971, 19.1, 9.2)]
