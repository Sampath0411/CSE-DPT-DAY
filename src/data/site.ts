export type Accent = "coral" | "sky" | "cream";

export type CategoryId =
  | "technical"
  | "film"
  | "digital"
  | "esports"
  | "sports"
  | "cultural";

export interface Category {
  id: "all" | CategoryId;
  label: string;
}

export interface FestEvent {
  slug: string;
  name: string;
  category: CategoryId;
  accent: Accent;
  featured?: boolean;
  tagline: string;
  description: string;
  date: string;
  day: string;
  time: string;
  venue: string;
  teamSize: string;
  fee: string;
  prize: string;
  prizeValue: number;
  deadline: string;
  rules: string[];
  judging: string[];
  registrationOpen: boolean;
  capacity: number;
  teamMax: number;
}

export interface SiteSettings {
  name: string;
  shortName: string;
  department: string;
  college: string;
  city: string;
  tagline: string;
  heroLine1: string;
  heroConnector: string;
  heroLine2: string;
  heroCopy: string;
  dates: string;
  datesShort: string;
  year: string;
  venue: string;
  email: string;
  instagram: string;
  hashtag: string;
  startISO: string;
  deadline: string;
  description: string;
  announcementEnabled: boolean;
  announcementText: string;
  announcementHref: string;
}

export const defaultSite: SiteSettings = {
  name: "CSE 2K27",
  shortName: "CSE 2K27",
  department: "Department of CS&SE",
  college: "Andhra University College of Engineering",
  city: "Visakhapatnam",
  tagline: "The Pride of CS&SE",
  heroLine1: "THE PRIDE",
  heroConnector: "of",
  heroLine2: "CS&SE",
  heroCopy:
    "CSE 2K27 is Department Day at the CS&SE Block: two days of hackathons, film, e-sports, sports and culture, planned and run by students on 12 and 13 February 2027. Entry is free for anyone with a college ID.",
  dates: "12-13 Feb 2027",
  datesShort: "12-13.02.27",
  year: "2027",
  venue: "CS&SE Block, AUCE, Visakhapatnam",
  email: "hello@cse2k27.in",
  instagram: "@cse2k27",
  hashtag: "#CSE2K27",
  startISO: "2027-02-12T09:00:00+05:30",
  deadline: "08 Feb 2027",
  description:
    "Department Day of Computer Science & Systems Engineering, Andhra University College of Engineering, Visakhapatnam. 12 and 13 February 2027.",
  announcementEnabled: false,
  announcementText: "Registrations are open. Pick your event and get your QR pass.",
  announcementHref: "/register",
};

export const categories: Category[] = [
  { id: "all", label: "All events" },
  { id: "technical", label: "Technical" },
  { id: "film", label: "Film & Media" },
  { id: "digital", label: "Digital" },
  { id: "esports", label: "E-Sports" },
  { id: "sports", label: "Sports" },
  { id: "cultural", label: "Cultural" },
];

type BaseEvent = Omit<FestEvent, "registrationOpen" | "capacity" | "teamMax">;

