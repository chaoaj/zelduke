"""The houses on Monument Avenue, west of Purcell Park. Shapes come from the map data, an aerial photo and Google Street View.

They are private homes, so they have no names or numbers here or in the game. js/avenue.js draws their windows, porches and doors.
Each house has its own directions. a runs along its front, to the right as you face it from the street. b comes out of the front, so the
house itself is at b below zero. Everything is in metres.
  at      a point inside the house, or the middle of its front when the map data leaves it out
  axis    which way a runs    size  only for houses the map data leaves out: width and depth
  rise    how far the ground floor is above the lawn
  parts   (a0, a1, b0, b1, eave, pitch, ridge, walls, wall colour, roof colour). ridge: a (along the front), b (front to back) or hip
  roofs   roofs that reach over a porch, in the same order. The wall colour is for their gable ends
  floors  raised floors to walk on: (a0, a1, b0, b1)      steps  (a, b, width): steps down from there to the lawn
  walk    where the path to the street starts, as (a, b)      drive  (a0, a1, how far back, kind)
  link    paving that joins the steps to a path that starts somewhere else: (a0, a1, b0, b1)
"""
SILVER, SHINGLE, DARK, WARM = '#cfd4d6', '#74777a', '#4b4e52', '#6c655f'
def house(at, axis, rise, parts, **more): return dict(at=at, axis=axis, rise=rise, parts=parts, **more)
AVENUE = {
    # ---------- the west side, from north to south ----------
    'avenue w1': house((-1043.4, 531.9), (-.444, -.896), .5, [(-7.4, 7.4, -9.7, 0, 2.75, .3, 'a', 'brick', '#744236', '#5b5551')], steps=[(-2.6, 0, 1.7), (2.6, 0, 1.7)], walk=[(-2.6, 1.6), (2.6, 1.6)], drive=(8.4, 11.6, -4, 'drive')),
    'avenue w2': house((-1033.2, 552.9), (-.563, -.827), .6, [(-5.35, 5.35, -14.4, -2.4, 2.8, .72, 'b', 'siding', '#dfe0dc', '#878e99')], roofs=[(-5.35, 5.35, -2.5, 0, 2.6, .1, 'hip', 'siding', '#e8e6df', '#878e99')], floors=[(-5.35, 5.35, -2.4, 0)], steps=[(0, 0, 1.8)], walk=[(0, 1.6)]),
    'avenue w3': house((-1024.4, 572.0), (-.521, -.853), .6, [(-5.55, 5.55, -13.2, -2.5, 2.85, .02, 'hip', 'siding', '#e2e2dd', '#74777a')], roofs=[(-5.55, 5.55, -12.4, 0, 2.85, .56, 'a', 'siding', '#e2e2dd', '#74777a')], floors=[(-5.55, 5.55, -2.5, 0)], steps=[(0, 0, 1.9)], walk=[(0, 1.6)]),
    'avenue w4': house((-1017.4, 591.7), (-.695, -.719), .72, [(-5, 5, -12.4, -2.5, 2.9, .02, 'hip', 'brick', '#6e3f34', SILVER), (-4.6, 4.6, -17, -12.4, 2.5, .18, 'hip', 'siding', '#c9cbc8', SILVER)], roofs=[(-5, 5, -12.4, 0, 2.9, .6, 'a', 'brick', '#6e3f34', SILVER)],
        floors=[(-5, 5, -2.5, 0)], steps=[(0, 0, 2.9)], walk=[(0, 1.9)], drive=(5.8, 8.6, -7, 'drive')),
    'avenue w5': house((-1007.6, 607.9), (-.632, -.775), .55, [(-4, 2.4, -13.3, 0, 2.7, .78, 'b', 'siding', '#e3e4e1', DARK), (2.4, 5.2, -8, -1.4, 2.6, .5, 'a', 'siding', '#e3e4e1', DARK)], floors=[(0, 2.4, 0, 1.5)], steps=[(1.2, 1.5, 1.4)], walk=[(1.2, 2.8)]),
    'avenue w6': house((-1000.5, 625.7), (-.655, -.756), .5, [(-4.3, 4.3, -7.6, 0, 2.7, .84, 'a', 'siding', '#e4e4df', '#b3b8bc'), (-3.2, 3.2, -14.9, -7.6, 2.5, .6, 'b', 'siding', '#e4e4df', '#b3b8bc')], steps=[(0, 0, 2.2)], walk=[(0, 1.8)], drive=(5.4, 8.6, -14, 'apron')),
    'avenue w7': house((-990.0, 638.0), (-.636, -.772), .5, [(-4.5, 4.5, -7.2, 0, 2.6, .66, 'a', 'siding', '#e3e7e8', WARM), (-3.4, 3.4, -11, -7.2, 2.3, .22, 'b', 'siding', '#e3e7e8', '#d5d7d6')], steps=[(.3, 0, 2.1)], walk=[(.3, 1.8)]),
    'avenue w8': house((-977.9, 670.7), (-.641, -.767), .3, [(-8.75, -2.4, -8.3, 0, 2.7, .5, 'b', 'siding', '#dcdcd4', SHINGLE), (-2.4, 8.75, -8.3, -2.4, 2.7, .02, 'hip', 'siding', '#dcdcd4', SHINGLE), (1.35, 8.75, -13.4, -8.3, 2.5, .4, 'b', 'siding', '#dcdcd4', SHINGLE)],
        roofs=[(-2.5, 8.75, -8.3, 0, 2.7, .42, 'a', 'siding', '#dcdcd4', SHINGLE)], floors=[(-2.4, 8.75, -2.4, 0)], steps=[(2.2, 0, 1.4)], walk=[(2.2, 1)], drive=(-8.6, -2.6, 1, 'apron')),
    'avenue w9': house((-965.1, 693.8), (-.704, -.710), .15, [(-6.7, 6.7, -10, 0, 5.0, .32, 'a', 'siding', '#d9dddd', '#86888a'), (-3, 5, -14.8, -10, 4.4, .2, 'b', 'siding', '#d9dddd', '#86888a')], walk=[(2.3, .2)]),
    'avenue w10': house((-957.9, 715.3), (-.667, -.745), .5, [(-7.75, 7.75, -8.2, 0, 2.75, .36, 'hip', 'siding', '#d6cbb0', '#7d7468'), (-4.6, 1.4, -16.4, -8.2, 2.6, .36, 'b', 'siding', '#d6cbb0', '#7d7468')], roofs=[(-6.4, -1.4, -4, 1.7, 2.7, .42, 'b', 'siding', '#d6cbb0', '#7d7468')],
        floors=[(-6.4, -1.4, 0, 1.7)], steps=[(-3.0, 1.7, 1.5)], walk=[(-3.0, 2.9)], drive=(-11.6, -8.4, 0, 'drive')),
    'avenue w11': house((-943.1, 730.9), (-.672, -.741), .7, [(-4.25, 4.25, -11.7, -2.2, 2.9, .02, 'hip', 'brick', '#7a4437', '#5d6064')], roofs=[(-4.25, 4.25, -11.7, 0, 2.9, .55, 'b', 'siding', '#e2e1da', '#5d6064')], floors=[(-4.25, 4.25, -2.2, 0)], steps=[(1.6, 0, 1.8)], walk=[(1.6, 1.8)]),
    'avenue shed': house((-1017.5, 617.4), (-.655, -.756), .1, [(-4.1, 4.1, -8.4, 0, 2.6, .4, 'b', 'siding', '#dfdfd8', '#8b8d8e')]),
    # ---------- the east side, from south to north ----------
    'avenue e1': house((-916.2, 689.5), (.479, .878), .25, [(-10.5, .4, -10.6, 0, 5.35, .36, 'hip', 'siding', '#e6e6e0', '#4d4f52'), (.4, 10.5, -10.6, -1.7, 5.35, .36, 'hip', 'siding', '#e6e6e0', '#4d4f52'), (5.8, 10.5, -5, -.4, 5.35, .55, 'b', 'siding', '#e6e6e0', '#4d4f52')],
        roofs=[(-2.5, 4.3, -5, .5, 5.35, .55, 'b', 'siding', '#e6e6e0', '#4d4f52')], floors=[(1.1, 5.4, -1.7, 1.2)], floor=2.55, steps=[(3.6, 1.2, 1.8)], walk=[(3.6, 6.6)], drive=(-9.6, 1.0, 0, 'drive')),
    'avenue e2': house((-938.6, 646.6), (.555, .832), .5, [(-8, 8, -10.6, -.5, 3.0, .5, 'a', 'siding', '#a69a8a', '#565a5e')], size=(16, 10.6), roofs=[(-6.6, -2.0, -5, 1.4, 3.0, .62, 'b', 'siding', '#d8d3c6', '#565a5e')], floors=[(-6.6, -2.0, -.5, 1.4)], steps=[(-4.3, 1.4, 1.8)], walk=[(-4.3, 2.6)], drive=(-14, -10, -5, 'apron')),
    'avenue e3': house((-965.4, 602.6), (.517, .856), .15, [(-6.8, 6.8, -9, 0, 2.6, .02, 'hip', 'brick', '#8f5a48', '#645a52')], size=(13.6, 9), roofs=[(-6.8, 6.8, -9, .45, 5.2, .34, 'a', 'siding', '#ddd4b2', '#645a52', 2.55)], walk=[(.4, .3)]),
    'avenue e4': house((-964.5, 581.3), (.517, .856), .9, [(-5.35, 5.4, -19.6, -2.2, 3.0, .52, 'b', 'pale', '#a5a093', '#54575a'), (1.5, 5.4, -23.6, -19.6, 2.6, .3, 'b', 'pale', '#a5a093', '#54575a')], roofs=[(-1.3, 5.4, -4, .2, 2.8, .48, 'b', 'pale', '#a5a093', '#54575a')],
        floors=[(-1.2, 5.4, -2.2, 0)], steps=[(.2, 0, 1.7)], walk=[(-3.7, 1.3)], link=(-4.3, 1.1, 1.3, 2.8), drive=(6.4, 9.6, -8, 'apron')),
    'avenue e5': house((-982.2, 565.0), (.451, .893), .55, [(-5.4, 5.4, -9, 0, 2.7, .7, 'a', 'siding', '#e8e7e2', '#85847f')], floors=[(-1.2, 5.2, 0, 1.8)], steps=[(-.4, 1.8, 1.4)], walk=[(-.4, 3)], drive=(6.6, 9.8, -6, 'apron')),
    'avenue e6': house((-978.8, 541.0), (.57, .82), .9, [(-4.2, 4.2, -13, -.6, 6.4, .02, 'hip', 'siding', '#565b60', '#3f4347')], size=(8, 13), roofs=[(-4.2, 4.2, -13, -.4, 6.4, 1.0, 'b', 'siding', '#e4e4e0', '#3f4347')], floors=[(-4.2, .2, -.6, 1.6)], steps=[(-2, 1.6, 1.6)], drive=(-1.4, 2.8, 2, 'gravel')),
    'avenue e7': house((-996.7, 532.2), (.436, .900), .4, [(-7.4, -2.4, -10.5, 0, 2.75, .46, 'b', 'brick', '#84503f', SHINGLE), (-2.4, 7.4, -10.5, -2.2, 2.75, .02, 'hip', 'brick', '#84503f', SHINGLE)], roofs=[(-4.6, 7.4, -10.5, 0, 2.75, .42, 'a', 'brick', '#84503f', SHINGLE)],
        floors=[(-2.4, 7.4, -2.2, 0)], steps=[(-.8, 0, 1.5)], walk=[(-.8, .9)], drive=(9.2, 12.2, -10, 'gravel')),
    'avenue e8': house((-1031.2, 465.2), (.422, .907), 1.25, [(-4.8, 4.8, -7.7, 0, 2.9, .02, 'hip', 'brick', '#7a4538', '#55585c')], floors=[(-4.6, -1.7, 0, 1.6)], steps=[(-3.15, 1.6, 1.6)], walk=[(-3.15, 4)]),
    'avenue e9': house((-1033.5, 449.8), (.414, .910), .2, [(-4.3, .9, -15.8, 0, 5.9, .3, 'hip', 'brick', '#8b7766', '#6e6a62'), (.9, 4.3, -15.8, -2.6, 5.9, .02, 'hip', 'siding', '#c9bb9a', '#6e6a62')], roofs=[(-4.3, 4.3, -15.8, 0, 5.9, .3, 'hip', 'siding', '#e6e3da', '#6e6a62')], drive=(-4.2, 1.6, 0, 'drive'), twin=1),
    'avenue e10': house((-1037.7, 440.0), (.425, .905), .2, [(-.9, 4.3, -15.8, 0, 5.9, .3, 'hip', 'brick', '#8b7766', '#6e6a62'), (-4.3, -.9, -15.8, -2.6, 5.9, .02, 'hip', 'siding', '#c9bb9a', '#6e6a62')], roofs=[(-4.3, 4.3, -15.8, 0, 5.9, .3, 'hip', 'siding', '#e6e3da', '#6e6a62')], drive=(-1.6, 4.2, 0, 'drive'), twin=-1),
    'avenue e11': house((-1046.4, 415.7), (-.267, .964), .3, [(-12.2, 12.2, -10.5, 0, 2.8, .2, 'a', 'brick', '#8d5441', '#6d6862')], steps=[(2, 0, 2)], walk=[(2, 1.2)]),
}
# ---------- Woodcrest Circle, south of University Park ----------
# The same plan for every house on the loop, and for the three on its corners with Westmoreland Drive.
# face: which way the front looks, out to the street. The looks come from Google Street View (July 2026) and an aerial photo.
def crest(at, face, rise, parts, **more): return house(at, (face[1], -face[0]), rise, parts, street='Woodcrest Circle', **more)
def grove(a0, a1, b0, b1, keep, seed, step=5.6):
    """Woods round a house: (a, b, kind, size) about step metres apart, outside keep. build_world.py drops any that would stand on a street."""
    out, n = [], seed; a = a0
    while a < a1:
        b = b0
        while b < b1:
            n = (n * 1103515245 + 12345) % 2 ** 31; u, v, k = n % 97 / 97, n // 97 % 89 / 89, n // 8633 % 9; p, q = a + u * 3.4, b + v * 3.4
            if not (keep[0] < p < keep[1] and keep[2] < q < keep[3]): out.append((round(p, 1), round(q, 1), (0, 2, 5, 0, 6, 2, 0, 1, 5)[k], round(.95 + .5 * v, 2)))
            b += step
        a += step
    return out
