# Image credits

All photographs are free to use under the [Unsplash License](https://unsplash.com/license), sourced through Picsum Photos and stored locally (no hotlinking).

| File | Photographer | Source | Size |
|---|---|---|---|
| `light-branches.jpg` | [Alejandro Escamilla](https://unsplash.com/photos/Iuq0EL4EINY) | Picsum / Unsplash | 274 KB |
| `light-bloom.jpg` | [Shane Colella](https://unsplash.com/photos/znM0ujn2RUA) | Picsum / Unsplash | 100 KB |
| `light-golden-field.jpg` | [Alexander Shustov](https://unsplash.com/photos/2FrX56QL7P8) | Picsum / Unsplash | 135 KB |
| `light-sky-trail.jpg` | [J Duclos](https://unsplash.com/photos/6qORI5j_6n8) | Picsum / Unsplash | 91 KB |
| `light-bulbs.jpg` | [Rula Sibai](https://unsplash.com/photos/qVj3KuEikvg) | Picsum / Unsplash | 159 KB |
| `light-lake-mist.jpg` | [Tina Rataj](https://unsplash.com/photos/pwaaqfoMibI) | Picsum / Unsplash | 101 KB |
| `light-sunset.jpg` | [Yoni Kaplan-Nadel](https://unsplash.com/photos/iJnZwLBOB1I) | Picsum / Unsplash | 188 KB |
| `studio-desk.jpg` | [Aleks Dorohovich](https://unsplash.com/photos/nJdwUHmaY8A) | Picsum / Unsplash | 142 KB |
| `studio-interior.jpg` | [Luke Chesser](https://unsplash.com/photos/KR2mdHJ5qMg) | Picsum / Unsplash | 107 KB |
| `light-fence-sun.jpg` | [Art Wave](https://unsplash.com/photos/algEQavPY4M) | Picsum / Unsplash | 225 KB |
| `light-pier.jpg` | [Tyler Wanlass](https://unsplash.com/photos/L7MpmBGpM94) | Picsum / Unsplash | 222 KB |

## Gemstone renders (original)

`gem-spin.webp`, `gem-a.webp`, `gem-b.webp` and `gem-c.webp` are original renders made for Lumina in Blender 4.5 LTS (Cycles, transparent film). The procedural 8-fold brilliant-cut mesh, gold transmission material, five-light rig and camera are defined in `assets/gem/make_gemstone.py`; the saved scene is `assets/gem/gemstone.blend`.

Rebuild the web assets from the render frames:

```sh
blender -b --factory-startup --python assets/gem/make_gemstone.py -- spin /tmp/gem-frames 30 480 560 32
python3 assets/gem/pack_assets.py /tmp/gem-frames assets/img
```
