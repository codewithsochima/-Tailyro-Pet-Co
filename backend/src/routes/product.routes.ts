
import { Router } from "express";
import { prisma } from "../lib/prisma.js";

const router = Router();

// Get all active products
router.get("/", async (_req, res) => {
  try {
    const products = await prisma.product.findMany({
      where: {
        isActive: true,
      },
      include: {
        category: true,
        variants: {
          where: {
            isActive: true,
          },
        },
        images: {
          orderBy: {
            position: "asc",
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    res.json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("Get products error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve products.",
    });
  }
});

// Get one product by its slug
router.get("/:slug", async (req, res) => {
  try {
    const product = await prisma.product.findUnique({
      where: {
        slug: req.params.slug,
      },
      include: {
        category: true,
        variants: {
          where: {
            isActive: true,
          },
        },
        images: {
          orderBy: {
            position: "asc",
          },
        },
      },
    });

    if (!product || !product.isActive) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    res.json({
      success: true,
      product,
    });
  } catch (error) {
    console.error("Get product error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve product.",
    });
  }
});

export default router;
