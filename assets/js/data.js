const FALLBACK_IMAGE = "https://images.pexels.com/photos/6674392/pexels-photo-6674392.jpeg?auto=compress&cs=tinysrgb&w=600";

const CATEGORIES = [
  {
    "name": "Daily Essentials",
    "slug": "Daily Essentials",
    "subtitle": "Tomato, Onion, Chili, Lemon",
    "image": "https://images.pexels.com/photos/32063384/pexels-photo-32063384.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "name": "Leafy Greens",
    "slug": "Leafy Greens",
    "subtitle": "Spinach, Mint, Coriander, Lettuce",
    "image": "https://images.pexels.com/photos/30801724/pexels-photo-30801724.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "name": "Roots & Tubers",
    "slug": "Roots & Tubers",
    "subtitle": "Potato, Carrot, Beetroot, Radish",
    "image": "https://images.pexels.com/photos/7457465/pexels-photo-7457465.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "name": "Gourds & Beans",
    "slug": "Gourds & Beans",
    "subtitle": "Bhindi, Beans, Pumpkin, Peas",
    "image": "https://images.pexels.com/photos/16285431/pexels-photo-16285431.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "name": "Exotic & Salad",
    "slug": "Exotic & Salad",
    "subtitle": "Broccoli, Peppers, Mushroom, Corn",
    "image": "https://images.pexels.com/photos/7676086/pexels-photo-7676086.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "name": "Value Combos",
    "slug": "Value Combos",
    "subtitle": "Weekly & Family Veg Baskets",
    "image": "https://images.pexels.com/photos/6674392/pexels-photo-6674392.jpeg?auto=compress&cs=tinysrgb&w=600"
  }
];

