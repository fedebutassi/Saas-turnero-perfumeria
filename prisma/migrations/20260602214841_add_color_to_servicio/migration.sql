-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Servicio" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nombre" TEXT NOT NULL,
    "duracion" INTEGER NOT NULL,
    "costo" REAL,
    "empleoCargo" TEXT,
    "color" TEXT NOT NULL DEFAULT '#8b5cf6'
);
INSERT INTO "new_Servicio" ("costo", "duracion", "empleoCargo", "id", "nombre") SELECT "costo", "duracion", "empleoCargo", "id", "nombre" FROM "Servicio";
DROP TABLE "Servicio";
ALTER TABLE "new_Servicio" RENAME TO "Servicio";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
