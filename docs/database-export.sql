-- ===== 0001_schema.sql =====
-- Sarawak Craft database schema (Cloudflare D1 / SQLite).
--
-- Relationships
--   one-to-many : categories -> products, artisans -> products, users -> orders, orders -> order_items
--   many-to-many: products <-> tags (through product_tags)
-- The CHECK constraints are a second line of defence: even if server code has a bug,
-- the database refuses a negative stock level or a wrong order status.

CREATE TABLE users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name     TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  phone         TEXT NOT NULL,
  address       TEXT NOT NULL,
  city          TEXT NOT NULL,
  postcode      TEXT NOT NULL,
  state         TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
  status        TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  failed_logins INTEGER NOT NULL DEFAULT 0,
  locked_until  TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  csrf_token TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE categories (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  slug        TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  image       TEXT NOT NULL DEFAULT ''
);

CREATE TABLE artisans (
  id       TEXT PRIMARY KEY,
  name     TEXT NOT NULL,
  craft    TEXT NOT NULL,
  location TEXT NOT NULL
);

CREATE TABLE products (
  id            TEXT PRIMARY KEY,
  category_id   INTEGER NOT NULL REFERENCES categories (id),
  artisan_id    TEXT REFERENCES artisans (id),
  name          TEXT NOT NULL,
  description   TEXT NOT NULL,
  price         REAL NOT NULL CHECK (price > 0 AND price <= 99999.99),
  stock         INTEGER NOT NULL CHECK (stock >= 0 AND stock <= 9999),
  image         TEXT NOT NULL,
  available     INTEGER NOT NULL DEFAULT 1 CHECK (available IN (0, 1)),
  materials     TEXT NOT NULL DEFAULT '',
  size          TEXT NOT NULL DEFAULT '',
  featured      INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
  rating        REAL NOT NULL DEFAULT 0,
  reviews_count INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (category_id, name)
);

