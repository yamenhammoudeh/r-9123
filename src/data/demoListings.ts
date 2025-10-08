export interface DemoListing {
  id: string;
  image: string;
  title: string;
  description: string;
  location: string;
  distance: string;
  coins: number | null;
  category: "leker" | "kort" | "brettspill" | "puslespill" | "bøker" | "dukker" | "biler";
  condition: "som ny" | "veldig god" | "god" | "ok";
  type: "swap" | "sell" | "both";
  userId: string;
  userName: string;
  userAvatar: string;
  userRating: number;
  createdAt: string;
}

export const demoListings: DemoListing[] = [
  {
    id: "1",
    image: "https://images.unsplash.com/photo-1558877385-81a1c7e5f717?w=800",
    title: "LEGO City Politistasjon",
    description: "Komplett sett med alle deler og instruksjoner. Kun bygget én gang!",
    location: "Majorstuen, Oslo",
    distance: "~0.5 km",
    coins: 150,
    category: "leker",
    condition: "som ny",
    type: "both",
    userId: "user1",
    userName: "Emma",
    userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Emma",
    userRating: 5.0,
    createdAt: "2024-01-15"
  },
  {
    id: "2",
    image: "https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=800",
    title: "Monopol Junior",
    description: "Morsom brettspill for hele familien. Alle brikker inkludert!",
    location: "Frogner, Oslo",
    distance: "~1.2 km",
    coins: 75,
    category: "brettspill",
    condition: "god",
    type: "sell",
    userId: "user2",
    userName: "Noah",
    userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Noah",
    userRating: 4.8,
    createdAt: "2024-01-14"
  },
  {
    id: "3",
    image: "https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?w=800",
    title: "Teddybjørn samling - 5 stk",
    description: "Søte kosedyr i forskjellige størrelser. Vil gjerne bytte!",
    location: "Grünerløkka, Oslo",
    distance: "~2.1 km",
    coins: null,
    category: "dukker",
    condition: "veldig god",
    type: "swap",
    userId: "user3",
    userName: "Sofie",
    userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Sofie",
    userRating: 4.9,
    createdAt: "2024-01-13"
  },
  {
    id: "4",
    image: "https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=800",
    title: "Pokémon kort - 200+ kort",
    description: "Stor samling med flere sjeldne kort! Vil bytte mot LEGO.",
    location: "Sentrum, Bergen",
    distance: "~0.8 km",
    coins: 125,
    category: "kort",
    condition: "god",
    type: "both",
    userId: "user4",
    userName: "Lucas",
    userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Lucas",
    userRating: 5.0,
    createdAt: "2024-01-12"
  },
  {
    id: "5",
    image: "https://images.unsplash.com/photo-1594736797933-d0501ba2fe65?w=800",
    title: "Hot Wheels biler - 20 stk",
    description: "Samling av Hot Wheels biler i god stand. Inkluderer racerbane!",
    location: "Laksevåg, Bergen",
    distance: "~3.5 km",
    coins: 100,
    category: "biler",
    condition: "god",
    type: "sell",
    userId: "user5",
    userName: "Oliver",
    userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Oliver",
    userRating: 4.7,
    createdAt: "2024-01-11"
  },
  {
    id: "6",
    image: "https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=800",
    title: "Disney Frost puslespill 1000 brikker",
    description: "Komplett puslespill med alle brikker. Passer for barn 8+",
    location: "Byåsen, Trondheim",
    distance: "~1.7 km",
    coins: 50,
    category: "puslespill",
    condition: "veldig god",
    type: "sell",
    userId: "user6",
    userName: "Ella",
    userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Ella",
    userRating: 4.9,
    createdAt: "2024-01-10"
  },
  {
    id: "7",
    image: "https://images.unsplash.com/photo-1515630278258-407f66498911?w=800",
    title: "Barbie dukkehus med møbler",
    description: "Stort dukkehus med 3 etasjer og masse tilbehør!",
    location: "Lerkendal, Trondheim",
    distance: "~2.3 km",
    coins: 175,
    category: "dukker",
    condition: "god",
    type: "sell",
    userId: "user7",
    userName: "Maja",
    userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Maja",
    userRating: 5.0,
    createdAt: "2024-01-09"
  },
  {
    id: "8",
    image: "https://images.unsplash.com/photo-1611312449408-fcece27cdbb7?w=800",
    title: "Harry Potter boksamling",
    description: "Alle 7 bøker i serien. Vil bytte mot andre bokserier!",
    location: "Madla, Stavanger",
    distance: "~1.1 km",
    coins: null,
    category: "bøker",
    condition: "veldig god",
    type: "swap",
    userId: "user8",
    userName: "William",
    userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=William",
    userRating: 4.8,
    createdAt: "2024-01-08"
  },
  {
    id: "9",
    image: "https://images.unsplash.com/photo-1566576721346-d4a3b4eaeb55?w=800",
    title: "LEGO Star Wars Millennium Falcon",
    description: "Ikonisk byggesett! 90% komplett, noen få deler mangler.",
    location: "Hillevåg, Stavanger",
    distance: "~4.2 km",
    coins: 200,
    category: "leker",
    condition: "god",
    type: "both",
    userId: "user9",
    userName: "Filip",
    userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Filip",
    userRating: 4.6,
    createdAt: "2024-01-07"
  },
  {
    id: "10",
    image: "https://images.unsplash.com/photo-1593640408182-31c70c8268f5?w=800",
    title: "UNO kortspill + 3 andre",
    description: "UNO, Ligretto, Skip-Bo og Uno Flip. Alle i god stand!",
    location: "Majorstuen, Oslo",
    distance: "~0.3 km",
    coins: 60,
    category: "kort",
    condition: "veldig god",
    type: "sell",
    userId: "user10",
    userName: "Nora",
    userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Nora",
    userRating: 5.0,
    createdAt: "2024-01-06"
  },
  {
    id: "11",
    image: "https://images.unsplash.com/photo-1560769680-ba4c2e8a4d6f?w=800",
    title: "Playmobil riddesett med borg",
    description: "Komplett riddesett med figurer og tilbehør. Fantastisk stand!",
    location: "Frogner, Oslo",
    distance: "~0.9 km",
    coins: 140,
    category: "leker",
    condition: "som ny",
    type: "sell",
    userId: "user11",
    userName: "Henrik",
    userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Henrik",
    userRating: 4.9,
    createdAt: "2024-01-05"
  },
  {
    id: "12",
    image: "https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=800",
    title: "Catan Junior brettspill",
    description: "Perfekt introduksjon til Catan for yngre spillere. Komplett!",
    location: "Grünerløkka, Oslo",
    distance: "~1.8 km",
    coins: 80,
    category: "brettspill",
    condition: "veldig god",
    type: "both",
    userId: "user12",
    userName: "Leah",
    userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Leah",
    userRating: 4.7,
    createdAt: "2024-01-04"
  }
];

export const categories = [
  { id: "leker", name: "Leker", emoji: "🧸" },
  { id: "kort", name: "Kort", emoji: "🃏" },
  { id: "brettspill", name: "Brettspill", emoji: "🎲" },
  { id: "puslespill", name: "Puslespill", emoji: "🧩" },
  { id: "bøker", name: "Bøker", emoji: "📚" },
  { id: "dukker", name: "Dukker", emoji: "👗" },
  { id: "biler", name: "Biler", emoji: "🚗" }
];
