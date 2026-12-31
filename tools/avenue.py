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