CREATE TABLE tags (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE product_tags (
  product_id TEXT NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  tag_id     INTEGER NOT NULL REFERENCES tags (id) ON DELETE CASCADE,
  PRIMARY KEY (product_id, tag_id)
);

CREATE TABLE orders (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  number         TEXT NOT NULL UNIQUE,
  user_id        INTEGER NOT NULL REFERENCES users (id),
  status         TEXT NOT NULL CHECK (status IN
                   ('pending_payment', 'confirmed', 'processing', 'completed', 'cancelled', 'failed')),
  subtotal       REAL NOT NULL,
  shipping_fee   REAL NOT NULL,
  total          REAL NOT NULL,
  delivery       TEXT NOT NULL CHECK (delivery IN ('standard', 'express')),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('fpx', 'card', 'cod')),
  bank           TEXT NOT NULL DEFAULT '',
  ship_name      TEXT NOT NULL,
  ship_phone     TEXT NOT NULL,
  ship_address   TEXT NOT NULL,
  ship_city      TEXT NOT NULL,
  ship_postcode  TEXT NOT NULL,
  ship_state     TEXT NOT NULL,
  notes          TEXT NOT NULL DEFAULT '',
  created_at     TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

-- The name and price are copied at purchase time, so later price changes never rewrite old orders.
CREATE TABLE order_items (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id     INTEGER NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  product_id   TEXT NOT NULL REFERENCES products (id),
  product_name TEXT NOT NULL,
  unit_price   REAL NOT NULL,
  quantity     INTEGER NOT NULL CHECK (quantity >= 1),
  UNIQUE (order_id, product_id)
);

CREATE TABLE order_status_history (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id    INTEGER NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  from_status TEXT,
  to_status   TEXT NOT NULL,
  changed_by  INTEGER REFERENCES users (id),
  changed_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE audit_log (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id   INTEGER NOT NULL REFERENCES users (id),
  action     TEXT NOT NULL,
  entity     TEXT NOT NULL,
  entity_id  TEXT NOT NULL,
  old_value  TEXT,
  new_value  TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Every email the shop sends is recorded here, whether or not a mail service is connected.
CREATE TABLE email_log (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER REFERENCES users (id),
  to_email   TEXT NOT NULL,
  subject    TEXT NOT NULL,
  body       TEXT NOT NULL,
  status     TEXT NOT NULL CHECK (status IN ('sent', 'logged', 'failed')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_products_category ON products (category_id);
CREATE INDEX idx_orders_user ON orders (user_id);
CREATE INDEX idx_orders_status_date ON orders (status, created_at);
CREATE INDEX idx_order_items_product ON order_items (product_id);
CREATE INDEX idx_audit_created ON audit_log (created_at);

-- ===== 0002_seed.sql =====
-- Generated by scripts/make-seed.mjs. Do not edit by hand: change the script and run it again.

INSERT INTO categories (id, slug, name, description, image) VALUES (1, 'traditional-handicrafts', 'Traditional Handicrafts', 'Beaded and woven pieces made by hand in longhouses and villages.', '/photos/beaded-basket.jpg');
INSERT INTO categories (id, slug, name, description, image) VALUES (2, 'beaded-accessories', 'Beaded Accessories', 'Orang Ulu and Iban-inspired beadwork, strung bead by bead.', '/photos/beaded-necklace.jpg');
INSERT INTO categories (id, slug, name, description, image) VALUES (3, 'textiles-fabrics', 'Textiles & Fabrics', 'Pua kumbu-inspired weaving and woven home textiles.', '/photos/betenun-textile.jpg');
INSERT INTO categories (id, slug, name, description, image) VALUES (4, 'wood-carvings', 'Wood Carvings', 'Hand-carved hornbills, figures and keepsakes.', '/photos/carved-figures.jpg');
INSERT INTO categories (id, slug, name, description, image) VALUES (5, 'cultural-souvenirs', 'Cultural Souvenirs', 'Meaningful gifts to bring a piece of Sarawak home.', '/photos/sape-lute.jpg');
INSERT INTO categories (id, slug, name, description, image) VALUES (6, 'pottery-ceramics', 'Pottery & Ceramics', 'Heirloom-style jars and ceramics from Borneo.', '/photos/heirloom-jar.jpg');
INSERT INTO categories (id, slug, name, description, image) VALUES (7, 'cultural-decorations', 'Cultural Decorations', 'Statement pieces that bring heritage into your home.', '/photos/horned-mask.jpg');
INSERT INTO artisans (id, name, craft, location) VALUES ('rinda-jimbun', 'Rinda anak Jimbun', 'Iban Weaving Artisan', 'Betong');
INSERT INTO artisans (id, name, craft, location) VALUES ('juliana-lah', 'Juliana Lah', 'Traditional Beadwork Artisan', 'Kapit');
INSERT INTO artisans (id, name, craft, location) VALUES ('seliah-nyamu', 'Seliah anak Nyamu', 'Rattan Craft Artisan', 'Kuching');
INSERT INTO artisans (id, name, craft, location) VALUES ('gabriel-lasah', 'Gabriel Lasah', 'Wood Carving Artisan', 'Bintulu');
INSERT INTO artisans (id, name, craft, location) VALUES ('lim-siew-hua', 'Lim Siew Hua', 'Pottery Artisan', 'Kuching');
INSERT INTO artisans (id, name, craft, location) VALUES ('norhayati-abang', 'Norhayati Abang', 'Mask Carving Artisan', 'Miri');
INSERT INTO tags (id, name) VALUES (1, 'Handwoven');
INSERT INTO tags (id, name) VALUES (2, 'Iban');
INSERT INTO tags (id, name) VALUES (3, 'Natural dye');
INSERT INTO tags (id, name) VALUES (4, 'Beadwork');
INSERT INTO tags (id, name) VALUES (5, 'Gift idea');
INSERT INTO tags (id, name) VALUES (6, 'Home decor');
INSERT INTO tags (id, name) VALUES (7, 'Hand-carved');
INSERT INTO tags (id, name) VALUES (8, 'Orang Ulu');
INSERT INTO tags (id, name) VALUES (9, 'Heirloom');
INSERT INTO products (id, category_id, artisan_id, name, description, price, stock, image, available, materials, size, featured, rating, reviews_count) VALUES ('pua-kumbu-scarf', 3, 'rinda-jimbun', 'Sarawak Pua Kumbu Scarf', 'A long woven piece inspired by pua kumbu, the ceremonial cloth of the Iban. The bands of motifs make it a scarf, a table runner or a wall piece.', 120, 18, '/photos/pua-scarf.jpg', 1, 'Cotton, natural dyes', '180 cm x 45 cm', 1, 4.9, 72);
INSERT INTO product_tags (product_id, tag_id) VALUES ('pua-kumbu-scarf', 1);
INSERT INTO product_tags (product_id, tag_id) VALUES ('pua-kumbu-scarf', 2);
INSERT INTO product_tags (product_id, tag_id) VALUES ('pua-kumbu-scarf', 3);
INSERT INTO products (id, category_id, artisan_id, name, description, price, stock, image, available, materials, size, featured, rating, reviews_count) VALUES ('iban-beaded-necklace', 2, 'juliana-lah', 'Iban Beaded Necklace', 'Layered strands of small beads in the yellow, black and white of traditional Iban beadwork. Each strand is strung by hand.', 65, 25, '/photos/beaded-necklace.jpg', 1, 'Glass beads, cotton cord', '52 cm length', 1, 4.7, 58);
INSERT INTO product_tags (product_id, tag_id) VALUES ('iban-beaded-necklace', 4);
INSERT INTO product_tags (product_id, tag_id) VALUES ('iban-beaded-necklace', 2);
INSERT INTO product_tags (product_id, tag_id) VALUES ('iban-beaded-necklace', 5);
INSERT INTO products (id, category_id, artisan_id, name, description, price, stock, image, available, materials, size, featured, rating, reviews_count) VALUES ('beaded-sun-hat', 1, 'juliana-lah', 'Beaded Sun Hat', 'A wide hat covered in bold spirals and lizard motifs in coloured beads. Wear it for festivals or hang it as a wall piece.', 95, 4, '/photos/beaded-sun-hat.jpg', 1, 'Glass beads, woven base', '40 cm diameter', 1, 4.9, 41);
INSERT INTO product_tags (product_id, tag_id) VALUES ('beaded-sun-hat', 4);
INSERT INTO product_tags (product_id, tag_id) VALUES ('beaded-sun-hat', 6);
INSERT INTO products (id, category_id, artisan_id, name, description, price, stock, image, available, materials, size, featured, rating, reviews_count) VALUES ('hornbill-wood-carving', 4, 'gabriel-lasah', 'Hornbill Wooden Carving', 'A hand-carved rhinoceros hornbill, the bird that gives Sarawak its name as the Land of the Hornbills. Painted by hand on the casque and beak.', 75, 12, '/photos/hornbill-carving.jpg', 1, 'Wood, hand-painted finish', '22 cm long', 1, 4.8, 64);
INSERT INTO product_tags (product_id, tag_id) VALUES ('hornbill-wood-carving', 7);
INSERT INTO product_tags (product_id, tag_id) VALUES ('hornbill-wood-carving', 5);
INSERT INTO products (id, category_id, artisan_id, name, description, price, stock, image, available, materials, size, featured, rating, reviews_count) VALUES ('pua-kumbu-wall-hanging', 3, 'rinda-jimbun', 'Pua Kumbu Wall Hanging', 'A large woven cloth in deep red and cream with dense motifs, made by tying and dyeing the warp threads before weaving.', 240, 3, '/photos/pua-ceremonial-cloth.jpg', 1, 'Cotton, natural dyes', '110 cm x 220 cm', 0, 4.9, 33);
INSERT INTO product_tags (product_id, tag_id) VALUES ('pua-kumbu-wall-hanging', 1);
INSERT INTO product_tags (product_id, tag_id) VALUES ('pua-kumbu-wall-hanging', 2);
INSERT INTO product_tags (product_id, tag_id) VALUES ('pua-kumbu-wall-hanging', 3);
INSERT INTO products (id, category_id, artisan_id, name, description, price, stock, image, available, materials, size, featured, rating, reviews_count) VALUES ('beaded-vest-panel', 2, 'juliana-lah', 'Beaded Vest Panel', 'A beaded panel with a flowing pattern of interlocking hooks in yellow, red and black.', 150, 6, '/photos/beaded-vest.jpg', 1, 'Glass beads, cotton', '45 cm x 50 cm', 0, 4.8, 27);
INSERT INTO product_tags (product_id, tag_id) VALUES ('beaded-vest-panel', 4);
INSERT INTO product_tags (product_id, tag_id) VALUES ('beaded-vest-panel', 2);
INSERT INTO product_tags (product_id, tag_id) VALUES ('beaded-vest-panel', 5);
INSERT INTO products (id, category_id, artisan_id, name, description, price, stock, image, available, materials, size, featured, rating, reviews_count) VALUES ('round-beaded-basket', 1, 'juliana-lah', 'Round Beaded Basket', 'A round piece with a star-shaped medallion in red, white and gold beads. Use it as a tray or a display piece.', 88, 14, '/photos/beaded-basket.jpg', 1, 'Glass beads, woven base', '30 cm diameter', 0, 4.6, 36);
INSERT INTO product_tags (product_id, tag_id) VALUES ('round-beaded-basket', 4);
INSERT INTO product_tags (product_id, tag_id) VALUES ('round-beaded-basket', 6);
INSERT INTO products (id, category_id, artisan_id, name, description, price, stock, image, available, materials, size, featured, rating, reviews_count) VALUES ('betenun-woven-textile', 3, 'rinda-jimbun', 'Betenun Woven Textile', 'A woven textile with a bold central motif in red, black and cream.', 85, 20, '/photos/betenun-textile.jpg', 1, 'Cotton', '60 cm x 90 cm', 0, 4.6, 21);
INSERT INTO product_tags (product_id, tag_id) VALUES ('betenun-woven-textile', 1);
INSERT INTO product_tags (product_id, tag_id) VALUES ('betenun-woven-textile', 2);
INSERT INTO product_tags (product_id, tag_id) VALUES ('betenun-woven-textile', 3);
INSERT INTO products (id, category_id, artisan_id, name, description, price, stock, image, available, materials, size, featured, rating, reviews_count) VALUES ('indigo-woven-cloth', 3, 'rinda-jimbun', 'Indigo Woven Cloth', 'A cloth in deep blue with fine geometric patterns, woven by hand.', 98, 9, '/photos/indigo-textile.jpg', 1, 'Cotton, indigo dye', '70 cm x 120 cm', 0, 4.7, 24);
INSERT INTO product_tags (product_id, tag_id) VALUES ('indigo-woven-cloth', 1);
INSERT INTO product_tags (product_id, tag_id) VALUES ('indigo-woven-cloth', 2);
INSERT INTO product_tags (product_id, tag_id) VALUES ('indigo-woven-cloth', 3);
INSERT INTO products (id, category_id, artisan_id, name, description, price, stock, image, available, materials, size, featured, rating, reviews_count) VALUES ('iban-motif-cloth', 3, 'rinda-jimbun', 'Iban Motif Cloth', 'A red woven cloth with rows of human and spirit figures in the Iban weaving style.', 130, 11, '/photos/iban-motif-cloth.jpg', 1, 'Cotton, natural dyes', '80 cm x 140 cm', 0, 4.8, 19);
INSERT INTO product_tags (product_id, tag_id) VALUES ('iban-motif-cloth', 1);
INSERT INTO product_tags (product_id, tag_id) VALUES ('iban-motif-cloth', 2);
INSERT INTO product_tags (product_id, tag_id) VALUES ('iban-motif-cloth', 3);
INSERT INTO products (id, category_id, artisan_id, name, description, price, stock, image, available, materials, size, featured, rating, reviews_count) VALUES ('carved-wooden-figures', 4, 'gabriel-lasah', 'Carved Wooden Figures', 'Hand-carved standing figures in dark wood, made in the tradition of longhouse carving.', 110, 8, '/photos/carved-figures.jpg', 1, 'Wood', '35 cm to 60 cm tall', 0, 4.7, 30);
INSERT INTO product_tags (product_id, tag_id) VALUES ('carved-wooden-figures', 7);
INSERT INTO product_tags (product_id, tag_id) VALUES ('carved-wooden-figures', 5);
INSERT INTO products (id, category_id, artisan_id, name, description, price, stock, image, available, materials, size, featured, rating, reviews_count) VALUES ('horned-wooden-mask', 7, 'norhayati-abang', 'Horned Wooden Mask', 'A decorative wall mask with curving horns, carved and painted by hand.', 120, 5, '/photos/horned-mask.jpg', 1, 'Wood, natural pigments', '38 cm tall', 0, 4.8, 26);
INSERT INTO product_tags (product_id, tag_id) VALUES ('horned-wooden-mask', 7);
INSERT INTO product_tags (product_id, tag_id) VALUES ('horned-wooden-mask', 6);
INSERT INTO products (id, category_id, artisan_id, name, description, price, stock, image, available, materials, size, featured, rating, reviews_count) VALUES ('wooden-mask-set', 7, 'norhayati-abang', 'Wooden Mask Set', 'A set of carved wooden masks for display, in dark and red finishes.', 135, 7, '/photos/sarawak-masks.jpg', 1, 'Wood, natural pigments', 'Set of 3', 0, 4.7, 18);
INSERT INTO product_tags (product_id, tag_id) VALUES ('wooden-mask-set', 7);
INSERT INTO product_tags (product_id, tag_id) VALUES ('wooden-mask-set', 6);
INSERT INTO products (id, category_id, artisan_id, name, description, price, stock, image, available, materials, size, featured, rating, reviews_count) VALUES ('handmade-sape-lute', 5, 'gabriel-lasah', 'Handmade Sape Lute', 'A sape, the boat-shaped lute of the Orang Ulu, carved from a single piece of wood.', 150, 2, '/photos/sape-lute.jpg', 1, 'Softwood, nylon strings', '90 cm long', 0, 4.9, 15);
INSERT INTO product_tags (product_id, tag_id) VALUES ('handmade-sape-lute', 8);
INSERT INTO product_tags (product_id, tag_id) VALUES ('handmade-sape-lute', 5);
INSERT INTO products (id, category_id, artisan_id, name, description, price, stock, image, available, materials, size, featured, rating, reviews_count) VALUES ('borneo-heirloom-jar', 6, 'lim-siew-hua', 'Borneo Heirloom Jar', 'A glazed jar with handles and a relief pattern around the shoulder, in the style of old Borneo storage jars.', 180, 0, '/photos/heirloom-jar.jpg', 1, 'Glazed stoneware', '35 cm tall', 0, 4.8, 22);
INSERT INTO product_tags (product_id, tag_id) VALUES ('borneo-heirloom-jar', 9);
INSERT INTO product_tags (product_id, tag_id) VALUES ('borneo-heirloom-jar', 6);
INSERT INTO products (id, category_id, artisan_id, name, description, price, stock, image, available, materials, size, featured, rating, reviews_count) VALUES ('pua-kumbu-table-runner', 3, 'rinda-jimbun', 'Pua Kumbu Table Runner', 'A narrow pua kumbu-inspired runner that brings the bands of Iban motifs to the dining table.', 189.9, 15, '/photos/pua-ceremonial-cloth.jpg', 1, 'Cotton, natural dyes', '40 cm x 150 cm', 0, 4.8, 19);
INSERT INTO product_tags (product_id, tag_id) VALUES ('pua-kumbu-table-runner', 1);
INSERT INTO product_tags (product_id, tag_id) VALUES ('pua-kumbu-table-runner', 2);
INSERT INTO product_tags (product_id, tag_id) VALUES ('pua-kumbu-table-runner', 3);
INSERT INTO products (id, category_id, artisan_id, name, description, price, stock, image, available, materials, size, featured, rating, reviews_count) VALUES ('beaded-choker-necklace', 2, 'juliana-lah', 'Beaded Choker Necklace', 'A short, snug choker strung in the same yellow, black and white pattern as the long Iban necklace.', 48, 30, '/photos/beaded-necklace.jpg', 1, 'Glass beads, cotton cord', '36 cm length', 0, 4.6, 33);
INSERT INTO product_tags (product_id, tag_id) VALUES ('beaded-choker-necklace', 4);
INSERT INTO product_tags (product_id, tag_id) VALUES ('beaded-choker-necklace', 2);
INSERT INTO product_tags (product_id, tag_id) VALUES ('beaded-choker-necklace', 5);
INSERT INTO products (id, category_id, artisan_id, name, description, price, stock, image, available, materials, size, featured, rating, reviews_count) VALUES ('mini-hornbill-carving', 4, 'gabriel-lasah', 'Mini Hornbill Carving', 'A desk-sized hornbill carved from one block of wood, a small keepsake of the Land of the Hornbills.', 38, 40, '/photos/hornbill-carving.jpg', 1, 'Wood, hand-painted finish', '12 cm long', 0, 4.7, 27);
INSERT INTO product_tags (product_id, tag_id) VALUES ('mini-hornbill-carving', 7);
INSERT INTO product_tags (product_id, tag_id) VALUES ('mini-hornbill-carving', 5);
INSERT INTO products (id, category_id, artisan_id, name, description, price, stock, image, available, materials, size, featured, rating, reviews_count) VALUES ('beaded-coaster-set', 1, 'juliana-lah', 'Beaded Coaster Set', 'Four round coasters worked in beadwork patterns, a small way to use heritage crafts every day.', 42, 22, '/photos/beaded-basket.jpg', 1, 'Glass beads, woven base', 'Set of 4, 10 cm each', 0, 4.5, 16);
INSERT INTO product_tags (product_id, tag_id) VALUES ('beaded-coaster-set', 4);
INSERT INTO product_tags (product_id, tag_id) VALUES ('beaded-coaster-set', 6);
INSERT INTO products (id, category_id, artisan_id, name, description, price, stock, image, available, materials, size, featured, rating, reviews_count) VALUES ('mini-sape-keepsake', 5, 'gabriel-lasah', 'Mini Sape Keepsake', 'A small display sape, the boat-shaped lute of the Orang Ulu, made as a gift or shelf decoration.', 55, 16, '/photos/sape-lute.jpg', 1, 'Softwood, nylon strings', '30 cm long', 0, 4.6, 21);
INSERT INTO product_tags (product_id, tag_id) VALUES ('mini-sape-keepsake', 8);
INSERT INTO product_tags (product_id, tag_id) VALUES ('mini-sape-keepsake', 5);
INSERT INTO products (id, category_id, artisan_id, name, description, price, stock, image, available, materials, size, featured, rating, reviews_count) VALUES ('small-heirloom-jar', 6, 'lim-siew-hua', 'Small Heirloom Jar', 'A smaller version of the Borneo heirloom jar, with the same relief pattern around the shoulder.', 120, 10, '/photos/heirloom-jar.jpg', 1, 'Glazed stoneware', '22 cm tall', 0, 4.7, 14);
INSERT INTO product_tags (product_id, tag_id) VALUES ('small-heirloom-jar', 9);
INSERT INTO product_tags (product_id, tag_id) VALUES ('small-heirloom-jar', 6);
INSERT INTO products (id, category_id, artisan_id, name, description, price, stock, image, available, materials, size, featured, rating, reviews_count) VALUES ('horned-mask-small', 7, 'norhayati-abang', 'Horned Mask (Small)', 'A hand-painted wooden mask with curved horns, sized for a bookshelf or a small wall.', 78, 13, '/photos/mask-horned-detail.jpg', 1, 'Wood, natural pigments', '24 cm tall', 0, 4.5, 12);
INSERT INTO product_tags (product_id, tag_id) VALUES ('horned-mask-small', 7);
INSERT INTO product_tags (product_id, tag_id) VALUES ('horned-mask-small', 6);
INSERT INTO users (id, full_name, email, phone, address, city, postcode, state, password_hash, role) VALUES (1, 'Craft Administrator', 'admin@sarawakcraft.example', '0123456789', 'Sarawak Craft HQ, Jalan Satok', 'Kuching', '93400', 'Sarawak', 'pbkdf2$100000$v4Lfpijsl9LR9lZmDFq//g==$zuqwOHt08rBbYTNTL8XvTumxOPLibhGix4krDGyRJ0A=', 'admin');
INSERT INTO users (id, full_name, email, phone, address, city, postcode, state, password_hash, role, created_at) VALUES (2, 'Siti Aminah binti Ali', 'member@sarawakcraft.example', '0128765432', 'Lot 12, Jalan Muara Tuang', 'Kota Samarahan', '94300', 'Sarawak', 'pbkdf2$100000$l/KRIedri/4a609foEhT9g==$dzAmIT86/QovpMaXCpVErZKHjzrS6aYd3aVk1fF7gP4=', 'member', datetime('now', '-80 days'));
INSERT INTO users (id, full_name, email, phone, address, city, postcode, state, password_hash, role, created_at) VALUES (3, 'Jonathan anak Embol', 'jonathan@sarawakcraft.example', '0138881122', 'No 8, Jalan Padungan', 'Kuching', '93100', 'Sarawak', 'pbkdf2$100000$+Y2qcVPgIx/RrDkebZtHLA==$B/hnPB8csmkam9WpbAVRrmi8z9Z6em9ZpD/9elrOl+8=', 'member', datetime('now', '-71 days'));
INSERT INTO users (id, full_name, email, phone, address, city, postcode, state, password_hash, role, created_at) VALUES (4, 'Nurul Huda binti Karim', 'nurul@sarawakcraft.example', '0145551234', '22 Taman Sri Kenyalang', 'Sibu', '96000', 'Sarawak', 'pbkdf2$100000$JXaUf/sqwMmGXjSbOqF/6g==$moD7A3YX8VrLq+KoSkLfy6kCxMy7lAaBvjp5vXk+MwY=', 'member', datetime('now', '-62 days'));
INSERT INTO users (id, full_name, email, phone, address, city, postcode, state, password_hash, role, created_at) VALUES (5, 'Lee Wei Ming', 'weiming@sarawakcraft.example', '0167776655', 'Block C-3, Jalan Bintulu Utara', 'Bintulu', '97000', 'Sarawak', 'pbkdf2$100000$dndoFWwGAtMkTeXR8UZbVg==$ZW57SXn1qs/eYV3B/8og0vsVcLQWrOAii7EczgM9Jl8=', 'member', datetime('now', '-53 days'));
INSERT INTO users (id, full_name, email, phone, address, city, postcode, state, password_hash, role, created_at) VALUES (6, 'Dayang Farah binti Awang', 'farah@sarawakcraft.example', '0119990011', 'No 5, Lorong Pantai Miri', 'Miri', '98000', 'Sarawak', 'pbkdf2$100000$VBtkg4NaJiwXwE3Cx/77rw==$EQxJmsIvltoohCqmTMoHH8LXqnM0znEdXMRCk+I1S0E=', 'member', datetime('now', '-44 days'));
INSERT INTO users (id, full_name, email, phone, address, city, postcode, state, password_hash, role, created_at) VALUES (7, 'Mary Jane anak Ugak', 'maryjane@sarawakcraft.example', '0125553344', 'Rumah Panjang Ugak, Batang Ai', 'Lubok Antu', '95900', 'Sarawak', 'pbkdf2$100000$Nf9v6pC1ZFMgwgzcXHYoYQ==$vmbVJqDZl7sqFK4dgwPD1aj6kw2TqaIspsx6TBP4JWo=', 'member', datetime('now', '-35 days'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (1, 'SC-10000137', 5, 'confirmed', 198, 15, 213, 'express', 'fpx', 'Maybank2u', 'Lee Wei Ming', '0167776655', 'Block C-3, Jalan Bintulu Utara', 'Bintulu', '97000', 'Sarawak', datetime('now', '-25 days', '-14 hours'), datetime('now', '-25 days', '-14 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (1, 'beaded-vest-panel', 'Beaded Vest Panel', 150, 1);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (1, 'beaded-choker-necklace', 'Beaded Choker Necklace', 48, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (1, NULL, 'confirmed', 1, datetime('now', '-25 days', '-14 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (2, 'SC-10000274', 4, 'completed', 95, 8, 103, 'standard', 'cod', '', 'Nurul Huda binti Karim', '0145551234', '22 Taman Sri Kenyalang', 'Sibu', '96000', 'Sarawak', datetime('now', '-29 days', '-12 hours'), datetime('now', '-29 days', '-12 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (2, 'beaded-sun-hat', 'Beaded Sun Hat', 95, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (2, NULL, 'completed', 1, datetime('now', '-29 days', '-12 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (3, 'SC-10000411', 5, 'processing', 231.9, 0, 231.9, 'standard', 'fpx', 'Maybank2u', 'Lee Wei Ming', '0167776655', 'Block C-3, Jalan Bintulu Utara', 'Bintulu', '97000', 'Sarawak', datetime('now', '-5 days', '-9 hours'), datetime('now', '-5 days', '-9 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (3, 'pua-kumbu-table-runner', 'Pua Kumbu Table Runner', 189.9, 1);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (3, 'beaded-coaster-set', 'Beaded Coaster Set', 42, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (3, NULL, 'processing', 1, datetime('now', '-5 days', '-9 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (4, 'SC-10000548', 4, 'completed', 416, 0, 416, 'standard', 'card', '', 'Nurul Huda binti Karim', '0145551234', '22 Taman Sri Kenyalang', 'Sibu', '96000', 'Sarawak', datetime('now', '-47 days', '-9 hours'), datetime('now', '-47 days', '-9 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (4, 'carved-wooden-figures', 'Carved Wooden Figures', 110, 2);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (4, 'indigo-woven-cloth', 'Indigo Woven Cloth', 98, 2);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (4, NULL, 'completed', 1, datetime('now', '-47 days', '-9 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (5, 'SC-10000685', 7, 'completed', 575, 0, 575, 'standard', 'fpx', 'Maybank2u', 'Mary Jane anak Ugak', '0125553344', 'Rumah Panjang Ugak, Batang Ai', 'Lubok Antu', '95900', 'Sarawak', datetime('now', '-15 days', '-0 hours'), datetime('now', '-15 days', '-0 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (5, 'small-heirloom-jar', 'Small Heirloom Jar', 120, 2);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (5, 'pua-kumbu-scarf', 'Sarawak Pua Kumbu Scarf', 120, 2);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (5, 'beaded-sun-hat', 'Beaded Sun Hat', 95, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (5, NULL, 'completed', 1, datetime('now', '-15 days', '-0 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (6, 'SC-10000822', 3, 'cancelled', 120, 8, 128, 'standard', 'cod', '', 'Jonathan anak Embol', '0138881122', 'No 8, Jalan Padungan', 'Kuching', '93100', 'Sarawak', datetime('now', '-20 days', '-12 hours'), datetime('now', '-20 days', '-12 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (6, 'horned-wooden-mask', 'Horned Wooden Mask', 120, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (6, NULL, 'cancelled', 1, datetime('now', '-20 days', '-12 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (7, 'SC-10000959', 3, 'completed', 98, 8, 106, 'standard', 'card', '', 'Jonathan anak Embol', '0138881122', 'No 8, Jalan Padungan', 'Kuching', '93100', 'Sarawak', datetime('now', '-21 days', '-17 hours'), datetime('now', '-21 days', '-17 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (7, 'indigo-woven-cloth', 'Indigo Woven Cloth', 98, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (7, NULL, 'completed', 1, datetime('now', '-21 days', '-17 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (8, 'SC-10001096', 7, 'failed', 194, 0, 194, 'standard', 'fpx', 'Maybank2u', 'Mary Jane anak Ugak', '0125553344', 'Rumah Panjang Ugak, Batang Ai', 'Lubok Antu', '95900', 'Sarawak', datetime('now', '-60 days', '-12 hours'), datetime('now', '-60 days', '-12 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (8, 'mini-sape-keepsake', 'Mini Sape Keepsake', 55, 2);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (8, 'beaded-coaster-set', 'Beaded Coaster Set', 42, 2);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (8, NULL, 'failed', 1, datetime('now', '-60 days', '-12 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (9, 'SC-10001233', 4, 'cancelled', 130, 8, 138, 'standard', 'fpx', 'Maybank2u', 'Nurul Huda binti Karim', '0145551234', '22 Taman Sri Kenyalang', 'Sibu', '96000', 'Sarawak', datetime('now', '-29 days', '-8 hours'), datetime('now', '-29 days', '-8 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (9, 'iban-motif-cloth', 'Iban Motif Cloth', 130, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (9, NULL, 'cancelled', 1, datetime('now', '-29 days', '-8 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (10, 'SC-10001370', 7, 'completed', 499.8, 15, 514.8, 'express', 'card', '', 'Mary Jane anak Ugak', '0125553344', 'Rumah Panjang Ugak, Batang Ai', 'Lubok Antu', '95900', 'Sarawak', datetime('now', '-7 days', '-12 hours'), datetime('now', '-7 days', '-12 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (10, 'pua-kumbu-table-runner', 'Pua Kumbu Table Runner', 189.9, 2);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (10, 'pua-kumbu-scarf', 'Sarawak Pua Kumbu Scarf', 120, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (10, NULL, 'completed', 1, datetime('now', '-7 days', '-12 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (11, 'SC-10001507', 3, 'processing', 411.9, 0, 411.9, 'standard', 'fpx', 'Maybank2u', 'Jonathan anak Embol', '0138881122', 'No 8, Jalan Padungan', 'Kuching', '93100', 'Sarawak', datetime('now', '-53 days', '-15 hours'), datetime('now', '-53 days', '-15 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (11, 'beaded-coaster-set', 'Beaded Coaster Set', 42, 1);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (11, 'borneo-heirloom-jar', 'Borneo Heirloom Jar', 180, 1);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (11, 'pua-kumbu-table-runner', 'Pua Kumbu Table Runner', 189.9, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (11, NULL, 'processing', 1, datetime('now', '-53 days', '-15 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (12, 'SC-10001644', 4, 'completed', 480, 0, 480, 'standard', 'cod', '', 'Nurul Huda binti Karim', '0145551234', '22 Taman Sri Kenyalang', 'Sibu', '96000', 'Sarawak', datetime('now', '-37 days', '-13 hours'), datetime('now', '-37 days', '-13 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (12, 'pua-kumbu-scarf', 'Sarawak Pua Kumbu Scarf', 120, 2);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (12, 'pua-kumbu-wall-hanging', 'Pua Kumbu Wall Hanging', 240, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (12, NULL, 'completed', 1, datetime('now', '-37 days', '-13 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (13, 'SC-10001781', 3, 'completed', 130, 15, 145, 'express', 'fpx', 'Maybank2u', 'Jonathan anak Embol', '0138881122', 'No 8, Jalan Padungan', 'Kuching', '93100', 'Sarawak', datetime('now', '-52 days', '-19 hours'), datetime('now', '-52 days', '-19 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (13, 'iban-beaded-necklace', 'Iban Beaded Necklace', 65, 2);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (13, NULL, 'completed', 1, datetime('now', '-52 days', '-19 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (14, 'SC-10001918', 7, 'completed', 152, 0, 152, 'standard', 'fpx', 'Maybank2u', 'Mary Jane anak Ugak', '0125553344', 'Rumah Panjang Ugak, Batang Ai', 'Lubok Antu', '95900', 'Sarawak', datetime('now', '-47 days', '-15 hours'), datetime('now', '-47 days', '-15 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (14, 'mini-sape-keepsake', 'Mini Sape Keepsake', 55, 2);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (14, 'beaded-coaster-set', 'Beaded Coaster Set', 42, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (14, NULL, 'completed', 1, datetime('now', '-47 days', '-15 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (15, 'SC-10002055', 3, 'completed', 566, 0, 566, 'standard', 'fpx', 'Maybank2u', 'Jonathan anak Embol', '0138881122', 'No 8, Jalan Padungan', 'Kuching', '93100', 'Sarawak', datetime('now', '-38 days', '-9 hours'), datetime('now', '-38 days', '-9 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (15, 'beaded-vest-panel', 'Beaded Vest Panel', 150, 2);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (15, 'carved-wooden-figures', 'Carved Wooden Figures', 110, 1);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (15, 'horned-mask-small', 'Horned Mask (Small)', 78, 2);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (15, NULL, 'completed', 1, datetime('now', '-38 days', '-9 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (16, 'SC-10002192', 6, 'completed', 338, 0, 338, 'standard', 'card', '', 'Dayang Farah binti Awang', '0119990011', 'No 5, Lorong Pantai Miri', 'Miri', '98000', 'Sarawak', datetime('now', '-24 days', '-14 hours'), datetime('now', '-24 days', '-14 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (16, 'iban-motif-cloth', 'Iban Motif Cloth', 130, 2);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (16, 'horned-mask-small', 'Horned Mask (Small)', 78, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (16, NULL, 'completed', 1, datetime('now', '-24 days', '-14 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (17, 'SC-10002329', 4, 'confirmed', 55, 15, 70, 'express', 'fpx', 'Maybank2u', 'Nurul Huda binti Karim', '0145551234', '22 Taman Sri Kenyalang', 'Sibu', '96000', 'Sarawak', datetime('now', '-64 days', '-8 hours'), datetime('now', '-64 days', '-8 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (17, 'mini-sape-keepsake', 'Mini Sape Keepsake', 55, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (17, NULL, 'confirmed', 1, datetime('now', '-64 days', '-8 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (18, 'SC-10002466', 7, 'completed', 260, 0, 260, 'standard', 'card', '', 'Mary Jane anak Ugak', '0125553344', 'Rumah Panjang Ugak, Batang Ai', 'Lubok Antu', '95900', 'Sarawak', datetime('now', '-39 days', '-15 hours'), datetime('now', '-39 days', '-15 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (18, 'iban-motif-cloth', 'Iban Motif Cloth', 130, 2);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (18, NULL, 'completed', 1, datetime('now', '-39 days', '-15 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (19, 'SC-10002603', 5, 'completed', 228, 0, 228, 'standard', 'card', '', 'Lee Wei Ming', '0167776655', 'Block C-3, Jalan Bintulu Utara', 'Bintulu', '97000', 'Sarawak', datetime('now', '-23 days', '-5 hours'), datetime('now', '-23 days', '-5 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (19, 'horned-mask-small', 'Horned Mask (Small)', 78, 1);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (19, 'handmade-sape-lute', 'Handmade Sape Lute', 150, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (19, NULL, 'completed', 1, datetime('now', '-23 days', '-5 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (20, 'SC-10002740', 7, 'completed', 569.9, 0, 569.9, 'standard', 'cod', '', 'Mary Jane anak Ugak', '0125553344', 'Rumah Panjang Ugak, Batang Ai', 'Lubok Antu', '95900', 'Sarawak', datetime('now', '-7 days', '-19 hours'), datetime('now', '-7 days', '-19 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (20, 'iban-motif-cloth', 'Iban Motif Cloth', 130, 2);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (20, 'horned-wooden-mask', 'Horned Wooden Mask', 120, 1);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (20, 'pua-kumbu-table-runner', 'Pua Kumbu Table Runner', 189.9, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (20, NULL, 'completed', 1, datetime('now', '-7 days', '-19 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (21, 'SC-10002877', 6, 'processing', 411, 0, 411, 'standard', 'fpx', 'Maybank2u', 'Dayang Farah binti Awang', '0119990011', 'No 5, Lorong Pantai Miri', 'Miri', '98000', 'Sarawak', datetime('now', '-6 days', '-9 hours'), datetime('now', '-6 days', '-9 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (21, 'iban-beaded-necklace', 'Iban Beaded Necklace', 65, 1);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (21, 'handmade-sape-lute', 'Handmade Sape Lute', 150, 1);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (21, 'indigo-woven-cloth', 'Indigo Woven Cloth', 98, 2);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (21, NULL, 'processing', 1, datetime('now', '-6 days', '-9 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (22, 'SC-10003014', 7, 'completed', 379.8, 0, 379.8, 'standard', 'card', '', 'Mary Jane anak Ugak', '0125553344', 'Rumah Panjang Ugak, Batang Ai', 'Lubok Antu', '95900', 'Sarawak', datetime('now', '-75 days', '-16 hours'), datetime('now', '-75 days', '-16 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (22, 'pua-kumbu-table-runner', 'Pua Kumbu Table Runner', 189.9, 2);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (22, NULL, 'completed', 1, datetime('now', '-75 days', '-16 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (23, 'SC-10003151', 4, 'cancelled', 370, 0, 370, 'standard', 'card', '', 'Nurul Huda binti Karim', '0145551234', '22 Taman Sri Kenyalang', 'Sibu', '96000', 'Sarawak', datetime('now', '-41 days', '-3 hours'), datetime('now', '-41 days', '-3 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (23, 'beaded-sun-hat', 'Beaded Sun Hat', 95, 2);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (23, 'borneo-heirloom-jar', 'Borneo Heirloom Jar', 180, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (23, NULL, 'cancelled', 1, datetime('now', '-41 days', '-3 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (24, 'SC-10003288', 3, 'confirmed', 325.9, 0, 325.9, 'standard', 'cod', '', 'Jonathan anak Embol', '0138881122', 'No 8, Jalan Padungan', 'Kuching', '93100', 'Sarawak', datetime('now', '-32 days', '-18 hours'), datetime('now', '-32 days', '-18 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (24, 'indigo-woven-cloth', 'Indigo Woven Cloth', 98, 1);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (24, 'mini-hornbill-carving', 'Mini Hornbill Carving', 38, 1);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (24, 'pua-kumbu-table-runner', 'Pua Kumbu Table Runner', 189.9, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (24, NULL, 'confirmed', 1, datetime('now', '-32 days', '-18 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (25, 'SC-10003425', 4, 'processing', 170, 15, 185, 'express', 'fpx', 'Maybank2u', 'Nurul Huda binti Karim', '0145551234', '22 Taman Sri Kenyalang', 'Sibu', '96000', 'Sarawak', datetime('now', '-30 days', '-1 hours'), datetime('now', '-30 days', '-1 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (25, 'betenun-woven-textile', 'Betenun Woven Textile', 85, 2);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (25, NULL, 'processing', 1, datetime('now', '-30 days', '-1 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (26, 'SC-10003562', 5, 'failed', 420, 15, 435, 'express', 'card', '', 'Lee Wei Ming', '0167776655', 'Block C-3, Jalan Bintulu Utara', 'Bintulu', '97000', 'Sarawak', datetime('now', '-51 days', '-12 hours'), datetime('now', '-51 days', '-12 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (26, 'pua-kumbu-scarf', 'Sarawak Pua Kumbu Scarf', 120, 1);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (26, 'beaded-vest-panel', 'Beaded Vest Panel', 150, 2);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (26, NULL, 'failed', 1, datetime('now', '-51 days', '-12 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (27, 'SC-10003699', 2, 'confirmed', 76, 8, 84, 'standard', 'card', '', 'Siti Aminah binti Ali', '0128765432', 'Lot 12, Jalan Muara Tuang', 'Kota Samarahan', '94300', 'Sarawak', datetime('now', '-25 days', '-18 hours'), datetime('now', '-25 days', '-18 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (27, 'mini-hornbill-carving', 'Mini Hornbill Carving', 38, 2);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (27, NULL, 'confirmed', 1, datetime('now', '-25 days', '-18 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (28, 'SC-10003836', 4, 'processing', 355, 0, 355, 'standard', 'cod', '', 'Nurul Huda binti Karim', '0145551234', '22 Taman Sri Kenyalang', 'Sibu', '96000', 'Sarawak', datetime('now', '-40 days', '-16 hours'), datetime('now', '-40 days', '-16 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (28, 'iban-motif-cloth', 'Iban Motif Cloth', 130, 2);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (28, 'beaded-sun-hat', 'Beaded Sun Hat', 95, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (28, NULL, 'processing', 1, datetime('now', '-40 days', '-16 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (29, 'SC-10003973', 2, 'processing', 280, 0, 280, 'standard', 'cod', '', 'Siti Aminah binti Ali', '0128765432', 'Lot 12, Jalan Muara Tuang', 'Kota Samarahan', '94300', 'Sarawak', datetime('now', '-4 days', '-11 hours'), datetime('now', '-4 days', '-11 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (29, 'hornbill-wood-carving', 'Hornbill Wooden Carving', 75, 2);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (29, 'iban-beaded-necklace', 'Iban Beaded Necklace', 65, 2);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (29, NULL, 'processing', 1, datetime('now', '-4 days', '-11 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (30, 'SC-10004110', 5, 'completed', 96, 8, 104, 'standard', 'cod', '', 'Lee Wei Ming', '0167776655', 'Block C-3, Jalan Bintulu Utara', 'Bintulu', '97000', 'Sarawak', datetime('now', '-5 days', '-17 hours'), datetime('now', '-5 days', '-17 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (30, 'beaded-choker-necklace', 'Beaded Choker Necklace', 48, 2);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (30, NULL, 'completed', 1, datetime('now', '-5 days', '-17 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (31, 'SC-10004247', 6, 'confirmed', 133, 8, 141, 'standard', 'fpx', 'Maybank2u', 'Dayang Farah binti Awang', '0119990011', 'No 5, Lorong Pantai Miri', 'Miri', '98000', 'Sarawak', datetime('now', '-6 days', '-14 hours'), datetime('now', '-6 days', '-14 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (31, 'mini-hornbill-carving', 'Mini Hornbill Carving', 38, 1);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (31, 'beaded-sun-hat', 'Beaded Sun Hat', 95, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (31, NULL, 'confirmed', 1, datetime('now', '-6 days', '-14 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (32, 'SC-10004384', 7, 'cancelled', 590, 0, 590, 'standard', 'fpx', 'Maybank2u', 'Mary Jane anak Ugak', '0125553344', 'Rumah Panjang Ugak, Batang Ai', 'Lubok Antu', '95900', 'Sarawak', datetime('now', '-43 days', '-15 hours'), datetime('now', '-43 days', '-15 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (32, 'borneo-heirloom-jar', 'Borneo Heirloom Jar', 180, 2);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (32, 'mini-sape-keepsake', 'Mini Sape Keepsake', 55, 2);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (32, 'small-heirloom-jar', 'Small Heirloom Jar', 120, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (32, NULL, 'cancelled', 1, datetime('now', '-43 days', '-15 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (33, 'SC-10004521', 3, 'completed', 435, 0, 435, 'standard', 'cod', '', 'Jonathan anak Embol', '0138881122', 'No 8, Jalan Padungan', 'Kuching', '93100', 'Sarawak', datetime('now', '-16 days', '-17 hours'), datetime('now', '-16 days', '-17 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (33, 'beaded-vest-panel', 'Beaded Vest Panel', 150, 1);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (33, 'hornbill-wood-carving', 'Hornbill Wooden Carving', 75, 2);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (33, 'wooden-mask-set', 'Wooden Mask Set', 135, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (33, NULL, 'completed', 1, datetime('now', '-16 days', '-17 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (34, 'SC-10004658', 3, 'cancelled', 150, 0, 150, 'standard', 'card', '', 'Jonathan anak Embol', '0138881122', 'No 8, Jalan Padungan', 'Kuching', '93100', 'Sarawak', datetime('now', '-63 days', '-5 hours'), datetime('now', '-63 days', '-5 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (34, 'beaded-vest-panel', 'Beaded Vest Panel', 150, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (34, NULL, 'cancelled', 1, datetime('now', '-63 days', '-5 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (35, 'SC-10004795', 4, 'completed', 370, 0, 370, 'standard', 'fpx', 'Maybank2u', 'Nurul Huda binti Karim', '0145551234', '22 Taman Sri Kenyalang', 'Sibu', '96000', 'Sarawak', datetime('now', '-4 days', '-10 hours'), datetime('now', '-4 days', '-10 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (35, 'handmade-sape-lute', 'Handmade Sape Lute', 150, 1);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (35, 'carved-wooden-figures', 'Carved Wooden Figures', 110, 2);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (35, NULL, 'completed', 1, datetime('now', '-4 days', '-10 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (36, 'SC-10004932', 4, 'cancelled', 120, 8, 128, 'standard', 'fpx', 'Maybank2u', 'Nurul Huda binti Karim', '0145551234', '22 Taman Sri Kenyalang', 'Sibu', '96000', 'Sarawak', datetime('now', '-2 days', '-4 hours'), datetime('now', '-2 days', '-4 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (36, 'horned-wooden-mask', 'Horned Wooden Mask', 120, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (36, NULL, 'cancelled', 1, datetime('now', '-2 days', '-4 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (37, 'SC-10005069', 4, 'completed', 85, 8, 93, 'standard', 'fpx', 'Maybank2u', 'Nurul Huda binti Karim', '0145551234', '22 Taman Sri Kenyalang', 'Sibu', '96000', 'Sarawak', datetime('now', '-17 days', '-8 hours'), datetime('now', '-17 days', '-8 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (37, 'betenun-woven-textile', 'Betenun Woven Textile', 85, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (37, NULL, 'completed', 1, datetime('now', '-17 days', '-8 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (38, 'SC-10005206', 6, 'failed', 240, 15, 255, 'express', 'cod', '', 'Dayang Farah binti Awang', '0119990011', 'No 5, Lorong Pantai Miri', 'Miri', '98000', 'Sarawak', datetime('now', '-11 days', '-17 hours'), datetime('now', '-11 days', '-17 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (38, 'pua-kumbu-wall-hanging', 'Pua Kumbu Wall Hanging', 240, 1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (38, NULL, 'failed', 1, datetime('now', '-11 days', '-17 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (39, 'SC-10005343', 5, 'completed', 860, 0, 860, 'standard', 'cod', '', 'Lee Wei Ming', '0167776655', 'Block C-3, Jalan Bintulu Utara', 'Bintulu', '97000', 'Sarawak', datetime('now', '-65 days', '-4 hours'), datetime('now', '-65 days', '-4 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (39, 'pua-kumbu-wall-hanging', 'Pua Kumbu Wall Hanging', 240, 2);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (39, 'carved-wooden-figures', 'Carved Wooden Figures', 110, 1);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (39, 'wooden-mask-set', 'Wooden Mask Set', 135, 2);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (39, NULL, 'completed', 1, datetime('now', '-65 days', '-4 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (40, 'SC-10005480', 2, 'completed', 190, 0, 190, 'standard', 'card', '', 'Siti Aminah binti Ali', '0128765432', 'Lot 12, Jalan Muara Tuang', 'Kota Samarahan', '94300', 'Sarawak', datetime('now', '-62 days', '-12 hours'), datetime('now', '-62 days', '-12 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (40, 'beaded-sun-hat', 'Beaded Sun Hat', 95, 2);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (40, NULL, 'completed', 1, datetime('now', '-62 days', '-12 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (41, 'SC-10005617', 7, 'completed', 417, 0, 417, 'standard', 'fpx', 'Maybank2u', 'Mary Jane anak Ugak', '0125553344', 'Rumah Panjang Ugak, Batang Ai', 'Lubok Antu', '95900', 'Sarawak', datetime('now', '-44 days', '-13 hours'), datetime('now', '-44 days', '-13 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (41, 'betenun-woven-textile', 'Betenun Woven Textile', 85, 1);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (41, 'horned-mask-small', 'Horned Mask (Small)', 78, 2);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (41, 'round-beaded-basket', 'Round Beaded Basket', 88, 2);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (41, NULL, 'completed', 1, datetime('now', '-44 days', '-13 hours'));
INSERT INTO orders (id, number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank, ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, created_at, updated_at) VALUES (42, 'SC-10005754', 3, 'cancelled', 812, 15, 827, 'express', 'fpx', 'Maybank2u', 'Jonathan anak Embol', '0138881122', 'No 8, Jalan Padungan', 'Kuching', '93100', 'Sarawak', datetime('now', '-55 days', '-5 hours'), datetime('now', '-55 days', '-5 hours'));
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (42, 'horned-mask-small', 'Horned Mask (Small)', 78, 2);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (42, 'round-beaded-basket', 'Round Beaded Basket', 88, 2);
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (42, 'pua-kumbu-wall-hanging', 'Pua Kumbu Wall Hanging', 240, 2);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, changed_at) VALUES (42, NULL, 'cancelled', 1, datetime('now', '-55 days', '-5 hours'));
