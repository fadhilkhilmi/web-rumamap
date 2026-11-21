import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { Prisma, PrismaClient } from "@prisma/client";
import { demoApplications } from "../src/data/applications.js";
import { demoProperties } from "../src/data/properties.js";
import { demoUsers } from "../src/data/users.js";
import { INITIAL_FAVORITES } from "../src/data/favorites.js";

const prisma = new PrismaClient();
const dryRun = process.argv.includes("--dry-run");

const DEMO_PROFILE_IDS = {
  "USR-1024": "3f24d1c2-48f4-4f3e-9e44-4c94d1379a01",
  "USR-1023": "3f24d1c2-48f4-4f3e-9e44-4c94d1379a02",
  "USR-1022": "3f24d1c2-48f4-4f3e-9e44-4c94d1379a03",
  "USR-1018": "3f24d1c2-48f4-4f3e-9e44-4c94d1379a04",
  "USR-1015": "3f24d1c2-48f4-4f3e-9e44-4c94d1379a05",
  "USR-1012": "3f24d1c2-48f4-4f3e-9e44-4c94d1379a06",
  "USR-1008": "3f24d1c2-48f4-4f3e-9e44-4c94d1379a07",
  "USR-1001": "3f24d1c2-48f4-4f3e-9e44-4c94d1379a08",
};

const CATEGORY_IDS = {
  Rumah: "rumah",
  Apartemen: "apartemen",
  Villa: "villa",
  Townhouse: "townhouse",
};

const MONTHS = {
  Jan: 0,
  Feb: 1,
  Mar: 2,
  Apr: 3,
  Mei: 4,
  Jun: 5,
  Jul: 6,
  Agu: 7,
  Sep: 8,
  Okt: 9,
  Nov: 10,
  Des: 11,
};
const VERIFICATION_STATUSES = new Set(["PENDING", "APPROVED", "REJECTED"]);
const AVAILABILITY_STATUSES = new Set(["AVAILABLE", "RESERVED", "SOLD"]);
const APPLICATION_TYPES = new Set(["VISIT", "PURCHASE_INTEREST"]);
const APPLICATION_STATUSES = new Set([
  "PENDING",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
]);

function parseDemoDate(value) {
  const match = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(value);
  const month = match ? MONTHS[match[2]] : undefined;

  if (!match || month === undefined) {
    throw new Error(`Tanggal demo tidak valid: ${value}`);
  }

  return new Date(Date.UTC(Number(match[3]), month, Number(match[1])));
}

function validateSeedData() {
  if (demoProperties.length < 8 || demoApplications.length < 7) {
    throw new Error("Seed dibatalkan: fixture harus memuat minimal 8 properti dan 7 pengajuan.");
  }

  const usersById = new Map(demoUsers.map((user) => [user.id, user]));
  const propertyIds = new Set(demoProperties.map((property) => property.id));

  if (
    Object.keys(DEMO_PROFILE_IDS).length !== demoUsers.length ||
    demoUsers.some((user) => !DEMO_PROFILE_IDS[user.id]) ||
    new Set(Object.values(DEMO_PROFILE_IDS)).size !== demoUsers.length
  ) {
    throw new Error("Seed dibatalkan: tidak semua pengguna demo memiliki pemetaan profile.");
  }

  if (
    new Set(demoProperties.map((property) => property.id)).size !==
      demoProperties.length ||
    new Set(demoProperties.map((property) => property.listingCode)).size !==
      demoProperties.length ||
    new Set(
      demoProperties.map(
        (property) => `${property.latitude},${property.longitude}`,
      ),
    ).size !== demoProperties.length ||
    new Set(demoProperties.map((property) => property.image)).size !==
      demoProperties.length ||
    new Set(demoApplications.map((application) => application.id)).size !==
      demoApplications.length
  ) {
    throw new Error("Seed dibatalkan: ditemukan ID atau kode listing duplikat.");
  }

  for (const property of demoProperties) {
    if (!usersById.has(property.sellerId) || usersById.get(property.sellerId).role !== "seller") {
      throw new Error(`Seed dibatalkan: seller ${property.sellerId} untuk ${property.id} tidak valid.`);
    }

    if (!CATEGORY_IDS[property.type]) {
      throw new Error(`Seed dibatalkan: kategori ${property.type} belum dipetakan.`);
    }

    if (
      !VERIFICATION_STATUSES.has(property.verificationStatus) ||
      !AVAILABILITY_STATUSES.has(property.availabilityStatus)
    ) {
      throw new Error(`Seed dibatalkan: status properti ${property.id} tidak valid.`);
    }

    if (
      !Number.isFinite(property.latitude) ||
      property.latitude < -90 ||
      property.latitude > 90 ||
      !Number.isFinite(property.longitude) ||
      property.longitude < -180 ||
      property.longitude > 180 ||
      !Number.isSafeInteger(property.price) ||
      property.price < 0 ||
      !property.address ||
      !property.description ||
      !property.image ||
      !existsSync(resolve(process.cwd(), "public", property.image.slice(1)))
    ) {
      throw new Error(`Seed dibatalkan: data wajib/koordinat properti ${property.id} tidak valid.`);
    }
  }

  for (const application of demoApplications) {
    const property = demoProperties.find((item) => item.id === application.propertyId);
    const buyer = usersById.get(application.buyerId);
    const seller = usersById.get(application.sellerId);

    if (
      !propertyIds.has(application.propertyId) ||
      buyer?.role !== "buyer" ||
      seller?.role !== "seller" ||
      property.sellerId !== application.sellerId ||
      !APPLICATION_TYPES.has(application.type) ||
      !APPLICATION_STATUSES.has(application.status)
    ) {
      throw new Error(`Seed dibatalkan: relasi pengajuan ${application.id} tidak valid.`);
    }

    parseDemoDate(application.date);
  }

  for (const propertyId of INITIAL_FAVORITES) {
    if (!propertyIds.has(propertyId)) {
      throw new Error(`Seed dibatalkan: properti favorit ${propertyId} tidak ditemukan.`);
    }
  }

  for (const property of demoProperties) {
    parseDemoDate(property.submitted);
    parseDemoDate(property.updated);
  }
}

