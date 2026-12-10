const { env } = require("../src/config/env");
const {
  persistProductImage,
  signCloudinaryParams,
} = require("../src/services/upload.service");

describe("Upload Service (Cloudinary & Signature)", () => {
  const originalCloudinary = { ...env.cloudinary };
  const originalFetch = global.fetch;

  afterEach(() => {
    env.cloudinary.cloudName = originalCloudinary.cloudName;
    env.cloudinary.apiKey = originalCloudinary.apiKey;
    env.cloudinary.apiSecret = originalCloudinary.apiSecret;
    global.fetch = originalFetch;
  });

  test("generates deterministic SHA-1 Cloudinary signature", () => {
    const sig = signCloudinaryParams(
      { timestamp: 1700000000, folder: "mini-wms/products" },
      "my-secret"
    );
    expect(sig).toMatch(/^[a-f0-9]{40}$/);
  });

  test("uploads image to Cloudinary when credentials are configured", async () => {
    env.cloudinary.cloudName = "demo-cloud";
    env.cloudinary.apiKey = "demo-key";
    env.cloudinary.apiSecret = "demo-secret";

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        secure_url: "https://res.cloudinary.com/demo-cloud/image/upload/v1/item.png",
      }),
    });

    const url = await persistProductImage({
      buffer: Buffer.from("fake-png-bytes"),
      mimetype: "image/png",
      originalname: "item.png",
    });

    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(global.fetch.mock.calls[0][0]).toBe(
      "https://api.cloudinary.com/v1_1/demo-cloud/image/upload"
    );
    expect(url).toBe("https://res.cloudinary.com/demo-cloud/image/upload/v1/item.png");
  });
});
