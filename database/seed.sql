-- =====================================================================
-- GameVault – sample data. Run AFTER schema.sql:
--   psql -U postgres -d gamevault -f database/seed.sql
-- Artwork: official Steam CDN store assets (Minecraft: Wikimedia Commons, CC BY 3.0).
-- Demo passwords: admin -> Admin@123 | all other users -> Password@123
-- =====================================================================
BEGIN;

-- Genres
INSERT INTO genres (genre_name) VALUES ('Action'),('Adventure'),('RPG'),('Strategy'),('Simulation'),('Sports'),('Horror'),('Indie');

-- Users (password_hash holds bcrypt hashes, never plain text)
INSERT INTO users (username, email, password_hash, role, display_name, bio, created_at) VALUES
 ('admin','admin@gamevault.dev','$2b$10$kv6pIyMZ1nQ4avGxKsx8O.RmyBKsZ3o/a5HVk8dKMixXCaY.PVgoS','admin','Vault Keeper','GameVault store administrator.', NOW() - INTERVAL '120 days'),
 ('alex_gamer','alex@example.com','$2b$10$YzfLHtvybN3XXDW1K1pnluu4DClFFjekyZ2W5/CgkbpAtT7IaVboW','user','Alex','Open-world addict and achievement hunter.', NOW() - INTERVAL '90 days'),
 ('maya_plays','maya@example.com','$2b$10$YzfLHtvybN3XXDW1K1pnluu4DClFFjekyZ2W5/CgkbpAtT7IaVboW','user','Maya','Indie games and cozy farming sims all day.', NOW() - INTERVAL '75 days'),
 ('jordan_rpg','jordan@example.com','$2b$10$YzfLHtvybN3XXDW1K1pnluu4DClFFjekyZ2W5/CgkbpAtT7IaVboW','user','Jordan','If it has a skill tree, I am playing it.', NOW() - INTERVAL '60 days'),
 ('sam_speedrun','sam@example.com','$2b$10$YzfLHtvybN3XXDW1K1pnluu4DClFFjekyZ2W5/CgkbpAtT7IaVboW','user','Sam','Soulslike veteran. Git gud.', NOW() - INTERVAL '30 days');

-- Developers & publishers (each name stored exactly once)
INSERT INTO developers (developer_name) VALUES
 ('CD PROJEKT RED'),
 ('FromSoftware'),
 ('Rockstar Games'),
 ('Rockstar North'),
 ('Larian Studios'),
 ('CAPCOM'),
 ('Avalanche Software'),
 ('ConcernedApe'),
 ('Re-Logic'),
 ('Valve'),
 ('Supergiant Games'),
 ('Team Cherry'),
 ('Santa Monica Studio'),
 ('Game Science'),
 ('Unknown Worlds Entertainment'),
 ('id Software'),
 ('Firaxis Games'),
 ('Colossal Order'),
 ('Psyonix'),
 ('Kinetic Games'),
 ('SCS Software'),
 ('Mojang Studios');

INSERT INTO publishers (publisher_name) VALUES
 ('CD PROJEKT RED'),
 ('Bandai Namco Entertainment'),
 ('Rockstar Games'),
 ('Larian Studios'),
 ('CAPCOM'),
 ('Warner Bros. Games'),
 ('ConcernedApe'),
 ('Re-Logic'),
 ('Valve'),
 ('Supergiant Games'),
 ('Team Cherry'),
 ('Activision'),
 ('PlayStation Publishing'),
 ('Game Science'),
 ('Unknown Worlds Entertainment'),
 ('Bethesda Softworks'),
 ('2K'),
 ('Paradox Interactive'),
 ('Epic Games'),
 ('Kinetic Games'),
 ('SCS Software'),
 ('Xbox Game Studios');

-- Games, genres, screenshots and system requirements
INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'Cyberpunk 2077', 'An open-world action RPG set in Night City, a neon megalopolis obsessed with power and body modification. Play as V, a mercenary chasing a one-of-a-kind implant that holds the key to immortality.', d.developer_id, p.publisher_id, '2020-12-09', 59.99, 50, 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/1091500/library_600x900_2x.jpg', 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/1091500/library_hero.jpg', true
FROM developers d, publishers p WHERE d.developer_name = 'CD PROJEKT RED' AND p.publisher_name = 'CD PROJEKT RED';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'Cyberpunk 2077' AND ge.genre_name IN ('RPG', 'Action');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1091500/ss_2f649b68d579bf87011487d29bc4ccbfdd97d34f.1920x1080.jpg', 0), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1091500/900f9bda156599fcd235f08ffb64667f9baa1afe/ss_900f9bda156599fcd235f08ffb64667f9baa1afe.1920x1080.jpg', 1), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1091500/f678ed77c2fe7060ac9c64e32e1472e3ec3ab7dc/ss_f678ed77c2fe7060ac9c64e32e1472e3ec3ab7dc.1920x1080.jpg', 2), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1091500/0ed9487e305983d60646ba163a3d8970efb6b347/ss_0ed9487e305983d60646ba163a3d8970efb6b347.1920x1080.jpg', 3)) AS v(url, ord) WHERE g.title = 'Cyberpunk 2077';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', '64-bit Windows 10', 'Core i7-6700 or Ryzen 5 1600', '12 GB RAM', 'GeForce GTX 1060 6GB or Radeon RX 580 8GB or Arc A380', '70 GB available space' FROM games WHERE title = 'Cyberpunk 2077';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'recommended', '64-bit Windows 10', 'Core i7-12700 or Ryzen 7 7800X3D', '16 GB RAM', 'GeForce RTX 2060 SUPER or Radeon RX 5700 XT or Arc A770', '70 GB available space' FROM games WHERE title = 'Cyberpunk 2077';

INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'Elden Ring', 'Rise, Tarnished, and journey through the Lands Between. A vast fantasy world of open fields, sprawling dungeons and punishing bosses, with worldbuilding by George R. R. Martin.', d.developer_id, p.publisher_id, '2022-02-24', 59.99, 0, 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/1245620/library_600x900_2x.jpg', 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/1245620/library_hero.jpg', true
FROM developers d, publishers p WHERE d.developer_name = 'FromSoftware' AND p.publisher_name = 'Bandai Namco Entertainment';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'Elden Ring' AND ge.genre_name IN ('Action', 'RPG');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/ss_943bf6fe62352757d9070c1d33e50b92fe8539f1.1920x1080.jpg', 0), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/ss_dcdac9e4b26ac0ee5248bfd2967d764fd00cdb42.1920x1080.jpg', 1), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/ss_3c41384a24d86dddd58a8f61db77f9dc0bfda8b5.1920x1080.jpg', 2), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/ss_e0316c76f8197405c1312d072b84331dd735d60b.1920x1080.jpg', 3)) AS v(url, ord) WHERE g.title = 'Elden Ring';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', 'Windows 10', 'INTEL CORE I5-8400 or AMD RYZEN 3 3300X', '12 GB RAM', 'NVIDIA GEFORCE GTX 1060 3 GB or AMD RADEON RX 580 4 GB', '60 GB available space' FROM games WHERE title = 'Elden Ring';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'recommended', 'Windows 10/11', 'INTEL CORE I7-8700K or AMD RYZEN 5 3600X', '16 GB RAM', 'NVIDIA GEFORCE GTX 1070 8 GB or AMD RADEON RX VEGA 56 8 GB', '60 GB available space' FROM games WHERE title = 'Elden Ring';

INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'Red Dead Redemption 2', 'America, 1899. Arthur Morgan and the Van der Linde gang are outlaws on the run. An epic tale of honor and loyalty set across a living, breathing frontier.', d.developer_id, p.publisher_id, '2019-12-05', 59.99, 67, 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/1174180/library_600x900_2x.jpg', 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/1174180/library_hero.jpg', true
FROM developers d, publishers p WHERE d.developer_name = 'Rockstar Games' AND p.publisher_name = 'Rockstar Games';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'Red Dead Redemption 2' AND ge.genre_name IN ('Action', 'Adventure');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1174180/ss_66b553f4c209476d3e4ce25fa4714002cc914c4f.1920x1080.jpg', 0), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1174180/ss_bac60bacbf5da8945103648c08d27d5e202444ca.1920x1080.jpg', 1), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1174180/ss_668dafe477743f8b50b818d5bbfcec669e9ba93e.1920x1080.jpg', 2), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1174180/ss_4ce07ae360b166f0f650e9a895a3b4b7bf15e34f.1920x1080.jpg', 3)) AS v(url, ord) WHERE g.title = 'Red Dead Redemption 2';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', 'Windows 10 - 64-bit', 'Intel® Core™ i5-2500K / AMD FX-6300', '8 GB RAM', 'Nvidia GeForce GTX 770 2GB / AMD Radeon R9 280 3GB', '150 GB available space' FROM games WHERE title = 'Red Dead Redemption 2';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'recommended', 'Windows 10 - 64-bit', 'Intel® Core™ i7-4770K / AMD Ryzen 5 1500X', '12 GB RAM', 'Nvidia GeForce GTX 1060 6GB / AMD Radeon RX 480 4GB', '150 GB available space' FROM games WHERE title = 'Red Dead Redemption 2';

INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'Grand Theft Auto V', 'Three very different criminals plot their own chances of survival and success in Los Santos, a sprawling sun-soaked metropolis. Includes access to GTA Online.', d.developer_id, p.publisher_id, '2015-04-13', 29.99, 0, 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/271590/library_600x900_2x.jpg', 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/271590/library_hero.jpg', false
FROM developers d, publishers p WHERE d.developer_name = 'Rockstar North' AND p.publisher_name = 'Rockstar Games';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'Grand Theft Auto V' AND ge.genre_name IN ('Action', 'Adventure');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_32aa18ab3175e3002217862dd5917646d298ab6b.1920x1080.jpg', 0), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_2744f112fa060320d191a50e8b3a92441a648a56.1920x1080.jpg', 1), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_da39c16db175f6973770bae6b91d411251763152.1920x1080.jpg', 2), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_bd5db78286be0a7c6b2c62519099a9e27e6b06f3.1920x1080.jpg', 3)) AS v(url, ord) WHERE g.title = 'Grand Theft Auto V';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', 'Windows 10 64 Bit', 'Intel Core 2 Quad CPU Q6600 @ 2.40GHz (4 CPUs) / AMD Phenom 9850 Quad-Core Processor (4 CPUs) @ 2.5GHz', '4 GB RAM', 'NVIDIA 9800 GT 1GB / AMD HD 4870 1GB (DX 10, 10.1, 11)', '125 GB available space' FROM games WHERE title = 'Grand Theft Auto V';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'recommended', 'Windows 10 64 Bit', 'Intel Core i5 3470 @ 3.2GHz (4 CPUs) / AMD X8 FX-8350 @ 4GHz (8 CPUs)', '8 GB RAM', 'NVIDIA GTX 660 2GB / AMD HD 7870 2GB', '125 GB available space' FROM games WHERE title = 'Grand Theft Auto V';

INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'Baldur''s Gate 3', 'Gather your party and return to the Forgotten Realms in a story-rich, party-based RPG set in the Dungeons & Dragons universe, where every choice shapes your adventure.', d.developer_id, p.publisher_id, '2023-08-03', 59.99, 0, 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/1086940/library_600x900_2x.jpg', 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/1086940/library_hero.jpg', true
FROM developers d, publishers p WHERE d.developer_name = 'Larian Studios' AND p.publisher_name = 'Larian Studios';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'Baldur''s Gate 3' AND ge.genre_name IN ('RPG', 'Strategy', 'Adventure');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1086940/ss_c73bc54415178c07fef85f54ee26621728c77504.1920x1080.jpg', 0), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1086940/ss_73d93bea842b93914d966622104dcb8c0f42972b.1920x1080.jpg', 1), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1086940/ss_cf936d31061b58e98e0c646aee00e6030c410cda.1920x1080.jpg', 2), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1086940/ss_b6a6ee6e046426d08ceea7a4506a1b5f44181543.1920x1080.jpg', 3)) AS v(url, ord) WHERE g.title = 'Baldur''s Gate 3';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', 'Windows 10 64-bit', 'Intel I5 4690 / AMD FX 8350 / Snapdragon X Elite', '8 GB RAM', 'Nvidia GTX 970 / RX 480 / Intel Arc A380 / Qualcomm Adreno X1 (4GB+ of VRAM)', '150 GB available space' FROM games WHERE title = 'Baldur''s Gate 3';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'recommended', 'Windows 10 64-bit', 'Intel i7 8700K / AMD r5 3600', '16 GB RAM', 'Nvidia 2060 Super / RX 5700 XT / Intel Arc A580 (8GB+ of VRAM)', '150 GB available space' FROM games WHERE title = 'Baldur''s Gate 3';

INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'The Witcher 3: Wild Hunt', 'As Geralt of Rivia, a professional monster slayer, search for the child of prophecy across a war-torn open world filled with meaningful choices and consequences.', d.developer_id, p.publisher_id, '2015-05-18', 39.99, 80, 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/292030/library_600x900_2x.jpg', 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/292030/library_hero.jpg', false
FROM developers d, publishers p WHERE d.developer_name = 'CD PROJEKT RED' AND p.publisher_name = 'CD PROJEKT RED';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'The Witcher 3: Wild Hunt' AND ge.genre_name IN ('RPG', 'Adventure');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/292030/f7f564ecedd09b3e503b071a637aeefdedbeedd8/ss_f7f564ecedd09b3e503b071a637aeefdedbeedd8.1920x1080.jpg', 0), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/292030/0a38e4d0d57f15934772dbe09b322d08132d5518/ss_0a38e4d0d57f15934772dbe09b322d08132d5518.1920x1080.jpg', 1), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/292030/19c03c2b997d3a393fc629fd42f55ddb4a3d8dd0/ss_19c03c2b997d3a393fc629fd42f55ddb4a3d8dd0.1920x1080.jpg', 2), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/292030/3a3f430982cc3bccac1633d3ea60a30bf3d1ae9e/ss_3a3f430982cc3bccac1633d3ea60a30bf3d1ae9e.1920x1080.jpg', 3)) AS v(url, ord) WHERE g.title = 'The Witcher 3: Wild Hunt';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', '64-bit Windows 11', 'Core i5-8400 / Ryzen 5 2600', '12 GB RAM', 'GeForce GTX 1660 / Radeon RX 5500 XT 8GB / Arc A580', '60 SSD GB available space' FROM games WHERE title = 'The Witcher 3: Wild Hunt';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'recommended', '64-bit Windows 11', 'Intel Core i7 8700K / AMD Ryzen 5 3600X', '16 GB RAM', 'RTX 2060 Super / AMD Radeon RX 6600 XT / Intel Arc B580', '60 SSD GB available space' FROM games WHERE title = 'The Witcher 3: Wild Hunt';

INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'Resident Evil 4', 'Survival is just the beginning. Agent Leon S. Kennedy is sent to rescue the president''s kidnapped daughter from a rural European village gripped by a terrifying cult.', d.developer_id, p.publisher_id, '2023-03-23', 39.99, 50, 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/2050650/library_600x900_2x.jpg', 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/2050650/library_hero.jpg', false
FROM developers d, publishers p WHERE d.developer_name = 'CAPCOM' AND p.publisher_name = 'CAPCOM';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'Resident Evil 4' AND ge.genre_name IN ('Horror', 'Action');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2050650/ss_59d1b19964cc532213df92c8287b75a0bffeb33c.1920x1080.jpg', 0), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2050650/ss_ab807f8ad9e968a620777caf483cb6020367b9ee.1920x1080.jpg', 1), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2050650/ss_0442f7fb4327d79802c2db8ea8d23d228a28d896.1920x1080.jpg', 2), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2050650/ss_69810f4cd155912fdfdd21da70181df7d454c874.1920x1080.jpg', 3)) AS v(url, ord) WHERE g.title = 'Resident Evil 4';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', 'Windows 10 (64 bit)', 'AMD Ryzen 3 1200 / Intel Core i5-7500', '8 GB RAM', 'AMD Radeon RX 560 with 4GB VRAM / NVIDIA GeForce GTX 1050 Ti with 4GB VRAM', NULL FROM games WHERE title = 'Resident Evil 4';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'recommended', 'Windows 10 (64 bit)/Windows 11 (64 bit)', 'AMD Ryzen 5 3600 / Intel Core i7 8700', '16 GB RAM', 'AMD Radeon RX 5700 / NVIDIA GeForce GTX 1070', NULL FROM games WHERE title = 'Resident Evil 4';

INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'Hogwarts Legacy', 'An immersive open-world action RPG set in the 1800s wizarding world. Attend classes, brew potions, master spells and uncover an ancient secret that threatens the world.', d.developer_id, p.publisher_id, '2023-02-10', 59.99, 85, 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/990080/library_600x900_2x.jpg', 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/990080/library_hero.jpg', false
FROM developers d, publishers p WHERE d.developer_name = 'Avalanche Software' AND p.publisher_name = 'Warner Bros. Games';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'Hogwarts Legacy' AND ge.genre_name IN ('Action', 'Adventure', 'RPG');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/990080/ss_725bf58485beb4aa37a3a69c1e2baa69bf3e4653.1920x1080.jpg', 0), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/990080/ss_df93b5e8a183f7232d68be94ae78920a90de1443.1920x1080.jpg', 1), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/990080/ss_94058497bf0f8fabdde17ee8d59bece609a60663.1920x1080.jpg', 2), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/990080/ss_8e08976236d29b1897769257ac3c64e9264792a5.1920x1080.jpg', 3)) AS v(url, ord) WHERE g.title = 'Hogwarts Legacy';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', '64-bit Windows 10', 'Intel Core i5-6600 (3.3Ghz) or AMD Ryzen 5 1400 (3.2Ghz)', '16 GB RAM', 'NVIDIA GeForce GTX 960 4GB or AMD Radeon RX 470 4GB', '85 GB available space' FROM games WHERE title = 'Hogwarts Legacy';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'recommended', '64-bit Windows 10', 'Intel Core i7-8700 (3.2Ghz) or AMD Ryzen 5 3600 (3.6 Ghz)', '16 GB RAM', 'NVIDIA GeForce 1080 Ti or AMD Radeon RX 5700 XT or INTEL Arc A770', '85 GB available space' FROM games WHERE title = 'Hogwarts Legacy';

INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'Stardew Valley', 'Inherit your grandfather''s old farm plot and turn overgrown fields into a thriving home. Grow crops, raise animals, explore caves and become part of a charming community.', d.developer_id, p.publisher_id, '2016-02-26', 14.99, 0, 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/413150/library_600x900_2x.jpg', 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/413150/library_hero.jpg', false
FROM developers d, publishers p WHERE d.developer_name = 'ConcernedApe' AND p.publisher_name = 'ConcernedApe';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'Stardew Valley' AND ge.genre_name IN ('Simulation', 'Indie', 'RPG');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/413150/ss_b887651a93b0525739049eb4194f633de2df75be.1920x1080.jpg', 0), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/413150/ss_9ac899fe2cda15d48b0549bba77ef8c4a090a71c.1920x1080.jpg', 1), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/413150/ss_4fa0866709ede3753fdf2745349b528d5e8c4054.1920x1080.jpg', 2), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/413150/ss_d836f0a5b0447fb6a2bdb0a6ac5f954949d3c41e.1920x1080.jpg', 3)) AS v(url, ord) WHERE g.title = 'Stardew Valley';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', 'Windows Vista or greater', '2 Ghz', '2 GB RAM', '256 mb video memory, shader model 3.0+', '500 MB available space' FROM games WHERE title = 'Stardew Valley';

INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'Terraria', 'Dig, fight, explore, build! A 2D sandbox adventure where the world is your canvas and the ground itself is your paint, packed with bosses, biomes and crafting.', d.developer_id, p.publisher_id, '2011-05-16', 9.99, 50, 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/105600/library_600x900_2x.jpg', 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/105600/library_hero.jpg', false
FROM developers d, publishers p WHERE d.developer_name = 'Re-Logic' AND p.publisher_name = 'Re-Logic';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'Terraria' AND ge.genre_name IN ('Adventure', 'Indie', 'Action');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/105600/ss_8c03886f214d2108cafca13845533eaa3d87d83f.1920x1080.jpg', 0), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/105600/ss_ae168a00ab08104ba266dc30232654d4b3c919e5.1920x1080.jpg', 1), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/105600/ss_9edd98caaf9357c2f40758f354475a56e356e8b0.1920x1080.jpg', 2), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/105600/ss_75ea9a7e39eb34b40efa1e6dfd2536098dc4734b.1920x1080.jpg', 3)) AS v(url, ord) WHERE g.title = 'Terraria';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', '', '', '', NULL, '' FROM games WHERE title = 'Terraria';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'recommended', '', '', '', NULL, '' FROM games WHERE title = 'Terraria';

INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'Counter-Strike 2', 'The next era of the legendary competitive shooter. Two teams, one objective, and tactical gunplay rebuilt on the Source 2 engine. Free to play.', d.developer_id, p.publisher_id, '2012-08-21', 0.00, 0, 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/730/library_600x900_2x.jpg', 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/730/library_hero.jpg', false
FROM developers d, publishers p WHERE d.developer_name = 'Valve' AND p.publisher_name = 'Valve';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'Counter-Strike 2' AND ge.genre_name IN ('Action');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/730/9c8b8fd6ebb2c84a1c38541369e6c05db7f1fbe0/ss_9c8b8fd6ebb2c84a1c38541369e6c05db7f1fbe0.1920x1080.jpg', 0), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/730/4ef95eed5fcd98c576bf13e024bc6c845b622132/ss_4ef95eed5fcd98c576bf13e024bc6c845b622132.1920x1080.jpg', 1), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/730/ss_13bb35638c0267759276f511ee97064773b37a51.1920x1080.jpg', 2), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/730/ss_0f8cf82d019c614760fd20801f2bb4001da7ea77.1920x1080.jpg', 3)) AS v(url, ord) WHERE g.title = 'Counter-Strike 2';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', 'Windows® 10', '4 hardware CPU threads - Intel® Core™ i5 750 or higher', '8 GB RAM', 'Video card must be 1 GB or more and should be a DirectX 11-compatible with support for Shader Model 5.0', '85 GB available space' FROM games WHERE title = 'Counter-Strike 2';

INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'Hades', 'Defy the god of the dead as you hack and slash your way out of the Underworld in this rogue-like dungeon crawler from the creators of Bastion and Transistor.', d.developer_id, p.publisher_id, '2020-09-17', 24.99, 40, 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/1145360/library_600x900_2x.jpg', 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/1145360/library_hero.jpg', false
FROM developers d, publishers p WHERE d.developer_name = 'Supergiant Games' AND p.publisher_name = 'Supergiant Games';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'Hades' AND ge.genre_name IN ('Action', 'Indie', 'RPG');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1145360/ss_c0fed447426b69981cf1721756acf75369801b31.1920x1080.jpg', 0), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1145360/ss_8a9f0953e8a014bd3df2789c2835cb787cd3764d.1920x1080.jpg', 1), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1145360/ss_68300459a8c3daacb2ec687adcdbf4442fcc4f47.1920x1080.jpg', 2), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1145360/ss_bcb499a0dd001f4101823f99ec5094d2872ba6ee.1920x1080.jpg', 3)) AS v(url, ord) WHERE g.title = 'Hades';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', 'Windows 7 SP1', 'Dual Core 2.4 GHz', '4 GB RAM', '1GB VRAM / DirectX 10+ support', '15 GB available space' FROM games WHERE title = 'Hades';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'recommended', 'Windows 7 SP1', 'Dual Core 3.0 GHz+', '8 GB RAM', '2GB VRAM / DirectX 10+ support', '20 GB available space' FROM games WHERE title = 'Hades';

INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'Hollow Knight', 'Forge your own path through a vast, ruined kingdom of insects and heroes. A classically styled 2D action adventure with hand-drawn art and challenging combat.', d.developer_id, p.publisher_id, '2017-02-24', 14.99, 0, 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/367520/library_600x900_2x.jpg', 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/367520/library_hero.jpg', false
FROM developers d, publishers p WHERE d.developer_name = 'Team Cherry' AND p.publisher_name = 'Team Cherry';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'Hollow Knight' AND ge.genre_name IN ('Action', 'Adventure', 'Indie');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/367520/ss_5384f9f8b96a0b9934b2bc35a4058376211636d2.1920x1080.jpg', 0), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/367520/ss_d5b6edd94e77ba6db31c44d8a3c09d807ab27751.1920x1080.jpg', 1), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/367520/ss_a81e4231cc8d55f58b51a4a938898af46503cae5.1920x1080.jpg', 2), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/367520/ss_62e10cf506d461e11e050457b08aa0e2a1c078d0.1920x1080.jpg', 3)) AS v(url, ord) WHERE g.title = 'Hollow Knight';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', 'Windows 10 version 21H1 (build 19043) or newer', 'Intel Core i3-3240, AMD FX-4300', '4 GB RAM', 'GeForce GTX 560 Ti (1GB), Radeon HD 7750 (1GB)', '9 GB available space' FROM games WHERE title = 'Hollow Knight';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'recommended', 'Windows 10 version 21H1 (build 19043) or newer', 'Intel Core i5-3470', '8 GB RAM', 'GeForce GTX 1050 (2GB), Radeon R9 380 (2GB)', '9 GB available space' FROM games WHERE title = 'Hollow Knight';

INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'Sekiro: Shadows Die Twice', 'Carve your own clever path to vengeance as the one-armed wolf, a disgraced warrior in a brutal late-1500s Sengoku Japan, in this award-winning action adventure.', d.developer_id, p.publisher_id, '2019-03-21', 59.99, 50, 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/814380/library_600x900_2x.jpg', 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/814380/library_hero.jpg', false
FROM developers d, publishers p WHERE d.developer_name = 'FromSoftware' AND p.publisher_name = 'Activision';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'Sekiro: Shadows Die Twice' AND ge.genre_name IN ('Action', 'Adventure');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/814380/ss_0f7b0f8ed9ffc49aba26f9328caa9a1d59ad60f0.1920x1080.jpg', 0), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/814380/ss_2685dd844a2a523b6c7ec207d46a538db6a908cd.1920x1080.jpg', 1), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/814380/ss_15f0e9982621aed44900215ad283811af0779b1d.1920x1080.jpg', 2), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/814380/ss_1e6f5540866a5564d65df915c22fe1e57e336a6f.1920x1080.jpg', 3)) AS v(url, ord) WHERE g.title = 'Sekiro: Shadows Die Twice';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', 'Windows 7 64-bit | Windows 8 64-bit | Windows 10 64-bit', 'Intel Core i3-2100 | AMD FX-6300', '4 GB RAM', 'NVIDIA GeForce GTX 760 | AMD Radeon HD 7950', '25 GB available space' FROM games WHERE title = 'Sekiro: Shadows Die Twice';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'recommended', 'Windows 7 64-bit | Windows 8 64-bit | Windows 10 64-bit', 'Intel Core i5-2500K | AMD Ryzen 5 1400', '8 GB RAM', 'NVIDIA GeForce GTX 970 | AMD Radeon RX 570', '25 GB available space' FROM games WHERE title = 'Sekiro: Shadows Die Twice';

INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'Portal 2', 'The sequel to the puzzle classic. Solve mind-bending test chambers with your portal gun, solo or in a dedicated two-player co-op campaign.', d.developer_id, p.publisher_id, '2011-04-18', 9.99, 90, 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/620/library_600x900_2x.jpg', 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/620/library_hero.jpg', false
FROM developers d, publishers p WHERE d.developer_name = 'Valve' AND p.publisher_name = 'Valve';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'Portal 2' AND ge.genre_name IN ('Adventure', 'Action');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/620/ss_f3f6787d74739d3b2ec8a484b5c994b3d31ef325.1920x1080.jpg', 0), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/620/ss_6a4f5afdaa98402de9cf0b59fed27bab3256a6f4.1920x1080.jpg', 1), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/620/ss_0cdd90fafc160b52d08b303d205f9fd4e83cf164.1920x1080.jpg', 2), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/620/ss_ec35a739b4b33270eb170d9e561c5b016cba50a6.1920x1080.jpg', 3)) AS v(url, ord) WHERE g.title = 'Portal 2';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', 'Windows 7 / Vista / XP', '3.0 GHz P4, Dual Core 2.0 (or higher) or AMD64X2 (or higher)', '2 GB RAM', 'Video card must be 128 MB or more and with support for Pixel Shader 2.0b (ATI Radeon X800 or higher / NVIDIA GeForce 7600 or higher / Intel HD Graphics 2000 or higher).', '8 GB available space' FROM games WHERE title = 'Portal 2';

INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'God of War', 'Kratos lives as a man in the realm of Norse gods and monsters. Together with his son Atreus, he must fight to survive this ruthless land and teach his son to do the same.', d.developer_id, p.publisher_id, '2022-01-14', 49.99, 0, 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/1593500/library_600x900_2x.jpg', 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/1593500/library_hero.jpg', true
FROM developers d, publishers p WHERE d.developer_name = 'Santa Monica Studio' AND p.publisher_name = 'PlayStation Publishing';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'God of War' AND ge.genre_name IN ('Action', 'Adventure');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1593500/ss_6eccc970b5de2943546d93d319be1b5c0618f21b.1920x1080.jpg', 0), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1593500/ss_f1bff24d3967a21d303d95e11ed892e3d9113057.1920x1080.jpg', 1), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1593500/ss_3670ba72c7e3e9c3c3225547ef2c1053504e62b8.1920x1080.jpg', 2), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1593500/ss_93a3ca63aa2cd8c675bbb6430324ee3f2d44b845.1920x1080.jpg', 3)) AS v(url, ord) WHERE g.title = 'God of War';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', 'Windows 10', 'Intel i5-2500k (4 core 3.3 GHz) or AMD Ryzen 3 1200 (4 core 3.1 GHz)', '8 GB RAM', 'NVIDIA GTX 960 (4 GB) or AMD R9 290X (4 GB)', '70 GB available space' FROM games WHERE title = 'God of War';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'recommended', 'Windows 10', 'Intel i5-6600k (4 core 3.5 GHz) or AMD Ryzen 5 2400 G (4 core 3.6 GHz)', '8 GB RAM', 'NVIDIA GTX 1060 (6 GB) or AMD RX 570 (4 GB)', '70 GB available space' FROM games WHERE title = 'God of War';

INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'Black Myth: Wukong', 'An action RPG rooted in Chinese mythology. Become the Destined One and venture into breathtaking landscapes to uncover the hidden truth behind a glorious legend.', d.developer_id, p.publisher_id, '2024-08-19', 59.99, 0, 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/2358720/library_600x900_2x.jpg', 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/2358720/library_hero.jpg', true
FROM developers d, publishers p WHERE d.developer_name = 'Game Science' AND p.publisher_name = 'Game Science';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'Black Myth: Wukong' AND ge.genre_name IN ('Action', 'RPG');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2358720/ss_86c4b7462bba219a0d0b89931a35812b9f188976.1920x1080.jpg', 0), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2358720/ss_d9391ab31a4d15dddf7ba4949bfa44f5d9170580.1920x1080.jpg', 1), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2358720/ss_524a39da392ee83dde091033562bc719d46b5838.1920x1080.jpg', 2), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2358720/ss_968bbc9caceb7d798bd0c393e1e9b4c44ed6d835.1920x1080.jpg', 3)) AS v(url, ord) WHERE g.title = 'Black Myth: Wukong';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', 'Windows 10 64-bit', 'Intel Core i5-8400 / AMD Ryzen 5 1600', '16 GB RAM', 'NVIDIA GeForce GTX 1060 6GB / AMD Radeon RX 580 8GB', '130 GB available space' FROM games WHERE title = 'Black Myth: Wukong';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'recommended', 'Windows 10 64-bit', 'Intel Core i7-9700 / AMD Ryzen 5 5500', '16 GB RAM', 'NVIDIA GeForce RTX 2060 / AMD Radeon RX 5700 XT / INTEL Arc A750', '130 GB available space' FROM games WHERE title = 'Black Myth: Wukong';

INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'Subnautica', 'Descend into the depths of an alien underwater world filled with wonder and peril. Craft equipment, pilot submarines and outsmart wildlife to survive.', d.developer_id, p.publisher_id, '2018-01-23', 29.99, 0, 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/264710/library_600x900_2x.jpg', 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/264710/library_hero.jpg', false
FROM developers d, publishers p WHERE d.developer_name = 'Unknown Worlds Entertainment' AND p.publisher_name = 'Unknown Worlds Entertainment';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'Subnautica' AND ge.genre_name IN ('Adventure', 'Indie', 'Simulation');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/264710/ss_e182b6b20bb797500f9f63c561586d920d44e37c.1920x1080.jpg', 0), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/264710/ss_970a13f246e33e0df26d93baf9f8e975732adb4b.1920x1080.jpg', 1), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/264710/ss_5f2f2ea498cdc632cbffd6cf37c1a09670eb3272.1920x1080.jpg', 2), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/264710/ss_cebc378d2f7bc78978c21db4e3c5e12ccd067349.1920x1080.jpg', 3)) AS v(url, ord) WHERE g.title = 'Subnautica';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', 'Windows Vista SP2 or newer, 64-bit', 'Intel Haswell 2 cores / 4 threads @ 2.5Ghz or equivalent', '4 GB RAM', 'Intel HD 4600 or equivalent - This includes most GPUs scoring greater than 950 points in the 3DMark Fire Strike benchmark', '20 GB available space' FROM games WHERE title = 'Subnautica';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'recommended', 'Windows Vista SP2 or newer, 64-bit', 'Intel Haswell 4 cores / 4 threads @ 3.2Ghz or equivalent', '8 GB RAM', 'Nvidia GTX 550 Ti or equivalent, 2GB VRAM', '20 GB available space' FROM games WHERE title = 'Subnautica';

INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'DOOM Eternal', 'Hell''s armies have invaded Earth. Become the Slayer in an epic single-player campaign to conquer demons across dimensions with blistering, fast-paced combat.', d.developer_id, p.publisher_id, '2020-03-19', 39.99, 75, 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/782330/library_600x900_2x.jpg', 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/782330/library_hero.jpg', false
FROM developers d, publishers p WHERE d.developer_name = 'id Software' AND p.publisher_name = 'Bethesda Softworks';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'DOOM Eternal' AND ge.genre_name IN ('Action', 'Horror');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/782330/ss_4f93a7c5003d49cb32f6c0c6e547452b284580a0.1920x1080.jpg', 0), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/782330/ss_7e6a2148321c8024285e3924903d8897cac95358.1920x1080.jpg', 1), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/782330/ss_af3b43c4be0029b52ceefaf55ebe1918e2cb3471.1920x1080.jpg', 2), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/782330/ss_ebd31ded4723e991446ededa9e65c980f988567d.1920x1080.jpg', 3)) AS v(url, ord) WHERE g.title = 'DOOM Eternal';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', '64-bit Windows 7 / 64-Bit Windows 10', 'Intel Core i5 @ 3.3 GHz or better, or AMD Ryzen 3 @ 3.1 GHz or better', '8 GB RAM', 'NVIDIA GeForce GTX 1050Ti (4GB), GTX 1060 (3GB), GTX 1650 (4GB) or AMD Radeon R9 280(3GB), AMD Radeon R9 290 (4GB), RX 470 (4GB)', '80 GB available space' FROM games WHERE title = 'DOOM Eternal';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'recommended', '64-bit Windows 10', 'Intel Core i7-6700K or better, or AMD Ryzen 7 1800X or better', '8 GB RAM', 'NVIDIA GeForce GTX 1060 (6GB), NVIDIA GeForce 970 (4GB), AMD RX 480 (8GB)', '80 GB available space' FROM games WHERE title = 'DOOM Eternal';

INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'Civilization VI', 'Build an empire to stand the test of time. Expand across the map, advance your culture and compete against history''s greatest leaders in the definitive turn-based strategy game.', d.developer_id, p.publisher_id, '2016-10-20', 59.99, 90, 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/289070/library_600x900_2x.jpg', 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/289070/library_hero.jpg', false
FROM developers d, publishers p WHERE d.developer_name = 'Firaxis Games' AND p.publisher_name = '2K';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'Civilization VI' AND ge.genre_name IN ('Strategy');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/289070/ss_12cc6e1f4084de5bc0f66bfdbe3aaf3e59388b53.1920x1080.jpg', 0), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/289070/ss_6c4a3cfb61f1a9677cf2ac549c2816a4e651f741.1920x1080.jpg', 1), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/289070/ss_b2bf12299c38214fe520af0f724a6349d17ed330.1920x1080.jpg', 2), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/289070/ss_7f598198526afc260d939a98af4d76d95f5349e4.1920x1080.jpg', 3)) AS v(url, ord) WHERE g.title = 'Civilization VI';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', 'Windows 7x64 / Windows 8.1x64 / Windows 10x64', 'Intel Core i3 2.5 Ghz or AMD Phenom II 2.6 Ghz or greater', '4 GB RAM', '1 GB & AMD 5570 or nVidia 450 or Intel Integrated Graphics 530', '17 GB available space' FROM games WHERE title = 'Civilization VI';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'recommended', 'Windows 7x64 / Windows 8.1x64 / Windows 10x64', 'Fourth Generation Intel Core i5 2.5 Ghz or AMD FX8350 4.0 Ghz or greater', '8 GB RAM', '2GB & AMD 7970 or nVidia 770 or greater', '23 GB available space' FROM games WHERE title = 'Civilization VI';

INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'Cities: Skylines', 'A modern take on the classic city simulation. Plan zoning, roads, public services and transport to build the city of your dreams, then watch it grow.', d.developer_id, p.publisher_id, '2015-03-10', 29.99, 85, 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/255710/library_600x900_2x.jpg', 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/255710/library_hero.jpg', false
FROM developers d, publishers p WHERE d.developer_name = 'Colossal Order' AND p.publisher_name = 'Paradox Interactive';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'Cities: Skylines' AND ge.genre_name IN ('Simulation', 'Strategy');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/255710/ss_0754001c88ad4dbfff92faf9a97e8d87cf3f8840.1920x1080.jpg', 0), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/255710/ss_e0f842c9327df9defabf120b6c59e1ba42f54a75.1920x1080.jpg', 1), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/255710/ss_b5a4b72062b8c4ad677b242963e88c2e624cb1f9.1920x1080.jpg', 2), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/255710/ss_39f74526167020dfae4156945f24e7e49d5eedf8.1920x1080.jpg', 3)) AS v(url, ord) WHERE g.title = 'Cities: Skylines';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', 'Windows® 10 Home 64 Bit', 'Intel® Core™ I7 930 | AMD® FX 6350', '8 GB RAM', 'Nvidia® GeForce™ GTS 450 (1 GB) | AMD® R7 250 (2 GB) | Intel Iris Xe G7 (Tiger Lake)', '4 GB available space' FROM games WHERE title = 'Cities: Skylines';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'recommended', 'Windows® 10 Home 64 bit', 'Intel® Core™ I7 2700K | AMD® Ryzen 7 2700X', '16 GB RAM', 'Nvidia® GeForce™ GTX 580 (1.5 GB) | AMD® Radeon™ RX 560 (4 GB)', '4 GB available space' FROM games WHERE title = 'Cities: Skylines';

INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'Rocket League', 'Soccer meets driving in this high-powered hybrid of arcade-style sports and vehicular mayhem. Score goals, perform aerial tricks and climb the competitive ranks. Free to play.', d.developer_id, p.publisher_id, '2015-07-06', 0.00, 0, 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/252950/library_600x900_2x.jpg', 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/252950/library_hero.jpg', false
FROM developers d, publishers p WHERE d.developer_name = 'Psyonix' AND p.publisher_name = 'Epic Games';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'Rocket League' AND ge.genre_name IN ('Sports', 'Action', 'Indie');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/252950/4fa01c320d22f31d78fd9fcb27dbd3bd8871b903/ss_4fa01c320d22f31d78fd9fcb27dbd3bd8871b903.1920x1080.jpg', 0), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/252950/23e7d4fcf10475923be9078e55b449b7fc9792d9/ss_23e7d4fcf10475923be9078e55b449b7fc9792d9.1920x1080.jpg', 1), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/252950/41bd974bde088dc623fae68db333f5b8bb42700e/ss_41bd974bde088dc623fae68db333f5b8bb42700e.1920x1080.jpg', 2), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/252950/c63c0fca3829cc9977efcc7d3402809592c27e16/ss_c63c0fca3829cc9977efcc7d3402809592c27e16.1920x1080.jpg', 3)) AS v(url, ord) WHERE g.title = 'Rocket League';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', 'Windows 7 (64 bit) or Newer (64 bit) Windows OS', '2.5 GHz Dual core', '4 GB RAM', 'NVIDIA GeForce 760, AMD Radeon R7 270X, or better', '20 GB available space' FROM games WHERE title = 'Rocket League';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'recommended', 'Windows 7 (64 bit) or Newer (64 bit) Windows OS', '3.0+ GHz Quad core', '8 GB RAM', 'NVIDIA GeForce GTX 1060, AMD Radeon RX 470, or better', '20 GB available space' FROM games WHERE title = 'Rocket League';

INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'Phasmophobia', 'A 4-player online co-op psychological horror game. Use ghost-hunting equipment to gather evidence of paranormal activity in haunted locations.', d.developer_id, p.publisher_id, '2020-09-18', 19.99, 0, 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/739630/library_600x900_2x.jpg', 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/739630/library_hero.jpg', false
FROM developers d, publishers p WHERE d.developer_name = 'Kinetic Games' AND p.publisher_name = 'Kinetic Games';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'Phasmophobia' AND ge.genre_name IN ('Horror', 'Indie');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/739630/ec30a770064ea10c2bcfb1b3002a3dbd086be516/ss_ec30a770064ea10c2bcfb1b3002a3dbd086be516.1920x1080.jpg', 0), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/739630/e9b67c7a3744a36cd5cc29adc13c6caaa4172e26/ss_e9b67c7a3744a36cd5cc29adc13c6caaa4172e26.1920x1080.jpg', 1), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/739630/1ec54d1d45005e5ddd8360b05e5bbdea3a9090f2/ss_1ec54d1d45005e5ddd8360b05e5bbdea3a9090f2.1920x1080.jpg', 2), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/739630/71f1c151812f056bdbf1aa0c0d5779bb12f31a2a/ss_71f1c151812f056bdbf1aa0c0d5779bb12f31a2a.1920x1080.jpg', 3)) AS v(url, ord) WHERE g.title = 'Phasmophobia';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', 'Windows 10 64Bit', 'Intel Core i5-4590 / AMD Ryzen 5 2600', '8 GB RAM', 'NVIDIA GTX 970 / AMD Radeon R9 390', '21 GB available space' FROM games WHERE title = 'Phasmophobia';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'recommended', 'Windows 10 64Bit', 'Intel Core i5-10600 / AMD Ryzen 5 3600', '8 GB RAM', 'NVIDIA RTX 2060 / AMD Radeon RX 5700', '21 GB available space' FROM games WHERE title = 'Phasmophobia';

INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'Euro Truck Simulator 2', 'Travel across Europe as king of the road, a trucker who delivers important cargo across impressive distances in dozens of real cities.', d.developer_id, p.publisher_id, '2012-10-12', 19.99, 75, 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/227300/library_600x900_2x.jpg', 'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/227300/library_hero.jpg', false
FROM developers d, publishers p WHERE d.developer_name = 'SCS Software' AND p.publisher_name = 'SCS Software';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'Euro Truck Simulator 2' AND ge.genre_name IN ('Simulation', 'Indie');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/227300/e040f74641ac21f15e3ec7c2415fc8b4de0b6bf9/ss_e040f74641ac21f15e3ec7c2415fc8b4de0b6bf9.1920x1080.jpg', 0), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/227300/edbff61a062a49d1d97269e53b8afbffde05bb24/ss_edbff61a062a49d1d97269e53b8afbffde05bb24.1920x1080.jpg', 1), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/227300/c610d985eb21cc22c26507b53cd843cfa0b3a00d/ss_c610d985eb21cc22c26507b53cd843cfa0b3a00d.1920x1080.jpg', 2), ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/227300/a944c7f801629bfa0cfb91fa7b23b4ff95e11753/ss_a944c7f801629bfa0cfb91fa7b23b4ff95e11753.1920x1080.jpg', 3)) AS v(url, ord) WHERE g.title = 'Euro Truck Simulator 2';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', 'Windows 10 64-bit', 'Intel Core i5-6400 or AMD Ryzen 3 1200 or similar', '8 GB RAM', 'NVIDIA GeForce GTX 660 or AMD Radeon RX 460 or Intel HD 630 (2GB VRAM)', '25 GB available space (Euro Truck Simulator 2 base game)' FROM games WHERE title = 'Euro Truck Simulator 2';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'recommended', 'Windows 10 64-bit', 'Intel Core i5-9600 or AMD Ryzen 5 3600 or similar', '12 GB RAM', 'NVIDIA GeForce GTX 1660 or AMD Radeon RX 590 (2GB VRAM)', '25 GB available space (Euro Truck Simulator 2 base game)' FROM games WHERE title = 'Euro Truck Simulator 2';