const PRODUCTS = [
  {
    "id": "country-tomato",
    "name": "Country Tomato (Naatu Thakkali)",
    "category": "Daily Essentials",
    "desc": "Tangy, juicy farm-picked country tomatoes ideal for daily sambar and rasam.",
    "basePrice": 44,
    "weights": [
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      },
      {
        "label": "2 kg",
        "mult": 2
      }
    ],
    "badge": "Farm Fresh",
    "isOffer": false,
    "featured": true,
    "image": "https://images.pexels.com/photos/32063384/pexels-photo-32063384.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "hybrid-tomato",
    "name": "Bangalore Hybrid Tomato",
    "category": "Daily Essentials",
    "desc": "Firm, fleshy red tomatoes with mild tanginess, great for gravies and salads.",
    "basePrice": 40,
    "weights": [
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      },
      {
        "label": "2 kg",
        "mult": 2
      }
    ],
    "badge": "Daily Pick",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/41245184/pexels-photo-41245184.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "red-onion",
    "name": "Red Onion (Bellary)",
    "category": "Daily Essentials",
    "desc": "Crisp, pungent red onions sorted by hand for zero spoilage and longer shelf life.",
    "basePrice": 48,
    "weights": [
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      },
      {
        "label": "2 kg",
        "mult": 2
      }
    ],
    "badge": "Best Seller",
    "isOffer": false,
    "featured": true,
    "image": "https://images.pexels.com/photos/37434449/pexels-photo-37434449.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "sambar-onion",
    "name": "Small Onion (Chinna Vengayam)",
    "category": "Daily Essentials",
    "desc": "Aromatic South Indian shallots essential for authentic sambar and kara kuzhambu.",
    "basePrice": 84,
    "weights": [
      {
        "label": "250 g",
        "mult": 0.25
      },
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      }
    ],
    "badge": "Pollachi Grade",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/37434449/pexels-photo-37434449.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "brinjal-purple",
    "name": "Purple Brinjal (Kathirikkai)",
    "category": "Daily Essentials",
    "desc": "Glossy, tender purple brinjals picked fresh for ennai kathirikkai and sambar.",
    "basePrice": 58,
    "weights": [
      {
        "label": "250 g",
        "mult": 0.25
      },
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      }
    ],
    "badge": "Tender",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/31767128/pexels-photo-31767128.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "green-chili",
    "name": "Spicy Green Chili (Pachai Milagai)",
    "category": "Daily Essentials",
    "desc": "Crisp, medium-hot green chilies packed fresh for everyday tempering.",
    "basePrice": 72,
    "weights": [
      {
        "label": "250 g",
        "mult": 0.25
      },
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      }
    ],
    "badge": "Fresh Harvest",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/5966435/pexels-photo-5966435.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "fresh-lemon",
    "name": "Juicy Yellow Lemon (Elumichai)",
    "category": "Daily Essentials",
    "desc": "Thin-skinned, high-juice lemons hand-selected for rice, rasam, and fresh juice.",
    "basePrice": 90,
    "weights": [
      {
        "label": "250 g",
        "mult": 0.25
      },
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      }
    ],
    "badge": "High Juice",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/32369412/pexels-photo-32369412.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "green-cabbage",
    "name": "Fresh Green Cabbage (Muttaikose)",
    "category": "Daily Essentials",
    "desc": "Tight, crunchy green cabbage heads ideal for poriyal, kootu, and coleslaw.",
    "basePrice": 36,
    "weights": [
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      },
      {
        "label": "2 kg",
        "mult": 2
      }
    ],
    "badge": "Crunchy",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/37954206/pexels-photo-37954206.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "white-cauliflower",
    "name": "Fresh White Cauliflower",
    "category": "Daily Essentials",
    "desc": "Compact, snow-white cauliflower head trimmed clean and ready to cook.",
    "basePrice": 45,
    "weights": [
      {
        "label": "1 Pack",
        "mult": 1
      },
      {
        "label": "2 Packs",
        "mult": 2
      }
    ],
    "badge": "Farm Direct",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/41166923/pexels-photo-41166923.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "green-cucumber",
    "name": "English Cucumber (Vellarikkai)",
    "category": "Daily Essentials",
    "desc": "Cool, crisp seedless cucumbers perfect for daily salads and raita.",
    "basePrice": 46,
    "weights": [
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      },
      {
        "label": "2 kg",
        "mult": 2
      }
    ],
    "badge": "Hydrating",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/31737296/pexels-photo-31737296.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "fresh-spinach",
    "name": "Fresh Spinach (Palak / Keerai)",
    "category": "Leafy Greens",
    "desc": "Morning-harvested tender green spinach leaves, washed and hygienically packed.",
    "basePrice": 30,
    "weights": [
      {
        "label": "1 Bunch",
        "mult": 1
      },
      {
        "label": "2 Bunches",
        "mult": 2
      }
    ],
    "badge": "Harvested 5 AM",
    "isOffer": false,
    "featured": true,
    "image": "https://images.pexels.com/photos/30801724/pexels-photo-30801724.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "coriander-leaves",
    "name": "Aromatic Coriander Leaves",
    "category": "Leafy Greens",
    "desc": "Fragrant farm-fresh coriander with roots intact to keep it fresh longer.",
    "basePrice": 20,
    "weights": [
      {
        "label": "1 Bunch",
        "mult": 1
      },
      {
        "label": "2 Bunches",
        "mult": 2
      }
    ],
    "badge": "Daily Pick",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/7456525/pexels-photo-7456525.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "mint-leaves",
    "name": "Fresh Mint Leaves (Pudina)",
    "category": "Leafy Greens",
    "desc": "Cooling, aromatic pudina leaves ideal for chutney, biryani, and lemon cooler.",
    "basePrice": 22,
    "weights": [
      {
        "label": "1 Bunch",
        "mult": 1
      },
      {
        "label": "2 Bunches",
        "mult": 2
      }
    ],
    "badge": "Aromatic",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/36435666/pexels-photo-36435666.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "curry-leaves",
    "name": "Farm Curry Leaves (Karuveppilai)",
    "category": "Leafy Greens",
    "desc": "Naturally fragrant dark green curry leaves picked fresh every morning.",
    "basePrice": 15,
    "weights": [
      {
        "label": "1 Bunch",
        "mult": 1
      },
      {
        "label": "2 Bunches",
        "mult": 2
      }
    ],
    "badge": "Chemical Free",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/36435666/pexels-photo-36435666.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "spring-onion",
    "name": "Fresh Spring Onion",
    "category": "Leafy Greens",
    "desc": "Crisp green stalks with tender white bulbs, great for fried rice and soups.",
    "basePrice": 35,
    "weights": [
      {
        "label": "1 Bunch",
        "mult": 1
      },
      {
        "label": "2 Bunches",
        "mult": 2
      }
    ],
    "badge": "Crisp Stalks",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/8599717/pexels-photo-8599717.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "green-lettuce",
    "name": "Crisp Green Iceberg Lettuce",
    "category": "Leafy Greens",
    "desc": "Crunchy, fresh hydroponic lettuce leaves ready for wraps and salad bowls.",
    "basePrice": 65,
    "weights": [
      {
        "label": "1 Pack",
        "mult": 1
      },
      {
        "label": "2 Packs",
        "mult": 2
      }
    ],
    "badge": "Salad Ready",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/31508562/pexels-photo-31508562.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "methi-leaves",
    "name": "Fenugreek Leaves (Vendhaya Keerai)",
    "category": "Leafy Greens",
    "desc": "Iron-rich tender methi bunches sorted clean for parathas and dal.",
    "basePrice": 28,
    "weights": [
      {
        "label": "1 Bunch",
        "mult": 1
      },
      {
        "label": "2 Bunches",
        "mult": 2
      }
    ],
    "badge": "Iron Rich",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/30801724/pexels-photo-30801724.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "arai-keerai",
    "name": "Arai Keerai (Amaranth Greens)",
    "category": "Leafy Greens",
    "desc": "Traditional Tamil Nadu greens harvested young for soft masiyal and kootu.",
    "basePrice": 26,
    "weights": [
      {
        "label": "1 Bunch",
        "mult": 1
      },
      {
        "label": "2 Bunches",
        "mult": 2
      }
    ],
    "badge": "Local Farm",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/30801724/pexels-photo-30801724.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "siru-keerai",
    "name": "Siru Keerai Bunch",
    "category": "Leafy Greens",
    "desc": "Nutritious, tender leafy greens washed and packed in breathable wraps.",
    "basePrice": 26,
    "weights": [
      {
        "label": "1 Bunch",
        "mult": 1
      },
      {
        "label": "2 Bunches",
        "mult": 2
      }
    ],
    "badge": "Morning Cut",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/7456525/pexels-photo-7456525.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "ooty-potato",
    "name": "Ooty Potato (Urulaikizhangu)",
    "category": "Roots & Tubers",
    "desc": "Naturally sweet, thin-skinned Ooty potatoes with firm, clean texture.",
    "basePrice": 52,
    "weights": [
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      },
      {
        "label": "2 kg",
        "mult": 2
      }
    ],
    "badge": "Popular",
    "isOffer": false,
    "featured": true,
    "image": "https://images.pexels.com/photos/10112133/pexels-photo-10112133.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "baby-potato",
    "name": "Baby Potatoes (Small)",
    "category": "Roots & Tubers",
    "desc": "Uniformly sized tender baby potatoes ideal for dum aloo and pepper roast.",
    "basePrice": 64,
    "weights": [
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      },
      {
        "label": "2 kg",
        "mult": 2
      }
    ],
    "badge": "Sorted Grade",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/10112133/pexels-photo-10112133.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "ooty-carrot",
    "name": "Ooty Carrot",
    "category": "Roots & Tubers",
    "desc": "Crunchy, bright orange carrots packed with natural sweetness and freshness.",
    "basePrice": 68,
    "weights": [
      {
        "label": "250 g",
        "mult": 0.25
      },
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      }
    ],
    "badge": "Sweet & Crisp",
    "isOffer": false,
    "featured": true,
    "image": "https://images.pexels.com/photos/7457465/pexels-photo-7457465.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "fresh-beetroot",
    "name": "Organic Beetroot",
    "category": "Roots & Tubers",
    "desc": "Deep ruby-red beetroots rich in natural sweetness for poriyal and juices.",
    "basePrice": 56,
    "weights": [
      {
        "label": "250 g",
        "mult": 0.25
      },
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      }
    ],
    "badge": "Organic",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/29436276/pexels-photo-29436276.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "white-radish",
    "name": "White Radish (Mullangi)",
    "category": "Roots & Tubers",
    "desc": "Crisp, mild-flavored white radishes freshly pulled for sambar and paratha.",
    "basePrice": 44,
    "weights": [
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      },
      {
        "label": "2 kg",
        "mult": 2
      }
    ],
    "badge": "Farm Fresh",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/25255163/pexels-photo-25255163.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "sweet-potato",
    "name": "Sweet Potato (Sakkaraivalli)",
    "category": "Roots & Tubers",
    "desc": "Naturally sweet, fiber-rich tubers great for steaming, roasting, and snacks.",
    "basePrice": 62,
    "weights": [
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      },
      {
        "label": "2 kg",
        "mult": 2
      }
    ],
    "badge": "Fiber Rich",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/32146989/pexels-photo-32146989.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "fresh-ginger",
    "name": "Fresh Ginger (Inji)",
    "category": "Roots & Tubers",
    "desc": "Aromatic, juicy mature ginger roots essential for tea, curries, and pastes.",
    "basePrice": 120,
    "weights": [
      {
        "label": "250 g",
        "mult": 0.25
      },
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      }
    ],
    "badge": "Aromatic",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/41282557/pexels-photo-41282557.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "country-garlic",
    "name": "Country Garlic (Naatu Poondu)",
    "category": "Roots & Tubers",
    "desc": "Strong-flavored hill garlic bulbs with firm, easy-to-peel cloves.",
    "basePrice": 180,
    "weights": [
      {
        "label": "250 g",
        "mult": 0.25
      },
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      }
    ],
    "badge": "Hill Garlic",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/6588234/pexels-photo-6588234.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "fresh-turnip",
    "name": "Fresh Turnip (Noolkol / Knol Khol)",
    "category": "Roots & Tubers",
    "desc": "Tender, mildly sweet roots great for kurma, stews, and vegetable sambar.",
    "basePrice": 54,
    "weights": [
      {
        "label": "250 g",
        "mult": 0.25
      },
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      }
    ],
    "badge": "Crisp",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/19928650/pexels-photo-19928650.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "ladies-finger",
    "name": "Ladies Finger (Vendakkai)",
    "category": "Gourds & Beans",
    "desc": "Tender, snap-fresh green ladies finger hand-picked daily from local farms.",
    "basePrice": 56,
    "weights": [
      {
        "label": "250 g",
        "mult": 0.25
      },
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      }
    ],
    "badge": "Tender Grade",
    "isOffer": false,
    "featured": true,
    "image": "https://images.pexels.com/photos/2583187/pexels-photo-2583187.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "french-beans",
    "name": "French Green Beans",
    "category": "Gourds & Beans",
    "desc": "Crisp, stringless green beans ideal for poriyal, curries, and stir-fries.",
    "basePrice": 76,
    "weights": [
      {
        "label": "250 g",
        "mult": 0.25
      },
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      }
    ],
    "badge": "Fresh Lot",
    "isOffer": false,
    "featured": true,
    "image": "https://images.pexels.com/photos/16285431/pexels-photo-16285431.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "green-peas",
    "name": "Fresh Green Peas (Pattani)",
    "category": "Gourds & Beans",
    "desc": "Sweet, plump green peas ideal for pulao, paneer masala, and kurma.",
    "basePrice": 110,
    "weights": [
      {
        "label": "250 g",
        "mult": 0.25
      },
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      }
    ],
    "badge": "Sweet Pods",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/10680448/pexels-photo-10680448.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "bitter-gourd",
    "name": "Bitter Gourd (Pavakkai)",
    "category": "Gourds & Beans",
    "desc": "Fresh dark-green bitter gourds ideal for crispy fry and tangy puli kuzhambu.",
    "basePrice": 64,
    "weights": [
      {
        "label": "250 g",
        "mult": 0.25
      },
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      }
    ],
    "badge": "Farm Fresh",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/4590490/pexels-photo-4590490.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "yellow-pumpkin",
    "name": "Yellow Pumpkin (Parangikkai)",
    "category": "Gourds & Beans",
    "desc": "Rich, naturally sweet pumpkin wedges cut fresh for sambar and kootu.",
    "basePrice": 42,
    "weights": [
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      },
      {
        "label": "2 kg",
        "mult": 2
      }
    ],
    "badge": "Fresh Cut",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/10705641/pexels-photo-10705641.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "bottle-gourd",
    "name": "Bottle Gourd (Sorakkai)",
    "category": "Gourds & Beans",
    "desc": "Light, tender bottle gourd rich in water content for healthy kootu and halwa.",
    "basePrice": 40,
    "weights": [
      {
        "label": "1 Pack",
        "mult": 1
      },
      {
        "label": "2 Packs",
        "mult": 2
      }
    ],
    "badge": "Tender",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/31737296/pexels-photo-31737296.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "ivy-gourd",
    "name": "Ivy Gourd (Kovakkai / Tindora)",
    "category": "Gourds & Beans",
    "desc": "Crisp, young green kovakkai sorted for quick poriyal and roast.",
    "basePrice": 58,
    "weights": [
      {
        "label": "250 g",
        "mult": 0.25
      },
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      }
    ],
    "badge": "Crisp Grade",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/39490164/pexels-photo-39490164.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "cluster-beans",
    "name": "Cluster Beans (Kothavarangai)",
    "category": "Gourds & Beans",
    "desc": "Fiber-rich tender cluster beans freshly harvested for traditional poriyal.",
    "basePrice": 62,
    "weights": [
      {
        "label": "250 g",
        "mult": 0.25
      },
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      }
    ],
    "badge": "Local Farm",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/16285431/pexels-photo-16285431.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "broad-beans",
    "name": "Broad Beans (Avarakkai)",
    "category": "Gourds & Beans",
    "desc": "Flat, tender avarakkai pods ideal for sambar, avial, and coconut stir-fry.",
    "basePrice": 66,
    "weights": [
      {
        "label": "250 g",
        "mult": 0.25
      },
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      }
    ],
    "badge": "Seasonal Pick",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/32886995/pexels-photo-32886995.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "green-broccoli",
    "name": "Fresh Green Broccoli",
    "category": "Exotic & Salad",
    "desc": "Tight, vibrant green florets sourced directly from cool hill farms.",
    "basePrice": 120,
    "weights": [
      {
        "label": "250 g",
        "mult": 0.5
      },
      {
        "label": "500 g",
        "mult": 1
      }
    ],
    "badge": "Hill Grown",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/7676086/pexels-photo-7676086.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "yellow-bell-pepper",
    "name": "Yellow Bell Pepper (Capsicum)",
    "category": "Exotic & Salad",
    "desc": "Thick-walled, mildly sweet yellow bell peppers great for salads and pasta.",
    "basePrice": 140,
    "weights": [
      {
        "label": "250 g",
        "mult": 0.5
      },
      {
        "label": "500 g",
        "mult": 1
      }
    ],
    "badge": "Hydroponic",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/32077073/pexels-photo-32077073.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "red-bell-pepper",
    "name": "Red Bell Pepper (Capsicum)",
    "category": "Exotic & Salad",
    "desc": "Crunchy, sweet red bell peppers rich in Vitamin C for stir-fries and pizzas.",
    "basePrice": 140,
    "weights": [
      {
        "label": "250 g",
        "mult": 0.5
      },
      {
        "label": "500 g",
        "mult": 1
      }
    ],
    "badge": "Hydroponic",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/35991421/pexels-photo-35991421.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "green-capsicum",
    "name": "Green Capsicum (Kudaimilagai)",
    "category": "Exotic & Salad",
    "desc": "Crisp, glossy green capsicum ideal for noodles, paneer tikka, and rice.",
    "basePrice": 72,
    "weights": [
      {
        "label": "250 g",
        "mult": 0.25
      },
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      }
    ],
    "badge": "Daily Exotic",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/10849143/pexels-photo-10849143.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "button-mushroom",
    "name": "White Button Mushrooms",
    "category": "Exotic & Salad",
    "desc": "Clean, farm-fresh white button mushrooms packed in ventilated punnets.",
    "basePrice": 60,
    "weights": [
      {
        "label": "1 Pack",
        "mult": 1
      },
      {
        "label": "2 Packs",
        "mult": 2
      }
    ],
    "badge": "200g Punnet",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/40928045/pexels-photo-40928045.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "sweet-corn",
    "name": "Fresh Sweet Corn Cob",
    "category": "Exotic & Salad",
    "desc": "Juicy, golden sweet corn cobs with green husk intact for maximum sweetness.",
    "basePrice": 45,
    "weights": [
      {
        "label": "1 Pack",
        "mult": 1
      },
      {
        "label": "2 Packs",
        "mult": 2
      }
    ],
    "badge": "2 Cobs Pack",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/37448963/pexels-photo-37448963.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "green-zucchini",
    "name": "Fresh Green Zucchini",
    "category": "Exotic & Salad",
    "desc": "Tender, glossy green zucchini ideal for grilling, pasta, and healthy sautés.",
    "basePrice": 96,
    "weights": [
      {
        "label": "250 g",
        "mult": 0.5
      },
      {
        "label": "500 g",
        "mult": 1
      }
    ],
    "badge": "Exotic Fresh",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/18121393/pexels-photo-18121393.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "red-cabbage",
    "name": "Purple / Red Cabbage",
    "category": "Exotic & Salad",
    "desc": "Antioxidant-rich crisp red cabbage for crunchy salads and slaws.",
    "basePrice": 78,
    "weights": [
      {
        "label": "500 g",
        "mult": 0.5
      },
      {
        "label": "1 kg",
        "mult": 1
      },
      {
        "label": "2 kg",
        "mult": 2
      }
    ],
    "badge": "Salad Special",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/8859770/pexels-photo-8859770.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "cherry-tomato",
    "name": "Vine Cherry Tomatoes",
    "category": "Exotic & Salad",
    "desc": "Burst-in-mouth sweet red cherry tomatoes picked on the vine.",
    "basePrice": 85,
    "weights": [
      {
        "label": "1 Pack",
        "mult": 1
      },
      {
        "label": "2 Packs",
        "mult": 2
      }
    ],
    "badge": "250g Box",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/41245184/pexels-photo-41245184.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "fresh-asparagus",
    "name": "Green Asparagus Spears",
    "category": "Exotic & Salad",
    "desc": "Tender, crisp asparagus spears great for roasting with garlic and olive oil.",
    "basePrice": 160,
    "weights": [
      {
        "label": "1 Pack",
        "mult": 1
      },
      {
        "label": "2 Packs",
        "mult": 2
      }
    ],
    "badge": "Chef Pick",
    "isOffer": false,
    "featured": false,
    "image": "https://images.pexels.com/photos/5462122/pexels-photo-5462122.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "weekly-family-basket",
    "name": "Weekly Family Veg Basket (6 kg)",
    "category": "Value Combos",
    "desc": "Onion 1kg, Tomato 1kg, Potato 1kg, Carrot 500g, Beans 500g, Bhindi 500g, Spinach & Coriander.",
    "basePrice": 349,
    "weights": [
      {
        "label": "1 Family Pack",
        "mult": 1
      }
    ],
    "badge": "Save ₹65",
    "isOffer": true,
    "featured": true,
    "image": "https://images.pexels.com/photos/6674392/pexels-photo-6674392.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "sambar-essentials-combo",
    "name": "South Indian Sambar Veg Pack (2.5 kg)",
    "category": "Value Combos",
    "desc": "Small Onion 500g, Country Tomato 500g, Carrot 500g, Brinjal 500g, Radish 500g & Curry Leaves.",
    "basePrice": 189,
    "weights": [
      {
        "label": "1 Combo Pack",
        "mult": 1
      }
    ],
    "badge": "Save ₹35",
    "isOffer": true,
    "featured": false,
    "image": "https://images.pexels.com/photos/41076506/pexels-photo-41076506.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    "id": "salad-exotic-combo",
    "name": "Fresh Salad & Stir-Fry Box (1.5 kg)",
    "category": "Value Combos",
    "desc": "Iceberg Lettuce, Broccoli, Red & Yellow Bell Peppers, Cucumber & Vine Cherry Tomatoes.",
    "basePrice": 279,
    "weights": [
      {
        "label": "1 Salad Box",
        "mult": 1
      }
    ],
    "badge": "Save ₹50",
    "isOffer": true,
    "featured": false,
    "image": "https://images.pexels.com/photos/34636897/pexels-photo-34636897.jpeg?auto=compress&cs=tinysrgb&w=600"
  }
];


const DEFAULT_PRODUCTS = JSON.parse(JSON.stringify(PRODUCTS));
const PRODUCTS_STORAGE_KEY = "greenbasket_products_v1";

(function syncAdminProducts() {
  try {
    const saved = JSON.parse(localStorage.getItem(PRODUCTS_STORAGE_KEY));
    if (Array.isArray(saved) && saved.length > 0) {
      PRODUCTS.length = 0;
      saved.forEach(p => PRODUCTS.push(p));
    }
  } catch (e) {}
})();
