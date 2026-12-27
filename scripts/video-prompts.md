# Video loop prompts

Model: Muse Video 2.0 on Higgsfield (`muse_video_2_0`), 720p, 1 credit per second.
The model has no loop setting, so ask for constant motion here and close the loop with
`node scripts/make-loop.mjs <file> <id>`.

Add this to the end of every prompt:

> Locked-off camera, no cuts. Motion is slow, constant and cyclical, with no beginning or end, so the last frame matches the first. Background is pure black #000000, falling to complete darkness at every edge. Hard white key light, thin warm rim light, deep contrast, realistic materials, fine film grain. No neon, no blue or purple glow, no text, no numbers, no logos, no brand marks, no recognisable people. Silent.

## hero-arena (16:9, 8 s)

An empty esports arena in total darkness, seen from the stage floor. Three narrow white beams fall from high above on the left side of frame, and fine dust drifts slowly upward through them. A polished black floor carries faint reflections. The right half stays almost entirely black, holding only sparse floating dust.

## finals-stage (21:9, 8 s)

Two empty competitor desks face each other across a dark stage, wide symmetrical view. One hard white spotlight on each chair, thin haze drifting sideways between them, a single polished metal trophy standing small in the centre, catching a slow travelling glint.

## card-cup (16:9, 5 s)

A plain polished silver trophy cup, unbranded, rotating very slowly at constant speed on a black pedestal. A single hard side light slides across the metal, tiny dust motes in the beam.

## card-league (16:9, 5 s)

Extreme close-up along the edge of a matte black mechanical keyboard and a gaming mouse on a wet black desk, low angle, blank keycaps. One hard white light travels slowly along the keys, and thin mist creeps across the surface.

## card-groups (16:9, 5 s)

Top-down view of eight matte black game controllers arranged in two groups of four on a black surface. A narrow bar of white light sweeps evenly across them, revealing edges and texture, then darkness.