-- Minecraft is not sold on Steam, so its artwork comes from Wikimedia Commons
-- (official Mojang screenshots and art, licensed CC BY 3.0).
INSERT INTO games (title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured)
SELECT 'Minecraft', 'Explore infinite worlds made of blocks and build anything you can imagine. Mine resources, craft tools, fend off monsters at night, and play solo in Survival and Creative modes or together with friends.', d.developer_id, p.publisher_id, '2011-11-18', 29.99, 0, 'https://upload.wikimedia.org/wikipedia/commons/f/f4/Caves_%26_Cliffs_II_-_Alex_%26_Steve_I.png', 'https://upload.wikimedia.org/wikipedia/commons/c/ca/Minecraft_-_Taiga.jpg', false
FROM developers d, publishers p WHERE d.developer_name = 'Mojang Studios' AND p.publisher_name = 'Xbox Game Studios';
INSERT INTO game_genres (game_id, genre_id) SELECT g.game_id, ge.genre_id FROM games g, genres ge WHERE g.title = 'Minecraft' AND ge.genre_name IN ('Adventure', 'Simulation');
INSERT INTO game_screenshots (game_id, image_url, sort_order) SELECT g.game_id, v.url, v.ord FROM games g, (VALUES ('https://upload.wikimedia.org/wikipedia/commons/thumb/b/b3/Screenshot_of_a_player_mining_for_diamonds_in_Minecraft.png/1280px-Screenshot_of_a_player_mining_for_diamonds_in_Minecraft.png', 0), ('https://upload.wikimedia.org/wikipedia/commons/thumb/3/37/Minecraft_-_Jungle.jpg/1280px-Minecraft_-_Jungle.jpg', 1), ('https://upload.wikimedia.org/wikipedia/commons/thumb/0/02/Minecraft_-_Deep_Dark.png/1280px-Minecraft_-_Deep_Dark.png', 2), ('https://upload.wikimedia.org/wikipedia/commons/thumb/b/b2/Minecraft_-_End_city.jpg/1280px-Minecraft_-_End_city.jpg', 3)) AS v(url, ord) WHERE g.title = 'Minecraft';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'minimum', 'Windows 10 / 11 (64-bit)', 'Intel Core i3-3210 or AMD A8-7600 APU', '4 GB RAM', 'Intel HD Graphics 4000 or AMD Radeon R5 series (OpenGL 4.4)', '1 GB available space' FROM games WHERE title = 'Minecraft';
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) SELECT game_id, 'recommended', 'Windows 10 / 11 (64-bit)', 'Intel Core i5-4690 or AMD A10-7800', '8 GB RAM', 'NVIDIA GeForce 700 series or AMD Radeon Rx 200 series (OpenGL 4.5)', '4 GB available space (SSD recommended)' FROM games WHERE title = 'Minecraft';

-- Sample orders. Each statement creates the order, its order_items and the matching
-- user_library rows – the same steps the checkout transaction performs in the API.
WITH new_order AS (
  INSERT INTO orders (user_id, total_amount, order_status, created_at)
  SELECT u.user_id, (SELECT SUM(ROUND(price * (100 - discount_percentage) / 100.0, 2)) FROM games WHERE title IN ('Cyberpunk 2077', 'The Witcher 3: Wild Hunt')), 'completed', NOW() - INTERVAL '58 days'
  FROM users u WHERE u.username = 'alex_gamer' RETURNING order_id, user_id, created_at
), items AS (
  INSERT INTO order_items (order_id, game_id, purchase_price)
  SELECT o.order_id, g.game_id, ROUND(g.price * (100 - g.discount_percentage) / 100.0, 2) FROM new_order o, games g WHERE g.title IN ('Cyberpunk 2077', 'The Witcher 3: Wild Hunt') RETURNING order_id, game_id
)
INSERT INTO user_library (user_id, game_id, order_id, purchase_date)
SELECT o.user_id, i.game_id, o.order_id, o.created_at FROM items i JOIN new_order o ON o.order_id = i.order_id;

WITH new_order AS (
  INSERT INTO orders (user_id, total_amount, order_status, created_at)
  SELECT u.user_id, (SELECT SUM(ROUND(price * (100 - discount_percentage) / 100.0, 2)) FROM games WHERE title IN ('Red Dead Redemption 2')), 'completed', NOW() - INTERVAL '41 days'
  FROM users u WHERE u.username = 'alex_gamer' RETURNING order_id, user_id, created_at
), items AS (
  INSERT INTO order_items (order_id, game_id, purchase_price)
  SELECT o.order_id, g.game_id, ROUND(g.price * (100 - g.discount_percentage) / 100.0, 2) FROM new_order o, games g WHERE g.title IN ('Red Dead Redemption 2') RETURNING order_id, game_id
)
INSERT INTO user_library (user_id, game_id, order_id, purchase_date)
SELECT o.user_id, i.game_id, o.order_id, o.created_at FROM items i JOIN new_order o ON o.order_id = i.order_id;

WITH new_order AS (
  INSERT INTO orders (user_id, total_amount, order_status, created_at)
  SELECT u.user_id, (SELECT SUM(ROUND(price * (100 - discount_percentage) / 100.0, 2)) FROM games WHERE title IN ('Elden Ring', 'Hades')), 'completed', NOW() - INTERVAL '12 days'
  FROM users u WHERE u.username = 'alex_gamer' RETURNING order_id, user_id, created_at
), items AS (
  INSERT INTO order_items (order_id, game_id, purchase_price)
  SELECT o.order_id, g.game_id, ROUND(g.price * (100 - g.discount_percentage) / 100.0, 2) FROM new_order o, games g WHERE g.title IN ('Elden Ring', 'Hades') RETURNING order_id, game_id
)
INSERT INTO user_library (user_id, game_id, order_id, purchase_date)
SELECT o.user_id, i.game_id, o.order_id, o.created_at FROM items i JOIN new_order o ON o.order_id = i.order_id;

WITH new_order AS (
  INSERT INTO orders (user_id, total_amount, order_status, created_at)
  SELECT u.user_id, (SELECT SUM(ROUND(price * (100 - discount_percentage) / 100.0, 2)) FROM games WHERE title IN ('Stardew Valley', 'Terraria', 'Hollow Knight')), 'completed', NOW() - INTERVAL '50 days'
  FROM users u WHERE u.username = 'maya_plays' RETURNING order_id, user_id, created_at
), items AS (
  INSERT INTO order_items (order_id, game_id, purchase_price)
  SELECT o.order_id, g.game_id, ROUND(g.price * (100 - g.discount_percentage) / 100.0, 2) FROM new_order o, games g WHERE g.title IN ('Stardew Valley', 'Terraria', 'Hollow Knight') RETURNING order_id, game_id
)
INSERT INTO user_library (user_id, game_id, order_id, purchase_date)
SELECT o.user_id, i.game_id, o.order_id, o.created_at FROM items i JOIN new_order o ON o.order_id = i.order_id;

WITH new_order AS (
  INSERT INTO orders (user_id, total_amount, order_status, created_at)
  SELECT u.user_id, (SELECT SUM(ROUND(price * (100 - discount_percentage) / 100.0, 2)) FROM games WHERE title IN ('Subnautica', 'Phasmophobia')), 'completed', NOW() - INTERVAL '20 days'
  FROM users u WHERE u.username = 'maya_plays' RETURNING order_id, user_id, created_at
), items AS (
  INSERT INTO order_items (order_id, game_id, purchase_price)
  SELECT o.order_id, g.game_id, ROUND(g.price * (100 - g.discount_percentage) / 100.0, 2) FROM new_order o, games g WHERE g.title IN ('Subnautica', 'Phasmophobia') RETURNING order_id, game_id
)
INSERT INTO user_library (user_id, game_id, order_id, purchase_date)
SELECT o.user_id, i.game_id, o.order_id, o.created_at FROM items i JOIN new_order o ON o.order_id = i.order_id;

