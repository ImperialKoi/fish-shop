"""Things the home page moves by itself: each fish once, nose to +X and centred, and the lamp on long cords."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE]
from reef_cutaway import *
A = Assembly('landing-extras', 'Fish and lamp for the home page')
if __name__ == '__main__':
    reset()
    for id, s, label in (('clown', clownfish(56), 'Clownfish'), ('tang', yellow_tang(112), 'Yellow tang'), ('chromis', chromis(40), 'Green chromis'), ('regal', regal_tang(98), 'Regal tang'), ('gramma', royal_gramma(46), 'Royal gramma')): A.part(id, s, label, pivot=(0, 0, 0), role='fish')
    A.part('light', pendant(1700), 'Metal halide pendant', pivot=(0, 0, 0), role='machine'); run(A)
