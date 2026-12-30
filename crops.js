/* Growing guide. Dates suit the south Midlands of England: last frosts usually
   late April to mid May, so tender plants wait until about 20 May.

   Task: [type, start MM-DD, end MM-DD, title, detail, options]
   type:    prep | sow | plant | care | harvest
   options: once = only in the first year (perennials)
            from = first year this applies, counted from planting (perennials)
            weekly = repeats on the first garden day of each week
            mins = rough minutes, if different from the usual for its type
   dry:     3 = thrives in dry heat, 2 = copes, 1 = thirsty
   work:    1 = little work, 2 = some work, 3 = needs attention most days     */

const PLACES = {
  ground: 'Beds in the ground',
  edges: 'Garden edges',
  raised: 'Raised beds',
  pots: 'Pots',
  bags: 'Grow bags',
  hanging: 'Hanging baskets',
  greenhouse: 'Greenhouse',
  sill: 'Windowsill',
  garage: 'Garage'
};

const KINDS = { veg: 'Veg', greenhouse: 'Greenhouse', salad: 'Salad', herb: 'Herbs', fruit: 'Fruit', flower: 'Flowers' };

const CROPS = [
  // ---------------------------------------------------------------- Everyday veg
  { id: 'potato', name: 'Early potatoes', icon: '🥔', kind: 'veg', dry: 2, work: 1, pick: true, places: ['ground', 'bags', 'pots', 'raised'],
    why: 'Early types are dug by July, before the worst of a dry summer.',
    varieties: 'Charlotte, Swift, Lady Christl',
    tip: 'Water well once flowers appear, as that is when the potatoes swell. Never eat green potatoes.',
    tasks: [
      ['prep', '02-01', '03-10', 'Chit seed potatoes', 'Stand them in egg boxes, eyes up, somewhere cool, light and frost-free. The garage works if it has a window. Otherwise use a cool windowsill.'],
      ['plant', '03-20', '04-20', 'Plant potatoes', '12cm deep, 30cm apart, in rows 60cm apart. For a grow bag or large pot, use 2 or 3 tubers and only part-fill it with compost.'],
      ['care', '04-20', '06-10', 'Earth up potatoes', 'Pull soil up around the stems each time they reach 20cm. Cover the shoots with fleece if frost is forecast.'],
      ['harvest', '06-20', '07-31', 'Dig potatoes', 'Usually ready once the plants flower. Dig up one plant to check the size.']
    ] },
  { id: 'onion', name: 'Onions', icon: '🧅', kind: 'veg', dry: 2, work: 1, pick: true, places: ['ground', 'raised'],
    why: 'Very little work, and they store for months in the garage.',
    varieties: 'Sturon, Red Baron (as sets)',
    tip: 'Weed by hand, because onions hate competition. Stop watering once the bulbs have swollen.',
    tasks: [
      ['plant', '03-10', '04-15', 'Plant onion sets', 'Push into firm soil 10cm apart with the tips just showing. Net them if birds pull them out.'],
      ['care', '04-20', '06-20', 'Weed the onions', 'Little and often. Water only in long dry spells.', { weekly: 1 }],
      ['harvest', '07-25', '08-31', 'Lift and dry onions', 'Lift when the tops flop over. Dry for two weeks somewhere airy, then store in the garage.']
    ] },
  { id: 'garlic', name: 'Garlic', icon: '🧄', kind: 'veg', dry: 3, work: 1, places: ['ground', 'raised', 'pots'],
    why: 'Does most of its growing in the damp spring, then ripens in the heat.',
    varieties: 'Solent Wight or Picardy Wight for late winter planting',
    tip: 'October planting gives the biggest bulbs. Late winter planting still works with the right variety.',
    tasks: [
      ['plant', '01-10', '03-05', 'Plant garlic cloves', 'Single cloves, pointed end up, 15cm apart, with the tip 2 to 3cm below the surface. Wait if the soil is frozen or sodden.'],
      ['harvest', '07-01', '08-10', 'Lift garlic', 'Lift when the lower leaves turn yellow. Dry it under cover before storing.']
    ] },
  { id: 'beetroot', name: 'Beetroot', icon: '🌱', kind: 'veg', dry: 2, work: 1, pick: true, places: ['raised', 'ground', 'pots'],
    why: 'Copes with dry weather once rooted, and is hard to get wrong.',
    varieties: 'Boltardy, Chioggia',
    tip: 'A steady soak each week in dry spells stops the roots going woody. The leaves are edible too.',
    tasks: [
      ['sow', '04-01', '05-15', 'Sow beetroot', 'Sow 2cm deep in rows 30cm apart. Thin to 10cm apart.'],
      ['sow', '06-01', '07-10', 'Sow more beetroot', 'A second row gives roots for autumn. Water the row before sowing.'],
      ['harvest', '06-25', '10-20', 'Pull beetroot', 'Best between golf ball and tennis ball size.']
    ] },
  { id: 'carrot', name: 'Carrots', icon: '🥕', kind: 'veg', dry: 2, work: 2, places: ['raised', 'pots', 'ground'],
    why: 'Deep roots find their own water. Raised beds suit them if your soil is heavy clay.',
    varieties: 'Nantes, Flyaway, Paris Market (for pots)',
    tip: 'Fine mesh keeps carrot fly off. Do not add fresh manure, as it makes the roots fork.',
    tasks: [
      ['sow', '04-01', '06-30', 'Sow carrots', 'Sow thinly, 1cm deep, straight where they will grow. Keep the row damp until seedlings show, which can take 3 weeks.'],
      ['care', '05-15', '07-15', 'Thin the carrots', 'Thin to 5cm apart in the evening, then water and re-cover.'],
      ['harvest', '07-10', '10-31', 'Pull carrots', 'Start with the biggest and leave the rest to grow.']
    ] },
  { id: 'chard', name: 'Swiss chard', icon: '🥬', kind: 'veg', dry: 2, work: 1, pick: true, places: ['raised', 'ground', 'pots', 'edges'],
    why: 'Copes with heat far better than spinach and crops for months.',
    varieties: 'Bright Lights, Fordhook Giant',
    tip: 'Pretty enough for the flower borders. Pick the outer leaves and it keeps growing.',
    tasks: [
      ['sow', '04-10', '07-10', 'Sow chard', '2cm deep, thinning to 25cm apart. Or start in pots and plant out.'],
      ['harvest', '06-20', '11-15', 'Pick chard', 'Take a few outer leaves from each plant.']
    ] },
  { id: 'courgette', name: 'Courgettes', icon: '🥒', kind: 'veg', dry: 2, work: 2, pick: true, places: ['ground', 'raised', 'pots', 'bags'],
    why: 'Loves the heat, and two plants will feed a family.',
    varieties: 'Defender, Parador, Black Beauty',
    tip: 'Mulch thickly and water the base, not the leaves. If a courgette tastes very bitter, do not eat it.',
    tasks: [
      ['sow', '04-20', '05-20', 'Sow courgettes under cover', 'One seed per pot, on its edge, 2cm deep, in the greenhouse or on a windowsill.'],
      ['plant', '05-22', '06-20', 'Plant out courgettes', 'Harden off for a week first. Space 90cm apart with plenty of compost in each hole.'],
      ['harvest', '07-01', '09-30', 'Pick courgettes', 'Pick at 10 to 15cm, two or three times a week.']
    ] },
  { id: 'squash', name: 'Winter squash', icon: '🎃', kind: 'veg', dry: 2, work: 1, places: ['ground', 'edges'],
    why: 'Big leaves shade the soil and hold moisture in. The fruit keeps into winter.',
    varieties: 'Uchiki Kuri, Crown Prince, Honeyboat',
    tip: 'Let it sprawl along the garden edges where little else is growing.',
    tasks: [
      ['sow', '04-20', '05-15', 'Sow squash under cover', 'One seed per pot, 2cm deep, somewhere warm.'],
      ['plant', '05-25', '06-15', 'Plant out squash', 'Allow about 1.2m each. Dig in a bucket of compost and mulch well.'],
      ['care', '07-15', '08-31', 'Lift squash off the soil', 'Rest each fruit on a tile or some straw. Pinch out the growing tips in August.'],
      ['harvest', '09-15', '10-20', 'Harvest squash', 'Cut with a long stalk before the first frost. Leave in the sun or greenhouse for 10 days, then store.']
    ] },
  { id: 'frenchbean', name: 'French beans', icon: '🫘', kind: 'veg', dry: 2, work: 2, pick: true, places: ['ground', 'raised', 'pots', 'edges'],
    why: 'Handles warm, dry weather better than runner beans, which drop their flowers.',
    varieties: 'Cobra (climbing), Safari (dwarf)',
    tip: 'Water when flowering. Always cook the beans before eating.',
    tasks: [
      ['sow', '04-25', '05-20', 'Sow French beans under cover', 'One seed per small pot, 4cm deep, in the greenhouse.'],
      ['plant', '05-22', '06-20', 'Plant out French beans', 'Put up canes first for climbing types. Space 20cm apart.'],
      ['sow', '06-10', '07-05', 'Sow more beans outside', 'Straight into warm soil, for picking into September.'],
      ['harvest', '07-05', '09-30', 'Pick French beans', 'Pick every few days while slim, or the plants stop producing.']
    ] },
  { id: 'broadbean', name: 'Broad beans', icon: '🫛', kind: 'veg', dry: 2, work: 2, places: ['ground', 'raised'],
    why: 'Enjoys the cool British spring and is finished before high summer.',
    varieties: 'Aquadulce Claudia, The Sutton (short)',
    tip: 'Pinch out the tips when the first pods form, to put off blackfly.',
    tasks: [
      ['sow', '02-10', '04-10', 'Sow broad beans', '5cm deep and 20cm apart, or start in pots in the greenhouse.'],
      ['care', '05-10', '06-10', 'Pinch out broad bean tips', 'Remove the top 8cm once small pods show. Support with string and canes.'],
      ['harvest', '06-10', '07-20', 'Pick broad beans', 'Start from the bottom of the plant, while the pods are young.']
    ] },
  { id: 'pea', name: 'Peas', icon: '🫛', kind: 'veg', dry: 1, work: 2, places: ['ground', 'raised', 'pots'],
    why: 'Best in the cool of spring. Sow early so they beat the heat.',
    varieties: 'Kelvedon Wonder, Sugar Ann (sugar snap)',
    tip: 'Skip summer sowings in a dry year, because they get mildew.',
    tasks: [
      ['sow', '03-05', '04-30', 'Sow peas', '4cm deep in a wide row. Push in twiggy sticks for support and net against pigeons.'],
      ['harvest', '06-01', '07-20', 'Pick peas', 'Pick often and eat straight away.']
    ] },
  { id: 'sweetcorn', name: 'Sweetcorn', icon: '🌽', kind: 'veg', dry: 2, work: 2, places: ['ground', 'raised'],
    why: 'Enjoys a hot summer, and tastes best cooked within minutes of picking.',
    varieties: 'Swift, Lark',
    tip: 'Plant in a block, not a row, so the wind can pollinate it. Water when the tassels appear.',
    tasks: [
      ['sow', '04-20', '05-15', 'Sow sweetcorn under cover', 'One seed per deep pot in the greenhouse.'],
      ['plant', '05-25', '06-15', 'Plant out sweetcorn', 'In a block, 40cm apart each way.'],
      ['harvest', '08-10', '09-25', 'Pick sweetcorn', 'Ready when the tassels are brown and a kernel oozes milky juice.']
    ] },
  { id: 'asparagus', name: 'Asparagus', icon: '🌱', kind: 'veg', dry: 3, work: 2, perennial: true, places: ['ground', 'raised'],
    why: 'Deep-rooted and drought-hardy once settled. It crops for up to 20 years.',
    varieties: 'Gijnlim, Backlim',
    tip: 'A long-term one: leave it uncut for the first two years. It needs its own bed.',
    tasks: [
      ['prep', '02-15', '03-20', 'Prepare the asparagus bed', 'Clear every weed root and dig in compost. Good drainage matters most.', { once: 1 }],
      ['plant', '03-20', '04-25', 'Plant asparagus crowns', 'Spread the roots over a ridge in a 20cm trench, 40cm apart, and cover.', { once: 1 }],
      ['harvest', '04-20', '06-10', 'Cut asparagus', 'Cut spears at 15cm, just below the soil. Stop in mid June.', { from: 2 }],
      ['care', '11-01', '11-30', 'Cut back asparagus', 'Cut down the yellow ferny growth and mulch.']
    ] },

  // ------------------------------------------------------------------ Greenhouse
  { id: 'tomato', name: 'Tomatoes', icon: '🍅', kind: 'greenhouse', dry: 2, work: 2, pick: true, places: ['greenhouse', 'bags', 'pots'],
    why: 'The best use of a small greenhouse, and hot summers make them sweeter.',
    varieties: 'Sungold, Gardener’s Delight, Alicante',
    tip: 'Uneven watering causes split fruit and black bottoms, so keep it steady.',
    tasks: [
      ['sow', '02-20', '03-31', 'Sow tomatoes indoors', 'On a warm windowsill, 1cm deep. Move into small pots once they have two proper leaves.'],
      ['plant', '05-01', '05-31', 'Plant tomatoes in the greenhouse', 'Two per grow bag. Keep fleece handy for cold nights. Outdoor plants wait until late May.'],
      ['care', '06-01', '08-31', 'Feed tomatoes and pinch out', 'Weekly tomato feed once the first fruits set. Pinch out side shoots on tall types.', { weekly: 1 }],
      ['harvest', '07-10', '10-10', 'Pick tomatoes', 'Pick when fully coloured. Ripen the last green ones indoors.']
    ] },
  { id: 'tumbling', name: 'Tumbling tomatoes', icon: '🍅', kind: 'greenhouse', dry: 1, work: 3, places: ['hanging', 'pots'],
    why: 'Made for hanging baskets, and there is no pinching out.',
    varieties: 'Tumbling Tom Red, Tumbling Tom Yellow',
    tip: 'Baskets dry out fast and need daily water in the heat. Hang them out of the wind.',
    tasks: [
      ['sow', '03-01', '04-10', 'Sow tumbling tomatoes indoors', 'On a warm windowsill, 1cm deep.'],
      ['plant', '05-22', '06-15', 'Hang out tomato baskets', 'One plant per basket. Harden off first.'],
      ['care', '06-15', '08-31', 'Feed basket tomatoes', 'Tomato feed once a week.', { weekly: 1 }],
      ['harvest', '07-10', '09-30', 'Pick basket tomatoes', 'Little and often.']
    ] },
  { id: 'chilli', name: 'Chillies', icon: '🌶️', kind: 'greenhouse', dry: 3, work: 2, pick: true, places: ['greenhouse', 'pots', 'sill'],
    why: 'Love the heat and do not mind drying out a little between waterings.',
    varieties: 'Apache (small), Hungarian Hot Wax (mild), Cayenne',
    tip: 'They need a long season, so they are one of the first seeds to sow.',
    tasks: [
      ['sow', '01-20', '03-15', 'Sow chillies indoors', 'They need real warmth, around 20 to 25°C, so use a propagator or a warm windowsill.'],
      ['plant', '05-05', '06-10', 'Move chillies to the greenhouse', 'Into 20cm pots. They can go on a sunny patio from June.'],
      ['harvest', '07-20', '10-20', 'Pick chillies', 'Green for mild, red for hotter. Freeze or dry any spares.']
    ] },
  { id: 'pepper', name: 'Sweet peppers', icon: '🫑', kind: 'greenhouse', dry: 2, work: 2, places: ['greenhouse', 'pots', 'bags'],
    why: 'Need warmth to ripen, so a hot summer suits them.',
    varieties: 'Mohawk (compact), California Wonder',
    tip: 'Pick the first ones green to encourage more.',
    tasks: [
      ['sow', '02-10', '03-25', 'Sow peppers indoors', 'Somewhere warm, 1cm deep.'],
      ['plant', '05-05', '06-10', 'Plant peppers in the greenhouse', 'One per 25cm pot, or three to a grow bag.'],
      ['care', '06-15', '08-31', 'Feed peppers', 'Weekly tomato feed once fruits form.', { weekly: 1 }],
      ['harvest', '07-25', '10-10', 'Pick peppers', 'Leave until red if you like them sweeter.']
    ] },
  { id: 'cucumber', name: 'Cucumbers', icon: '🥒', kind: 'greenhouse', dry: 1, work: 3, places: ['greenhouse', 'bags'],
    why: 'One plant gives plenty, but it needs watering every day.',
    varieties: 'Mini Munch, Carmen',
    tip: 'Splash the greenhouse floor with water on hot days, because cucumbers like humid air.',
    tasks: [
      ['sow', '03-20', '04-30', 'Sow cucumbers indoors', 'On its edge, 1cm deep, somewhere warm.'],
      ['plant', '05-10', '06-10', 'Plant cucumbers in the greenhouse', 'Train up a string or cane.'],
      ['harvest', '06-25', '09-30', 'Pick cucumbers', 'Cut them young to keep more coming.']
    ] },
  { id: 'aubergine', name: 'Aubergines', icon: '🍆', kind: 'greenhouse', dry: 2, work: 2, places: ['greenhouse', 'pots'],
    why: 'Struggles in a dull summer but does well in a hot one.',
    varieties: 'Bonica, Ophelia (small)',
    tip: 'Buying young plants in May is easier than starting from seed.',
    tasks: [
      ['sow', '02-01', '03-10', 'Sow aubergines indoors', 'Around 20 to 25°C, 1cm deep.'],
      ['plant', '05-10', '06-10', 'Plant aubergines in the greenhouse', 'One per 25cm pot. Pinch out the top at 30cm.'],
      ['harvest', '08-01', '10-05', 'Pick aubergines', 'Pick while the skin is shiny.']
    ] },

  // ---------------------------------------------------------------------- Salad
  { id: 'lettuce', name: 'Cut-and-come-again salad', icon: '🥗', kind: 'salad', dry: 1, work: 2, places: ['raised', 'pots', 'hanging', 'greenhouse', 'bags'],
    why: 'Quick and easy in spring and autumn. It bolts in high summer heat.',
    varieties: 'Salad Bowl, Lollo Rossa, Little Gem',
    tip: 'Give summer sowings afternoon shade, for example behind the beans.',
    tasks: [
      ['sow', '03-10', '05-31', 'Sow salad leaves', 'Sow a short row or pot every three weeks, barely covered.'],
      ['sow', '08-10', '09-20', 'Sow autumn salad', 'In the greenhouse or under fleece for later pickings.'],
      ['harvest', '04-25', '10-31', 'Pick salad leaves', 'Snip at 10cm and leave the stumps to regrow.']
    ] },
  { id: 'nzspinach', name: 'New Zealand spinach', icon: '🥬', kind: 'salad', dry: 3, work: 1, places: ['ground', 'raised', 'pots', 'edges'],
    why: 'Keeps producing through heat that makes normal spinach give up.',
    varieties: 'Usually sold simply as New Zealand spinach',
    tip: 'Not a true spinach, but cook it in the same way.',
    tasks: [
      ['sow', '04-15', '05-15', 'Sow New Zealand spinach under cover', 'Soak the seeds overnight first.'],
      ['plant', '05-22', '06-15', 'Plant out New Zealand spinach', '45cm apart. It spreads and covers the soil.'],
      ['harvest', '07-01', '10-10', 'Pick New Zealand spinach', 'Pinch off the tips regularly.']
    ] },
  { id: 'springonion', name: 'Spring onions', icon: '🌱', kind: 'salad', dry: 1, work: 2, places: ['raised', 'pots', 'ground'],
    why: 'Fits into any gap and is ready in about 10 weeks.',
    varieties: 'White Lisbon, Performer',
    tip: 'Sow a pinch in a pot every few weeks.',
    tasks: [
      ['sow', '03-15', '07-10', 'Sow spring onions', 'Thinly, 1cm deep, every three weeks.'],
      ['harvest', '05-25', '09-30', 'Pull spring onions', 'Water first so they slide out easily.']
    ] },
  { id: 'radish', name: 'Radishes', icon: '🔴', kind: 'salad', dry: 1, work: 2, places: ['raised', 'pots', 'ground'],
    why: 'The quickest win of the year, ready in about 5 weeks.',
    varieties: 'French Breakfast, Cherry Belle',
    tip: 'Best in spring, as heat and dry soil make them fierce.',
    tasks: [
      ['sow', '03-10', '05-20', 'Sow radishes', '1cm deep and 2cm apart, every two weeks.'],
      ['harvest', '04-15', '06-25', 'Pull radishes', 'Pull them small.']
    ] },

  // ---------------------------------------------------------------------- Herbs
  { id: 'rosemary', name: 'Rosemary', icon: '🌿', kind: 'herb', dry: 3, work: 1, pick: true, perennial: true, places: ['edges', 'pots', 'ground'],
    why: 'Made for hot, dry spots and evergreen all year.',
    varieties: 'Miss Jessopp’s Upright, Prostratus (trailing)',
    tip: 'Wet winter roots kill it, not drought. Add grit to heavy soil.',
    tasks: [
      ['plant', '04-10', '06-10', 'Plant rosemary', 'Sunny spot with sharp drainage. Water it through its first summer.', { once: 1 }],
      ['care', '06-01', '07-10', 'Trim rosemary', 'Lightly after flowering. Do not cut into old bare wood.', { from: 1 }],
      ['harvest', '05-01', '10-31', 'Pick rosemary', 'Whenever you need it.', { from: 1 }]
    ] },
  { id: 'thyme', name: 'Thyme', icon: '🌿', kind: 'herb', dry: 3, work: 1, perennial: true, places: ['pots', 'edges', 'hanging', 'raised'],
    why: 'Tiny, tough and good at the edge of a basket or raised bed.',
    varieties: 'Common thyme, lemon thyme',
    tip: 'Bees love the flowers.',
    tasks: [
      ['plant', '04-10', '06-15', 'Plant thyme', 'Gritty compost and full sun.', { once: 1 }],
      ['care', '07-01', '08-10', 'Trim thyme', 'Clip after flowering to keep it bushy.'],
      ['harvest', '05-15', '10-15', 'Pick thyme', 'Snip sprigs as needed.']
    ] },
  { id: 'sage', name: 'Sage', icon: '🌿', kind: 'herb', dry: 3, work: 1, perennial: true, places: ['edges', 'pots', 'ground'],
    why: 'Soft grey leaves that shrug off drought.',
    varieties: 'Common sage, Purpurascens (purple)',
    tip: 'Replace every 4 or 5 years, when it gets woody.',
    tasks: [
      ['plant', '04-10', '06-15', 'Plant sage', 'Full sun, 50cm apart.', { once: 1 }],
      ['care', '03-20', '04-20', 'Prune sage', 'Cut back by about a third, above new shoots.', { from: 1 }],
      ['harvest', '05-15', '10-31', 'Pick sage', 'Flavour is strongest before flowering.']
    ] },
  { id: 'oregano', name: 'Oregano', icon: '🌿', kind: 'herb', dry: 3, work: 1, perennial: true, places: ['pots', 'edges', 'raised'],
    why: 'The hotter and drier it is, the better it tastes.',
    varieties: 'Greek oregano',
    tip: 'Dry a bunch in the garage for winter.',
    tasks: [
      ['plant', '04-15', '06-15', 'Plant oregano', 'Sunny spot in poor, well-drained soil.', { once: 1 }],
      ['harvest', '06-01', '09-30', 'Pick oregano', 'Cut whole stems just before flowering for drying.'],
      ['care', '10-01', '11-10', 'Cut back oregano', 'Trim the old stems down to a few centimetres.']
    ] },
  { id: 'basil', name: 'Basil', icon: '🌿', kind: 'herb', dry: 1, work: 2, places: ['greenhouse', 'sill', 'pots'],
    why: 'Loves warmth and sits happily beside the tomatoes.',
    varieties: 'Sweet Genovese',
    tip: 'Water in the morning. Basil hates wet feet overnight.',
    tasks: [
      ['sow', '03-20', '06-15', 'Sow basil indoors', 'On a warm windowsill, barely covered.'],
      ['plant', '05-15', '06-30', 'Move basil to the greenhouse', 'Several to a pot.'],
      ['harvest', '06-01', '09-20', 'Pick basil', 'Pinch out the tops to keep it bushy.']
    ] },
  { id: 'chives', name: 'Chives', icon: '🌱', kind: 'herb', dry: 2, work: 1, perennial: true, places: ['pots', 'raised', 'edges'],
    why: 'Comes back every spring with almost no attention.',
    varieties: 'Common chives, garlic chives',
    tip: 'The flowers are edible too.',
    tasks: [
      ['plant', '03-20', '06-10', 'Plant chives', 'Sun or light shade.', { once: 1 }],
      ['harvest', '04-15', '10-10', 'Snip chives', 'Cut right down after flowering for fresh growth.']
    ] },

  // ---------------------------------------------------------------------- Fruit
  { id: 'strawberry', name: 'Strawberries', icon: '🍓', kind: 'fruit', dry: 2, work: 2, pick: true, perennial: true, places: ['raised', 'ground', 'hanging', 'pots'],
    why: 'Comes back each year, and needs far less watering in a bed than in a basket.',
    varieties: 'Honeoye, Cambridge Favourite, Mara des Bois',
    tip: 'Plants in baskets and pots need daily water when fruiting. Those in the ground cope better.',
    tasks: [
      ['plant', '03-10', '04-30', 'Plant strawberries', 'Keep the crown level with the soil. Space 35cm apart, or about 4 to a basket.', { once: 1 }],
      ['care', '05-10', '06-10', 'Straw and net strawberries', 'Straw under the fruit, netting over the top for the birds.'],
      ['harvest', '06-05', '07-20', 'Pick strawberries', 'Pick when red all over. The first year is a light crop.'],
      ['care', '07-25', '08-31', 'Cut back strawberries', 'Remove old leaves, and pot up runners for free plants.']
    ] },
  { id: 'raspberry', name: 'Autumn raspberries', icon: '🍇', kind: 'fruit', dry: 2, work: 1, perennial: true, places: ['ground', 'edges', 'raised'],
    why: 'Fruits once the worst heat has passed, and pruning is dead simple.',
    varieties: 'Autumn Bliss, Polka, Joan J',
    tip: 'Mulch well every spring, because the roots are shallow.',
    tasks: [
      ['plant', '01-05', '03-15', 'Plant raspberry canes', 'Bare-root canes, 45cm apart and 5cm deep. Not when the soil is frozen.', { once: 1 }],
      ['care', '02-01', '02-28', 'Cut down raspberry canes', 'Cut every cane to ground level.', { from: 1 }],
      ['care', '03-15', '04-20', 'Mulch raspberries', 'A thick layer of compost over damp soil.'],
      ['harvest', '08-15', '10-20', 'Pick raspberries', 'Ripe ones slide off with a gentle tug.']
    ] },
  { id: 'gooseberry', name: 'Gooseberries', icon: '🟢', kind: 'fruit', dry: 2, work: 1, perennial: true, places: ['ground', 'edges', 'pots'],
    why: 'Tough, copes with some shade, and crops early in summer.',
    varieties: 'Invicta, Hinnonmäki Red',
    tip: 'Check for sawfly caterpillars from April, as they can strip a bush in days.',
    tasks: [
      ['plant', '01-05', '03-15', 'Plant a gooseberry bush', 'Bare-root, 1.2m apart, with compost.', { once: 1 }],
      ['care', '01-10', '02-28', 'Prune gooseberries', 'Open up the middle and shorten the side shoots.', { from: 1 }],
      ['harvest', '06-10', '07-20', 'Pick gooseberries', 'Thin in June for cooking, then leave the rest to sweeten.', { from: 1 }]
    ] },
  { id: 'rhubarb', name: 'Rhubarb', icon: '🌱', kind: 'fruit', dry: 2, work: 1, perennial: true, places: ['ground', 'edges'],
    why: 'Crops in spring before any drought, and lasts for years.',
    varieties: 'Timperley Early, Victoria',
    tip: 'Only the stalks are edible. The leaves are poisonous.',
    tasks: [
      ['plant', '01-05', '03-20', 'Plant a rhubarb crown', 'Bud just at soil level, with plenty of compost. Allow about 1m.', { once: 1 }],
      ['harvest', '04-10', '06-20', 'Pull rhubarb', 'Twist and pull, leaving at least half the stalks.', { from: 1 }],
      ['care', '11-10', '12-10', 'Mulch rhubarb', 'Clear dead leaves and mulch around the crown, not over it.']
    ] },
  { id: 'fig', name: 'Fig', icon: '🌳', kind: 'fruit', dry: 3, work: 1, pick: true, perennial: true, places: ['pots', 'edges'],
    why: 'A true heat lover. A sunny wall and a big pot are all it needs.',
    varieties: 'Brown Turkey',
    tip: 'Keeping the roots cramped gives more fruit and fewer leaves. The sap irritates skin, so wear gloves.',
    tasks: [
      ['plant', '03-20', '05-10', 'Plant a fig', 'In a 45cm pot against a south or west-facing wall.', { once: 1 }],
      ['care', '06-01', '06-30', 'Pinch out fig shoots', 'Pinch new shoots back to 5 leaves.', { from: 1 }],
      ['harvest', '08-15', '09-30', 'Pick figs', 'Ready when they hang down and feel soft.', { from: 1 }],
      ['care', '11-10', '12-10', 'Protect the fig for winter', 'Move the pot into the garage or greenhouse, or wrap it in fleece.']
    ] },
  { id: 'grape', name: 'Grapevine', icon: '🍇', kind: 'fruit', dry: 3, work: 1, perennial: true, places: ['edges', 'ground', 'greenhouse'],
    why: 'Deep roots mean it rarely needs water once settled.',
    varieties: 'Boskoop Glory (outdoors), Phoenix',
    tip: 'Only prune hard in midwinter. Later cuts bleed sap.',
    tasks: [
      ['plant', '03-10', '05-10', 'Plant a grapevine', 'On a sunny wall or fence with wires to climb.', { once: 1 }],
      ['care', '06-10', '08-10', 'Tie in and trim the vine', 'Shorten side shoots to let the sun in.'],
      ['harvest', '09-15', '10-20', 'Pick grapes', 'Taste one first, because colour comes before sweetness.', { from: 2 }],
      ['care', '12-01', '12-31', 'Prune the grapevine', 'Cut side shoots back to 2 buds while fully dormant.']
    ] },

  // -------------------------------------------------------------------- Flowers
  { id: 'nasturtium', name: 'Nasturtiums', icon: '🌼', kind: 'flower', dry: 3, work: 1, places: ['edges', 'hanging', 'pots', 'raised'],
    why: 'Thrives on neglect and poor soil. The flowers and leaves are edible.',
    varieties: 'Alaska Mixed, Empress of India',
    tip: 'Lures blackfly and cabbage whites away from the veg.',
    tasks: [
      ['sow', '04-15', '05-31', 'Sow nasturtiums', 'Push seeds 2cm deep wherever there is a gap.'],
      ['harvest', '06-20', '10-10', 'Pick nasturtium flowers', 'Peppery in salads.']
    ] },
  { id: 'lavender', name: 'Lavender', icon: '🪻', kind: 'flower', dry: 3, work: 1, perennial: true, places: ['edges', 'pots', 'ground'],
    why: 'Drought-proof once settled, and brings in bees to pollinate the veg.',
    varieties: 'Hidcote, Munstead',
    tip: 'Needs full sun and good drainage. Never feed it.',
    tasks: [
      ['plant', '04-10', '06-10', 'Plant lavender', '40cm apart, with grit if the soil is heavy.', { once: 1 }],
      ['care', '08-10', '09-10', 'Trim lavender', 'Clip after flowering, staying above old bare wood.']
    ] }
];

