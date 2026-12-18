// Delivery prices in RM.
export const SHIPPING = { freeFrom: 150, standard: 8, express: 15 };

// `scene` is the wide landscape photo; `panel` is the craft photo shown on the left edge.
export const heroSlides = [
  {
    kicker: 'Discover Traditional Handicrafts',
    title: 'Discover the Beauty of',
    highlight: 'Sarawak Crafts',
    text: "Support local artisans and bring home a piece of Sarawak's rich culture.",
    scene: '/photos/hero-kuching-dusk.jpg',
    panel: '/photos/pua-ceremonial-cloth.jpg',
    link: '/shop',
  },
  {
    kicker: 'Explore Authentic Dayak Beadwork',
    title: 'Every Bead Tells',
    highlight: 'A Story',
    text: 'Necklaces, hats and panels strung bead by bead by Sarawak beadworkers.',
    scene: '/photos/hero-kuching-sunset.jpg',
    panel: '/photos/beaded-vest.jpg',
    link: '/shop?category=beaded-accessories',
  },
  {
    kicker: 'Celebrate Sarawakian Heritage',
    title: 'Celebrate the Land of',
    highlight: 'the Hornbills',
    text: 'Carvings, textiles and decor inspired by the traditions of Sarawak.',
    scene: '/photos/hero-assembly.jpg',
    panel: '/photos/hornbill-bird.jpg',
    link: '/shop?category=wood-carvings',
  },
];

export const benefits = [
  {
    title: 'Authentic Handmade Products',
    text: 'Every piece is made by hand by makers in Sarawak.',
    icon: 'BadgeCheck',
  },
  {
    title: 'Support Local Artisans',
    text: 'Most of every sale goes straight back to the maker.',
    icon: 'HandHeart',
  },
  {
    title: 'Secure Online Payment',
    text: 'FPX online banking and cards through a secure gateway.',
    icon: 'ShieldCheck',
  },
  {
    title: 'Delivery Across Malaysia',
    text: 'Carefully packed and shipped to every state.',
    icon: 'Truck',
  },
];

export const peoples = [
  { name: 'Iban', text: 'The largest community in Sarawak, known for pua kumbu weaving and longhouse life.' },
  { name: 'Bidayuh', text: 'Living mainly around Kuching and Serian, known for bamboo and rattan work.' },
  { name: 'Orang Ulu', text: 'Upriver peoples such as the Kayan and Kenyah, known for beadwork, carving and the sape.' },
  { name: 'Melanau', text: 'From the Mukah coast, known for sago and the painted terendak sun hat.' },
  { name: 'Malay', text: 'Known for songket weaving, kain tenun and coastal crafts.' },
  { name: 'Chinese', text: 'Long settled in Sarawak, with pottery workshops around Kuching.' },
];

export const malaysianStates = [
  'Sarawak',
  'Sabah',
  'Johor',
  'Kedah',
  'Kelantan',
  'Melaka',
  'Negeri Sembilan',
  'Pahang',
  'Perak',
  'Perlis',
  'Pulau Pinang',
  'Selangor',
  'Terengganu',
  'Kuala Lumpur',
  'Labuan',
  'Putrajaya',
];

// Help pages linked from the footer.
export const helpPages = {
  faq: {
    title: 'Frequently Asked Questions',
    sections: [
      { heading: 'Are the products really handmade?', text: 'Yes. Every product is made by hand by an artisan in Sarawak, so small differences in colour and pattern are normal.' },
      { heading: 'How long does delivery take?', text: 'Standard delivery takes 3 to 5 working days within Malaysia. Express delivery takes 1 to 2 working days.' },
      { heading: 'Can I order a custom piece?', text: 'Many of our artisans accept custom orders. Send us a message from the Contact page with what you have in mind.' },
      { heading: 'How do I care for rattan and wood?', text: 'Keep them dry and out of strong direct sunlight. Wipe with a soft, dry cloth.' },
    ],
  },
  shipping: {
    title: 'Shipping Information',
    sections: [
      { heading: 'Delivery areas', text: 'We deliver to every state in Malaysia, including Sabah, Sarawak and Labuan.' },
      { heading: 'Rates', text: 'Standard delivery is RM 8.00 and free for orders of RM 150 and above. Express delivery is RM 15.00.' },
      { heading: 'Packing', text: 'Fragile items such as pottery are wrapped in paper and padded with recycled materials.' },
    ],
  },
  returns: {
    title: 'Return Policy',
    sections: [
      { heading: '14-day returns', text: 'If something is not right, contact us within 14 days of delivery. Items must be unused and in their original packing.' },
      { heading: 'Damaged items', text: 'If an item arrives damaged, send us a photo within 48 hours and we will replace or refund it.' },
      { heading: 'Custom orders', text: 'Custom-made items cannot be returned unless they arrive damaged.' },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    sections: [
      { heading: 'What we collect', text: 'We collect your name, contact details and delivery address to process your orders.' },
      { heading: 'How we use it', text: 'Your details are only used to deliver orders and, if you subscribe, to send our newsletter. We never sell your data.' },
      { heading: 'This demo', text: 'In this version of the site, your cart, wishlist, account and orders are stored only in your own browser.' },
    ],
  },
};
