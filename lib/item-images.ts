export type SuggestedItemImage = {
  src: string;
  matchedName: string;
};

type SuggestedImageRule = {
  phrases: string[];
  image: SuggestedItemImage;
};

const SUGGESTED_IMAGE_RULES: SuggestedImageRule[] = [
  {
    phrases: [
      "milk",
      "whole milk",
      "skim milk",
      "oat milk",
      "almond milk",
      "soy milk",
    ],
    image: {
      src: "/item-images/milk.svg",
      matchedName: "milk",
    },
  },
  {
    phrases: ["egg", "eggs", "egg whites"],
    image: {
      src: "/item-images/eggs.svg",
      matchedName: "eggs",
    },
  },
  {
    phrases: [
      "bread",
      "sourdough",
      "baguette",
      "white bread",
      "wheat bread",
    ],
    image: {
      src: "/item-images/bread.svg",
      matchedName: "bread",
    },
  },
  {
    phrases: [
      "rice",
      "white rice",
      "brown rice",
      "jasmine rice",
      "basmati rice",
    ],
    image: {
      src: "/item-images/rice.svg",
      matchedName: "rice",
    },
  },
  {
    phrases: [
      "chicken",
      "chicken breast",
      "chicken breasts",
      "chicken thigh",
      "chicken thighs",
      "drumstick",
      "drumsticks",
    ],
    image: {
      src: "/item-images/chicken.svg",
      matchedName: "chicken",
    },
  },
  {
    phrases: [
      "cheese",
      "cheddar",
      "mozzarella",
      "parmesan",
      "swiss cheese",
    ],
    image: {
      src: "/item-images/cheese.svg",
      matchedName: "cheese",
    },
  },
  {
    phrases: [
      "yogurt",
      "greek yogurt",
      "vanilla yogurt",
    ],
    image: {
      src: "/item-images/yogurt.svg",
      matchedName: "yogurt",
    },
  },
  {
    phrases: ["apple", "apples"],
    image: {
      src: "/item-images/apple.svg",
      matchedName: "apple",
    },
  },
  {
    phrases: ["banana", "bananas"],
    image: {
      src: "/item-images/banana.svg",
      matchedName: "banana",
    },
  },
  {
    phrases: [
      "lettuce",
      "romaine",
      "romaine lettuce",
      "iceberg lettuce",
    ],
    image: {
      src: "/item-images/lettuce.svg",
      matchedName: "lettuce",
    },
  },
  {
    phrases: ["tomato", "tomatoes", "cherry tomatoes"],
    image: {
      src: "/item-images/tomato.svg",
      matchedName: "tomato",
    },
  },
  {
    phrases: ["orange", "oranges", "mandarin", "mandarins"],
    image: {
      src: "/item-images/orange.svg",
      matchedName: "orange",
    },
  },
];

function normalizeItemName(value: string) {
  return value
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9%]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function containsPhrase(
  normalizedName: string,
  phrase: string
) {
  const normalizedPhrase = normalizeItemName(phrase);

  return ` ${normalizedName} `.includes(
    ` ${normalizedPhrase} `
  );
}

// End index of the last whole-word occurrence of phrase, or -1.
function findPhraseEnd(
  normalizedName: string,
  phrase: string
) {
  const padded = ` ${phrase} `;
  const start = ` ${normalizedName} `.lastIndexOf(padded);

  return start === -1
    ? -1
    : start + padded.length;
}

export function getSuggestedItemImage(
  itemName: string
): SuggestedItemImage | null {
  const normalizedName = normalizeItemName(itemName);

  if (!normalizedName) {
    return null;
  }

  for (const rule of SUGGESTED_IMAGE_RULES) {
    const matches = rule.phrases.some((phrase) =>
      containsPhrase(normalizedName, phrase)
    );

    if (matches) {
      return rule.image;
    }
  }

  return null;
}

export type ItemVisual =
  | ({ kind: "image" } & SuggestedItemImage)
  | { kind: "emoji"; emoji: string; label: string | null };