const baseEvents: BaseEvent[] = [
  {
    slug: "hackathon",
    name: "Hackathon",
    category: "technical",
    accent: "coral",
    featured: true,
    tagline: "24 hours, one surprise problem statement, one working demo.",
    description:
      "The flagship sprint. Teams get a surprise problem statement at kickoff, a mentor room, unlimited chai and one night to turn a blank repo into something that runs.",
    date: "12-13 Feb 2027",
    day: "Day 1 & 2",
    time: "9:00 AM Day 1 to 9:00 AM Day 2",
    venue: "Innovation Lab, CS&SE Block",
    teamSize: "2-4 members",
    fee: "₹199 / team",
    prize: "₹1,00,000",
    prizeValue: 100000,
    deadline: "8 Feb 2027, 11:59 PM",
    rules: [
      "Teams of 2 to 4 students. At least one member must carry a valid college ID.",
      "The problem statement is revealed at 9:00 AM on Day 1. No pre-built projects or boilerplate repos.",
      "All code must be written during the 24-hour window. Open-source libraries and APIs are allowed with credit.",
      "Final submission is a GitHub repository, a 4-minute live demo and a 2-minute Q&A.",
      "Judging weighs working demo, originality, technical depth and usefulness, in that order.",
      "Judges' decisions are final. Plagiarism means immediate disqualification.",
    ],
    judging: [
      "Working demo and product completeness: 35%",
      "Originality and ambition: 25%",
      "Technical depth: 25%",
      "Storytelling and Q&A: 15%",
    ],
  },
  {
    slug: "photography",
    name: "Photography",
    category: "film",
    accent: "cream",
    tagline: "A two-hour photo walk from campus to RK Beach.",
    description:
      "Three secret themes, announced at the start of the walk. Bring any camera you like; phone photos are welcome and have won before.",
    date: "12 Feb 2027",
    day: "Day 1",
    time: "6:30 AM to 9:30 AM",
    venue: "CS&SE Block to RK Beach trail",
    teamSize: "Solo",
    fee: "₹99",
    prize: "₹10,000",
    prizeValue: 10000,
    deadline: "7 Feb 2027, 11:59 PM",
    rules: [
      "Solo event. Any camera is allowed, including a smartphone.",
      "Three themes are announced at the start of the walk. Submit up to 5 photographs in total.",
      "Basic edits (exposure, crop, colour) are allowed. No AI generation, heavy compositing or watermarks.",
      "EXIF metadata must stay intact. Photos taken outside the 3-hour window are not eligible.",
      "Submit through the form shared on the spot. The top 20 prints go up on the fest wall.",
    ],
    judging: [
      "Composition and framing: 30%",
      "How well the theme is interpreted: 30%",
      "Light and colour: 20%",
      "Story and mood: 20%",
    ],
  },
  {
    slug: "poster-competition",
    name: "Poster Competition",
    category: "digital",
    accent: "coral",
    tagline: "90 minutes, one theme, one poster.",
    description:
      "An on-the-spot design brief. You get the theme, 90 minutes and a laptop or a sketchbook. Strong ideas beat safe gradients.",
    date: "12 Feb 2027",
    day: "Day 1",
    time: "10:00 AM to 11:30 AM",
    venue: "CAD Lab, CS&SE Block",
    teamSize: "Solo",
    fee: "₹79",
    prize: "₹6,000",
    prizeValue: 6000,
    deadline: "10 Feb 2027, 11:59 PM",
    rules: [
      "Solo event, on the spot. The theme is revealed at the start of the 90-minute window.",
      "Digital (any design tool) or hand-drawn A3, both accepted. Bring your own laptop or sketchbook.",
      "All assets must be original or openly licensed and credited.",
      "One final poster: export as PDF (digital) or photograph neatly (hand-drawn).",
      "No templates or pre-made work.",
    ],
    judging: [
      "Concept and clarity of message: 40%",
      "Typography and layout: 30%",
      "Visual craft and finish: 20%",
      "Originality: 10%",
    ],
  },
  {
    slug: "best-reel",
    name: "Best Reel",
    category: "film",
    accent: "coral",
    tagline: "A 30-second vertical reel on a theme revealed that morning.",
    description:
      "One theme, thirty seconds and an edit good enough to fill the auditorium. The top ten reels get screened on Day 1.",
    date: "12 Feb 2027",
    day: "Day 1",
    time: "11:00 AM to 4:00 PM",
    venue: "Online drop + Main Auditorium",
    teamSize: "Solo",
    fee: "₹79",
    prize: "₹8,000",
    prizeValue: 8000,
    deadline: "11 Feb 2027, 11:59 PM",
    rules: [
      "Solo event. Reels must be vertical 9:16 and between 20 and 30 seconds.",
      "The theme drops at 11:00 AM on Day 1. Reels are due by 4:00 PM the same day.",
      "All footage must be original or freely licensed stock. No copyrighted music or watermarked clips.",
      "Royalty-free or original audio only. One reel per participant.",
      "Top 10 reels are screened at the auditorium. Judging combines public reaction and judges' scores.",
    ],
    judging: [
      "Hook and watchability: 30%",
      "Editing and rhythm: 25%",
      "Originality: 25%",
      "Theme fit: 20%",
    ],
  },
  {
    slug: "best-meme",
    name: "Best Meme",
    category: "digital",
    accent: "sky",
    tagline: "One template, one frame, make it funny.",
    description:
      "Submit one original meme on the announced template. Shortlisted entries go up on the Atrium wall and the fest Instagram for public voting.",
    date: "12 Feb 2027",
    day: "Day 1",
    time: "1:00 PM to 3:00 PM",
    venue: "Online + CS&SE Atrium wall",
    teamSize: "Solo",
    fee: "Free",
    prize: "₹5,000",
    prizeValue: 5000,
    deadline: "12 Feb 2027, 2:30 PM",
    rules: [
      "Solo event. One original meme per participant.",
      "The template is released at 1:00 PM and entries close at 2:30 PM.",
      "Keep it funny, not hateful: no personal attacks, slurs, harassment or obscene content.",
      "No watermarks from meme generators.",
      "Shortlisted memes go on the Atrium wall and the fest Instagram story for public voting.",
    ],
    judging: [
      "Public votes: 50%",
      "Judges' scores: 30%",
      "Originality: 20%",
    ],
  },
  {
    slug: "shortfilm-contest",
    name: "Shortfilm Contest",
    category: "film",
    accent: "sky",
    tagline: "A five-minute film, a surprise prop, the whole campus as your set.",
    description:
      "Shoot it, cut it, score it and bring it to the Main Auditorium. Every film has to work a surprise prop into the story, and the best ones screen again on Day 2.",
    date: "12-13 Feb 2027",
    day: "Day 1 & 2",
    time: "10:00 AM to 6:00 PM (screening on Day 2)",
    venue: "Campus and Main Auditorium (screening)",
    teamSize: "1-4 members",
    fee: "₹149 / team",
    prize: "₹30,000",
    prizeValue: 30000,
    deadline: "11 Feb 2027, 11:59 PM",
    rules: [
      "Teams of 1 to 4. Total runtime must not exceed 5 minutes including credits.",
      "A surprise prop announced at kickoff must visibly appear in the film.",
      "Shoot entirely on campus or around Visakhapatnam during the fest window.",
      "Final submission: 1080p MP4 or a shareable link, plus a poster frame.",
      "Music must be original or royalty-free. Subtitles are encouraged for non-English dialogue.",
    ],
    judging: [
      "Story and screenplay: 35%",
      "Direction and performance: 25%",
      "Cinematography and sound: 25%",
      "Use of the surprise prop: 15%",
    ],
  },
  {
    slug: "bgmi",
    name: "BGMI",
    category: "esports",
    accent: "coral",
    tagline: "25 squads, four maps and a LAN final on the big screen.",
    description:
      "Erangel awaits. Qualifiers run on Day 1, and the top eight squads come back for the LAN final on Day 2. Bring your own device.",
    date: "12-13 Feb 2027",
    day: "Day 1 & 2",
    time: "10:00 AM to 6:00 PM (final on Day 2 at 10:00 AM)",
    venue: "Seminar Hall + LAN Arena",
    teamSize: "4 + 1 substitute",
    fee: "₹249 / squad",
    prize: "₹20,000",
    prizeValue: 20000,
    deadline: "10 Feb 2027, 11:59 PM",
    rules: [
      "Squad of 4 players plus 1 optional substitute. Mobile devices only; no emulators, tablets or triggers.",
      "No third-party tools, hacks, GFX injectors or teaming. Violations mean immediate disqualification.",
      "Room ID and password are shared 10 minutes before each match. Late squads forfeit the round.",
      "Points: placement plus kills. Top 8 squads after qualifiers advance to the LAN final.",
      "Players must use their registered in-game IDs. Device switches need a referee's approval.",
    ],
    judging: [
      "Placement points: 1st 10, 2nd 6, 3rd 4, 4th 2, 5th-8th 1",
      "Kill points: 1 per elimination",
      "Tiebreaker: total placement and last-match finish",
    ],
  },
  {
    slug: "free-fire",
    name: "Free Fire",
    category: "esports",
    accent: "coral",
    tagline: "Three qualifiers, three finals, one booyah.",
    description:
      "Fast lobbies and tight rotations. The top six squads from Day 1 play three final matches on Day 2.",
    date: "12-13 Feb 2027",
    day: "Day 1 & 2",
    time: "11:00 AM to 5:00 PM (final on Day 2 at 11:30 AM)",
    venue: "Seminar Hall + LAN Arena",
    teamSize: "4 members",
    fee: "₹199 / squad",
    prize: "₹15,000",
    prizeValue: 15000,
    deadline: "10 Feb 2027, 11:59 PM",
    rules: [
      "Squad of 4 players. Mobile devices only; emulators and third-party tools are banned.",
      "Three qualifier matches; top 6 squads play three final matches on Day 2.",
      "Points: placement plus kills. Teaming with another squad leads to disqualification.",
      "Character abilities and pets are allowed. No hacking, modding or screen-recording overlays.",
      "Players must check in 15 minutes before their lobby.",
    ],
    judging: [
      "Placement points: 1st 12, 2nd 9, 3rd 7, 4th 5, 5th-6th 3",
      "Kill points: 1 per elimination",
      "Tiebreaker: total eliminations in finals",
    ],
  },
  {
    slug: "cod",
    name: "COD",
    category: "esports",
    accent: "sky",
    tagline: "Search & Destroy, best of five, under the lights.",
    description:
      "Call of Duty: Mobile in a best-of-five bracket. Qualifiers on Day 1, final on Day 2. Communication matters more than aim.",
    date: "12-13 Feb 2027",
    day: "Day 1 & 2",
    time: "2:00 PM to 7:00 PM (final on Day 2 at 12:30 PM)",
    venue: "LAN Arena, CS&SE Block",
    teamSize: "5 members",
    fee: "₹249 / squad",
    prize: "₹15,000",
    prizeValue: 15000,
    deadline: "10 Feb 2027, 11:59 PM",
    rules: [
      "Call of Duty: Mobile, Search & Destroy, best-of-five series.",
      "Squad of 5 players. No emulators or external controllers.",
      "Standard ranked ruleset and maps; bans follow the referee's rotation.",
      "No glitching, wall-hacking or exploiting map bugs. Screen recording is mandatory for the final.",
      "Check in 20 minutes before bracket start; late squads lose by default.",
    ],
    judging: [
      "Match wins in the best-of-five bracket",
      "Round differential as tiebreaker",
      "Final MVP selected by referees",
    ],
  },
  {
    slug: "badminton-singles",
    name: "Badminton Singles",
    category: "sports",
    accent: "cream",
    tagline: "Knockout singles, best of three, to 21 points.",
    description:
      "A straight knockout draw at the AUCE Indoor Court. Bring your own racket; shuttles are provided.",
    date: "13 Feb 2027",
    day: "Day 2",
    time: "8:30 AM to 1:00 PM",
    venue: "AUCE Indoor Court",
    teamSize: "Solo",
    fee: "₹99",
    prize: "₹10,000",
    prizeValue: 10000,
    deadline: "10 Feb 2027, 11:59 PM",
    rules: [
      "Solo knockout draw. Best of 3 games to 21 points, BWF scoring.",
      "Bring your own racket; shuttles are provided. Non-marking shoes are mandatory.",
      "Players must report 15 minutes before their match; two calls and a default.",
      "Standard service rules apply. Umpire and referee decisions are final.",
    ],
    judging: [
      "Knockout bracket, semi-finals and final on Day 2",
      "Best of three from the quarter-finals onward",
    ],
  },
  {
    slug: "cricket-men",
    name: "Cricket Men",
    category: "sports",
    accent: "coral",
    tagline: "Eight teams, six-over innings, one day.",
    description:
      "An eight-team knockout on the AUCE Main Grounds. Six-over innings, a two-over powerplay in the first three overs, and a final under lights.",
    date: "13 Feb 2027",
    day: "Day 2",
    time: "7:00 AM to 4:00 PM",
    venue: "AUCE Main Grounds",
    teamSize: "11 + 3 substitutes",
    fee: "₹399 / team",
    prize: "₹25,000",
    prizeValue: 25000,
    deadline: "9 Feb 2027, 11:59 PM",
    rules: [
      "8-team knockout. 6-over innings with a 2-over powerplay in the first three overs.",
      "Tennis ball, 11 players + 3 substitutes. Coloured kits preferred; spikes are not allowed.",
      "Each bowler may bowl a maximum of 2 overs. Umpires' decisions are final.",
      "Semi-finals and final are played under lights on the main ground.",
      "Teams must report 30 minutes before their scheduled match.",
    ],
    judging: [
      "Knockout results: quarter-finals, semi-finals and final",
      "Player of the tournament: runs, wickets and catches",
    ],
  },
  {
    slug: "ethnic-day",
    name: "Ethnic Day",
    category: "cultural",
    accent: "coral",
    tagline: "A 90-second ramp walk and the story behind what you wear.",
    description:
      "The most colourful hour of the fest. Show the craft and style of a region you care about, in a 90-second walk on the Main Auditorium stage.",
    date: "12 Feb 2027",
    day: "Day 1",
    time: "1:30 PM to 3:00 PM",
    venue: "Main Auditorium",
    teamSize: "Solo or duo",
    fee: "Free",
    prize: "₹10,000",
    prizeValue: 10000,
    deadline: "8 Feb 2027, 11:59 PM",
    rules: [
      "Solo or duo entry. Look should represent the traditional or ethnic craft of a region.",
      "Maximum 90 seconds on stage. Music must be submitted 24 hours in advance (30-second clip).",
      "Props are allowed if they are safe, easy to remove and do not damage the stage.",
      "No political or religious messaging; celebrate the craft, not the controversy.",
      "Outfits are not judged on cost. Authenticity and presentation come first.",
    ],
    judging: [
      "Presentation and walk: 35%",
      "Authenticity of ethnic wear: 25%",
      "Stage presence and confidence: 20%",
      "Story and styling: 20%",
    ],
  },
];

