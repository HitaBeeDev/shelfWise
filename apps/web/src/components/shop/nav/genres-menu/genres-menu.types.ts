export interface MenuGenre {
  slug: string;
  name: string;
  bookCount: number;
}

export interface MenuGroup {
  slug: string;
  name: string;
  genres: MenuGenre[];
}
