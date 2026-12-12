import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

const VERSION = "1.0.0";
const CATALOG = {
  frequently_discussed: [
    "ChatGPT Neural Workspace","AI Model Observatory","Prompt Engineering Studio",
    "Artificial Intelligence Lab","Python Code Laboratory","JavaScript Development Desk",
    "Termux Command Center","Android Development Workshop","Cybersecurity Operations Room",
    "Digital Forensics Lab","Cloudflare Network Hub","Vercel Deployment Station",
    "Modern Web Dashboard","Open-Source Developer Space","WhatsApp Bot Workshop",
    "Robotics Engineering Lab","3D Sandbox Playground","Dinosaur Simulation Valley",
    "Mobile Game Development Studio","Video Editing Suite","Kinetic Typography Stage",
    "Music Visualization Room","AI Content Creator Studio","Futuristic Technology Gallery",
    "Digital Interface Design Lab","Database Architecture Room","API Integration Workspace",
    "Cloud Computing Center","Interactive Learning Studio","Science Experiment Laboratory"
  ],
  introduction: [
    "Sunlit Minimalist Studio","Midnight Minimalist Studio","Warm Scandinavian Living Room",
    "Modern Concrete Loft","Glass-Walled Executive Office","Creative Startup Workspace",
    "Cozy Home Study","Luxury Hotel Lobby","Marble Reception Hall","Wooden Library Interior",
    "Modern University Atrium","Classic University Courtyard","Bright School Classroom",
    "Art Classroom with Easels","Science Classroom","Quiet Reading Room","Rooftop Garden Lounge",
    "Urban Balcony at Sunrise","Penthouse Window View","Modern Apartment Interior",
    "Japanese Tatami Room","Japanese Zen Courtyard","Kyoto Street in Spring",
    "Traditional Tea House","Korean Hanok Courtyard","Seoul Creative Café",
    "Parisian Apartment Balcony","European Café Corner","Mediterranean White Terrace",
    "Tuscan Villa Courtyard","New York Loft Interior","London Townhouse Study",
    "Modern Museum Hall","Contemporary Art Gallery","Photography Studio",
    "Podcast Recording Booth","Broadcast News Studio","Professional Interview Set",
    "Elegant Presentation Stage","TED-Style Speaker Stage","Corporate Conference Room",
    "Startup Pitch Room","Modern Co-Working Space","Architectural Model Studio",
    "Industrial Design Workshop","Artist's Painting Atelier","Fashion Design Studio",
    "Music Practice Room","Piano Salon","Modern Dance Studio","Theater Rehearsal Hall",
    "Cinema Screening Room","Retro Film Lounge","Vintage Record Store","Classic Bookshop",
    "Botanical Conservatory","Indoor Tropical Garden","Orchid Greenhouse","Bamboo Garden Pavilion",
    "Moss Garden Path","Flower-Filled Cottage","English Rose Garden","Lavender Field Terrace",
    "Sunflower Farm","Autumn Maple Courtyard","Cherry Blossom Walkway",
    "Tropical Beach Pavilion","Seaside Café Deck","Coastal Lighthouse Terrace",
    "Sailing Marina View","Mountain Chalet Living Room","Alpine Lodge Balcony",
    "Forest Cabin Porch","Waterfall Viewpoint","Lakeside Wooden Deck",
    "Riverside Picnic Garden","Desert Oasis Courtyard","Canyon View Terrace",
    "Snowy Village Square","Winter Cabin Fireplace","Rainy City Window Seat",
    "Golden-Hour City Rooftop","Neon Downtown Street","Futuristic Metro Station",
    "Modern Airport Lounge","Luxury Train Compartment","Classic Railway Platform",
    "Minimalist White Gallery","Monochrome Black Studio","Pastel Creative Room",
    "Terracotta Interior Lounge","Blue Glass Atrium","Emerald Velvet Lounge",
    "Golden Art Deco Hall","Retro 1980s Room","Mid-Century Modern Lounge",
    "Bohemian Textile Studio","Rustic Farmhouse Kitchen","Modern Culinary Studio",
    "Bakery Café Interior","Elegant Restaurant Private Room","Wellness Spa Reception",
    "Modern Fitness Studio","Indoor Swimming Pool Lounge","Private Yacht Salon",
    "Museum of Natural History","Planetarium Entrance Hall","Space Station Observation Deck",
    "Orbital Research Office","Holographic Technology Room","Neon Data Visualization Hall",
    "Digital Grid Atrium","Abstract Gradient Chamber","Floating Geometric Gallery",
    "Glassmorphism Interface Space","Soft 3D Pastel Environment",
    "Futuristic White Architecture","Futuristic Black Architecture",
    "Sunrise Desert Minimalism","Moonlit Garden Pavilion"
  ],
  short_animation: [
    "Neon Cyberpunk Megacity","Rainy Futuristic Alley","Floating Sky Islands",
    "Clockwork Mechanical City","Miniature Coastal Town","Enchanted Mushroom Forest",
    "Bioluminescent Jungle","Underwater Coral Kingdom","Deep-Sea Research Station",
    "Futuristic Robot Workshop","Holographic Spaceport","Interstellar Spaceship Bridge",
    "Alien Planet Expedition","Mars Colony Habitat","Moon Base Observatory",
    "Fantasy Castle in the Clouds","Ancient Temple Adventure","Magical Crystal Cavern",
    "Steampunk Airship Harbor","Desert Caravan at Sunset","Arctic Aurora Village",
    "Dreamlike Paper-Craft World","Colorful 3D Cartoon City",
    "Surreal Floating Architecture","Cosmic Portal Dimension"
  ],
  nature_universe: [
    "Solar System Educational Theater","Milky Way Galactic Panorama",
    "Black Hole Accretion Disk Observatory","Saturn Ring Exploration View",
    "Mars Surface Research Base","Lunar Crater Expedition","Nebula Star Nursery",
    "Earth from Low Orbit","Big Bang Cosmic Timeline","Deep Ocean Hadal Zone",
    "Tropical Rainforest Canopy","Active Volcano Geological Field",
    "Glacier and Polar Ice Shelf","Aurora Borealis Night Landscape",
    "Coral Reef Marine Ecosystem"
  ]
};

