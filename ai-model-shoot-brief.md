# ZAR~KA — AI model shoot brief

Prompt pack for generating high-end studio model imagery with ChatGPT (GPT-4o / gpt-image-1),
to replace the 12 borrowed model photos still on the site.

**Non-negotiable technique:** attach the official product photo from `jewelry/official/` to the
same message as the prompt. Without a reference image the model invents jewellery, and the whole
point is that these are *our* pieces. One piece per generation — asking for a full styled set in
one frame collapses fidelity on all of them.

---

## Step 1 — lock the model, once

Before any shot, generate one model reference and keep it. Every later prompt attaches **two**
images: this model reference + the product photo. That is what makes eleven separate generations
look like one shoot instead of eleven stock photos.

```
Studio portrait headshot of a Black East African woman, late 20s, for a
luxury jewellery brand's campaign. Deep even skin tone, close-cropped natural
hair, strong bone structure, calm unsmiling expression, direct gaze.
Bare shoulders, plain black scoop-neck top. No jewellery at all.

Lighting: single large softbox front-left at 45 degrees, subtle fill right,
soft falloff, gentle specular highlight on the cheekbone. Warm neutral
seamless backdrop, deep taupe-grey.

Shot on a medium-format camera, 110mm lens, f/5.6. Editorial fashion
photography, natural skin texture with visible pores, no beauty retouching,
no smoothing. Photorealistic. No text, no watermark, no logo.

Portrait orientation, 3:4.
```

Save the result as `jewelry/model/_model-reference.jpg`. If ChatGPT drifts on later shots, re-attach
it and add: *"the model must match the attached reference portrait exactly — same face, same hair."*

---

## Step 2 — the house style block

Paste this verbatim into every shot prompt. It is what keeps colour, light and grade consistent.

```
HOUSE STYLE — apply to this image:
Photorealistic editorial jewellery campaign photography. Medium-format
digital, 110mm lens, f/5.6, shallow but controlled depth of field.
Lighting: one large softbox front-left at 45 degrees plus a soft silver
reflector right; warm key, neutral fill, soft shadow falloff. Backdrop is a
seamless warm taupe-grey studio paper, unlit corners falling to deeper shade.
Palette: warm brass gold, bone white, deep charcoal, warm ivory. Wardrobe is
always plain matte black, no pattern, no other jewellery visible anywhere.
Natural skin texture, visible pores, no beauty retouching, no skin smoothing,
no plastic sheen. Absolutely no text, watermark, logo, signature or border.

THE PIECE — this is the rule that overrides everything:
Reproduce the jewellery in the attached product photograph exactly as it is.
Same silhouette, same number of elements, same proportions, same finish,
same colour of metal. Do not redesign it, do not add stones, beads, shells or
charms that are not in the reference, do not remove any. Do not add any other
jewellery to the model.
```

---

## Step 3 — the eleven shots

Each entry names the site slot it fills, the piece to attach, the aspect ratio the slot crops to,
and the shot-specific direction. Prefix every one with the house style block.

### 1. Hero — full-bleed background
- **Attach:** `official/0004_jwns-02.jpg` — Cowrie Waterfall Collar
- **Ratio:** 3:2 landscape · the site darkens this to 55% opacity with a sepia wash, so shoot it **low-key and dark** or it will wash out to grey.

```
Three-quarter view from the chest up, model turned 30 degrees away, chin
lifted, gaze off-frame left. The cowrie collar is the subject — the full
waterfall of shells must read clearly against the black top.
Low-key lighting: key softbox raked from the left, background falling to near
black on the right third. Deep shadow, high contrast, moody. Leave generous
negative space on the left half of the frame for overlaid text.
Landscape orientation, 3:2.
```

### 2. Brand Story — tall portrait panel
- **Attach:** `official/0005_jwns-03.jpg` — Hammered Moon Collar
- **Ratio:** 2:3 portrait, crops from the top

```
Vertical crop from the top of the head to the waist, model facing camera
square, both hands relaxed at her sides. The hammered brass crescent collar
sits flat at the base of the throat and is the focal point; its dimpled
hammer texture must catch the key light.
Even, clean studio light. Composed and still, not dynamic.
Portrait orientation, 2:3.
```

### 3. Queens I — Nzinga
- **Attach:** `official/0042_jwbb-2.jpg` — Hammered Brass Bangle
- **Ratio:** 3:4 portrait · the site applies a sepia + 82% brightness filter

```
Seated three-quarter portrait, upper body, one forearm raised across the
chest so the wrist is the visual centre. Stack SEVEN of the hammered brass
bangles from the attached photograph up the forearm — identical bangles,
repeated, nothing else on the arm.
Expression severe and composed, gaze level into the lens. Chiaroscuro
lighting, deep shadow on the right of the frame.
Portrait orientation, 3:4.
```

### 4. Queens II — Yaa Asantewaa
- **Attach:** `official/0024_jweb-09.jpg` — Triple Orbit Hoops
- **Ratio:** 3:4 portrait

```
Head-and-shoulders portrait, model in near-profile facing frame right so one
ear is fully presented and the three concentric brass hoops hang clear of the
jaw and read as three separate rings.
Chin raised, defiant, mouth closed. Hard-edged key light from the front-right
to rim the jawline.
Portrait orientation, 3:4.
```