export function inferTeamMax(teamSize: string): number {
  const text = teamSize.toLowerCase();
  if (text.includes("solo") && !text.includes("duo")) return 1;
  const substitute = text.match(/(\d+)\s*\+\s*(\d+)\s*substitute/);
  if (substitute) return Number(substitute[1]) + Number(substitute[2]);
  const range = text.match(/(\d+)\s*(?:-|to)\s*(\d+)/);
  if (range) return Math.max(1, Number(range[2]));
  const single = text.match(/(\d+)/);
  if (single) return Math.max(1, Number(single[1]));
  if (text.includes("duo") || text.includes("pair")) return 2;
  return 1;
}

export const defaultEvents: FestEvent[] = baseEvents.map((event) => ({
  ...event,
  registrationOpen: true,
  capacity: 0,
  teamMax: inferTeamMax(event.teamSize),
}));

export const getEvent = (list: FestEvent[], slug: string) =>
  list.find((e) => e.slug === slug);

export const categoryLabel = (id: CategoryId) =>
  categories.find((c) => c.id === id)?.label ?? id;

export const sumPrize = (list: FestEvent[]) =>
  list.reduce((sum, e) => sum + (Number.isFinite(e.prizeValue) ? e.prizeValue : 0), 0);

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export interface ScheduleItem {
  time: string;
  title: string;
  venue: string;
  tag: string;
  eventSlug?: string;
  highlight?: boolean;
}