const GARDEN_JOBS = [
  ['prep', '01-02', '01-31', 'Set up a water butt', 'One on the greenhouse and one on the garage roof if you can. Winter rain now is free water in July.', { mins: 90 }],
  ['prep', '01-05', '02-05', 'Order seeds, seed potatoes and onion sets', 'Popular varieties sell out by February.', { mins: 30 }],
  ['prep', '01-10', '02-20', 'Clean the greenhouse', 'Wash the glass and staging, and wash old pots so they are ready for sowing.', { mins: 90 }],
  ['prep', '02-10', '03-15', 'Feed and top up the beds', 'Spread 5cm of compost over beds and raised beds. It holds moisture through summer.', { mins: 90 }],
  ['care', '03-15', '04-15', 'Weed before things get going', 'Weeds steal water. A sunny, dry day is best for hoeing.', { mins: 60 }],
  ['care', '04-10', '05-20', 'Watch for late frosts', 'Keep fleece handy. Frost is still possible here into mid May.'],
  ['care', '05-05', '05-20', 'Harden off young plants', 'Outside by day and in at night, for 7 to 10 days before planting out.'],
  ['care', '05-10', '06-10', 'Mulch while the soil is damp', 'Compost, bark or grass clippings, 5cm deep, kept clear of stems. The best drought job there is.', { mins: 90 }],
  ['care', '05-25', '06-25', 'Put up greenhouse shading', 'Shade paint or netting on the sunny side. From now on, open the door and vents on warm mornings.', { mins: 40 }],
  ['care', '05-01', '08-31', 'Quick weed and tidy', 'Ten minutes with a hoe each week saves hours later.', { weekly: 1 }],
  ['prep', '09-10', '10-20', 'Clear finished crops', 'Compost healthy plants. Bin anything diseased.', { mins: 60 }],
  ['prep', '10-10', '11-20', 'Collect leaves for leaf mould', 'Bag damp leaves with a few holes in the bag. Next year it makes a superb mulch.'],
  ['care', '10-10', '11-10', 'Move tender pots under cover', 'Greenhouse or garage, before the first hard frost.'],
  ['care', '12-01', '12-31', 'Check stored crops in the garage', 'Remove anything soft. Keep potatoes in the dark and away from frost.']
];
