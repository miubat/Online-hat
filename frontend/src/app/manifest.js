// PWA: lets people add Kheto to the home screen like an app (NFR-01)
export default function manifest() {
  return {
    name: "খেতো (Kheto)",
    short_name: "খেতো",
    description: "ক্ষেত থেকে, সরাসরি আপনার কাছে",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f7f2",
    theme_color: "#15803d",
    lang: "bn",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      // Phones cut this one to their own shape (circle, squircle)
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