export interface ScheduleDay {
  id: string;
  label: string;
  date: string;
  theme: string;
  items: ScheduleItem[];
}

export const defaultSchedule: ScheduleDay[] = [
  {
    id: "day1",
    label: "Day 1",
    date: "Fri, 12 Feb 2027",
    theme: "Qualifiers, kickoffs and the cultural night.",
    items: [
      { time: "07:30", title: "Registration and kit pickup", venue: "CS&SE Atrium", tag: "All access" },
      { time: "09:00", title: "Hackathon kickoff", venue: "Innovation Lab", tag: "Flagship", eventSlug: "hackathon", highlight: true },
      { time: "10:00", title: "Poster Competition", venue: "CAD Lab", tag: "90 min", eventSlug: "poster-competition" },
      { time: "10:00", title: "BGMI qualifiers", venue: "LAN Arena", tag: "E-Sports", eventSlug: "bgmi" },
      { time: "11:00", title: "Best Reel drop", venue: "Online drop", tag: "Film & Media", eventSlug: "best-reel" },
      { time: "11:00", title: "Free Fire qualifiers", venue: "LAN Arena", tag: "E-Sports", eventSlug: "free-fire" },
      { time: "13:00", title: "Best Meme opens", venue: "CS&SE Atrium wall", tag: "Digital", eventSlug: "best-meme" },
      { time: "13:30", title: "Ethnic Day ramp", venue: "Main Auditorium", tag: "Cultural", eventSlug: "ethnic-day", highlight: true },
      { time: "14:00", title: "COD bracket", venue: "LAN Arena", tag: "E-Sports", eventSlug: "cod" },
      { time: "17:00", title: "Shortfilm screening", venue: "Main Auditorium", tag: "Premiere", eventSlug: "shortfilm-contest" },
      { time: "19:00", title: "Cultural night and DJ set", venue: "Open Air Stage", tag: "After dark" },
    ],
  },
  {
    id: "day2",
    label: "Day 2",
    date: "Sat, 13 Feb 2027",
    theme: "Finals all day, prizes at four.",
    items: [
      { time: "07:00", title: "Cricket Men league", venue: "Main Grounds", tag: "Sports", eventSlug: "cricket-men", highlight: true },
      { time: "08:30", title: "Badminton Singles", venue: "Indoor Court", tag: "Sports", eventSlug: "badminton-singles" },
      { time: "09:00", title: "Hackathon demos and judging", venue: "Innovation Lab", tag: "Flagship", eventSlug: "hackathon", highlight: true },
      { time: "10:00", title: "BGMI finals", venue: "LAN Arena", tag: "Final", eventSlug: "bgmi" },
      { time: "11:30", title: "Free Fire finals", venue: "LAN Arena", tag: "Final", eventSlug: "free-fire" },
      { time: "12:30", title: "COD finals", venue: "LAN Arena", tag: "Final", eventSlug: "cod" },
      { time: "13:30", title: "Shortfilm encore", venue: "Main Auditorium", tag: "Encore", eventSlug: "shortfilm-contest" },
      { time: "15:00", title: "Badminton finals", venue: "Indoor Court", tag: "Final", eventSlug: "badminton-singles" },
      { time: "16:00", title: "Prize distribution", venue: "Main Auditorium", tag: "Everyone", highlight: true },
      { time: "17:00", title: "Closing ceremony and group photo", venue: "Main Auditorium", tag: "Wrap" },
    ],
  },
];

