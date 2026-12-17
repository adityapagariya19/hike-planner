# Hike Planner 3D

**Explore six hiking routes, follow the terrain day by day and build a personal itinerary.**

Website created by **Aditya Pagariya**  
PRN **202501103729**

![A hiker crossing the Seceda ridgeline in the Dolomites](images/dolomites.webp)

## Start exploring

Open `index.html` in a modern browser. The project runs directly from the extracted folder. All artwork, fonts, map textures and scripts are included. There are no build steps or API keys.

1. **Choose a landscape.** Swipe the cover, press the arrow keys or select a thumbnail.
2. **Fly along the route.** Select **3D flyover** or scroll into the mountain scene. Drag to turn the model, change the light or jump to a particular day.
3. **Find a hike.** Filter the collection by landscape, pace or duration. Spin the globe to see where the six walks begin.
4. **Unfold Madeira.** Scroll through the island map or choose one of the four days to trace the path.
5. **Make a plan.** Open **Plan a trip**, choose a route, set the group size and optionally add a date. Select **Create itinerary** to save it. Open a stage to see its location on the model.
6. **Take it with you.** In **Export**, save the itinerary as an offline HTML file or print it. Plans with a start date also include an iCalendar download.

## Hiking collection

| Location | Hike | Days | Distance | Pace |
| --- | --- | ---: | ---: | --- |
| Dolomites, Italy | Seceda Ridge | 5 | 46 km | Moderate |
| Patagonia, Argentina | Fitz Roy Lakes | 6 | 62 km | Challenging |
| South coast, Iceland | The South Coast | 3 | 16 km | Leisurely |
| Madeira, Portugal | Atlantic Footpaths | 4 | 31 km | Moderate |
| Annapurna, Nepal | Foothill Villages | 7 | 61 km | Challenging |
| Isle of Skye, Scotland | The Trotternish Coast | 4 | 29 km | Moderate |

These are illustrative itineraries. Distances are approximate. Check up-to-date maps, trail access and local conditions separately. The project does not provide navigation or make reservations.

## How it works

- **3D terrain.** A seeded height field forms each landscape. Lighting, shadows, vegetation, cabins and coastlines give the mesh depth. A shared camera projection keeps the hiker and route aligned. A Canvas renderer supports browsers without WebGL.
- **World atlas.** The globe combines local land and cloud textures with projected routes and animated flights. Drag it or start a guided tour.
- **Paper map.** Six hinged CSS planes share one SVG drawing of Madeira. Trigonometry keeps neighbouring folds connected as the map opens. The animated route and compass respond to the same scroll position.
- **Trip studio.** Multiple itineraries, packing progress, notes and bookmarks live in browser storage. Saved data stays in that browser profile and may be unavailable in private browsing or when opening local files. Export a copy before clearing browser data.
- **Mobile and accessibility.** The planner changes from two panes to a stacked interface on phones. The page uses native dialogs, keyboard controls and reduced-motion preferences. Sound starts only when selected.

## Project structure

| File | Purpose |
| --- | --- |
| [index.html](index.html) | Page structure, dialogs and inline icons |
| [js/journeys.js](js/journeys.js) | Hiking routes, daily distances and field notes |
| [js/planner.js](js/planner.js) | Itinerary editor, saved trips and interactive stage selection |
| [js/itinerary.js](js/itinerary.js) | Calendar dates, plan validation, HTML and iCalendar exports |
| [js/terrain.js](js/terrain.js) | Terrain mesh, renderer and walking animation |
| [js/sky.js](js/sky.js) | Paraglider, birds, motion preferences and creator pass |
| [js/atlas.js](js/atlas.js) | Globe renderer, flight paths and touch controls |
| [js/motion.js](js/motion.js) | Foldout map, compass, chapter navigation and scroll effects |
| [js/app.js](js/app.js) | Cover, flyover, gallery, dialogs, bookmarks and ambient sound |
| [css/](css/) | Responsive layouts, skyline masks, animation and print rules |

## Development

You can also run a local server from the project directory.

```sh
python3 -m http.server 8000
```

Then open [localhost:8000](http://localhost:8000/). The site uses relative paths and can be hosted under a repository subdirectory. For a static deployment, keep `index.html` at the repository root alongside the asset directories.

The optional test suite uses the built-in Node.js test runner. Run it from the project root with a modern Node.js installation.

```sh
node --test
```

Tests cover asset links, route data, stored plans, leap days, year boundaries, iCalendar line lengths and escaped notes.

See [CREDITS.md](CREDITS.md) for artwork, fonts and map data.

# hike-planner
