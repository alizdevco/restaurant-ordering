CREATE TABLE "Category" (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, position INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE "MenuItem" (
  id TEXT PRIMARY KEY, "categoryId" TEXT NOT NULL REFERENCES "Category"(id) ON UPDATE CASCADE,
  name TEXT NOT NULL, description TEXT, "imageUrl" TEXT, withdrawn BOOLEAN NOT NULL DEFAULT false,
  position INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE "MenuOption" (
  id TEXT PRIMARY KEY, "itemId" TEXT NOT NULL REFERENCES "MenuItem"(id) ON UPDATE CASCADE,
  "sizeName" TEXT CHECK (length(trim("sizeName")) > 0),
  "priceToman" INTEGER NOT NULL CHECK ("priceToman" >= 1),
  "isAvailable" BOOLEAN NOT NULL DEFAULT true, position INTEGER NOT NULL DEFAULT 0,
  UNIQUE NULLS NOT DISTINCT ("itemId", "sizeName")
);
CREATE INDEX "MenuItem_categoryId_idx" ON "MenuItem"("categoryId");
CREATE INDEX "MenuOption_itemId_idx" ON "MenuOption"("itemId");
