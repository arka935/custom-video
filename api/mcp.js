
import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

const VERSION = "1.2.0";
const BASE_URL = "https://custom-video-gamma.vercel.app";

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
  aspect_ratio: z.enum(["16:9", "9:16", "1:1"]).default("16:9"),
  language: z.string().max(80).default("English"),
  background: z.string().max(200).optional(),
  caption: z.string().max(1000).optional(),
  color_grade: z.string().max(200).optional()
};

function jsonText(value) {
  return {
    content: [{
      type: "text",
      text: JSON.stringify(value, null, 2)
    }]
  };
}

function errorText(message, code = "ERROR") {
  return jsonText({
    ok: false,
    code,
    error: message
  });
}

// Gabungkan seluruh katalog agar pemilihan latar tidak terbatas
// pada kategori frequently_discussed.
function allBackgrounds() {
  return Object.values(CATALOG).flat();
}

// Pilih latar berdasarkan topik.
function chooseBackground(topic) {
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
    [/city|megacity|urban/, "Neon Cyberpunk Megacity"],
    [/school|classroom|education/, "Bright School Classroom"],
    [/music|piano|song/, "Piano Salon"],
    [/game|gaming/, "3D Sandbox Playground"],
    [/volcano|lava/, "Active Volcano Geological Field"],
    [/mars/, "Mars Surface Research Base"],
    [/saturn/, "Saturn Ring Exploration View"]
  ];

  for (const [regex, name] of rules) {
    if (regex.test(text) && allBackgrounds().includes(name)) {
      return name;
    }
  }

  return "ChatGPT Neural Workspace";
}

// Buat storyboard.
function buildStoryboard(args) {
  const duration = args.duration_s ?? 8;
  const background = args.background || chooseBackground(args.topic);
  const subject = (args.characters || []).join(", ") || args.topic;

  const action = args.action ||
    `Present ${args.topic} clearly with a coherent beginning, development, and ending.`;

  const first = Math.round(duration * 0.25 * 10) / 10;
  const second = Math.round(duration * 0.5 * 10) / 10;
  const third = Math.round((duration - first - second) * 10) / 10;

  const scenes = [
    {
      scene_id: 1,
      duration_s: first,
      background,
      subject,
      action: `Establish the setting and introduce ${subject}.`,
      camera: "slow push-in",
      caption: args.caption || args.topic,
      transition: "fade",
      mood: args.mood || "curious",
      color_grade: args.color_grade || "cinematic natural"
    },
    {
      scene_id: 2,
      duration_s: second,
      background,
      subject,
      action,
      camera: "gentle tracking shot",
      caption: "",
      transition: "match cut",
      mood: args.mood || "engaging",
      color_grade: args.color_grade || "cinematic natural"
    },
    {
      scene_id: 3,
      duration_s: third,
      background,
      subject,
      action: "Conclude on a clear final composition; hold briefly.",
      camera: "slow pull-back",
      caption: args.topic,
      transition: "fade out",
      mood: args.mood || "wonder",
      color_grade: args.color_grade || "cinematic natural"
    }
  ];

  return {
    title: args.topic,
    language: args.language || "English",
    aspect_ratio: args.aspect_ratio || "16:9",
    resolution: args.aspect_ratio === "9:16"
      ? "1080x1920"
      : args.aspect_ratio === "1:1"
        ? "1080x1080"
        : "1920x1080",
    fps: 30,
    codec: "WebM",
    duration_s: duration,
    scenes,
    audio: {
      enabled: false,
      note: "No audio track is generated by the browser renderer."
    },
    created_at: new Date().toISOString()
  };
}

// Encode storyboard ke URL renderer.
function makeRenderUrl(storyboard) {
  const encoded = Buffer.from(
    JSON.stringify(storyboard),
    "utf8"
  ).toString("base64url");

  return `${BASE_URL}/render/?s=${encoded}`;
}

function parseStoryboard(value) {
  if (typeof value === "string") {
    return JSON.parse(value);
  }

  return value;
}