const CATEGORY_EMOJI: Record<string, string> = {
  produce: "🥬",
  dairy: "🥛",
  meat: "🥩",
  seafood: "🐟",
  frozen: "❄️",
  grains: "🌾",
  canned_goods: "🥫",
  snacks: "🍿",
  beverages: "🥤",
  condiments: "🫙",
  spices: "🌶️",
  baking: "🧁",
  household: "🧻",
  leftovers: "🍱",
  other: "🍽️",
};

const DEFAULT_EMOJI = "🍽️";

// Every emoji is Unicode 15.0 or earlier. Words without a close match are
// left out on purpose so the category emoji applies instead.
const KEYWORD_EMOJI: Record<string, string[]> = {
  // Fruit
  "🍓": ["strawberry", "strawberries"],
  "🫐": ["blueberry", "blueberries"],
  "🍇": ["grape", "grapes"],
  "🍉": ["watermelon"],
  "🍈": ["melon", "cantaloupe", "honeydew"],
  "🍍": ["pineapple"],
  "🥭": ["mango", "mangoes", "mangos"],
  "🍑": ["peach", "peaches", "nectarine", "nectarines"],
  "🍒": ["cherry", "cherries"],
  "🍐": ["pear", "pears"],
  "🥝": ["kiwi", "kiwis"],
  "🍋": ["lemon", "lemons"],
  "🥥": ["coconut", "coconuts"],
  "🥑": ["avocado", "avocados", "guacamole"],
  "🫒": ["olive", "olives", "olive oil"],
  // Vegetables
  "🥬": ["spinach", "kale", "cabbage", "bok choy", "arugula"],
  "🥗": ["salad"],
  "🥦": ["broccoli"],
  "🥕": ["carrot", "carrots"],
  "🌽": ["corn"],
  "🥒": ["cucumber", "cucumbers", "pickle", "pickles"],
  "🍆": ["eggplant", "eggplants"],
  "🫑": ["bell pepper", "bell peppers"],
  "🌶️": ["jalapeno", "jalapenos", "chili", "chilli", "hot sauce", "sriracha"],
  "🧅": ["onion", "onions", "scallion", "scallions"],
  "🧄": ["garlic"],
  "🥔": ["potato", "potatoes"],
  "🍠": ["sweet potato", "sweet potatoes", "yam", "yams"],
  "🍄": ["mushroom", "mushrooms"],
  "🫛": ["pea", "peas", "edamame"],
  "🫘": ["bean", "beans", "chickpea", "chickpeas", "lentil", "lentils"],
  "🥜": ["peanut", "peanuts", "peanut butter", "almond", "almonds", "walnut", "walnuts", "cashew", "cashews", "pistachio", "pistachios"],
  // Meat and seafood
  "🥩": ["steak", "steaks", "ribeye", "sirloin", "beef", "lamb", "pork chop", "pork chops"],
  "🥓": ["bacon"],
  "🍖": ["ribs", "pork"],
  "🌭": ["hot dog", "hot dogs", "sausage", "sausages"],
  "🍗": ["turkey", "wings", "chicken wings"],
  "🍔": ["burger", "burgers", "hamburger", "hamburgers"],
  "🐟": ["fish", "salmon", "tuna", "cod", "tilapia", "trout"],
  "🍤": ["shrimp", "prawn", "prawns"],
  "🦀": ["crab"],
  "🦞": ["lobster"],
  "🦪": ["oyster", "oysters"],
  "🦑": ["squid", "calamari"],
  // Dairy and bakery
  "🧈": ["butter", "margarine", "ghee"],
  "🍨": ["ice cream", "gelato"],
  "🥛": ["cream", "buttermilk"],
  "🥐": ["croissant", "croissants"],
  "🥯": ["bagel", "bagels"],
  "🍞": ["toast"],
  "🫓": ["flatbread", "pita", "naan"],
  "🌮": ["taco", "tacos", "tortilla", "tortillas"],
  "🧇": ["waffle", "waffles"],
  "🥞": ["pancake", "pancakes"],
  "🍰": ["cake"],
  "🧁": ["cupcake", "cupcakes", "muffin", "muffins"],
  "🥧": ["pie"],
  "🍩": ["donut", "donuts", "doughnut", "doughnuts"],
  "🍪": ["cookie", "cookies"],
  // Pasta, noodles, prepared dishes
  "🍝": ["pasta", "spaghetti", "penne", "fettuccine", "macaroni", "lasagna", "linguine"],
  "🍜": ["noodle", "noodles", "ramen", "udon", "soba"],
  "🍛": ["curry"],
  "🍕": ["pizza"],
  "🥪": ["sandwich", "sandwiches"],
  "🌯": ["burrito", "burritos"],
  "🍲": ["soup", "stew"],
  "🍣": ["sushi"],
  "🥟": ["dumpling", "dumplings", "potsticker", "potstickers"],
  "🍙": ["onigiri"],
  "🧆": ["falafel", "meatball", "meatballs"],
  // Snacks and sweets
  "🍿": ["popcorn"],
  "🥨": ["pretzel", "pretzels"],
  "🍫": ["chocolate"],
  "🍬": ["candy", "gummies"],
  "🍟": ["fries", "french fries"],
  "🍯": ["honey"],
  // Drinks
  "🥤": ["soda", "coke", "cola", "pepsi", "sprite", "lemonade"],
  "🧃": ["juice"],
  "☕": ["coffee", "espresso"],
  "🍵": ["tea", "matcha"],
  "🍺": ["beer", "lager"],
  "🍷": ["wine"],
  "🍾": ["champagne", "prosecco"],
  "💧": ["water", "sparkling water", "seltzer"],
  "🧋": ["boba", "bubble tea"],
  // Condiments, spices, baking
  "🍅": ["ketchup", "tomato sauce", "marinara", "tomato paste"],
  "🧂": ["salt", "black pepper", "seasoning"],
  "🫚": ["ginger"],
  "🌿": ["basil", "parsley", "cilantro", "mint", "oregano", "thyme", "rosemary", "dill"],
  // Household
  "🧻": ["paper towel", "paper towels", "toilet paper", "tissues", "napkins"],
  "🧽": ["sponge", "sponges"],
  "🧴": ["soap", "dish soap", "detergent", "shampoo", "lotion", "sunscreen"],
  "🗑️": ["trash bags", "garbage bags"],
  "🔋": ["battery", "batteries"],
  "🕯️": ["candle", "candles"],
};

