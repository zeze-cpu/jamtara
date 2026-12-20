-- Create one private workspace for each lawyer account from users.sql.
-- Run after hostinger-users-data.sql. Room passwords are also `pengacara`.
SET NAMES utf8mb4;
START TRANSACTION;

INSERT INTO `lawyer_rooms`
  (`id`, `room_number`, `name`, `division`, `owner_id`, `description`, `room_password_hash`)
VALUES
  ('room-adhytia', 'ADV-ADHYT', 'Ruang Kerja Adhytia', 'Umum', 'usr-adhytia', 'Ruang kerja pribadi Adhytia Pramulya Harahap.', 'b3537e6f7520eda712e2efafeffac0a5:84d9b124cb21081d04bcf1f14be01293b3b326c1f1c7b214fd5d9640128fab76ce79281186f9300978dad5a20aebedbb0e9baba800f04c63bc8d3b9919ed6cfe'),
  ('room-adinda', 'ADV-ADIND', 'Ruang Kerja Adinda', 'Umum', 'usr-adinda', 'Ruang kerja pribadi Adinda Gisca Zahara.', '8e196e0d21828ff4cddf4b5363b7fe2d:f81692674b16b7e13cd7b594c215d96c779652feaba38e11ce189e48dd30d501281d0b81238422443c1eb8d02e50d80ce0a1aa7b79c0f354233f24d579f9a933'),
  ('room-fakhrur', 'ADV-FAKHR', 'Ruang Kerja Fakhrur', 'Umum', 'usr-fakhrur', 'Ruang kerja pribadi Fakhrur Rozzi.', 'ce25409b9d1f47dddc92890fca27c2c9:b784c763c18204ae6aeac3258ea01c72f67018f2bcb2ab04450b787d9036d99e216975aca809c9b28fdd2492dfc59230121d68c2f4df6cf0f14df198508923ca'),
  ('room-kiki-mardianti', 'ADV-KIKI', 'Ruang Kerja Kiki', 'Umum', 'usr-kiki-mardianti', 'Ruang kerja pribadi Kiki Mardianti Harahap.', '96785fd19931ef908df60887ce507137:1500ff81ffafc1d0199ac15d0e1982788732e2a681b7b37a9b8a621a39b94021df591c3f9785645773333730dcdd5babeae3108704a99061d46beccaf4cfb596'),
  ('room-kiky-arisona', 'ADV-KIKY', 'Ruang Kerja Kiky', 'Umum', 'usr-kiky-arisona', 'Ruang kerja pribadi Kiky Arisona.', '4e7a99bbf6901fc7fde0f3ba55b739ff:7ef16f57514e76ebc0fca5b9b25a5e08b183333253824922a5d48066b6018a294b4caa0db3368a57ffb9613e6fda22776fed5b8c845616ef7a4b01e46bfbfcf2'),
  ('room-natasya', 'ADV-NATAS', 'Ruang Kerja Natasya', 'Umum', 'usr-natasya', 'Ruang kerja pribadi Natasya Harahap.', '57e988eb9aeb6d0f5feb675a34242116:5342236b83d7ffabec673d41b64d50beb178e248b487138bc2d6ab55536907d575b648e7655434580365d2cbdb3e71d7bd9b98e0df7f26a6c6a4a671b2d8b456')
ON DUPLICATE KEY UPDATE
  `room_number` = VALUES(`room_number`),
  `name` = VALUES(`name`),
  `division` = VALUES(`division`),
  `owner_id` = VALUES(`owner_id`),
  `description` = VALUES(`description`),
  `room_password_hash` = VALUES(`room_password_hash`);

UPDATE `users` SET `room_id` = 'room-adhytia' WHERE `id` = 'usr-adhytia';
UPDATE `users` SET `room_id` = 'room-adinda' WHERE `id` = 'usr-adinda';
UPDATE `users` SET `room_id` = 'room-fakhrur' WHERE `id` = 'usr-fakhrur';
UPDATE `users` SET `room_id` = 'room-kiki-mardianti' WHERE `id` = 'usr-kiki-mardianti';
UPDATE `users` SET `room_id` = 'room-kiky-arisona' WHERE `id` = 'usr-kiky-arisona';
UPDATE `users` SET `room_id` = 'room-natasya' WHERE `id` = 'usr-natasya';

COMMIT;