function registerTools(server) {

  // TOOL 1: LIST BACKGROUNDS
  server.registerTool(
    "list_backgrounds",
    {
      description: "List all available background catalogs.",
      inputSchema: {
        category: z.enum([
          "all",
          "frequently_discussed",
          "introduction",
          "short_animation",
          "nature_universe"
        ]).default("all")
      }
    },
    async ({ category }) => {
      return jsonText({
        ok: true,
        category,
        backgrounds: category === "all"
          ? CATALOG
          : { [category]: CATALOG[category] }
      });
    }
  );

  // TOOL 2: CREATE STORYBOARD
  server.registerTool(
    "create_storyboard",
    {
      description: "Create a detailed storyboard from a video brief.",
      inputSchema
    },
    async (args) => {
      const storyboard = buildStoryboard(args);

      return jsonText({
        ok: true,
        storyboard,
        render_url: makeRenderUrl(storyboard),
        message: "Storyboard created. Open render_url to render in your browser."
      });
    }
  );

  // TOOL 3: RENDER VIDEO
  server.registerTool(
    "render_video",
    {
      description: "Open a browser renderer using an existing storyboard.",
      inputSchema: {
        storyboard: z.record(z.string(), z.any())
      }
    },
    async ({ storyboard }) => {
      try {
        const parsed = parseStoryboard(storyboard);
        const renderUrl = makeRenderUrl(parsed);

        return jsonText({
          ok: true,
          render_url: renderUrl,
          output_format: "WebM",
          rendering: "browser",
          message: "Open the renderer URL and start rendering in the browser."
        });
      } catch (error) {
        return errorText(
          error.message,
          "INVALID_STORYBOARD"
        );
      }
    }
  );

  // TOOL 4: CREATE VIDEO
  server.registerTool(
    "create_video",
    {
      description: "Create a storyboard and open the browser video renderer. No external renderer API key is required.",
      inputSchema
    },
    async (args) => {
      const storyboard = buildStoryboard(args);
      const renderUrl = makeRenderUrl(storyboard);

      return jsonText({
        ok: true,
        title: storyboard.title,
        storyboard,
        render_url: renderUrl,
        output_format: "WebM",
        rendering: "browser",
        instructions: [
          "Open render_url in a browser.",
          "Wait for the storyboard to load.",
          "Start rendering.",
          "Download the generated WebM video."
        ]
      });
    }
  );

  // TOOL 5: GET RENDER STATUS
  server.registerTool(
    "get_render_status",
    {
      description: "Return the browser renderer page. Actual rendering progress is displayed in the browser.",
      inputSchema: {
        render_url: z.string().optional()
      }
    },
    async ({ render_url }) => {
      return jsonText({
        ok: true,
        status: "browser_renderer",
        render_url: render_url || `${BASE_URL}/render/`,
        note: "MCP cannot inspect the browser's local recording progress. Check the renderer page."
      });
    }
  );

  // TOOL 6: DOWNLOAD VIDEO
  server.registerTool(
    "download_video",
    {
      description: "Return the browser renderer page where the generated video can be downloaded.",
      inputSchema: {
        render_url: z.string().optional()
      }
    },
    async ({ render_url }) => {
      return jsonText({
        ok: true,
        download_page: render_url || `${BASE_URL}/render/`,
        format: "WebM",
        message: "Finish rendering in the browser, then use its download button."
      });
    }
  );

  // TOOL 7: SERVER STATUS
  server.registerTool(
    "get_server_status",
    {
      description: "Check Custom Video MCP server status.",
      inputSchema: {}
    },
    async () => {
      return jsonText({
        ok: true,
        server: "custom-video",
        version: VERSION,
        transport: "Streamable HTTP",
        authentication: "none",
        renderer_configured: true,
        renderer_type: "browser_canvas",
        renderer_url: `${BASE_URL}/render/`,
        output_format: "WebM",
        background_categories: Object.keys(CATALOG).length,
        total_backgrounds: allBackgrounds().length,
        tools: 7
      });
    }
  );
}

const handler = createMcpHandler(() => {
  const server = new McpServer({
    name: "custom-video",
    version: VERSION
  });

  registerTools(server);
  return server;
}, {
  responseMode: "json"
});

export default {
  async fetch(request) {
    if (request.method === "GET") {
      return Response.json({
        name: "custom-video",
        version: VERSION,
        endpoint: "/api/mcp",
        transport: "Streamable HTTP",
        status: "ok"
      });
    }

    if (
      request.method !== "POST" &&
      request.method !== "DELETE"
    ) {
      return new Response("Method not allowed", {
        status: 405,
        headers: {
          allow: "GET, POST, DELETE"
        }
      });
    }

    return handler.fetch(request);
  }
};