const KEYWORD_RULES = Object.entries(KEYWORD_EMOJI).flatMap(
  ([emoji, phrases]) =>
    phrases.map((phrase) => ({
      emoji,
      phrase: normalizeItemName(phrase),
    }))
);

type VisualCandidate = {
  visual: ItemVisual;
  phrase: string;
  end: number;
  isImage: boolean;
};

// The item is usually the last food word ("tomato soup" is a soup), so the
// match that ends latest wins. Ties go to the longer phrase ("peanut butter"
// over "butter"), then to the bundled SVG. Category emoji is the fallback.
export function getItemVisual(
  itemName: string,
  category: string
): ItemVisual {
  const normalizedName = normalizeItemName(itemName);
  const candidates: VisualCandidate[] = [];

  for (const rule of SUGGESTED_IMAGE_RULES) {
    for (const phrase of rule.phrases) {
      const normalizedPhrase = normalizeItemName(phrase);

      candidates.push({
        visual: { kind: "image", ...rule.image },
        phrase: normalizedPhrase,
        end: findPhraseEnd(normalizedName, normalizedPhrase),
        isImage: true,
      });
    }
  }

  for (const rule of KEYWORD_RULES) {
    candidates.push({
      visual: {
        kind: "emoji",
        emoji: rule.emoji,
        label: rule.phrase,
      },
      phrase: rule.phrase,
      end: findPhraseEnd(normalizedName, rule.phrase),
      isImage: false,
    });
  }

  const best = candidates
    .filter((candidate) => candidate.end !== -1)
    .reduce<VisualCandidate | null>(
      (winner, candidate) =>
        !winner ||
        candidate.end > winner.end ||
        (candidate.end === winner.end &&
          (candidate.phrase.length > winner.phrase.length ||
            (candidate.phrase.length === winner.phrase.length &&
              candidate.isImage &&
              !winner.isImage)))
          ? candidate
          : winner,
      null
    );

  return (
    best?.visual ?? {
      kind: "emoji",
      emoji: CATEGORY_EMOJI[category] ?? DEFAULT_EMOJI,
      label: null,
    }
  );
}
