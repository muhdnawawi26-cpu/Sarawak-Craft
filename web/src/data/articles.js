export const articles = [
  {
    slug: 'pua-kumbu-iban-weaving',
    title: 'Pua Kumbu – The Art of Iban Weaving',
    excerpt: 'How Iban women bind, dye and weave the ceremonial cloth that carries the stories of their longhouses.',
    image: '/photos/pua-ceremonial-cloth.jpg',
    date: '2 December 2026',
    readTime: '5 min read',
    category: 'textiles-fabrics',
    body: [
      'Pua kumbu is the ceremonial textile of the Iban, the largest indigenous community in Sarawak. It is woven by women, traditionally on a backstrap loom on the longhouse verandah.',
      'The patterns are made with warp ikat. Before weaving, bundles of warp threads are tied tightly with fibre so that the bound sections resist the dye. The threads are dyed, untied, rebound and dyed again to build up layers of red-brown, black and cream.',
      'Motifs can show plants, animals, spirits and scenes from legends. Some designs were believed to carry great power, and only experienced weavers would attempt them.',
      'Pua kumbu is still used at ceremonies and festivals such as Gawai Dayak. The scarves and runners in our shop are inspired by these designs and made for everyday use.',
    ],
  },
  {
    slug: 'dayak-beadwork-identity',
    title: 'Dayak Beadwork – A Tradition of Identity',
    excerpt: 'From heirloom beads to everyday bracelets, beadwork has long marked identity across Borneo.',
    image: '/photos/beaded-vest.jpg',
    date: '18 November 2026',
    readTime: '4 min read',
    category: 'beaded-accessories',
    body: [
      'Beads have been treasured in Borneo for centuries. Old trade beads were passed down as family heirlooms and could be a sign of wealth and status.',
      'Orang Ulu communities such as the Kayan and Kenyah are known for detailed beadwork on hats, vests and baby carriers. Patterns are planned carefully, often with curling hook motifs and figures.',
      'Today many beadworkers use glass seed beads to make jewellery and accessories, keeping the colours and patterns alive in pieces people can wear every day.',
    ],
  },
  {
    slug: 'hornbill-symbol-of-heritage',
    title: 'Sarawak Hornbill – A Symbol of Heritage',
    excerpt: 'Why Sarawak is called the Land of the Hornbills, and what the bird means to its people.',
    image: '/photos/hornbill-bird-wide.jpg',
    date: '4 November 2026',
    readTime: '4 min read',
    category: 'wood-carvings',
    body: [
      'The rhinoceros hornbill is Sarawak\'s state bird, and Sarawak is often called the Land of the Hornbills.',
      'For the Iban, the hornbill (kenyalang) has a special place in ceremony. Carved and painted hornbill figures were made for the Gawai Kenyalang festival.',
      'Hornbills are protected in Sarawak. Our carvings are made only from wood and paint, so you can enjoy the symbol while helping to protect the bird.',
    ],
  },
  {
    slug: 'heirloom-jars-of-borneo',
    title: 'Heirloom Jars of Borneo',
    excerpt: 'Why glazed storage jars are treasured in Borneo households.',
    image: '/photos/heirloom-jar.jpg',
    date: '21 October 2026',
    readTime: '3 min read',
    category: 'pottery-ceramics',
    body: [
      'Large glazed jars have been traded across Borneo for centuries. Families kept them for storing rice and water, and handed them down as heirlooms.',
      'Their dragon and spiral patterns were pressed into the clay before glazing. Modern potters in Sarawak make jars in the same spirit, for display and for the home.',
    ],
  },
  {
    slug: 'masks-of-borneo',
    title: 'Carved Masks of Borneo',
    excerpt: 'The bold masks that appear in festivals and on the walls of longhouses.',
    image: '/photos/horned-mask.jpg',
    date: '7 October 2026',
    readTime: '3 min read',
    category: 'cultural-decorations',
    body: [
      'Masks are carved across Borneo, often with curving horns, wide eyes and bold paint. They appear in festivals and dances, and as decoration.',
      'The masks in our shop are made for display. Each one is carved and painted by hand, so the faces differ from piece to piece.',
    ],
  },
];

export function findArticle(slug) {
  return articles.find((article) => article.slug === slug);
}
