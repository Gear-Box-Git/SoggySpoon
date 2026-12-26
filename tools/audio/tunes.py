"""The tunes of The Soggy Spoon, all written for this game.

Melodies are lists of notes: name, octave, length. e = eighth, q = quarter, h = half, w = whole, a dot adds half again,
r is a rest. Bars are split by |. Chords are one entry per bar; two chords in a bar are joined with a space.
"""

TUNES = {
    # On the boat's home screen. Unhurried, swung, the kettle just on.
    'home': dict(title='Kettle\'s On', key=7, beats=4, bpm=100, swing=.61, feel='stroll', form='A A2 B', parts=dict(
        A=('G|G|C|D7|G|Em|Am D7|G', '''g4e a4e b4q d5q b4q | a4e b4e a4e g4e e4h | e4e g4e c5q e5q c5q | d5h. a4q |
            b4e c5e d5q g5q d5q | e5e d5e b4e g4e e4h | a4e c5e b4e a4e f#4q a4q | g4h. rq'''),
        A2=('G|G|C|D7|G|Em|Am D7|G', '''g4e a4e b4q d5q b4q | a4e b4e a4e g4e e4h | e4e g4e c5q e5q c5q | d5h. a4q |
            b4e c5e d5q g5q d5q | e5e d5e b4e g4e e4h | c5e b4e a4e c5e d5q f#4q | g4h rh'''),
        B=('C|G|Am|Em|C|G|A7|D7', '''e5q. d5e c5q e5q | d5q. b4e g4h | c5q. b4e a4q c5q | b4h g4h |
            e5e f#5e g5q e5q c5q | d5e e5e d5e b4e g4h | a4q c#5q e5q g5q | f#5q e5q d5h'''))),
    # Mallow Wharf: a cheerful oom-pah for the first morning.
    'wharf': dict(title='Mallow Wharf Shuffle', key=0, beats=4, bpm=116, swing=.58, feel='oompah', form='A A2 B', parts=dict(
        A=('C|C|F|C|Dm|G7|C Am|G7', '''g4e c5e e5e c5e d5e c5e g4q | e4e g4e c5e g4e a4e g4e e4q | f4e a4e c5e a4e d5e c5e a4q | g4h. g4q |
            f4e a4e d5q c5e a4e f4q | g4e b4e d5q f5e d5e b4q | e5e d5e c5e e5e a4q c5q | b4q a4e b4e g4h'''),
        A2=('C|C|F|C|Dm|G7|C G7|C', '''g4e c5e e5e c5e d5e c5e g4q | e4e g4e c5e g4e a4e g4e e4q | f4e a4e c5e a4e d5e c5e a4q | g4h. g4q |
            f4e a4e d5q c5e a4e f4q | g4e b4e d5q f5e d5e b4q | e5e c5e g4q d5e b4e g4q | c5q e5q c5h'''),
        B=('F|F|C|C|D7|D7|G7|G7', '''a4q c5e a4e f5q c5q | d5e c5e a4e f4e a4h | g4q c5e g4e e5q c5q | d5e c5e g4e e4e g4h |
            f#4q a4e f#4e d5q a4q | c5e b4e a4e f#4e a4h | g4e a4e b4e c5e d5e e5e f5e d5e | g5q f5e d5e b4q g4q'''))),
    # Withy Bend: an autumn waltz in the dorian mode, leaves coming down.
    'bend': dict(title='Willow Letting Go', key=2, beats=3, bpm=126, swing=.5, feel='waltz', form='A A2 B A3', parts=dict(
        A=('Dm|Dm|C|C|F|C|Am|Dm', 'd4q a4h | a4q. g4e f4q | e4q g4h | g4q. f4e e4q | f4q a4q c5q | d5q c5q g4q | a4q. g4e e4q | d4h.'),
        A2=('Dm|Dm|C|C|F|G|Am|Dm', 'd4q a4h | a4q. g4e f4q | e4q g4h | g4q. f4e e4q | f4q a4q c5q | d5q. c5e b4q | a4q c5q e4q | d4h.'),
        B=('F|C|Dm|Am|Bb|F|Gm|A', 'c5h a4q | g4h e5q | f5q. e5e d5q | c5h a4q | bb4q d5q f5q | c5h a4q | bb4q a4q g4q | a4h c#5q'),
        A3=('Dm|Dm|C|C|Bb|F|Am|Dm', 'd4q a4h | a4q. g4e f4q | e4q g4h | g4q. f4e e4q | d5q. c5e bb4q | a4q c5q f4q | e4q g4q e4q | d4h.'))),
    # Lantern Lock: slow, dark and warm, for looking closely.
    'lock': dict(title='Lamp on the Lock Gate', key=4, beats=4, bpm=80, swing=.62, feel='night', form='A B', parts=dict(
        A=('Em|C|Am|B7|Em|C|Am|B7', '''e4q. g4e b4h | c5e b4e g4e e4e g4h | a4q. c5e e5h | d#5q. b4e f#4h |
            g4q. b4e e5q d5q | c5q. g4e e4h | a4e b4e c5e a4e e4q a4q | b4h. rq'''),
        B=('G|D|Am|Em|C|G|Am B7|Em', '''d5q. b4e g4q b4q | a4q. f#4e d4h | c5q. a4e e4q a4q | g4q. f#4e e4h |
            e4e g4e c5e e5e g5h | d5q. b4e g4h | c5e b4e a4q b4e a4e f#4q | e4h. rq'''))),
    # Kiln Basin: a jig for fussy potters. Three quarters to the bar, felt as two dotted ones.
    'kiln': dict(title='The Fussy Potters', key=5, beats=3, bpm=160, swing=.5, feel='jig', form='A A2 B A2 C A2', parts=dict(
        A=('F|C|Bb|C|F|Dm|Gm|C', '''c5e a4e f4e a4e c5e f5e | e5q d5e c5q. | d5e bb4e f4e bb4e d5e f5e | e5e d5e c5e g4q. |
            a4e c5e f5e a5q f5e | d5e f5e e5e d5e c5e a4e | bb4e d5e c5e bb4e a4e g4e | c5q. g4q.'''),
        A2=('F|C|Bb|C|F|Dm|C7|F', '''c5e a4e f4e a4e c5e f5e | e5q d5e c5q. | d5e bb4e f4e bb4e d5e f5e | e5e d5e c5e g4q. |
            a4e c5e f5e a5q f5e | d5e f5e e5e d5e c5e a4e | bb4e g4e e4e c5e bb4e g4e | f4h.'''),
        B=('Dm|Am|Bb|F|Gm|Dm|G7|C', '''a4q d5e f5q d5e | e5q c5e a4q. | d5q bb4e f5q d5e | c5q a4e f4q. |
            g4e a4e bb4e d5q bb4e | a4e d5e f5e a5q. | g5e f5e d5e b4e d5e f5e | e5q. c5q.'''),
        C=('Bb|F|C|F|Bb|F|C7|F', '''f5q. d5q. | c5q a4e f4q. | g4q c5e e5q g5e | f5q. c5q. |
            d5q f5e bb5q f5e | a5q f5e c5q. | bb4e c5e d5e e5e d5e c5e | f5h.'''))),
    # The Long Tunnel: an engine that does not stop.
    'tunnel': dict(title='Half a Mile of Dark', key=9, beats=4, bpm=128, swing=.5, feel='engine', form='A A2 B', parts=dict(
        A=('Am|Am|G|G|F|F|E7|E7', '''a4q a4e c5e e5q c5q | d5e c5e b4e c5e a4h | g4q g4e b4e d5q b4q | c5e b4e a4e b4e g4h |
            f4q f4e a4e c5q a4q | b4e a4e g4e a4e f4h | e4q g#4q b4q d5q | c5e b4e g#4e b4e e4h'''),
        A2=('Am|Am|G|G|F|F|E7|Am', '''a4q a4e c5e e5q c5q | d5e c5e b4e c5e a4h | g4q g4e b4e d5q b4q | c5e b4e a4e b4e g4h |
            f4q f4e a4e c5q a4q | b4e a4e g4e a4e f4h | e5e d5e b4e g#4e e4q b4q | a4h. rq'''),
        B=('C|G|Dm|Am|F|C|Dm|E7', '''e5q. d5e c5q g4q | d5q. c5e b4h | f5q. e5e d5q a4q | e5q. d5e c5h |
            a4e c5e f5q e5e c5e a4q | g4e c5e e5q d5e c5e g4q | f4e a4e d5e a4e f5q d5q | e5h g#4q b4q'''))),
    # Frost Fair: skating.
    'frost': dict(title='Skates on the Cut', key=10, beats=3, bpm=138, swing=.5, feel='waltz', form='A A2 B A2', parts=dict(
        A=('Bb|F7|Gm|Dm|Eb|Bb|Cm|F', 'f5h d5q | c5q. d5e eb5q | d5h bb4q | a4h f4q | g4q bb4q eb5q | d5q. c5e bb4q | c5q eb5q g5q | f5h.'),
        A2=('Bb|F7|Gm|Dm|Eb|Bb|F|Bb', 'f5h d5q | c5q. d5e eb5q | d5h bb4q | a4h f4q | g4q bb4q g5q | f5q. eb5e d5q | c5q d5q a4q | bb4h.'),
        B=('Gm|Dm|Eb|Bb|Gm|Dm|C7|F7', 'g5q. f5e d5q | f5q. d5e a4q | eb5q. d5e bb4q | d5h f4q | bb4q d5q g5q | a5h f5q | g5q e5q c5q | f5q eb5q c5q'))),
    # Rush mode: a polka with its sleeves rolled up.
    'rush': dict(title='Six Minutes to Opening', key=2, beats=4, bpm=152, swing=.5, feel='oompah', form='A A2 B A2', parts=dict(
        A=('D|D|A7|D|D|G|A7|A7', '''f#5e d5e a4e d5e f#5e g5e f#5e d5e | a5q f#5q d5h | e5e c#5e a4e c#5e e5e f#5e g5e e5e | f#5q d5q a4h |
            d5e f#5e a5e f#5e d5e f#5e a5q | b5e a5e g5e b5e d5h | c#5e d5e e5e f#5e g5e f#5e e5e c#5e | e5q a4q a4h'''),
        A2=('D|D|A7|D|D|G|A7|D', '''f#5e d5e a4e d5e f#5e g5e f#5e d5e | a5q f#5q d5h | e5e c#5e a4e c#5e e5e f#5e g5e e5e | f#5q d5q a4h |
            d5e f#5e a5e f#5e d5e f#5e a5q | b5e a5e g5e b5e d5h | g5e f#5e e5e c#5e a4e b4e c#5e e5e | d5q f#5q d5h'''),
        B=('G|D|A7|D|G|D|E7|A7', '''b4q d5e b4e g5q d5q | f#5e e5e d5e a4e f#4h | a4q c#5e a4e g5q e5q | f#5e e5e d5e f#5e a5h |
            b5q g5e b5e d5q g5q | a5q f#5e a5e d5q f#5q | g#5e f#5e e5e d5e b4e d5e e5e g#5e | a5q e5q c#5q a4q'''))),
    # Festivals: a hornpipe with flags out.
    'fest': dict(title='Bunting Hornpipe', key=9, beats=4, bpm=126, swing=.62, feel='oompah', form='A A2 B', parts=dict(
        A=('A|D|A|E7|A|D|E7|E7', '''e5q. c#5e a4q c#5q | d5e f#5e a5e f#5e d5h | c#5e e5e a4e c#5e e5q c#5q | b4e c#5e d5e b4e g#4h |
            a4e c#5e e5e a5e e5q c#5q | f#5e a5e f#5e d5e a4h | b4e d5e g#5e f#5e e5e d5e b4q | b4q e5q b4q g#4q'''),
        A2=('A|D|A|E7|A|D|E7|A', '''e5q. c#5e a4q c#5q | d5e f#5e a5e f#5e d5h | c#5e e5e a4e c#5e e5q c#5q | b4e c#5e d5e b4e g#4h |
            a4e c#5e e5e a5e e5q c#5q | f#5e a5e f#5e d5e a4h | b4e d5e g#5e f#5e e5e d5e b4q | a4q c#5q a4h'''),
        B=('F#m|C#m|D|A|Bm|D|B7|E7', '''f#5q. e5e c#5q a4q | g#5q. e5e c#5h | f#5q d5e f#5e a5q f#5q | e5q. c#5e a4h |
            b4e d5e f#5e d5e b5q f#5q | a5e f#5e d5e f#5e a4h | d#5q f#5e d#5e b4q a5q | g#5q e5q d5q b4q'''))),
}
