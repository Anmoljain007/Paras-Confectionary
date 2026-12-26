import { estimateNutrition, formatNutritionSummary } from "./nutrition.js";

const photo = (id, width = 1000) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=82`;

const imageSets = {
  'Cakes': [
    "photo-1540337706094-da10342c93d8", "photo-1562078262-7d7534c989c2", "photo-1569580990590-478357ea38ab", "photo-1763585056260-8373e8ba944a", "photo-1744421460450-80702774eb9e", "photo-1551198297-e490636298ba", "photo-1724805054535-90caaeb76102", "photo-1777457668761-01b877207a78", "photo-1561924607-7e9b21fb51ec", "photo-1606890737304-57a1ca8a5b62"
  ],
  'Pastries': [
    "photo-1774119711073-36b8cc2490a2", "photo-1774119637002-f14d666851f6", "photo-1569172128869-bc0071af61fa", "photo-1558326567-98ae2405596b", "photo-1551024506-0bccd828d307", "photo-1603532648955-039310d9ed75", "photo-1574085733277-851d9d856a3e", "photo-1565958011703-44f9829ba187"
  ],
  'Chocolates': [
    "photo-1757450317518-9d385619f5ee", "photo-1787788629776-e0f74ead0110", "photo-1563805042-7684c019e1cb", "photo-1511381939415-e44015466834", "photo-1612203985729-70726954388c", "photo-1599785209796-0a980a9b7c5b", "photo-1641452439788-96f6fc99ed05", "photo-1588195538326-c5b1e9f80a1b"
  ],
  'Cookies': [
    "photo-1558455806-316856e5b499", "photo-1621297075730-16b5bd8913cf", "photo-1613563628001-aac5a5307153", "photo-1582385760710-4300982782c1", "photo-1608847560904-8b4d230825f8", "photo-1499636136210-6f4ee915583e", "photo-1541783245831-57d6fb0926d3", "photo-1551106652-a5bcf4b29ab6"
  ],
  'Donuts': [
    "photo-1559498009-cc429aeae135", "photo-1550951945-660a41587436", "photo-1516549445027-be9aebc57853", "photo-1533137138-ba67dc90d752", "photo-1575549594752-990b7b2b2e98", "photo-1551024601-bec78aea704b"
  ],
  'Cupcakes': [
    "photo-1573050435329-27ff3181380c", "photo-1564653277870-07949b063cd8", "photo-1563729784474-d77dbb933a9e", "photo-1578683088263-43493429368c", "photo-1503894240903-8d2c0eb24e7e", "photo-1572490122747-3968b75cc699"
  ],
  'Snacks': [
    "photo-1773027270919-8714e0af1172", "photo-1509440159596-0249088772ff", "photo-1541592106381-b31e9677c0e5", "photo-1555507036-ab1f4038808a", "photo-1519869325930-281384150729", "photo-1576618148400-f54bed99fcfd"
  ],
  'Beverages': [
    "photo-1742549626436-bf3c11dab212", "photo-1544145945-f90425340c7e", "photo-1517701604599-bb29b565090c", "photo-1461023058943-07fcbe16d735", "photo-1541167760496-1628856ab772", "photo-1556679343-c7306c1976bc"
  ],
  'Gift Boxes': [
    "photo-1769019401729-736293087284", "photo-1549465220-1a8b9238cd48", "photo-1606313564200-e75d5e30476c", "photo-1758910536889-43ce7b3199fd", "photo-1607958996333-41aef7caefaa"
  ],
  'Traditional Sweets': [
    "photo-1760263216784-a4ca9a841ff5", "photo-1666190092159-3171cf0fbb12", "photo-1593701461250-d7b22dfd3a77", "photo-1617013451942-441bbba35a5e", "photo-1760263217152-009971f0bccc", "photo-1667185487460-b303881b2bb9", "photo-1667185486737-36c1b997394c", "photo-1769576918185-f4f57316d78a"
  ]
};

const catalog = [
  { category: "Cakes", items: [
    ["Chocolate Truffle Cake", 699, "1 kg", "SIGNATURE", "A deep cocoa sponge layered with silky chocolate truffle cream and finished with a glossy ganache crown."],
    ["Dutch Chocolate Cake", 749, "1 kg", "SIGNATURE", "A soft chocolate sponge with a rich Dutch cocoa finish and delicate chocolate flakes."],
    ["Fresh Strawberry Cake", 649, "1 kg", "FRESH PICK", "Vanilla sponge, whipped cream and bright strawberry compote in a light celebration cake."],
    ["Red Velvet Celebration Cake", 799, "1 kg", "CELEBRATION PICK", "Velvety cocoa sponge layered with smooth cream-cheese style frosting."],
    ["Black Forest Gateau", 699, "1 kg", "CLASSIC", "Chocolate sponge, whipped cream, cherry filling and fine chocolate curls."],
    ["Lotus Biscoff Crunch Cake", 899, "1 kg", "CARAMEL NOTE", "Caramelised biscuit cream, soft vanilla sponge and a crisp Biscoff crumb finish."],
    ["Blueberry Cheesecake", 599, "500 g", "BAKED FRESH", "A creamy baked cheesecake with a buttery biscuit base and blueberry topping."],
    ["Pineapple Cream Cake", 599, "1 kg", "LIGHT & LOVELY", "Tender vanilla layers with pineapple pieces and gently whipped cream."],
    ["Salted Caramel Cake", 849, "1 kg", "CHEF'S PICK", "Dark chocolate sponge paired with smooth salted caramel and caramel crunch."],
    ["Rasmalai Fusion Cake", 899, "1 kg", "INDIAN TWIST", "A celebration cake inspired by rasmalai, with cardamom cream and saffron notes."]
  ]},
  { category: "Pastries", items: [
    ["Red Velvet Pastry", 149, "1 piece", "SIGNATURE", "Soft red velvet layers with a creamy, lightly tangy frosting."],
    ["Chocolate Truffle Pastry", 159, "1 piece", "SIGNATURE", "Chocolate sponge, truffle filling and a smooth ganache finish."],
    ["Pineapple Pastry", 129, "1 piece", "FRESH PICK", "Light vanilla sponge with pineapple cream and fruit pieces."],
    ["Black Forest Pastry", 149, "1 piece", "CLASSIC", "Chocolate layers, cherry filling and freshly whipped cream."],
    ["Butterscotch Crunch Pastry", 139, "1 piece", "CRUNCHY", "Caramel cream with crisp praline pieces and soft sponge."],
    ["Mango Mousse Pastry", 169, "1 piece", "SEASONAL", "A light mango mousse with a soft sponge base and fruit glaze."],
    ["Coffee Mocha Pastry", 159, "1 piece", "FOR COFFEE LOVERS", "Coffee-kissed cream, chocolate sponge and a delicate cocoa finish."],
    ["Blueberry Mousse Slice", 179, "1 piece", "DELICATE", "Airy blueberry mousse on a crisp base with a glossy berry top."]
  ]},
  { category: "Chocolates", items: [
    ["Dark Chocolate Truffles", 349, "Box of 9", "GIFTABLE", "Silky dark chocolate centres dusted with cocoa for a melt-in-the-mouth finish."],
    ["Sea Salt Caramel Bites", 399, "Box of 12", "SIGNATURE", "Creamy caramel centres wrapped in dark chocolate with a touch of sea salt."],
    ["Hazelnut Praline Squares", 429, "Box of 9", "CRUNCHY", "Roasted hazelnut praline layered inside smooth milk chocolate."],
    ["Almond Bark Slabs", 299, "150 g", "HANDMADE", "Thin sheets of chocolate scattered with roasted almond pieces."],
    ["Belgian Milk Chocolate", 279, "100 g", "CLASSIC", "A creamy milk chocolate bar with a rounded cocoa flavour."],
    ["Orange Dark Chocolate", 329, "100 g", "CITRUS NOTE", "Dark chocolate with bright orange zest and a clean finish."],
    ["Cocoa Dusted Ganache Hearts", 379, "Box of 8", "ROMANTIC PICK", "Hand-finished ganache hearts with a soft, rich centre."],
    ["Assorted Chocolate Medley", 549, "Box of 16", "GIFT READY", "A curated mix of milk, dark, praline and caramel chocolates."]
  ]},
  { category: "Cookies", items: [
    ["Classic Choco Chip Cookies", 199, "Box of 6", "CLASSIC", "Golden butter cookies loaded with generous chocolate chips."],
    ["Double Chocolate Cookies", 229, "Box of 6", "CHOCOLATE FIX", "Rich cocoa cookies with dark chocolate chunks in every bite."],
    ["Pistachio Shortbread", 249, "Box of 8", "BUTTERY", "Tender shortbread with roasted pistachio and a delicate crumb."],
    ["Almond Oat Cookies", 219, "Box of 8", "EVERYDAY JOY", "Toasty oats and almonds baked into a crisp, lightly sweet cookie."],
    ["Red Velvet Crinkle Cookies", 229, "Box of 6", "SOFT CENTRE", "Soft red velvet cookies with a delicate crackled sugar finish."],
    ["Peanut Butter Cookies", 199, "Box of 6", "NUTTY", "A rich peanut butter cookie with a tender centre and crisp edge."],
    ["Butter Nankhatai", 189, "Box of 10", "INDIAN CLASSIC", "A traditional buttery biscuit with cardamom and a melt-away texture."],
    ["Cranberry White Chocolate Cookies", 249, "Box of 6", "SWEET & TART", "White chocolate chunks and tart cranberry in a soft-baked cookie."]
  ]},
  { category: "Donuts", items: [
    ["Classic Glazed Donut", 69, "1 piece", "ICONIC", "A fluffy ring donut finished with a delicate vanilla glaze."],
    ["Belgian Chocolate Donut", 89, "1 piece", "SIGNATURE", "A soft donut dipped in glossy Belgian-style chocolate glaze."],
    ["Strawberry Sprinkle Donut", 89, "1 piece", "PLAYFUL", "A light strawberry glaze topped with colourful sprinkles."],
    ["Lotus Biscoff Donut", 109, "1 piece", "CARAMEL NOTE", "Caramelised biscuit spread, crumb and a soft baked ring."],
    ["Cinnamon Sugar Donut", 79, "1 piece", "WARM & SPICED", "A tender donut tossed in fragrant cinnamon sugar."],
    ["Coffee Cream Filled Donut", 99, "1 piece", "FILLED", "A pillowy donut filled with smooth coffee cream."]
  ]},
  { category: "Cupcakes", items: [
    ["Vanilla Bean Cupcake", 99, "1 piece", "CLASSIC", "Vanilla sponge topped with a swirl of buttercream."],
    ["Chocolate Fudge Cupcake", 119, "1 piece", "RICH", "Deep cocoa sponge with a soft fudge centre and chocolate frosting."],
    ["Red Velvet Cupcake", 119, "1 piece", "SIGNATURE", "A tender red velvet crumb finished with creamy frosting."],
    ["Lemon Zest Cupcake", 109, "1 piece", "BRIGHT", "Light lemon sponge with a fresh citrus buttercream."],
    ["Salted Caramel Cupcake", 129, "1 piece", "CARAMEL", "Vanilla sponge, caramel core and salted caramel frosting."],
    ["Cookies & Cream Cupcake", 129, "1 piece", "COOKIE & CREAM", "Chocolate cookie crumb folded through cream and soft sponge."]
  ]},
  { category: "Snacks", items: [
    ["Butter Croissant", 119, "1 piece", "FRENCH CLASSIC", "A flaky, buttery pastry with delicate golden layers."],
    ["Chocolate Croissant", 149, "1 piece", "WARM & FLAKY", "A laminated pastry with a rich chocolate centre."],
    ["Cinnamon Roll", 139, "1 piece", "FRESH FROM OVEN", "Soft swirled dough with cinnamon sugar and a light glaze."],
    ["Garlic Cheese Puff", 99, "2 pieces", "SAVOURY", "Crisp pastry filled with garlic and a creamy cheese blend."],
    ["Paneer Puff", 89, "1 piece", "INDIAN CLASSIC", "Flaky golden pastry with a mildly spiced paneer filling."],
    ["Herb & Cheese Bun", 109, "1 piece", "BAKERY PICK", "A soft savoury bun with herbs and a cheese finish."]
  ]},
  { category: "Beverages", items: [
    ["Classic Cold Coffee", 149, "300 ml", "COFFEE BAR", "Chilled coffee blended smooth with milk and a light sweetness."],
    ["Belgian Hot Chocolate", 169, "250 ml", "RICH & WARM", "A comforting cup of hot chocolate with a deep cocoa finish."],
    ["Vanilla Iced Latte", 159, "300 ml", "COFFEE BAR", "Espresso, chilled milk and soft vanilla notes over ice."],
    ["Strawberry Milkshake", 179, "300 ml", "FRUITY", "A creamy milkshake with strawberry flavour and a cool finish."],
    ["Mango Smoothie", 189, "300 ml", "SEASONAL", "A thick mango smoothie blended until silky and refreshing."],
    ["Masala Chai", 69, "200 ml", "COMFORT CUP", "Freshly brewed tea with warming Indian spices."]
  ]},
  { category: "Gift Boxes", items: [
    ["The Chocolate Lover Box", 899, "Assorted box", "SIGNATURE GIFT", "A curated assortment of truffles, chocolate bark and praline bites."],
    ["Cookie Celebration Box", 649, "Box of 18", "SHAREABLE", "A gift-ready mix of our favourite crisp and soft-baked cookies."],
    ["Mini Dessert Collection", 999, "Box of 9", "MADE TO SHARE", "An assortment of mini pastries and mousse desserts for sharing."],
    ["Festive Mithai & Chocolate Box", 1199, "Assorted box", "FESTIVE", "A thoughtful combination of traditional sweets and chocolate treats."],
    ["The Sweetest Thank You", 549, "Gift hamper", "THOUGHTFUL", "A compact gift hamper with cookies, chocolate bites and a note card."]
  ]},
  { category: "Traditional Sweets", items: [
    ["Kesar Pista Rasmalai", 249, "Box of 4", "INDIAN CLASSIC", "Soft chenna discs soaked in saffron-infused sweetened milk."],
    ["Motichoor Laddoo", 299, "Box of 6", "FESTIVE SWEET", "Fine boondi pearls shaped into soft laddoos with a hint of cardamom."],
    ["Kaju Katli", 399, "250 g", "GIFTABLE", "A smooth cashew sweet cut into delicate diamond-shaped pieces."],
    ["Gulab Jamun", 199, "Box of 6", "WARM & SWEET", "Soft milk-solid dumplings soaked in fragrant cardamom syrup."],
    ["Malai Peda", 279, "Box of 8", "MILKY DELIGHT", "Rich peda made with a mellow milk flavour and gentle cardamom."],
    ["Besan Laddoo", 249, "Box of 6", "HOMESTYLE", "Slow-roasted gram flour laddoos with ghee and crunchy nuts."],
    ["Dry Fruit Barfi", 349, "250 g", "PREMIUM", "A rich sweet square with nuts and a soft, fudgy milk base."],
    ["Coconut Nariyal Laddoo", 229, "Box of 6", "COCONUT", "Soft coconut laddoos with a delicate cardamom aroma."]
  ]}
];

const categoryMeta = {
  Cakes: ["Celebration cakes", "✦"], Pastries: ["Little indulgences", "⌁"], Chocolates: ["Made to melt hearts", "◇"],
  Cookies: ["Crisp little joys", "◎"], Donuts: ["Little rings of joy", "❋"], Cupcakes: ["Small cakes, big smiles", "✿"],
  Snacks: ["Fresh from the oven", "⌂"], Beverages: ["A sip of something lovely", "◌"], "Gift Boxes": ["A box full of love", "✧"], "Traditional Sweets": ["A taste of tradition", "❋"]
};

const fallbackImages = ["photo-1578985545062-69928b1d9587", "photo-1551024601-bec78aea704b", "photo-1499636136210-6f4ee915583e"];

let nextId = 1;
export const products = catalog.flatMap(({ category, items }) => items.map(([name, price, weight, badge, description], index) => {
  const images = imageSets[category] || fallbackImages;
  const imageId = images[index % images.length];
  const image = photo(imageId, 1100);
  const product = {
    id: nextId++, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
    name, category, price, weight, badge, image,
    // Keep the gallery truthful: do not show unrelated desserts as alternate views of this product.
    images: [image],
    description,
    ingredients: "Please contact the store for the confirmed ingredient list for this item.",
    allergens: "If you have a food allergy or dietary requirement, contact the store before placing an order. We will confirm the available information.",
    nutrition: estimateNutrition(name, category, weight),
    calories: formatNutritionSummary(estimateNutrition(name, category, weight)),
    note: "Prepared fresh in small batches. Hand-finished details may vary slightly from the photograph.",
    // Only show the supplied base size and price. Additional size/pack prices
    // must be approved by the store owner before they are offered for sale.
    sizes: [{ label: weight, price }],
    isAvailable: true
  };
  return product;
}));

export const buildCategories = (productList = products, categoryList = Object.keys(categoryMeta)) => categoryList.map((entry) => {
  const name = typeof entry === "string" ? entry : entry.name;
  const [defaultLabel, defaultIcon] = categoryMeta[name] || ["A Paras collection", "✦"];
  const first = productList.find((product) => product.category === name);
  return {
    name,
    label: typeof entry === "object" && entry.label ? entry.label : defaultLabel,
    icon: typeof entry === "object" && entry.icon ? entry.icon : defaultIcon,
    image: typeof entry === "object" && entry.image ? entry.image : first?.image || "/dessert-placeholder.svg",
    count: productList.filter((product) => product.category === name).length,
    published: productList.filter((product) => product.category === name).length >= 5 && productList.filter((product) => product.category === name).length <= 10,
  };
});

export const categories = buildCategories(products);

export const featuredProducts = products.filter((product) => [1, 2, 11, 19, 27, 35, 36, 41, 59, 66].includes(product.id));
export const formatPrice = (value) => `₹${Number(value).toLocaleString("en-IN")}`;
export const getProductById = (id) => products.find((product) => product.id === Number(id));

export const getDefaultVariant = (product) => product?.sizes?.find((variant) => variant.label === product.weight) || product?.sizes?.[0] || { label: product?.weight || "Regular", price: product?.price || 0 };