const inputSchema = {
  topic: z.string().min(1).max(4000),
  characters: z.array(z.string().max(500)).max(20).optional(),
  mood: z.string().max(300).optional(),
  action: z.string().max(1000).optional(),
  duration_s: z.number().min(1).max(1200).default(8),
  aspect_ratio: z.enum(["16:9","9:16","1:1"]).default("16:9"),
  language: z.string().max(80).default("English"),
  background: z.string().max(200).optional(),
  caption: z.string().max(1000).optional(),
  color_grade: z.string().max(200).optional()
};

function jsonText(value) {
  return { content: [{ type: "text", text: JSON.stringify(value, null, 2) }] };
}
function errorText(message, code = "ERROR") {
  return jsonText({ ok: false, code, error: message });
}
function rendererConfig() {
  const base = process.env.RENDERER_BASE_URL;
  if (!base) {
    const e = new Error("ERROR: MISSING_RENDERER — set RENDERER_BASE_URL when a compatible renderer is available.");
    e.code = "MISSING_RENDERER";
    throw e;
  }
  const url = new URL(base);
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
    throw new Error("Renderer URL must use HTTPS in production.");
  }
  return { base: url.toString().replace(/\/$/, "") };
}
async function rendererRequest(path, { method = "GET", body } = {}) {
  const { base } = rendererConfig();
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      "accept": "application/json"
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(Number(process.env.RENDERER_TIMEOUT_MS || 30000))
  });
  const raw = await response.text();
  let data;
  try { data = raw ? JSON.parse(raw) : {}; } catch { data = { raw }; }
  if (!response.ok) {
    const err = new Error(data.error || data.message || `Renderer returned HTTP ${response.status}`);
    err.code = "RENDERER_HTTP_ERROR";
    throw err;
  }
  return data;
}
function chooseBackground(topic, category) {
  const list = CATALOG[category] || CATALOG.frequently_discussed;
  const text = topic.toLowerCase();
  const rules = [
    [/chatgpt|prompt|llm|artificial intelligence|\bai\b/, "AI Model Observatory"],
    [/termux|android/, "Termux Command Center"],
    [/robot/, "Futuristic Robot Workshop"],
    [/dinosaur|trex|t-rex/, "Dinosaur Simulation Valley"],
    [/cyber|hacker|security/, "Cybersecurity Operations Room"],
    [/space|universe|galaxy|planet|star/, "Milky Way Galactic Panorama"],
    [/ocean|coral|sea|underwater/, "Underwater Coral Kingdom"],
    [/forest|nature|jungle/, "Tropical Rainforest Canopy"],
    [/intro|introduction|perkenalan|profile/, "Sunlit Minimalist Studio"],
    [/city|megacity|urban/, "Neon Cyberpunk Megacity"]
  ];
  for (const [regex, name] of rules) if (regex.test(text) && list.includes(name)) return name;
  return list[0];
}
function buildStoryboard(args) {
  const background = args.background || chooseBackground(args.topic, "frequently_discussed");
  const duration = args.duration_s || 8;
  const subject = (args.characters || []).join(", ") || args.topic;
  const action = args.action || `Present ${args.topic} clearly with a coherent beginning, development, and ending.`;
  const scenes = [
    { scene_id: 1, duration_s: Math.max(1, Math.round(duration * 0.25 * 10) / 10), background, subject, action: `Establish the setting and introduce ${subject}.`, camera: "slow push-in", caption: args.caption || args.topic, transition: "fade", mood: args.mood || "curious", color_grade: args.color_grade || "cinematic natural" },
    { scene_id: 2, duration_s: Math.max(1, Math.round(duration * 0.5 * 10) / 10), background, subject, action, camera: "gentle tracking shot", caption: "", transition: "match cut", mood: args.mood || "engaging", color_grade: args.color_grade || "cinematic natural" },
    { scene_id: 3, duration_s: Math.max(1, Math.round(duration * 0.25 * 10) / 10), background, subject, action: "Conclude on a clear final composition; hold briefly.", camera: "slow pull-back", caption: args.topic, transition: "fade out", mood: args.mood || "wonder", color_grade: args.color_grade || "cinematic natural" }
  ];
  const sum = scenes.reduce((n, s) => n + s.duration_s, 0);
  scenes[2].duration_s = Math.max(0.1, Math.round((scenes[2].duration_s + duration - sum) * 10) / 10);
  return {
    title: args.topic,
    language: args.language || "English",
    aspect_ratio: args.aspect_ratio || "16:9",
    resolution: "1920x1080",
    fps: 30,
    codec: "H.264 + AAC",
    duration_s: duration,
    scenes
  };
}
function registerTools(server) {
  server.registerTool("list_backgrounds", {
    description: "List the built-in custom-video background catalogs: frequently discussed topics, introduction, short animation, and nature/universe.",
    inputSchema: { category: z.enum(["all","frequently_discussed","introduction","short_animation","nature_universe"]).default("all") }
  }, async ({ category }) => jsonText(category === "all" ? CATALOG : { [category]: CATALOG[category] }));

  server.registerTool("create_storyboard", {
    description: "Build a structured storyboard from a text video brief. This does not render a video.",
    inputSchema
  }, async (args) => jsonText({ ok: true, storyboard: buildStoryboard(args) }));

  server.registerTool("render_video", {
    description: "Submit an already-created storyboard to the configured renderer. Requires RENDERER_BASE_URL. Renderer API contract: POST /render/storyboard, then POST /render/start.",
    inputSchema: { storyboard: z.record(z.string(), z.any()) }
  }, async ({ storyboard }) => {
    try {
      const staged = await rendererRequest("/render/storyboard", { method: "POST", body: storyboard });
      const jobId = staged.job_id || staged.id;
      if (!jobId) return errorText("Renderer did not return job_id or id.", "INVALID_RENDERER_RESPONSE");
      const started = await rendererRequest("/render/start", { method: "POST", body: { job_id: jobId } });
      return jsonText({ ok: true, job_id: started.job_id || jobId, status: started.status || "queued", renderer_response: started });
    } catch (e) { return errorText(e.message, e.code || "RENDER_FAILED"); }
  });

  server.registerTool("create_video", {
    description: "Create a storyboard and submit it for MP4 rendering. Requires a configured compatible renderer. Default duration 8 seconds, 16:9, 1920x1080, 30 FPS.",
    inputSchema
  }, async (args) => {
    const storyboard = buildStoryboard(args);
    try {
      const staged = await rendererRequest("/render/storyboard", { method: "POST", body: storyboard });
      const jobId = staged.job_id || staged.id;
      if (!jobId) return errorText("Renderer did not return job_id or id.", "INVALID_RENDERER_RESPONSE");
      const started = await rendererRequest("/render/start", { method: "POST", body: { job_id: jobId } });
      return jsonText({ ok: true, storyboard, job_id: started.job_id || jobId, status: started.status || "queued", note: "Use get_render_status, then download_video when rendering completes." });
    } catch (e) { return errorText(e.message, e.code || "RENDER_FAILED"); }
  });

  server.registerTool("get_render_status", {
    description: "Check renderer progress for a job. Renderer contract: GET /render/status/{job_id}.",
    inputSchema: { job_id: z.string().min(1).max(300) }
  }, async ({ job_id }) => {
    try { return jsonText({ ok: true, ...await rendererRequest(`/render/status/${encodeURIComponent(job_id)}`) }); }
    catch (e) { return errorText(e.message, e.code || "STATUS_FAILED"); }
  });

  server.registerTool("download_video", {
    description: "Retrieve the finished MP4 download URL. Renderer contract: GET /render/download/{job_id}. The renderer must return a downloadable URL or file metadata.",
    inputSchema: { job_id: z.string().min(1).max(300) }
  }, async ({ job_id }) => {
    try { return jsonText({ ok: true, ...await rendererRequest(`/render/download/${encodeURIComponent(job_id)}`) }); }
    catch (e) { return errorText(e.message, e.code || "DOWNLOAD_FAILED"); }
  });

  server.registerTool("get_server_status", {
    description: "Check whether the MCP endpoint is online and whether a renderer URL is configured.",
    inputSchema: {}
  }, async () => jsonText({
    ok: true,
    server: "custom-video",
    version: VERSION,
    authentication: "none",
    renderer_configured: Boolean(process.env.RENDERER_BASE_URL),
    renderer_note: process.env.RENDERER_BASE_URL ? "URL configured; compatibility is verified only when a render call succeeds." : "Not configured. Catalog and storyboard tools work; MP4 rendering requires a compatible renderer URL."
  }));
}

const handler = createMcpHandler(() => {
  const server = new McpServer({ name: "custom-video", version: VERSION });
  registerTools(server);
  return server;
}, { responseMode: "json" });

export default {
  async fetch(request) {
    if (request.method === "GET") {
      return Response.json({ name: "custom-video", version: VERSION, endpoint: "/api/mcp", transport: "Streamable HTTP", status: "ok" });
    }
    if (request.method !== "POST" && request.method !== "DELETE") {
      return new Response("Method not allowed", { status: 405, headers: { allow: "GET, POST, DELETE" } });
    }
    return handler.fetch(request);
  }
};
