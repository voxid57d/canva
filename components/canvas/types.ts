export type MediaType = "text" | "picture" | "video" | "voice";
export type AnchorSide = "top" | "right" | "bottom" | "left";

export type CanvasCard = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  title: string;
  mediaType: MediaType;
  text: string;
  mediaUrl: string;
};

export type Connection = {
  id: string;
  fromCardId: string;
  fromSide: AnchorSide;
  toCardId: string;
  toSide: AnchorSide;
};

export type ViewTransform = {
  x: number;
  y: number;
  scale: number;
};

export type AnchorPoint = {
  cardId: string;
  side: AnchorSide;
  x: number;
  y: number;
};

export type BoardSummary = {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
};

export type BoardData = BoardSummary & {
  cards: CanvasCard[];
  connections: Connection[];
  view: ViewTransform;
};
