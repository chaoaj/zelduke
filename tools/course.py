"""The disc golf course in University Park. Tees and baskets were read from the course map JMU links to, and each
basket was then moved along its line until the throw is as long as the official scorecard says.
Scorecard: https://www.jmu.edu/recreation/sports/informal-recreation/discgolf.shtml
Every hole has two baskets: A is the short one and B is the long one. Distances are in feet.
The scorecard has no 3B, so that distance is measured from the map.
On hole 4 the map and the scorecard disagree about which basket is which, so the nearer one gets the shorter distance."""
FT = .3048
AT = lambda px, py: (386.3 + (px - 787) * .545, 1076 + (py - 624) * .545)      # the middle of the cul-de-sac is at pixel (787, 624)
HOLES = [  # tee, then basket A and basket B: pixel on the map, feet, par
    ((853, 522), ((856, 355), 324, 3), ((825, 297), 424, 4)), ((789, 318), ((811, 478), 265, 3), ((758, 486), 315, 3)), ((742, 433), ((681, 288), 311, 3), ((605, 311), 328, 3)),
    ((615, 351), ((475, 280), 297, 3), ((434, 311), 383, 3)), ((514, 240), ((696, 216), 360, 3), ((735, 173), 414, 4)), ((825, 171), ((911, 341), 325, 3), ((981, 379), 453, 4)),
    ((908, 398), ((995, 508), 273, 3), ((1071, 533), 359, 3)), ((1022, 550), ((1120, 655), 281, 3), ((1097, 700), 287, 3)), ((1042, 728), ((954, 603), 296, 3), ((870, 603), 427, 4))]

def holes():
    """Each hole as [tee x, tee z] and two baskets [x, z, feet, par], in the game's metres."""
    out = []
    for t, *bs in HOLES:
        x, z = AT(*t); row = []
        for q, ft, par in bs:
            a, b = AT(*q); k = ft * FT / ((a - x) ** 2 + (b - z) ** 2) ** .5; row.append([round(x + (a - x) * k, 2), round(z + (b - z) * k, 2), ft, par])
        out.append({'t': [round(x, 2), round(z, 2)], 'b': row})
    return out
