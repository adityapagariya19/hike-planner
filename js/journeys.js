/* Original editorial itineraries. Distances and stages are illustrative. */
'use strict';
const journeys = [
  {
    id:'dolomites', name:'Dolomites', area:'Italy', title:'Seceda Ridge',
    type:'Mountain', pace:'Moderate', season:'June – September', stay:'Valley inns & mountain huts',
    intro:'Start among the woodcarvers’ workshops of Ortisei. Over five days the path climbs from spruce woods to open pasture, with the pale spires of the Odle always somewhere on the horizon.',
    days:[
      ['Ortisei', 6, 'Follow the stream out of Ortisei, passing timber balconies and small workshops before an easy loop through the spruce woods.'],
      ['Resciesa', 10, 'Climb under the tree canopy to the broad Resciesa pastures. Stop at a wooden hut for dumplings and an open view across Val Gardena.'],
      ['Seceda', 11, 'Walk the grass crest towards the Odle peaks. From here the soft green ridge gives way to a wall of pale limestone.'],
      ['Pieralongia', 10, 'Pass between the two leaning boulders of Pieralongia and follow the lower path to a cluster of old hay barns.'],
      ['Val Gardena', 9, 'Descend past the tree line and take the valley path home. Leave the afternoon free for a café stop in the village.']
    ]
  },
  {
    id:'patagonia', name:'Patagonia', area:'Argentina', title:'Fitz Roy Lakes',
    type:'Mountain', pace:'Challenging', season:'November – March', stay:'Guesthouses & camps',
    intro:'Settle into El Chaltén and spend six days following rivers and old glacial valleys. Autumn turns the lenga forest a deep rust colour below the ice.',
    days:[
      ['El Chaltén', 5, 'Begin with a short climb above the town to see the two river valleys and the ridges that divide them.'],
      ['Capri', 10, 'Follow switchbacks through lenga woods to Laguna Capri, a still lake that mirrors the peaks on calm mornings.'],
      ['Poincenot', 9, 'Walk through the open flats beneath Fitz Roy, taking a long break near the Río Blanco.'],
      ['Los Tres', 12, 'Make the steep climb to the rim of Laguna de los Tres. Look back over the small lakes on the return walk.'],
      ['Madre', 13, 'Follow the trail past the Madre and Hija lagoons as the view shifts from Fitz Roy to Cerro Torre.'],
      ['Laguna Torre', 13, 'A last walk into the glacial valley leads to Laguna Torre and a return along the Fitz Roy River.']
    ]
  },
  {
    id:'iceland', name:'Iceland', area:'Iceland', title:'The South Coast',
    type:'Coast', pace:'Leisurely', season:'May – September', stay:'Coastal guesthouses',
    intro:'Three short walks linked by road along Iceland’s south coast. Water takes a different form at every stop, from fine mist and white surf to a river cutting through black rock.',
    days:[
      ['Skógar', 6, 'Start below Skógafoss and spend the morning along the waterfall trail. Return to the village for a long lunch.'],
      ['Dyrhólaey', 5, 'Take in the sea arch and the black ribbon of sand from the headland viewpoints. Watch the changing light on the Atlantic.'],
      ['Vík', 5, 'Close the journey with a stroll through Vík and a hillside view of the sea stacks beyond the village.']
    ]
  },
  {
    id:'madeira', name:'Madeira', area:'Portugal', title:'Atlantic Footpaths',
    type:'Coast', pace:'Moderate', season:'April – June', stay:'Village guesthouses',
    intro:'Spend four days on an island of sharp contrasts. Road transfers link the dry eastern tip, the green north shore and the quiet paths above the vineyards.',
    days:[
      ['Machico', 6, 'Walk from the old town to viewpoints over the bay. Take the afternoon to explore the small streets behind the waterfront.'],
      ['São Lourenço', 8, 'Follow the red rock peninsula between coves and watch the waves hit opposite sides of the headland.'],
      ['Porto da Cruz', 9, 'Trace the terraces above the north coast, then return to the village where sugar cane once filled the valley.'],
      ['Santana', 8, 'Finish in the cooler uplands, following a stretch of levada through the shade of the laurel forest.']
    ]
  },
  {
    id:'nepal', name:'Annapurna', area:'Nepal', title:'Foothill Villages',
    type:'Mountain', pace:'Challenging', season:'October – November', stay:'Mountain teahouses',
    intro:'A week of stone staircases, terraced fields and shared teahouse tables beneath the Annapurna range. Each turn of the trail opens a different view across the valley.',
    days:[
      ['Nayapul', 7, 'Begin beside the river, with a gentle introduction to the stone paths between farming villages.'],
      ['Ulleri', 8, 'Spend the morning on old stone steps. Break up the long ascent with stops in the small hillside courtyards.'],
      ['Ghorepani', 10, 'Follow the forest path between rhododendrons to the blue roofs of the village.'],
      ['Poon Hill', 6, 'Walk up to the broad viewpoint and watch the first light cross the peaks. Spend another night in Ghorepani.'],
      ['Tadapani', 11, 'Undulating ridges give way to mossy forest and a village overlooking Annapurna South.'],
      ['Ghandruk', 9, 'Descend through the woods to streets of slate roofs and stone steps, with an afternoon to explore the village.'],
      ['Birethanti', 10, 'Follow the terraces down to the river and finish the walking week with a road transfer to Pokhara.']
    ]
  },
  {
    id:'skye', name:'Isle of Skye', area:'Scotland', title:'The Trotternish Coast',
    type:'Coast', pace:'Moderate', season:'May – September', stay:'Small inns',
    intro:'Use Portree as a base for four days of short drives and long walks. The route moves between sea cliffs, sculpted hills and quiet harbour streets.',
    days:[
      ['Portree', 5, 'Trace the bays beyond the harbour on a woodland loop with views back to the painted houses.'],
      ['The Storr', 8, 'Climb from the road towards the great tilted rock pinnacles. Look east across the Sound of Raasay.'],
      ['Quiraing', 9, 'Explore the folds of the northern escarpment on a loop between grassy banks and tilted cliffs.'],
      ['Staffin', 7, 'Walk the lower coast around Staffin, finishing with views back towards the ridge from the quiet shore.']
    ]
  }
].map(j => ({...j, km:j.days.reduce((sum,d)=>sum+d[1],0)}));