export interface Winner {
  edition: string;
  title: string;
  winner: string;
  note: string;
  stat: string;
  accent: Accent;
}

export const defaultWinners: Winner[] = [
  {
    edition: "2K26",
    title: "Hackathon",
    winner: "Team Null Pointer",
    note: "Built a campus bus tracker in 19 hours. It actually worked.",
    stat: "1st of 42 teams",
    accent: "coral",
  },
  {
    edition: "2K26",
    title: "Best Reel",
    winner: "Sahithi K.",
    note: "Vizag in 30 seconds. Still the most-watched reel on our page.",
    stat: "1.2M plays",
    accent: "coral",
  },
  {
    edition: "2K26",
    title: "Cricket Men",
    winner: "CS&SE XI",
    note: "Won the final off the last ball. Nobody in the crowd sat down.",
    stat: "Champions",
    accent: "sky",
  },
  {
    edition: "2K26",
    title: "BGMI",
    winner: "Team Zero Lag",
    note: "19 finishes across three maps and a final-circle clutch.",
    stat: "3 booyahs",
    accent: "cream",
  },
];

export interface TeamMember {
  name: string;
  role: string;
  year: string;
  focus: string;
  accent: Accent;
}

export const defaultTeam: TeamMember[] = [
  { name: "Aarav Reddy", role: "Overall Coordinator", year: "Final year, CSE", focus: "Runs the schedule and the core team.", accent: "coral" },
  { name: "Meghana Rao", role: "Technical Lead", year: "Third year, CSE", focus: "Hackathon, rules and late-night debugging.", accent: "coral" },
  { name: "Karthik Varma", role: "Events & Logistics", year: "Final year, CS&SE", focus: "Venues, vendors and the master clock.", accent: "sky" },
  { name: "Sneha Priya", role: "Design & Media", year: "Third year, CSE", focus: "Posters, reels and the fest identity.", accent: "cream" },
  { name: "Rohan Teja", role: "Sponsorships & PR", year: "Third year, CS&SE", focus: "Sponsors, outreach and campus press.", accent: "coral" },
  { name: "Ananya Sree", role: "Student Experience", year: "Second year, CSE", focus: "Registration desk and participant help.", accent: "coral" },
];

