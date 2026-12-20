-- Data-only account import for the existing Hostinger `users` table.
-- Usernames use each person's first name; all passwords are `pengacara`.
-- Re-importing updates matching IDs/usernames instead of inserting duplicates.
SET NAMES utf8mb4;
START TRANSACTION;

INSERT INTO `users`
  (`id`, `username`, `name`, `role`, `title`, `nia`, `division`, `room_id`, `password_hash`, `avatar_color`)
VALUES
  ('usr-adhytia', 'adhytia', 'Adhytia Pramulya Harahap, S.H.', 'PENGACARA', 'Advokat', 'Belum diisi', 'Umum', 'room-adhytia', 'e93b72401a45a209bdad6b0479320cc3:bde8d18d4e9a0e3d0c633b0ee816b22d62599740459a029182ec50bb440f198ec1659568501829f53bd0f412f00d8e89ae1532ba36da5fe9b77dcaa56cdcdcce', '#1e3a5f'),
  ('usr-adinda', 'adinda', 'Adinda Gisca Zahara', 'PENGACARA', 'Advokat', 'Belum diisi', 'Umum', 'room-adinda', '717b235bae87a78735cb128e9fcebbb0:03f30bd53b181b8fca0dc3ea0112358c45cd86a4a3fa04e97bebc01f712d9df8fe07c6176664739e6de061fa5503dd70c6548dd8a69b97163ef88952daf7a42b', '#ad6e43'),
  ('usr-fakhrur', 'fakhrur', 'Fakhrur Rozzi, R.S.H.', 'PENGACARA', 'Advokat', 'Belum diisi', 'Umum', 'room-fakhrur', '7607c2228ffb1d3f759b47e2d3f3fbf2:dd1681ac6e9df1f29fd78b8813b6a452d4ca007c62ee5ab7cb5a1d959d4b2b54948e80fd390af5abae3329d37cc584282964972ce23df75eef2a8327352a2b48', '#285e61'),
  ('usr-kepala', 'imran', 'Imran Pasaribu, S.H., M.H.', 'KEPALA_PENGACARA', 'Kepala Pengacara', 'Belum diisi', 'Direksi & Supervisi Firma', NULL, '697b9bf954a77283769026bec0c7b986:eb1046de687aa0d09eef9682f290f16e424ab8cfeb7217bf4f081ff1d094df8e1daa3de0e2d247534aead9808912f95bc86ca4ccf4fd4ca0b38e190e58f556f1', '#b48a3e'),
  ('usr-kiki-mardianti', 'kiki', 'Kiki Mardianti Harahap, S.H.', 'PENGACARA', 'Advokat', 'Belum diisi', 'Umum', 'room-kiki-mardianti', '5cd16e6f5cd6b51dc85dc42daa0bd264:4bb9989159afcd75128c5155211237677810fe79ba738356b42beaf1577edf198458c220765734409b19525e140083532dfe8070a3727f75631e7ba362c5a16f', '#2c5282'),
  ('usr-kiky-arisona', 'kiky', 'Kiky Arisona, S.H.', 'PENGACARA', 'Advokat', 'Belum diisi', 'Umum', 'room-kiky-arisona', '54736682dadc29ce1e2b055309c2405a:d9afa80b742a126e4b7220a1bbf7f5c5a88344e3e4737ffd8d28166cb242ee159233defba9f2be448224a27bb485b9f6b516f2110365411fa18eb1248ae292d6', '#285e61'),
  ('usr-natasya', 'natasya', 'Natasya Harahap', 'PENGACARA', 'Advokat', 'Belum diisi', 'Umum', 'room-natasya', '638e0e0f2ca0153660851fb9165b7b10:b78e87d3677991a05a898491fe85e60ae2037c2266ff6ccf4d9de691eaedba19b1747b50247bf9fa0ee17b7733e815e83e01229da03eaeb681683f7e1ed957db', '#8a567c')
ON DUPLICATE KEY UPDATE
  `username` = VALUES(`username`),
  `name` = VALUES(`name`),
  `role` = VALUES(`role`),
  `title` = VALUES(`title`),
  `nia` = VALUES(`nia`),
  `division` = VALUES(`division`),
  `room_id` = VALUES(`room_id`),
  `password_hash` = VALUES(`password_hash`),
  `avatar_color` = VALUES(`avatar_color`);

COMMIT;