CREST = {
    # inside the loop, from the north end round to the west
    'crest i1': crest((416.8, 1704.3), (.925, -.38), .35, [(-8.45, 8.45, -10.3, -1.8, 2.75, .02, 'hip', 'brick', '#7d4638', '#6d7278')], roofs=[(-8.45, 8.45, -10.3, 0, 2.75, .42, 'a', 'siding', '#e3e1da', '#6d7278')], floors=[(-8.45, 8.45, -1.8, 0)], steps=[(-.6, 0, 1.6)], walk=[(-.6, 1)], drive=(9.6, 13.4, -6, 'gravel'), trees=[(4.5, 8, 0, 1.25), (-7, 5.5, 8, .8)]),
    'crest i2': crest((426.6, 1733.6), (.942, -.335), .4, [(-7.5, 7.5, -12.8, -1.7, 2.85, .02, 'hip', 'siding', '#d6d6d0', '#777b80'), (-7.5, -3.2, -1.7, 0, 2.85, .02, 'hip', 'siding', '#d6d6d0', '#777b80')], roofs=[(-7.5, 7.5, -12.8, 0, 2.85, .55, 'a', 'siding', '#d6d6d0', '#777b80')], floors=[(-3.2, 7.5, -1.7, 0)], steps=[(-1.5, 0, 1.5)], walk=[(-1.5, 1)], drive=(8.8, 12.4, -8, 'drive'), trees=[(-4.2, 11, 0, 1.3), (1.6, 12.4, 2, 1.3), (5.2, 11, 5, 1.1)]),
    'crest i3': crest((437.9, 1761.2), (.988, -.153), .35, [(-9.5, 9.5, -11.1, 0, 2.7, .34, 'a', 'brick', '#b7a48e', '#8d7b68')], roofs=[(-3.6, 3.2, -3, 1.9, 2.55, .34, 'b', 'siding', '#e9e6dd', '#8d7b68')], floors=[(-3.4, 3.0, 0, 1.9)], steps=[(1.2, 1.9, 1.5)], walk=[(1.2, 3)], drive=(11, 14.6, -10, 'drive'), trees=[(-4, -16, 0, 1.6)]),
    'crest i4': crest((445.6, 1795.4), (.983, -.182), .3, [(-12.5, 8, -11, 0, 2.7, .4, 'a', 'brick', '#b9aea2', '#7b7975'), (8, 12.5, -10, -.6, 2.5, .4, 'a', 'siding', '#3f4447', '#7b7975')], steps=[(-5.4, 0, 1.5)], walk=[(-5.4, 1)], drive=(-16.6, -13.2, -11, 'drive'), trees=[(7.4, 7.2, 0, 1.75)]),
    'crest i5': crest((410.3, 1823.9), (-.762, .648), .3, [(-9.2, -4.2, -9, -1.2, 2.5, .2, 'a', 'brick', '#a4643f', '#6d6258'), (-4.2, 3.4, -10.5, 0, 2.75, .27, 'b', 'brick', '#a4643f', '#6d6258'), (3.4, 9.2, -9.5, -1.4, 2.5, .2, 'a', 'brick', '#a4643f', '#6d6258')], steps=[(-2.4, 0, 2.2)], walk=[(-2.4, 1)], drive=(5.0, 9.6, -1.4, 'drive'), trees=[(-7.4, 12.5, 2, 1.35), (1.9, 10.5, 0, 1.2)]),
    'crest i6': crest((382.3, 1796.8), (-.825, .565), .3, [(-12.1, 12.1, -9.3, 0, 2.65, .24, 'a', 'brick', '#96573f', '#75787b')], steps=[(-2.3, 0, 1.6)], drive=(7.6, 11.6, 0, 'drive'), trees=[(13, 9, 0, 1.4)]),
    'crest i7': crest((365.1, 1772.6), (-.851, .525), .3, [(-11.6, 11.6, -9.2, 0, 2.7, .3, 'a', 'brick', '#96543f', '#8d8f90')], roofs=[(-6.4, 1.4, -4, 1.0, 2.6, .34, 'b', 'siding', '#e9e8e3', '#8d8f90')], steps=[(-4.6, 0, 1.6)], drive=(4.7, 8.3, 0, 'drive'), trees=[(10.6, 9.5, 0, 1.0)]),
    'crest i8': crest((347.2, 1750.2), (-.845, .535), .9, [(-6.9, 6.9, -11.7, 0, 2.75, .2, 'a', 'siding', '#ddd6ae', '#84776a')], steps=[(0, 0, 1.6)], walk=[(0, 1)], drive=(8.4, 11.6, -6, 'gravel'), trees=[(8.0, 13, 0, 1.6), (-9.5, 11.5, 5, 1.5)]),
    # outside the loop, from the north end round to the west
    'crest o1': crest((464.8, 1683.7), (-.97, .243), .3, [(-14.7, 6, -10.7, 0, 2.7, .32, 'a', 'brick', '#8b4a3a', '#57565a'), (6, 14.7, -9.5, -1, 2.7, .32, 'a', 'brick', '#8b4a3a', '#57565a')], steps=[(-3, 0, 1.6)], drive=(-19.2, -15.8, -6, 'drive')),
    'crest o2': crest((476.1, 1721.4), (-1, 0), 1.2, [(-10.8, 10.8, -10.4, -2.4, 2.8, .02, 'hip', 'siding', '#8d876c', '#5d5a55')], roofs=[(-10.8, 10.8, -10.4, 0, 2.8, .11, 'a', 'siding', '#e3e0d6', '#5d5a55')], floors=[(-10.8, 10.8, -2.4, 0)], steps=[(8.6, 0, 1.5)], drive=(12.2, 15.6, -6, 'drive'), trees=[(-5.6, 11, 0, 1.3)]),
    'crest o3': crest((490.9, 1762.4), (-.994, .106), .9, [(-9.9, -3.1, -12, -1.5, 5.2, .36, 'b', 'siding', '#cfc6b2', '#8a8a86'), (-3.1, 9.9, -14, -3.2, 2.6, .14, 'a', 'siding', '#cfc6b2', '#8a8a86')], floors=[(-3.0, 5.0, -3.2, 0)], steps=[(3.9, 0, 1.4)]),
    'crest o4': crest((477.8, 1855.5), (-.74, -.673), .5, [(-2, 15.3, -10.5, -1.9, 5.7, .02, 'hip', 'siding', '#eceae4', '#77797b'), (-15.3, -2, -9.6, -2, 2.6, .36, 'a', 'siding', '#eceae4', '#77797b')], roofs=[(-2, 15.3, -10.5, 0, 5.7, .28, 'a', 'siding', '#eceae4', '#77797b')], floors=[(-2, 15.3, -1.9, 0)], steps=[(6.65, 0, 2.2)], drive=(-13.6, -8.6, -2, 'drive'), trees=[(-4, 12, 8, 1.2)]),
    'crest o5': crest((431.9, 1875.3), (-.24, -.971), .3, [(-10.6, 2, -11.6, -3, 2.7, .36, 'a', 'brick', '#8d6450', '#8b8d8e'), (2, 10.6, -11.6, 0, 2.7, .36, 'b', 'siding', '#b9aa94', '#8b8d8e')], steps=[(.4, -3, 1.5)], drive=(-9.6, -4.4, -3, 'drive'), trees=[(-1.4, 10.5, 0, 1.3)]),
    'crest o6': crest((401.2, 1872.8), (.252, -.968), .3, [(-10.7, 2.4, -9.9, -.8, 2.65, .3, 'a', 'brick', '#93513f', '#97958f'), (2.4, 10.7, -9.9, 0, 4.2, .3, 'hip', 'siding', '#6e2b28', '#97958f')], steps=[(1.2, -.8, 1.5)], drive=(-7.5, -1.3, -.8, 'drive'), trees=[(-10.2, 8, 5, .95)]),
    'crest o7': crest((366.3, 1847.9), (.724, -.69), .35, [(-8.7, 2.4, -9.3, 0, 2.7, .32, 'a', 'brick', '#d3cec2', '#6b5548'), (2.4, 8.7, -9.3, 0, 2.7, .32, 'a', 'brick', '#91513f', '#6b5548')], steps=[(0, 0, 1.5)], drive=(-7.6, -3.4, 0, 'drive'), trees=[(3.4, 8.8, 5, 1.35)]),
    'crest o8': crest((348.6, 1829.0), (.764, -.645), .3, [(-9.3, 9.3, -10.4, -1.6, 2.65, .02, 'hip', 'siding', '#d9cfbd', '#a08c77'), (-9.3, -.2, -1.6, 0, 2.65, .02, 'hip', 'siding', '#d9cfbd', '#a08c77'), (5.4, 9.3, -1.6, 0, 2.65, .02, 'hip', 'siding', '#d9cfbd', '#a08c77')], roofs=[(-9.3, 9.3, -10.4, 0, 2.65, .34, 'a', 'siding', '#d9cfbd', '#a08c77')], floors=[(-.2, 5.4, -1.6, 0)], steps=[(.9, 0, 1.5)], drive=(5.8, 9.2, 0, 'drive'), trees=[(-6.6, 9, 4, .7)]),
    'crest o9': crest((326.3, 1803.0), (.764, -.645), .3, [(-9.3, 9.3, -10.4, 0, 2.65, .34, 'a', 'brick', '#d3d0ca', '#8b8b88')], steps=[(0, 0, 1.5)], walk=[(0, 1)], drive=(-13.2, -10, -5, 'drive'), trees=[(-8.6, 8.4, 5, .8), (11.5, 7.5, 1, 1.15)]),
    'crest o10': crest((308.5, 1781.0), (.764, -.645), .35, [(-9.3, -1.9, -10.6, 0, 2.65, .02, 'hip', 'brick', '#93573f', '#a1998b'), (-1.9, 5.4, -10.6, -1, 2.65, .02, 'hip', 'siding', '#e4e2da', '#a1998b'), (5.4, 9.3, -9.4, -1.2, 2.4, .26, 'a', 'siding', '#e4e2da', '#a1998b')], roofs=[(-9.3, 5.4, -10.6, 0, 2.65, .3, 'a', 'siding', '#e4e2da', '#a1998b')], floors=[(-1.9, 5.4, -1, 0)], steps=[(-.9, 0, 1.5)], walk=[(-.9, 1)], drive=(11.6, 14.9, -14, 'drive'), trees=[(-3.6, -19, 0, 1.75), (5.5, -20, 2, 1.35), (-11.5, -14, 4, 1.1), (-15.5, 9.5, 1, 1.45)]),
    'crest o11': crest((281.3, 1749.5), (.774, -.633), .3, [(-11.35, -3.6, -9.3, 0, 2.6, .02, 'hip', 'siding', '#e6e6e1', '#6f7175'), (-3.6, .6, -9.3, -1.8, 2.6, .02, 'hip', 'siding', '#e6e6e1', '#6f7175'), (.6, 11.35, -9.3, .3, 3.9, .27, 'b', 'siding', '#e6e6e1', '#6f7175')], roofs=[(-11.35, .6, -9.3, 0, 2.6, .28, 'a', 'siding', '#e6e6e1', '#6f7175'), (-18.6, -12.3, -7.6, -1.4, 2.45, .13, 'a', 'siding', '#e6e6e1', '#6f7175')], floors=[(-3.6, .6, -1.8, 0)], steps=[(-.9, 0, 1.4)], walk=[(-.9, 1)], drive=(-17.6, -13.4, -7.4, 'drive'), trees=[(-11.2, 9.4, 4, .8), (-10.4, 4.4, 5, .55), (15.5, 3.4, 4, .95), (19.5, -3, 5, .9), (17, -11, 2, 1.1), (22.5, 4.5, 8, .9), (12.6, 9.2, 8, .55)]),
    # The three houses on the corners. They line up with Westmoreland Drive, and face it.
    'crest n1': crest((319.2, 1715.8), (-.585, -.811), .45, [(-9.85, 9.85, -10.6, 0, 2.7, .3, 'hip', 'brick', '#8a5f4b', '#5f6266'), (-9.2, -3.2, -15.4, -10.6, 2.5, .2, 'b', 'brick', '#8a5f4b', '#5f6266'), (3.4, 8.8, -13.2, -10.6, 2.35, .1, 'b', 'siding', '#e6e4dc', '#b9bab6')], steps=[(.3, 0, 1.8)], walk=[(.3, 1)], link=(8.9, 23.2, -14.6, -10.9), trees=[(18.4, -2.4, 8, 1.35), (19, 8.5, 5, .8), (-14, -13, 0, 1.2)]) | dict(street='Westmoreland Drive'),
    # Woods hide these two from the street and from the air, so their looks are made up. The woods are real.
    'crest n2': crest((403.4, 1667.2), (-.585, -.811), .4, [(-9.85, 9.85, -10.6, 0, 2.7, .36, 'a', 'siding', '#a9a596', '#4b4e52')], steps=[(0, 0, 1.6)], drive=(11, 14.2, -6, 'drive'), trees=[(-4, 20, 6, 1.5), (-9.5, 23, 6, 1.35), (4.5, 22.5, 1, 1.3), (-16, 19, 5, 1.1), (7.5, 16, 0, 1.0)] + grove(-20, 10, -31, 20, (-13, 15, -14, 9), 7)) | dict(street='Westmoreland Drive'),
    'crest n3': crest((450.5, 1625.0), (-.585, -.811), .4, [(-9.85, 9.85, -10.6, 0, 2.7, .36, 'a', 'siding', '#8f8a7c', '#4b4e52')], steps=[(0, 0, 1.6)], trees=grove(-30, 16, -32, 15, (-12.5, 12.5, -13.5, 4), 3)) | dict(street='Westmoreland Drive'),
}
for _h in AVENUE.values(): _h['hood'] = 'monument'
for _h in CREST.values(): _h['hood'] = 'woodcrest'
AVENUE.update(CREST)