const notes = [
  {
    title:'The quiet ritual of a mountain hut', image:'hut', category:'Hut life', journey:'dolomites',
    alt:'Windows lit in a high mountain refuge at dusk.',
    teaser:'What happens between taking off your boots and the first coffee of the morning.',
    sections:[
      ['The boot room','Every arrival sounds the same. A heavy door catches on its hinge, a pack lands on a bench, then the small, careful work of untying wet knots begins. By the time you trade your boots for a pair of house slippers, the pace of the day has already changed.'],
      ['A seat at the long table','At a rifugio, ask the host about dinner and breakfast when you check in. A place at a shared table is a chance to hear about the other side of the pass. Someone has usually walked tomorrow’s route in reverse, and their account will contain a hundred details missing from your map.'],
      ['A little preparation tonight','Take the things you need in the morning out of your backpack before lights out. Leave the rustling bags in the gear room. Put your water bottle beside the pack. Small courtesies carry a long way in a room of tired walkers.'],
      ['The last few minutes','Before you leave, sit outside with your coffee for a moment. There’s a brief interval after breakfast when the paths are empty and the valley still looks blue. It may be the part of the walk you remember most.']
    ]
  },
  {
    title:'How to pack for a walk between villages', image:'backpack', category:'Packing', journey:'madeira',
    alt:'A red pack, wool socks, notebook and walking boots laid out on wood.',
    teaser:'A simple packing routine for the days when your bed and dinner are waiting at the next stop.',
    sections:[
      ['Start with the night','Ask each place what it provides. A towel, bedding or a place to wash clothes can change the size of the bag you carry. Make a little column for each night, and write down only the differences.'],
      ['Pack by the hour','Imagine the first hour of the walk. The paper map, water and a layer for a cool start all belong within reach. The clean shirt you’ll wear to dinner can live at the bottom. A separate bag for damp clothes keeps the two parts of the day apart.'],
      ['Leave space for lunch','An overfilled pack turns a stop at a bakery into a puzzle. Leave a pocket free for bread, a piece of fruit or the remains of yesterday’s cheese. The same space will take a rolled-up layer later on.'],
      ['Try it on the stairs','Finish packing a day early. Take the whole bag on a walk around the neighbourhood and up a flight of steps. Notice what shifts, what rattles and what takes too long to find. Repack once while that short walk is still fresh.']
    ]
  },
  {
    title:'The first cup beneath Fitz Roy', image:'camp', category:'Photo essay', journey:'patagonia',
    alt:'A cup of coffee and a sunrise view through the open tent.',
    teaser:'A tent door, a strip of pink granite and a reason to keep the camera packed for a little longer.',
    sections:[
      ['Before the colour','The first light through the fabric is grey. Across the water there is a line where the rock ends and the cloud begins, but in the half-light it is hard to tell which is which. The zip of a neighbouring tent breaks the silence.'],
      ['A frame within a frame','With the door folded back, the two dark sides of the tent leave a triangle of sky. The landscape is enormous, but the few things in front of it make the scale easier to feel. A sleeve. A chipped enamel rim. A small curl of steam.'],
      ['Five minutes of pink','The colour starts on a single point of granite. It travels across the ridge and then down the face, thin at first, until the whole mountain seems to be holding the light. The water below it is still a cold, improbable blue.'],
      ['After the light','A breeze moves across the lake and breaks the reflection. The last coffee has gone cold. There will be plenty of time to take pictures on the walk out.']
    ]
  }
];

if (typeof module !== 'undefined') module.exports={journeys,notes};