export interface Faq {
  q: string;
  a: string;
}

export const defaultFaqs: Faq[] = [
  {
    q: "Who can participate?",
    a: "Any student with a valid college ID. Most events are open to all departments. A few technical sessions are run by CS&SE faculty, but none of the events require you to be a CS&SE student.",
  },
  {
    q: "Do I need to register for every event?",
    a: "Entry to the fest is free, but each event needs its own sign-up because team sizes and slots differ. You can sign up for as many events as you like, as long as their schedules do not clash.",
  },
  {
    q: "Is there a registration fee?",
    a: "Entry is free. Individual events charge a small fee (₹0 to ₹399 per team) that goes towards the prize money and participant kits.",
  },
  {
    q: "Can I do the Hackathon solo?",
    a: "The Hackathon is for teams of 2 to 4. If you don't have a team, use the team-finder board at the registration desk. Most people find one before kickoff.",
  },
  {
    q: "Where is the venue?",
    a: "Department of CS&SE, Andhra University College of Engineering, Visakhapatnam, 530003. Volunteers at the main gate will point you to the CS&SE Block.",
  },
  {
    q: "Will I get a certificate?",
    a: "Yes. A digital participation certificate is issued for every confirmed registration through your pass page, and winners get merit certificates along with the prize money.",
  },
  {
    q: "What should I bring?",
    a: "Your college ID, a laptop or phone for the Hackathon and e-sports, water, and shoes you can stand in for a while. Everything else is at the registration desk.",
  },
  {
    q: "What if it rains?",
    a: "Outdoor events move to the indoor courts and the auditorium. Updated timings go up on the schedule board and on Instagram.",
  },
];

