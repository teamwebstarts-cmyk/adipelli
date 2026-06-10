import express, { Request } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { ICategory } from "@adipeli/shared-types/src/category";

// Try to load icons, fallback (this file path might be incorrect depending on deployment)
let icons: Record<string, any> = {};

// Comprehensive fallback list of Lucide Icons
const DEFAULT_ICONS = [
  "Activity", "Airplay", "AlertCircle", "AlertOctagon", "AlertTriangle", "AlignCenter", "AlignJustify", "AlignLeft", "AlignRight", "Anchor", "Aperture", "Archive", "ArrowDown", "ArrowDownCircle", "ArrowDownLeft", "ArrowDownRight", "ArrowLeft", "ArrowLeftCircle", "ArrowRight", "ArrowRightCircle", "ArrowUp", "ArrowUpCircle", "ArrowUpLeft", "ArrowUpRight", "AtSign", "Award", "BarChart", "BarChart2", "Battery", "BatteryCharging", "Bell", "BellOff", "Bluetooth", "Bold", "Book", "BookOpen", "Bookmark", "Box", "Briefcase", "Calendar", "Camera", "CameraOff", "Cast", "Check", "CheckCircle", "CheckSquare", "ChevronDown", "ChevronLeft", "ChevronRight", "ChevronUp", "ChevronsDown", "ChevronsLeft", "ChevronsRight", "ChevronsUp", "Chrome", "Circle", "Clipboard", "Clock", "Cloud", "CloudDrizzle", "CloudLightning", "CloudOff", "CloudRain", "CloudSnow", "Code", "Codepen", "Codesandbox", "Coffee", "Columns", "Command", "Compass", "Copy", "CornerDownLeft", "CornerDownRight", "CornerLeftDown", "CornerLeftUp", "CornerRightDown", "CornerRightUp", "CornerUpLeft", "CornerUpRight", "Cpu", "CreditCard", "Crop", "Crosshair", "Database", "Delete", "Disc", "DollarSign", "Download", "DownloadCloud", "Droplet", "Edit", "Edit2", "Edit3", "ExternalLink", "Eye", "EyeOff", "Facebook", "FastForward", "Feather", "Figma", "File", "FileMinus", "FilePlus", "FileText", "Film", "Filter", "Flag", "Folder", "FolderMinus", "FolderPlus", "Framer", "Frown", "Gift", "GitBranch", "GitCommit", "GitMerge", "GitPullRequest", "Github", "Gitlab", "Globe", "Grid", "HardDrive", "Hash", "Headphones", "Heart", "HelpCircle", "Hexagon", "Home", "Image", "Inbox", "Info", "Instagram", "Italic", "Key", "Layers", "Layout", "LifeBuoy", "Link", "Link2", "Linkedin", "List", "Loader", "Lock", "LogIn", "LogOut", "Mail", "Map", "MapPin", "Maximize", "Maximize2", "Meh", "Menu", "MessageCircle", "MessageSquare", "Mic", "MicOff", "Minimize", "Minimize2", "Minus", "MinusCircle", "MinusSquare", "Monitor", "Moon", "MoreHorizontal", "MoreVertical", "MousePointer", "Move", "Music", "Navigation", "Navigation2", "Octagon", "Package", "Paperclip", "Pause", "PauseCircle", "PenTool", "Percent", "Phone", "PhoneCall", "PhoneForwarded", "PhoneIncoming", "PhoneMissed", "PhoneOff", "PhoneOutgoing", "PieChart", "Play", "PlayCircle", "Plus", "PlusCircle", "PlusSquare", "Pocket", "Power", "Printer", "Radio", "RefreshCcw", "RefreshCw", "Repeat", "Rewind", "RotateCcw", "RotateCw", "Rss", "Save", "Scissors", "Search", "Send", "Server", "Settings", "Share", "Share2", "Shield", "ShieldOff", "ShoppingBag", "ShoppingCart", "Shuffle", "Sidebar", "SkipBack", "SkipForward", "Slack", "Slash", "Sliders", "Smartphone", "Smile", "Speaker", "Square", "Star", "StopCircle", "Sun", "Sunrise", "Sunset", "Tablet", "Tag", "Target", "Terminal", "Thermometer", "ThumbsDown", "ThumbsUp", "ToggleLeft", "ToggleRight", "Tool", "Trash", "Trash2", "Trello", "TrendingDown", "TrendingUp", "Triangle", "Truck", "Tv", "Twitch", "Twitter", "Type", "Umbrella", "Underline", "Unlock", "Upload", "UploadCloud", "User", "UserCheck", "UserMinus", "UserPlus", "UserX", "Users", "Video", "VideoOff", "Voicemail", "Volume", "Volume1", "Volume2", "VolumeX", "Watch", "Wifi", "WifiOff", "Wind", "X", "XCircle", "XOctagon", "XSquare", "Youtube", "Zap", "ZapOff", "ZoomIn", "ZoomOut",
  "Baby", "Backpack", "BadgeCheck", "BadgeMinus", "BadgePlus", "BadgeX", "Banknote", "Bath", "Beer", "Bike", "Binary", "Bitcoin", "Blinds", "BluetoothConnected", "BluetoothOff", "BluetoothSearching", "Bomb", "Bone", "Bot", "BoxSelect", "Brain", "Brush", "Bug", "Building", "Bus", "Calculator", "CalendarCheck", "CalendarCheck2", "CalendarDays", "CalendarHeart", "CalendarMinus", "CalendarOff", "CalendarPlus", "CalendarX", "CalendarX2", "Candy", "Car", "CarTaxiFront", "Carrot", "Cast", "Cat", "CheckCheck", "ChefHat", "Cherry", "Cigarette", "Clapperboard", "ClipboardCheck", "ClipboardCopy", "ClipboardEdit", "ClipboardList", "ClipboardPaste", "ClipboardSignature", "ClipboardType", "ClipboardX", "Clock1", "Clock10", "Clock11", "Clock12", "Clock2", "Clock3", "Clock4", "Clock5", "Clock6", "Clock7", "Clock8", "Clock9", "CloudCog", "CloudDrizzle", "CloudFog", "CloudHail", "CloudMoon", "CloudMoonRain", "CloudRain", "CloudRainWind", "CloudSnow", "CloudSun", "CloudSunRain", "Club", "Code2", "Coins", "Combine", "Command", "Compass", "Component", "ConciergeBell", "Construction", "Contact", "Contact2", "Contrast", "Cookie", "CookingPot", "Copy", "Copyleft", "Copyright", "CornerDownLeft", "CornerDownRight", "CornerLeftDown", "CornerLeftUp", "CornerRightDown", "CornerRightUp", "CornerUpLeft", "CornerUpRight", "Cpu", "CreativeCommons", "CreditCard", "Croissant", "Crop", "Cross", "Crosshair", "Crown", "CupSoda", "Currency", "Database", "Delete", "Diamond", "Dice1", "Dice2", "Dice3", "Dice4", "Dice5", "Dice6", "Dices", "Diff", "Disc", "Divide", "DivideCircle", "DivideSquare", "Dna", "Dog", "DollarSign", "DoorClosed", "DoorOpen", "Dot", "Download", "DownloadCloud", "DraftingCompass", "Drama", "Dribbble", "Droplet", "Droplets", "Drum", "Drumstick", "Dumbbell", "Ear", "EarOff", "Earth", "Egg", "EggFried", "EggOff", "Equal", "EqualNot", "Eraser", "Euro", "Expand", "ExternalLink", "Eye", "EyeOff", "FaceMask", "Factory", "Fan", "FastForward", "Feather", "Fence", "FerrisWheel", "FileArchive", "FileAudio", "FileAudio2", "FileAxis3d", "FileBadge", "FileBadge2", "FileBarChart", "FileBarChart2", "FileBox", "FileCheck", "FileCheck2", "FileClock", "FileCode", "FileCode2", "FileCog", "FileDiff", "FileDigit", "FileDown", "FileEdit", "FileGantt", "FileHeart", "FileImage", "FileInput", "FileJson", "FileKey", "FileKey2", "FileLineChart", "FileLock", "FileLock2", "FileMinus", "FileMinus2", "FileMusic", "FileOutput", "FilePieChart", "FilePlus", "FilePlus2", "FileQuestion", "FileScan", "FileSearch", "FileSearch2", "FileSignature", "FileSpreadsheet", "FileStack", "FileSymlink", "FileTerminal", "FileText", "FileType", "FileType2", "FileUp", "FileVideo", "FileVideo2", "FileVolume", "FileVolume2", "FileWarning", "FileX", "FileX2", "Files", "Film", "Filter", "FilterX", "Fingerprint", "FireExtinguisher", "Fish", "FishOff", "FishSymbol", "Flag", "FlagOff", "FlagTriangleLeft", "FlagTriangleRight", "Flame", "Flashlight", "FlashlightOff", "FlaskConical", "FlaskConicalOff", "FlaskRound", "FlipHorizontal", "FlipHorizontal2", "FlipVertical", "FlipVertical2", "Flower", "Flower2", "Focus", "FoldHorizontal", "FoldVertical", "Folder", "FolderArchive", "FolderCheck", "FolderClock", "FolderClosed", "FolderCog", "FolderDown", "FolderEdit", "FolderGit", "FolderGit2", "FolderHeart", "FolderInput", "FolderKey", "FolderLock", "FolderMinus", "FolderOpen", "FolderOutput", "FolderPlus", "FolderSearch", "FolderSearch2", "FolderSymlink", "FolderTree", "FolderUp", "FolderX", "Folders", "Footprints", "Forklift", "FormInput", "Forward", "Frame", "Framer", "Frown", "Fuel", "FunctionSquare", "Gamepad", "Gamepad2", "GanttChart", "GanttChartSquare", "Gauge", "GaugeCircle", "Gavel", "Gem", "Ghost", "Gift", "GitBranch", "GitBranchPlus", "GitCommit", "GitCompare", "GitFork", "GitMerge", "GitPullRequest", "GitPullRequestClosed", "GitPullRequestDraft", "Github", "Gitlab", "GlassWater", "Glasses", "Globe", "Globe2", "Goal", "Grab", "GraduationCap", "Grape", "Grid", "Grip", "GripHorizontal", "GripVertical", "Group", "Hammer", "Hand", "HandMetal", "HandPlatter", "Handshake", "HardDrive", "HardDriveDownload", "HardDriveUpload", "Hash", "Haze", "Heading", "Heading1", "Heading2", "Heading3", "Heading4", "Heading5"
];

