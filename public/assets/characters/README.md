# Replacing Character Spritesheets

Every hero, monster, boss, and pet in **IVYADVENTURE: Dark Idle Legends** uses a permanent ID and a dedicated folder:

```text
public/assets/characters/{characterId}/
  spritesheet.png   # Transparent RGBA horizontal/grid pixel-art spritesheet
  portrait.png      # Square or crisp pixel portrait shown in UI cards & Sprite Lab
  manifest.json     # Frame dimensions, spacing, margin, scale, origin, and animations
```

## Example: Replacing `ivy_knight`

1. Keep the permanent folder name: `public/assets/characters/ivy_knight/`.
2. Export your pixel-art frames with a **transparent background** as a PNG spritesheet (nearest-neighbor, no anti-aliasing blur).
3. Overwrite `spritesheet.png` (and optionally `portrait.png`).
4. If your new sheet uses the **exact same** frame dimensions, margin, spacing, and frame order, you do **not** need to edit any file — simply refresh the game or click **Reload from Disk** inside **Sprite Lab**.
5. If your frame dimensions, margin, spacing, or frame counts changed, edit only `public/assets/characters/{characterId}/manifest.json`:

```json
{
  "id": "ivy_knight",
  "name": "Ivy Knight",
  "category": "hero",
  "format": "spritesheet",
  "spriteSheet": "/assets/characters/ivy_knight/spritesheet.png",
  "portrait": "/assets/characters/ivy_knight/portrait.png",
  "frameWidth": 32,
  "frameHeight": 32,
  "margin": 0,
  "spacing": 1,
  "scale": 1.8,
  "originX": 0.5,
  "originY": 1,
  "animations": {
    "idle": { "startFrame": 0, "frameCount": 3, "frameRate": 3, "repeat": -1, "loop": true },
    "walk": { "startFrame": 3, "frameCount": 2, "frameRate": 6, "repeat": -1, "loop": true },
    "attack": { "startFrame": 5, "frameCount": 1, "frameRate": 7, "repeat": 0, "loop": false },
    "skill": { "startFrame": 6, "frameCount": 1, "frameRate": 6, "repeat": 0, "loop": false },
    "hurt": { "startFrame": 7, "frameCount": 1, "frameRate": 8, "repeat": 0, "loop": false },
    "death": { "startFrame": 8, "frameCount": 1, "frameRate": 5, "repeat": 0, "loop": false },
    "victory": { "startFrame": 9, "frameCount": 1, "frameRate": 4, "repeat": -1, "loop": true }
  }
}
```

## What Never Needs Changing

Replacing a character's spritesheet **never** requires editing:
- Hero stats, skills, rarity, or level
- Equipment or inventory
- Player ownership or progression
- Combat scene logic or React UI components

## Optional Animations & Fallbacks

Only `idle` is strictly required. If an optional animation is omitted, `CharacterAnimationRegistry` falls back safely:
- `walk` -> `idle`
- `attack` -> `idle`
- `skill` -> `attack` -> `idle`
- `hurt` -> `idle`
- `death` -> `hurt` -> `idle`
- `victory` -> `idle`

## Testing & Validation

Open **Sprite Lab** inside the game navigation to:
- Switch between characters (including `hero_lyra_crimson` at `24x26`, `hero_kael_shadow` at `28x30` with margin/spacing, and `ivy_knight` at `32x32`).
- Preview all 7 animation states and adjust playback speed.
- Inspect every individual frame on the full spritesheet grid.
- Run live validation checks for missing files, wrong image dimensions, remainder pixels, and out-of-range frame numbers.
- Test-swap a local PNG file directly in the browser before committing it to disk.
