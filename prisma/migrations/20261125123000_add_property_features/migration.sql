CREATE TYPE "BathroomType" AS ENUM ('shared', 'separate');
CREATE TYPE "BalconyType" AS ENUM ('none', 'balcony', 'loggia');
CREATE TYPE "RenovationType" AS ENUM ('none', 'cosmetic', 'euro', 'designer');

ALTER TABLE "Property"
ADD COLUMN "bathroom" "BathroomType",
ADD COLUMN "floor" INTEGER,
ADD COLUMN "totalFloors" INTEGER,
ADD COLUMN "balcony" "BalconyType",
ADD COLUMN "renovation" "RenovationType",
ADD COLUMN "builtYear" INTEGER,
ADD COLUMN "hasParking" BOOLEAN,
ADD COLUMN "hasElevator" BOOLEAN,
ADD COLUMN "isFurnished" BOOLEAN,
ADD COLUMN "petsAllowed" BOOLEAN;