export const defaultSponsors: string[] = [
  "NEXABYTE",
  "ORBIT CLOUD",
  "VOLT COFFEE",
  "PIXELFORGE",
  "BYTE & BITE",
  "VISAKHA PRESS",
  "AURA LABS",
  "CODEBREW",
];

export const defaultArenas: string[] = [
  "Hackathons",
  "Bootcamps",
  "Film Making",
  "Photography",
  "Sports",
  "E-Sports",
  "Culturals",
];

export interface SectionCopy {
  aboutTitle: string;
  aboutBody: string[];
  lineupTitle: string;
  lineupCopy: string;
  scheduleTitle: string;
  scheduleCopy: string;
  faqTitle: string;
  faqCopy: string;
}

export const defaultCopy: SectionCopy = {
  aboutTitle: "Department Day, run by students.",
  aboutBody: [
    "For two days every February, the CS&SE Block stops being just classrooms and labs. There is a 24-hour hackathon in the Innovation Lab, a short film crew taking over the atrium, and a cricket match on the main grounds.",
    "CSE 2K27 is the annual Department Day of Computer Science & Systems Engineering. {events} events across {arenas} arenas, written, designed and run entirely by students.",
  ],
  lineupTitle: "{arenas} arenas.\n{events} ways to win.",
  lineupCopy:
    "From a 24-hour hackathon to the last ball of the cricket final, every event is built for students who would rather play than watch. Pick your arena, read the rules, bring your team.",
  scheduleTitle: "Two days, hour by hour",
  scheduleCopy:
    "All venues are inside the {department} block unless marked. Outdoor events move indoors if it rains. Updated timings go up on the schedule board and on {instagram}.",
  faqTitle: "Frequently asked questions",
  faqCopy:
    "Passes, teams, fees and what to bring. If your question is not answered here, email us and a student from the core team will reply.",
};

export interface CertificateSettings {
  title: string;
  subtitle: string;
  body: string;
  signatory1Name: string;
  signatory1Role: string;
  signatory2Name: string;
  signatory2Role: string;
  footerNote: string;
}

export const defaultCertificate: CertificateSettings = {
  title: "Certificate of Participation",
  subtitle: "This is to certify that",
  body: "has actively participated in {event} at {fest}, held on {dates} at {venue}. We appreciate the enthusiasm, effort and sportsmanship shown throughout the fest.",
  signatory1Name: "Head of Department",
  signatory1Role: "Dept. of CS&SE, AUCE",
  signatory2Name: "Overall Coordinator",
  signatory2Role: "CSE 2K27",
  footerNote: "CSE 2K27 / Department Day / Andhra University College of Engineering",
};

export interface SiteControls {
  maintenanceMode: boolean;
  registrationsPaused: boolean;
  showCounts: boolean;
  certificatesReleased: boolean;
  liveNoticeEnabled: boolean;
  liveNoticeText: string;
  liveNoticeUpdatedAt: string;
}

export const defaultControls: SiteControls = {
  maintenanceMode: false,
  registrationsPaused: false,
  showCounts: true,
  certificatesReleased: false,
  liveNoticeEnabled: false,
  liveNoticeText: "",
  liveNoticeUpdatedAt: "",
};

export interface SiteContent {
  site: SiteSettings;
  events: FestEvent[];
  winners: Winner[];
  team: TeamMember[];
  schedule: ScheduleDay[];
  faqs: Faq[];
  sponsors: string[];
  arenas: string[];
  copy: SectionCopy;
  certificate: CertificateSettings;
  controls: SiteControls;
}