async function seed() {
  if (dryRun) {
    validateSeedData();
    console.log(
      `Seed dry-run valid: ${demoUsers.length} profiles, ${Object.keys(CATEGORY_IDS).length} categories, ${demoProperties.length} properties, ${demoProperties.length} images, ${demoApplications.length} applications, ${INITIAL_FAVORITES.length} favorites, ${demoProperties.length} GIS features.`,
    );
    return;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("Seed data demo dinonaktifkan pada NODE_ENV=production.");
  }

  validateSeedData();

  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SET LOCAL search_path TO "public", "extensions"`;

    for (const type of Object.keys(CATEGORY_IDS)) {
      const id = CATEGORY_IDS[type];
      await tx.category.upsert({
        where: { id },
        create: { id, name: type, slug: id },
        update: { name: type, slug: id, isActive: true },
      });
    }

    for (const user of demoUsers) {
      const id = DEMO_PROFILE_IDS[user.id];
      const data = {
        id,
        demoUserId: user.id,
        fullName: user.name,
        email: user.email,
        role: user.role.toUpperCase(),
        status: user.status === "Menunggu" ? "PENDING" : "ACTIVE",
        authUserId: null,
      };

      await tx.profile.upsert({
        where: { demoUserId: user.id },
        create: data,
        update: {
          fullName: data.fullName,
          email: data.email,
          role: data.role,
          status: data.status,
        },
      });
    }

    for (const property of demoProperties) {
      const data = {
        listingCode: property.listingCode,
        sellerId: DEMO_PROFILE_IDS[property.sellerId],
        categoryId: CATEGORY_IDS[property.type],
        name: property.name,
        description: property.description,
        location: property.location,
        address: property.address,
        price: BigInt(property.price),
        landArea: new Prisma.Decimal(property.landArea),
        buildingArea: new Prisma.Decimal(property.buildingArea),
        bedrooms: property.bedrooms,
        bathrooms: property.bathrooms,
        latitude: new Prisma.Decimal(property.latitude),
        longitude: new Prisma.Decimal(property.longitude),
        verificationStatus: property.verificationStatus,
        availabilityStatus: property.availabilityStatus,
        rejectionReason: property.rejectionReason ?? null,
        submittedAt: parseDemoDate(property.submitted),
        updatedAt: parseDemoDate(property.updated),
      };

      await tx.property.upsert({
        where: { id: property.id },
        create: { id: property.id, ...data },
        update: data,
      });

      const imageData = {
        propertyId: property.id,
        storageProvider: "LOCAL_DEMO",
        storageKey: property.image,
        altText: property.imageAlt,
        sortOrder: 0,
        isPrimary: true,
      };

      await tx.propertyImage.upsert({
        where: { id: `${property.id}-cover` },
        create: { id: `${property.id}-cover`, ...imageData },
        update: imageData,
      });

      const featureData = {
        propertyId: property.id,
        geometryType: "POINT",
        properties: {
          name: property.name,
          listingCode: property.listingCode,
          location: property.location,
        },
      };

      const feature = await tx.gisFeature.upsert({
        where: { propertyId: property.id },
        create: { id: `property-${property.id}`, ...featureData },
        update: featureData,
      });

      await tx.$executeRaw`
        UPDATE "gis_features"
        SET "geometry" = ST_SetSRID(
          ST_MakePoint(${property.longitude}, ${property.latitude}),
          4326
        )
        WHERE "id" = ${feature.id}
      `;
    }

    for (const application of demoApplications) {
      const data = {
        buyerId: DEMO_PROFILE_IDS[application.buyerId],
        sellerId: DEMO_PROFILE_IDS[application.sellerId],
        propertyId: application.propertyId,
        type: application.type,
        status: application.status,
        requestedAt: parseDemoDate(application.date),
      };

      await tx.application.upsert({
        where: { id: application.id },
        create: { id: application.id, ...data },
        update: data,
      });
    }

    const buyerId = DEMO_PROFILE_IDS["USR-1023"];
    for (const propertyId of INITIAL_FAVORITES) {
      await tx.favorite.upsert({
        where: { userId_propertyId: { userId: buyerId, propertyId } },
        create: { userId: buyerId, propertyId },
        update: {},
      });
    }
  }, {
    maxWait: 10_000,
    timeout: 60_000,
  });

  console.log(
    `Seed selesai: ${demoUsers.length} profiles, ${Object.keys(CATEGORY_IDS).length} categories, ${demoProperties.length} properties, ${demoProperties.length} images, ${demoApplications.length} applications, ${INITIAL_FAVORITES.length} favorites, ${demoProperties.length} GIS features.`,
  );
}

seed()
  .catch((error) => {
    console.error("Seed gagal; fixture sumber tidak diubah.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
