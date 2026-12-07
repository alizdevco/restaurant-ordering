BEGIN;
INSERT INTO "Category" (id,name,position) VALUES
 ('demo-pizza','پیتزا',1), ('demo-drinks','نوشیدنی',2) ON CONFLICT DO NOTHING;
INSERT INTO "MenuItem" (id,"categoryId",name,withdrawn,position) VALUES
 ('demo-mushroom','demo-pizza','پیتزا قارچ',false,1),
 ('demo-water','demo-drinks','آب معدنی',false,1),
 ('demo-doogh','demo-drinks','دوغ',false,2),
 ('demo-old','demo-pizza','پیتزای فصلی',true,2) ON CONFLICT DO NOTHING;
INSERT INTO "MenuOption" (id,"itemId","sizeName","priceToman","isAvailable",position) VALUES
 ('demo-small','demo-mushroom','کوچک',180000,true,1),
 ('demo-large','demo-mushroom','بزرگ',260000,false,2),
 ('demo-bottle','demo-water',NULL,10000,true,1),
 ('demo-cup','demo-doogh',NULL,30000,false,1),
 ('demo-old-option','demo-old',NULL,200000,true,1) ON CONFLICT DO NOTHING;
COMMIT;
