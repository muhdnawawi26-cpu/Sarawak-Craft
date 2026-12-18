// Sample artisan profiles (fictional names) until real makers are added to the database.
// Photos show each craft, not the artisan: replace them with photos of your real artisans, with their consent.
export const artisans = [
  {
    id: 'rinda-jimbun',
    name: 'Rinda anak Jimbun',
    craft: 'Iban Weaving Artisan',
    location: 'Betong',
    years: 32,
    image: '/photos/loom.jpg',
    intro: 'Weaves pua-inspired textiles on a traditional loom, the way her grandmother taught her.',
    story: [
      'Rinda grew up in a longhouse near Betong, where the women of the house wove together on the open verandah. She tied her first warp threads at fourteen.',
      'Today she weaves scarves, cloths and wall hangings, and teaches young women in her village to bind and dye their own threads.',
    ],
  },
  {
    id: 'juliana-lah',
    name: 'Juliana Lah',
    craft: 'Traditional Beadwork Artisan',
    location: 'Kapit',
    years: 21,
    image: '/photos/bead-weaving.jpg',
    intro: 'Strings necklaces, hats and panels using Iban and Orang Ulu bead patterns.',
    story: [
      'Juliana learned beadwork from her aunt, who made beaded pieces for families along the Rajang river.',
      'She plans every piece on grid paper first, then strings it bead by bead. A large panel can take her two full weeks.',
    ],
  },
  {
    id: 'seliah-nyamu',
    name: 'Seliah anak Nyamu',
    craft: 'Rattan Craft Artisan',
    location: 'Kuching',
    years: 27,
    image: '/photos/handicraft-diorama.jpg',
    intro: 'Splits, dyes and weaves rattan and reed into baskets and mats.',
    story: [
      'Seliah collects and prepares her own rattan, splitting each cane into thin strips and drying them in the sun before weaving.',
      'Her pieces are known for their tight weave and clean patterns.',
    ],
  },
  {
    id: 'gabriel-lasah',
    name: 'Gabriel Lasah',
    craft: 'Wood Carving Artisan',
    location: 'Bintulu',
    years: 18,
    image: '/photos/carved-figures.jpg',
    intro: 'Carves hornbills, figures and sape from local wood.',
    story: [
      'Gabriel started carving as a teenager, making small hornbills to sell at the Bintulu market.',
      'He now runs a small workshop with two apprentices and still finishes every face and beak by hand.',
    ],
  },
  {
    id: 'lim-siew-hua',
    name: 'Lim Siew Hua',
    craft: 'Pottery Artisan',
    location: 'Kuching',
    years: 24,
    image: '/photos/heirloom-jar.jpg',
    intro: 'Makes glazed jars and ceramics in the style of old Borneo storage jars.',
    story: [
      'Siew Hua is the third generation of her family to work with clay. She shapes each jar by hand and adds the relief patterns before glazing.',
    ],
  },
  {
    id: 'norhayati-abang',
    name: 'Norhayati Abang',
    craft: 'Mask Carving Artisan',
    location: 'Miri',
    years: 15,
    image: '/photos/mask-horned-detail.jpg',
    intro: 'Carves and paints decorative masks inspired by the festivals of Borneo.',
    story: [
      'Norhayati carves her masks from light wood and paints them with natural pigments, adding horns and details by hand.',
    ],
  },
];

export function findArtisan(id) {
  return artisans.find((artisan) => artisan.id === id);
}