### 5. Queens III — Amina
- **Attach:** `official/0031_jwb-1.jpg` — Wire Bundle Cuff
- **Ratio:** 3:4 portrait

```
Upper-body portrait, arms folded across the chest, the wide multi-strand
brass wire cuff on the uppermost forearm, angled so the individual parallel
wires are all distinguishable.
Straight-backed, unmoving, gaze into the lens. Light raked hard from the left
so each wire casts its own fine shadow line.
Portrait orientation, 3:4.
```

### 6. Queens IV — Makeda
- **Attach:** `official/0004_jwns-02.jpg` — Cowrie Waterfall Collar
- **Ratio:** 3:4 portrait

```
Frontal portrait from the top of the head to mid-chest, shoulders square and
level, the cowrie waterfall collar spread fully open across the collarbones
and upper chest. Every shell drop hangs freely and separately — no tangling,
no merging into a solid mass.
Ceremonial stillness, gaze into the lens. Soft frontal key, faint halo of
light behind the head.
Portrait orientation, 3:4.
```

### 7. Artisan mosaic — craft detail
- **Attach:** `official/0047_jwbb-5.jpg` — Copper Plait Cuff
- **Ratio:** 2:3 portrait, crops very tall and narrow · **no face in this frame**

```
Tight detail crop of two hands and forearms only — no face, no shoulders, cropped
at the elbow. One hand rests over the other; the plaited copper cuff is on the
upper wrist, filling much of the frame. The individual plaited copper strands
must be sharply resolved.
Macro-adjacent framing, 100mm, f/8 for depth across the weave. Warm raking
light from the right to bring up the copper.
Portrait orientation, 2:3.
```

### 8. Impact row — left
- **Attach:** `official/0010_jwecs-04.jpg` — Cowrie Sunburst Ear Cuff
- **Ratio:** 3:4 portrait, crops toward the top of the frame

```
Close profile of the head, cropped at the shoulder, facing frame left. The
cowrie sunburst ear cuff wraps the outer ear with its brass spokes radiating
back and up — count the spokes against the reference and match them.
Serene, eyes closed. Soft even light, background one stop brighter than the
other frames in this row.
Portrait orientation, 3:4.
```

### 9. Impact row — centre
- **Attach:** `official/0033_jwb-3.jpg` — Maasai Medallion Cuff
- **Ratio:** 3:4 portrait

```
Model from the chest up, one hand raised to rest lightly against her own
collarbone so the brass cuff and its beaded Maasai medallion face the camera
squarely. The beadwork must match the reference bead-for-bead in colour order
— concentric rings of blue, red, orange, yellow, green, black and white.
Warm frontal light. Faint open smile.
Portrait orientation, 3:4.
```

### 10. Impact row — right
- **Attach:** `official/0014_jweb-01.jpg` — Bone Spear Earrings
- **Ratio:** 3:4 portrait

```
Three-quarter head-and-shoulders, head tipped slightly so the long ribbed
bone spear earrings hang clear of the neck and their full length is visible
inside the frame. The brass spiral cap at the top of each spear must be
legible.
Dark backdrop so the bone-white spears separate cleanly. Gaze off-frame right.
Portrait orientation, 3:4.
```

### 11. Final CTA — full-bleed background
- **Attach:** `official/0000_jwn-01.jpg` — Nyota Horn Drop Set
- **Ratio:** 3:2 landscape · rendered at 42% opacity with a sepia wash, so shoot it **very dark**

```
Wide three-quarter portrait, model from the waist up, positioned in the right
third of the frame. She wears the brass wire torque collar and the matching
long horn drop earrings from the attached photograph, worn together as one set.
Very low-key: a single hard key from the right, the left two-thirds of the
frame falling into deep shadow for text overlay. Cinematic, restrained,
almost monochrome apart from the brass.
Landscape orientation, 3:2.
```

---

## What to check before accepting a frame

The two things GPT image models get wrong most on this collection:

1. **Cowrie shells.** It will smooth the toothed slit into a plain bean, or change the count. Zoom in and compare against the official shot.
2. **Maasai beadwork.** Colour order and ring count drift almost every time. Shot 9 needs the closest inspection.

Then the usual: hands and finger count, no invented second necklace, no watermark creeping into a
corner, and skin that still has texture. To refine without losing the frame, reply
*"keep this image exactly, change only X"* rather than re-prompting from scratch.

## Naming and wiring

Save accepted frames into `jewelry/model/` as:

```
hero.jpg              story.jpg           queen-nzinga.jpg
queen-asantewaa.jpg   queen-amina.jpg     queen-makeda.jpg
artisan-detail.jpg    impact-1.jpg        impact-2.jpg
impact-3.jpg          cta.jpg
```

Drop them in with those names and the eleven slots can be swapped over in one pass, along with
the schema.org `logo` field that currently points at a watermarked competitor photo.

## One caution

These will be photorealistic images of a person who does not exist, presented on a commercial
storefront. Several markets — and most ad platforms — now expect that to be disclosed, and ZAR~KA
is in the middle of clearing out borrowed photography precisely to be able to stand behind what it
shows. A quiet line in the footer ("campaign imagery digitally created") costs nothing and closes
the exposure. Worn-product shots that a customer relies on to judge what they are buying are the
ones worth eventually shooting for real; mood and editorial slots are where generated imagery sits
comfortably.