WITH new_order AS (
  INSERT INTO orders (user_id, total_amount, order_status, created_at)
  SELECT u.user_id, (SELECT SUM(ROUND(price * (100 - discount_percentage) / 100.0, 2)) FROM games WHERE title IN ('Baldur''s Gate 3', 'Hogwarts Legacy')), 'completed', NOW() - INTERVAL '44 days'
  FROM users u WHERE u.username = 'jordan_rpg' RETURNING order_id, user_id, created_at
), items AS (
  INSERT INTO order_items (order_id, game_id, purchase_price)
  SELECT o.order_id, g.game_id, ROUND(g.price * (100 - g.discount_percentage) / 100.0, 2) FROM new_order o, games g WHERE g.title IN ('Baldur''s Gate 3', 'Hogwarts Legacy') RETURNING order_id, game_id
)
INSERT INTO user_library (user_id, game_id, order_id, purchase_date)
SELECT o.user_id, i.game_id, o.order_id, o.created_at FROM items i JOIN new_order o ON o.order_id = i.order_id;

WITH new_order AS (
  INSERT INTO orders (user_id, total_amount, order_status, created_at)
  SELECT u.user_id, (SELECT SUM(ROUND(price * (100 - discount_percentage) / 100.0, 2)) FROM games WHERE title IN ('Civilization VI', 'Cyberpunk 2077')), 'completed', NOW() - INTERVAL '9 days'
  FROM users u WHERE u.username = 'jordan_rpg' RETURNING order_id, user_id, created_at
), items AS (
  INSERT INTO order_items (order_id, game_id, purchase_price)
  SELECT o.order_id, g.game_id, ROUND(g.price * (100 - g.discount_percentage) / 100.0, 2) FROM new_order o, games g WHERE g.title IN ('Civilization VI', 'Cyberpunk 2077') RETURNING order_id, game_id
)
INSERT INTO user_library (user_id, game_id, order_id, purchase_date)
SELECT o.user_id, i.game_id, o.order_id, o.created_at FROM items i JOIN new_order o ON o.order_id = i.order_id;

WITH new_order AS (
  INSERT INTO orders (user_id, total_amount, order_status, created_at)
  SELECT u.user_id, (SELECT SUM(ROUND(price * (100 - discount_percentage) / 100.0, 2)) FROM games WHERE title IN ('Sekiro: Shadows Die Twice', 'Elden Ring', 'Black Myth: Wukong')), 'completed', NOW() - INTERVAL '27 days'
  FROM users u WHERE u.username = 'sam_speedrun' RETURNING order_id, user_id, created_at
), items AS (
  INSERT INTO order_items (order_id, game_id, purchase_price)
  SELECT o.order_id, g.game_id, ROUND(g.price * (100 - g.discount_percentage) / 100.0, 2) FROM new_order o, games g WHERE g.title IN ('Sekiro: Shadows Die Twice', 'Elden Ring', 'Black Myth: Wukong') RETURNING order_id, game_id
)
INSERT INTO user_library (user_id, game_id, order_id, purchase_date)
SELECT o.user_id, i.game_id, o.order_id, o.created_at FROM items i JOIN new_order o ON o.order_id = i.order_id;

WITH new_order AS (
  INSERT INTO orders (user_id, total_amount, order_status, created_at)
  SELECT u.user_id, (SELECT SUM(ROUND(price * (100 - discount_percentage) / 100.0, 2)) FROM games WHERE title IN ('DOOM Eternal', 'Hollow Knight')), 'completed', NOW() - INTERVAL '3 days'
  FROM users u WHERE u.username = 'sam_speedrun' RETURNING order_id, user_id, created_at
), items AS (
  INSERT INTO order_items (order_id, game_id, purchase_price)
  SELECT o.order_id, g.game_id, ROUND(g.price * (100 - g.discount_percentage) / 100.0, 2) FROM new_order o, games g WHERE g.title IN ('DOOM Eternal', 'Hollow Knight') RETURNING order_id, game_id
)
INSERT INTO user_library (user_id, game_id, order_id, purchase_date)
SELECT o.user_id, i.game_id, o.order_id, o.created_at FROM items i JOIN new_order o ON o.order_id = i.order_id;

-- Reviews (only from users who own the game – the API enforces the same rule)
INSERT INTO reviews (user_id, game_id, rating, review_text, created_at, updated_at)
SELECT u.user_id, g.game_id, v.rating, v.txt, NOW() - (v.d || ' days')::INTERVAL, NOW() - (v.d || ' days')::INTERVAL
FROM (VALUES
 ('alex_gamer', 'Cyberpunk 2077', 5, 'After all the patches this is a masterpiece. Night City is the most detailed open world I have ever explored.', 2),
 ('jordan_rpg', 'Cyberpunk 2077', 4, 'Fantastic story and characters. A few bugs remain but nothing game-breaking.', 3),
 ('alex_gamer', 'The Witcher 3: Wild Hunt', 5, 'Still the gold standard for side quests. The Bloody Baron questline alone is worth the price.', 4),
 ('alex_gamer', 'Red Dead Redemption 2', 5, 'Slow burn, but Arthur Morgan''s story stuck with me for weeks.', 5),
 ('alex_gamer', 'Elden Ring', 5, 'Every corner hides something new. Brutal but fair.', 6),
 ('sam_speedrun', 'Elden Ring', 4, 'Incredible bosses. Performance on PC could be smoother.', 7),
 ('maya_plays', 'Stardew Valley', 5, 'The coziest game ever made. I lost 200 hours and regret nothing.', 8),
 ('maya_plays', 'Hollow Knight', 4, 'Gorgeous art and music. Some sections are seriously hard.', 9),
 ('sam_speedrun', 'Hollow Knight', 5, 'Tight controls and amazing bosses. Perfect for speedrunning.', 10),
 ('maya_plays', 'Phasmophobia', 4, 'Terrifying with friends. Needs more maps though.', 11),
 ('jordan_rpg', 'Baldur''s Gate 3', 5, 'The best CRPG ever made. Insane amount of choice and reactivity.', 12),
 ('jordan_rpg', 'Hogwarts Legacy', 3, 'Beautiful castle, but the open world gets repetitive.', 13),
 ('sam_speedrun', 'Sekiro: Shadows Die Twice', 5, 'Parry system is pure perfection. Hardest and most rewarding FromSoftware game.', 14),
 ('sam_speedrun', 'Black Myth: Wukong', 4, 'Stunning visuals and boss design. Some invisible walls in levels.', 15),
 ('sam_speedrun', 'DOOM Eternal', 5, 'Rip and tear at 144 fps. Pure adrenaline.', 16),
 ('alex_gamer', 'Hades', 5, 'Every run feels different and the story keeps pulling you back.', 17)
) AS v(username, title, rating, txt, d)
JOIN users u ON u.username = v.username JOIN games g ON g.title = v.title;

-- Wishlist entries
INSERT INTO wishlist (user_id, game_id)
SELECT u.user_id, g.game_id FROM (VALUES ('alex_gamer', 'Baldur''s Gate 3'), ('alex_gamer', 'God of War'), ('alex_gamer', 'Black Myth: Wukong'), ('maya_plays', 'Cities: Skylines'), ('maya_plays', 'Hades'), ('jordan_rpg', 'Elden Ring'), ('jordan_rpg', 'The Witcher 3: Wild Hunt'), ('sam_speedrun', 'Resident Evil 4'), ('sam_speedrun', 'Portal 2')) AS v(username, title)
JOIN users u ON u.username = v.username JOIN games g ON g.title = v.title;

-- Cart items
INSERT INTO cart_items (user_id, game_id)
SELECT u.user_id, g.game_id FROM (VALUES ('alex_gamer', 'God of War'), ('maya_plays', 'Cities: Skylines')) AS v(username, title)
JOIN users u ON u.username = v.username JOIN games g ON g.title = v.title;

COMMIT;