try {
  // If lucide-static is installed, this might work:
  // @ts-ignore
  icons = require("lucide-static/icon-nodes.json");
} catch (error: any) {
  // Fallback to local list converted to map
  icons = DEFAULT_ICONS.reduce((acc, curr) => ({ ...acc, [curr]: [] }), {});
  console.warn("[Category] Using default fallback icon list.");
}

const router = express.Router();

// Add category
const add = async (req: Request) => {
  const { name, type, icon, bgGradient, heroImageUrl, illustrationKey, filterKey, sortOrder } = req.body;
  const Category = (req as any).models.category;

  if (!name) {
    throw new Exception("Category name is required", Exception.Type.InvalidParam);
  }
  if (!type || !["store", "products"].includes(type)) {
    throw new Exception("Category type is required and must be 'store' or 'products'", Exception.Type.InvalidParam);
  }
  const existing = await Category.findOne({ name, type });
  if (existing) {
    throw new Exception("Category with this name and type already exists", Exception.Type.InvalidParam);
  }
  // Default to 'product' if type not provided for backward compatibility
  const instance = new Category({
    name,
    icon,
    bgGradient,
    type: type || "product",
    heroImageUrl,
    illustrationKey,
    filterKey,
    sortOrder,
  });
  const saved = await instance.save();
  return saved;
};

