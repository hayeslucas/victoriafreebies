// Item pages (/donate/<item>) for Google: "Where to donate a couch in Victoria, BC".
// They aren't linked from the site's menus; search engines find them through /sitemap.xml.
// Each item lists words to look for in a listing's title, details and Search words (match),
// phrases that look similar but mean something else (not), and optionally a catch-all:
// a listing whose title is the whole category ("Clothing", "Furniture") also takes this item.
// q is the search the "See all" button opens on the home page.
const W = (s) => new RegExp("\\b(" + s + ")\\b", "i");
export const ITEMS = [
  { slug: "couch", name: "a couch", short: "couches", q: "couch", match: W("couch(es)?|sofas?|loveseats?"), broad: /furniture/i },
  { slug: "table", name: "a table", short: "tables", q: "table", match: W("tables?|dining sets?"), not: /table ?(linens?|cloths?|lamps?)|tablet|timetable/i, broad: /furniture/i },
  { slug: "chairs", name: "chairs", short: "chairs", q: "chair", match: W("chairs?|recliners?"), not: /wheel ?chairs?|shower chairs?|high ?chairs?/i, broad: /furniture/i },
  { slug: "dresser", name: "a dresser", short: "dressers", q: "dresser", match: W("dressers?|chests? of drawers|nightstands?"), broad: /furniture/i },
  { slug: "bed", name: "a bed or mattress", short: "beds and mattresses", q: "bed", match: W("beds?|bed frames?|mattress(es)?"), not: /(pet|dog|cat|garden|raised) beds?|bed ?sheets?|bedding|bedroom|air mattress/i },
  { slug: "furniture", name: "furniture", short: "furniture", q: "furniture", match: W("furniture|couch(es)?|sofas?|dressers?|bookcases?|bookshelf|bookshelves|desks?|wardrobes?") },
  { slug: "winter-coats", name: "winter coats", short: "winter coats and jackets", q: "winter coat", match: W("coats?|jackets?|parkas?|outerwear|rain gear"), not: /pet coats?|coat urn|coffee urn/i, broad: /^clothing|clothing and shoes|clothing, /i },
  { slug: "clothing", name: "clothing", short: "clothing", q: "clothes", match: W("clothing|clothes|apparel"), broad: /^clothing|clothing and shoes/i },
  { slug: "shoes", name: "shoes and boots", short: "shoes and boots", q: "shoes", match: W("shoes?|boots?|footwear|sneakers?"), broad: /^clothing|clothing and shoes/i },
  { slug: "socks-and-underwear", name: "socks and underwear", short: "socks and underwear", q: "socks", match: W("socks?|underwear") },
  { slug: "hats-and-gloves", name: "hats, gloves and scarves", short: "hats, gloves and scarves", q: "gloves", match: W("hats?|toques?|beanies?|gloves?|mittens?|scarf|scarves"), not: /work gloves/i },
  { slug: "towels", name: "towels", short: "towels", q: "towels", match: W("towels?|face ?cloths?|washcloths?"), not: /paper towels?/i },
  { slug: "bedding", name: "bedding and sheets", short: "bedding and sheets", q: "sheets", match: W("bedding|bed ?sheets?|sheets?|pillowcases?|duvets?|linens?"), not: /laminating sheets?|baking sheets?|drop sheets?|table linens?|hospital linen/i },
  { slug: "blankets", name: "blankets", short: "blankets and quilts", q: "blankets", match: W("blankets?|quilts?|comforters?") },
  { slug: "pillows", name: "pillows", short: "pillows", q: "pillows", match: W("pillows?"), not: /pillow ?(covers?|cases?)/i },
  { slug: "sleeping-bags-and-tents", name: "sleeping bags and tents", short: "sleeping bags and tents", q: "sleeping bag", match: W("sleeping bags?|tents?|tarps?|sleeping mats?") },
  { slug: "kitchenware", name: "kitchenware", short: "kitchenware", q: "kitchenware", match: W("kitchenware|dishes|plates?|bowls?|mugs?|cups?|cutlery|utensils?|pots?|pans?|cookware"), not: /fruit cups?|pudding cups?|(plant|flower|garden) pots?|potluck/i },
  { slug: "small-appliances", name: "small appliances", short: "small kitchen appliances", q: "small appliances", match: W("small appliances?|kettles?|toasters?|microwaves?|blenders?|coffee makers?|slow cookers?|air fryers?|food processors?|kitchen appliances?") },
  { slug: "books", name: "books", short: "books", q: "books", match: W("books?|novels?|magazines?") },
  { slug: "toys", name: "toys and games", short: "toys and games", q: "toys", match: W("toys?|games?|puzzles?|lego") },
  { slug: "baby-items", name: "baby items", short: "baby items", q: "baby", match: W("baby|babies|diapers?|formula|infants?|toddlers?|wipes") , not: /body wipes|baby furniture|adult diapers?|incontinence[^.,;]*/i },
  { slug: "toiletries", name: "toiletries", short: "toiletries and hygiene products", q: "toiletries", match: W("toiletr(y|ies)|hygiene|toothpaste|toothbrush(es)?|shampoo|conditioner|soap|deodorant|personal care") , not: /dish ?soap|laundry soap/i },
  { slug: "menstrual-products", name: "menstrual products", short: "menstrual products", q: "menstrual", match: W("menstrual|tampons?|pads|feminine hygiene|sanitary products?"), not: /sleeping pads?/i },
  { slug: "food", name: "food", short: "non-perishable food", q: "canned food", match: W("canned|non-perishable|pantry|food bank|cereal|pasta|peanut butter|soup"), not: /pet food|food for wild animals|food processors?|soup kitchen/i },
  { slug: "computers", name: "a computer or laptop", short: "computers and laptops", q: "laptop", match: W("computers?|laptops?|monitors?") },
  { slug: "phones", name: "a cell phone", short: "cell phones", q: "phone", match: W("cell ?phones?|smartphones?|phone chargers?") },
  { slug: "electronics", name: "electronics", short: "electronics", q: "electronics", match: W("electronics?|tvs?|televisions?|audio|stereos?|speakers?|video games?") },
  { slug: "bikes", name: "a bike", short: "bikes", q: "bike", match: W("bikes?|bicycles?") },
  { slug: "tools", name: "tools", short: "tools", q: "tools", match: W("tools?|hardware|power tools?"), not: /grooming tools?|kitchen tools?/i },
  { slug: "backpacks", name: "a backpack", short: "backpacks and bags", q: "backpack", match: W("backpacks?|duffle bags?|luggage|suitcases?") },
  { slug: "pet-supplies", name: "pet supplies", short: "pet food and supplies", q: "pet food", match: W("pet food|pet beds?|pet carriers?|pet supplies|dog|cat|kibble"), pet: true },
  { slug: "mobility-aids", name: "mobility aids", short: "walkers, wheelchairs and mobility aids", q: "walker", match: W("walkers?|wheelchairs?|crutch(es)?|canes?|bath seats?|commodes?|scooters?|rollators?") },
];