// Find/list categories
const find = async (req: Request) => {
  const Category = (req as any).models.category;
  const { q, type } = req.query;

  const filter: any = {};
  if (q) {
    filter.$text = { $search: q as string };
  }
  if (type && (type === "store" || type === "products")) {
    filter.type = type;
  }
  if (type) {
    if (type === 'product' || type === 'products') {
      // For backward compatibility: include docs where type is 'product', 'products' OR type is missing
      filter.$or = [
        { type: 'product' },
        { type: 'products' },
        { type: { $exists: false } },
        { type: null }
      ];
    } else if (type === 'store' || type === 'stores') {
      // Handle 'store' and 'stores' similarly
      filter.$or = [
        { type: 'store' },
        { type: 'stores' }
      ];
    } else {
      filter.type = type;
    }
  }

  const categories = await Category.find(filter).sort({ name: 1 });
  return categories;
};

// Get by id
const get = async (req: Request) => {
  const { id } = req.params;
  const Category = (req as any).models.category;

  const category = await Category.findById(id);
  if (!category) {
    throw new Exception("Category not found", Exception.Type.NotFound);
  }
  return category;
};

// Update
const update = async (req: Request) => {
  const { id } = req.params;
  const { name, icon, bgGradient, type, heroImageUrl, illustrationKey, filterKey, sortOrder } = req.body;
  const Category = (req as any).models.category;

  const category = await Category.findById(id);
  if (!category) {
    throw new Exception("Category not found", Exception.Type.NotFound);
  }

  if (name !== undefined) category.name = name;
  if (type !== undefined) {
    if (!["store", "products"].includes(type)) {
      throw new Exception("Category type must be 'store' or 'products'", Exception.Type.InvalidParam);
    }
    category.type = type;
  }
  if (icon !== undefined) category.icon = icon;
  if (bgGradient !== undefined) category.bgGradient = bgGradient;
  if (heroImageUrl !== undefined) category.heroImageUrl = heroImageUrl;
  if (illustrationKey !== undefined) category.illustrationKey = illustrationKey;
  if (filterKey !== undefined) category.filterKey = filterKey;
  if (sortOrder !== undefined) category.sortOrder = sortOrder;

  const updated = await category.save();
  return updated;
};

// Delete
const remove = async (req: Request) => {
  const { id } = req.params;
  const Category = (req as any).models.category;

  const category = await Category.findByIdAndDelete(id);
  if (!category) {
    throw new Exception("Category not found", Exception.Type.NotFound);
  }
  return category;
};

const getIcons = async (req: Request) => {
  const rawQ = req.query.q;
  const query = typeof rawQ === "string"
    ? rawQ.toLowerCase()
    : Array.isArray(rawQ)
      ? String(rawQ[0]).toLowerCase()
      : "";

  const list = Object.keys(icons);

  const filtered = list.filter((name) =>
    name.toLowerCase().includes(query)
  );

  return {
    count: filtered.length,
    icons: filtered,
  };
};

router.get("/icons", json(getIcons));
router.post("/", json(add));
router.get("/", json(find));
router.get("/:id", json(get));
router.patch("/:id", json(update));
router.delete("/:id", json(remove));

export { router, add };
